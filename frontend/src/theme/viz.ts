/** Vibrant, story-first palette (distinct from UI chrome). */
export const VIZ = {
  axis: "#64748b",
  grid: "rgba(148, 163, 184, 0.12)",
  label: "#cbd5e1",
  surface: "rgba(15, 23, 42, 0.85)",
  border: "rgba(148, 163, 184, 0.2)",
  /** Assay ladder — cool → hot */
  /** One color per rank slot (12 Tox21 heads); repeats if a chart shows fewer series. */
  ladder: [
    "#22d3ee",
    "#38bdf8",
    "#818cf8",
    "#a78bfa",
    "#c084fc",
    "#e879f9",
    "#f472b6",
    "#fb7185",
    "#fb923c",
    "#fbbf24",
    "#a3e635",
    "#4ade80",
  ] as const,
  radarFill: "#8b5cf6",
  radarStroke: "#c4b5fd",
  refStroke: "#94a3b8",
  posDriver: "#f472b6",
  negDriver: "#34d399",
  areaStart: "#a78bfa",
  areaEnd: "#f472b6",
} as const;

export function scoreHue(score: number): string {
  if (score < 33) return "#34d399";
  if (score < 66) return "#fbbf24";
  return "#fb7185";
}
