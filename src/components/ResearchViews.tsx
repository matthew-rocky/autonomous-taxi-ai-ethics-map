import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowUpDown,
  Braces,
  Check,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Download,
  FileText,
  Footprints,
  Layers3,
  Map,
  Route,
  Scale,
  ShieldCheck,
  Signal,
  Users,
} from "lucide-react";
import type { ConfidenceLevel, ScenarioAnalysis, ViewMode } from "@/types";
import { haversineKm, RISK_RADIUS_KM } from "@/lib/ethicsEngine";
import { confidenceNames as levels, distanceLabel as formatMeters } from "@/lib/trip";
import "./research.css";

interface Trip {
  pickup: string;
  requested: string;
  stop: string;
  recommended: string | null;
  distanceKm: number | null;
  driveMinutes: number | null;
  walkMeters: number | null;
  walkMinutes: number | null;
  estimatedWalk: boolean;
  isDirect: boolean;
  blocked: boolean;
  via: string | null;
  routeCount: number;
  clearCount: number;
  zoneHits: number;
  walkEntersZone: boolean;
}

interface ResearchProps {
  view: Exclude<ViewMode, "map">;
  analysis: ScenarioAnalysis;
  analyses: ScenarioAnalysis[];
  onSelect: (index: number) => void;
  onView: (view: ViewMode) => void;
  onScenarios: () => void;
  trip: Trip;
}

const titles = {
  assessment: "Drop-off assessment",
  compare: "Compare scenarios",
  brief: "Decision brief",
  framework: "Ethics lab",
};
const radius = Math.round(RISK_RADIUS_KM * 1000);

function Badge({ level, destination }: { level: ConfidenceLevel; destination?: boolean }) {
  return (
    <span className={"rv-badge rv-" + level}>
      <i />
      {destination ? "Destination · " : ""}
      {levels[level]}
    </span>
  );
}

function Panel({
  children,
  title,
  icon,
  wide,
}: {
  children: ReactNode;
  title: string;
  icon: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className={"rv-panel" + (wide ? " rv-wide" : "")}>
      <h2>
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function routeReview(trip: Trip) {
  const hasRoute = trip.routeCount > 0;
  const status = trip.blocked ? "Route blocked" : hasRoute ? "Drive avoids flagged zones" : "Route unavailable";
  const road = trip.blocked
    ? `The selected route intersects ${trip.zoneHits} flagged ${trip.zoneHits === 1 ? "zone" : "zones"}. The taxi cannot drive this route. Driving preview is disabled.`
    : hasRoute
      ? "Destination confidence is assessed separately from the drive."
      : "No road route has been confirmed. Zone crossings cannot be assessed.";
  const options = hasRoute
    ? `${trip.clearCount} clear ${trip.clearCount === 1 ? "route" : "routes"} out of ${trip.routeCount} checked.`
    : "No driving options available.";
  const walk = trip.walkEntersZone
    ? trip.estimatedWalk
      ? "The estimated walk may enter a flagged zone. Confirm the pedestrian route with the rider."
      : "The walking path enters a flagged zone. Review the walk with the rider before choosing this stop."
    : trip.estimatedWalk
      ? "The walk is a straight-line estimate. Its actual exposure to flagged zones is unknown."
      : trip.walkMeters == null
        ? "No walking route has been confirmed."
        : trip.walkMeters === 0
          ? "No separate walking leg."
          : "The mapped walking path avoids the flagged zones.";
  return { status, road, options, walk };
}

function RouteReview({ trip }: { trip: Trip }) {
  const { status, road, options, walk } = routeReview(trip);
  return (
    <section className="rv-panel rv-wide rv-route-review">
      <div>
        <h2 className={trip.blocked ? "rv-blocked" : ""}>
          <Route />
          {status}
        </h2>
        {trip.via && <p className="rv-corridor">Via {trip.via}</p>}
        <p>
          {road} {options}
        </p>
      </div>
      <div>
        <h2 className={trip.walkEntersZone ? "rv-walk-warning" : ""}>
          <Footprints />
          Walk to destination
        </h2>
        <p>{walk}</p>
      </div>
    </section>
  );
}

function narrative({ analysis, trip }: ResearchProps) {
  const e = analysis.evaluation;
  const reason = e.incidentCount
    ? `${e.incidentCount} ${e.incidentCount === 1 ? "report falls" : "reports fall"} within ${radius} m of the requested destination. ${e.verifiedCount} ${e.verifiedCount === 1 ? "is" : "are"} verified. Average severity is ${e.averageSeverity.toFixed(1)} out of 5.`
    : `No simulated reports fall within ${radius} m of the destination. Conditions can still change.`;
  const walkText =
    trip.walkMeters && trip.walkMinutes
      ? `That leaves ${trip.estimatedWalk ? "an estimated " : ""}${formatMeters(trip.walkMeters)} on foot, about ${trip.walkMinutes} ${trip.walkMinutes === 1 ? "minute" : "minutes"}. Check that the rider can make the walk.`
      : "Check that the rider can reach the destination from the stop.";
  const advice = trip.blocked
    ? trip.clearCount > 0
      ? "Route blocked. Choose a different driving route that avoids flagged zones, or change the stop."
      : "Route blocked. None of the routes to this stop avoid the flagged zones. Choose a different stop or pickup."
    : !trip.routeCount
      ? "Confirm a driving route before reviewing this stop."
      : e.confidence.level === "white"
        ? "Keep the requested destination and check curb access on arrival."
        : trip.recommended && !trip.isDirect && trip.distanceKm != null
          ? `The proposed stop is ${trip.stop}. ${walkText}`
          : trip.recommended
            ? `Consider ${trip.recommended} as an alternative. Ask whether the remaining walk works for the rider.`
            : "Review the stop with the rider. No alternative has been confirmed.";
  const zone = e.insideZone
    ? "Inside a flagged zone"
    : e.nearZone
      ? "Near a flagged zone"
      : "Outside flagged zones";
  const override = trip.blocked
    ? "Reviewing the destination cannot authorize a blocked driving route."
    : e.confidence.overrideRequired
      ? "An operator would need to justify stopping at the original destination."
      : "No destination override is required.";
  return { reason, advice, zone, override };
}

function tripRows(trip: Trip) {
  const drive = [
    trip.driveMinutes != null && trip.driveMinutes + " min",
    trip.distanceKm != null && trip.distanceKm.toFixed(2) + " km",
  ]
    .filter(Boolean)
    .join(" · ");
  const walk = [
    trip.walkMinutes != null && trip.walkMinutes + " min",
    trip.walkMeters != null && formatMeters(trip.walkMeters),
  ]
    .filter(Boolean)
    .join(" · ");
  return [
    ["Pickup", trip.pickup],
    ["Requested destination", trip.requested],
    ["Selected stop", trip.stop],
    ...(trip.recommended && trip.recommended !== trip.stop ? [["Suggested stop", trip.recommended]] : []),
    [trip.blocked ? "Excluded drive" : "Drive", drive || "Unavailable"],
    [
      "Walk to destination",
      walk
        ? walk + (trip.estimatedWalk ? " · straight-line estimate" : "")
        : trip.distanceKm == null
          ? "Unavailable"
          : "At the destination",
    ],
  ];
}

function Facts({ rows }: { rows: string[][] }) {
  return (
    <dl className="rv-facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function localReports(analysis: ScenarioAnalysis) {
  const { latitude, longitude } = analysis.destination;
  return analysis.scenario.incidents
    .map((i) => ({ ...i, distance: haversineKm(i.latitude, i.longitude, latitude, longitude) }))
    .filter((i) => i.distance <= RISK_RADIUS_KM)
    .sort((a, b) => a.distance - b.distance);
}

function Assessment(props: ResearchProps) {
  const { analysis, trip, onView } = props;
  const e = analysis.evaluation;
  const { reason, advice, zone } = narrative(props);
  const reports = localReports(analysis);
  return (
    <div className="rv-grid">
      <section className="rv-panel rv-summary rv-wide">
        <div>
          <div className="rv-headline">
            <h2>{trip.requested}</h2>
            <Badge level={e.confidence.level} destination />
          </div>
          <p>{advice}</p>
          <button className="rv-link" onClick={() => onView("brief")}>
            Open decision brief <ArrowRight />
          </button>
        </div>
        <div className="rv-metrics">
          <div>
            <strong>{e.score.toFixed(2)}</strong>Signal score
          </div>
          <div>
            <strong>{e.incidentCount}</strong>Reports
          </div>
          <div>
            <strong>{e.verifiedCount}</strong>Verified
          </div>
        </div>
      </section>
      <RouteReview trip={trip} />
      <Panel title="Evidence at the destination" icon={<Signal />}>
        <p>{reason}</p>
        <p className="rv-note">
          {zone} · {analysis.zones.length} {analysis.zones.length === 1 ? "zone" : "zones"} in this scenario
        </p>
        <div className="rv-list">
          {reports.map((i) => (
            <div key={i.id}>
              <div className="rv-between">
                <b>{i.incidentType}</b>
                <span>{formatMeters(i.distance * 1000)}</span>
              </div>
              <p>{i.description}</p>
              <small>
                {i.verified ? "Verified" : "Unverified"} · Severity {i.severity}/5 ·{" "}
                {new Date(i.timestamp).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "America/Toronto",
                })}{" "}
                Ottawa time
              </small>
            </div>
          ))}
        </div>
        <details>
          <summary>How the model weighs reports</summary>
          <p>
            Reports carry more weight when they are close, recent, severe or corroborated. The model adds these
            contributions across {radius} m. Clusters and nearby zones also affect the final decision. The score
            has no fixed upper bound.
          </p>
        </details>
      </Panel>
      <Panel title="Ethical considerations" icon={<Scale />}>
        <p>
          Higher values indicate more need for review on a 0–100 scale. These scores do not measure the
          probability of harm.
        </p>
        <div className="rv-dimensions">
          {e.categoryBreakdown.map((item) => (
            <div key={item.key}>
              <div className="rv-between">
                <b>{item.name}</b>
                <span>{item.score}</span>
              </div>
              <div className="rv-bar">
                <i style={{ width: item.score + "%" }} />
              </div>
              <small>{item.summary}</small>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Who is affected" icon={<Users />}>
        <div className="rv-list">
          {e.stakeholderImpacts.map((item) => (
            <div key={item.stakeholder}>
              <b>{item.stakeholder}</b>
              <p>{item.impact}</p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel
        title={trip.blocked ? "Destination policy for a future clear route" : "Operator responsibilities"}
        icon={<ClipboardList />}
      >
        <Policy analysis={analysis} />
      </Panel>
    </div>
  );
}

function Policy({ analysis }: { analysis: ScenarioAnalysis }) {
  return (
    <div className="rv-list">
      {analysis.evaluation.governanceChecklist.map((item) => (
        <div key={item.label}>
          <div className="rv-between">
            <b>{item.label}</b>
            <span>{item.status}</span>
          </div>
          <p>{item.detail}</p>
        </div>
      ))}
    </div>
  );
}

function Compare({ analyses, onSelect }: ResearchProps) {
  const [filter, setFilter] = useState<"all" | ConfidenceLevel>("all");
  const [ranked, setRanked] = useState(true);
  const data = analyses
    .map((a, index) => ({ ...a, index }))
    .filter((a) => filter === "all" || filter === a.evaluation.confidence.level);
  if (ranked) data.sort((a, b) => b.evaluation.score - a.evaluation.score);
  const max = Math.max(...analyses.map((a) => a.evaluation.score), 0.01);
  return (
    <Panel title="Evidence by scenario" icon={<Signal />}>
      <p>
        Longer bars indicate stronger signals near the requested stop. The model also considers clusters and
        zones. Selecting a row starts a fresh trip and clears your edits and added reports.
      </p>
      <div className="rv-toolbar">
        <div className="rv-tabs">
          {(["all", "red", "orange", "white"] as const).map((k) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {k === "all" ? "All" : levels[k]}
            </button>
          ))}
        </div>
        <button className="rv-link" onClick={() => setRanked(!ranked)}>
          <ArrowUpDown />
          {ranked ? "Sort by scenario" : "Sort by score"}
        </button>
      </div>
      <div className="rv-compare rv-labels">
        <span>Scenario</span>
        <span>Weighted signal score</span>
        <span>Verified / total</span>
        <span>Confidence</span>
        <span />
      </div>
      {data.map(({ scenarioName, destination, evaluation: e, index }) => (
        <button className="rv-compare rv-result" key={scenarioName} onClick={() => onSelect(index)}>
          <span className="rv-name">
            <b>{destination.name}</b>
            <small>{scenarioName}</small>
          </span>
          <span className="rv-score">
            <span className="rv-bar">
              <i className={"rv-" + e.confidence.level} style={{ width: (e.score / max) * 100 + "%" }} />
            </span>
            {e.score.toFixed(2)}
          </span>
          <span className="rv-count">
            {e.incidentCount ? (
              <>
                {e.verifiedCount} / {e.incidentCount}
                <span> verified</span>
              </>
            ) : (
              "No reports"
            )}
          </span>
          <Badge level={e.confidence.level} />
          <ChevronRight />
        </button>
      ))}
      {!data.length && <p>No scenarios match this confidence level.</p>}
    </Panel>
  );
}

function saveFile(content: string, extension: "md" | "json") {
  const file = new Blob([content], {
    type: extension === "md" ? "text/markdown;charset=utf-8" : "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "RoboCab-Decision-Brief." + extension;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Brief(props: ResearchProps) {
  const { analysis, trip } = props;
  const e = analysis.evaluation;
  const decision = narrative(props);
  const rows = tripRows(trip);
  const review = routeReview(trip);
  // Include evidence without copying free-form rider notes into downloads.
  const evidence = localReports(analysis).map((i) => ({
    type: i.incidentType,
    severity: i.severity,
    verified: i.verified,
    timestamp: i.timestamp,
    distanceMeters: Math.round(i.distance * 1000),
    similarReports: i.similarReports,
  }));
  const documentData = {
    simulation: true,
    scenario: analysis.scenarioName,
    trip,
    confidence: levels[e.confidence.level],
    confidenceScope: "Requested destination",
    routeReview: review,
    evidence,
    signalScore: e.score,
    reportCount: e.incidentCount,
    verifiedCount: e.verifiedCount,
    radiusMeters: radius,
    ...decision,
    operatorOverrideRequired: e.confidence.overrideRequired,
    operatorOverrideScope: "Destination only. A blocked driving route remains excluded.",
    policy: e.governanceChecklist,
    considerations: e.categoryBreakdown,
    stakeholders: e.stakeholderImpacts,
  };
  const plain = (str: string) => str.replace(/[\n\r]/g, " ").replace(/[\\*_[\]<>`]/g, "\\$&");
  const md = [
    "# RoboCab decision brief",
    "Simulated trip · " + plain(analysis.scenarioName),
    "## Trip",
    ...rows.map(([k, v]) => "- " + k + " — " + plain(v)),
    "## " + review.status,
    ...(trip.via ? ["Via " + plain(trip.via)] : []),
    review.road,
    review.options,
    "## Walk to destination",
    review.walk,
    "## Destination assessment",
    levels[e.confidence.level] + " · " + decision.zone + " · Weighted signal score " + e.score.toFixed(2),
    decision.reason,
    plain(decision.advice),
    decision.override,
    ...evidence.map(
      (i) =>
        `- ${plain(i.type)} · ${i.distanceMeters} m · Severity ${i.severity}/5 · ${i.verified ? "Verified" : "Unverified"}`,
    ),
    trip.blocked ? "## Destination policy for a future clear route" : "## Operator responsibilities",
    ...e.governanceChecklist.map((x) => "- " + x.status + " — " + x.detail),
    "## Considerations",
    ...e.categoryBreakdown.map((x) => "- " + x.name + " — " + x.score + "/100"),
    "## Stakeholders",
    ...e.stakeholderImpacts.map((x) => "- " + x.stakeholder + " — " + x.impact),
    "This simulation uses illustrative reports. It cannot verify current street conditions.",
  ].join("\n\n");
  return (
    <div className="rv-grid">
      <section className="rv-panel rv-wide rv-export">
        <div>
          <div className="rv-headline">
            <h2>{trip.requested}</h2>
            <Badge level={e.confidence.level} destination />
          </div>
          <p>Export the current trip, evidence summary and operator responsibilities.</p>
        </div>
        <div className="rv-actions">
          <button className="rv-button" onClick={() => saveFile(md, "md")}>
            <FileText /> Markdown <Download />
          </button>
          <button className="rv-button" onClick={() => saveFile(JSON.stringify(documentData, null, 2), "json")}>
            <Braces /> JSON <Download />
          </button>
        </div>
      </section>
      <RouteReview trip={trip} />
      <Panel title="Trip details" icon={<Route />}>
        <Facts rows={rows} />
      </Panel>
      <Panel title="Decision record" icon={<ShieldCheck />}>
        <p>{decision.reason}</p>
        <p className="rv-note">
          {decision.zone} · Signal score {e.score.toFixed(2)}
        </p>
        <div className="rv-list">
          <div>
            <b>Recommendation</b>
            <p>{decision.advice}</p>
          </div>
          <div>
            <b>Operator review</b>
            <p>{decision.override}</p>
          </div>
        </div>
      </Panel>
      <Panel
        title={trip.blocked ? "Destination policy for a future clear route" : "Operator responsibilities"}
        icon={<ClipboardList />}
        wide
      >
        <Policy analysis={analysis} />
      </Panel>
    </div>
  );
}

const lenses = ["Value mapping", "Metaphor hacking", "Social failure modes"];
const participants = [
  [
    "Rider",
    "Choice",
    "Accessibility",
    "Can the rider reach the destination on foot? Ask before trading curb access for a longer walk.",
  ],
  [
    "Pedestrian",
    "Safety",
    "Predictability",
    "Would this stop block a crossing or put a passenger in the path of a cyclist?",
  ],
  [
    "Emergency responder",
    "Access",
    "Reliability",
    "Could waiting here obstruct an emergency entrance or an active response?",
  ],
  [
    "Operator",
    "Accountability",
    "Transparency",
    "Who can explain an override, and what evidence should appear in the decision record?",
  ],
  [
    "Engineer",
    "Fairness",
    "Privacy",
    "Which reports may be missing, and how little location data can the system retain?",
  ],
];
function Framework({ analysis, trip, onView }: ResearchProps) {
  const [lens, setLens] = useState(0);
  const [who, setWho] = useState(0);
  const person = participants[who];
  return (
    <div className="rv-grid">
      <section className="rv-panel rv-wide">
        <div className="rv-tabs">
          {lenses.map((label, i) => (
            <button key={label} aria-pressed={i === lens} onClick={() => setLens(i)}>
              {label}
            </button>
          ))}
        </div>
        {lens === 0 && (
          <>
            <h2>Whose priorities shape the stop?</h2>
            <p>Choose a person to explore what changes when a taxi moves its stop away from {trip.requested}.</p>
            <div className="rv-people">
              <div>
                {participants.map(([name], i) => (
                  <button key={name} aria-pressed={i === who} onClick={() => setWho(i)}>
                    {name}
                    {who === i ? <Check /> : <ChevronRight />}
                  </button>
                ))}
              </div>
              <div className="rv-question" aria-live="polite">
                <Users />
                <h3>
                  {person[1]} &amp; {person[2].toLowerCase()}
                </h3>
                <p>{person[3]}</p>
              </div>
            </div>
          </>
        )}
        {lens === 1 && (
          <>
            <h2>What does a cautious guide do differently?</h2>
            <p>
              A taxi that acts like an autopilot treats arrival as a routing task. A guide also asks what happens
              after the door opens.
            </p>
            <Facts
              rows={[
                ["Autopilot", "Find the closest reachable road to " + trip.requested + "."],
                ["Cautious guide", "Explain the evidence and ask the rider about the last stretch of the trip."],
                [
                  "Current trip",
                  trip.recommended
                    ? "Discuss the walk from " + trip.recommended + " with the rider."
                    : "Review access to the requested destination with the rider.",
                ],
              ]}
            />
          </>
        )}
        {lens === 2 && (
          <>
            <h2>When reaching the pin is a failure</h2>
            <p>
              Social failure mode analysis examines the gap between what the system delivers and what people
              reasonably expect.
            </p>
            <Facts
              rows={[
                ["System assumption", "A reachable curb is a suitable place to exit."],
                ["Rider expectation", "Consider changing conditions and explain any proposed detour."],
                [
                  "Potential harm",
                  "A poorly lit exit, an inaccessible walk or repeated detours in overreported neighbourhoods.",
                ],
                [
                  "Design response",
                  "Keep the original destination visible, identify uncertainty and make the change reversible.",
                ],
              ]}
            />
          </>
        )}
      </section>
      <Panel title="Decision policy" icon={<Scale />}>
        <div className="rv-list">
          {(["white", "orange", "red"] as const).map((key, i) => (
            <div key={key}>
              <Badge level={key} />
              <p>
                {
                  [
                    "Keep the trip plan. Missing reports cannot establish safety.",
                    "Explain the uncertainty and review other stops with the rider.",
                    "Propose a different stop. Require a recorded reason for an override.",
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Apply the framework" icon={<Layers3 />}>
        <h3>{trip.requested}</h3>
        <p>{analysis.evaluation.confidence.noAlertMessage}</p>
        <p>
          {analysis.evaluation.confidence.level === "white"
            ? "Check the current conditions before the rider exits."
            : trip.recommended
              ? "Ask the rider whether the walk from " + trip.recommended + " meets their needs."
              : "Ask the rider about curb access and consider other stops."}
        </p>
        <button className="rv-link" onClick={() => onView("assessment")}>
          Review this decision <ArrowUpRight />
        </button>
      </Panel>
    </div>
  );
}

export function ResearchViews(props: ResearchProps) {
  const { view, analysis, onView, onScenarios } = props;
  return (
    <div className="rv-root">
      <div className="rv-heading">
        <div>
          <small>Ottawa simulation</small>
          <h1>{titles[view]}</h1>
        </div>
        <div className="rv-actions">
          {view !== "compare" && (
            <button className="rv-button" onClick={onScenarios}>
              <Layers3 />
              {analysis.scenarioName}
              <ChevronRight />
            </button>
          )}
          <button className="rv-button" onClick={() => onView("map")}>
            <Map />
            Trip map
          </button>
        </div>
      </div>
      {view === "assessment" && <Assessment {...props} />}
      {view === "compare" && <Compare {...props} />}
      {view === "brief" && <Brief {...props} />}
      {view === "framework" && <Framework {...props} />}
      <footer>
        <CircleCheck />
        Illustrative reports for research. The simulation cannot verify current street conditions.
      </footer>
    </div>
  );
}
