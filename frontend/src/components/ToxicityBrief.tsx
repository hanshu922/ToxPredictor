import { motion } from "framer-motion";
import { AlertTriangle, FlaskConical, ShieldCheck, ShieldAlert } from "lucide-react";
import type { MoleculePrediction, RiskLevel } from "../data/catalogCompounds";
import { AnimatedSection } from "./ui/AnimatedSection";

type Props = { prediction: MoleculePrediction };

const riskCopy: Record<
  RiskLevel,
  { headline: string; sub: string; ring: string; Icon: typeof ShieldCheck }
> = {
  low: {
    headline: "Low risk",
    sub: "The combined screen sits toward the safer end of the reference scale.",
    ring: "border-emerald-500/35 bg-emerald-500/[0.07] text-emerald-200",
    Icon: ShieldCheck,
  },
  moderate: {
    headline: "Moderate risk",
    sub: "Several pathways show meaningful predicted activation—worth a closer look.",
    ring: "border-amber-500/40 bg-amber-500/[0.09] text-amber-100",
    Icon: ShieldAlert,
  },
  high: {
    headline: "High risk",
    sub: "Many endpoints are elevated together; treat as a priority for expert review.",
    ring: "border-rose-500/40 bg-rose-500/[0.1] text-rose-100",
    Icon: AlertTriangle,
  },
};

export function ToxicityBrief({ prediction }: Props) {
  const rc = riskCopy[prediction.riskLevel];
  const Icon = rc.Icon;
  const top3 = [...prediction.assays]
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 3)
    .filter((a) => a.probability > 0.05);

  return (
    <AnimatedSection>
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#0e1018]/95 to-[#0a0c12]/95 p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.04)_inset] backdrop-blur-md md:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
          <div
            className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-6 py-8 text-center md:px-8 ${rc.ring}`}
          >
            <Icon className="mx-auto h-10 w-10 opacity-90" strokeWidth={1.75} aria-hidden />
            <p className="mt-4 font-display text-2xl font-semibold tracking-tight text-white md:text-3xl">
              {rc.headline}
            </p>
            <p className="mt-1 max-w-[220px] text-xs leading-snug text-white/75">{rc.sub}</p>
            <div className="mt-5 w-full border-t border-white/10 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">
                Composite index
              </p>
              <motion.p
                key={prediction.globalScore}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white"
              >
                {prediction.globalScore}
                <span className="text-lg font-normal text-white/45">/100</span>
              </motion.p>
              <p className="mt-1 text-[11px] text-white/60">
                {prediction.bandLabel}
                {prediction.ciPlusMinus > 0 ? (
                  <>
                    {" "}
                    <span className="text-white/40">·</span> ±{prediction.ciPlusMinus} uncertainty
                    (illustrative)
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-5">
            <div className="flex items-center gap-2 text-zinc-500">
              <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">
                Plain-language readout
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-300">How risky is it?</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{prediction.howMuchText}</p>
              </div>
              <div className="h-px bg-white/[0.06]" />
              <div>
                <h3 className="text-sm font-semibold text-zinc-300">
                  Why the model suggests toxicity
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{prediction.whyText}</p>
              </div>
            </div>

            {top3.length > 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Strongest pathway signals (Tox21)
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-zinc-400">
                  {top3.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-mono text-xs text-violet-300/90">{a.id}</span>
                      <span className="text-zinc-500">{a.label}</span>
                      <span className="ml-auto font-mono tabular-nums text-zinc-300">
                        {Math.round(a.probability * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
