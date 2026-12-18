import { coordinatesToPoints, gapMeters, OSRM_DISABLED, validPoint, withRoutingDeadline } from "@/lib/routing";
import type { GeoPoint } from "@/types";

export interface WalkLeg {
  routePath: GeoPoint[];
  distanceMeters: number;
  minutes: number;
  /** True for a direct distance estimate, without a confirmed pedestrian path. */
  isEstimated: boolean;
}

const FOOT_SERVICE = (
  import.meta.env.VITE_FOOT_ROUTING_BASE_URL || "https://routing.openstreetmap.de/routed-foot"
).replace(/\/$/, "");
const WALK_SPEED_MPS = 1.25;
const MAX_CONNECTOR_METERS = 25;
const walkCache = new Map<string, WalkLeg>();

function minutesFor(seconds: number) {
  return Math.ceil(seconds / 60);
}

export function estimateWalk(start: GeoPoint, end: GeoPoint): WalkLeg {
  const distanceMeters = Math.round(gapMeters(start, end));
  return {
    routePath: [start, end],
    distanceMeters,
    minutes: minutesFor(distanceMeters / WALK_SPEED_MPS),
    isEstimated: true,
  };
}

interface FootRoute {
  distance: number;
  duration: number;
  geometry?: { coordinates?: [number, number][] };
}

// Keep the actual curb and requested point at the ends even when the footway is a few metres away.
export function buildWalk(start: GeoPoint, end: GeoPoint, route: FootRoute): WalkLeg | null {
  const path = coordinatesToPoints(route.geometry?.coordinates ?? []);
  if (
    path.length < 2 ||
    !path.every(validPoint) ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration) ||
    route.duration <= 0 ||
    route.distance <= 0
  )
    return null;
  const fromCurb = gapMeters(start, path[0]);
  const toRequest = gapMeters(path[path.length - 1], end);
  const connectors = fromCurb + toRequest;
  if (Math.max(fromCurb, toRequest) > MAX_CONNECTOR_METERS) return null;
  if (fromCurb > 0) path.unshift(start);
  if (toRequest > 0) path.push(end);
  return {
    routePath: path,
    distanceMeters: Math.round(route.distance + connectors),
    minutes: minutesFor(route.duration + connectors / WALK_SPEED_MPS),
    isEstimated: false,
  };
}

export async function fetchWalk(start: GeoPoint, end: GeoPoint, signal?: AbortSignal): Promise<WalkLeg> {
  if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
  if (!validPoint(start) || !validPoint(end)) throw new RangeError("Invalid walking endpoint");
  const fallback = estimateWalk(start, end);
  if (fallback.distanceMeters < 3 || OSRM_DISABLED) return fallback;

  const coordinates = start.longitude + "," + start.latitude + ";" + end.longitude + "," + end.latitude;
  const cached = walkCache.get(coordinates);
  if (cached) return cached;

  // This service runs a dedicated foot profile. A car router with its URL changed to "foot" would still give driving paths.
  const walk = await withRoutingDeadline(
    signal,
    async (child) => {
      const url =
        FOOT_SERVICE + "/route/v1/foot/" + coordinates + "?overview=full&geometries=geojson&steps=false";
      const response = await fetch(url, { signal: child });
      if (!response.ok) return null;
      const data = (await response.json()) as { code?: string; routes?: FootRoute[] };
      const route = data.code === "Ok" ? data.routes?.[0] : undefined;
      return route ? buildWalk(start, end, route) : null;
    },
    4500,
  );

  if (!walk) return fallback;
  if (walkCache.size >= 32) walkCache.delete(walkCache.keys().next().value!);
  walkCache.set(coordinates, walk);
  return walk;
}
