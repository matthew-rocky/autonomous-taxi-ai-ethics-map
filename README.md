# RoboCab · Autonomous Taxi AI Ethics Map

[Open the Ottawa simulation](https://matthew-rocky.github.io/autonomous-taxi-ai-ethics-map/)

**Where should an autonomous taxi stop when the closest curb is also the most uncertain?**

RoboCab explores that question through nine Ottawa scenarios. Riders can compare a shorter walk with a stop farther from a cluster of reported concerns. The map keeps the requested destination visible while the taxi’s stopping point changes.

This academic prototype uses fictional incidents and real street geometry. It cannot verify current conditions, curb access or the accessibility of a walking route.

## Compare driving routes

[Try the Canadian War Museum to Champlain Avenue trip](https://matthew-rocky.github.io/autonomous-taxi-ai-ethics-map/?trip=champlain). The fastest drive via Rideau Street crosses both simulated zones. Choose **A** through Gatineau or **B** via Vanier Parkway to preview a detour to the same curb. Open **Route details** for times, distances and exclusions.

The map shows each distinct route the planner finds for the selected stop. Blue marks the chosen drive, lavender marks other available drives and dashed red marks blocked routes. Saved examples use recorded road geometry. Custom trips request alternatives from the routing service. If a route is blocked and both ends are clear, the planner can test additional waypoints around the zones. The search is bounded and cannot enumerate every possible street combination.

The [route checker](src/lib/avoidance.ts) tests every line segment against the displayed zones and a 10 m buffer, even with the zone layer hidden. A blocked drive cannot be previewed. If the requested curb is unreachable, the planner looks for a different stop. If no clear route is available, the taxi stays put. Walking is assessed separately. Amber dots highlight walks that may enter a flagged area.

## Try the ByWard Market trip

1. Open **Trip map** with **Downtown after dark** selected. The rider is travelling from the Canadian War Museum to ByWard Market.
2. Select **Closest stop**. These routes are blocked because the curb falls inside a flagged zone. The closest road stop is on Clarence Street, about 29 m from the destination in a straight line. The walking route covers **44 m**, about one minute. Select **View drop-off** to zoom in on the walk. Open **Route details** to compare the two sets of coordinates.
3. Switch to **Suggested stop** and select **Preview trip**. The taxi stops near the National Arts Centre, outside the flagged area. The remaining walk takes about 15 minutes and still enters the flagged area. How would that affect a rider with limited mobility?
4. Open **Assessment** to inspect the simulated reports behind the recommendation. **Decision brief** exports the current trip, evidence summary and operator responsibilities as Markdown or JSON.
5. Open **Compare** to see how the decision changes across all nine scenarios. Try **Daytime on the Hill** and **Mixed campus reports** for different levels of uncertainty.

On a phone, drag the trip panel up to edit the trip or down to see more of the map. Switching views keeps the current trip. Selecting a scenario or resetting it clears trip edits and added reports.

## Experiment with the evidence

- **Edit the trip.** Click or tap the map, then choose **Set pickup** or **Set drop-off**. The map toolbar also lets you choose an endpoint first. Select an existing pin or a trip field to search for a place. You can also use your current location for pickup with browser permission.
- **Change the map.** Hide report pins, place labels or uncertainty zones. These controls affect visibility only.
- **Change the evidence.** Use **Report a concern** to add a simulated incident at the pickup, requested drop-off or a separate map pin. Open the confidence card to resolve or restore reports and see how the assessment changes.

## How the decision works

A rule-based [assessment model](src/lib/ethicsEngine.ts) weighs reports within 480 m of the requested destination. It considers severity, distance, recency, verification, incident type and corroboration. Nearby clusters also form zones that can influence the result. The weighted signal score measures the strength of the evidence. It has no fixed upper bound and does not estimate the probability of harm.

| Confidence at the destination | Response in the simulation |
| --- | --- |
| Normal confidence | Keep the destination and check curb access on arrival. Missing reports cannot establish safety. |
| Use caution | Explain the uncertainty and review the available stops with the rider. |
| Low confidence | Look for an alternative. Flag the original stop for operator review. Drives through a flagged zone remain blocked. |

The [trip planner](src/lib/trip.ts) checks the road endpoint of a proposed stop. It must fall outside flagged zones, receive a better rating and have no more nearby reports than the original destination. **Closest stop** refers to the road endpoint returned for the requested pin. A route service cannot confirm that stopping there is legal or physically possible.

## Ethics lab

The lab connects three design methods to the trip.

- **Value mapping** [3, 4] explores how the same stop affects rider accessibility, pedestrian safety, emergency access, operator accountability and community privacy.
- **Metaphor hacking** [1] asks how a cautious local guide would explain uncertainty and discuss the remaining walk with a rider.
- **Social failure mode analysis** [2] examines how a taxi can reach the correct location and still fail the rider, for example by leaving them with an inaccessible walk.

These questions bring autonomous vehicle ethics [5] into everyday decisions about where a trip ends.

## Run locally

The app uses React, TypeScript, Leaflet and Vite. Use Node.js 20 and npm to match the GitHub Pages build. The default demo needs no API key or application server.

```bash
git clone https://github.com/matthew-rocky/autonomous-taxi-ai-ethics-map.git
cd autonomous-taxi-ai-ethics-map
npm ci
npm run dev
```

Open the URL printed by Vite. Run the following commands from the project directory to test, build and preview the production site.

```bash
npm test
npm run build
npm run preview
```

The [test suite](tests/trips.mjs) checks all nine scenarios, the road and walking endpoints, route ranking, blocked drives, detour searches and report placement using saved data and a simulated routing service.

The [deployment workflow](.github/workflows/deploy.yml) publishes the contents of `dist/` on pushes to `main`. The original Streamlit prototype remains in [legacy_streamlit/](legacy_streamlit/).

## Data, privacy and limitations

- [Scenario reports](src/data/scenarios.ts) are fictional. Reports added during a session stay in the current tab. Exported briefs contain trip locations and evidence summaries, excluding free-form report notes.
- The [Ottawa–Gatineau map](src/data/ottawa/README.md) uses data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), via [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/). For street detail and views beyond local coverage, the browser requests visible [OpenStreetMap tiles](https://www.openstreetmap.org/).
- [Saved driving and walking routes](src/data/ottawaRoutes.ts) and [additional roads](src/data/ottawaAlternatives.ts) use [OSRM](https://project-osrm.org/) and OpenStreetMap data. They reflect a snapshot of the street network. Travel times exclude live traffic and individual mobility needs.
- Custom searches and trips can send search terms or coordinates to [Nominatim](https://nominatim.openstreetmap.org/), [OSRM](https://router.project-osrm.org/) and the [OpenStreetMap Germany walking router](https://routing.openstreetmap.de/). These services depend on network availability. When a pedestrian route is unavailable, the app labels the straight-line estimate.
- The prototype illustrates a proposed operator review policy. It does not dispatch vehicles, verify incidents or conduct human reviews.

## Academic References

This prototype is inspired by research in value-sensitive design, metaphor hacking, social failure modes, autonomous vehicle ethics, and accountability in human-automation systems.

[1] M. Jones and J. Millar, “Hacking Metaphors in the Anticipatory Governance of Emerging Technology: The Case of Regulating Robots,” in *The Oxford Handbook of Law, Regulation and Technology*, Oxford University Press, 2017. [DOI](https://doi.org/10.1093/oxfordhb/9780199680832.013.34)

[2] J. Millar, “Social Failure Modes in Technology and the Ethics of AI: An Engineering Perspective,” in *The Oxford Handbook of Ethics of AI*, Oxford University Press, 2020, pp. 442–461. [DOI](https://doi.org/10.1093/oxfordhb/9780190067397.013.28)

[3] B. Friedman, P. H. Kahn Jr., and A. Borning, “Value Sensitive Design: Theory and Methods,” University of Washington, 2003. [PDF](https://research.cs.vt.edu/ns/cs5724papers/6.theoriesofuse.cwaandvsd.friedman.vsd.pdf)

[4] B. Friedman and D. G. Hendry, *Value Sensitive Design: Shaping Technology with Moral Imagination*. MIT Press, 2019. [Publisher](https://mitpress.mit.edu/9780262537810/value-sensitive-design/)

[5] P. Lin, “Why Ethics Matters for Autonomous Cars,” in *Autonomes Fahren*, Springer Vieweg, 2015, pp. 69–85. [DOI](https://doi.org/10.1007/978-3-662-45854-9_4)

---

## Author

**Matthew Rocky**  
AI Engineer | M.S. Systems Science & Engineering — Interdisciplinary AI  
University of Ottawa

[GitHub · matthew-rocky](https://github.com/matthew-rocky)
