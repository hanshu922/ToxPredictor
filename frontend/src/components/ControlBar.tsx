import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import type { CompoundProfile } from "../data/catalogCompounds";
import { MoleculePicker } from "./MoleculePicker";

type Props = {
  catalog: CompoundProfile[];
  selectedCatalogId: string;
  onSelectCatalog: (id: string) => void;
  smiles: string;
  onSmilesChange: (s: string) => void;
  onExecute: () => Promise<void>;
  executing: boolean;
};

export function ControlBar({
  catalog,
  selectedCatalogId,
  onSelectCatalog,
  smiles,
  onSmilesChange,
  onExecute,
  executing,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0a0c12]/95 p-6 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.65)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(88,28,135,0.12)_0%,transparent_45%,rgba(14,116,144,0.08)_100%)]" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-violet-600/15 blur-3xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Query
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              Select a catalog row or edit SMILES, then run the prediction step. With{" "}
              <code className="rounded bg-white/5 px-1 font-mono text-zinc-400">VITE_API_BASE_URL</code>{" "}
              set, the client POSTs to <code className="font-mono text-zinc-400">/api/predict</code>.
            </p>
          </div>
          <MoleculePicker
            catalog={catalog}
            valueId={selectedCatalogId}
            onSelect={onSelectCatalog}
          />
          <label className="block">
            <span className="text-xs font-medium text-zinc-500">SMILES string</span>
            <input
              value={smiles}
              onChange={(e) => onSmilesChange(e.target.value)}
              spellCheck={false}
              className="field-input font-mono text-[13px] text-zinc-300"
            />
            <p className="mt-1.5 text-[11px] text-zinc-600">
              Pseudo-execution uses the offline table when the API is unreachable or returns an error.
            </p>
          </label>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 lg:min-w-[220px]">
          <button
            type="button"
            onClick={() => void onExecute()}
            disabled={executing}
            className="group btn-primary"
          >
            <span className="btn-primary-shine" />
            {executing ? <Loader2 className="relative h-4 w-4 animate-spin" /> : null}
            <span className="relative">{executing ? "Computing…" : "Execute prediction"}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
