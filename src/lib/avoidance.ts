import { EARTH_RADIUS_KM } from "@/lib/ethicsEngine";
import type { GeoPoint, RiskZone } from "@/types";

// Local metric coordinates for Ottawa. A line can cross a circle with both vertices outside it.
const metresPerDegree = (EARTH_RADIUS_KM * 1000 * Math.PI) / 180;
const eastScale = (lat: number) => metresPerDegree * Math.cos((lat * Math.PI) / 180);
type Circle = Pick<RiskZone, "latitude" | "longitude" | "radiusM">;
type Interval = [number, number];

function clip(a: GeoPoint, b: GeoPoint, zone: Circle, buffer: number): Interval | null {
  const scale = eastScale(zone.latitude);
  const x = (a.longitude - zone.longitude) * scale;
  const y = (a.latitude - zone.latitude) * metresPerDegree;
  const dx = (b.longitude - a.longitude) * scale;
  const dy = (b.latitude - a.latitude) * metresPerDegree;
  const r = zone.radiusM + buffer;
  const lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return Math.hypot(x, y) <= r ? [0, 0] : null;

  const t = -(x * dx + y * dy) / lengthSquared;
  const offset = Math.hypot(x + dx * t, y + dy * t);
  if (offset > r + 1e-6) return null;
  const halfChord = Math.sqrt(Math.max(0, r * r - offset * offset) / lengthSquared);
  const start = Math.max(0, t - halfChord);
  const end = Math.min(1, t + halfChord);
  return start <= end ? [start, end] : null;
}

export function insideZone(point: GeoPoint, zones: Circle[], bufferMeters = 10) {
  return zones.some((zone) => clip(point, point, zone, bufferMeters) !== null);
}

export function measureZones(path: GeoPoint[], zones: Circle[], bufferMeters = 10) {
  const hits = new Set<Circle>();
  let meters = 0;
  if (!zones.length || !path.length) return { zoneHits: 0, zoneMeters: 0 };
  for (let i = 0; i < Math.max(1, path.length - 1); i++) {
    const a = path[i],
      b = path[i + 1] ?? a;
    const intervals: Interval[] = [];
    for (const zone of zones) {
      const interval = clip(a, b, zone, bufferMeters);
      if (interval) {
        hits.add(zone);
        intervals.push(interval);
      }
    }
    if (!intervals.length) continue;
    const length = Math.hypot(
      (b.longitude - a.longitude) * eastScale((a.latitude + b.latitude) / 2),
      (b.latitude - a.latitude) * metresPerDegree,
    );
    // Sum the union, so two overlapping circles never count the same metres twice.
    let covered = 0;
    for (const [start, end] of intervals.sort((a, b) => a[0] - b[0])) {
      meters += Math.max(0, end - Math.max(covered, start)) * length;
      covered = Math.max(covered, end);
    }
  }
  return { zoneHits: hits.size, zoneMeters: Math.round(meters) };
}

// These are waypoints for network queries, never drawn as routes. Every returned road
// must pass the same coordinate and segment tests as the original provider options.
export function detourCorridors(start: GeoPoint, end: GeoPoint, path: GeoPoint[], zones: Circle[]) {
  const obstacles = zones.filter((zone) => measureZones(path, [zone]).zoneHits);
  if (!obstacles.length) return [];

  const corridors: GeoPoint[][] = [];
  const eastbound = start.longitude < end.longitude;
  const west = eastbound ? start : end;
  const east = eastbound ? end : start;
  const crossesMarket = obstacles.some(
    (z) => Math.abs(z.longitude + 75.692) < 0.012 && Math.abs(z.latitude - 45.428) < 0.008,
  );
  if (crossesMarket && west.longitude < -75.702 && east.longitude > -75.683 && east.latitude > 45.426) {
    // Vanier Parkway south of Montreal Road, and the northern river crossing
    // through Gatineau. Separate gates on the northern corridor avoid a downtown return.
    corridors.push([{ longitude: -75.661701, latitude: 45.423213 }]);
    if (east.latitude > 45.436) {
      const north = [
        { longitude: -75.71041, latitude: 45.438515 },
        { longitude: -75.694326, latitude: 45.441925 },
      ];
      corridors.push(eastbound ? north : north.reverse());
    }
  }

  // Project the obstacle envelope along and across the trip. Ask for one corridor
  // on each side, with room for the provider to snap to a nearby street.
  const scale = eastScale((start.latitude + end.latitude) / 2);
  const dx = (end.longitude - start.longitude) * scale;
  const dy = (end.latitude - start.latitude) * metresPerDegree;
  const length = Math.hypot(dx, dy);
  if (length < 100) return corridors;
  const ux = dx / length,
    uy = dy / length;
  const projected = obstacles.map((z) => {
    const x = (z.longitude - start.longitude) * scale;
    const y = (z.latitude - start.latitude) * metresPerDegree;
    return { along: ux * x + uy * y, side: ux * y - uy * x, radius: z.radiusM };
  });
  const before = Math.max(length * 0.1, Math.min(...projected.map((p) => p.along - p.radius)));
  const after = Math.min(length * 0.9, Math.max(...projected.map((p) => p.along + p.radius)));
  const sides = [
    Math.min(...projected.map((p) => p.side - p.radius)) - 220,
    Math.max(...projected.map((p) => p.side + p.radius)) + 220,
  ].sort((a, b) => Math.abs(a) - Math.abs(b));

  if (before < after) {
    for (const side of sides) {
      const waypoints = [before, after].map((along) => ({
        longitude: Number((start.longitude + (ux * along - uy * side) / scale).toFixed(6)),
        latitude: Number((start.latitude + (uy * along + ux * side) / metresPerDegree).toFixed(6)),
      }));
      if (!waypoints.some((p) => insideZone(p, zones))) corridors.push(waypoints);
    }
  }
  return corridors.slice(0, 3);
}
