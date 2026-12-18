import {
  buildRiskZones,
  evaluateLocation,
  MAX_SAFE_DROPOFF_DISTANCE_KM,
  RISK_RADIUS_KM,
} from "@/lib/ethicsEngine";
import {
  gapMeters,
  MAX_ROAD_GAP_METERS,
  OSRM_BASE,
  OSRM_DISABLED,
  validPoint,
  withRoutingDeadline,
} from "@/lib/routing";
import { reportToIncident } from "@/lib/tripReports";
import { getDangerRadius, getReportCenter } from "@/lib/reportUtils";
import type { GeoPoint, MapReport, ReportSeverity, RoutePoint } from "@/types";

export interface DangerZoneMatch {
  report: MapReport;
  center: GeoPoint;
  radiusKm: number;
  safetyBufferKm: number;
  distanceKm: number;
  insideZone: boolean;
}

export interface SafePointSuggestion {
  id: string;
  type: "pickup" | "dropoff";
  point: RoutePoint;
  originalPoint: RoutePoint;
  riskReport: MapReport;
  severity: ReportSeverity;
  distanceAwayKm: number;
  distanceToZoneCenterKm: number;
  safetyBufferKm: number;
  insideZone: boolean;
  reason: string;
}

export interface SafePointSuggestionWarning {
  id: string;
  type: SafePointSuggestion["type"];
  reason: string;
  riskReport: MapReport;
}

export interface SafePointSuggestionResult {
  suggestions: SafePointSuggestion[];
  warnings: SafePointSuggestionWarning[];
}

interface SafeRoadCandidate {
  point: RoutePoint;
  snappedDistanceMeters: number;
  candidateDistanceKm: number;
  distanceAwayKm: number;
  distanceToZoneCenterKm: number;
  score: number;
}

const MAX_SNAP_DISTANCE_METERS = 150;
const OUTSIDE_ZONE_EXTRA_KM = 0.025;

export function haversineDistance(start: GeoPoint, end: GeoPoint) {
  return gapMeters(start, end) / 1000;
}

export function destinationPoint(start: GeoPoint, bearingDegrees: number, distanceKm: number): GeoPoint {
  const radiusKm = 6371;
  const angularDistance = distanceKm / radiusKm;
  const bearing = toRadians(bearingDegrees);
  const startLat = toRadians(start.latitude);
  const startLon = toRadians(start.longitude);

  const lat = Math.asin(
    Math.sin(startLat) * Math.cos(angularDistance) +
      Math.cos(startLat) * Math.sin(angularDistance) * Math.cos(bearing),
  );
  const lon =
    startLon +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(startLat),
      Math.cos(angularDistance) - Math.sin(startLat) * Math.sin(lat),
    );

  return {
    latitude: toDegrees(lat),
    longitude: normalizeLongitude(toDegrees(lon)),
  };
}

export function isPointInsideDangerZone(point: GeoPoint, report: MapReport) {
  const center = getReportCenter(report);
  if (!center || report.status !== "active" || !isSuggestionSeverity(report.severity)) return false;
  const radiusKm = getDangerRadius(report) / 1000;
  const safetyBufferKm = getSafetyBufferKm(report.severity);
  return haversineDistance(point, center) < radiusKm + safetyBufferKm;
}

export function isPointInsideAnyDangerZone(point: GeoPoint, reports: MapReport[], ignoredReportId?: string) {
  return reports.some((report) => {
    if (report.id === ignoredReportId) return false;
    return isPointInsideDangerZone(point, report);
  });
}

export function getNearestDangerZone(point: GeoPoint, reports: MapReport[]): DangerZoneMatch | null {
  const matches = reports
    .filter((report) => report.status === "active" && isSuggestionSeverity(report.severity))
    .map((report) => {
      const center = getReportCenter(report);
      if (!center) return null;
      const radiusKm = getDangerRadius(report) / 1000;
      const safetyBufferKm = getSafetyBufferKm(report.severity);
      const distanceKm = haversineDistance(point, center);
      if (distanceKm > Math.max(radiusKm + safetyBufferKm, RISK_RADIUS_KM)) return null;
      return {
        report,
        center,
        radiusKm,
        safetyBufferKm,
        distanceKm,
        insideZone: distanceKm < radiusKm,
      } satisfies DangerZoneMatch;
    })
    .filter((match): match is DangerZoneMatch => match !== null)
    .sort((a, b) => {
      const severityDelta = severityRank(b.report.severity) - severityRank(a.report.severity);
      if (severityDelta !== 0) return severityDelta;
      return a.distanceKm - b.distanceKm;
    });

  return matches[0] ?? null;
}

export function calculateSafePointOutsideZone(point: RoutePoint, report: MapReport): RoutePoint | null {
  const center = getReportCenter(report);
  if (!center) return null;
  const radiusKm = getDangerRadius(report) / 1000;
  const safetyBufferKm = getSafetyBufferKm(report.severity);
  const bearing = bearingFromCenter(center, point);
  const safePoint = destinationPoint(center, bearing, radiusKm + safetyBufferKm + OUTSIDE_ZONE_EXTRA_KM);

  return {
    ...safePoint,
    label: `Alternative near ${shortLocationLabel(point.label)}`,
    source: "manual",
  };
}

export async function getSafePickupDropoffSuggestions(
  pickup: RoutePoint | null,
  dropoff: RoutePoint | null,
  reports: MapReport[],
  signal?: AbortSignal,
  only?: SafePointSuggestion["type"],
): Promise<SafePointSuggestionResult> {
  if (signal?.aborted) throw new DOMException("Trip changed", "AbortError");
  if (!pickup || !dropoff) return { suggestions: [], warnings: [] };
  const results = await Promise.all([
    only === "dropoff" ? null : createSuggestion("pickup", pickup, dropoff, reports, signal),
    only === "pickup" ? null : createSuggestion("dropoff", dropoff, pickup, reports, signal),
  ]);

  return {
    suggestions: results.filter(
      (result): result is SafePointSuggestion => result !== null && "point" in result,
    ),
    warnings: results.filter(
      (result): result is SafePointSuggestionWarning =>
        result !== null && "reason" in result && !("point" in result),
    ),
  };
}

export function generateSafePointCandidates(point: RoutePoint, dangerZone: DangerZoneMatch) {
  const baseBearing = bearingFromCenter(dangerZone.center, point);
  const bearings = uniqueBearings([
    baseBearing,
    baseBearing - 30,
    baseBearing + 30,
    baseBearing - 60,
    baseBearing + 60,
    baseBearing - 90,
    baseBearing + 90,
    0,
    45,
    90,
    135,
    180,
    225,
    270,
    315,
  ]);
  const distancesKm = [
    dangerZone.radiusKm + dangerZone.safetyBufferKm + OUTSIDE_ZONE_EXTRA_KM,
    Math.max(RISK_RADIUS_KM + 0.075, dangerZone.radiusKm + dangerZone.safetyBufferKm + 0.12),
  ];

  return distancesKm.flatMap((distanceKm) =>
    bearings.map((bearing) => destinationPoint(dangerZone.center, bearing, distanceKm)),
  );
}

interface Waypoint {
  location: [number, number];
  name?: string;
}

interface DriveTable {
  code: string;
  sources: Waypoint[];
  destinations: Waypoint[];
  durations: (number | null)[][];
}

function readWaypoint(waypoint: Waypoint | undefined): GeoPoint | null {
  if (!waypoint?.location) return null;
  const [longitude, latitude] = waypoint.location;
  const point = { latitude, longitude };
  return validPoint(point) ? point : null;
}

// One matrix query supplies road positions AND directional access for the full set of candidates.
// Row zero starts at the pickup for drop-offs. Column zero ends at the destination for pickups.
async function loadDriveTable(
  type: SafePointSuggestion["type"],
  partner: RoutePoint,
  candidates: GeoPoint[],
  signal?: AbortSignal,
) {
  if (OSRM_DISABLED) return null;
  const coordinates = [partner, ...candidates]
    .map((point) => point.longitude.toFixed(6) + "," + point.latitude.toFixed(6))
    .join(";");
  const direction = type === "dropoff" ? "sources=0" : "destinations=0";
  const url = OSRM_BASE + "/table/v1/driving/" + coordinates + "?" + direction + "&generate_hints=false";
  return withRoutingDeadline(signal, async (child) => {
    const response = await fetch(url, { signal: child });
    if (!response.ok) return null;
    const table: DriveTable = await response.json();
    if (table.code !== "Ok" || !table.sources || !table.destinations || !table.durations) return null;
    const fixedPoint = readWaypoint(type === "dropoff" ? table.sources[0] : table.destinations[0]);
    if (!fixedPoint || gapMeters(fixedPoint, partner) > MAX_ROAD_GAP_METERS) return null;
    return table;
  });
}

export async function findBestSafeRoadPoint(
  type: SafePointSuggestion["type"],
  originalPoint: RoutePoint,
  partnerPoint: RoutePoint | null,
  dangerZone: DangerZoneMatch,
  reports: MapReport[],
  signal?: AbortSignal,
) {
  if (!partnerPoint || !validPoint(partnerPoint) || !validPoint(originalPoint)) return null;
  const incidents = reports
    .filter((report) => report.status === "active" && getReportCenter(report))
    .map(reportToIncident);
  const zones = buildRiskZones(incidents);
  const levelRank = { Normal: 0, Caution: 1, Danger: 2 };
  const rank = (point: GeoPoint) =>
    levelRank[evaluateLocation(point.latitude, point.longitude, incidents, zones).label];
  const requestedRank = rank(originalPoint);
  if (!requestedRank) return null;
  const candidates = generateSafePointCandidates(originalPoint, dangerZone).filter(
    (point) =>
      haversineDistance(point, originalPoint) <= MAX_SAFE_DROPOFF_DISTANCE_KM + MAX_SNAP_DISTANCE_METERS / 1000,
  );
  if (!candidates.length) return null;
  const table = await loadDriveTable(type, partnerPoint, candidates, signal);
  if (!table) return null;

  const validCandidates: SafeRoadCandidate[] = [];
  candidates.forEach((candidate, index) => {
    const row = type === "dropoff" ? 0 : index + 1;
    const column = type === "dropoff" ? index + 1 : 0;
    const seconds = table.durations[row]?.[column];
    if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return;
    const road = type === "dropoff" ? table.destinations[column] : table.sources[row];
    const snappedPoint = readWaypoint(road);
    if (!snappedPoint) return;
    const snappedDistanceMeters = gapMeters(candidate, snappedPoint);
    if (snappedDistanceMeters > MAX_SNAP_DISTANCE_METERS) return;
    const distanceAwayKm = haversineDistance(originalPoint, snappedPoint);
    if (distanceAwayKm > MAX_SAFE_DROPOFF_DISTANCE_KM || distanceAwayKm < 0.01) return;
    if (!validateRoadAccessibleSafePoint(snappedPoint, dangerZone, reports)) return;

    // Re-evaluate the actual street with the same evidence used in the assessment.
    const candidateRank = rank(snappedPoint);
    if (candidateRank >= requestedRank) return;
    validCandidates.push({
      point: { ...snappedPoint, label: road.name?.trim() || "Nearby road", source: "manual" },
      snappedDistanceMeters,
      candidateDistanceKm: snappedDistanceMeters / 1000,
      distanceAwayKm,
      distanceToZoneCenterKm: haversineDistance(snappedPoint, dangerZone.center),
      score: candidateRank * 2000 + distanceAwayKm * 1000 + snappedDistanceMeters,
    });
  });
  return validCandidates.sort((a, b) => a.score - b.score)[0] ?? null;
}

export function validateRoadAccessibleSafePoint(
  point: GeoPoint,
  dangerZone: DangerZoneMatch,
  reports: MapReport[],
) {
  const minimumDistanceKm = dangerZone.radiusKm + dangerZone.safetyBufferKm;
  if (haversineDistance(point, dangerZone.center) <= minimumDistanceKm) return false;
  return !isPointInsideAnyDangerZone(point, reports, dangerZone.report.id);
}

async function createSuggestion(
  type: SafePointSuggestion["type"],
  point: RoutePoint | null,
  partnerPoint: RoutePoint | null,
  reports: MapReport[],
  signal?: AbortSignal,
): Promise<SafePointSuggestion | SafePointSuggestionWarning | null> {
  if (!point) return null;
  const dangerZone = getNearestDangerZone(point, reports);
  if (!dangerZone) return null;

  const safeRoadPoint = await findBestSafeRoadPoint(type, point, partnerPoint, dangerZone, reports, signal);
  if (!safeRoadPoint) {
    return {
      id: `${type}-${dangerZone.report.id}-warning`,
      type,
      riskReport: dangerZone.report,
      reason: "Could not confirm a nearby road with higher confidence. Check the map or choose another point.",
    } satisfies SafePointSuggestionWarning;
  }

  const severityLabel =
    dangerZone.report.severity === "critical" || dangerZone.report.severity === "high"
      ? "low-confidence"
      : "uncertain";

  return {
    id: `${type}-${dangerZone.report.id}`,
    type,
    point: safeRoadPoint.point,
    originalPoint: point,
    riskReport: dangerZone.report,
    severity: dangerZone.report.severity,
    distanceAwayKm: safeRoadPoint.distanceAwayKm,
    distanceToZoneCenterKm: safeRoadPoint.distanceToZoneCenterKm,
    safetyBufferKm: dangerZone.safetyBufferKm,
    insideZone: dangerZone.insideZone,
    reason: `Original ${endpointLabel(type)} is ${dangerZone.insideZone ? "inside" : "too close to"} a ${severityLabel} area.`,
  } satisfies SafePointSuggestion;
}

function endpointLabel(type: SafePointSuggestion["type"]) {
  return type === "dropoff" ? "drop-off" : "pickup";
}

function getSafetyBufferKm(severity: ReportSeverity) {
  if (severity === "critical") return 0.15;
  if (severity === "high") return 0.1;
  if (severity === "medium") return 0.075;
  return 0;
}

function isSuggestionSeverity(severity: ReportSeverity) {
  return severity === "medium" || severity === "high" || severity === "critical";
}

function bearingFromCenter(center: GeoPoint, point: GeoPoint) {
  if (haversineDistance(center, point) < 0.005) return 45;
  const startLat = toRadians(center.latitude);
  const endLat = toRadians(point.latitude);
  const lonDelta = toRadians(point.longitude - center.longitude);
  const y = Math.sin(lonDelta) * Math.cos(endLat);
  const x = Math.cos(startLat) * Math.sin(endLat) - Math.sin(startLat) * Math.cos(endLat) * Math.cos(lonDelta);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

function uniqueBearings(values: number[]) {
  const seen = new Set<number>();
  return values
    .map((value) => Math.round(((value % 360) + 360) % 360))
    .filter((bearing) => {
      if (seen.has(bearing)) return false;
      seen.add(bearing);
      return true;
    });
}

function severityRank(severity: ReportSeverity) {
  if (severity === "critical") return 3;
  if (severity === "high") return 2;
  if (severity === "medium") return 1;
  return 0;
}

function shortLocationLabel(label: string) {
  return label.split(",").slice(0, 2).join(",").trim() || "selected location";
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number) {
  return (radians * 180) / Math.PI;
}

function normalizeLongitude(longitude: number) {
  return ((longitude + 540) % 360) - 180;
}
