import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { MapContainer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import {
  Check,
  CircleAlert,
  CircleDot,
  Search,
  Footprints,
  Layers3,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  TriangleAlert,
  X,
  Flag,
  Compass,
  ScanSearch,
  Route,
} from "lucide-react";
import { RouteStrip, routeName, routeLetter } from "./RouteChoices";
import { OttawaBasemap } from "./OttawaBasemap";
import { gapMeters, type RoadOption } from "@/lib/routing";
import { getReportCenter } from "@/lib/tripReports";
import type { WalkLeg } from "@/lib/walk";
import type { GeoPoint, RoutePoint, MapReport, RiskZone, MapPlacementMode } from "@/types";

type Props = {
  dark: boolean;
  from: RoutePoint;
  requested: RoutePoint;
  road: RoadOption | null;
  options: RoadOption[];
  chooseRoute: (road: RoadOption) => void;
  walkEntersZone: boolean;
  walk: WalkLeg | null;
  stop: string;
  zones: RiskZone[];
  reports: MapReport[];
  placing: MapPlacementMode | null;
  suggested: boolean;
  keepView: GeoPoint | null;
  loading: boolean;
  onEdit: (kind: "pickup" | "dropoff") => void;
  onStartPlacement: (kind: "pickup" | "dropoff") => void;
  onPlace: (p: GeoPoint, kind: MapPlacementMode) => void;
  cancel: () => void;
  onReports: (id?: string) => void;
  onRoute: () => void;
  playing: boolean;
  onFinish: () => void;
  onReport: () => void;
  refit: number;
};
const ll = (p: GeoPoint) => L.latLng(p.latitude, p.longitude);

export function TripMap(props: Props) {
  return (
    <div className={"rc-map" + (props.placing ? " is-placing" : "")}>
      <MapContainer
        center={[45.423, -75.704]}
        zoom={15}
        maxZoom={19}
        minZoom={3}
        zoomSnap={0.1}
        zoomDelta={0.75}
        zoomControl={false}
        doubleClickZoom={window.matchMedia("(pointer: fine)").matches}
        attributionControl={true}
        zoomAnimation={false}
        markerZoomAnimation={false}
        scrollWheelZoom
      >
        <OttawaBasemap dark={props.dark} />
        <MapContent {...props} />
      </MapContainer>
    </div>
  );
}
function MapContent({
  from,
  requested,
  road,
  options,
  chooseRoute,
  walkEntersZone,
  walk,
  stop,
  zones,
  reports,
  placing,
  keepView,
  loading,
  onStartPlacement,
  onEdit,
  suggested,
  onPlace,
  cancel,
  onReports,
  onRoute,
  onReport,
  playing,
  onFinish,
  refit,
}: Props) {
  const map = useMap();
  const [layers, setLayers] = useState(false);
  const [picked, setPicked] = useState<GeoPoint | null>(null);
  const hasFitted = useRef(false);
  const lastPlacement = useRef<GeoPoint | null>(null);
  useEffect(() => {
    setPicked(null);
    setLayers(false);
  }, [refit, playing, placing]);
  const [showZones, setShowZones] = useState(true);
  const [showReports, setShowReports] = useState(false);
  const [labels, setLabels] = useState(true);
  const [revision, redraw] = useState(0);
  const [phase, setPhase] = useState(0);
  const endRef = useRef(onFinish);
  endRef.current = onFinish;
  // Scope a close-up to its exact leg, so changing the trip always shows both ends again.
  const [inspecting, setInspecting] = useState<{ leg: WalkLeg; key: number }>();
  const closeUp = !!walk && inspecting?.leg === walk && inspecting.key === refit && !playing && !placing;
  const comparing = !playing && !placing && !closeUp && !!road;
  const fit = useCallback(() => {
    const { x: w, y: h } = map.getSize();
    if (!w || !h) return;
    const narrow = w < 660;
    const compactComparison = comparing && h < 310;
    const pts = closeUp
      ? walk.routePath
      : [
          from,
          requested,
          ...(comparing ? options.flatMap((o) => o.routePath) : (road?.routePath ?? [])),
          ...(walk?.routePath ?? []),
        ];
    const padX = Math.min(w * 0.22, narrow ? 74 : Math.max(104, Math.min(175, w * 0.16)));
    const padY = Math.min(h * 0.22, narrow ? 96 : Math.max(95, h * 0.185));
    map.fitBounds(L.latLngBounds(pts.map(ll)), {
      paddingTopLeft: [padX, compactComparison ? Math.min(h * 0.33, 86) : padY],
      paddingBottomRight: [
        padX + Math.min(31, w * 0.04),
        Math.min(h * 0.36, Math.max(comparing ? (narrow ? 88 : 118) : 0, padY + Math.min(26, h * 0.06))),
      ],
      maxZoom: closeUp ? 19 : 17,
      animate: false,
    });
    redraw((n) => n + 1);
  }, [from, requested, road, walk, map, closeUp, options, comparing]);
  useEffect(() => {
    let token = 0;
    const resize = () => {
      cancelAnimationFrame(token);
      token = requestAnimationFrame(() => {
        map.invalidateSize({ pan: true, animate: false });
        // Do not zoom away from the chosen street when a pending route or
        // address arrives between two map taps.
        if (!hasFitted.current || (!placing && (!keepView || closeUp))) {
          fit();
          hasFitted.current = true;
        } else if (!placing && keepView && lastPlacement.current !== keepView) {
          // A phone's bottom sheet can cover a newly placed point as it reopens.
          map.panInside(ll(keepView), {
            paddingTopLeft: [35, 75],
            paddingBottomRight: [55, 65],
            animate: false,
          });
        }
        lastPlacement.current = keepView;
        redraw((n) => n + 1);
      });
    };
    const ro = new ResizeObserver(resize);
    ro.observe(map.getContainer());
    resize();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(token);
    };
  }, [fit, map, refit, placing, keepView, closeUp]);
  const duration = walk ? 11500 : 8000;
  useEffect(() => {
    if (!playing) {
      setPhase(0);
      return;
    }
    // A reverse lookup or a refined walking path must not restart the drive.
    const start = performance.now();
    let token = 0;
    const update = (time: number) => {
      const next = Math.min(1, (time - start) / duration);
      setPhase(next);
      if (next < 1) token = requestAnimationFrame(update);
      else endRef.current();
    };
    token = requestAnimationFrame(update);
    return () => cancelAnimationFrame(token);
  }, [playing, road, duration]);
  function selectPosition(e: L.LeafletMouseEvent) {
    if (control.current?.contains(e.originalEvent.target as Node)) return;
    setLayers(false);
    const point = { latitude: e.latlng.lat, longitude: e.latlng.lng };
    if (placing) {
      onPlace(point, placing);
    } else if (!playing) {
      setPicked(point);
    }
  }
  useMapEvents({
    click: selectPosition,
    contextmenu: selectPosition,
    dragstart: () => setPicked(null),
    zoomstart: () => setPicked(null),
    move: () => redraw((x) => x + 1),
    zoom: () => redraw((x) => x + 1),
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLayers(false);
        setPicked(null);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const control = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = control.current!;
    // Block map gestures on buttons without Leaflet's synthetic double-tap
    // handler swallowing the second tap before React can dispatch it.
    const stop = (e: Event) => e.stopPropagation();
    const events = ["mousedown", "touchstart", "contextmenu", "dblclick", "wheel"];
    events.forEach((name) => node.addEventListener(name, stop));
    return () => events.forEach((name) => node.removeEventListener(name, stop));
  }, []);
  const render = useMemo(() => {
    const xy = (p: GeoPoint) => map.latLngToContainerPoint(ll(p));
    const { x: w, y: h } = map.getSize();
    const drives = options.map((r) => r.routePath.map(xy));
    const drive = road ? (drives[options.indexOf(road)] ?? []) : [];
    const steps = (walk?.routePath ?? []).map(xy);
    const a = xy(from),
      b = xy(requested),
      c = xy(road?.dropoffPoint ?? requested),
      start = xy(road?.pickupPoint ?? from);
    const separate = c.distanceTo(b) > (closeUp ? 24 : 46);
    const pins = [
      { point: b, kind: "destination", label: requested.label, caption: "Destination" },
      { point: a, kind: "origin", label: from.label, caption: "Pickup" },
      ...(separate
        ? [
            {
              point: c,
              kind: "stop",
              label: stop,
              caption: road?.blocked ? "Blocked stop" : suggested ? "Suggested stop" : "Road stop",
            },
          ]
        : []),
    ];
    const areas = zones.map((z) => ({
      ...z,
      point: xy(z),
      radius:
        z.radiusM /
        Math.max(
          0.01,
          map.distance(map.containerPointToLatLng([0, 0]), map.containerPointToLatLng([100, 0])) / 100,
        ),
    }));
    const showBig = w >= 650 && h >= 395;
    const blocked = pins.map(({ point: { x, y } }) => [x - 20, y - 28, x + 20, y + 20]);
    blocked.push(
      [w - 57, 0, w, 206],
      [0, h - (comparing ? (showBig ? 107 : 78) : 62), w, h],
      [0, 0, w < 650 ? Math.min(w - 52, 370) : 585, 65],
    );
    const boxes = pins.map(({ kind, label, point: { x, y } }) => {
      if (comparing && h < 310) return;
      const compact = !showBig;
      const width = compact
        ? kind === "stop"
          ? 104
          : 82
        : Math.max(118, Math.min(205, Math.round(28 + label.length * 7.4)));
      const height = compact ? 29 : 51;
      const left = [x - width - 23, y - height / 2],
        right = [x + 23, y - height / 2];
      const above = [x - width / 2, y - height - (kind === "destination" ? (compact ? 32 : 46) : 24)],
        below = [x - width / 2, y + 23];
      const opts =
        kind === "origin"
          ? [below, above, right, left]
          : kind === "destination"
            ? [above, right, left, below]
            : [right, below, left, above];
      for (const [x1, y1] of opts) {
        const bx = Math.max(6, Math.min(w - width - 6, x1));
        if (
          x < 0 ||
          x > w ||
          y < 0 ||
          y > h ||
          y1 < 8 ||
          y1 + height > h - 6 ||
          blocked.some(([l, t, r, b]) => l < bx + width + 3 && r > bx - 3 && t < y1 + height + 3 && b > y1 - 3)
        )
          continue;
        blocked.push([bx, y1, bx + width, y1 + height]);
        return { left: bx, top: y1, width, height };
      }
    });
    // Place each letter on a distinct part of its road, clear of the trip
    // pins, labels, vehicle and controls. Avoid repeated work during playback.
    const standIn = along(drive, 0.38);
    if (standIn) blocked.push([standIn.x - 28, standIn.y - 28, standIn.x + 28, standIn.y + 28]);
    const badges =
      !comparing || options.length < 2
        ? []
        : drives.map((line, i) => {
            let best: L.Point | undefined;
            let bestScore = -Infinity;
            const step = Math.max(1, Math.floor(line.length / 55));
            for (let n = step; n < line.length - step; n += step) {
              const p = line[n],
                { x, y } = p;
              if (
                x < 24 ||
                x > w - 24 ||
                y < 30 ||
                y > h - 25 ||
                blocked.some(([a, b, c, d]) => x > a - 20 && x < c + 20 && y > b - 20 && y < d + 20)
              )
                continue;
              let clearance = 100;
              for (let j = 0; j < drives.length; j++) {
                if (j === i) continue;
                const other = drives[j];
                for (let k = 1; k < other.length && clearance > 1; k++)
                  clearance = Math.min(clearance, L.LineUtil.pointToSegmentDistance(p, other[k - 1], other[k]));
              }
              const score = clearance - Math.abs(n / line.length - 0.5) * 16;
              if (clearance > 6 && score > bestScore) {
                bestScore = score;
                best = p;
              }
            }
            if (best) blocked.push([best.x - 18, best.y - 18, best.x + 18, best.y + 18]);
            return best;
          });
    const markers = reports.flatMap((r) => {
      const center = getReportCenter(r);
      if (!center) return [];
      const point = xy(center);
      const pin = pins.find((p) => p.point.distanceTo(point) < 28);
      if (pin) {
        // Keep co-located reports tappable as a small badge beside their endpoint.
        point.x = pin.point.x + 17;
        point.y = pin.point.y - (pin.kind === "destination" ? 29 : 13);
      }
      return [{ point, report: r }];
    });
    return {
      a,
      b,
      c,
      start,
      w,
      h,
      drive,
      drives,
      badges,
      steps,
      pins,
      boxes,
      areas,
      markers,
      showBig,
      separate,
    };
  }, [
    map,
    revision,
    road,
    walk,
    zones,
    from,
    requested,
    reports,
    stop,
    suggested,
    closeUp,
    options,
    comparing,
  ]);
  const { a, b, c, start, w, h, drive, drives, badges, steps, pins, boxes, areas, markers, showBig, separate } =
    render;
  const walking = playing && !!walk && phase > 0.7;
  const vehicle =
    !road || road.blocked
      ? null
      : along(
          walking ? steps : drive,
          !playing ? 0.38 : walking ? (phase - 0.7) / 0.3 : phase / (walk ? 0.7 : 1),
        );
  const candidate = picked && !placing && !playing ? map.latLngToContainerPoint(ll(picked)) : null;
  const actionWidth = Math.min(258, w - 16);
  const useBelow = candidate && candidate.y < 170 && h - candidate.y > 112;
  function usePoint(kind: "pickup" | "dropoff") {
    if (!picked) return;
    setPicked(null);
    onPlace(picked, kind);
  }
  function editPin(kind: string) {
    setPicked(null);
    if (kind === "stop") onRoute();
    else onEdit(kind === "origin" ? "pickup" : "dropoff");
  }
  const path = (pts: L.Point[]) => pts.map((p) => p.x + "," + p.y).join(" ");
  return (
    <>
      <svg className="rc-vectors" aria-hidden="true" width={w} height={h}>
        <defs>
          <radialGradient id="zoneFill">
            <stop offset="0" stopColor="#ff7c42" stopOpacity=".05" />
            <stop offset="1" stopColor="#ff8c35" stopOpacity=".23" />
          </radialGradient>
          <pattern
            id="zoneStripes"
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(38)"
          >
            <path d="M0 0V9" stroke="#ff9f46" strokeWidth="1.8" opacity=".18" />
          </pattern>
        </defs>
        {showZones &&
          areas.map((z) => (
            <g key={z.zoneId}>
              <circle
                cx={z.point.x}
                cy={z.point.y}
                r={z.radius}
                fill="url(#zoneFill)"
                stroke="#ff9c4b"
                strokeWidth="1.6"
                strokeDasharray="6 5"
              />
              <circle cx={z.point.x} cy={z.point.y} r={z.radius} fill="url(#zoneStripes)" />
            </g>
          ))}
        {options.map((r, i) => {
          if (!r.blocked && r === road) return null;
          if (!comparing && (r !== road || !r.blocked)) return null;
          return (
            <g
              key={r.routeKey}
              data-path={r.blocked ? "blocked" : "other"}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <polyline
                points={path(drives[i])}
                stroke={r.blocked ? "#571924" : "#34286b"}
                strokeWidth="7.5"
                opacity=".78"
              />
              <polyline
                points={path(drives[i])}
                stroke={r.blocked ? "#ff7879" : "#bcaaff"}
                strokeWidth={r.blocked ? 4 : 5}
                strokeDasharray={r.blocked ? "6 7" : undefined}
              />
            </g>
          );
        })}
        {!road?.blocked && drive.length > 1 && (
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            {a.distanceTo(start) > 2 && (
              <polyline points={path([a, start])} stroke="#a4caff" strokeWidth="3" strokeDasharray="1 5" />
            )}
            <polyline
              data-path="selected"
              points={path(drive)}
              stroke="#0b6fff"
              strokeWidth="16"
              opacity=".2"
            />
            <polyline points={path(drive)} stroke="#004bdf" strokeWidth="9.5" />
            <polyline points={path(drive)} stroke="#3894ff" strokeWidth="6.4" />
            <polyline points={path(drive)} stroke="#84d5ff" strokeWidth="2.2" opacity=".9" />
          </g>
        )}
        {steps.length > 1 && (
          <g strokeLinecap="round" strokeLinejoin="round" fill="none" data-path="walk">
            <polyline points={path(steps)} stroke="#05383a" strokeWidth="7" opacity=".66" />
            <polyline
              points={path(steps)}
              stroke={walkEntersZone ? "#ffce71" : "#57f2b8"}
              strokeWidth="4.4"
              strokeDasharray="1 8"
            />
          </g>
        )}
      </svg>
      <div className="rc-overlay" ref={control}>
        {showZones &&
          showBig &&
          labels &&
          areas.map((z) => {
            const x = z.point.x + z.radius * 0.48,
              y = z.point.y + z.radius * 0.48;
            if (
              z.radius < 60 ||
              x < 26 ||
              x > w - 64 ||
              y < 30 ||
              y > h - 70 ||
              drive.concat(steps).some((p) => Math.hypot(x - p.x, y - p.y) < 24) ||
              boxes.some(
                (box) =>
                  box &&
                  box.left < x + 18 &&
                  box.left + box.width > x - 18 &&
                  box.top < y + 18 &&
                  box.top + box.height > y - 18,
              )
            )
              return null;
            return (
              <button
                key={z.zoneId}
                aria-label="View uncertainty reports"
                className="rc-alert-pin"
                style={{ left: x, top: y }}
                onClick={() => onReports()}
              >
                <TriangleAlert size={16} />
              </button>
            );
          })}
        {showReports &&
          markers.map(({ point, report }) => (
            <button
              key={report.id}
              className={"rc-signal " + report.severity}
              style={{ left: point.x, top: point.y }}
              title={report.title}
              aria-label={report.title}
              onClick={() => onReports(report.id)}
            >
              <CircleAlert size={14} />
            </button>
          ))}
        {pins.map(({ kind, point, label, caption }, i) => (
          <div key={kind}>
            <button
              title={caption + " · " + label}
              aria-label={caption + " · " + label}
              className={"rc-pin " + kind + (road?.blocked && kind === "stop" ? " blocked" : "")}
              onClick={() => editPin(kind)}
              style={{ left: point.x, top: point.y }}
            >
              {kind === "destination" ? (
                <MapPin size={40} fill="#2786ff" strokeWidth={1.9} />
              ) : kind === "stop" ? (
                road?.blocked ? (
                  <X size={18} strokeWidth={3.5} />
                ) : (
                  <Check size={18} strokeWidth={3.5} />
                )
              ) : null}
            </button>
            {labels && boxes[i] && (
              <button
                className={
                  "rc-tag " +
                  kind +
                  (road?.blocked && kind === "stop" ? " blocked" : "") +
                  (showBig ? "" : " mini")
                }
                title={label}
                onClick={() => editPin(kind)}
                style={boxes[i]!}
              >
                <span>{caption}</span>
                {showBig && <strong>{label}</strong>}
              </button>
            )}
          </div>
        ))}
        {road && !separate && c.distanceTo(b) > 6 && (
          <div className={"rc-road-dot" + (road.blocked ? " blocked" : "")} style={{ left: c.x, top: c.y }} />
        )}
        {labels &&
          !picked &&
          badges.map((point, i) => {
            if (!point) return null;
            const r = options[i];
            return (
              <button
                className="rd-pin"
                key={r.routeKey}
                data-route-state={r.blocked ? "blocked" : r === road ? "selected" : "other"}
                aria-label={routeName(r, i) + (r.blocked ? " · Blocked" : "")}
                title={routeName(r, i) + (r.blocked ? " · Blocked" : "")}
                style={{ left: point.x, top: point.y }}
                onClick={() => (r.blocked ? onRoute() : chooseRoute(r))}
              >
                {routeLetter(i)}
              </button>
            );
          })}
        {vehicle && (
          <div
            className={"rc-cab" + (walking ? " person" : "")}
            style={{
              left: vehicle.x,
              top: vehicle.y,
              transform: "translate(-50%,-50%) rotate(" + (walking ? 0 : vehicle.angle) + "deg)",
            }}
          >
            {walking ? <Footprints size={19} /> : <Cab />}
          </div>
        )}
        <div className="rc-tools">
          <button
            className="rc-tool"
            title="Map layers"
            aria-label="Map layers"
            aria-expanded={layers}
            onClick={() => {
              setPicked(null);
              setLayers(!layers);
            }}
          >
            <Layers3 size={19} />
          </button>
          <div className="rc-zoom">
            <button title="Zoom in" aria-label="Zoom in" onClick={() => map.zoomIn()}>
              <Plus size={19} />
            </button>
            <button title="Zoom out" aria-label="Zoom out" onClick={() => map.zoomOut()}>
              <Minus size={19} />
            </button>
          </div>
          <button
            className="rc-tool"
            title="Fit trip"
            aria-label="Fit trip"
            onClick={() => {
              setPicked(null);
              setInspecting(undefined);
              if (closeUp) hasFitted.current = false;
              else fit();
            }}
          >
            <LocateFixed size={20} />
          </button>
        </div>
        {layers && (
          <div className="rc-layer-panel">
            <strong>Map layers</strong>
            {(
              [
                ["Place labels", labels, setLabels],
                ["Uncertainty zones", showZones, setShowZones],
                ["Report pins", showReports, setShowReports],
              ] as const
            ).map(([name, on, toggle]) => (
              <button role="switch" aria-checked={on} key={name} onClick={() => toggle(!on)}>
                {name}
                <span className="rc-switch" />
              </button>
            ))}
            <small>Hiding a layer keeps its reports in the assessment.</small>
          </div>
        )}
        {picked && candidate && (
          <>
            <span className="rc-spot" aria-hidden="true" style={{ left: candidate.x, top: candidate.y }} />
            <div
              className="rc-location-popup"
              role="group"
              aria-label="Choose location"
              style={{
                width: actionWidth,
                left: Math.max(8, Math.min(candidate.x - actionWidth / 2, w - actionWidth - 8)),
                top: Math.max(6, Math.min(h - 108, candidate.y + (useBelow ? 19 : -114))),
              }}
            >
              <div className="rc-coordinate">
                <MapPin size={15} />
                <span>
                  {picked.latitude.toFixed(5)}, {picked.longitude.toFixed(5)}
                </span>
                <button aria-label="Dismiss location" onClick={() => setPicked(null)}>
                  <X size={17} />
                </button>
              </div>
              <div className="rc-location-options">
                <button onClick={() => usePoint("pickup")}>
                  <CircleDot size={15} />
                  Set pickup
                </button>
                <button onClick={() => usePoint("dropoff")}>
                  <MapPin size={15} />
                  Set drop-off
                </button>
              </div>
            </div>
          </>
        )}
        {!placing && (
          <div className="rc-toolbar">
            {!playing && (
              <div className="rc-endpoints" role="group" aria-label="Choose on map">
                <button
                  title="Set pickup on map"
                  aria-label="Set pickup on map"
                  onClick={() => onStartPlacement("pickup")}
                >
                  <CircleDot size={16} />
                  <span>Pickup</span>
                </button>
                <button
                  title="Set drop-off on map"
                  aria-label="Set drop-off on map"
                  onClick={() => onStartPlacement("dropoff")}
                >
                  <MapPin size={16} />
                  <span>Drop-off</span>
                </button>
              </div>
            )}
            <button
              className="rc-report-map"
              onClick={onReport}
              aria-label="Report a concern"
              title="Report a concern"
            >
              <Flag size={16} />
              <span>Report a concern</span>
            </button>
            {!playing && walk && (
              <button
                className="rc-zoom-stop"
                aria-pressed={closeUp}
                aria-label={closeUp ? "Full trip" : "View drop-off"}
                title={closeUp ? "Full trip" : "View drop-off"}
                onClick={() => {
                  setPicked(null);
                  if (closeUp) hasFitted.current = false;
                  setInspecting(closeUp ? undefined : { leg: walk, key: refit });
                }}
              >
                {closeUp ? <Route size={16} /> : <ScanSearch size={16} />}
                <span>{closeUp ? "Full trip" : "View drop-off"}</span>
              </button>
            )}
          </div>
        )}
        {comparing && !picked && (
          <RouteStrip
            options={options}
            active={road}
            onSelect={chooseRoute}
            onDetails={onRoute}
            pending={loading}
          />
        )}
        {placing ? (
          <div className="rc-place-banner">
            <span role="status">
              Tap the map to set{" "}
              {placing === "area" ? "a report location" : placing === "dropoff" ? "drop-off" : "pickup"}
            </span>
            {placing !== "area" && (
              <button className="rc-place-search" onClick={() => onEdit(placing)} aria-label="Search addresses">
                <Search size={16} />
                <span>Search</span>
              </button>
            )}
            <button onClick={cancel} aria-label="Cancel placement">
              <X size={17} />
            </button>
          </div>
        ) : comparing || picked ? null : (
          <div className="rc-legend">
            {road ? (
              <span>
                <i className={"drive-key" + (road.blocked ? " blocked" : "")} />
                {road.blocked ? "Blocked" : "Drive"}
              </span>
            ) : (
              <span>
                <MapPin size={14} />
                {loading ? "Finding route…" : "Pins set · No route confirmed"}
              </span>
            )}
            {walk && (
              <span>
                <i className={"walk-key" + (walkEntersZone ? " flagged" : "")} />
                {walk.isEstimated ? "Est. walk" : "Walk"}
              </span>
            )}
            {road && showZones && areas.length > 0 && (
              <span>
                <i className="zone-key" />
                Uncertainty zone
              </span>
            )}
          </div>
        )}
        <div className="rc-north" aria-hidden="true">
          <span>N</span>
          <Compass size={22} strokeWidth={1.5} />
        </div>
      </div>
    </>
  );
}

function along(points: L.Point[], ratio: number) {
  const distances = points.slice(1).map((p, i) => p.distanceTo(points[i]));
  let rest = distances.reduce((a, b) => a + b, 0) * Math.min(ratio, 1);
  for (let i = 0; i < distances.length; i++) {
    const d = distances[i];
    if (d && rest <= d) {
      const a = points[i],
        b = points[i + 1],
        t = rest / d;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: 90 + (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      };
    }
    rest -= d;
  }
  return null;
}
function Cab() {
  return (
    <svg viewBox="0 0 34 66" width="34" height="66" aria-hidden="true">
      <defs>
        <linearGradient id="paint">
          <stop stopColor="#90adce" />
          <stop offset=".26" stopColor="white" />
          <stop offset=".73" stopColor="#eef5ff" />
          <stop offset="1" stopColor="#8295b6" />
        </linearGradient>
      </defs>
      <rect x="2" y="8" width="30" height="49" rx="4" fill="#091120" />
      <rect x="3" y="1" width="28" height="64" rx="9" fill="url(#paint)" stroke="#d3f5ff" />
      <path d="M5 20Q17 13 29 20V48L26 56H8L5 48Z" fill="#11243d" />
      <rect x="8" y="27" width="18" height="21" rx="4" fill="url(#paint)" />
      <path d="M6 6L12 4M28 6L22 4" stroke="white" strokeWidth="3" />
      <path d="M5 59L11 61M29 59L23 61" stroke="#ff444e" strokeWidth="2.6" />
      <path d="M6 26L1 28M28 26L33 28" stroke="#aec2db" strokeWidth="3" />
      <rect x="11" y="32" width="12" height="6" rx="2" fill="#1f81ff" stroke="#254d7e" />
    </svg>
  );
}
