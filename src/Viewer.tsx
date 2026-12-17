import { Button, Card, Grid, Range, Stack, Switch, Text } from '@mozabes/ygg-ui';
import { Edges, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useMemo, useState } from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { inches } from './engine/format';
import { MATERIALS, type Model, type Part, type Prop } from './engine/types';
import styles from './wood.module.css';

// Material and room colours are data, not theme colours.
const PAINT = '#f1efe9';
const WALL = '#c9ccd1';
const PICKED = '#f2762e';

type Vec = [number, number, number];
const middle = (p: { at: Vec; size: Vec }): Vec => [p.at[0] + p.size[0] / 2, p.at[1] + p.size[1] / 2, p.at[2] + p.size[2] / 2];

export function Viewer({ model }: { model: Model }) {
  const [open, setOpen] = useState(0);
  const [apart, setApart] = useState(0);
  const [fronts, setFronts] = useState(true);
  const [showProps, setShowProps] = useState(true);
  const [pickedId, setPicked] = useState<string>();
  const [view, setView] = useState(0);

  const { room, parts, props } = model;
  // Frame the build by its height, or its width if that's the bigger fit.
  const tall = Math.max(...[...parts, ...props].map((p) => p.at[1] + p.size[1]), room.width * 0.9);
  const centre: Vec = [room.width / 2, tall * 0.45, room.depth / 2];
  const picked = parts.find((p) => p.id === pickedId);

  return (
    <Stack gap="large">
      <Card image={
        <div className={styles.stage}>
          <Canvas
            key={view}
            frameloop="demand"
            camera={{ fov: 32, position: [room.width / 2 + tall * 0.85, tall * 1.27, tall * 2.45], near: 1, far: 1000 }}
            onPointerMissed={() => setPicked(undefined)}
            aria-label="3D view of the build. Drag to rotate, scroll to zoom, click a board for its size."
          >
            <hemisphereLight args={['#ffffff', '#77736c', 1.7]} />
            <directionalLight position={[60, 90, 120]} intensity={1.8} />
            {apart === 0 && <RoomShell model={model} />}
            {props.map((p) => showProps && <Furniture key={p.name} prop={p} lift={apart * 26} />)}
            {parts.map((p) => (fronts || p.role !== 'front') && (
              <BoardMesh key={p.id} part={p} open={open} apart={apart} centre={centre} picked={p.id === pickedId} onPick={() => setPicked(p.id)} />
            ))}
            <OrbitControls makeDefault target={centre} />
          </Canvas>
        </div>
      } />

      <Text tone={picked ? undefined : 'muted'}>
        {picked
          ? `${picked.group}, ${picked.name.toLowerCase()}: ${inches(picked.length)} × ${inches(picked.width)} × ${inches(picked.thick)} ${MATERIALS[picked.material].name.replace(/^\S+" /, '').toLowerCase()}. ${picked.note ?? ''}`
          : 'Click a board to see its size.'}
      </Text>

      <Grid minColumnWidth="14rem" gap="xLarge">
        <Range label="Open drawers and door" min={0} max={1} step={0.01} value={open} tooltip="none" onChange={(e) => setOpen(Number(e.target.value))} />
        <Range label="Pull apart" min={0} max={1} step={0.01} value={apart} tooltip="none" onChange={(e) => setApart(Number(e.target.value))} />
      </Grid>
      <Stack direction="row" gap="large" align="center" wrap>
        <Switch label="Door and drawer fronts" checked={fronts} onChange={(e) => setFronts(e.target.checked)} />
        {props.length > 0 && <Switch label={props.map((p) => p.name).join(', ')} checked={showProps} onChange={(e) => setShowProps(e.target.checked)} />}
        <Button onClick={() => setView(view + 1)}>Reset view</Button>
      </Stack>
    </Stack>
  );
}

interface BoardProps {
  part: Part;
  open: number;
  apart: number;
  centre: Vec;
  picked: boolean;
  onPick: () => void;
}

function BoardMesh({ part, open, apart, centre, picked, onPick }: BoardProps) {
  const m = middle(part);
  const away = m.map((c, i) => (c - centre[i]) * apart * 0.8) as Vec;
  if (part.role === 'front') away[2] += apart * 14;
  if (part.role === 'counter') away[1] += apart * 10;

  const { motion } = part;
  // A slide moves the board; a hinge turns it about its own corner.
  const pivot: Vec = motion?.type === 'hinge' ? [motion.x, 0, motion.z] : [0, 0, 0];
  const turn = motion?.type === 'hinge' ? (motion.side === 'left' ? -1 : 1) * open * (Math.PI / 2) * 0.96 : 0;
  const slide = motion?.type === 'slide' ? motion.distance * open : 0;

  const notched = useMemo(() => {
    if (!part.notch) return undefined;
    const [w, h, d] = part.size;
    const { width, depth } = part.notch;
    const s = new Shape();
    // Seen from above, with the back edge at the top.
    s.moveTo(-w / 2, -d / 2);
    s.lineTo(w / 2, -d / 2);
    s.lineTo(w / 2, d / 2);
    s.lineTo(width / 2, d / 2);
    s.lineTo(width / 2, d / 2 - depth);
    s.lineTo(-width / 2, d / 2 - depth);
    s.lineTo(-width / 2, d / 2);
    s.lineTo(-w / 2, d / 2);
    return new ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
  }, [part]);

  const color = picked ? PICKED : part.role === 'front' ? PAINT : MATERIALS[part.material].color;
  return (
    <group position={[pivot[0] + away[0], pivot[1] + away[1], pivot[2] + away[2] + slide]} rotation={[0, turn, 0]}>
      <mesh
        position={[m[0] - pivot[0], m[1] - pivot[1], m[2] - pivot[2]]}
        geometry={notched}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 4) onPick();
        }}
      >
        {!notched && <boxGeometry args={part.size} />}
        <meshStandardMaterial color={color} roughness={0.8} />
        <Edges color="#5b5144" />
      </mesh>
    </group>
  );
}

function Furniture({ prop, lift }: { prop: Prop; lift: number }) {
  const [x, y, z] = middle(prop);
  return (
    <mesh position={[x, y + lift, z]}>
      <boxGeometry args={prop.size} />
      <meshStandardMaterial color={prop.color} roughness={0.5} />
      <Edges color="#8d929b" />
    </mesh>
  );
}

/** Floor, three walls and baseboards. Walls only draw their inside, so they never block the view; pulled apart, the room is hidden. */
function RoomShell({ model: { room } }: { model: Model }) {
  const { width: w, depth: d, height: h, baseboard: b } = room;
  const boards: { at: Vec; size: Vec }[] = [
    { at: [0, 0, 0], size: [w, b.height, b.thick] },
    { at: [0, 0, b.thick], size: [b.thick, b.height, d - b.thick] },
    { at: [w - b.thick, 0, b.thick], size: [b.thick, b.height, d - b.thick] },
  ];
  return (
    <>
      <mesh position={[w / 2, -0.05, d / 2 + 18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d + 36]} />
        <meshStandardMaterial color="#a39a8d" />
      </mesh>
      <mesh position={[w / 2, h / 2, -0.05]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[-0.05, h / 2, d / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d, h]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[w + 0.05, h / 2, d / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d, h]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      {b.height > 0 && b.thick > 0 && boards.map((p, i) => (
        <mesh key={i} position={middle(p)}>
          <boxGeometry args={p.size} />
          <meshStandardMaterial color="#f7f7f5" transparent opacity={i === 2 ? 0.35 : 1} />
        </mesh>
      ))}
    </>
  );
}
