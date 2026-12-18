import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

// Exercise the same TypeScript modules as the app, without a browser or network access.
const vite = await createServer({
  mode: "test",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = (name) => vite.ssrLoadModule("/src/lib/" + name + ".ts");
const { asPoint, findAlternative, origin, presets, savedWalk, snapshot } = await load("trip");
const { buildRoadRoutingResult, gapMeters } = await load("routing");
const { evaluateLocation } = await load("ethicsEngine");
const { createRouteReport, getReportCenter } = await load("reportUtils");
const { incidentToReport, reportToIncident } = await load("tripReports");
const scenarios = presets();
const market = asPoint(scenarios[0].destination);

test("The nine saved scenarios include seven alternative stops", () => {
  assert.equal(scenarios.length, 9);
  assert.equal(scenarios.filter(findAlternative).length, 7);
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
      for (const road of result.options) {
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
  assert.equal(winner.options.length, 1);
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
