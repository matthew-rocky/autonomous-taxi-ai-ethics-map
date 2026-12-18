import type { GeoPoint, Incident, MapReport, ReportSeverity } from "@/types";

// The map has four display bands. Keep the original five-point value and
// corroboration data when a scenario goes through the map and back.
interface ScenarioReport extends MapReport {
  evidence?: Pick<Incident, "severity" | "verified" | "similarReports" | "scenarioTag">;
}

const reportScores: Record<ReportSeverity, number> = { low: 2, medium: 3, high: 4, critical: 5 };

function severityBand(score: number): ReportSeverity {
  if (score >= 5) return "critical";
  if (score >= 4) return "high";
  if (score >= 3) return "medium";
  return "low";
}

export function getReportCenter(report: MapReport): GeoPoint | null {
  // Legacy route records sometimes stored the drop-off for a pickup issue.
  const point =
    report.type === "Pickup issue" && report.pickup
      ? report.pickup
      : report.latitude != null && report.longitude != null
        ? report
        : (report.dropoff ?? report.pickup);
  if (!point) return null;
  const { latitude, longitude } = point;
  if (latitude == null || longitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude))
    return null;
  return { latitude, longitude };
}

export function incidentToReport(incident: Incident): ScenarioReport {
  const {
    id,
    latitude,
    longitude,
    incidentType,
    description,
    timestamp,
    severity,
    verified,
    similarReports,
    scenarioTag,
  } = incident;
  return {
    id,
    kind: "area",
    type: incidentType,
    title: incidentType,
    description,
    severity: severityBand(severity),
    status: "active",
    createdAt: timestamp,
    latitude,
    longitude,
    evidence: { severity, verified, similarReports, scenarioTag },
  };
}

export function reportToIncident(report: ScenarioReport): Incident {
  const center = getReportCenter(report);
  if (!center) throw new Error("A report needs a location before it can be assessed.");
  const { evidence } = report;
  return {
    id: report.id,
    ...center,
    incidentType: report.type,
    description: report.description,
    timestamp: report.createdAt,
    severity:
      evidence && severityBand(evidence.severity) === report.severity
        ? evidence.severity
        : reportScores[report.severity],
    verified: evidence?.verified ?? false,
    similarReports: evidence?.similarReports ?? 0,
    scenarioTag: evidence?.scenarioTag ?? "rider",
  };
}
