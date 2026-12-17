import { inches } from './format.ts';
import { REVEAL } from './pieces.ts';
import type { Step } from './types.ts';

// Painting, the same for every build: boxes assembled with their backs off, everything else flat.

/** Keeps a box square, and open to spray through, until its back goes on. */
export const SQUARE_UP =
  'Check each box corner to corner both ways. When the two match, tack a scrap strip across the back to hold it square. Leave the backs off for now.';

/** `flat`: what gets sprayed lying down along with the boxes. */
export const paintBoxes = (flat: string): Step => ({
  title: 'Paint the boxes',
  lines: [
    'Band or fill the edges that will show, then sand to 180 grit.',
    'Mask the back edges of the boxes, where the backs will be glued on.',
    'Spray the insides and front edges with the backs still off, so the spray passes through. Skip the sides that face a wall or another box.',
    `Spray ${flat} lying flat. Brush the front rail of the base.`,
    'Prime, sand lightly with 220 grit, wipe off the dust, then spray two or three thin coats. Use a water-based cabinet enamel, and practice on scrap first.',
    'Leave the drawer boxes unpainted, or give them a clear coat.',
    'Let the paint harden for several days before moving or stacking anything. The can gives the full time.',
  ],
});

export const paintFronts = (fronts: string): Step => ({
  title: 'Cut and paint the fronts',
  lines: [
    `Measure the standing boxes, then cut ${fronts}. Leave ${inches(REVEAL)} between fronts.`,
    'Drill the hinge and pull holes before painting.',
    'Trim the filler strips to the walls now, so they can be painted too.',
    'Band, fill and sand, then spray everything flat: backs first, let them dry, flip, and spray the faces last. Catch the edges both times.',
  ],
});
