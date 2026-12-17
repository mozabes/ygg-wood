// All sizes are inches. The room's axes: x from the left wall, y up from the floor,
// z out from the back wall.

export type MaterialId = 'ply34' | 'ply12' | 'ply14' | 'hardwood' | 'desktop';

export interface Material {
  name: string;
  /** Sheet goods are laid out on sheets of this size; other stock is only listed. */
  sheet?: { length: number; width: number };
  color: string;
}

export const MATERIALS: Record<MaterialId, Material> = {
  ply34: { name: '3/4" plywood', sheet: { length: 96, width: 48 }, color: '#d9b987' },
  ply12: { name: '1/2" plywood', sheet: { length: 96, width: 48 }, color: '#c9a36b' },
  ply14: { name: '1/4" plywood', sheet: { length: 96, width: 48 }, color: '#b8946a' },
  hardwood: { name: 'Hardwood', color: '#8a5a34' },
  desktop: { name: 'Ikea desktop', color: '#ece9e2' },
};

/** How a part moves when "open" is turned up. */
export type Motion =
  | { type: 'slide'; distance: number }
  | { type: 'hinge'; x: number; z: number; side: 'left' | 'right' };

/** Pocket holes drilled in from one edge of a part. */
export interface Pockets {
  /** `end`: both short edges. `side`: both long edges. `sideOne`: one long edge. */
  edge: 'end' | 'side' | 'sideOne';
  /** Where the holes face, so they end up hidden. */
  face: string;
}

export interface Part {
  id: string;
  name: string;
  /** The module it belongs to: "Left cabinet", "Top left drawer". */
  group: string;
  material: MaterialId;
  /** Finished size. Length is the longer cut side. */
  length: number;
  width: number;
  thick: number;
  /** Corner nearest the room's origin, and the size along x, y, z. */
  at: [number, number, number];
  size: [number, number, number];
  role: 'structure' | 'front' | 'drawer' | 'counter';
  pockets?: Pockets[];
  /** Sits in a groove, so it overlaps its neighbours on purpose. */
  seated?: boolean;
  motion?: Motion;
  /** A notch in the back edge, seen from above (the cable opening). */
  notch?: { width: number; depth: number };
  /** Anything the drawing can't show. */
  note?: string;
}

/** Something to buy that isn't a sheet. */
export interface Hardware {
  id: string;
  name: string;
  qty: number;
  unit: string;
  /** A starting guess in dollars. The person's own price wins. */
  price: number;
}

export interface Step {
  title: string;
  lines: string[];
}

export interface Problem {
  level: 'warning' | 'danger';
  text: string;
}

export interface Room {
  width: number;
  depth: number;
  height: number;
  baseboard: { height: number; thick: number };
}

/** Something in the room that isn't built: shown for scale. */
export interface Prop {
  name: string;
  at: [number, number, number];
  size: [number, number, number];
  color: string;
}

export interface Model {
  room: Room;
  parts: Part[];
  hardware: Hardware[];
  steps: Step[];
  problems: Problem[];
  props: Prop[];
}

export interface Param {
  key: string;
  label: string;
  group: string;
  min: number;
  max: number;
  step: number;
  value: number;
  help?: string;
  /** A count, not a measurement. */
  count?: boolean;
}

export type Values = Record<string, number>;

export interface Project {
  id: string;
  title: string;
  summary: string;
  params: Param[];
  build: (values: Values) => Model;
}
