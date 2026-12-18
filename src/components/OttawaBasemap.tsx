import { useEffect, useState } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import terrain from "@/data/ottawa/terrain.json";
import streets from "@/data/ottawa/streets.json";
import detail from "@/data/ottawa/detail.json";
import "./ottawa-basemap.css";

// These are actual OpenStreetMap paths, simplified and delta-encoded in zoom-14
// Mercator space. The local extract keeps the demo usable without tile servers.
const ORIGIN = [4744, 5864];
const EXTENT = 2048;
const ATTRIBUTION =
  '<a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>';
const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function decode(encoded: string, step = 1) {
  const path = new Path2D();
  let i = 0;
  function delta() {
    let result = 0,
      shift = 0,
      b;
    do {
      b = encoded.charCodeAt(i++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  }
  while (i < encoded.length) {
    let x = delta(),
      y = delta();
    path.moveTo(x * step, y * step);
    while (i < encoded.length && encoded[i] !== ";") {
      x += delta();
      y += delta();
      path.lineTo(x * step, y * step);
    }
    i++;
  }
  return path;
}

const paths = {
  water: decode(terrain.water),
  green: decode(terrain.green),
  urban: decode(terrain.urban),
  buildings: decode(terrain.buildings),
  roads: [detail.road0, streets.road1, streets.road2, streets.road3, detail.road4, detail.road5].map((line) =>
    decode(line),
  ),
};

// Regional paths share the downtown projection but are quantized to 8 units.
// One shared chunk is decoded once across theme changes and map remounts.
async function loadRegion() {
  const { geography } = await import("@/data/ottawa/region");
  return {
    water: decode(geography.water, 8),
    green: decode(geography.green, 8),
    urban: decode(geography.urban, 8),
    roads: geography.roads.map((line) => decode(line, 8)),
    districts: geography.districts,
    streets: geography.streets,
  };
}
type Region = Awaited<ReturnType<typeof loadRegion>>;
let regionPromise: Promise<Region> | undefined;

const night = {
  land: "#142236",
  water: "#0a385b",
  green: "#143d3b",
  urban: "#1b2b42",
  buildings: "#22334b",
  roads: ["#263b51", "#35485e", "#394c64", "#405671", "#4b6380", "#526985"],
  street: "#98aec8",
  district: "#adbed3",
  river: "#659ac5",
  park: "#86c7b4",
};
const day = {
  land: "#e9edf2",
  water: "#addbf5",
  green: "#c3e3d6",
  urban: "#e2e7ee",
  buildings: "#d4dce6",
  roads: ["#ccd5e0", "#fafcff", "#fff", "#fff", "#fff", "#fffdf3"],
  street: "#657389",
  district: "#505e73",
  river: "#3c799b",
  park: "#39806a",
};

type Palette = typeof night;
type Name = { x: number; y: number; angle: number; text: string; color: string; font: string; halo: string };

// Make placement independent of the viewport to avoid popping while panning.
function layout(ctx: CanvasRenderingContext2D, zoom: number, scale: number, colors: Palette, region?: Region) {
  const labels: Name[] = [];
  const occupied: { x: number; y: number; w: number; h: number }[] = [];
  function place(
    x: number,
    y: number,
    angle: number,
    text: string,
    color: string,
    font: string,
    halo: string,
    length = Infinity,
  ) {
    ctx.font = font;
    const width = ctx.measureText(text).width;
    if (width + 6 > length) return;
    const w = (Math.abs(Math.cos(angle)) * width) / 2 + 8;
    const h = (Math.abs(Math.sin(angle)) * width) / 2 + 9;
    if (
      occupied.some(
        (other) => Math.abs(x - other.x) < w + other.w + 6 && Math.abs(y - other.y) < h + other.h + 5,
      )
    )
      return;
    if (labels.some((other) => text === other.text && Math.hypot(x - other.x, y - other.y) < 320)) return;
    occupied.push({ x, y, w, h });
    labels.push({ x, y, angle, text, color, font, halo });
  }
  const size = Math.min(15, Math.max(12, 13 + zoom - 15));
  place(
    5300 * scale,
    4507 * scale,
    -0.42,
    "Ottawa River",
    colors.river,
    `italic ${size + 2}px "Inter Variable", Inter, Georgia, system-ui, serif`,
    colors.water,
  );
  if (zoom >= 14) {
    place(
      5670 * scale,
      4853 * scale,
      0,
      "Parliament Hill",
      colors.district,
      `600 ${size}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
      colors.land,
    );
    place(
      6024 * scale,
      4350 * scale,
      0,
      "Major’s Hill Park",
      colors.park,
      `500 ${size - 1}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
      colors.green,
    );
    place(
      7110 * scale,
      5217 * scale,
      0.55,
      "Rideau Canal",
      colors.river,
      `italic ${size}px "Inter Variable", Inter, Georgia, system-ui, serif`,
      colors.water,
    );
  }
  if (zoom <= 17) {
    for (const [x, y, name] of detail.districts as [number, number, string][]) {
      // The main pickup and destination already have interactive labels.
      if (name === "LeBreton Flats" || name === "ByWard Market") continue;
      place(
        x * scale,
        y * scale,
        0,
        name.toUpperCase(),
        colors.district,
        `600 ${size}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
        colors.land,
      );
    }
  }
  for (const [rank, x, y, degrees, length, name] of detail.streets as [
    number,
    number,
    number,
    number,
    number,
    string,
  ][]) {
    if (zoom < 14 && rank < 3) continue;
    place(
      x * scale,
      y * scale,
      (degrees * Math.PI) / 180,
      name,
      colors.street,
      `500 ${size - (rank < 3 ? 2 : 1)}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
      colors.land,
      (length * scale) / 2,
    );
  }
  if (region && zoom <= 17) {
    for (const [rank, x, y, name] of region.districts) {
      if (zoom < 11 && rank > 4) continue;
      const large = rank <= 3;
      place(
        x * scale,
        y * scale,
        0,
        large ? name.toUpperCase() : name,
        large ? colors.district : colors.street,
        `${large ? 600 : 500} ${size - (large ? 0 : 1)}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
        colors.land,
      );
    }
    for (const [, x, y, degrees, length, name] of region.streets) {
      place(
        x * scale,
        y * scale,
        (degrees * Math.PI) / 180,
        name,
        colors.street,
        `500 ${size - 1}px "Inter Variable", Inter, Arial, system-ui, sans-serif`,
        colors.land,
        length * scale,
      );
    }
  }
  return labels;
}

class StreetMap extends L.Layer {
  private readonly palette: Palette;
  private readonly canvas = document.createElement("canvas");
  private names: Name[] = [];
  private priorZoom = NaN;
  private origin: L.Point | null = null;
  private frame = 0;
  private region?: Region;
  private requestedRegion = false;
  private prefetch = 0;
  private readonly warmRegion = () => this.expand();

  private expand() {
    if (this.requestedRegion) return;
    this.requestedRegion = true;
    regionPromise ??= loadRegion();
    regionPromise
      .then((region) => {
        this.region = region;
        this.priorZoom = NaN;
        if (this.canvas.isConnected) this.schedule();
      })
      .catch(() => {
        // The downtown layer and online tiles remain usable if the chunk fails.
        this._map?.fire("regionunavailable");
        regionPromise = undefined;
        this.requestedRegion = false;
      });
  }

  constructor(dark: boolean) {
    super();
    L.setOptions(this, { attribution: ATTRIBUTION, pane: "tilePane" });
    this.palette = dark ? night : day;
    this.canvas.style.position = "absolute";
    this.canvas.style.pointerEvents = "none";
  }

  onAdd(map: L.Map) {
    this.getPane()!.appendChild(this.canvas);
    map.on("move resize zoom", this.schedule, this);
    this.paint();
    // After the first frame, warm the separate regional chunk for offline zooms.
    if (!this.requestedRegion) {
      this.prefetch = window.requestIdleCallback
        ? window.requestIdleCallback(this.warmRegion, { timeout: 2500 })
        : window.setTimeout(this.warmRegion, 1800);
    }
    window.addEventListener("online", this.warmRegion);
    return this;
  }

  onRemove(map: L.Map) {
    map.off("move resize zoom", this.schedule, this);
    cancelAnimationFrame(this.frame);
    if (window.cancelIdleCallback) window.cancelIdleCallback(this.prefetch);
    else window.clearTimeout(this.prefetch);
    window.removeEventListener("online", this.warmRegion);
    this.canvas.remove();
    return this;
  }

  private schedule() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  private paint() {
    const map = this._map;
    const canvas = this.canvas;
    const z = map.getZoom();
    const size = map.getSize();
    const widthPx = size.x + 192,
      heightPx = size.y + 192;
    const ratio = Math.max(1, Math.min(2, window.devicePixelRatio, 4096 / Math.max(widthPx, heightPx)));
    const origin = map.getPixelBounds().min!.subtract([96, 96]);
    // Reuse the overscan during short drags. Leaflet may reset its pane
    // transform on a programmatic recenter, even if the zoom stays the same.
    if (
      this.origin &&
      this.origin.distanceTo(origin) < 60 &&
      this.priorZoom === z &&
      canvas.width === Math.round(widthPx * ratio) &&
      canvas.height === Math.round(heightPx * ratio)
    ) {
      L.DomUtil.setPosition(canvas, this.origin.subtract(map.getPixelOrigin()));
      return;
    }
    this.origin = origin;
    L.DomUtil.setPosition(canvas, origin.subtract(map.getPixelOrigin()));
    canvas.style.width = widthPx + "px";
    canvas.style.height = heightPx + "px";
    canvas.width = Math.round(widthPx * ratio);
    canvas.height = Math.round(heightPx * ratio);
    const unit = 2 ** (z - 14);
    const left = origin.x - ORIGIN[0] * unit * 256;
    const top = origin.y - ORIGIN[1] * unit * 256;
    const coreSize = 6 * unit * 256;
    const outside = left < 0 || top < 0 || left + widthPx > coreSize || top + heightPx > coreSize;
    if (outside) this.expand();
    const region = outside ? this.region : undefined;
    const colors = this.palette;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = (256 * unit) / EXTENT;
    ctx.scale(ratio, ratio);
    ctx.fillStyle = colors.land;
    ctx.fillRect(0, 0, widthPx, heightPx);
    ctx.translate(-left, -top);
    ctx.save();
    ctx.scale(scale, scale);
    for (const key of ["urban", "green", "water", "buildings"] as const) {
      if (z < 14.3 && key === "buildings") continue;
      ctx.fillStyle = colors[key];
      if (region && key !== "buildings") ctx.fill(region[key], "evenodd");
      ctx.fill(paths[key], "evenodd");
    }
    ctx.lineCap = ctx.lineJoin = "round";
    const widths = [1, 2.55, 3.3, 4, 4.8, 5.5];
    const width = Math.max(0.36, unit ** 0.72) / scale;
    paths.roads.forEach((path, i) => {
      if (i === 0 && z < 14.3) return;
      ctx.strokeStyle = colors.roads[i];
      ctx.lineWidth = widths[i] * width;
      if (region) ctx.stroke(region.roads[i]);
      ctx.stroke(path);
    });
    ctx.restore();
    if (this.priorZoom !== z) {
      this.names = layout(ctx, z, scale, colors, this.region);
      this.priorZoom = z;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    for (const label of this.names) {
      if (
        label.x < left - 130 ||
        label.x > left + widthPx + 130 ||
        label.y < top - 130 ||
        label.y > top + heightPx + 130
      )
        continue;
      ctx.save();
      ctx.translate(label.x, label.y);
      ctx.rotate(label.angle);
      ctx.font = label.font;
      ctx.strokeStyle = label.halo;
      ctx.fillStyle = label.color;
      ctx.strokeText(label.text, 0, 0);
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
  }
}

// Use one continuous background per viewport. The vector canvas also fills in
// while remote tiles load, or if a rider loses service while exploring Ottawa.
function bounds() {
  const from = (x: number, y: number) => L.CRS.EPSG3857.pointToLatLng(L.point(x * 256, y * 256), 14);
  return L.latLngBounds(from(ORIGIN[0], ORIGIN[1]), from(ORIGIN[0] + 6, ORIGIN[1] + 6));
}

export function OttawaBasemap({ dark }: { dark: boolean }) {
  const map = useMap();
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const container = map.getContainer();
    container.classList.add("ottawa-map");
    container.classList.toggle("ottawa-map-night", dark);
    const attribution = map.attributionControl ?? L.control.attribution().addTo(map);
    attribution.setPrefix(false);
    const layer = new StreetMap(dark).addTo(map);
    const remote = L.tileLayer(TILE_URL, {
      maxZoom: 19,
      zIndex: 2,
      keepBuffer: 1,
      updateWhenIdle: true,
      className: dark ? "ottawa-night-tile" : "ottawa-day-tile",
    });
    const local = bounds();
    const region = L.latLngBounds(
      L.CRS.EPSG3857.pointToLatLng(L.point(4704 * 256, 5840 * 256), 14),
      L.CRS.EPSG3857.pointToLatLng(L.point(4800 * 256, 5888 * 256), 14),
    );
    let regionUnavailable = false;
    const update = () => {
      const viewport = map.getBounds();
      const z = map.getZoom();
      // Prefer the detailed city map and wider regional overview whenever
      // they cover the viewport. Fetch online tiles only for other views.
      const outside =
        !region.contains(viewport) ||
        z > 17.5 ||
        ((regionUnavailable || z >= 13.5) && !local.contains(viewport));
      if (outside && !map.hasLayer(remote)) remote.addTo(map);
      if (!outside && map.hasLayer(remote)) remote.remove();
      if (!outside) setMissing(false);
    };
    remote.on("tileerror", () => {
      if (map.hasLayer(remote)) setMissing(true);
    });
    remote.on("load", () => {
      const images = remote.getContainer()?.querySelectorAll("img.leaflet-tile");
      if (images?.length && Array.from(images).every((img) => img.classList.contains("leaflet-tile-loaded")))
        setMissing(false);
    });
    const retry = () => {
      if (map.hasLayer(remote)) remote.redraw();
    };
    window.addEventListener("online", retry);
    const fallback = () => {
      regionUnavailable = true;
      update();
    };
    map.on("regionunavailable", fallback);
    map.on("moveend resize", update);
    update();
    return () => {
      window.removeEventListener("online", retry);
      map.off("regionunavailable", fallback);
      map.off("moveend resize", update);
      remote.remove();
      layer.remove();
      container.classList.remove("ottawa-map", "ottawa-map-night");
    };
  }, [map, dark]);
  return missing ? (
    <div className="rc-map-warning" role="status">
      Some street detail is unavailable
    </div>
  ) : null;
}
