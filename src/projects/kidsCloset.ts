import { inches, r16 } from '../engine/format.ts';
import { baseFrame, board, caseBox, drawer, frontPanel, PLY, REVEAL, slideFor, wallFiller, wallStrip } from '../engine/pieces.ts';
import { paintBoxes, paintFronts, SQUARE_UP } from '../engine/steps.ts';
import type { Hardware, Model, Part, Problem, Project, Step, Values } from '../engine/types.ts';

const CLEAR = 0.25;
const TOE_KICK = 3;
/** The gap behind a cabinet, then its 1/4" back. */
const BEHIND = 0.5;
/** Room for a pull in front of a closed drawer. */
const PULL = 1.5;

// Three layers stacked on one base: a drawer box and a cubby box on each side, then a row of
// cabinets. Separate boxes are light enough to lift, and the cubbies can be shallower than the drawers.
function build(v: Values): Model {
  const problems: Problem[] = [];
  const parts: Part[] = [];

  const sideW = r16((v.closetWidth - v.wallGap * 2) / 2);
  const run = sideW * 2;
  const cabinetW = r16(run / v.cabinets);
  const sides = [['Left', v.wallGap], ['Right', v.wallGap + sideW]] as const;

  const lowFront = BEHIND + v.drawerDepth;
  const highFront = BEHIND + v.upperDepth;
  const slide = slideFor(v.drawerDepth);

  const drawersY = v.baseboardHeight + CLEAR;
  const drawersH = (v.drawerHeight + REVEAL) * v.drawers;
  const cubbiesY = drawersY + drawersH;
  const cubbiesH = v.cubbyHeight * v.rows + PLY * (v.rows - 1) + PLY * 2;
  const cabinetsY = cubbiesY + cubbiesH;
  const top = cabinetsY + v.cabinetHeight;
  const ledge = v.drawerDepth - v.upperDepth;

  parts.push(
    ...baseFrame({
      group: 'Base',
      x: v.baseboardThick + CLEAR / 2,
      width: r16(v.closetWidth - v.baseboardThick * 2 - CLEAR),
      height: drawersY,
      back: v.baseboardThick + CLEAR,
      front: lowFront - TOE_KICK,
      middles: [v.wallGap + sideW],
    }),
  );

  let edging = 0; // the cubbies' front edges, which stay in view
  const inner = sideW - PLY * 2;
  const opening = (inner - PLY) / 2;
  for (const [side, x] of sides) {
    parts.push(
      ...caseBox({
        group: `${side} drawer box`, x, y: drawersY, width: sideW, height: drawersH, front: lowFront, depth: v.drawerDepth,
        topFace: ledge > 0 ? 'underside' : 'top side, under the cubbies',
      }),
    );
    for (let i = 0; i < v.drawers; i++) {
      parts.push(
        ...drawer({
          group: `${side} drawer ${i + 1}`, openingX: x + PLY, openingWidth: inner, front: lowFront, slide,
          panel: { x: x + REVEAL / 2, y: cubbiesY - (v.drawerHeight + REVEAL) * (i + 1), width: sideW - REVEAL, height: v.drawerHeight },
        }),
      );
    }

    const group = `${side} cubbies`;
    const middle = x + PLY + opening;
    const cubbyParts = [
      ...caseBox({
        group, x, y: cubbiesY, width: sideW, height: cubbiesH, front: highFront, depth: v.upperDepth,
        topFace: 'top side, under the cabinets', noWallStrip: true,
      }),
      board({
        group, name: 'Middle divider', material: 'ply34', role: 'structure',
        at: [middle, cubbiesY + PLY, BEHIND], size: [PLY, cubbiesH - PLY * 2, v.upperDepth],
        note: 'Screw into its ends through the top and bottom of the box, so no holes show. Drill shelf pin holes on both faces, offset so they don\'t meet.',
      }),
    ];
    for (const [half, at] of [['left', x + PLY], ['right', middle + PLY]] as const) {
      cubbyParts.push(wallStrip(group, `Wall strip, ${half}`, at, opening, cubbiesY + cubbiesH - PLY, BEHIND));
      for (let r = 1; r < v.rows; r++) {
        cubbyParts.push(
          board({
            group, name: `Shelf ${r}, ${half}`, material: 'ply34', role: 'structure',
            at: [at + 1 / 16, cubbiesY + PLY + v.cubbyHeight * r + PLY * (r - 1), BEHIND],
            size: [r16(opening - 1 / 8), PLY, v.upperDepth],
            note: 'Rests on shelf pins, so it can move as the boys grow.',
          }),
        );
      }
    }
    edging += cubbyParts
      .filter((p) => p.material === 'ply34' && !p.name.startsWith('Wall strip'))
      .reduce((sum, p) => sum + Math.max(p.size[0], p.size[1]), 0);
    parts.push(...cubbyParts);
  }

  for (let i = 0; i < v.cabinets; i++) {
    const group = `Cabinet ${i + 1}`;
    const x = v.wallGap + cabinetW * i;
    const hinge = i === v.cabinets - 1 ? 'right' : 'left';
    const panel = { x: x + REVEAL / 2, width: cabinetW - REVEAL };
    parts.push(
      ...caseBox({ group, x, y: cabinetsY, width: cabinetW, height: v.cabinetHeight, front: highFront, depth: v.upperDepth, topFace: 'top side' }),
      frontPanel({
        group, name: 'Door', ...panel, y: cabinetsY + REVEAL, height: v.cabinetHeight - REVEAL, front: highFront,
        motion: { type: 'hinge', side: hinge, x: hinge === 'left' ? panel.x : panel.x + panel.width, z: highFront + PLY },
      }),
    );
  }

  for (const [name, y, height, front] of [
    ['drawers', drawersY, drawersH, lowFront],
    ['cubbies', cubbiesY, cubbiesH, highFront],
    ['cabinets', cabinetsY, v.cabinetHeight, highFront],
  ] as const) {
    parts.push(
      wallFiller(`Left of the ${name}`, 0, v.wallGap, y, height, front),
      wallFiller(`Right of the ${name}`, v.closetWidth - v.wallGap, v.wallGap, y, height, front),
    );
  }

  const faces = Math.max(lowFront, highFront) + PLY;
  if (faces + PULL > v.closetDepth)
    problems.push({ level: 'danger', text: `The fronts come out ${inches(faces)}, which leaves under ${inches(PULL)} for pulls before the door frame at ${inches(v.closetDepth)}.` });
  if (v.upperDepth > v.drawerDepth) problems.push({ level: 'danger', text: 'The cubbies are deeper than the drawers they stand on.' });
  if (top > v.ceiling) problems.push({ level: 'danger', text: `This is ${inches(top)} tall, higher than the ${inches(v.ceiling)} ceiling.` });
  else if (v.ceiling - top < 8) problems.push({ level: 'warning', text: `Only ${inches(v.ceiling - top)} is left above the cabinets for storage.` });
  if (!slide) problems.push({ level: 'danger', text: 'The drawers are too shallow for standard slides.' });
  if (cabinetW - REVEAL > 24) problems.push({ level: 'warning', text: `A ${inches(cabinetW - REVEAL)} cabinet door is wide enough to sag. Use more cabinets.` });

  const drawers = v.drawers * 2;
  const shelves = (v.rows - 1) * 4;
  const fronts = parts.filter((p) => p.role === 'front');
  const bandFeet = (fronts.reduce((sum, p) => sum + (p.length + p.width) * 2, 0) + edging) / 12;
  const hardware: Hardware[] = [
    { id: `slides-${slide}`, name: `${slide}" side-mount, full-extension drawer slides`, qty: drawers, unit: 'pair', price: 15 },
    { id: 'hinges', name: 'Soft-close hinges, full overlay', qty: v.cabinets, unit: 'pair', price: 8 },
    { id: 'pulls', name: 'Pulls', qty: drawers + v.cabinets, unit: 'each', price: 5 },
    { id: 'shelf-pins', name: `Shelf pins, 1/4" (uses ${shelves * 4})`, qty: Math.ceil((shelves * 4) / 25), unit: 'pack of 25', price: 6 },
    { id: 'banding', name: `Iron-on edge banding, 3/4" (uses ${Math.ceil(bandFeet * 1.1)} ft)`, qty: Math.ceil((bandFeet * 1.1) / 25), unit: '25 ft roll', price: 9 },
    { id: 'stud-screws', name: 'Cabinet screws, 2 1/2"', qty: 1, unit: 'box', price: 9 },
    { id: 'divider-screws', name: 'Wood screws, 2", for the dividers', qty: 1, unit: 'box', price: 7 },
    { id: 'front-screws', name: 'Screws, 1", for drawer fronts', qty: 1, unit: 'box', price: 6 },
    { id: 'glue', name: 'Wood glue', qty: 1, unit: 'bottle', price: 8 },
    { id: 'shims', name: 'Shims', qty: 1, unit: 'pack', price: 4 },
    { id: 'paint-gallon', name: 'Primer and water-based cabinet enamel', qty: 1, unit: 'gallon of each', price: 80 },
  ];

  const steps: Step[] = [
    { title: 'Check the closet', lines: [
      `Measure the width at the back, middle and front, at several heights. The plan uses ${inches(v.closetWidth)}; go with the smallest.`,
      `Measure the ceiling. The cabinets end ${inches(top)} above the floor.`,
      'Find the studs in the back wall and mark them all the way up.',
      'Measure the plywood. If it is thinner than 3/4", adjust the parts that fit between the cabinet sides.',
    ] },
    { title: 'Cut the plywood', lines: [
      'Follow the Sheets tab, and write each letter on its board as you go.',
      'Leave the doors, drawer fronts and fillers until the boxes are standing, in case a size changes.',
    ] },
    { title: 'Drill the holes', lines: [
      'Drill the pocket holes with the jig set for 3/4" stock, then again for the 1/2" drawer parts.',
      'Drill shelf pin holes in the cubby sides and dividers before assembly. Put two or three extra holes above and below each shelf, so the shelves can move later.',
    ] },
    { title: 'Build the base', lines: [
      `Screw the cross pieces between the two rails. The frame is ${inches(drawersY)} tall, which puts the cabinets just above the baseboard.`,
      'Set it in the closet and shim it level both ways. Everything above depends on this.',
    ] },
    { title: 'Build the boxes', lines: [
      `Build two drawer boxes, two cubby boxes and ${v.cabinets} cabinets. Join the bottom, top and wall strips to the sides with glue and 1 1/4" pocket screws.`,
      'In the cubby boxes, center the divider and screw into it through the top and bottom, then add the two wall strips.',
      SQUARE_UP,
      'Set the drawer and cubby boxes on the base to check the fit, then take them back out.',
    ] },
    paintBoxes('the shelves and the good side of each back panel'),
    { title: 'Stack and anchor them', lines: [
      'Glue and staple the backs on, painted side in, and remove the scrap strips.',
      'Stand the two drawer boxes on the base, clamp them flush at the front, and screw them together.',
      'Screw through their wall strips into the studs before adding the next layer.',
      'Lift the cubby boxes on, screw them to the drawer boxes and each other, and anchor them to the studs.',
      'Do the same with the cabinets. Have a second person hold each one until it is screwed to the wall.',
      'Don\'t skip the studs on any layer. Kids climb drawers and shelves.',
    ] },
    { title: 'Build and hang the drawers', lines: [
      'Groove the 1/2" sides, fronts and backs, then assemble them around the bottoms with 1" pocket screws.',
      `Screw the ${slide}" slides to the cabinets and drawers. They need 1/2" on each side.`,
      `The ${inches(v.wallGap)} filler at the right wall keeps the drawers clear of the door frame. Finish one drawer and test it before building the rest.`,
    ] },
    paintFronts('the doors and drawer fronts'),
    { title: 'Hang the fronts', lines: [
      `Space the fronts ${inches(REVEAL)} apart using shims, and screw them on from inside the drawer boxes.`,
      'Hang the doors, add the pulls, and set the shelves on their pins.',
      'Fasten the filler strips flush with the boxes, caulk the gaps, and touch up with a brush.',
    ] },
  ];

  return {
    room: {
      width: v.closetWidth, depth: v.closetDepth, height: v.ceiling,
      baseboard: { height: v.baseboardHeight, thick: v.baseboardThick },
    },
    parts, hardware, steps, problems, props: [],
  };
}

export const kidsCloset: Project = {
  id: 'boys-closet',
  title: "Boys' closet",
  summary: 'Two mirrored sides of drawers and cubbies, with cabinets across the top.',
  params: [
    { key: 'drawers', label: 'Drawers on each side', group: 'Design', min: 1, max: 3, step: 1, value: 2, count: true },
    { key: 'drawerHeight', label: 'Drawer height', group: 'Design', min: 6, max: 14, step: 0.25, value: 10 },
    { key: 'rows', label: 'Rows of cubbies', group: 'Design', min: 2, max: 4, step: 1, value: 3, count: true },
    { key: 'cubbyHeight', label: 'Cubby height', group: 'Design', min: 9, max: 16, step: 0.25, value: 13.5 },
    { key: 'cabinets', label: 'Cabinets across the top', group: 'Design', min: 2, max: 4, step: 1, value: 3, count: true },
    { key: 'cabinetHeight', label: 'Cabinet height', group: 'Design', min: 10, max: 30, step: 0.25, value: 18 },
    { key: 'drawerDepth', label: 'Drawer box depth', group: 'Depth', min: 13, max: 26, step: 0.25, value: 17 },
    { key: 'upperDepth', label: 'Cubby and cabinet depth', group: 'Depth', min: 11, max: 26, step: 0.25, value: 17 },
    { key: 'closetWidth', label: 'Wall to wall', group: 'Closet', min: 48, max: 72, step: 0.125, value: 59.75 },
    { key: 'closetDepth', label: 'Depth to the door frame', group: 'Closet', min: 18, max: 36, step: 0.125, value: 28.5 },
    { key: 'ceiling', label: 'Ceiling height', group: 'Closet', min: 84, max: 120, step: 0.5, value: 96 },
    { key: 'baseboardHeight', label: 'Baseboard height', group: 'Closet', min: 0, max: 8, step: 0.125, value: 5.5 },
    { key: 'baseboardThick', label: 'Baseboard thickness', group: 'Closet', min: 0, max: 1.25, step: 0.0625, value: 0.625 },
    { key: 'wallGap', label: 'Filler at each wall', group: 'Closet', min: 0.25, max: 3, step: 0.125, value: 1 },
  ],
  build,
};
