import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

// Exercise the same TypeScript modules as the app, without a browser or network access.
const vite = await createServer({
  mode: "test",
  // Keep local credentials, router settings and .env files out of the mocked service test.
  envDir: false,
  define: {
    "import.meta.env.VITE_MAPBOX_TOKEN": '""',
    "import.meta.env.VITE_OPENROUTESERVICE_KEY": '""',
    "import.meta.env.VITE_OSRM_DEMO_DISABLED": '"false"',
  },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = (name) => vite.ssrLoadModule("/src/lib/" + name + ".ts");
const { asPoint, findAlternative, origin, presets, savedWalk, snapshot } = await load("trip");
const { buildRoadRoutingResult, fetchRoadRouteOptions, gapMeters, needsDetour } = await load("routing");
const { insideZone, measureZones } = await load("avoidance");
const { evaluateLocation } = await load("ethicsEngine");
const { createRouteReport, getReportCenter } = await load("reportUtils");
const { incidentToReport, reportToIncident } = await load("tripReports");
const scenarios = presets();
const market = asPoint(scenarios[0].destination);

test("The nine saved scenarios include seven alternative stops", () => {
  assert.equal(scenarios.length, 9);
  assert.equal(scenarios.filter((s) => findAlternative(s)).length, 7);
});

for (const scenario of scenarios) {
  test(scenario.scenarioName, () => {
    const requested = asPoint(scenario.destination);
    const reports = scenario.scenario.incidents.map(incidentToReport);
    const alternate = findAlternative(scenario);
    assert.equal(Boolean(alternate), scenario.evaluation.label !== "Normal");

    for (const target of [requested, alternate].filter(Boolean)) {
      const result = snapshot(origin, target, reports);
      assert.ok(result?.options.length, "Missing road to " + target.label);
      if (target === (alternate ?? requested)) {
        const preferred = result.options[0];
        assert.equal(preferred.blocked, false, "No unblocked approach to " + target.label);
        assert.equal(measureZones(preferred.routePath, scenario.zones).zoneHits, 0);
      }
      for (const road of result.options) {
        assert.equal(road.blocked, road.zoneHits > 0);
        if (road.blocked) assert.notEqual(road.badge, "Recommended");
        assert.ok(gapMeters(road.routePath[0], origin) < 1);
        assert.equal(gapMeters(road.routePath.at(-1), road.dropoffPoint), 0);
        assert.ok(gapMeters(road.dropoffPoint, target) < 100);
        if (target === alternate) {
          const stop = road.dropoffPoint;
          const actual = evaluateLocation(
            stop.latitude,
            stop.longitude,
            scenario.scenario.incidents,
            scenario.zones,
          );
          const rank = { Normal: 0, Caution: 1, Danger: 2 };
          assert.ok(rank[actual.label] < rank[scenario.evaluation.label], "No improvement at the actual curb");
          assert.equal(actual.insideZone, false);
        }
        const walk = savedWalk(road, target, requested);
        if (!walk && gapMeters(road.dropoffPoint, requested) < 16) continue;
        assert.ok(walk && !walk.isEstimated, "Missing pedestrian route from " + target.label);
        assert.equal(gapMeters(walk.routePath[0], road.dropoffPoint), 0);
        assert.equal(gapMeters(walk.routePath.at(-1), requested), 0);
        assert.ok(walk.minutes > 0 && walk.distanceMeters > 0);
      }
    }
  });
}

test("ByWard Market retains its requested pin beyond the Clarence Street curb", () => {
  const [road] = snapshot(origin, market, []).options;
  assert.equal(market.label, "ByWard Market");
  assert.equal(road.dropoffPoint.label, "Clarence Street");
  assert.equal(Math.round(road.dropoffGapMeters), 29);
  assert.equal(savedWalk(road, market, market).distanceMeters, 44);
  assert.equal(snapshot(market, market, []), null);
});

const route = (seconds, distanceKm, via) => ({
  routePath: [origin, via, market],
  distanceKm,
  durationSeconds: seconds,
  estimatedMinutes: Math.round(seconds / 60),
});
const rank = (routes) => buildRoadRoutingResult(routes, origin, market, [], "osrm-demo", "Test");

test("One route can win several criteria without duplicate cards or invented winners", () => {
  const fast = route(162, 2.8, { latitude: 45.425, longitude: -75.7 });
  const short = route(167, 2.5, { latitude: 45.42, longitude: -75.702 });
  const result = rank([short, fast, fast]);
  assert.deepEqual(
    result.options.map((o) => [o.distanceKm, o.criteria]),
    [
      [2.8, ["safest", "fastest"]],
      [2.5, ["shortest"]],
    ],
  );
  const winner = rank([short, { ...fast, distanceKm: 2.4 }]);
  assert.equal(winner.options.length, 2);
  assert.equal(winner.options[1].distanceKm, 2.5);
  assert.deepEqual(winner.options[1].criteria, []);
  assert.deepEqual(winner.options[0].criteria, ["safest", "fastest", "shortest"]);
});

test("Reject distant road endpoints instead of moving the rider's pins", () => {
  const wrong = { latitude: 45.38, longitude: -75.76 };
  const sample = route(220, 2.6, wrong);
  assert.equal(rank([{ ...sample, routePath: [origin, wrong] }]), null);
  assert.equal(rank([{ ...sample, routePath: [wrong, market] }]), null);
});

test("Pickup and drop-off reports stay at the correct end of the trip", () => {
  for (const [issueType, expected] of [
    ["Pickup issue", origin],
    ["Drop-off issue", market],
  ]) {
    const report = createRouteReport({
      pickup: origin,
      dropoff: market,
      issueType,
      urgency: "Medium",
      notes: "",
    });
    assert.equal(gapMeters(report, expected), 0);
    assert.equal(gapMeters(getReportCenter(report), expected), 0);
    assert.equal(gapMeters(reportToIncident(report), expected), 0);
  }
});

test("Segments can enter a zone between vertices, and overlaps count once", () => {
  // At the equator, 0.001° separates the centers by about 111 m.
  const point = (longitude) => ({ latitude: 0, longitude });
  const road = [point(-0.01), point(0.01)];
  const zones = [0, 0.001].map((lon) => ({ ...point(lon), radiusM: 200 }));
  assert.ok(road.every((p) => !insideZone(p, zones)));
  assert.deepEqual(measureZones(road, zones, 0), { zoneHits: 2, zoneMeters: 511 });
  assert.deepEqual(measureZones([road[0], point(0), road[1]], zones), { zoneHits: 2, zoneMeters: 531 });
});

test("A path 5 m outside a zone touches the drive buffer only", () => {
  const zones = [{ latitude: 0, longitude: 0, radiusM: 100 }];
  const path = [-0.002, 0.002].map((longitude) => ({ latitude: 105 / 111195, longitude }));
  assert.equal(measureZones(path, zones).zoneHits, 1);
  assert.equal(measureZones(path, zones, 0).zoneHits, 0);
});

const downtown = scenarios[0].scenario.incidents.map(incidentToReport);
const champlain = { latitude: 45.441594, longitude: -75.673803, label: "Champlain Avenue", source: "manual" };

test("All ByWard curb approaches are blocked, so no futile detours are requested", () => {
  const direct = snapshot(origin, market, downtown);
  assert.ok(direct.options.every((o) => o.blocked && !o.criteria.includes("safest")));
  assert.equal(needsDetour(direct, downtown), false);
});

test("The three Champlain routes put both clear roads ahead of the fastest road", () => {
  const { options } = snapshot(origin, champlain, downtown);
  assert.equal(new Set(options.map((o) => o.routeKey)).size, 3);
  assert.deepEqual(
    options.map((o) => o.zoneHits),
    [0, 0, 2],
  );
  assert.ok(options[0].criteria.includes("safest"));
  assert.equal(options[2].blocked, true);
  assert.ok(options[2].zoneMeters > 0);
  assert.deepEqual(options[2].criteria, ["fastest", "shortest"]);
  assert.notEqual(options[2].badge, "Recommended");
});

test("A blocked OSRM response triggers two corridor checks and caches the resulting roads", async (t) => {
  const { options } = snapshot(origin, champlain, downtown);
  const direct = options.find((o) => o.blocked);
  const detours = options.filter((o) => !o.blocked);
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const request = new URL(url);
    const stops = request.pathname.split("/").at(-1).split(";");
    requests.push(stops);
    // The direct query returns no alternatives, even though several were requested.
    const road = stops.length === 2 ? direct : detours[requests.length - 2];
    return Response.json({
      code: "Ok",
      waypoints: stops.map((_, i) => ({ name: i === stops.length - 1 ? "Champlain Avenue" : "Waypoint" })),
      routes: [
        {
          distance: road.distanceKm * 1000,
          duration: road.durationSeconds,
          geometry: { coordinates: road.routePath.map((p) => [p.longitude, p.latitude]) },
        },
      ],
    });
  });
  const pending = [];
  const result = await fetchRoadRouteOptions(origin, champlain, downtown, undefined, (partial) => {
    pending.push(partial.options.map((o) => o.blocked));
  });
  assert.deepEqual(pending, [[true], [false, true]]);
  assert.equal(requests.length, 3);
  assert.equal(requests[0].length, 2);
  assert.ok(requests.slice(1).every((stops) => stops.length > 2));
  assert.notDeepEqual(requests[1], requests[2]);
  assert.deepEqual(
    result.options.map((o) => o.routeKey),
    options.map((o) => o.routeKey),
  );
  assert.ok(result.options.every((o) => o.dropoffPoint.label === champlain.label));
  const cached = await fetchRoadRouteOptions(origin, champlain, downtown);
  assert.deepEqual(
    cached.options.map((o) => o.zoneHits),
    [0, 0, 2],
  );
  assert.equal(requests.length, 3);
  // Geometry can be reused, but the zone verdict must react to the current evidence.
  const cleared = await fetchRoadRouteOptions(origin, champlain, []);
  assert.equal(cleared.options[0].blocked, false);
  assert.equal(cleared.options[0].routeKey, direct.routeKey);
  assert.equal(requests.length, 3);
});
