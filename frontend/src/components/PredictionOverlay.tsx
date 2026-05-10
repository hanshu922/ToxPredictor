import { AnimatePresence, motion } from "framer-motion";
import { Atom, Cpu, Layers, Sparkles } from "lucide-react";
import { TOX21_PANEL_SIZE } from "../constants/tox21";

type Props = {
  open: boolean;
  phase: string;
  apiConfigured: boolean;
};

export function PredictionOverlay({ open, phase, apiConfigured }: Props) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050508]/85 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative mx-4 w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#14161f] to-[#0a0c12] p-8 shadow-[0_0_80px_-20px_rgba(139,92,246,0.45)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(167,139,250,0.2),transparent_55%)]" />
            <div className="pointer-events-none absolute -left-16 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-3xl" />

            <div className="relative flex flex-col items-center text-center">
              <div className="relative mb-6 flex h-20 w-20 items-center justify-center">
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-violet-400/40"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
                <motion.span
                  className="absolute inset-1 rounded-full border border-cyan-400/30"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                />
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                  className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg"
                >
                  <Atom className="h-7 w-7 text-white" strokeWidth={1.5} />
                </motion.div>
              </div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-violet-300/90">
                Inference pipeline
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">Active computation</h3>

              <div className="mt-6 w-full space-y-3 rounded-xl border border-white/[0.06] bg-black/30 p-4 text-left">
                <div className="flex items-start gap-3">
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <p className="text-sm leading-snug text-zinc-300">{phase || "Initializing…"}</p>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                  <Layers className="h-3.5 w-3.5 text-zinc-600" />
                  <span>
                    Backend:{" "}
                    {apiConfigured ? (
                      <span className="text-emerald-400/90">API target configured</span>
                    ) : (
                      <span className="text-amber-400/90">Scores from catalog examples only</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 text-[11px] text-zinc-500">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-fuchsia-400/80" />
                <span>{`Tox21: ${TOX21_PANEL_SIZE} pathway scores from the ensemble models`}</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
