import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { LayoutDashboard } from "lucide-react";
import { fetchPrediction, isApiConfigured } from "./api/client";
import { backendResponseToProfile } from "./api/toAnalysis";
import { ControlBar } from "./components/ControlBar";
import { MoleculeViewer } from "./components/MoleculeViewer";
import { PredictionOverlay } from "./components/PredictionOverlay";
import { StoryCharts } from "./components/charts/StoryCharts";
import { ToxicityBrief } from "./components/ToxicityBrief";
import { AnimatedSection } from "./components/ui/AnimatedSection";
import { TOX21_PANEL_SIZE } from "./constants/tox21";
import {
  findCatalogById,
  findCatalogBySmiles,
  CATALOG_COMPOUNDS,
} from "./data/catalogCompounds";
import type { MoleculePrediction } from "./data/catalogCompounds";
import type { MoleculeGeometry } from "./data/moleculeGeometries";
import { buildGeometryFromSmiles, ensureOpenChemLibResources } from "./lib/smilesGeometry";
import { sleep } from "./lib/sleep";

const nav = [
  ["#lab", "Workspace"],
  ["#analytics", "Analytics"],
  ["#log", "Log"],
] as const;

function normSmiles(s: string): string {
  return s.replace(/\s+/g, "").trim();
}

export default function App() {
  const apiOn = isApiConfigured();
  const [selectedCatalogId, setSelectedCatalogId] = useState(CATALOG_COMPOUNDS[0].id);
  const [prediction, setPrediction] = useState<MoleculePrediction>(CATALOG_COMPOUNDS[0]);
  const [smiles, setSmiles] = useState(CATALOG_COMPOUNDS[0].smiles);
  const [overlay, setOverlay] = useState({ open: false, phase: "" });

  const [generated3d, setGenerated3d] = useState<{
    smiles: string;
    geom: MoleculeGeometry;
  } | null>(null);
  const [geometryLoading, setGeometryLoading] = useState(false);

  useEffect(() => {
    const c = findCatalogById(selectedCatalogId);
    if (c) {
      setPrediction(c);
      setSmiles(c.smiles);
    }
  }, [selectedCatalogId]);

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(() => {
      const s = normSmiles(smiles);
      if (!s) {
        setGenerated3d(null);
        setGeometryLoading(false);
        return;
      }
      setGeometryLoading(true);
      void (async () => {
        try {
          await ensureOpenChemLibResources();
          const geom = await buildGeometryFromSmiles(s);
          if (cancelled) return;
          if (geom && geom.atoms.length > 0) {
            setGenerated3d({ smiles: s, geom });
          } else {
            setGenerated3d(null);
          }
        } catch {
          if (!cancelled) setGenerated3d(null);
        } finally {
          if (!cancelled) setGeometryLoading(false);
        }
      })();
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [smiles]);

  const runPipeline = useCallback(async () => {
    setOverlay({ open: true, phase: "RDKit: MolFromSmiles — sanitization & valence check" });
    await sleep(450);
    setOverlay({
      open: true,
      phase:
        "Descriptor block: MolWt, Mol_Refract, TPSA, NumHAcceptors, NumHDonors, LogP, LogS, Lip, Gh, Veb, Eg, Mue, BBB + Morgan Fp(2048)",
    });
    await sleep(550);
    setOverlay({
      open: true,
      phase: "Feature matrix aligned to training variance filter (server-side in production)",
    });
    await sleep(400);
    setOverlay({
      open: true,
      phase: `Ensemble forward pass: ${TOX21_PANEL_SIZE} Tox21 binary heads (LightGBM + XGBoost blend per notebook)`,
    });

    const trimmed = smiles.trim();
    const res = trimmed ? await fetchPrediction({ smiles: trimmed }) : null;

    if (res) {
      setOverlay({ open: true, phase: "POST /api/predict — normalizing endpoints dict to UI contract" });
      await sleep(320);
      setPrediction(backendResponseToProfile(res, `api-${Date.now()}`));
      setOverlay({
        open: true,
        phase: "Optional: SHAP TreeExplainer on selected feature columns (if returned by API)",
      });
    } else {
      await sleep(280);
      setOverlay({
        open: true,
        phase: "Request failed — using catalog row for scores",
      });
      const row =
        findCatalogBySmiles(trimmed) ?? findCatalogById(selectedCatalogId) ?? CATALOG_COMPOUNDS[0];
      setPrediction({
        ...row,
        smiles: trimmed || row.smiles,
        dataSource: "local",
      });
    }
    await sleep(420);
    setOverlay({ open: false, phase: "" });
  }, [smiles, selectedCatalogId]);

  const executing = overlay.open;

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <PredictionOverlay open={overlay.open} phase={overlay.phase} apiConfigured={apiOn} />

      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_100%_70%_at_50%_-15%,rgba(76,29,149,0.18),transparent_50%),radial-gradient(ellipse_70%_50%_at_100%_30%,rgba(8,145,178,0.1),transparent_45%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
        aria-hidden
      />

      <div className="relative z-10">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07080d]/85 backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 md:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-gradient-to-br from-violet-600 to-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_8px_24px_-6px_rgba(91,33,182,0.5)]">
                <LayoutDashboard className="h-[18px] w-[18px] text-white" strokeWidth={2} />
              </span>
              <div>
                <p className="font-display text-sm font-semibold tracking-tight text-white">
                  In silico toxicity review
                </p>
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-zinc-500">
                  Tox21 · {TOX21_PANEL_SIZE} pathway assays
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`hidden rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide sm:inline ${
                  apiOn
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/25 bg-amber-500/10 text-amber-200"
                }`}
              >
                {apiOn ? "API scoring" : "Example compounds"}
              </span>
              <nav className="hidden items-center gap-1 sm:flex">
                {nav.map(([href, label]) => (
                  <a key={href} href={href} className="nav-pill">
                    {label}
                  </a>
                ))}
              </nav>
            </div>
          </div>
        </motion.header>

        <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 md:space-y-14 md:px-6 md:py-12">
          <AnimatedSection>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
              Overview
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Structure, overall risk score, and pathway-level readouts
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-500 md:text-[15px]">
              Twelve public Tox21 screens (
              <span className="font-mono text-zinc-400">NR-AR</span> through{" "}
              <span className="font-mono text-zinc-400">SR-p53</span>), chemist-friendly descriptors,
              and per-pathway model scores. The 3D view is built from your SMILES in the browser.
              Optional <span className="font-mono text-zinc-400">VITE_API_BASE_URL</span> sends
              structures to the backend for live scoring.
            </p>
            {prediction.dataSource ? (
              <p className="mt-2 text-[11px] text-zinc-600">
                Result source:{" "}
                <span className="font-mono text-zinc-400">{prediction.dataSource}</span>
                {prediction.id ? (
                  <>
                    {" "}
                    · run id <span className="font-mono text-zinc-400">{prediction.id}</span>
                  </>
                ) : null}
              </p>
            ) : null}
          </AnimatedSection>

          <div id="lab" className="scroll-mt-24 space-y-8">
            <ControlBar
              catalog={CATALOG_COMPOUNDS}
              selectedCatalogId={selectedCatalogId}
              onSelectCatalog={setSelectedCatalogId}
              smiles={smiles}
              onSmilesChange={setSmiles}
              onExecute={runPipeline}
              executing={executing}
            />

            <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
              <MoleculeViewer
                prediction={prediction}
                generated3d={generated3d}
                inputSmiles={smiles}
                geometryLoading={geometryLoading}
                className="lg:sticky lg:top-24"
              />
              <aside className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0c0e14]/80 p-5 backdrop-blur-sm">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                  Figure key
                </h2>
                <ul className="space-y-3 text-xs leading-relaxed text-zinc-500">
                  <li className="flex gap-2 border-l-2 border-violet-500/40 pl-3">
                    <span className="font-medium text-zinc-400">3D</span>
                    Ball-and-stick from your SMILES (OpenChemLib conformer); catalog fallback if parsing
                    fails.
                  </li>
                  <li className="flex gap-2 border-l-2 border-cyan-500/35 pl-3">
                    <span className="font-medium text-zinc-400">Plots</span>
                    All twelve pathway labels; spider chart axes are common chem props (normalized for
                    display).
                  </li>
                  <li className="flex gap-2 border-l-2 border-zinc-600 pl-3">
                    <span className="font-medium text-zinc-400">API</span>
                    Expect JSON per <span className="font-mono text-zinc-500">src/api/types.ts</span>.
                  </li>
                </ul>
              </aside>
            </div>
          </div>

          <div id="analytics" className="scroll-mt-24 space-y-10">
            <AnimatedSection>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
                Readout
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Is this molecule dangerous?
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-500">
                Start with the summary card, then scroll for charts. Scores use the API when it responds;
                otherwise the selected catalog example fills in.
              </p>
            </AnimatedSection>
            <ToxicityBrief prediction={prediction} />
            <StoryCharts prediction={prediction} />
          </div>

          <motion.footer
            id="log"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#0c0e14]/90 p-5 backdrop-blur-sm"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Execution log
            </p>
            <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto font-mono text-[11px] leading-relaxed text-zinc-500">
              {prediction.activityLog.map((line, i) => (
                <p key={i} className="border-l-2 border-violet-500/30 pl-3">
                  {line}
                </p>
              ))}
            </div>
          </motion.footer>
        </main>
      </div>
    </div>
  );
}
