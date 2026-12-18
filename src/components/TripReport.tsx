import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown, CircleDot, Flag, MapPin, MapPinPlus, Plus } from "lucide-react";
import { INCIDENT_TYPES } from "@/data/scenarios";
import { getDangerRadius } from "@/lib/reportUtils";
import type { MapReport, ReportSeverity, RoutePoint } from "@/types";
import "./trip-report.css";

interface TripReportProps {
  pickup: RoutePoint;
  dropoff: RoutePoint;
  area: RoutePoint | null;
  onPlace: () => void;
  onSave: (report: MapReport) => void;
}

const concerns = ["Blocked curb", "Construction", ...INCIDENT_TYPES];
const severities: ReportSeverity[] = ["low", "medium", "high", "critical"];

export function TripReport({ pickup, dropoff, area, onPlace, onSave }: TripReportProps) {
  const [location, setLocation] = useState<"pickup" | "dropoff" | "area">(area ? "area" : "dropoff");
  const [severity, setSeverity] = useState<ReportSeverity>("medium");
  const [type, setType] = useState(concerns[0]);
  const [notes, setNotes] = useState("");
  const point = { pickup, dropoff, area }[location];

  useEffect(() => {
    if (area) setLocation("area");
  }, [area]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!point) return;
    const title = type === "Other" ? "Other concern" : type;
    onSave({
      id: `rider-${Date.now()}`,
      kind: location === "area" ? "area" : "route",
      type,
      title,
      description: notes.trim() || `${title} reported near ${point.label}.`,
      latitude: point.latitude,
      longitude: point.longitude,
      radiusMeters: getDangerRadius(severity),
      severity,
      status: "active",
      createdAt: new Date().toISOString(),
      ...(location !== "area" && {
        pickup: { latitude: pickup.latitude, longitude: pickup.longitude, address: pickup.label },
        dropoff: { latitude: dropoff.latitude, longitude: dropoff.longitude, address: dropoff.label },
      }),
    });
  }

  return (
    <form className="tr-form" onSubmit={save}>
      <fieldset>
        <legend>Location</legend>
        <div className="tr-choices">
          <button type="button" aria-pressed={location === "pickup"} onClick={() => setLocation("pickup")}>
            <CircleDot aria-hidden="true" size={15} />
            Pickup
          </button>
          <button type="button" aria-pressed={location === "dropoff"} onClick={() => setLocation("dropoff")}>
            <Flag aria-hidden="true" size={15} />
            Drop-off
          </button>
          <button type="button" aria-pressed={location === "area"} onClick={onPlace}>
            <MapPinPlus aria-hidden="true" size={15} />
            {location === "area" ? "Move pin" : "Map pin"}
          </button>
        </div>
        <div className="tr-place" aria-live="polite">
          <MapPin aria-hidden="true" size={14} />
          <span>{point?.label ?? "Choose a point on the map"}</span>
        </div>
      </fieldset>

      <label className="tr-label">
        Concern
        <span className="tr-select">
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {concerns.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={17} />
        </span>
      </label>

      <fieldset>
        <legend>Severity</legend>
        <div className="tr-choices tr-severity">
          {severities.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={severity === value}
              onClick={() => setSeverity(value)}
              className={`tr-${value}`}
            >
              <span aria-hidden="true" />
              {value}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="tr-label">
        Notes <span className="tr-optional">(optional)</span>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={300}
          placeholder="What should the taxi take into account?"
        />
      </label>

      <div>
        <button type="submit" className="tr-save" disabled={!point}>
          <Plus size={17} aria-hidden="true" />
          Add report
        </button>
        <p className="tr-notice">This report affects only your simulation.</p>
      </div>
    </form>
  );
}
