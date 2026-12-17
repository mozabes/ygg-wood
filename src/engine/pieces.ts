// The reusable pieces. Each returns plain parts; a project places them and adds its own.
import { r16 } from './format.ts';
import type { Motion, Part } from './types.ts';

export const PLY = 0.75;
export const DRAWER_PLY = 0.5;
export const BACK = 0.25;
/** Gap between neighbouring doors and drawer fronts. */
export const REVEAL = 0.125;
/** Side-mount slides need exactly this much on each side. */
export const SLIDE_GAP = 0.5;
const SLIDES = [24, 22, 20, 18, 16, 14, 12, 10];

type PartInput = Omit<Part, 'id' | 'length' | 'width' | 'thick'>;

/** A board from the space it fills: the thinnest side is its thickness, the longest its length. */
export function board(input: PartInput): Part {
  const [thick, width, length] = [...input.size].sort((a, b) => a - b);
  return { ...input, id: `${input.group}/${input.name}`, thick, width, length };
}

/** The longest slide that fits a cabinet this deep. */
export const slideFor = (depth: number) => SLIDES.find((s) => s <= depth - 1) ?? 0;

/** Pocket hole positions along an edge: 2" in from each end, then no more than 8" apart. */
export function pocketSpots(edge: number): number[] {
  const inset = Math.min(2, edge / 4);
  const span = edge - inset * 2;
  const gaps = Math.max(1, Math.ceil(span / 8));
  return Array.from({ length: gaps + 1 }, (_, i) => inset + (span * i) / gaps);
}

export function pocketCount(part: Part): number {
  return (part.pockets ?? []).reduce((sum, p) => {
    const edge = p.edge === 'end' ? part.width : part.length;
    return sum + pocketSpots(edge).length * (p.edge === 'sideOne' ? 1 : 2);
  }, 0);
}

export interface CaseOptions {
  group: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Front edge of the sides. */
  front: number;
  /** Depth of the sides. The back panel goes behind them. */
  depth: number;
  /** Where the top panel starts, if something on the left stays open from above. */
  topFrom?: number;
  backNote?: string;
  /** Where the top's pocket holes face. */
  topFace?: string;
  /** Leave the wall strip out when a divider is in its way, and add shorter ones. */
  noWallStrip?: boolean;
}

/** A cabinet box: two sides, a bottom, a top, a back, and a strip to screw into the studs. */
export function caseBox(o: CaseOptions): Part[] {
  const z = o.front - o.depth;
  const inner = o.width - PLY * 2;
  const topX = o.topFrom ?? o.x + PLY;
  const topWidth = o.x + o.width - PLY - topX;
  const base = { group: o.group, material: 'ply34', role: 'structure' } as const;
  return [
    board({ ...base, name: 'Left side', at: [o.x, o.y, z], size: [PLY, o.height, o.depth] }),
    board({ ...base, name: 'Right side', at: [o.x + o.width - PLY, o.y, z], size: [PLY, o.height, o.depth] }),
    board({
      ...base,
      name: 'Bottom',
      at: [o.x + PLY, o.y, z],
      size: [inner, PLY, o.depth],
      pockets: [{ edge: inner >= o.depth ? 'end' : 'side', face: 'underside' }],
    }),
    board({
      ...base,
      name: 'Top',
      at: [topX, o.y + o.height - PLY, z],
      size: [topWidth, PLY, o.depth],
      pockets: [{ edge: topWidth >= o.depth ? 'end' : 'side', face: o.topFace ?? 'top side, under the counter' }],
    }),
    ...(o.noWallStrip ? [] : [wallStrip(o.group, 'Wall strip', topX, topWidth, o.y + o.height - PLY, z)]),
    board({
      ...base,
      name: 'Back',
      material: 'ply14',
      at: [o.x, o.y, z - BACK],
      size: [o.width, o.height, BACK],
      note: o.backNote,
    }),
  ];
}

/** A strip under a cabinet's top, at the back, for screwing into the studs. */
export const wallStrip = (group: string, name: string, x: number, width: number, under: number, z: number): Part =>
  board({
    group, name, material: 'ply34', role: 'structure',
    at: [x, under - 3.5, z],
    size: [width, 3.5, PLY],
    pockets: [{ edge: 'end', face: 'back' }],
    note: 'Screw through this into the studs.',
  });

/** Covers the gap between a cabinet and the wall. Listed 1/2" wide so it can be trimmed to fit. */
export const wallFiller = (name: string, x: number, gap: number, y: number, height: number, front: number): Part => ({
  ...board({ group: 'Wall fillers', name, material: 'ply34', role: 'structure', at: [x, y, front - PLY], size: [gap, height, PLY] }),
  length: height,
  width: gap + 0.5,
  thick: PLY,
  note: 'This is 1/2" wider than the gap on purpose. Trim it to follow the wall.',
});

export interface FrontOptions {
  group: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Front edge of the cabinet box. */
  front: number;
  motion?: Motion;
}

/** A door or drawer front that covers the cabinet's edges. */
export const frontPanel = (o: FrontOptions): Part =>
  board({
    group: o.group,
    name: o.name,
    material: 'ply34',
    role: 'front',
    at: [o.x, o.y, o.front],
    size: [o.width, o.height, PLY],
    motion: o.motion,
  });

export interface DrawerOptions {
  group: string;
  /** The opening between the two sides the slides screw to. */
  openingX: number;
  openingWidth: number;
  front: number;
  slide: number;
  panel: { x: number; y: number; width: number; height: number };
}

/** A drawer box on side-mount slides, with its front. */
export function drawer(o: DrawerOptions): Part[] {
  const motion: Motion = { type: 'slide', distance: o.slide * 0.9 };
  const x = o.openingX + SLIDE_GAP;
  const y = o.panel.y + 1;
  const width = o.openingWidth - SLIDE_GAP * 2;
  const height = r16(o.panel.height - 2);
  const z = o.front - o.slide;
  const inner = width - DRAWER_PLY * 2;
  const groove = 0.25;
  const base = { group: o.group, material: 'ply12', role: 'drawer', motion } as const;
  const grooveNote = 'Cut a 1/4" × 1/4" groove for the bottom, 1/4" up from the lower edge, on the inside.';
  return [
    board({ ...base, name: 'Left side', at: [x, y, z], size: [DRAWER_PLY, height, o.slide], note: grooveNote }),
    board({ ...base, name: 'Right side', at: [x + width - DRAWER_PLY, y, z], size: [DRAWER_PLY, height, o.slide], note: grooveNote }),
    board({ ...base, name: 'Box front', at: [x + DRAWER_PLY, y, o.front - DRAWER_PLY], size: [inner, height, DRAWER_PLY], pockets: [{ edge: 'end', face: 'outside' }], note: grooveNote }),
    board({ ...base, name: 'Box back', at: [x + DRAWER_PLY, y, z], size: [inner, height, DRAWER_PLY], pockets: [{ edge: 'end', face: 'outside' }], note: grooveNote }),
    board({
      ...base,
      name: 'Drawer bottom',
      material: 'ply14',
      seated: true,
      at: [x + DRAWER_PLY - groove + 1 / 32, y + 0.25, z + DRAWER_PLY - groove + 1 / 32],
      size: [inner + groove * 2 - 1 / 16, BACK, o.slide - DRAWER_PLY * 2 + groove * 2 - 1 / 16],
    }),
    frontPanel({ group: o.group, name: 'Drawer front', ...o.panel, front: o.front, motion }),
  ];
}

export interface BaseOptions {
  group: string;
  x: number;
  width: number;
  height: number;
  back: number;
  front: number;
  /** Centres of the cross pieces between the two ends. */
  middles: number[];
}

/** A ladder-shaped frame the cabinets stand on, set inside the baseboards. */
export function baseFrame(o: BaseOptions): Part[] {
  const base = { group: o.group, material: 'ply34', role: 'structure' } as const;
  const deep = o.front - o.back - PLY * 2;
  const xs = [o.x, ...o.middles.map((m) => m - PLY / 2), o.x + o.width - PLY];
  return [
    board({ ...base, name: 'Front rail', at: [o.x, 0, o.front - PLY], size: [o.width, o.height, PLY] }),
    board({ ...base, name: 'Back rail', at: [o.x, 0, o.back], size: [o.width, o.height, PLY] }),
    ...xs.map((x, i) =>
      board({
        ...base,
        name: `Cross piece ${i + 1}`,
        at: [x, 0, o.back + PLY],
        size: [PLY, o.height, deep],
        pockets: [{ edge: 'end', face: 'inside of the frame' }],
      }),
    ),
  ];
}
