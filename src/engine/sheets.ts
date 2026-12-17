import type { Cut } from './cutlist.ts';
import { MATERIALS, type MaterialId } from './types.ts';

export const KERF = 0.125;

export interface Placed {
  letter: string;
  x: number;
  y: number;
  /** Along the sheet's length, then across it. */
  w: number;
  h: number;
}

export interface Sheet {
  material: MaterialId;
  length: number;
  width: number;
  placed: Placed[];
}

interface Space { x: number; y: number; w: number; h: number }

/**
 * Lay boards out on sheets so every cut can run straight across the piece being cut, the way a
 * track or table saw works. Tries a few orders and ways to split, and keeps the fewest sheets.
 */
export function layOut(cuts: Cut[]): { sheets: Sheet[]; tooBig: Cut[] } {
  const sheets: Sheet[] = [];
  const tooBig: Cut[] = [];
  for (const material of Object.keys(MATERIALS) as MaterialId[]) {
    const stock = MATERIALS[material].sheet;
    if (!stock) continue;
    const fits = (c: Cut) => (c.length <= stock.length && c.width <= stock.width);
    const mine = cuts.filter((c) => c.material === material);
    tooBig.push(...mine.filter((c) => !fits(c)));
    const boards = mine.filter(fits).flatMap((c) => c.parts.map(() => c));
    if (!boards.length) continue;

    const orders: ((a: Cut, b: Cut) => number)[] = [
      (a, b) => b.length * b.width - a.length * a.width,
      (a, b) => b.length - a.length || b.width - a.width,
      (a, b) => b.width - a.width || b.length - a.length,
    ];
    let best: Sheet[] | undefined;
    for (const order of orders) {
      for (const split of ['short', 'long', 'row'] as const) {
        const tried = pack([...boards].sort(order), material, stock, split);
        if (!best || score(tried) < score(best)) best = tried;
      }
    }
    sheets.push(...best!);
  }
  return { sheets, tooBig };
}

/** Fewer sheets first, then the emptiest last sheet, which leaves the biggest offcut. */
function score(sheets: Sheet[]): number {
  const used = sheets.map((s) => s.placed.reduce((sum, p) => sum + p.w * p.h, 0) / (s.length * s.width));
  return sheets.length + Math.min(...used);
}

function pack(boards: Cut[], material: MaterialId, stock: { length: number; width: number }, split: 'short' | 'long' | 'row'): Sheet[] {
  const sheets: (Sheet & { free: Space[] })[] = [];
  for (const b of boards) {
    let pick: { sheet: (typeof sheets)[number]; i: number; w: number; h: number; left: number } | undefined;
    const look = (sheet: (typeof sheets)[number]) =>
      sheet.free.forEach((f, i) => {
        for (const [w, h] of [[b.length, b.width], [b.width, b.length]]) {
          if (w > f.w + 1e-6 || h > f.h + 1e-6) continue;
          const left = Math.min(f.w - w, f.h - h);
          if (!pick || left < pick.left) pick = { sheet, i, w, h, left };
        }
      });
    for (const s of sheets) {
      look(s);
      if (pick) break;
    }
    if (!pick) {
      const fresh = { material, ...stock, placed: [], free: [{ x: 0, y: 0, w: stock.length, h: stock.width }] };
      sheets.push(fresh);
      look(fresh);
    }
    const { sheet, i, w, h } = pick!;
    const f = sheet.free[i];
    sheet.placed.push({ letter: b.letter, x: f.x, y: f.y, w, h });
    const right = f.w - w - KERF;
    const below = f.h - h - KERF;
    const across = split === 'row' ? true : split === 'short' ? right < below : right >= below;
    const rest: Space[] = across
      ? [{ x: f.x + w + KERF, y: f.y, w: right, h }, { x: f.x, y: f.y + h + KERF, w: f.w, h: below }]
      : [{ x: f.x + w + KERF, y: f.y, w: right, h: f.h }, { x: f.x, y: f.y + h + KERF, w, h: below }];
    sheet.free.splice(i, 1, ...rest.filter((r) => r.w > 1 && r.h > 1));
  }
  return sheets.map(({ free: _, ...s }) => s);
}
