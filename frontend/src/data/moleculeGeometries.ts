/** Ball-and-stick geometry (Å-scale in catalog entries; SMILES-derived uses normalized viewer units). */

export type Atom3D = {
  el: string;
  pos: [number, number, number];
};

export type MoleculeGeometry = {
  atoms: Atom3D[];
  bonds: [number, number][];
};

const C: Atom3D["el"] = "C";
const N: Atom3D["el"] = "N";
const O: Atom3D["el"] = "O";
const H: Atom3D["el"] = "H";

function ring6(y: number, r: number): [number, number, number][] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number];
  });
}

/** Aryl acid–like: ring + isopropyl branch + acid stub */
const cmpA: MoleculeGeometry = (() => {
  const ring = ring6(0, 1.35);
  const atoms: Atom3D[] = ring.map((p) => ({ el: C, pos: p }));
  atoms.push(
    { el: C, pos: [0, 0, -1.55] },
    { el: C, pos: [-0.9, 0.6, -2.35] },
    { el: C, pos: [0.9, 0.6, -2.35] },
    { el: C, pos: [1.55, -0.35, 0.35] },
    { el: O, pos: [2.35, -0.85, 0.1] },
    { el: O, pos: [1.65, -0.15, 1.25] },
    { el: H, pos: [2.85, -1.1, 0.45] }
  );
  const bonds: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [3, 6],
    [6, 7],
    [6, 8],
    [4, 9],
    [9, 10],
    [9, 11],
  ];
  return { atoms, bonds };
})();

/** Quinone-like stressor: compact ring + four carbonyl oxygens (stylized) */
const cmpB: MoleculeGeometry = (() => {
  const ring = ring6(0, 1.15);
  const atoms: Atom3D[] = ring.map((p) => ({ el: C, pos: p }));
  atoms.push(
    { el: O, pos: [0, 0.9, 1.35] },
    { el: O, pos: [0, 0.9, -1.35] },
    { el: O, pos: [1.35, -0.5, 0] },
    { el: O, pos: [-1.35, -0.5, 0] },
    { el: C, pos: [0, -1.35, 0] }
  );
  const bonds: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [0, 6],
    [3, 7],
    [2, 8],
    [5, 9],
    [4, 10],
  ];
  return { atoms, bonds };
})();

/** Small polar amide */
const cmpC: MoleculeGeometry = (() => {
  const atoms: Atom3D[] = [
    { el: C, pos: [0, 0, 0] },
    { el: C, pos: [1.45, 0, 0] },
    { el: O, pos: [2.05, 0.95, 0] },
    { el: N, pos: [2.05, -0.95, 0] },
    { el: C, pos: [3.35, -0.95, 0] },
    { el: O, pos: [0, 1.2, 0] },
    { el: H, pos: [-0.95, 0, 0] },
    { el: H, pos: [-0.35, -0.85, 0] },
    { el: H, pos: [3.85, -0.2, 0.75] },
  ];
  const bonds: [number, number][] = [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [0, 5],
    [0, 6],
    [0, 7],
    [4, 8],
  ];
  return { atoms, bonds };
})();

/** Aniline + ester (stylized) */
const cmpD: MoleculeGeometry = (() => {
  const ring = ring6(0, 1.25);
  const atoms: Atom3D[] = ring.map((p) => ({ el: C, pos: p }));
  atoms.push(
    { el: N, pos: [0, 0.1, -1.5] },
    { el: H, pos: [0.75, -0.35, -2.1] },
    { el: H, pos: [-0.75, -0.35, -2.1] },
    { el: C, pos: [1.45, 0.35, 0.9] },
    { el: O, pos: [2.35, -0.25, 0.65] },
    { el: O, pos: [1.35, 1.15, 1.35] },
    { el: C, pos: [2.1, 1.85, 1.85] }
  );
  const bonds: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [0, 6],
    [6, 7],
    [6, 8],
    [2, 9],
    [9, 10],
    [9, 11],
    [11, 12],
  ];
  return { atoms, bonds };
})();

export const MOLECULE_BY_COMPOUND: Record<string, MoleculeGeometry> = {
  "cmp-a": cmpA,
  "cmp-b": cmpB,
  "cmp-c": cmpC,
  "cmp-d": cmpD,
  /** Placeholder geometry for notebook-alignment catalog row */
  "nb-ref": cmpA,
};

export const ELEMENT_COLOR: Record<string, string> = {
  H: "#f8fafc",
  C: "#9ca3af",
  N: "#6366f1",
  O: "#f43f5e",
  F: "#22d3ee",
  P: "#f97316",
  S: "#eab308",
  Cl: "#4ade80",
  Br: "#fb923c",
  I: "#a855f7",
  X: "#64748b",
};

export const ELEMENT_RADIUS: Record<string, number> = {
  H: 0.22,
  C: 0.38,
  N: 0.36,
  O: 0.34,
  F: 0.3,
  P: 0.4,
  S: 0.38,
  Cl: 0.4,
  Br: 0.42,
  I: 0.44,
  X: 0.36,
};

export function elementColor(el: string): string {
  return ELEMENT_COLOR[el] ?? ELEMENT_COLOR.X;
}

export function elementRadius(el: string): number {
  return ELEMENT_RADIUS[el] ?? ELEMENT_RADIUS.X;
}
