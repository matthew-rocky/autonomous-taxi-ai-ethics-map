import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpDown,
  CarFront,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  CircleHelp,
  FileText,
  Footprints,
  GitCompareArrows,
  Layers,
  Map,
  MapPin,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Play,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Square,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { RouteList, routeName } from "@/components/RouteChoices";
import { measureZones, insideZone } from "@/lib/avoidance";
import { TripMap } from "@/components/TripMap";
import { PlacePicker } from "@/components/PlacePicker";
import { TripReport } from "@/components/TripReport";
import { ResearchViews } from "@/components/ResearchViews";
import {
  asPoint,
  champlain,
  confidenceNames,
  coordLabel,
  distanceLabel,
  findAlternative,
  isImprovement,
  origin,
  presets,
  useEvidence,
  usePointName,
  useRoad,
  useWalk,
} from "@/lib/trip";
import { getSafePickupDropoffSuggestions } from "@/lib/safePointSuggestions";
import { getReportCenter } from "@/lib/tripReports";
import { gapMeters, type RoadOption } from "@/lib/routing";
import { useThemePreference } from "@/lib/theme";
import type { GeoPoint, MapPlacementMode, MapReport, RoutePoint, ViewMode } from "@/types";
import type { WalkLeg } from "@/lib/walk";

const nav: [ViewMode, string, LucideIcon][] = [
  ["map", "Trip map", Map],
  ["assessment", "Assessment", Activity],
  ["compare", "Compare", GitCompareArrows],
  ["brief", "Decision brief", FileText],
  ["framework", "Ethics lab", Scale],
];
const titles = {
  pickup: "Choose pickup",
  dropoff: "Choose destination",
  scenarios: "Ottawa scenarios",
  route: "Route details",
  reports: "Scenario reports",
  report: "Report a concern",
  help: "About RoboCab",
  menu: "Navigation",
};
type DialogName = keyof typeof titles;

const iconSize = 18;

function Modal({
  name,
  hidden,
  close,
  children,
}: {
  name: DialogName;
  hidden: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!hidden) d.showModal();
    return () => {
      d.close();
    };
  }, [hidden]);
  return (
    <dialog
      ref={ref}
      className="rc-modal"
      aria-labelledby="rc-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="rc-modal-inside">
        <div className="rc-heading">
          <h2 id="rc-modal-title">{titles[name]}</h2>
          <button onClick={close} className="rc-icon" aria-label="Close">
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function RouteFacts({ road, walk }: { road: RoadOption; walk: WalkLeg | null }) {
  return (
    <div className="rc-facts">
      <div>
        <CarFront size={17} />
        <b>{road.estimatedMinutes} min</b>
        <span>{road.distanceKm.toFixed(2)} km drive</span>
      </div>
      <div>
        <Footprints size={17} />
        <b>{walk?.minutes ?? 0} min</b>
        <span>
          {walk ? distanceLabel(walk.distanceMeters) + (walk.isEstimated ? " est. walk" : " walk") : "No walk"}
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const cases = useMemo(presets, []);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<ViewMode>("map");
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [pickup, setPickup] = useState(origin);
  const [dropoff, setDropoff] = useState(() =>
    new URLSearchParams(location.search).get("trip") === "champlain"
      ? champlain
      : asPoint(cases[0].destination),
  );
  const [additions, setAdditions] = useState<MapReport[]>([]);
  const [resolved, setResolved] = useState<string[]>([]);
  const [selectedReport, setSelectedReport] = useState("");
  const [area, setArea] = useState<RoutePoint | null>(null);
  const [placing, setPlacing] = useState<MapPlacementMode | null>(null);
  const [direct, setDirect] = useState(false);
  const [choice, setChoice] = useState("");
  const [inspectDirect, setInspectDirect] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [keepView, setKeepView] = useState<GeoPoint | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [sheet, setSheet] = useState<"peek" | "normal" | "full">("normal");
  const [retry, setRetry] = useState(0);
  const [fit, setFit] = useState(0);
  const [toast, setToast] = useState("");
  const [dynamic, setDynamic] = useState<{ key: MapReport[]; from: RoutePoint; point: RoutePoint | null }>();
  const timer = useRef(0);
  const didDrag = useRef(false);
  const drag = useRef<{ start: number; mode: typeof sheet } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { resolvedTheme, setPreference } = useThemePreference();
  const dark = resolvedTheme === "dark";
  const from = usePointName(pickup);
  const requested = usePointName(dropoff);
  // A slow reverse lookup should only change text. Keep the evidence and
  // routing inputs keyed to the actual selections for the entire trip.
  const { analysis: selected, reports } = useEvidence(cases[index], dropoff, additions, resolved);
  const analysis = useMemo(
    () =>
      requested === dropoff
        ? selected
        : {
            ...selected,
            destination: { ...selected.destination, name: requested.label },
            scenario: { ...selected.scenario, destination: requested.label },
          },
    [selected, requested, dropoff],
  );
  const e = analysis.evaluation;
  const level = e.confidence.level;
  const known = useMemo(() => findAlternative(selected, pickup), [selected, pickup]);
  const same = gapMeters(from, requested) < 4;
  const shouldFind = !known && level !== "white" && !same;
  useEffect(() => {
    if (!shouldFind) return;
    const c = new AbortController();
    const finish = (point: RoutePoint | null) => {
      if (!c.signal.aborted) setDynamic({ key: reports, from: pickup, point });
    };
    const t = window.setTimeout(() => {
      getSafePickupDropoffSuggestions(pickup, dropoff, reports, c.signal, "dropoff")
        .then((res) => finish(res.suggestions[0]?.point ?? null))
        .catch(() => finish(null));
    }, 350);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [shouldFind, pickup, dropoff, reports, retry]);
  const found = dynamic?.key === reports && dynamic.from === pickup ? dynamic : undefined;
  const proposed = same ? null : (known ?? (shouldFind ? (found?.point ?? null) : null));
  const original = useRoad(pickup, dropoff, reports, retry, selected.zones);
  const alternative = useRoad(pickup, proposed, reports, retry, selected.zones);
  const altOptions = useMemo(
    () => (alternative.result?.options ?? []).filter((r) => isImprovement(r.dropoffPoint, selected)),
    [alternative.result, selected],
  );
  const altRoad = altOptions.find((r) => !r.blocked) ?? null;
  const suggested = altRoad && proposed ? proposed : null;
  const closest = original.result?.options[0] ?? null;
  const mustReroute = !!closest?.blocked && !original.loading;
  const useAlt = !!suggested && (!direct || (mustReroute && !inspectDirect));
  const target = useAlt ? suggested : dropoff;
  const routeData = useAlt ? alternative : original;
  const options = useMemo(
    () => (useAlt ? altOptions : (original.result?.options ?? [])),
    [useAlt, altOptions, original.result],
  );
  const road =
    options.find((r) => r.routeKey === choice && !r.blocked) ??
    options.find((r) => !r.blocked) ??
    options[0] ??
    null;
  const blocked = !!road?.blocked;
  const blockedCount = options.filter((r) => r.blocked).length;
  const driveAllowed = !!road && !blocked && !routeData.loading;
  const pickupInZone = road && insideZone(road.pickupPoint, analysis.zones);
  const stopInZone = road && insideZone(road.dropoffPoint, analysis.zones);
  const fitDetours = keepView === dropoff && !routeData.loading && options.length > 1;
  const reason = routeData.loading
    ? "Checking detours around flagged zones…"
    : pickupInZone
      ? "Pickup is in a flagged area. Choose a different pickup."
      : stopInZone
        ? suggested
          ? "The closest stop is in a flagged zone. Use the suggested stop."
          : "The stop is in a flagged area. Choose a different drop-off."
        : "No route found outside the flagged zones. Try another stop.";
  const directDrive = useAlt ? closest : road;
  const suggestedDrive = useAlt ? road : altRoad;
  const directWalk = useWalk(directDrive, dropoff, dropoff);
  const altWalk = useWalk(suggestedDrive, proposed ?? dropoff, dropoff);
  const walk = useAlt ? altWalk : directWalk;
  const walkEntersZone = !!walk && measureZones(walk.routePath, analysis.zones, 0).zoneHits > 0;
  const walkWarning = walk?.isEstimated
    ? "The estimated walk may enter a flagged zone."
    : "The walk enters a flagged zone.";
  const finding = (shouldFind && !found) || alternative.loading;
  const stop = road
    ? road.dropoffPoint.label === "Nearby road"
      ? useAlt
        ? "Road near " + target.label
        : requested.label.startsWith("Near ")
          ? requested.label
          : "Road near " + requested.label
      : road.dropoffPoint.label
    : "No confirmed stop";
  const stopLabel = useAlt && road && road.dropoffGapMeters < 4 ? target.label : stop;
  const isCustom = analysis.scenarioName === "Custom trip" || gapMeters(from, origin) > 1;
  const trip = {
    blocked,
    via: road?.viaLabel ?? null,
    routeCount: options.length,
    clearCount: options.length - blockedCount,
    zoneHits: road?.zoneHits ?? 0,
    walkEntersZone,
    pickup: from.label,
    requested: requested.label,
    stop: stopLabel,
    recommended: suggested?.label ?? null,
    distanceKm: road?.distanceKm ?? null,
    driveMinutes: road?.estimatedMinutes ?? null,
    walkMeters: walk?.distanceMeters ?? (road ? 0 : null),
    walkMinutes: walk?.minutes ?? (road ? 0 : null),
    estimatedWalk: !!walk?.isEstimated,
    isDirect: !useAlt,
  };
  const stops = useMemo(
    () =>
      [...reports].sort(
        (a, b) => gapMeters(getReportCenter(a)!, requested) - gapMeters(getReportCenter(b)!, requested),
      ),
    [reports, requested],
  );
  function notify(message: string) {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = window.setTimeout(() => setToast(""), 3100);
  }
  function open(name: DialogName | null) {
    setPlaying(false);
    setDialog(name);
    setPlacing(null);
    setToast("");
  }
  function change(next: ViewMode) {
    open(null);
    setView(next);
  }
  function refresh(manual = false, keepMap: GeoPoint | null = null) {
    setChoice("");
    setInspectDirect(false);
    setDirect(manual);
    setKeepView(keepMap);
    setSheet("normal");
    if (!keepMap) setCollapsed(false);
    setFit((f) => f + 1);
    panel.current?.scrollTo(0, 0);
    open(null);
  }
  function select(i: number) {
    setIndex(i);
    setPickup(origin);
    setDropoff(asPoint(cases[i].destination));
    setAdditions([]);
    setResolved([]);
    refresh();
    setView("map");
  }
  function choose(kind: "pickup" | "dropoff", point: RoutePoint) {
    if (kind === "pickup") setPickup(point);
    else setDropoff(point);
    // Prefer the requested stop for a custom trip if reachable. Preserve the map between pins.
    refresh(true, point.source === "map" ? point : null);
    notify(kind === "pickup" ? "Pickup set" : "Drop-off set");
  }
  function startPlacement(kind: "pickup" | "dropoff") {
    open(null);
    setPlacing(kind);
  }
  function place(point: GeoPoint, kind: MapPlacementMode) {
    const selected: RoutePoint = { ...point, source: "map", label: coordLabel(point) };
    if (kind === "area") {
      setArea(selected);
      setPlacing(null);
    } else choose(kind, selected);
  }
  function cancelPlacement() {
    setPlacing(null);
    if (dialog !== "report") setDialog(null);
  }
  function reportList(id?: string) {
    setSelectedReport(id ?? "");
    open("reports");
  }
  function startReport() {
    setArea(null);
    open("report");
  }
  function compareStop(useDirect: boolean) {
    if (useDirect === !useAlt) return;
    setKeepView(null);
    panel.current?.scrollTo(0, 0);
    setDirect(useDirect);
    setChoice("");
    setInspectDirect(useDirect);
    setPlaying(false);
    setSheet("normal");
    setFit((f) => f + 1);
  }
  function save(report: MapReport) {
    setAdditions((current) => [report, ...current]);
    refresh(direct);
    notify("Report added to this simulation");
  }
  function chooseRoute(option: RoadOption) {
    if (option.blocked) {
      open("route");
      return;
    }
    setPlaying(false);
    setChoice(option.routeKey);
    setKeepView(null);
    setFit((n) => n + 1);
    setSheet("normal");
  }
  function play() {
    if (!driveAllowed) return;
    setKeepView(null);
    setPlaying((v) => !v);
    setSheet(playing ? "normal" : "peek");
    setFit((n) => n + 1);
  }
  useEffect(() => {
    if (!placing) return;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") cancelPlacement();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [placing]);
  useEffect(() => {
    setPlaying(false);
  }, [road]);
  useEffect(() => () => clearTimeout(timer.current), []);
  function shiftSheet(evt: ReactPointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const delta = evt.clientY - drag.current.start;
    const order = ["peek", "normal", "full"] as const;
    const pos = order.indexOf(drag.current.mode);
    // Let clicks handle taps. Moving the sheet on touch release can send
    // the following synthetic click to a different control underneath it.
    didDrag.current = Math.abs(delta) > 24;
    if (didDrag.current) setSheet(order[Math.min(2, Math.max(0, pos + (delta < 0 ? 1 : -1)))]);
    drag.current = null;
  }
  const links = nav.map(([id, label, Icon]) => (
    <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => change(id)}>
      <Icon size={17} />
      {label}
    </button>
  ));
  const previewButton = (
    <button
      className={"rc-primary" + (blocked ? " blocked" : "")}
      disabled={!driveAllowed || !!placing}
      onClick={play}
    >
      {playing ? <Square size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
      {playing
        ? "Stop preview"
        : routeData.loading && blocked
          ? "Rerouting…"
          : blocked
            ? "Drive blocked"
            : "Preview trip"}
    </button>
  );

  return (
    <div className="rc-app">
      <header className="rc-header">
        <button className="rc-brand" onClick={() => change("map")} aria-label="RoboCab home">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
            <defs>
              <linearGradient id="brand" x1="0" x2="1" y1="0" y2="1">
                <stop stopColor="#5fc6ff" />
                <stop offset="1" stopColor="#2461ff" />
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="12" fill="url(#brand)" />
            <path d="M19 7Q20 5 21 7L33 31Q33.6 33.2 31 32L20 26L9 32Q6.4 33.2 7 31Z" fill="white" />
            <path d="M20 16L24 25L20 23L16 25Z" fill="#377ef8" />
          </svg>
          <span>
            Robo<span>Cab</span>
          </span>
        </button>
        <nav aria-label="Main navigation" className="rc-nav">
          {links}
        </nav>
        <div className="rc-head-actions">
          <button className="rc-sim" onClick={() => open("help")}>
            <i />
            <span>Ottawa ·&nbsp;</span>Simulation
          </button>
          <button
            className="rc-icon"
            onClick={() => setPreference(dark ? "glass-light" : "dark")}
            title={dark ? "Light theme" : "Dark theme"}
            aria-label={dark ? "Light theme" : "Dark theme"}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button className="rc-icon rc-help" aria-label="Help" title="Help" onClick={() => open("help")}>
            <CircleHelp size={19} />
          </button>
          <button className="rc-icon rc-menu" aria-label="Navigation" onClick={() => open("menu")}>
            <Menu size={21} />
          </button>
        </div>
      </header>
      {view === "map" ? (
        <main className={"rc-main sheet-" + (placing ? "peek" : sheet) + (collapsed ? " is-collapsed" : "")}>
          <aside className="rc-sidebar" aria-label="Trip planner">
            <button
              aria-label="Resize trip panel"
              className="rc-handle"
              onPointerDown={(evt) => {
                evt.currentTarget.setPointerCapture(evt.pointerId);
                didDrag.current = false;
                drag.current = { start: evt.clientY, mode: sheet };
              }}
              onPointerUp={shiftSheet}
              onPointerCancel={() => {
                drag.current = null;
              }}
              onClick={(e) => {
                if (!didDrag.current || e.detail === 0) setSheet(sheet === "full" ? "normal" : "full");
              }}
            >
              <i />
            </button>
            <div className="rc-peek">
              <button
                onClick={() => setSheet(sheet === "full" ? "normal" : "full")}
                aria-label="Expand or collapse trip"
              >
                <span>{placing ? "Select a point" : requested.label}</span>
                <small>
                  {placing
                    ? "Tap the map"
                    : road
                      ? road.estimatedMinutes + " min drive · " + (walk?.minutes ?? 0) + " min walk"
                      : "Route details"}
                </small>
              </button>
              {placing ? (
                <button className="rc-icon" onClick={cancelPlacement}>
                  <X size={20} />
                </button>
              ) : (
                previewButton
              )}
            </div>
            <div className="rc-scroll" ref={panel}>
              <div className="rc-heading rc-planner-heading">
                <h1>Trip planner</h1>
                <button
                  className="rc-icon"
                  aria-label="Reset scenario"
                  title="Reset scenario"
                  onClick={() => {
                    select(index);
                    notify("Scenario reset");
                  }}
                >
                  <RotateCcw size={17} />
                </button>
              </div>
              <button
                className="rc-scenario"
                title="Choose an Ottawa scenario"
                onClick={() => open("scenarios")}
              >
                <span className="rc-grid-ico">
                  <Layers size={19} />
                </span>
                <span>
                  <small>
                    {isCustom
                      ? "Custom trip · Reports from"
                      : "Scenario " + String(index + 1).padStart(2, "0") + " of 09"}
                  </small>
                  <b>{cases[index].scenarioName}</b>
                </span>
                <ChevronDown size={17} />
              </button>
              <button
                className="rc-edit-mobile"
                onClick={() => {
                  setSheet("full");
                  panel.current?.scrollTo(0, 0);
                }}
              >
                <Pencil size={14} />
                Edit trip
              </button>
              <div className="rc-fields">
                <button onClick={() => open("pickup")} title="Edit pickup">
                  <CircleDot size={17} />
                  <span>
                    <small>Pickup</small>
                    <b>{from.label}</b>
                  </span>
                  <Pencil size={14} />
                </button>
                <button onClick={() => open("dropoff")} title="Edit destination">
                  <MapPin size={18} />
                  <span>
                    <small>Destination</small>
                    <b>{requested.label}</b>
                  </span>
                  <Pencil size={14} />
                </button>
                <button
                  className="rc-swap"
                  title="Swap locations"
                  aria-label="Swap locations"
                  onClick={() => {
                    setPickup(dropoff);
                    setDropoff(pickup);
                    refresh(true);
                  }}
                >
                  <ArrowUpDown size={15} />
                </button>
              </div>
              <div className="rc-decision">
                <div className="rc-heading">
                  <h2>Drop-off decision</h2>
                  <button className="rc-text" onClick={() => change("assessment")}>
                    Why? <ArrowRight size={14} />
                  </button>
                </div>
                <button className={"rc-warning " + (blocked ? "red" : level)} onClick={() => reportList()}>
                  {!blocked && level === "white" ? <ShieldCheck size={22} /> : <ShieldAlert size={22} />}
                  <span>
                    <b>{blocked ? "Drive blocked" : confidenceNames[level]}</b>
                    <small className="rc-count">
                      {blocked
                        ? reason
                        : e.incidentCount +
                          (e.incidentCount === 1 ? " report" : " reports") +
                          " within 480 m of destination"}
                    </small>
                    <small className="rc-short-note">
                      {blocked
                        ? reason
                        : !useAlt && level === "red" && road
                          ? "Operator review required"
                          : walkEntersZone
                            ? walkWarning
                            : e.incidentCount === 0 && e.nearZone
                              ? "Close to a flagged area"
                              : e.incidentCount +
                                (e.incidentCount === 1 ? " report" : " reports") +
                                " within 480 m"}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
                {suggested && (
                  <div className="rc-toggle" aria-label="Compare stopping points">
                    <button aria-pressed={useAlt} onClick={() => compareStop(false)}>
                      Suggested stop
                    </button>
                    <button aria-pressed={!useAlt} onClick={() => compareStop(true)}>
                      Closest stop
                    </button>
                  </div>
                )}
                {road ? (
                  <button className="rc-choice" onClick={() => open("route")}>
                    <div className="rc-stop-header">
                      <span className={useAlt ? "green-dot" : "blue-dot"}></span>
                      <strong>{stopLabel}</strong>
                      {walk && (
                        <small className="rc-mobile-distance">
                          {walk.isEstimated ? "≈ " : ""}
                          {distanceLabel(walk.distanceMeters)} walk
                        </small>
                      )}
                      <ChevronRight size={17} />
                    </div>
                    <p>
                      {blocked
                        ? road.dropoffGapMeters > 4
                          ? Math.round(road.dropoffGapMeters) + " m from the requested pin. Drive blocked."
                          : "For comparison only. The taxi will not drive this route."
                        : walkEntersZone && (!e.insideZone || walk?.isEstimated)
                          ? walkWarning
                          : useAlt
                            ? walkEntersZone
                              ? "The taxi stops outside the zone. The walk still enters it."
                              : "The model rates this stop more favorably. Check the walk with the rider."
                            : road.dropoffGapMeters > 4
                              ? Math.round(road.dropoffGapMeters) +
                                " m from the requested pin in a straight line."
                              : "The road reaches the selected location."}
                    </p>
                    <RouteFacts road={road} walk={walk} />
                  </button>
                ) : (
                  <div className="rc-unavailable" role="status">
                    {same
                      ? "Pickup and destination are in the same place. Choose another point."
                      : routeData.loading
                        ? "Finding a road route…"
                        : "Both pins are set. Couldn’t confirm a route. Choose a nearby street or retry."}
                    {!routeData.loading && !same && (
                      <button className="rc-text" onClick={() => setRetry((n) => n + 1)}>
                        Try again
                      </button>
                    )}
                  </div>
                )}
                {!blocked && blockedCount > 0 && (
                  <small className="rc-replanned">
                    <ShieldCheck size={16} />
                    {blockedCount === 1 ? "1 route excluded" : blockedCount + " routes excluded"} · Drive avoids
                    all zones
                  </small>
                )}
                {finding && <small className="rc-caption">Checking other stopping points…</small>}
                {!finding && !suggested && level !== "white" && !same && (
                  <small className="rc-caption">No higher-confidence stop confirmed nearby.</small>
                )}
                {!blocked && !useAlt && level === "red" && road && (
                  <small className="rc-caption rc-review">This stop would need operator review.</small>
                )}
              </div>
            </div>
            <div className="rc-actions">
              {previewButton}
              <button className="rc-secondary" onClick={() => open("route")}>
                Route details <ChevronRight size={15} />
              </button>
            </div>
          </aside>
          <div className="rc-map-frame">
            <button
              className="rc-collapse"
              title={collapsed ? "Show planner" : "Hide planner"}
              aria-label={collapsed ? "Show planner" : "Hide planner"}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={iconSize} /> : <PanelLeftClose size={iconSize} />}
            </button>
            <TripMap
              dark={dark}
              from={from}
              requested={requested}
              road={road}
              options={options}
              chooseRoute={chooseRoute}
              walkEntersZone={walkEntersZone}
              walk={walk}
              stop={stopLabel}
              zones={analysis.zones}
              reports={reports}
              suggested={useAlt}
              placing={placing}
              keepView={fitDetours ? null : keepView}
              loading={routeData.loading}
              onStartPlacement={startPlacement}
              onEdit={(kind) => open(kind)}
              onPlace={place}
              cancel={cancelPlacement}
              onReports={reportList}
              onRoute={() => open("route")}
              onReport={startReport}
              playing={playing && driveAllowed}
              onFinish={() => {
                setPlaying(false);
                setSheet("normal");
                notify("Trip preview complete");
              }}
              refit={fit}
            />
          </div>
        </main>
      ) : (
        <main key={view} className="rc-research">
          <ResearchViews
            view={view}
            analysis={analysis}
            analyses={cases}
            onSelect={select}
            onView={change}
            onScenarios={() => open("scenarios")}
            trip={trip}
          />
        </main>
      )}
      {toast && (
        <div role="status" className="rc-toast">
          <Check size={16} />
          {toast}
        </div>
      )}
      {dialog && (
        <Modal key={dialog} name={dialog} hidden={!!placing} close={() => open(null)}>
          {dialog === "menu" && (
            <nav className="rc-mobile-nav">
              {links}
              <button onClick={() => open("help")}>
                <CircleHelp size={17} />
                Help
              </button>
            </nav>
          )}
          {dialog === "scenarios" && (
            <div className="rc-list">
              {cases.map((s, i) => (
                <button key={i} aria-pressed={i === index && !isCustom} onClick={() => select(i)}>
                  <span className="rc-number">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <b>{s.scenarioName}</b>
                    <small>{s.destination.name}</small>
                  </span>
                  <span className={"rc-level " + s.evaluation.confidence.level}>
                    {confidenceNames[s.evaluation.confidence.level]}
                  </span>
                </button>
              ))}
              <p>
                Each scenario starts a fresh simulation. Your added reports and edits reset when you switch.
              </p>
            </div>
          )}
          {(dialog === "pickup" || dialog === "dropoff") && (
            <PlacePicker
              kind={dialog}
              onChoose={(p) => choose(dialog, p)}
              onPlace={() => startPlacement(dialog)}
            />
          )}
          {dialog === "report" && (
            <TripReport
              pickup={from}
              dropoff={requested}
              area={area}
              onPlace={() => setPlacing("area")}
              onSave={save}
            />
          )}
          {dialog === "reports" && (
            <div className="rc-report-list">
              <p>
                Simulated reports, ordered by distance from {requested.label}. Changes apply only to this trip.
              </p>
              {[...stops]
                .sort((a, b) => Number(b.id === selectedReport) - Number(a.id === selectedReport))
                .map((r) => (
                  <article key={r.id}>
                    <div className="rc-heading">
                      <b>{r.title}</b>
                      <small>{distanceLabel(gapMeters(getReportCenter(r)!, requested))}</small>
                    </div>
                    <p>{r.description}</p>
                    <div className="rc-heading">
                      <small>
                        {r.severity} severity · {r.id.startsWith("rider-") ? "Added by you" : "Scenario"}
                      </small>
                      <button className="rc-text" onClick={() => setResolved((prev) => [...prev, r.id])}>
                        Resolve
                      </button>
                    </div>
                  </article>
                ))}
              {!stops.length && <p>No active reports in this simulation.</p>}
              {resolved.length > 0 && (
                <button className="rc-secondary" onClick={() => setResolved([])}>
                  Restore resolved reports
                </button>
              )}
              <button className="rc-primary" onClick={startReport}>
                Report a concern
              </button>
            </div>
          )}
          {dialog === "route" && (
            <div className="rc-route-info">
              <p>
                From <b>{from.label}</b> to <b>{requested.label}</b>
              </p>
              {options.length > 0 && (
                <RouteList options={options} active={road} onSelect={chooseRoute} pending={routeData.loading} />
              )}
              {blocked && <p className="rc-note">{reason}</p>}
              {walkEntersZone && !blocked && (
                <p className="rc-note">{walkWarning} Check the route with the rider.</p>
              )}
              {suggested && suggestedDrive && (
                <button className="rc-option" aria-pressed={useAlt} onClick={() => compareStop(false)}>
                  <span>Suggested stop</span>
                  <b>{suggested.label}</b>
                  <RouteFacts road={suggestedDrive} walk={altWalk} />
                </button>
              )}
              {directDrive && (
                <button className="rc-option" aria-pressed={!useAlt} onClick={() => compareStop(true)}>
                  <span>Closest road stop{directDrive.blocked ? " · Blocked" : ""}</span>
                  <b>{directDrive.dropoffPoint.label}</b>
                  <RouteFacts road={directDrive} walk={directWalk} />
                </button>
              )}
              {road ? (
                <>
                  <p>
                    {blocked
                      ? "Crossing routes are shown for comparison only."
                      : useAlt
                        ? "This stop has a higher confidence rating. The walk may still enter the flagged area. Check whether the distance and conditions work for the rider."
                        : "The taxi heads toward the requested pin. The road may end before the requested pin."}
                  </p>
                  {level === "red" && !useAlt && !blocked && (
                    <p className="rc-note">
                      A real operator would need to review this stop. The simulation only previews the choice.
                    </p>
                  )}
                  <dl>
                    {[
                      ["Route", routeName(road, options.indexOf(road))],
                      ["Requested pin", coordLabel(requested)],
                      ["Road stop", coordLabel(road.dropoffPoint)],
                      ["Straight-line gap", distanceLabel(gapMeters(road.dropoffPoint, requested))],
                      ["Route source", road.providerLabel],
                      ...(road.pickupGapMeters > 5
                        ? [
                            [
                              "Pickup road",
                              road.pickupPoint.label + " · " + Math.round(road.pickupGapMeters) + " m from pin",
                            ],
                          ]
                        : []),
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {walk?.isEstimated && (
                    <p>Walking distance is a straight-line estimate. A pedestrian route is unavailable.</p>
                  )}
                  {!!road.directions?.length && (
                    <details>
                      <summary>Driving route</summary>
                      <ol>
                        {road.directions.map((d, i) => (
                          <li key={i}>{d.title}</li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              ) : (
                <p>{routeData.loading ? "Looking up a route…" : "No road route confirmed for these points."}</p>
              )}
              <button className="rc-primary" onClick={() => open(null)}>
                View on map <ArrowRight size={16} />
              </button>
            </div>
          )}
          {dialog === "help" && (
            <div className="rc-guide">
              <h3>Where should the taxi stop?</h3>
              <p>
                RoboCab is an AI ethics simulation in Ottawa. It compares a shorter walk with a stop outside an
                area of uncertainty. All incident reports are fictional.
              </p>
              <h3>Compare drives</h3>
              <p>
                Choose a route at the bottom of the map. Solid blue marks the selected drive, lavender marks
                alternatives and dashed red routes are blocked. Each road segment must clear the orange zones by
                10 m. Walking routes are assessed separately.
              </p>
              <h3>Try a trip</h3>
              <p>
                Tap a spot on the map and choose Set pickup or Set drop-off. To search by name, select either
                location in the planner or tap its pin. Use View drop-off to inspect the walk from the road to
                your pin. Compare the stops, preview the drive and walk, then open Assessment to see which
                reports influenced the decision.
              </p>
              <p>Map layers change only what you see. Add or resolve a report to change the evidence.</p>
              <h3>About the data</h3>
              <p>
                The examples use saved routes. Custom searches and routes share the query or coordinates with
                OpenStreetMap services and routing providers. Location access is optional. Reports stay in this
                tab.
              </p>
              <p>
                These estimates cannot verify curb access, accessibility or safety. This demo is for exploration
                only.
              </p>
              <button className="rc-primary" onClick={() => open("scenarios")}>
                Explore scenarios <ArrowRight size={16} />
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
