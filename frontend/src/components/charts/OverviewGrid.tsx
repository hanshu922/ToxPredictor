import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TOX21_PANEL_SIZE } from "../../constants/tox21";
import type { MoleculePrediction } from "../../data/catalogCompounds";
import { CHART_MARGIN } from "../../theme/chartLayout";
import { VIZ } from "../../theme/viz";
import { AnimatedItem, AnimatedStagger } from "../ui/AnimatedSection";
import { ChartShell } from "./ChartShell";

const chartTooltipStyle = {
  backgroundColor: VIZ.surface,
  border: `1px solid ${VIZ.border}`,
  borderRadius: "10px",
  color: VIZ.label,
  fontSize: "11px",
};

/** All four overview charts share the same footprint as “Strongest hits”. */
const overviewPlotHeight =
  "h-[212px] w-full min-w-0 shrink-0 sm:h-[228px]" as const;

type OverviewProps = { prediction: MoleculePrediction };

export function OverviewGrid({ prediction }: OverviewProps) {
  const hazardScore = prediction.globalScore;
  const activePathwayCount = prediction.assays.filter((row) => row.probability >= 0.5).length;
  const belowCutoffCount = prediction.assays.length - activePathwayCount;

  const hazardScoreSweep = [0, 1, 2, 3, 4, 5].map((displayIndex) => ({
    displayIndex,
    hazardScore: Math.round(
      Math.max(
        0,
        Math.min(
          100,
          hazardScore + (displayIndex - 2.5) * (prediction.ciPlusMinus * 0.8) + (displayIndex % 2) * 2
        )
      )
    ),
  }));

  /** Same idea as donut: two counts, shown as horizontal bars (0–12) like “Strongest hits”. */
  const pathwaySplitBarData = [
    { label: "Below cutoff", count: belowCutoffCount, fill: "#34d399" as const },
    { label: "Flagged (≥50%)", count: activePathwayCount, fill: "#fb7185" as const },
  ];

  const panelStackRow = [{ label: "All assays", active: activePathwayCount, other: belowCutoffCount }];

  const strongestPathways = [...prediction.assays]
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 5)
    .map((row) => ({
      assayCode: row.id,
      activationPercent: Math.round(row.probability * 100),
    }));

  const strongestPathwaysDisplay = [...strongestPathways].reverse();

  return (
    <AnimatedStagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AnimatedItem>
        <ChartShell
          title="Score ribbon"
          subtitle="Illustrative band around the overall hazard number"
        >
          <div className={overviewPlotHeight}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hazardScoreSweep} margin={{ ...CHART_MARGIN.overviewLine }}>
                <defs>
                  <linearGradient id="sparkG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={VIZ.grid} strokeDasharray="4 8" vertical={false} />
                <XAxis
                  dataKey="displayIndex"
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  tickFormatter={(i) => `${Number(i) + 1}`}
                  axisLine={{ stroke: VIZ.grid }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  width={34}
                  axisLine={{ stroke: VIZ.grid }}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [value, "Score (0–100)"]}
                />
                <Line
                  type="monotone"
                  dataKey="hazardScore"
                  stroke="#a78bfa"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#c4b5fd", strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                  animationDuration={900}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartShell>
      </AnimatedItem>

      <AnimatedItem>
        <ChartShell
          title="Pathway split"
          subtitle="How many screens look “on” at the 50% display cutoff"
        >
          <div className={overviewPlotHeight}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pathwaySplitBarData}
                layout="vertical"
                margin={{ ...CHART_MARGIN.overviewPathwaySplitBars }}
                barCategoryGap={16}
              >
                <CartesianGrid stroke={VIZ.grid} horizontal={false} strokeDasharray="3 6" />
                <XAxis
                  type="number"
                  domain={[0, TOX21_PANEL_SIZE]}
                  ticks={[0, 3, 6, 9, 12]}
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  axisLine={{ stroke: VIZ.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={108}
                  tick={{ fill: VIZ.label, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [`${value} of ${TOX21_PANEL_SIZE}`, "Assays"]}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={36} animationDuration={800}>
                  {pathwaySplitBarData.map((row) => (
                    <Cell key={row.label} fill={row.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartShell>
      </AnimatedItem>

      <AnimatedItem>
        <ChartShell
          title="Panel mix"
          subtitle={`${TOX21_PANEL_SIZE} Tox21 assays in one bar (stacked)`}
        >
          <div className={overviewPlotHeight}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={panelStackRow}
                layout="vertical"
                margin={{ ...CHART_MARGIN.overviewPanelStack }}
                barCategoryGap={16}
              >
                <CartesianGrid stroke={VIZ.grid} horizontal={false} strokeDasharray="3 6" />
                <XAxis
                  type="number"
                  domain={[0, TOX21_PANEL_SIZE]}
                  ticks={[0, 4, 8, 12]}
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  axisLine={{ stroke: VIZ.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={72}
                  tick={{ fill: VIZ.label, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar
                  dataKey="active"
                  stackId="panel"
                  fill="#fb7185"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={44}
                  animationDuration={800}
                />
                <Bar
                  dataKey="other"
                  stackId="panel"
                  fill="#34d399"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={44}
                  animationDuration={800}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartShell>
      </AnimatedItem>

      <AnimatedItem>
        <ChartShell title="Strongest hits" subtitle="Top five pathways by predicted activity (%)">
          <div className={overviewPlotHeight}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={strongestPathwaysDisplay}
                layout="vertical"
                margin={{ ...CHART_MARGIN.overviewStrongest }}
                barCategoryGap={10}
              >
                <CartesianGrid stroke={VIZ.grid} horizontal={false} strokeDasharray="3 6" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  tickFormatter={(v) => `${v}`}
                  axisLine={{ stroke: VIZ.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="assayCode"
                  width={108}
                  tick={{ fill: VIZ.label, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [`${value}%`, "Predicted activity"]}
                />
                <Bar
                  dataKey="activationPercent"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={22}
                  animationDuration={850}
                >
                  {strongestPathwaysDisplay.map((row, colorIndex) => {
                    const rankFromTop = strongestPathways.findIndex((x) => x.assayCode === row.assayCode);
                    const paletteIndex = rankFromTop >= 0 ? rankFromTop : colorIndex;
                    return (
                      <Cell
                        key={row.assayCode}
                        fill={VIZ.ladder[paletteIndex % VIZ.ladder.length]}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartShell>
      </AnimatedItem>
    </AnimatedStagger>
  );
}
