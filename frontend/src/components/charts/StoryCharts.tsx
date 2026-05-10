import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { TOX21_PANEL_SIZE } from "../../constants/tox21";
import type { MoleculePrediction } from "../../data/catalogCompounds";
import { CHART_MARGIN } from "../../theme/chartLayout";
import { scoreHue, VIZ } from "../../theme/viz";
import { AnimatedSection } from "../ui/AnimatedSection";
import { OverviewGrid } from "./OverviewGrid";

type Props = { prediction: MoleculePrediction };

const chartTooltipStyle = {
  backgroundColor: VIZ.surface,
  border: `1px solid ${VIZ.border}`,
  borderRadius: "12px",
  color: VIZ.label,
  fontSize: "12px",
};

const chartMotion = { duration: 1000, easing: "ease-out" as const };

const panel = "min-w-0 rounded-2xl border border-white/[0.08] bg-[#0c0e14]/90 p-5 backdrop-blur-sm";

export function StoryCharts({ prediction }: Props) {
  const hazardScore = prediction.globalScore;
  const hazardGaugeDatum = [{ name: "hazard", value: hazardScore, fill: scoreHue(hazardScore) }];
  const pathwaysAboveCutoff = prediction.assays.filter((a) => a.probability >= 0.5).length;
  const meanActivationPct = Math.round(
    (prediction.assays.reduce((s, a) => s + a.probability, 0) /
      Math.max(1, prediction.assays.length)) *
      100
  );

  const rankedPathways = [...prediction.assays]
    .sort((a, b) => b.probability - a.probability)
    .map((row, index) => ({
      ...row,
      rank: index + 1,
      color: VIZ.ladder[Math.min(index, VIZ.ladder.length - 1)],
    }));

  const cumulativeActivationByRank = rankedPathways.map((row, index) => ({
    stepIndex: index + 1,
    assayCode: row.id,
    activationPercent: Math.round(row.probability * 100),
    rawScore: row.probability,
  }));

  const radarGradientId = `radar-${prediction.id.replace(/[^a-zA-Z0-9]/g, "")}`;

  const pathwayScatterPoints = prediction.assays.map((row, index) => ({
    orderIndex: index + 1,
    activationPercent: Math.round(row.probability * 100),
    assayCode: row.id,
  }));

  const descriptorComparisonRows = prediction.radar.map((row) => ({
    propertyName: row.metric,
    thisStructure: row.molecule,
    referenceProfile: row.ideal,
  }));

  const topFivePathways = rankedPathways.slice(0, 5);

  return (
    <div className="space-y-10">
      <AnimatedSection>
        <div className="mb-2 border-b border-white/[0.06] pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
            Overview charts
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            At-a-glance tiles, then deeper plots for the same prediction run.
          </p>
        </div>
        <OverviewGrid prediction={prediction} />
      </AnimatedSection>

      <AnimatedSection delay={0.05}>
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Step 1 · Overall score
            </p>
            <h3 className="font-display text-lg font-semibold text-white md:text-xl">
              Combined hazard score (0–100)
            </h3>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-right shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Risk band</p>
            <p className="text-sm font-medium text-zinc-200">{prediction.bandLabel}</p>
          </div>
        </header>
        <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
          <div className={`${panel} flex min-h-[300px] flex-col lg:min-h-[340px]`}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Hazard dial
            </p>
            <div className="relative flex flex-1 flex-col items-center justify-center py-2">
              <div className="relative h-[min(280px,42vw)] w-full max-w-[300px] min-h-[220px] min-w-0 sm:max-w-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    cx="50%"
                    cy="68%"
                    innerRadius="64%"
                    outerRadius="100%"
                    barSize={20}
                    data={hazardGaugeDatum}
                    startAngle={180}
                    endAngle={0}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                    <RadialBar
                      background={{ fill: "rgba(255,255,255,0.07)" }}
                      dataKey="value"
                      cornerRadius={10}
                      animationDuration={chartMotion.duration}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-4 sm:pb-5">
                  <span
                    className="font-display text-6xl font-bold tabular-nums leading-none sm:text-7xl"
                    style={{ color: scoreHue(hazardScore) }}
                  >
                    {hazardScore}
                  </span>
                  <span className="mt-1 text-sm text-zinc-500">out of 100</span>
                </div>
              </div>
            </div>
            <p className="mt-auto border-t border-white/[0.06] pt-4 text-xs leading-relaxed text-zinc-500">
              Uncertainty ±{prediction.ciPlusMinus} (illustrative band around the index).
            </p>
          </div>
          <div
            className={`${panel} flex min-h-[300px] flex-col gap-6 lg:min-h-[340px]`}
          >
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Plain summary
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-zinc-300 md:text-base">
                {prediction.howMuchText}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Index on the scale
                </span>
                <span className="font-mono tabular-nums text-xs text-zinc-400">
                  {hazardScore} / 100
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-white/[0.08] ring-1 ring-white/[0.06]">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, hazardScore))}%`,
                    background: `linear-gradient(90deg, ${scoreHue(Math.max(0, hazardScore - 15))}, ${scoreHue(hazardScore)})`,
                  }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] text-zinc-600">
                <span>Lower concern</span>
                <span>Higher concern</span>
              </div>
            </div>

            <div className="mt-auto grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-5">
              <div className="rounded-lg bg-white/[0.03] px-2 py-3 text-center ring-1 ring-white/[0.05]">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                  Mean pathway
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums text-white">
                  {meanActivationPct}
                  <span className="text-sm font-normal text-zinc-500">%</span>
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.03] px-2 py-3 text-center ring-1 ring-white/[0.05]">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                  ≥ 50% cutoff
                </p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums text-white">
                  {pathwaysAboveCutoff}
                  <span className="text-sm font-normal text-zinc-500">
                    /{TOX21_PANEL_SIZE}
                  </span>
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.03] px-2 py-3 text-center ring-1 ring-white/[0.05]">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                  Tier
                </p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold capitalize leading-snug text-zinc-200">
                  {prediction.riskLevel}
                </p>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection delay={0.08}>
        <header className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Step 2 · Pathway activity
          </p>
          <h3 className="font-display text-lg font-semibold text-white md:text-xl">
            Ranked pathways and spread
          </h3>
        </header>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={panel}>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Strongest pathways first
            </p>
            <div className="h-[min(340px,48vh)] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rankedPathways}
                  layout="vertical"
                  margin={{ ...CHART_MARGIN.barVerticalRanked }}
                  barCategoryGap={10}
                >
                  <CartesianGrid stroke={VIZ.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 1]}
                    tickFormatter={(axisValue) => `${(axisValue * 100).toFixed(0)}%`}
                    tick={{ fill: VIZ.axis, fontSize: 10 }}
                    axisLine={{ stroke: VIZ.grid }}
                  />
                  <YAxis
                    type="category"
                    dataKey="id"
                    width={100}
                    tick={{ fill: VIZ.label, fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value: number) => [
                      `${(value * 100).toFixed(1)}%`,
                      "Predicted activity",
                    ]}
                  />
                  <Bar
                    dataKey="probability"
                    radius={[0, 10, 10, 0]}
                    maxBarSize={22}
                    animationDuration={chartMotion.duration}
                  >
                    {rankedPathways.map((row) => (
                      <Cell key={row.id} fill={row.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className={panel}>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Assay order vs. predicted activation
            </p>
            <div className="h-[min(340px,48vh)] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ ...CHART_MARGIN.scatterPathways }}>
                  <CartesianGrid stroke={VIZ.grid} strokeDasharray="3 6" />
                  <XAxis
                    type="number"
                    dataKey="orderIndex"
                    name="Order"
                    tick={{ fill: VIZ.axis, fontSize: 10 }}
                    label={{
                      value: "Fixed assay order (1–12)",
                      position: "bottom",
                      offset: 12,
                      fill: VIZ.axis,
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="activationPercent"
                    name="Activity"
                    domain={[0, 100]}
                    tick={{ fill: VIZ.axis, fontSize: 10 }}
                    width={36}
                    label={{
                      value: "Predicted activity %",
                      angle: -90,
                      position: "insideLeft",
                      offset: 8,
                      fill: VIZ.axis,
                      fontSize: 10,
                    }}
                  />
                  <ZAxis range={[60, 60]} />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={chartTooltipStyle}
                    formatter={(_value: number, _name, item) => {
                      const payload = item?.payload as {
                        assayCode?: string;
                        activationPercent?: number;
                      };
                      return payload?.assayCode != null && payload?.activationPercent != null
                        ? [`${payload.activationPercent}%`, payload.assayCode]
                        : ["", ""];
                    }}
                  />
                  <Scatter
                    name="Pathways"
                    data={pathwayScatterPoints}
                    fill="#a78bfa"
                    animationDuration={chartMotion.duration}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection delay={0.1}>
        <header className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Step 3 · Activation curve
          </p>
          <h3 className="font-display text-lg font-semibold text-white md:text-xl">
            Activity when pathways are sorted high → low
          </h3>
        </header>
        <div className={panel}>
          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={cumulativeActivationByRank}
                margin={{ ...CHART_MARGIN.composedTrend }}
              >
                <defs>
                  <linearGradient id="areaStory" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={VIZ.areaStart} stopOpacity={0.85} />
                    <stop offset="100%" stopColor={VIZ.areaEnd} stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={VIZ.grid} strokeDasharray="4 8" />
                <XAxis dataKey="stepIndex" tick={{ fill: VIZ.axis, fontSize: 10 }} />
                <YAxis
                  domain={[0, 100]}
                  width={42}
                  tick={{ fill: VIZ.axis, fontSize: 10 }}
                  tickFormatter={(tickValue) => `${tickValue}%`}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [`${value}%`, "Predicted activity"]}
                  labelFormatter={(label) => `Rank position ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="activationPercent"
                  stroke="none"
                  fill="url(#areaStory)"
                  animationDuration={chartMotion.duration}
                />
                <Line
                  type="monotone"
                  dataKey="activationPercent"
                  stroke="#f472b6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#fda4af" }}
                  activeDot={{ r: 6 }}
                  animationDuration={chartMotion.duration}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection delay={0.12}>
        <header className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Step 4 · Molecular properties
          </p>
          <h3 className="font-display text-lg font-semibold text-white md:text-xl">
            Normalized shape vs. a reference profile
          </h3>
        </header>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={panel}>
            <div className="h-[288px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="52%"
                  outerRadius="70%"
                  data={prediction.radar}
                  margin={{ top: 18, right: 22, bottom: 18, left: 22 }}
                >
                  <defs>
                    <linearGradient id={radarGradientId} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={VIZ.radarFill} stopOpacity={0.55} />
                      <stop offset="100%" stopColor={VIZ.radarStroke} stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <PolarGrid stroke={VIZ.grid} />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: VIZ.label, fontSize: 9 }}
                  />
                  <Radar
                    dataKey="molecule"
                    stroke={VIZ.radarStroke}
                    strokeWidth={2}
                    fill={`url(#${radarGradientId})`}
                    fillOpacity={0.85}
                    animationDuration={chartMotion.duration}
                  />
                  <Radar
                    dataKey="ideal"
                    stroke={VIZ.refStroke}
                    strokeWidth={1.5}
                    strokeDasharray="5 5"
                    fill="transparent"
                    animationDuration={chartMotion.duration}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className={panel}>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Side-by-side property bars
            </p>
            <div className="h-[288px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={descriptorComparisonRows}
                  margin={{ ...CHART_MARGIN.groupedBars }}
                >
                  <CartesianGrid stroke={VIZ.grid} strokeDasharray="3 6" />
                  <XAxis
                    dataKey="propertyName"
                    tick={{ fill: VIZ.axis, fontSize: 9 }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={54}
                  />
                  <YAxis domain={[0, 100]} tick={{ fill: VIZ.axis, fontSize: 10 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar
                    dataKey="thisStructure"
                    name="This structure"
                    fill="#a78bfa"
                    radius={[4, 4, 0, 0]}
                    animationDuration={chartMotion.duration}
                  />
                  <Bar
                    dataKey="referenceProfile"
                    name="Reference profile"
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                    animationDuration={chartMotion.duration}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">{prediction.whyText}</p>
      </AnimatedSection>

      <AnimatedSection delay={0.14}>
        <header className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Step 5 · Drivers
          </p>
          <h3 className="font-display text-lg font-semibold text-white md:text-xl">
            Top pathways and feature influence (illustrative)
          </h3>
        </header>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={panel}>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Top five pathways (bars + trend line)
            </p>
            <div className="h-[268px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={topFivePathways} margin={{ ...CHART_MARGIN.composedTop5 }}>
                  <CartesianGrid stroke={VIZ.grid} strokeDasharray="3 6" />
                  <XAxis
                    dataKey="id"
                    tick={{ fill: VIZ.axis, fontSize: 9 }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={48}
                  />
                  <YAxis
                    domain={[0, 1]}
                    tickFormatter={(tickValue) => `${(Number(tickValue) * 100).toFixed(0)}%`}
                    tick={{ fill: VIZ.axis, fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, "Predicted activity"]}
                  />
                  <Bar
                    dataKey="probability"
                    fill="#818cf8"
                    radius={[4, 4, 0, 0]}
                    animationDuration={chartMotion.duration}
                  />
                  <Line
                    type="monotone"
                    dataKey="probability"
                    stroke="#fbbf24"
                    strokeWidth={2}
                    dot={false}
                    animationDuration={chartMotion.duration}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className={panel}>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Which features nudged the model
            </p>
            <div className="h-[min(320px,42vh)] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={prediction.shap}
                  layout="vertical"
                  margin={{ ...CHART_MARGIN.shapBars }}
                  barCategoryGap={12}
                >
                  <CartesianGrid stroke={VIZ.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[-0.8, 0.8]}
                    tick={{ fill: VIZ.axis, fontSize: 10 }}
                    axisLine={{ stroke: VIZ.grid }}
                  />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={132}
                    tick={{ fill: VIZ.label, fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value: number) => [value.toFixed(3), "Impact"]}
                  />
                  <ReferenceLine x={0} stroke="rgba(255,255,255,0.18)" />
                  <Bar
                    dataKey="value"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={20}
                    animationDuration={chartMotion.duration}
                  >
                    {prediction.shap.map((row) => (
                      <Cell
                        key={row.feature}
                        fill={row.value < 0 ? VIZ.negDriver : VIZ.posDriver}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </AnimatedSection>
    </div>
  );
}
