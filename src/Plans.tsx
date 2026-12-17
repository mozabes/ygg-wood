import { Card, Grid, Heading, NumberInput, SimpleTable, Stack, Text } from '@mozabes/ygg-ui';
import { usedFor, type Cut } from './engine/cutlist';
import { dollars, inches } from './engine/format';
import { pocketSpots } from './engine/pieces';
import type { Sheet } from './engine/sheets';
import type { Line } from './engine/shopping';
import { MATERIALS, type MaterialId, type Step } from './engine/types';
import styles from './wood.module.css';

export function CutTable({ cuts }: { cuts: Cut[] }) {
  const materials = [...new Set(cuts.map((c) => c.material))];
  return (
    <Stack gap="2xLarge">
      {materials.map((m) => (
        <Stack key={m} gap="large">
          <Heading level={3} size="medium">{MATERIALS[m].name}</Heading>
          <SimpleTable density="relaxed" className={styles.cuts}>
            <thead>
              <tr><th>Board</th><th data-align="end">Qty</th><th data-align="end">Length</th><th data-align="end">Width</th><th>Used for</th></tr>
            </thead>
            <tbody>
              {cuts.filter((c) => c.material === m).map((c) => (
                <tr key={c.letter}>
                  <td><Text as="span" weight="bold">{c.letter}</Text></td>
                  <td data-align="end">{c.parts.length}</td>
                  <td data-align="end">{inches(c.length)}</td>
                  <td data-align="end">{inches(c.width)}</td>
                  <td>{usedFor(c)}</td>
                </tr>
              ))}
            </tbody>
          </SimpleTable>
        </Stack>
      ))}
    </Stack>
  );
}

export function SheetDrawings({ sheets }: { sheets: Sheet[] }) {
  const counts = new Map<MaterialId, number>();
  return (
    <Stack gap="2xLarge">
      <Text tone="muted">Each sheet is 8 ft long and 4 ft wide, with 1/8" left between boards for the saw blade. Boards are turned to save plywood, so the grain won't always match.</Text>
      {sheets.map((s, i) => {
        const n = (counts.get(s.material) ?? 0) + 1;
        counts.set(s.material, n);
        return (
          <Stack key={i} gap="medium" className={styles.keep}>
            <Heading level={3} size="medium">{`${MATERIALS[s.material].name}, sheet ${n}`}</Heading>
            <svg viewBox={`-0.5 -0.5 ${s.length + 1} ${s.width + 1}`} className={styles.drawing} role="img" aria-label={`Where to cut ${s.placed.length} boards from this sheet`}>
              <rect width={s.length} height={s.width} className={styles.waste} />
              {s.placed.map((p, j) => {
                const tall = p.h > p.w;
                const thin = Math.min(p.w, p.h) < 3;
                const size = thin ? 1.2 : 1.6;
                const text = `${p.letter}${thin ? '  ' : ''}`;
                return (
                  <g key={j}>
                    <rect x={p.x} y={p.y} width={p.w} height={p.h} className={styles.board} />
                    <g transform={`translate(${p.x + p.w / 2} ${p.y + p.h / 2})${tall ? ' rotate(-90)' : ''}`} className={styles.label}>
                      {Math.min(p.w, p.h) < 1.2 ? null : Math.min(p.w, p.h) < 5 ? (
                        <text fontSize={size} dy="0.35em">{`${text}  ${inches(Math.max(p.w, p.h))} × ${inches(Math.min(p.w, p.h))}`}</text>
                      ) : (
                        <>
                          <text fontSize={2.6} fontWeight={700} dy="-0.1em">{p.letter}</text>
                          <text fontSize={size} dy="1.3em">{`${inches(Math.max(p.w, p.h))} × ${inches(Math.min(p.w, p.h))}`}</text>
                        </>
                      )}
                    </g>
                    {Math.min(p.w, p.h) < 1.2 && <title>{`${p.letter}: ${inches(p.w)} × ${inches(p.h)}`}</title>}
                  </g>
                );
              })}
            </svg>
          </Stack>
        );
      })}
    </Stack>
  );
}

/** Every board that needs more than straight cuts: pocket holes, grooves, notches. */
export function BoardDrawings({ cuts }: { cuts: Cut[] }) {
  const worked = cuts.filter((c) => c.parts[0].pockets || c.parts[0].note || c.parts[0].notch);
  return (
    <Stack gap="xLarge">
      <Text tone="muted">Boards that need pocket holes, a groove, a notch or extra care. The rest are only cut to size.</Text>
      <Grid minColumnWidth="20rem" gap="large">
        {worked.map((c) => <BoardDrawing key={c.letter} cut={c} />)}
      </Grid>
    </Stack>
  );
}

function BoardDrawing({ cut }: { cut: Cut }) {
  const { length: l, width: w } = cut;
  const part = cut.parts[0];
  const s = Math.max(l, w * 1.5) / 24; // keeps text and marks the same size on every drawing
  const inset = Math.min(1.2 * s, w * 0.3);
  const holes = (part.pockets ?? []).flatMap((p) =>
    p.edge === 'end'
      ? pocketSpots(w).flatMap((at) => [[inset, at, 0, at], [l - inset, at, l, at]])
      : pocketSpots(l).flatMap((at) => [[at, w - inset, at, w], ...(p.edge === 'side' ? [[at, inset, at, 0]] : [])]),
  );
  const spots = part.pockets?.map((p) => pocketSpots(p.edge === 'end' ? w : l)) ?? [];
  return (
    <Card className={styles.keep}>
      <Stack gap="medium">
        <Heading level={3} size="medium">{`${cut.letter}: ${inches(l)} × ${inches(w)}${cut.parts.length > 1 ? `, make ${cut.parts.length}` : ''}`}</Heading>
        <svg viewBox={`${-s} ${-s} ${l + 2 * s} ${w + 2 * s}`} className={styles.boardDrawing} role="img" aria-label={`Board ${cut.letter}${holes.length ? ` with ${holes.length} pocket holes` : ''}`}>
          {part.notch ? (
            <path
              className={styles.board}
              d={`M0 0H${l}V${w}H0V${(w + part.notch.width) / 2}H${part.notch.depth}V${(w - part.notch.width) / 2}H0Z`}
            />
          ) : (
            <rect width={l} height={w} className={styles.board} />
          )}
          {holes.map(([x1, y1, x2, y2], i) => (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} className={styles.holeLine} strokeWidth={0.12 * s} />
              <circle cx={x1} cy={y1} r={0.3 * s} className={styles.hole} />
            </g>
          ))}
        </svg>
        <Text>{usedFor(cut)}</Text>
        {part.pockets?.map((p, i) => (
          <Text key={i} size="small" tone="muted">
            {`Pocket holes on the ${p.face}, ${{ end: 'at both ends', side: 'along both long edges', sideOne: 'along one long edge' }[p.edge]}: ${spots[i].map(inches).join(', ')} from the corner.`}
          </Text>
        ))}
        {part.note && <Text size="small" tone="muted">{part.note}</Text>}
      </Stack>
    </Card>
  );
}

export function ShoppingTable({ lines, total, onPrice }: { lines: Line[]; total: number; onPrice?: (id: string, price: number) => void }) {
  return (
    <Stack gap="large">
      <Text tone="muted">
        {onPrice ? 'These prices are guesses until you replace them with your store\'s. Set anything you already have to $0.' : 'Estimated prices, before tax.'}
      </Text>
      <SimpleTable density="relaxed" verticalAlign="middle">
        <thead>
          <tr><th>Item</th><th data-align="end">Qty</th><th>Sold by</th><th data-align="end">Price</th><th data-align="end">Total</th></tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id}>
              <td>{l.name}</td>
              <td data-align="end">{l.qty}</td>
              <td>{l.unit}</td>
              <td data-align="end">
                {onPrice ? (
                  <NumberInput
                    aria-label={`Price: ${l.name}`}
                    className={styles.price}
                    size="small"
                    min={0}
                    value={l.price}
                    format={{ style: 'currency', currency: 'USD' }}
                    locale="en-US"
                    onChange={(price) => onPrice(l.id, price)}
                  />
                ) : `$${l.price.toFixed(2)}`}
              </td>
              <td data-align="end">{dollars(l.total)}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={4}><Text as="span" weight="bold">Total before tax</Text></td>
            <td data-align="end"><Text as="span" weight="bold">{dollars(total)}</Text></td>
          </tr>
        </tbody>
      </SimpleTable>
    </Stack>
  );
}

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <Stack gap="2xLarge" className={styles.steps}>
      {steps.map((s, i) => (
        <Stack key={s.title} gap="medium" className={styles.keep}>
          <Heading level={3} size="large">{`${i + 1}. ${s.title}`}</Heading>
          {s.lines.map((line) => <Text key={line}>{line}</Text>)}
        </Stack>
      ))}
    </Stack>
  );
}
