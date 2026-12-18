import { haversineKm } from "@/lib/ethicsEngine";
import {
  calculateRouteSafetyScore,
  getReportsNearRoute,
  type EstimatedDirection,
  type EstimatedRouteOption,
  type RouteOptionSource,
} from "@/lib/routeRisk";
import type { GeoPoint, MapReport, RoutePoint } from "@/types";

export interface RawRoadRoute {
  routePath: GeoPoint[];
  distanceKm: number;
  estimatedMinutes: number;
  durationSeconds?: number;
  directions?: EstimatedDirection[];
  pickupStreet?: string;
  dropoffStreet?: string;
}

export interface RoadOption extends EstimatedRouteOption {
  pickupPoint: RoutePoint;
  dropoffPoint: RoutePoint;
  pickupGapMeters: number;
  dropoffGapMeters: number;
  criteria: EstimatedRouteOption["id"][];
}

export interface RoadRoutingResult {
  options: RoadOption[];
  source: RouteOptionSource;
  providerLabel: string;
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
const OPENROUTESERVICE_KEY = import.meta.env.VITE_OPENROUTESERVICE_KEY as string | undefined;
export const OSRM_BASE = (import.meta.env.VITE_OSRM_BASE_URL || "https://router.project-osrm.org").replace(
  /\/$/,
  "",
);
export const OSRM_DISABLED = import.meta.env.VITE_OSRM_DEMO_DISABLED === "true";
export const MAX_ROAD_GAP_METERS = 250;

export function gapMeters(start: GeoPoint, end: GeoPoint) {
  return haversineKm(start.latitude, start.longitude, end.latitude, end.longitude) * 1000;
}

export function validPoint(point: GeoPoint) {
  return (
    Number.isFinite(point?.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}

// A timeout can fall back to the next provider. A cancelled trip must never continue.
export async function withRoutingDeadline<T>(
  signal: AbortSignal | undefined,
  request: (child: AbortSignal) => Promise<T>,
  timeoutMs = 5500,
): Promise<T | null> {
  if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, timeoutMs);
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    const result = await request(controller.signal);
    if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
    return controller.signal.aborted ? null : result;
  } catch {
    if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

interface RoadProvider {
  source: RouteOptionSource;
  label: string;
  fetch: (pickup: RoutePoint, dropoff: RoutePoint, signal: AbortSignal) => Promise<RawRoadRoute[]>;
}

const providers: RoadProvider[] = [];
if (MAPBOX_TOKEN) providers.push({ source: "mapbox", label: "Mapbox Directions", fetch: fetchMapboxRoutes });
if (OPENROUTESERVICE_KEY)
  providers.push({ source: "openrouteservice", label: "OpenRouteService", fetch: fetchOpenRouteServiceRoutes });
if (!OSRM_DISABLED) providers.push({ source: "osrm-demo", label: "OSRM", fetch: fetchOsrmDemoRoutes });

// Cache only street geometry in memory. Reassess against the complete report set every time.
const roadCache = new Map<string, RawRoadRoute[]>();

export async function fetchRoadRouteOptions(
  pickup: RoutePoint,
  dropoff: RoutePoint,
  reports: MapReport[],
  signal?: AbortSignal,
): Promise<RoadRoutingResult | null> {
  if (!validPoint(pickup) || !validPoint(dropoff)) return null;
  for (const provider of providers) {
    if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
    const key = [provider.source, pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude].join(
      ",",
    );
    const routes =
      roadCache.get(key) ??
      (await withRoutingDeadline(signal, (child) => provider.fetch(pickup, dropoff, child), 12000));
    if (!routes?.length) continue;
    const result = buildRoadRoutingResult(routes, pickup, dropoff, reports, provider.source, provider.label);
    if (!result) continue;
    if (roadCache.size >= 32) roadCache.delete(roadCache.keys().next().value!);
    roadCache.set(key, routes);
    return result;
  }
  return null;
}

function arrivalPoint(
  point: GeoPoint,
  street: string | undefined,
  request: RoutePoint,
  gap: number,
): RoutePoint {
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    label: street?.trim() || (gap < 3 ? request.label : "Nearby road"),
    source: "manual",
  };
}

export function buildRoadRoutingResult(
  rawRoutes: RawRoadRoute[],
  pickup: RoutePoint,
  dropoff: RoutePoint,
  reports: MapReport[],
  source: RouteOptionSource,
  providerLabel: string,
): RoadRoutingResult | null {
  if (!validPoint(pickup) || !validPoint(dropoff)) return null;
  const candidates = rawRoutes.flatMap((route) => {
    const path = route.routePath;
    const seconds = route.durationSeconds ?? route.estimatedMinutes * 60;
    if (
      path.length < 2 ||
      !path.every(validPoint) ||
      !Number.isFinite(route.distanceKm) ||
      route.distanceKm <= 0 ||
      !Number.isFinite(seconds) ||
      seconds <= 0
    )
      return [];
    const pickupGapMeters = gapMeters(path[0], pickup);
    const dropoffGapMeters = gapMeters(path[path.length - 1], dropoff);
    if (Math.max(pickupGapMeters, dropoffGapMeters) > MAX_ROAD_GAP_METERS) return [];
    const risks = getReportsNearRoute(pickup, dropoff, reports, path);
    return [
      {
        route,
        seconds,
        pickupGapMeters,
        dropoffGapMeters,
        safetyScore: calculateRouteSafetyScore(risks),
        nearbyDangerZones: risks.length,
      },
    ];
  });

  if (!candidates.length) return null;

  // Compare the original seconds before display rounding. One road may win every criterion.
  type Candidate = (typeof candidates)[number];
  const byTime = (a: Candidate, b: Candidate) =>
    a.seconds - b.seconds || a.route.distanceKm - b.route.distanceKm;
  const byConfidence = (a: Candidate, b: Candidate) =>
    b.safetyScore - a.safetyScore || a.nearbyDangerZones - b.nearbyDangerZones || byTime(a, b);
  const byDistance = (a: Candidate, b: Candidate) => a.route.distanceKm - b.route.distanceKm || byTime(a, b);
  const winners: [RoadOption["id"], Candidate][] = [
    ["safest", [...candidates].sort(byConfidence)[0]],
    ["fastest", [...candidates].sort(byTime)[0]],
    ["shortest", [...candidates].sort(byDistance)[0]],
  ];

  const options = new Map<string, RoadOption>();
  for (const [id, winner] of winners) {
    const { route, seconds, safetyScore, nearbyDangerZones, pickupGapMeters, dropoffGapMeters } = winner;
    const path = route.routePath;
    const key = path.map((point) => point.longitude.toFixed(5) + "," + point.latitude.toFixed(5)).join(";");
    const existing = options.get(key);
    if (existing) {
      existing.criteria.push(id);
      continue;
    }
    const name =
      id === "fastest" ? "Fastest route" : id === "shortest" ? "Shortest route" : "Highest-confidence route";
    options.set(key, {
      id,
      criteria: [id],
      name,
      badge:
        safetyScore < 45
          ? "Avoid if possible"
          : id === "safest"
            ? "Recommended"
            : id === "fastest"
              ? "Fastest"
              : "Shortest",
      distanceKm: route.distanceKm,
      estimatedMinutes: Math.max(1, Math.round(seconds / 60)),
      safetyScore,
      nearbyDangerZones,
      description:
        id === "safest"
          ? "Best report-based score among the returned routes."
          : id === "fastest"
            ? "Least driving time among the returned routes."
            : "Least driving distance among the returned routes.",
      routePath: path,
      pickupPoint: arrivalPoint(path[0], route.pickupStreet, pickup, pickupGapMeters),
      dropoffPoint: arrivalPoint(path[path.length - 1], route.dropoffStreet, dropoff, dropoffGapMeters),
      pickupGapMeters,
      dropoffGapMeters,
      source,
      providerLabel,
      isEstimated: source === "estimated",
      directions: route.directions,
    });
  }
  return { source, providerLabel, options: Array.from(options.values()) };
}

type Coordinate = [number, number];
interface RoadResponse {
  waypoints?: Array<{ name?: string }>;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: { coordinates?: Coordinate[] };
    legs?: Array<{
      steps?: Array<{
        distance: number;
        duration: number;
        name?: string;
        maneuver?: { type?: string; modifier?: string; instruction?: string };
      }>;
    }>;
  }>;
}

function parseRoadResponse(data: RoadResponse): RawRoadRoute[] {
  return (data.routes ?? []).map((route) => {
    const steps = route.legs?.flatMap((leg) => leg.steps ?? []) ?? [];
    return {
      routePath: coordinatesToPoints(route.geometry?.coordinates ?? []),
      pickupStreet: data.waypoints?.[0]?.name || steps[0]?.name,
      dropoffStreet: data.waypoints?.[1]?.name || steps[steps.length - 1]?.name,
      distanceKm: route.distance / 1000,
      durationSeconds: route.duration,
      estimatedMinutes: Math.max(1, Math.round(route.duration / 60)),
      directions: steps.map((step) => {
        const maneuver = step.maneuver;
        const action = [maneuver?.type, maneuver?.modifier].filter(Boolean).join(" ") || "continue";
        const title = maneuver?.instruction || [capitalize(action), step.name].filter(Boolean).join(" · ");
        return { title, detail: formatStepDetail(step.distance, step.duration) };
      }),
    };
  });
}

function drivingCoordinates(pickup: GeoPoint, dropoff: GeoPoint) {
  return [pickup.longitude, pickup.latitude].join(",") + ";" + [dropoff.longitude, dropoff.latitude].join(",");
}

async function fetchMapboxRoutes(
  pickup: RoutePoint,
  dropoff: RoutePoint,
  signal: AbortSignal,
): Promise<RawRoadRoute[]> {
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN ?? "",
    alternatives: "true",
    geometries: "geojson",
    overview: "full",
    steps: "true",
  });
  const response = await fetch(
    "https://api.mapbox.com/directions/v5/mapbox/driving/" + drivingCoordinates(pickup, dropoff) + "?" + params,
    { signal },
  );
  if (!response.ok) return [];
  return parseRoadResponse(await response.json());
}

async function fetchOsrmDemoRoutes(
  pickup: RoutePoint,
  dropoff: RoutePoint,
  signal: AbortSignal,
): Promise<RawRoadRoute[]> {
  const params = new URLSearchParams({
    alternatives: "true",
    continue_straight: "false",
    geometries: "geojson",
    overview: "full",
    steps: "true",
  });
  const response = await fetch(
    OSRM_BASE + "/route/v1/driving/" + drivingCoordinates(pickup, dropoff) + "?" + params,
    { signal },
  );
  if (!response.ok) return [];
  const data = await response.json();
  return data.code === "Ok" ? parseRoadResponse(data) : [];
}

async function fetchOpenRouteServiceRoutes(
  pickup: RoutePoint,
  dropoff: RoutePoint,
  signal: AbortSignal,
): Promise<RawRoadRoute[]> {
  const response = await fetch("https://api.openrouteservice.org/v2/directions/driving-car/geojson", {
    method: "POST",
    signal,
    headers: {
      Accept: "application/json, application/geo+json",
      Authorization: OPENROUTESERVICE_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      coordinates: [
        [pickup.longitude, pickup.latitude],
        [dropoff.longitude, dropoff.latitude],
      ],
      instructions: true,
      alternative_routes: { target_count: 3, share_factor: 0.6, weight_factor: 1.4 },
    }),
  });
  if (!response.ok) return [];
  const data = (await response.json()) as {
    features?: Array<{
      geometry?: { coordinates?: Coordinate[] };
      properties?: {
        summary?: { distance?: number; duration?: number };
        segments?: Array<{
          steps?: Array<{ instruction?: string; name?: string; distance?: number; duration?: number }>;
        }>;
      };
    }>;
  };

  return (data.features ?? []).map((feature) => {
    const summary = feature.properties?.summary;
    const steps = feature.properties?.segments?.flatMap((segment) => segment.steps ?? []) ?? [];
    return {
      routePath: coordinatesToPoints(feature.geometry?.coordinates ?? []),
      distanceKm: (summary?.distance ?? 0) / 1000,
      durationSeconds: summary?.duration ?? 0,
      estimatedMinutes: Math.max(1, Math.round((summary?.duration ?? 0) / 60)),
      pickupStreet: steps[0]?.name,
      dropoffStreet: steps[steps.length - 1]?.name,
      directions: steps.map((step) => ({
        title: step.instruction || "Continue on route",
        detail: formatStepDetail(step.distance ?? 0, step.duration ?? 0),
      })),
    };
  });
}

export function coordinatesToPoints(coordinates: Coordinate[]): GeoPoint[] {
  return coordinates.map(([longitude, latitude]) => ({ latitude, longitude }));
}

function formatStepDetail(distanceMeters: number, durationSeconds: number) {
  const distance =
    distanceMeters >= 1000 ? (distanceMeters / 1000).toFixed(1) + " km" : Math.round(distanceMeters) + " m";
  return durationSeconds < 60 ? distance : distance + ", about " + Math.round(durationSeconds / 60) + " min";
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
