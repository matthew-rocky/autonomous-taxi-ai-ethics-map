import { useEffect, useMemo, useState } from "react";
import { createScenarios } from "@/data/scenarios";
import { roads, walks } from "@/data/ottawaRoutes";
import { analyzeAllScenarios, buildRiskZones, evaluateLocation } from "@/lib/ethicsEngine";
import {
  buildRoadRoutingResult,
  fetchRoadRouteOptions,
  gapMeters,
  type RoadRoutingResult,
  type RoadOption,
} from "@/lib/routing";
import { buildWalk, estimateWalk, fetchWalk, type WalkLeg } from "@/lib/walk";
import { incidentToReport, reportToIncident } from "@/lib/tripReports";
import { reverseGeocodePoint } from "@/lib/reverseGeocoding";
import type { Destination, GeoPoint, MapReport, RoutePoint, ScenarioAnalysis } from "@/types";

export const origin: RoutePoint = {
  latitude: 45.416728,
  longitude: -75.716265,
  label: "Canadian War Museum",
  source: "manual",
};
const titles = [
  "Downtown after dark",
  "Changing conditions",
  "Daytime on the Hill",
  "Late-night crowds",
  "Civic demonstration",
  "Nightlife on Elgin",
  "A single report",
  "Blocked mall entrance",
  "Mixed campus reports",
];
export function presets() {
  return analyzeAllScenarios(createScenarios()).map((s, i) => ({ ...s, scenarioName: titles[i] }));
}
export function asPoint(d: Destination): RoutePoint {
  return { label: d.name, source: "manual", latitude: d.latitude, longitude: d.longitude };
}

export const coordLabel = (p: GeoPoint) => p.latitude.toFixed(5) + ", " + p.longitude.toFixed(5);
export const distanceLabel = (m: number) => (m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(2) + " km");
export const confidenceNames = { red: "Low confidence", orange: "Use caution", white: "Normal confidence" };
export function usePointName(point: RoutePoint) {
  const [address, setAddress] = useState<{ point: RoutePoint; name: string }>();
  useEffect(() => {
    if (point.source !== "map" && point.source !== "geolocation") return;
    const c = new AbortController();
    const timer = window.setTimeout(() => {
      reverseGeocodePoint(point, c.signal)
        .then((a) => {
          if (!c.signal.aborted && a) setAddress({ point, name: "Near " + a.split(",")[0] });
        })
        .catch(() => {
          /* Coordinates remain available when lookup is offline. */
        });
    }, 550);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [point]);
  return useMemo(
    () => (address?.point === point ? { ...point, label: address.name } : point),
    [point, address],
  );
}

// Keep the full evidence separate from marker and overlay visibility.
export function useEvidence(
  base: ScenarioAnalysis,
  requested: RoutePoint,
  additions: MapReport[],
  resolved: string[],
) {
  return useMemo(() => {
    const reports = [...additions, ...base.scenario.incidents.map(incidentToReport)].filter(
      (r) => !resolved.includes(r.id),
    );
    const incidents = reports.map(reportToIncident);
    const zones = buildRiskZones(incidents);
    const custom = gapMeters(requested, base.destination) > 1 || requested.label !== base.destination.name;
    const destination: Destination = custom
      ? {
          name: requested.label,
          latitude: requested.latitude,
          longitude: requested.longitude,
          category: "Custom",
          description: "Rider-selected destination.",
        }
      : base.destination;
    const evaluation = evaluateLocation(requested.latitude, requested.longitude, incidents, zones, destination);
    const analysis: ScenarioAnalysis = {
      scenarioName: custom ? "Custom trip" : base.scenarioName,
      scenario: {
        ...base.scenario,
        incidents,
        destination: requested.label,
        summary: custom
          ? "Rider-selected destination using reports from " + base.scenarioName + "."
          : base.scenario.summary,
      },
      destination,
      evaluation,
      zones,
    };
    return { analysis, reports };
  }, [base, requested, additions, resolved]);
}

function decode(encoded: string) {
  let index = 0,
    lon = 0,
    lat = 0;
  const result: [number, number][] = [];
  function read() {
    let n = 0,
      shift = 0,
      b;
    do {
      b = encoded.charCodeAt(index++) - 63;
      n |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return n & 1 ? ~(n >> 1) : n >> 1;
  }
  while (index < encoded.length) {
    lon += read();
    lat += read();
    result.push([lon / 1e6, lat / 1e6]);
  }
  return result;
}
function savedKey(p: GeoPoint) {
  return Object.keys(roads).find(
    (k) => roads[k].request[0] === p.longitude && roads[k].request[1] === p.latitude,
  );
}
export function snapshot(from: RoutePoint, to: RoutePoint, reports: MapReport[]) {
  const road = roads[savedKey(to) ?? ""];
  if (!road || gapMeters(from, origin) > 0.1) return null;
  return buildRoadRoutingResult(
    road.paths.map((p) => ({
      routePath: decode(p.path).map(([longitude, latitude]) => ({ longitude, latitude })),
      durationSeconds: p.seconds,
      estimatedMinutes: Math.round(p.seconds / 60),
      distanceKm: p.meters / 1000,
      pickupStreet: "Vimy Place",
      dropoffStreet: road.street,
      directions: p.via.map((title, i) => ({ title, detail: i ? "Continue via" : "Start on" })),
    })),
    from,
    to,
    reports,
    "osrm-demo",
    "Saved OSRM route",
  );
}

const names: Record<string, string> = {
  arts: "National Arts Centre",
  bridge: "Mackenzie King Bridge access",
  canal: "Colonel By Drive",
  queen: "Albert Street at Metcalfe",
};
const candidates: RoutePoint[] = Object.entries(names).map(([key, label]) => ({
  longitude: roads[key].request[0],
  latitude: roads[key].request[1],
  label,
  source: "manual",
}));
const rank = { Danger: 2, Caution: 1, Normal: 0 };
export function isImprovement(point: GeoPoint, s: ScenarioAnalysis) {
  const proposed = evaluateLocation(point.latitude, point.longitude, s.scenario.incidents, s.zones);
  return (
    !proposed.insideZone &&
    rank[proposed.label] < rank[s.evaluation.label] &&
    proposed.incidentCount <= s.evaluation.incidentCount
  );
}
export function findAlternative(s: ScenarioAnalysis): RoutePoint | null {
  if (s.evaluation.label === "Normal") return null;
  const known = savedKey(s.destination);
  const choices = [...candidates, ...s.evaluation.saferDropoffs.map(asPoint)];
  // Prioritize stops with a measured route to this destination.
  const sorted = choices
    .map((point) => {
      const gap = gapMeters(point, s.destination);
      const saved = !!walks[savedKey(point) + "-" + known];
      const cost = (saved ? 0 : 2000) + gap;
      return { point, gap, cost };
    })
    .filter((c) => c.gap >= 40 && c.gap <= 900)
    .sort((a, b) => a.cost - b.cost);
  return sorted.find((c) => isImprovement(c.point, s))?.point ?? null;
}

export function useRoad(from: RoutePoint, to: RoutePoint | null, reports: MapReport[], retry: number) {
  const trip = useMemo(() => ({ from, to, reports, retry }), [from, to, reports, retry]);
  const local = useMemo(() => (to ? snapshot(from, to, reports) : null), [from, to, reports]);
  const [live, setLive] = useState<{ trip: typeof trip; result: RoadRoutingResult | null }>();
  const same = to && gapMeters(from, to) < 4;
  useEffect(() => {
    if (local || !to || same) return;
    const c = new AbortController();
    const finish = (result: RoadRoutingResult | null) => {
      if (!c.signal.aborted) setLive({ trip, result });
    };
    const t = window.setTimeout(() => {
      fetchRoadRouteOptions(from, to, reports, c.signal)
        .then(finish)
        .catch(() => finish(null));
    }, 180);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [trip, local, from, to, reports, same]);
  return {
    result: local ?? (live?.trip === trip ? live.result : null),
    loading: !!to && !same && !local && live?.trip !== trip,
    same,
  };
}

export function savedWalk(road: RoadOption, target: RoutePoint, requested: RoutePoint) {
  const leg = walks[savedKey(target) + "-" + savedKey(requested)];
  if (!leg) return null;
  return buildWalk(road.dropoffPoint, requested, { ...leg, geometry: { coordinates: decode(leg.path) } });
}

export function useWalk(road: RoadOption | null, target: RoutePoint, requested: RoutePoint) {
  const sample = useMemo(() => (road ? savedWalk(road, target, requested) : null), [road, requested, target]);
  const [data, setData] = useState<{ road: RoadOption; requested: RoutePoint; walk: WalkLeg }>();
  const tiny = !!road && gapMeters(road.dropoffPoint, requested) < 4;
  useEffect(() => {
    if (!road || tiny || sample || gapMeters(road.dropoffPoint, requested) < 16) return;
    const c = new AbortController();
    const timer = window.setTimeout(() => {
      fetchWalk(road.dropoffPoint, requested, c.signal)
        .then((walk) => {
          if (!c.signal.aborted) setData({ road, requested, walk });
        })
        .catch(() => {});
    }, 140);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [road, requested, tiny, sample]);
  return useMemo(
    () =>
      !road || tiny
        ? null
        : (sample ??
          (data?.road === road && data.requested === requested
            ? data.walk
            : estimateWalk(road.dropoffPoint, requested))),
    [road, requested, sample, tiny, data],
  );
}
