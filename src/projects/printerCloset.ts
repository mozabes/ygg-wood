import { inches, r16 } from '../engine/format.ts';
import { baseFrame, board, caseBox, drawer, frontPanel, PLY, pocketSpots, REVEAL, slideFor, wallFiller } from '../engine/pieces.ts';
import { paintBoxes, paintFronts, SQUARE_UP } from '../engine/steps.ts';
import type { Hardware, Model, Part, Problem, Project, Step, Values } from '../engine/types.ts';

const PRINTER = { width: 15.6, depth: 15.9, height: 19.3 };
/** How far the baseboard's top sits under the cabinets, and the slack around the base. */
const CLEAR = 0.25;
const TOE_KICK = 3;

function build(v: Values): Model {
  const problems: Problem[] = [];
  const parts: Part[] = [];

  // Heights, from the floor up.
  const caseY = v.baseboardHeight + CLEAR;
  const caseTop = v.counterHeight - v.topThick;
  const caseH = r16(caseTop - caseY);

  // Depths, from the back wall out. The counter hangs past the closed fronts.
  const front = r16(v.topDepth - v.overhang - PLY);
  const depth = front - CLEAR - 0.25; // the gap behind the cabinet, then its 1/4" back
  const slide = slideFor(depth);

  // Two cabinets side by side, with a strip at each wall trimmed to fit.
  const leftX = v.wallGap;
  const leftW = v.leftWidth;
  const rightX = leftX + leftW;
  const rightW = r16(v.closetWidth - v.wallGap * 2 - leftW);
  const lid = v.lidWidth;

  const rowY = caseY + caseH - REVEAL - v.topRow;
  const lowerH = rowY - REVEAL - caseY;
  const shelfY = rowY - REVEAL / 2 - PLY / 2;
  const frontOf = (x: number, w: number) => ({ x: x + REVEAL / 2, width: w - REVEAL });

  parts.push(
    ...baseFrame({
      group: 'Base',
      x: v.baseboardThick + CLEAR / 2,
      width: r16(v.closetWidth - v.baseboardThick * 2 - CLEAR),
      height: caseY,
      back: v.baseboardThick + CLEAR,
      front: front - TOE_KICK,
      middles: [rightX],
    }),
  );

  // Left cabinet: cubby and drawer over a door.
  const L = 'Left cabinet';
  parts.push(
    ...caseBox({
      group: L, x: leftX, y: caseY, width: leftW, height: caseH, front, depth, topFrom: lid,
      backNote: 'Drill a 2" hole into the cubby for the power strip\'s cord, lined up with your outlet.',
    }),
    board({
      group: L, name: 'Fixed shelf', material: 'ply34', role: 'structure',
      at: [leftX + PLY, shelfY, front - depth], size: [leftW - PLY * 2, PLY, depth],
      pockets: [{ edge: leftW - PLY * 2 >= depth ? 'end' : 'side', face: 'underside' }],
      note: `Its top is ${inches(shelfY + PLY - caseY)} above the bottom of the cabinet.`,
    }),
    board({
      group: L, name: 'Cubby divider', material: 'ply34', role: 'structure',
      at: [lid - PLY, shelfY + PLY, front - depth], size: [PLY, caseY + caseH - shelfY - PLY, depth],
      pockets: [{ edge: 'sideOne', face: 'cubby side' }],
    }),
  );
  const leftFront = frontOf(leftX, leftW);
  const leftOpening = leftX + leftW - PLY - lid;
  // The door frame blocks the far left, so the cubby's front is fixed and only the drawer beside it
  // opens. The two meet over the middle of the divider.
  const seam = lid - PLY / 2;
  const drawerFrontX = seam + REVEAL / 2;
  parts.push(
    {
      ...frontPanel({
        group: L, name: 'Cubby panel', front, x: leftFront.x, y: rowY,
        width: r16(seam - REVEAL / 2 - leftFront.x), height: v.topRow,
      }),
      note: 'Fixed in place. Glue it to the cabinet and screw it on from inside the cubby, through a scrap block in each corner.',
    },
    ...drawer({
      group: 'Top left drawer', openingX: lid, openingWidth: leftOpening, front, slide,
      panel: { x: drawerFrontX, y: rowY, width: r16(leftFront.x + leftFront.width - drawerFrontX), height: v.topRow },
    }),
    frontPanel({
      group: 'Door', name: 'Door', ...leftFront, y: caseY, height: r16(lowerH), front,
      motion: { type: 'hinge', x: leftFront.x, z: front + PLY, side: 'left' },
    }),
  );

  // Right cabinet: a drawer over more drawers.
  const R = 'Right cabinet';
  const rightFront = frontOf(rightX, rightW);
  const rightOpening = { openingX: rightX + PLY, openingWidth: rightW - PLY * 2 };
  parts.push(
    ...caseBox({ group: R, x: rightX, y: caseY, width: rightW, height: caseH, front, depth }),
    ...drawer({ group: 'Top right drawer', ...rightOpening, front, slide, panel: { ...rightFront, y: rowY, height: v.topRow } }),
  );
  const lowerFront = r16((lowerH - REVEAL * (v.lowerDrawers - 1)) / v.lowerDrawers);
  for (let i = 0; i < v.lowerDrawers; i++) {
    parts.push(
      ...drawer({
        group: `Lower drawer ${i + 1}`, ...rightOpening, front, slide,
        panel: { ...rightFront, y: rowY - (lowerFront + REVEAL) * (i + 1), height: lowerFront },
      }),
    );
  }

  parts.push(
    wallFiller('Left wall filler', 0, v.wallGap, caseY, caseH, front),
    wallFiller('Right wall filler', v.closetWidth - v.wallGap, v.wallGap, caseY, caseH, front),
  );

  // Counter: the Ikea top with its cut end at the right wall, and the lift-off hardwood lid.
  const topLength = r16(v.closetWidth - lid);
  const battens = v.topThick - PLY;
  parts.push(
    board({
      group: 'Counter', name: 'Ikea top', material: 'desktop', role: 'counter',
      at: [lid, caseTop, 0], size: [topLength, v.topThick, v.topDepth],
      note: 'The cut end goes against the right wall.',
    }),
    board({
      group: 'Counter', name: 'Cubby lid', material: 'hardwood', role: 'counter',
      at: [1 / 16, v.counterHeight - PLY, 0], size: [lid - 1 / 8, PLY, v.topDepth],
      notch: { width: 3, depth: 2.5 },
      note: 'The 3" × 2 1/2" notch at the back lets cables through and is where you lift it.',
    }),
  );
  if (battens > 0.1) {
    for (const [name, x] of [['Lid runner, left', leftX], ['Lid runner, right', lid - 1.5 - 1 / 16]] as const) {
      parts.push({
        ...board({ group: 'Counter', name, material: 'hardwood', role: 'counter', at: [x, caseTop, 3], size: [1.5, battens, v.topDepth - 6] }),
        note: 'Glue under the lid, so it sits level with the Ikea top.',
      });
    }
  }

  // Things that won't work, or that deserve a second look.
  if (topLength > v.topLength)
    problems.push({ level: 'danger', text: `The Ikea top is ${inches(v.topLength)} long, but this needs ${inches(topLength)}. Make the lid wider.` });
  if (v.topDepth + 0.5 > v.closetDepth)
    problems.push({ level: 'danger', text: `The counter is ${inches(v.topDepth)} deep, which leaves no room before the door frame at ${inches(v.closetDepth)}.` });
  if (!slide) problems.push({ level: 'danger', text: 'The cabinets are too shallow for standard drawer slides.' });
  if (leftOpening < 9) problems.push({ level: 'warning', text: `The top left drawer has only ${inches(leftOpening)} to fit in. Narrow the lid or widen the left cabinet.` });
  if (leftFront.width > 24) problems.push({ level: 'warning', text: `A ${inches(leftFront.width)} door is wide enough to sag. Two doors would be better.` });
  if (lowerFront < 5) problems.push({ level: 'warning', text: `The lower drawers are only ${inches(lowerFront)} tall.` });
  if (lid - PLY * 2 - v.wallGap < 4) problems.push({ level: 'warning', text: 'The cubby may be too narrow for a power strip and its plugs.' });

  const drawers = 2 + v.lowerDrawers;
  const fronts = parts.filter((p) => p.role === 'front');
  const bandFeet = fronts.reduce((sum, p) => sum + (p.length + p.width) * 2, 0) / 12;
  const hardware: Hardware[] = [
    { id: `slides-${slide}`, name: `${slide}" side-mount, full-extension drawer slides`, qty: drawers, unit: 'pair', price: 15 },
    { id: 'hinges', name: 'Soft-close hinges, full overlay', qty: 1, unit: 'pair', price: 8 },
    { id: 'pulls', name: 'Pulls', qty: drawers + 1, unit: 'each', price: 5 },
    { id: 'lid-board', name: `Hardwood for the lid, 3/4" thick, at least ${inches(lid)} × ${inches(v.topDepth + 1)}, plus runners`, qty: 1, unit: 'board', price: 35 },
    { id: 'banding', name: `Iron-on edge banding, 3/4" (uses ${Math.ceil(bandFeet * 1.1)} ft)`, qty: Math.ceil((bandFeet * 1.1) / 25), unit: '25 ft roll', price: 9 },
    { id: 'stud-screws', name: 'Cabinet screws, 2 1/2"', qty: 1, unit: 'box', price: 9 },
    { id: 'front-screws', name: 'Screws, 1", for drawer fronts', qty: 1, unit: 'box', price: 6 },
    { id: 'glue', name: 'Wood glue', qty: 1, unit: 'bottle', price: 8 },
    { id: 'adhesive', name: 'Construction adhesive, for the Ikea top', qty: 1, unit: 'tube', price: 7 },
    { id: 'shims', name: 'Shims', qty: 1, unit: 'pack', price: 4 },
    { id: 'paint', name: 'Primer and water-based cabinet enamel', qty: 1, unit: 'quart of each', price: 45 },
  ];

  const spots = pocketSpots(depth).map(inches).join(', ');
  const steps: Step[] = [
    { title: 'Check the closet', lines: [
      `Measure the width at the back, middle and front, both low and at counter height. The plan uses ${inches(v.closetWidth)}; go with the smallest.`,
      'Find the studs in the back wall and mark them above counter height. Mark the outlet too.',
      'Measure the plywood. If it is thinner than 3/4", adjust the parts that fit between the cabinet sides.',
    ] },
    { title: 'Cut the plywood', lines: [
      'Follow the Sheets tab, and write each letter on its board as you go.',
      'Leave the door, drawer fronts, cubby panel and fillers until the cabinets are standing, in case a size changes.',
    ] },
    { title: 'Drill the pocket holes', lines: [
      'Set the jig for 3/4" stock, then again for the 1/2" drawer parts. The Boards tab shows every hole.',
      `On the edges that run front to back, holes go at ${spots} from one end.`,
      'Drill the cord hole in the left cabinet\'s back, where it meets the cubby.',
    ] },
    { title: 'Build the base', lines: [
      `Screw the cross pieces between the two rails. The frame is ${inches(caseY)} tall, which puts the cabinets just above the baseboard.`,
      'Set it in the closet and shim it level both ways. Everything above depends on this.',
    ] },
    { title: 'Build the two cabinets', lines: [
      `In the left cabinet, start with the fixed shelf, its top ${inches(shelfY + PLY - caseY)} above the bottom of the cabinet, then the cubby divider.`,
      'In both, join the bottom, top and wall strip to the sides with glue and 1 1/4" pocket screws.',
      SQUARE_UP,
      'Stand both on the base to check the fit, then take them back out.',
    ] },
    paintBoxes('the good side of each back panel'),
    { title: 'Install the cabinets', lines: [
      'Glue and staple the backs on, painted side in, and remove the scrap strips.',
      'Stand both on the base, clamp them flush at the front, and screw them together through the sides. Keep the screws clear of the drawer slides.',
      'Screw through the wall strips into the studs, with shims behind the strip where the wall falls away.',
    ] },
    { title: 'Build and hang the drawers', lines: [
      'Groove the 1/2" sides, fronts and backs, then assemble them around the bottoms with 1" pocket screws.',
      `Screw the ${slide}" slides to the cabinets and drawers. They need 1/2" on each side.`,
      'The left slide of the top left drawer goes on the cubby divider.',
      'Finish one drawer and test it before building the rest.',
    ] },
    paintFronts('the door, drawer fronts and cubby panel'),
    { title: 'Hang the fronts', lines: [
      'Fix the cubby panel first. Scuff the paint where it glues on, then screw from inside the cubby through a scrap block in each corner.',
      `Line the top left drawer front up with it. Space the fronts ${inches(REVEAL)} apart using shims, and screw them on from inside the drawer boxes.`,
      'Hang the door, then add the pulls.',
      'Fasten the filler strips flush with the cabinets, caulk the gaps, and touch up with a brush.',
    ] },
    { title: 'Fit the counter', lines: [
      `Cut the Ikea top to ${inches(topLength)} and sand the cut end. That end goes against the right wall.`,
      'Fix it to the plywood tops with construction adhesive. The paper core won\'t hold screws.',
      'Cut the hardwood lid, notch its back edge, and glue the runners under it. Give both sides a clear finish so it stays flat. It just rests in place.',
    ] },
  ];

  return {
    room: {
      width: v.closetWidth, depth: v.closetDepth, height: 66,
      baseboard: { height: v.baseboardHeight, thick: v.baseboardThick },
    },
    parts, hardware, steps, problems,
    props: [{
      name: 'Printer',
      at: [lid + (topLength - PRINTER.width) / 2, v.counterHeight, 4],
      size: [PRINTER.width, PRINTER.height, PRINTER.depth],
      color: '#3a3d42',
    }],
  };
}

export const printerCloset: Project = {
  id: 'printer-closet',
  title: 'Printer closet',
  summary: 'A wall-to-wall counter for the 3D printer, with drawers, a door, and a hidden power strip.',
  params: [
    { key: 'counterHeight', label: 'Counter height', group: 'Design', min: 28, max: 40, step: 0.25, value: 34 },
    { key: 'topRow', label: 'Top drawer height', group: 'Design', min: 4, max: 8, step: 0.25, value: 5.5 },
    { key: 'lowerDrawers', label: 'Lower drawers', group: 'Design', min: 1, max: 3, step: 1, value: 2, count: true },
    { key: 'leftWidth', label: 'Left cabinet width', group: 'Design', min: 16, max: 30, step: 0.25, value: 23.25 },
    { key: 'lidWidth', label: 'Hardwood lid width', group: 'Design', min: 5, max: 14, step: 0.25, value: 8 },
    { key: 'topLength', label: 'Length before cutting', group: 'Ikea top', min: 36, max: 80, step: 0.125, value: 47.25 },
    { key: 'topDepth', label: 'Depth', group: 'Ikea top', min: 16, max: 30, step: 0.125, value: 23.625 },
    { key: 'topThick', label: 'Thickness', group: 'Ikea top', min: 0.75, max: 2.25, step: 0.0625, value: 1.375 },
    { key: 'overhang', label: 'Overhang past the fronts', group: 'Ikea top', min: 0, max: 2, step: 0.125, value: 0.75 },
    { key: 'closetWidth', label: 'Wall to wall', group: 'Closet', min: 40, max: 56, step: 0.125, value: 47.5 },
    { key: 'closetDepth', label: 'Depth to the door frame', group: 'Closet', min: 18, max: 36, step: 0.125, value: 26.5 },
    { key: 'baseboardHeight', label: 'Baseboard height', group: 'Closet', min: 0, max: 8, step: 0.125, value: 5.5 },
    { key: 'baseboardThick', label: 'Baseboard thickness', group: 'Closet', min: 0, max: 1.25, step: 0.0625, value: 0.625 },
    { key: 'wallGap', label: 'Filler at each wall', group: 'Closet', min: 0.25, max: 2, step: 0.125, value: 0.5 },
  ],
  build,
};
