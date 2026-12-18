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
  land: "#0d192c",
  urban: "#12213a",
  buildings: "#1a2c46",
  roof: "#2b405a",
  green: "#0e3c39",
  water: "#073459",
  shoreline: "#227296",
  roads: ["#2c4257", "#2b415b", "#344c68", "#3c5877", "#496786", "#567c9e"],
  edges: ["", "#3c536e", "#455f7b", "#51708f", "#6787a4", "#85a9c5"],
  casing: "#081526",
  highway: "#85a7c8",
  street: "#9aafc8",
  arterial: "#bccde2",
  district: "#b8cae1",
  river: "#70b8e4",
  landmark: "#bdb9fb",
  station: "#86cfef",
  park: "#74d7b3",
  halo: "#091628",
};
const day = {
  land: "#f0f2f6",
  urban: "#e7edf4",
  buildings: "#dce4ee",
  roof: "#c8d4e0",
  green: "#bce8d1",
  water: "#a2d7f6",
  shoreline: "#72bde9",
  roads: ["#d0dbe5", "#fff", "#fff", "#fff", "#fffcf5", "#ffedbf"],
  edges: ["", "#fff", "#fff", "#fff", "#fff5de", "#f8d68d"],
  casing: "#c2cfdd",
  highway: "#eec16b",
  street: "#637287",
  arterial: "#485973",
  district: "#536681",
  river: "#296c9e",
  landmark: "#6c56a6",
  station: "#16759e",
  park: "#1a7c5c",
  halo: "#f8fbff",
};

type Palette = typeof night;
const icons = {
  landmark: new Path2D("M-5 -2L0 -5L5 -2ZM-3.5 0V2M0 0V2M3.5 0V2M-5 4H5"),
  park: new Path2D("M0 -5L-3 -1H-1.7L-4 2H4L1.7 -1H3ZM0 2V4.8"),
  station: new Path2D("M-3 2V-4H3V2ZM-3 -1H3M-1.5 2L-3.5 4M1.5 2L3.5 4"),
};
type SymbolKind = keyof typeof icons;

// Points from the same OpenStreetMap extract, in the paths' coordinate space.
// The route's interactive pins already identify the museum and the Arts Centre.
const places: [number, number, number, SymbolKind, string][] = [
  [13.4, 5844, 4784, "landmark", "Parliament Hill"],
  [13.7, 4957, 4017, "landmark", "Museum of History"],
  [14, 5864, 4066, "landmark", "National Gallery"],
  [14, 5032, 3067, "park", "Jacques Cartier Park"],
  [14, 7396, 5256, "station", "uOttawa"],
  [14.2, 3786, 5380, "park", "Chaudière Falls"],
  [14.2, 5330, 5472, "station", "Lyon"],
  [14.3, 7411, 3519, "park", "Jules Morin Park"],
  [14.3, 6024, 4372, "park", "Major’s Hill Park"],
  [14.5, 4732, 4280, "landmark", "Gatineau City Hall"],
  [14.5, 3522, 2850, "park", "Parc de l’Île"],
  [14.5, 3450, 4592, "landmark", "Théâtre de l’Île"],
  [14.5, 6862, 5757, "park", "Minto Park"],
  [15, 5838, 5160, "station", "Parliament"],
  [15, 6549, 4492, "station", "Rideau"],
  [15, 6660, 5224, "landmark", "Ottawa City Hall"],
  [15, 5822, 3810, "landmark", "Royal Canadian Mint"],
  [15.3, 5256, 5074, "landmark", "Supreme Court"],
  [15.5, 6122, 3536, "park", "Bingham Park"],
  [15.5, 6536, 5016, "park", "Confederation Park"],
];

type Name = {
  x: number;
  y: number;
  angle: number;
  text: string;
  color: string;
  font: string;
  halo: string;
  tracking: number;
  icon?: SymbolKind;
};

// Place labels in map space so they stay fixed during panning.
function layout(
  ctx: CanvasRenderingContext2D,
  zoom: number,
  scale: number,
  colors: Palette,
  region?: Region,
) {
  const labels: Name[] = [];
  const occupied: { x: number; y: number; w: number; h: number }[] = [];
  const family = '"Inter Variable", Inter, Arial, system-ui, sans-serif';
  const size = Math.min(15, Math.max(12, 13 + zoom - 15));
  function place(
    x: number,
    y: number,
    text: string,
    color: string,
    font: string,
    {
      angle = 0,
      length = Infinity,
      halo = colors.halo,
      tracking = 0,
      icon,
    }: {
      angle?: number;
      length?: number;
      halo?: string;
      tracking?: number;
      icon?: SymbolKind;
    } = {},
  ) {
    x *= scale;
    y *= scale;
    ctx.font = font;
    const width = ctx.measureText(text).width + text.length * tracking;
    if (width + 6 > length * scale) return;
    const w = (Math.abs(Math.cos(angle)) * width) / 2 + 8;
    const h = (Math.abs(Math.sin(angle)) * width) / 2 + (icon ? 20 : 9);
    const center = y + (icon === "landmark" ? -8 : icon ? 8 : 0);
    if (
      occupied.some(
        (other) => Math.abs(x - other.x) < w + other.w + 8 && Math.abs(center - other.y) < h + other.h + 6,
      )
    )
      return;
    if (labels.some((other) => text === other.text && Math.hypot(x - other.x, y - other.y) < 360)) return;
    occupied.push({ x, y: center, w, h });
    labels.push({ x, y, angle, text, color, font, halo, tracking, icon });
  }
  place(5300, 4507, "Ottawa River", colors.river, `italic ${size + 2}px ${family}`, {
    angle: -0.42,
    halo: colors.water,
    tracking: 1,
  });
  if (zoom >= 14) {
    place(7110, 5217, "Rideau Canal", colors.river, `italic ${size}px ${family}`, {
      angle: 0.55,
      halo: colors.water,
      tracking: 0.45,
    });
  }
  for (const [minZoom, x, y, icon, name] of places) {
    if (zoom < minZoom) continue;
    place(x, y, name, colors[icon], `580 ${size - 1}px ${family}`, { icon });
  }
  if (zoom <= 17) {
    for (const [x, y, name] of detail.districts as [number, number, string][]) {
      if (name === "LeBreton Flats" || name === "ByWard Market") continue;
      place(x, y, name.toUpperCase(), colors.district, `650 ${size}px ${family}`, { tracking: 1.25 });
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
    const major = rank >= 3;
    const font = `${major ? 550 : 480} ${size - (major ? 1 : 2)}px ${family}`;
    place(x, y, name, major ? colors.arterial : colors.street, font, {
      angle: (degrees * Math.PI) / 180,
      length: length / 2,
    });
  }
  if (region && zoom <= 17) {
    for (const [rank, x, y, name] of region.districts) {
      if (zoom < 11 && rank > 4) continue;
      const large = rank <= 3;
      const font = `${large ? 650 : 500} ${size - (large ? 0 : 1)}px ${family}`;
      place(x, y, large ? name.toUpperCase() : name, large ? colors.district : colors.street, font, {
        tracking: large ? 1.25 : 0,
      });
    }
    for (const [, x, y, degrees, length, name] of region.streets) {
      place(x, y, name, colors.street, `500 ${size - 1}px ${family}`, {
        angle: (degrees * Math.PI) / 180,
        length,
      });
    }
  }
  return labels;
}

function drawLabel(ctx: CanvasRenderingContext2D, label: Name) {
  ctx.save();
  ctx.translate(label.x, label.y);
  ctx.rotate(label.angle);
  if (label.icon) {
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.strokeStyle = label.halo;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = label.color;
    ctx.fill();
    ctx.lineWidth = 1.35;
    ctx.lineCap = "round";
    ctx.stroke(icons[label.icon]);
    ctx.translate(0, label.icon === "landmark" ? -18 : 18);
  }
  ctx.font = label.font;
  ctx.letterSpacing = label.tracking + "px";
  ctx.strokeStyle = label.halo;
  ctx.lineWidth = label.tracking || label.icon ? 3.2 : 2.4;
  ctx.fillStyle = label.color;
  ctx.globalAlpha = 0.86;
  ctx.strokeText(label.text, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillText(label.text, 0, 0);
  ctx.restore();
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
    const ratio = Math.max(
      1,
      Math.min(2, Math.max(1.5, window.devicePixelRatio), 4096 / Math.max(widthPx, heightPx)),
    );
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
    ctx.lineCap = ctx.lineJoin = "round";
    for (const key of ["urban", "green", "water"] as const) {
      ctx.fillStyle = colors[key];
      if (region) ctx.fill(region[key], "evenodd");
      ctx.fill(paths[key], "evenodd");
    }
    // Shore strokes are limited to the contiguous high-detail extract to
    // avoid tracing the cut edge of the downtown and regional polygons.
    if (!outside) {
      ctx.strokeStyle = colors.shoreline;
      ctx.globalAlpha = 0.23;
      ctx.lineWidth = 4 / scale;
      ctx.stroke(paths.water);
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1 / scale;
      ctx.stroke(paths.water);
      ctx.globalAlpha = 1;
    }
    if (z >= 14) {
      ctx.fillStyle = colors.buildings;
      ctx.fill(paths.buildings, "evenodd");
      ctx.strokeStyle = colors.roof;
      ctx.lineWidth = 0.65 / scale;
      ctx.stroke(paths.buildings);
    }

    // Stroke casings before fills to keep intersections open and connected.
    // At a regional scale use single strokes to keep the fine grid readable.
    const widths = [0.9, 2.35, 3.1, 4, 4.7, 5.4];
    const width = Math.max(0.36, unit ** 0.72);
    const road = (rank: number, color: string, thickness: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness / scale;
      if (region) ctx.stroke(region.roads[rank]);
      ctx.stroke(paths.roads[rank]);
    };
    if (z >= 14) road(0, colors.roads[0], widths[0] * width);
    if (z > 13.5) {
      for (let i = 1; i <= 5; i++) road(i, colors.casing, widths[i] * width + 2.4);
      for (let i = 1; i <= 5; i++) road(i, colors.edges[i], widths[i] * width + 1.1);
    }
    for (let i = 1; i <= 5; i++) road(i, colors.roads[i], widths[i] * width);
    if (z >= 14) road(5, colors.highway, 0.75);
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
      drawLabel(ctx, label);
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
  return (
    <>
      {dark && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <defs>
            {/* Separate brightness from hue, then lift bright roads and dark
                type while sending midtone blocks into the navy background. */}
            <filter id="ottawa-night" colorInterpolationFilters="sRGB">
              <feColorMatrix values=".87 .06 .07 0 0   1 -1 0 0 .5   0 -1 1 0 .5   0 0 0 1 0" />
              <feComponentTransfer>
                <feFuncR type="table" tableValues=".89 .8 .7 .6 .49 .4 .32 .23 .16 .1 .43" />
              </feComponentTransfer>
              <feColorMatrix values=".78 .56 -.11 0 -.27   .9 .37 -.45 0 .06   .98 .23 -.1 0 .025   0 0 0 1 0" />
            </filter>
          </defs>
        </svg>
      )}
      {missing && (
        <div className="rc-map-warning" role="status">
          Some street detail is unavailable
        </div>
      )}
    </>
  );
}
