/**
 * Shared Recharts margins so plots align visually and axis labels are not clipped.
 */
export const CHART_MARGIN = {
  barVerticalRanked: { top: 10, right: 18, bottom: 10, left: 4 },
  scatterPathways: { top: 10, right: 14, bottom: 28, left: 12 },
  composedTrend: { top: 8, right: 12, bottom: 22, left: 8 },
  groupedBars: { top: 8, right: 10, bottom: 26, left: 10 },
  composedTop5: { top: 8, right: 10, bottom: 22, left: 6 },
  shapBars: { top: 8, right: 18, bottom: 8, left: 6 },
  /** Overview tiles share one tall plot area — line chart uses generous insets so the ribbon fills the card. */
  overviewLine: { top: 18, right: 14, bottom: 16, left: 12 },
  /** Stacked “all assays” bar — vertical padding so the single row reads thick. */
  overviewPanelStack: { left: 8, right: 14, top: 56, bottom: 56 },
  /** Pathway split as 2 horizontal bars (0–12 assays). */
  overviewPathwaySplitBars: { left: 6, right: 12, top: 8, bottom: 8 },
  /** Strongest hits — horizontal bars; pathway id on Y. */
  overviewStrongest: { left: 4, right: 12, top: 2, bottom: 2 },
} as const;
