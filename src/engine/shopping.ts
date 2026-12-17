import { pocketCount } from './pieces.ts';
import type { Sheet } from './sheets.ts';
import { MATERIALS, type Hardware, type MaterialId, type Model } from './types.ts';

/** Starting guesses, not store prices. The Shopping tab lets them be changed. */
const SHEET_PRICE: Partial<Record<MaterialId, number>> = { ply34: 75, ply12: 60, ply14: 35 };

export interface Line extends Hardware {
  total: number;
}

export function shopping(model: Model, sheets: Sheet[], prices: Record<string, number>): Line[] {
  const lines: Hardware[] = [];
  for (const id of Object.keys(MATERIALS) as MaterialId[]) {
    const qty = sheets.filter((s) => s.material === id).length;
    if (qty) lines.push({ id: `sheet-${id}`, name: `${MATERIALS[id].name}, 4 × 8 ft`, qty, unit: 'sheet', price: SHEET_PRICE[id] ?? 0 });
  }
  const holes = (material: MaterialId) =>
    model.parts.filter((p) => p.material === material).reduce((sum, p) => sum + pocketCount(p), 0);
  const boxes = (n: number) => Math.ceil((n * 1.1) / 100);
  const thick = holes('ply34');
  const thin = holes('ply12');
  if (thick) lines.push({ id: 'screws-114', name: `Kreg screws, 1 1/4" coarse (uses ${thick})`, qty: boxes(thick), unit: 'box of 100', price: 8 });
  if (thin) lines.push({ id: 'screws-1', name: `Kreg screws, 1" coarse (uses ${thin})`, qty: boxes(thin), unit: 'box of 100', price: 8 });
  lines.push(...model.hardware);
  return lines.map((l) => {
    const price = prices[l.id] ?? l.price;
    return { ...l, price, total: price * l.qty };
  });
}
