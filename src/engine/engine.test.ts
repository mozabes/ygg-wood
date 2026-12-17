import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROJECTS } from '../projects/index.ts';
import { cutList } from './cutlist.ts';
import { inches } from './format.ts';
import { layOut } from './sheets.ts';
import type { Part, Values } from './types.ts';

const defaults = (p: (typeof PROJECTS)[number]): Values => Object.fromEntries(p.params.map((x) => [x.key, x.value]));
const overlap = (a: Part, b: Part) => [0, 1, 2].every((i) => Math.min(a.at[i] + a.size[i], b.at[i] + b.size[i]) - Math.max(a.at[i], b.at[i]) > 0.01);

test('inches reads like a tape measure', () => {
  assert.equal(inches(23.625), '23\u00a05/8"');
  assert.equal(inches(0.75), '3/4"');
  assert.equal(inches(12), '12"');
});

for (const project of PROJECTS) {
  const base = defaults(project);
  // The defaults, then each slider near both ends.
  const cases: [string, Values][] = [['defaults', base]];
  for (const p of project.params) {
    const nudge = p.count ? 1 : (p.max - p.min) / 8;
    for (const value of [p.value - nudge, p.value + nudge]) if (value >= p.min && value <= p.max) cases.push([`${p.key} ${value}`, { ...base, [p.key]: value }]);
  }
  for (const [name, values] of cases) {
    test(`${project.id}, ${name}: boards fit together and on the sheets`, () => {
      const model = project.build(values);
      const solid = model.parts.filter((p) => !p.seated);
      solid.forEach((a, i) => {
        assert.ok(a.size.every((s) => s > 0), `${a.id} has no size`);
        assert.ok(a.at[0] >= -0.001 && a.at[0] + a.size[0] <= model.room.width + 0.001, `${a.id} goes through a wall`);
        for (const b of solid.slice(i + 1)) assert.ok(!overlap(a, b), `${a.id} runs into ${b.id}`);
      });
      const cuts = cutList(model.parts);
      const { sheets, tooBig } = layOut(cuts);
      assert.equal(tooBig.length, 0);
      const stocked = cuts.filter((c) => c.material.startsWith('ply')).reduce((n, c) => n + c.parts.length, 0);
      assert.equal(sheets.reduce((n, s) => n + s.placed.length, 0), stocked);
      for (const s of sheets)
        s.placed.forEach((a, i) => {
          assert.ok(a.x + a.w <= s.length + 0.001 && a.y + a.h <= s.width + 0.001);
          for (const b of s.placed.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
        });
    });
  }
}
