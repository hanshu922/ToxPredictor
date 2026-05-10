import { Canvas } from "@react-three/fiber";
import { Line, OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { motion } from "framer-motion";
import { Suspense, useMemo } from "react";
import type { MoleculePrediction } from "../data/catalogCompounds";
import { findCatalogBySmiles } from "../data/catalogCompounds";
import {
  MOLECULE_BY_COMPOUND,
  elementColor,
  elementRadius,
  type MoleculeGeometry,
} from "../data/moleculeGeometries";

function normSmiles(s: string): string {
  return s.replace(/\s+/g, "").trim();
}

function resolveFallbackCatalogId(prediction: MoleculePrediction): string {
  if (MOLECULE_BY_COMPOUND[prediction.id]) return prediction.id;
  const matchOtherRow = findCatalogBySmiles(prediction.smiles);
  if (matchOtherRow && MOLECULE_BY_COMPOUND[matchOtherRow.id]) return matchOtherRow.id;
  return "cmp-a";
}

function Atoms({ geo }: { geo: MoleculeGeometry }) {
  return (
    <>
      {geo.atoms.map((a, i) => (
        <mesh key={i} position={a.pos}>
          <sphereGeometry args={[elementRadius(a.el), 28, 28]} />
          <meshStandardMaterial
            color={elementColor(a.el)}
            roughness={0.28}
            metalness={0.18}
            emissive={elementColor(a.el)}
            emissiveIntensity={0.08}
          />
        </mesh>
      ))}
    </>
  );
}

function Bonds({ geo }: { geo: MoleculeGeometry }) {
  return (
    <>
      {geo.bonds.map(([i, j], k) => {
        const a = geo.atoms[i].pos;
        const b = geo.atoms[j].pos;
        return (
          <Line
            key={k}
            points={[a, b]}
            color="#c4b5fd"
            lineWidth={2.2}
            transparent
            opacity={0.85}
          />
        );
      })}
    </>
  );
}

function MoleculeGroup({ geo }: { geo: MoleculeGeometry }) {
  return (
    <group>
      <Atoms geo={geo} />
      <Bonds geo={geo} />
    </group>
  );
}

function Scene({ geo }: { geo: MoleculeGeometry }) {
  return (
    <>
      <color attach="background" args={["#0a0c14"]} />
      <PerspectiveCamera makeDefault position={[0, 1.2, 7.5]} fov={42} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 10, 8]} intensity={1.15} color="#e0e7ff" />
      <directionalLight position={[-8, -4, -6]} intensity={0.45} color="#f472b6" />
      <pointLight position={[0, 3, 4]} intensity={0.6} color="#a78bfa" />
      <Suspense fallback={null}>
        <MoleculeGroup geo={geo} />
      </Suspense>
      <OrbitControls
        enableDamping
        dampingFactor={0.06}
        minDistance={3.5}
        maxDistance={16}
        enablePan
      />
    </>
  );
}

type Props = {
  prediction: MoleculePrediction;
  /** When this matches `inputSmiles`, `geom` is shown; otherwise catalog fallback. */
  generated3d: { smiles: string; geom: MoleculeGeometry } | null;
  inputSmiles: string;
  geometryLoading?: boolean;
  className?: string;
};

export function MoleculeViewer({
  prediction,
  generated3d,
  inputSmiles,
  geometryLoading = false,
  className = "",
}: Props) {
  const catalogId = useMemo(
    () => resolveFallbackCatalogId(prediction),
    [prediction.id, prediction.smiles]
  );

  const geo = useMemo(() => {
    const g =
      generated3d &&
      normSmiles(generated3d.smiles) === normSmiles(inputSmiles) &&
      generated3d.geom.atoms.length > 0
        ? generated3d.geom
        : null;
    return g ?? MOLECULE_BY_COMPOUND[catalogId] ?? MOLECULE_BY_COMPOUND["cmp-a"];
  }, [generated3d, inputSmiles, catalogId]);

  const fromSmiles =
    generated3d &&
    normSmiles(generated3d.smiles) === normSmiles(inputSmiles) &&
    generated3d.geom.atoms.length > 0;

  const key = useMemo(
    () => `${prediction.id}-${fromSmiles ? "smiles" : catalogId}`,
    [prediction.id, fromSmiles, catalogId]
  );

  const caption = fromSmiles
    ? `${prediction.name} · 3D from SMILES`
    : geometryLoading
      ? `${prediction.name} · building 3D…`
      : prediction.name;

  return (
    <motion.div
      key={key}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#06080f] shadow-2xl ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(139,92,246,0.15),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_100%,rgba(244,63,94,0.08),transparent_45%)]" />
      <div className="h-[min(420px,55vh)] w-full min-h-[280px]">
        <Canvas key={key} gl={{ antialias: true, alpha: false }}>
          <Scene geo={geo} />
        </Canvas>
      </div>
      <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 bg-black/40 px-4 py-2.5 backdrop-blur-md">
        <p className="truncate text-center text-xs text-zinc-400">
          <span className="text-violet-300/90">Orbit: drag · Dolly: scroll</span>
          <span className="mx-2 text-zinc-600">·</span>
          {caption}
        </p>
      </div>
    </motion.div>
  );
}
