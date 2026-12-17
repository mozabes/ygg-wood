import { Button, Callout, Grid, Heading, PageHeader, Range, Stack, Stat, StatGroup, Tabs } from '@mozabes/ygg-ui';
import { useMemo } from 'react';
import { cutList } from './engine/cutlist';
import { dollars, inches } from './engine/format';
import { layOut } from './engine/sheets';
import { shopping } from './engine/shopping';
import type { Project } from './engine/types';
import { BoardDrawings, CutTable, SheetDrawings, ShoppingTable, Steps } from './Plans';
import { useSaved } from './useSaved';
import { Viewer } from './Viewer';
import styles from './wood.module.css';

export function ProjectPage({ project }: { project: Project }) {
  const [changes, setChanges] = useSaved(`ygg-wood.${project.id}`);
  const [prices, setPrices] = useSaved('ygg-wood.prices');

  const plan = useMemo(() => {
    const values = { ...Object.fromEntries(project.params.map((p) => [p.key, p.value])), ...changes };
    const model = project.build(values);
    const cuts = cutList(model.parts);
    return { values, model, cuts, ...layOut(cuts) };
  }, [project, changes]);
  const { values, model, cuts, sheets, tooBig } = plan;
  const lines = shopping(model, sheets, prices);
  const total = lines.reduce((sum, l) => sum + l.total, 0);
  const groups = [...new Set(project.params.map((p) => p.group))];

  const problems = [
    ...model.problems,
    ...tooBig.map((c) => ({ level: 'danger' as const, text: `Board ${c.letter} is too big for a 4 × 8 sheet.` })),
  ];
  const setPrice = (id: string, price: number) => setPrices({ ...prices, [id]: price });

  const controls = (
    <Stack gap="xLarge">
      {groups.map((group) => (
        <Stack key={group} gap="large">
          <Heading level={2} size="medium">{group}</Heading>
          {project.params.filter((p) => p.group === group).map((p) => (
            <Range
              key={p.key}
              label={p.label}
              min={p.min}
              max={p.max}
              step={p.step}
              value={values[p.key]}
              showValue
              format={p.count ? String : inches}
              onChange={(e) => setChanges({ ...changes, [p.key]: Number(e.target.value) })}
            />
          ))}
        </Stack>
      ))}
      <Button onClick={() => setChanges({})}>Reset sizes</Button>
    </Stack>
  );

  return (
    <>
      <Stack gap="xLarge" className={styles.screen}>
        <PageHeader title={project.title} subtitle={project.summary} actions={<Button onClick={() => window.print()}>Print plans</Button>} />
        <Tabs
          label="Plans"
          tabs={[
            {
              value: 'model',
              label: 'Model',
              content: (
                <Grid aside="end" asideWidth="19rem" gap="2xLarge">
                  <Stack gap="xLarge" className={styles.main}>
                    {problems.map((p) => <Callout key={p.text} variant={p.level}>{p.text}</Callout>)}
                    <Viewer model={model} />
                    <StatGroup divided minCellWidth="8rem">
                      <Stat label="Boards to cut" value={cuts.reduce((n, c) => n + c.parts.length, 0)} />
                      <Stat label="Sheets of plywood" value={sheets.length} />
                      <Stat label="Estimated cost" value={dollars(total)} />
                    </StatGroup>
                  </Stack>
                  {controls}
                </Grid>
              ),
            },
            { value: 'cuts', label: 'Cut list', content: <CutTable cuts={cuts} /> },
            { value: 'sheets', label: 'Sheets', content: <SheetDrawings sheets={sheets} /> },
            { value: 'boards', label: 'Boards', content: <BoardDrawings cuts={cuts} /> },
            { value: 'shopping', label: 'Shopping', content: <ShoppingTable lines={lines} total={total} onPrice={setPrice} /> },
            { value: 'steps', label: 'Steps', content: <Steps steps={model.steps} /> },
          ]}
        />
      </Stack>

      {/* Paper gets every plan at once, always in the light theme. */}
      <div className={`${styles.paper} ygg-theme-light`}>
        <Stack gap="2xLarge">
          <PageHeader title={project.title} subtitle={project.summary} />
          {[
            ['Cut list', <CutTable cuts={cuts} />],
            ['Sheets', <SheetDrawings sheets={sheets} />],
            ['Boards', <BoardDrawings cuts={cuts} />],
            ['Shopping', <ShoppingTable lines={lines} total={total} />],
            ['Steps', <Steps steps={model.steps} />],
          ].map(([title, content]) => (
            <Stack key={title as string} gap="large" className={styles.page}>
              <Heading level={2} size="xLarge">{title}</Heading>
              {content}
            </Stack>
          ))}
        </Stack>
      </div>
    </>
  );
}
