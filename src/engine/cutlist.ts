import { MATERIALS, type MaterialId, type Part } from './types.ts';

/** Identical boards, cut together. */
export interface Cut {
  /** A, B, C… the same letter on the cut list, sheets and drawings. */
  letter: string;
  material: MaterialId;
  length: number;
  width: number;
  thick: number;
  parts: Part[];
}

const letterOf = (i: number): string => (i < 26 ? '' : letterOf(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

export function cutList(parts: Part[]): Cut[] {
  const cuts = new Map<string, Cut>();
  for (const p of parts) {
    // Boards drilled or notched differently aren't interchangeable.
    const key = [p.material, p.length.toFixed(3), p.width.toFixed(3), p.thick.toFixed(3), JSON.stringify(p.pockets ?? []), p.note ?? '', p.notch ? 'n' : ''].join('|');
    const cut = cuts.get(key);
    if (cut) cut.parts.push(p);
    else cuts.set(key, { letter: '', material: p.material, length: p.length, width: p.width, thick: p.thick, parts: [p] });
  }
  const order = Object.keys(MATERIALS);
  return [...cuts.values()]
    .sort((a, b) => order.indexOf(a.material) - order.indexOf(b.material) || b.length * b.width - a.length * a.width)
    .map((c, i) => ({ ...c, letter: letterOf(i) }));
}

/** "Left cabinet: Left side, Right side · Right cabinet: Left side". */
export function usedFor(cut: Cut): string {
  const groups = new Map<string, string[]>();
  for (const p of cut.parts) groups.set(p.group, [...(groups.get(p.group) ?? []), p.name]);
  return [...groups].map(([g, names]) => `${g}: ${names.join(', ').toLowerCase()}`).join(' · ');
}
