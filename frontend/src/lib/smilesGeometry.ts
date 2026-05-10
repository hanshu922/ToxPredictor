import { ConformerGenerator, Molecule, Resources } from "openchemlib";
import type { Atom3D, MoleculeGeometry } from "../data/moleculeGeometries";

const Z_TO_EL: Record<number, string> = {
  1: "H",
  2: "He",
  3: "Li",
  5: "B",
  6: "C",
  7: "N",
  8: "O",
  9: "F",
  11: "Na",
  12: "Mg",
  13: "Al",
  14: "Si",
  15: "P",
  16: "S",
  17: "Cl",
  19: "K",
  35: "Br",
  53: "I",
};

function elSymbol(z: number): string {
  return Z_TO_EL[z] ?? "X";
}

let resourcesPromise: Promise<void> | null = null;

export function ensureOpenChemLibResources(): Promise<void> {
  if (!resourcesPromise) {
    const url = `${import.meta.env.BASE_URL}openchemlib-resources.json`;
    resourcesPromise = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`OpenChemLib resources failed to load (${r.status})`);
        return r.json() as Promise<Record<string, string>>;
      })
      .then((data) => {
        Resources.register(data);
      });
  }
  return resourcesPromise;
}

function normalizeCoords(atoms: Atom3D[]): Atom3D[] {
  if (atoms.length === 0) return atoms;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const a of atoms) {
    cx += a.pos[0];
    cy += a.pos[1];
    cz += a.pos[2];
  }
  cx /= atoms.length;
  cy /= atoms.length;
  cz /= atoms.length;
  const centered = atoms.map((a) => ({
    el: a.el,
    pos: [a.pos[0] - cx, a.pos[1] - cy, a.pos[2] - cz] as [number, number, number],
  }));
  let maxD = 0.001;
  for (const a of centered) {
    const d = Math.hypot(a.pos[0], a.pos[1], a.pos[2]);
    if (d > maxD) maxD = d;
  }
  const scale = 3.2 / maxD;
  return centered.map((a) => ({
    el: a.el,
    pos: [a.pos[0] * scale, a.pos[1] * scale, a.pos[2] * scale] as [number, number, number],
  }));
}

/**
 * Builds 3D ball-and-stick geometry from SMILES (OpenChemLib conformer, Å → scaled for the viewer).
 */
export async function buildGeometryFromSmiles(smiles: string): Promise<MoleculeGeometry | null> {
  const s = smiles.replace(/\s+/g, "").trim();
  if (!s) return null;

  await ensureOpenChemLibResources();

  let mol: Molecule;
  try {
    mol = Molecule.fromSmiles(s);
  } catch {
    return null;
  }

  const seed = (Date.now() % 2_000_000_000) + 1;
  const gen = new ConformerGenerator(seed);
  const conf = gen.getOneConformerAsMolecule(mol);
  if (!conf) return null;

  const nAtoms = conf.getAllAtoms();
  const atoms: Atom3D[] = [];
  for (let i = 0; i < nAtoms; i++) {
    const z = conf.getAtomicNo(i);
    atoms.push({
      el: elSymbol(z),
      pos: [conf.getAtomX(i), conf.getAtomY(i), conf.getAtomZ(i)],
    });
  }

  const nBonds = conf.getAllBonds();
  const bonds: [number, number][] = [];
  for (let i = 0; i < nBonds; i++) {
    const a = conf.getBondAtom(0, i);
    const b = conf.getBondAtom(1, i);
    bonds.push([a, b]);
  }

  return {
    atoms: normalizeCoords(atoms),
    bonds,
  };
}
