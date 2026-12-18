import { buildRiskZones, haversineKm } from "@/lib/ethicsEngine";
import { detourCorridors, insideZone, measureZones } from "@/lib/avoidance";
import { getReportCenter, reportToIncident } from "@/lib/tripReports";
import {
  calculateRouteSafetyScore,
  getReportsNearRoute,
  type EstimatedDirection,
  type EstimatedRouteOption,
  type RouteOptionSource,
} from "@/lib/routeRisk";
import type { GeoPoint, MapReport, RiskZone, RoutePoint } from "@/types";

export interface RawRoadRoute {
  routePath: GeoPoint[];
  distanceKm: number;
  estimatedMinutes: number;
  durationSeconds?: number;
  directions?: EstimatedDirection[];
  pickupStreet?: string;
  dropoffStreet?: string;
  viaStreets?: string[];
}

export interface RoadOption extends EstimatedRouteOption {
  routeKey: string;
  zoneHits: number;
  zoneMeters: number;
  blocked: boolean;
  viaLabel: string;
  viaStreets: string[];
  durationSeconds: number;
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
  providers.push({
    source: "openrouteservice",
    label: "OpenRouteService",
    fetch: fetchOpenRouteServiceRoutes,
  });
if (!OSRM_DISABLED) providers.push({ source: "osrm-demo", label: "OSRM", fetch: fetchOsrmDemoRoutes });

// Cache only street geometry in memory. Reassess against the complete report set every time.
const roadCache = new Map<string, RawRoadRoute[]>();

function routeZones(reports: MapReport[]) {
  return buildRiskZones(
    reports.filter((r) => r.status !== "resolved" && getReportCenter(r)).map(reportToIncident),
  );
}

export function needsDetour(result: RoadRoutingResult, reports: MapReport[], zones = routeZones(reports)) {
  if (OSRM_DISABLED || !result.options.some((o) => o.blocked)) return false;
  if (result.options.filter((o) => !o.blocked).length >= 2) return false;
  return result.options.some(
    (o) => o.blocked && !insideZone(o.pickupPoint, zones) && !insideZone(o.dropoffPoint, zones),
  );
}

function cacheRoutes(key: string, routes: RawRoadRoute[]) {
  if (roadCache.size >= 64) roadCache.delete(roadCache.keys().next().value!);
  roadCache.set(key, routes);
}

function asRaw(option: RoadOption): RawRoadRoute {
  return {
    routePath: option.routePath,
    estimatedMinutes: option.estimatedMinutes,
    durationSeconds: option.durationSeconds,
    distanceKm: option.distanceKm,
    pickupStreet: option.pickupPoint.label,
    dropoffStreet: option.dropoffPoint.label,
    directions: option.directions,
    viaStreets: option.viaStreets,
  };
}

export function mergeRoadResults(
  base: RoadRoutingResult,
  extra: RoadRoutingResult,
  pickup: RoutePoint,
  dropoff: RoutePoint,
  reports: MapReport[],
  zones = routeZones(reports),
): RoadRoutingResult {
  const merged = buildRoadRoutingResult(
    [...base.options, ...extra.options].map(asRaw),
    pickup,
    dropoff,
    reports,
    extra.source,
    extra.providerLabel,
    zones,
  );
  if (!merged) return extra;
  const originals = new Map([...extra.options, ...base.options].map((o) => [o.routeKey, o]));
  for (const option of merged.options) {
    const original = originals.get(option.routeKey);
    if (original) {
      option.source = original.source;
      option.providerLabel = original.providerLabel;
    }
  }
  return merged;
}

async function findDetours(
  initial: RoadRoutingResult,
  zones: RiskZone[],
  pickup: RoutePoint,
  dropoff: RoutePoint,
  reports: MapReport[],
  signal?: AbortSignal,
  onPartial?: (result: RoadRoutingResult) => void,
) {
  if (!needsDetour(initial, reports, zones)) return initial;
  const blocked = initial.options.find(
    (o) => o.blocked && !insideZone(o.pickupPoint, zones) && !insideZone(o.dropoffPoint, zones),
  );
  if (!blocked || insideZone(pickup, zones) || insideZone(dropoff, zones)) return initial;
  const corridors = detourCorridors(pickup, dropoff, blocked.routePath, zones);
  let result = initial;
  const deadline = Date.now() + 14000;
  for (const via of corridors) {
    if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
    if (result.options.filter((option) => !option.blocked).length >= 2 || deadline <= Date.now()) break;
    const key = "via:" + drivingCoordinates(pickup, dropoff, via);
    const cached = roadCache.get(key);
    if (!cached) onPartial?.(result);
    const routes =
      cached ??
      (await withRoutingDeadline(
        signal,
        (child) => fetchOsrmDemoRoutes(pickup, dropoff, child, via),
        Math.min(6500, deadline - Date.now()),
      ));
    if (!routes?.length) continue;
    const extra = buildRoadRoutingResult(routes, pickup, dropoff, reports, "osrm-demo", "OSRM", zones);
    if (!extra) continue;
    if (!cached) cacheRoutes(key, routes);
    result = mergeRoadResults(result, extra, pickup, dropoff, reports, zones);
  }
  return result;
}

export async function fetchRoadRouteOptions(
  pickup: RoutePoint,
  dropoff: RoutePoint,
  reports: MapReport[],
  signal?: AbortSignal,
  onPartial?: (result: RoadRoutingResult) => void,
  savedResult?: RoadRoutingResult | null,
  // Use the exact displayed zones throughout asynchronous street and detour requests.
  zones = routeZones(reports),
): Promise<RoadRoutingResult | null> {
  if (!validPoint(pickup) || !validPoint(dropoff)) return null;
  if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
  if (savedResult && !needsDetour(savedResult, reports, zones)) return savedResult;
  for (const provider of providers) {
    if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
    const key = provider.source + ":" + drivingCoordinates(pickup, dropoff);
    const cached = roadCache.get(key);
    const routes =
      cached ?? (await withRoutingDeadline(signal, (child) => provider.fetch(pickup, dropoff, child), 12000));
    if (!routes?.length) continue;
    const result = buildRoadRoutingResult(
      routes,
      pickup,
      dropoff,
      reports,
      provider.source,
      provider.label,
      zones,
    );
    if (!result) continue;
    if (!cached) cacheRoutes(key, routes);
    const initial = savedResult
      ? mergeRoadResults(savedResult, result, pickup, dropoff, reports, zones)
      : result;
    return findDetours(initial, zones, pickup, dropoff, reports, signal, onPartial);
  }
  return savedResult ? findDetours(savedResult, zones, pickup, dropoff, reports, signal, onPartial) : null;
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
  zones = routeZones(reports),
): RoadRoutingResult | null {
  if (!validPoint(pickup) || !validPoint(dropoff)) return null;
  const seen = new Set<string>();
  const keys = new Set<string>();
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
    const signature = path.map((p) => p.longitude + "," + p.latitude).join(";");
    if (seen.has(signature)) return [];
    seen.add(signature);
    const zonesCrossed = measureZones(path, zones);
    const risks = getReportsNearRoute(pickup, dropoff, reports, path);
    return [
      {
        route,
        ...zonesCrossed,
        routeKey: geometryKey(signature, keys),
        streets: streetNames(route),
        seconds,
        pickupGapMeters,
        dropoffGapMeters,
        safetyScore: calculateRouteSafetyScore(risks),
        nearbyDangerZones: risks.length,
      },
    ];
  });

  if (!candidates.length) return null;

  // Zone avoidance takes precedence over the confidence score and travel time.
  // Fastest and shortest are facts about all routes, including blocked ones.
  type Candidate = (typeof candidates)[number];
  const byTime = (a: Candidate, b: Candidate) =>
    a.seconds - b.seconds || a.route.distanceKm - b.route.distanceKm;
  const byDistance = (a: Candidate, b: Candidate) => a.route.distanceKm - b.route.distanceKm || byTime(a, b);
  candidates.sort(
    (a, b) =>
      a.zoneHits - b.zoneHits ||
      a.zoneMeters - b.zoneMeters ||
      b.safetyScore - a.safetyScore ||
      a.nearbyDangerZones - b.nearbyDangerZones ||
      byTime(a, b),
  );
  const fastest = [...candidates].sort(byTime)[0];
  const shortest = [...candidates].sort(byDistance)[0];
  const usedLabels = new Set<string>();
  const options = candidates.map((candidate, index): RoadOption => {
    const {
      route,
      routeKey,
      seconds,
      safetyScore,
      nearbyDangerZones,
      pickupGapMeters,
      dropoffGapMeters,
      zoneHits,
      zoneMeters,
    } = candidate;
    const blocked = zoneHits > 0;
    const path = route.routePath;
    const criteria: RoadOption["criteria"] = [];
    if (!blocked && index === 0) criteria.push("safest");
    if (candidate === fastest) criteria.push("fastest");
    if (candidate === shortest) criteria.push("shortest");
    // Retain the original enum for old renderers. Only routeKey identifies a distinct path.
    const id = criteria[0] ?? "fastest";
    const uniqueStreet = candidate.streets.find(
      (street) =>
        !usedLabels.has(street) &&
        !candidates.some((other) => other !== candidate && other.streets.includes(street)),
    );
    const fallback = candidate.streets[0] || "Route";
    let viaLabel = uniqueStreet || candidate.streets.find((s) => !usedLabels.has(s)) || fallback;
    for (let i = 2; usedLabels.has(viaLabel); i++) viaLabel = fallback + " · " + i;
    usedLabels.add(viaLabel);
    const name = blocked
      ? "Crosses flagged area"
      : index === 0
        ? "Preferred route"
        : candidate === fastest
          ? "Fastest route"
          : candidate === shortest
            ? "Shortest route"
            : "Alternative route";
    return {
      id,
      criteria,
      routeKey,
      name,
      zoneHits,
      zoneMeters,
      viaLabel,
      viaStreets: candidate.streets,
      blocked,
      badge:
        blocked || safetyScore < 45
          ? "Avoid if possible"
          : index === 0
            ? "Recommended"
            : candidate === fastest
              ? "Fastest"
              : candidate === shortest
                ? "Shortest"
                : "Alternative",
      distanceKm: route.distanceKm,
      durationSeconds: seconds,
      estimatedMinutes: Math.max(1, Math.round(seconds / 60)),
      safetyScore,
      nearbyDangerZones,
      description: blocked
        ? "This route intersects a flagged area or its 10 m buffer."
        : "This route avoids all modeled zones and their 10 m buffers.",
      routePath: path,
      pickupPoint: arrivalPoint(path[0], route.pickupStreet, pickup, pickupGapMeters),
      dropoffPoint: arrivalPoint(path[path.length - 1], route.dropoffStreet, dropoff, dropoffGapMeters),
      pickupGapMeters,
      dropoffGapMeters,
      source,
      providerLabel,
      isEstimated: source === "estimated",
      directions: route.directions,
    };
  });
  return { source, providerLabel, options };
}

// The complete geometry determines duplication. Hashing only shortens the UI key.
function geometryKey(signature: string, used: Set<string>) {
  let hash = 2166136261;
  for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
  const base = "road-" + (hash >>> 0).toString(36);
  let key = base;
  for (let i = 2; used.has(key); i++) key = base + "-" + i;
  used.add(key);
  return key;
}

function streetNames(route: RawRoadRoute) {
  const names = route.viaStreets ?? route.directions?.map((step) => step.title) ?? [];
  const all = [
    ...new Set(
      names.map((s) => s.trim().replace(/^promenade Vanier Parkway$/i, "Vanier Parkway")).filter(Boolean),
    ),
  ];
  // Prefer a recognizable through road over a brief side street shared by neighborhood approaches.
  const corridors = [
    "Vanier Parkway",
    "Autoroute de la Gatineau",
    "Highway 417",
    "Rideau Street",
    "Wellington Street",
    "Albert Street",
  ];
  const priority = (street: string) =>
    corridors.includes(street) ? corridors.indexOf(street) : corridors.length;
  all.sort((a, b) => priority(a) - priority(b));
  const middle = all.filter((name) => name !== route.pickupStreet && name !== route.dropoffStreet);
  return middle.length ? middle : all;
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
      dropoffStreet: data.waypoints?.[data.waypoints.length - 1]?.name || steps[steps.length - 1]?.name,
      viaStreets: [...steps]
        .sort((a, b) => b.distance - a.distance)
        .map((step) => step.name || "")
        .filter(Boolean),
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

function drivingCoordinates(pickup: GeoPoint, dropoff: GeoPoint, via: GeoPoint[] = []) {
  return [pickup, ...via, dropoff].map((p) => p.longitude + "," + p.latitude).join(";");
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
  via: GeoPoint[] = [],
): Promise<RawRoadRoute[]> {
  const params = new URLSearchParams({
    alternatives: via.length ? "false" : "3",
    continue_straight: via.length ? "true" : "false",
    geometries: "geojson",
    overview: "full",
    steps: "true",
  });
  const response = await fetch(
    OSRM_BASE + "/route/v1/driving/" + drivingCoordinates(pickup, dropoff, via) + "?" + params,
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
      viaStreets: [...steps]
        .sort((a, b) => (b.distance ?? 0) - (a.distance ?? 0))
        .map((step) => step.name || "")
        .filter(Boolean),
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
