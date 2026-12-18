import {
  Building2,
  ChevronRight,
  GraduationCap,
  Hospital,
  Landmark,
  LocateFixed,
  Loader2,
  MapPin,
  MapPinned,
  Search,
  ShoppingBag,
  Store,
  Tent,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { champlain, origin } from "@/lib/trip";
import { DESTINATIONS } from "@/data/scenarios";
import type { RoutePoint } from "@/types";
import "./place-picker.css";

interface PlacePickerProps {
  kind: "pickup" | "dropoff";
  onChoose: (point: RoutePoint) => void;
  onPlace: () => void;
}

interface Place {
  point: RoutePoint;
  detail: string;
  icon: LucideIcon;
}

interface SearchResult {
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  address?: {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    postcode?: string;
  };
}

const landmarks: Record<string, [LucideIcon, string]> = {
  "ByWard Market": [Store, "Market district"],
  "Rideau Centre": [ShoppingBag, "Shopping centre"],
  "Parliament Hill": [Landmark, "Civic landmark"],
  uOttawa: [GraduationCap, "University of Ottawa"],
  Lansdowne: [Tent, "Events and recreation"],
  Westboro: [Building2, "Neighbourhood"],
  "Elgin Street": [Utensils, "Dining district"],
  "Ottawa Hospital Civic Campus": [Hospital, "Hospital campus"],
};

const presets: Place[] = DESTINATIONS.map(({ name, latitude, longitude, category }) => ({
  point: { label: name, latitude, longitude, source: "manual" },
  detail: landmarks[name]?.[1] ?? category,
  icon: landmarks[name]?.[0] ?? MapPin,
}));

presets.unshift(
  { point: champlain, detail: "Rockcliffe Park · Route comparison", icon: MapPin },
  { point: origin, detail: "Vimy Place · Museum", icon: Landmark },
);

const searchCache = new Map<string, Place[]>();

function toPlace(row: SearchResult): Place | null {
  const latitude = Number(row.lat);
  const longitude = Number(row.lon);
  if (
    !row.display_name ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return null;
  const addr = row.address ?? {};
  const road = addr.road ?? addr.pedestrian;
  const street = road ? [addr.house_number, road].filter(Boolean).join(" ") : "";
  const name = row.name?.trim();
  const label =
    (name && name !== road && name !== addr.house_number ? name : street) ||
    row.display_name.split(",")[0].trim();
  const context = [street, addr.neighbourhood ?? addr.suburb, addr.city ?? addr.town, addr.postcode].filter(
    (part): part is string => !!part && part !== label,
  );
  return {
    point: { label, latitude, longitude, source: "search" },
    detail: [...new Set(context)].join(", ") || row.display_name,
    icon: MapPin,
  };
}

async function searchPlaces(query: string, signal: AbortSignal) {
  const key = query.toLowerCase();
  const cached = searchCache.get(key);
  if (cached) return cached;
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "6",
    countrycodes: "ca",
    viewbox: "-76.37,45.55,-75.23,44.95",
    bounded: "1",
    addressdetails: "1",
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Search failed");
  const rows: SearchResult[] = await response.json();
  const hits = rows.map(toPlace).filter((hit): hit is Place => !!hit);
  if (!signal.aborted) searchCache.set(key, hits);
  return hits;
}

export function PlacePicker({ kind, onChoose, onPlace }: PlacePickerProps) {
  // Switching endpoints also discards pending work and the previous query.
  return <PickerContent key={kind} kind={kind} onChoose={onChoose} onPlace={onPlace} />;
}

function PickerContent({ kind, onChoose, onPlace }: PlacePickerProps) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState<"search" | "location" | null>(null);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const term = query.trim().toLowerCase();
  const local = presets.filter(({ point, detail }) => `${point.label} ${detail}`.toLowerCase().includes(term));
  const places = matches?.length ? matches : local;

  useEffect(() => () => active.current?.abort(), []);

  function cancel() {
    active.current?.abort();
    active.current = null;
    setBusy(null);
    setError("");
  }

  function choose(point: RoutePoint) {
    cancel();
    onChoose(point);
  }

  function locate() {
    cancel();
    if (!navigator.geolocation) {
      setError("Location is unavailable. Choose a pickup on the map.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy("location");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (controller.signal.aborted) return;
        choose({
          latitude: coords.latitude,
          longitude: coords.longitude,
          source: "geolocation",
          label: "Current location",
        });
      },
      () => {
        if (controller.signal.aborted) return;
        setBusy(null);
        setError("Couldn’t access your location. Search or choose a pickup on the map.");
      },
      { timeout: 10000, maximumAge: 30000, enableHighAccuracy: true },
    );
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (!term || busy === "search") return;
    cancel();
    const controller = new AbortController();
    active.current = controller;
    setBusy("search");
    setMatches(null);
    const timeout = window.setTimeout(() => {
      if (controller.signal.aborted) return;
      controller.abort();
      setBusy(null);
      setError("Search timed out. Try again or pick a point on the map.");
    }, 10000);
    try {
      const results = await searchPlaces(query.trim(), controller.signal);
      if (controller.signal.aborted) return;
      setMatches(results);
      list.current?.scrollTo(0, 0);
    } catch {
      if (!controller.signal.aborted) setError("Search is unavailable. Pick a point on the map or try again.");
    } finally {
      window.clearTimeout(timeout);
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  return (
    <div className="picker-content">
      <form className="picker-search" onSubmit={search} role="search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search Ottawa places and addresses"
          placeholder="Place or address in Ottawa"
          value={query}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={180}
          onChange={(event) => {
            cancel();
            setMatches(null);
            setQuery(event.target.value);
            list.current?.scrollTo(0, 0);
          }}
        />
        <button type="submit" disabled={!term || busy === "search"} aria-label="Search">
          {busy === "search" ? <Loader2 className="picker-spinner" size={18} aria-hidden="true" /> : "Search"}
        </button>
      </form>

      <div className="picker-actions">
        <button
          type="button"
          onClick={() => {
            cancel();
            onPlace();
          }}
        >
          <MapPinned size={17} aria-hidden="true" /> Pick on map
        </button>
        {kind === "pickup" && (
          <button type="button" disabled={busy === "location"} onClick={locate}>
            <LocateFixed size={17} aria-hidden="true" /> Use my location
          </button>
        )}
      </div>

      <div role="status" className="picker-status">
        {error ||
          (busy === "search"
            ? "Searching Ottawa…"
            : busy === "location"
              ? "Finding your location…"
              : matches?.length
                ? `${matches.length} ${matches.length === 1 ? "match" : "matches"} · Choose a location`
                : local.length
                  ? "Ottawa landmarks"
                  : matches
                    ? "No matches nearby. Try a street address or pick on the map."
                    : "Press Search to find places around Ottawa.")}
      </div>
      <div className="picker-results" ref={list} aria-busy={!!busy}>
        {places.map(({ point, detail, icon: Icon }, index) => (
          <button
            type="button"
            key={`${point.latitude},${point.longitude},${index}`}
            onClick={() => choose(point)}
          >
            <span className="picker-icon">
              <Icon size={17} aria-hidden="true" />
            </span>
            <span className="picker-copy">
              <strong>{point.label}</strong>
              <span>{detail}</span>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      {!!matches?.length && <div className="picker-credit">Search data © OpenStreetMap contributors</div>}
    </div>
  );
}
