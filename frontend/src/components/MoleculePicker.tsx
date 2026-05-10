import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import type { CompoundProfile } from "../data/catalogCompounds";

type Props = {
  catalog: CompoundProfile[];
  valueId: string;
  onSelect: (id: string) => void;
};

export function MoleculePicker({ catalog, valueId, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = catalog.find((c) => c.id === valueId) ?? catalog[0];

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return catalog;
    return catalog.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.smiles.toLowerCase().includes(s) ||
        c.id.toLowerCase().includes(s)
    );
  }, [catalog, q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={rootRef} className="relative max-w-xl">
      <span className="text-xs font-medium text-zinc-500">Molecule catalog</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group mt-1.5 flex w-full items-center gap-3 rounded-xl border border-white/[0.1] bg-[#0a0c12] px-4 py-3 text-left shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)] transition hover:border-violet-500/30"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-zinc-100">{selected.name}</span>
          <span className="mt-0.5 block truncate font-mono text-[11px] text-zinc-500">
            {selected.smiles}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-500 transition group-hover:text-zinc-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-white/[0.12] bg-[#0c0e14] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.75)]"
          >
            <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Filter by name, SMILES, or id…"
                className="flex-1 bg-transparent py-2 text-sm text-zinc-200 outline-none placeholder:text-zinc-600"
              />
            </div>
            <ul className="max-h-64 overflow-y-auto py-1">
              {filtered.length === 0 ? (
                <li className="px-4 py-6 text-center text-xs text-zinc-500">No matches</li>
              ) : (
                filtered.map((c) => {
                  const active = c.id === valueId;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(c.id);
                          setOpen(false);
                          setQ("");
                        }}
                        className={`flex w-full items-start gap-2 px-3 py-2.5 text-left transition hover:bg-white/[0.06] ${
                          active ? "bg-violet-500/10" : ""
                        }`}
                      >
                        {active ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                        ) : (
                          <span className="mt-0.5 w-4 shrink-0" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-zinc-100">{c.name}</span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] text-zinc-500">
                            {c.smiles}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
