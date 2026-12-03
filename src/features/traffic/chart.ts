// Shared by the traffic chart and dashboard. Colours are the logo blue and orange, validated for
// colour-blind separation; orange is low-contrast on white, so values also appear as labels and in a table.
export const SERIES = [
  { key: "pageviews", name: "Page views", color: "#1f49d6" },
  { key: "visitors", name: "Visitors", color: "#e8860c" },
] as const;

export type Point = { label: string; pageviews: number; visitors: number };

export const formatLabel = (label: string, hourly: boolean) =>
  hourly ? label : new Date(`${label}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
