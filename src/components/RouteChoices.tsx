import { Ban, ChevronRight, Route, ShieldCheck } from "lucide-react";
import type { RoadOption } from "@/lib/routing";
import "./route-choices.css";

type RouteProps = {
  options: RoadOption[];
  active: RoadOption | null;
  onSelect: (road: RoadOption) => void;
  pending: boolean;
};

export function routeLetter(i: number) {
  return i < 26 ? String.fromCharCode(65 + i) : String(i + 1);
}
export function routeName(r: RoadOption, i: number) {
  return "Route " + routeLetter(i) + (r.viaLabel ? " · " + r.viaLabel : "");
}
function reason(r: RoadOption) {
  return r.blocked
    ? "Blocked · " + r.zoneHits + (r.zoneHits === 1 ? " zone" : " zones")
    : r.criteria.includes("safest")
      ? "Recommended"
      : r.criteria.includes("fastest")
        ? "Fastest"
        : r.criteria.includes("shortest")
          ? "Shortest"
          : "Alternative";
}
function state(r: RoadOption, active: RoadOption | null) {
  return r.blocked ? "blocked" : r === active ? "selected" : "other";
}

export function RouteList({ options, active, onSelect, pending }: RouteProps) {
  const count = options.filter((r) => !r.blocked).length;
  return (
    <section className="rd-list">
      <div className="rd-heading">
        <h3>Driving routes</h3>
        <span>{pending ? "Checking detours…" : count + " of " + options.length + " available"}</span>
      </div>
      {options.map((r, i) => (
        <button
          key={r.routeKey}
          disabled={r.blocked}
          aria-pressed={!r.blocked && r === active}
          data-route-state={state(r, active)}
          onClick={() => onSelect(r)}
        >
          <span className="rd-index">{routeLetter(i)}</span>
          <span className="rd-body">
            <strong>{r.viaLabel || "Route " + routeLetter(i)}</strong>
            <small>
              {r.estimatedMinutes} min · {r.distanceKm.toFixed(2)} km
            </small>
            <small className="rd-badge">
              {r.blocked ? <Ban size={13} /> : <ShieldCheck size={14} />}
              {reason(r)}
              {r.blocked && r.zoneMeters ? " · " + r.zoneMeters + " m in exclusion area" : ""}
            </small>
          </span>
          {r === active && !r.blocked && <span className="rd-picked">Selected</span>}
        </button>
      ))}
      <p>
        All distinct routes found for this stop are shown. The taxi excludes roads that enter a flagged zone or
        pass within 10 m of its edge.
      </p>
    </section>
  );
}

export function RouteStrip({
  options,
  active,
  onSelect,
  pending,
  onDetails,
}: RouteProps & { onDetails: () => void }) {
  const blocked = options.filter((r) => r.blocked).length;
  return (
    <div className="rd-strip" role="group" aria-label="Driving routes">
      <button className="rd-open" onClick={onDetails} aria-label="Compare all routes">
        <span>
          <Route size={15} />
          {options.length} {options.length === 1 ? "route" : "routes"}
          <ChevronRight size={13} />
        </span>
        <small className={blocked ? "has-blocked" : ""}>
          {pending ? "Checking…" : blocked ? blocked + " blocked" : "View details"}
        </small>
      </button>
      <div className="rd-tray">
        {options.map((r, i) => (
          <button
            key={r.routeKey}
            data-route-state={state(r, active)}
            title={routeName(r, i) + " · " + reason(r)}
            aria-label={
              routeName(r, i) +
              ", " +
              r.estimatedMinutes +
              " min, " +
              r.distanceKm.toFixed(2) +
              " km, " +
              reason(r)
            }
            aria-pressed={!r.blocked && r === active}
            onClick={() => (r.blocked ? onDetails() : onSelect(r))}
          >
            <span className="rd-index">{routeLetter(i)}</span>
            <span className="rd-metrics">
              <strong>{r.estimatedMinutes} min</strong>
              <small>{r.blocked ? "Blocked" : r.distanceKm.toFixed(2) + " km"}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
