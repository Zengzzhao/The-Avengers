import assert from 'node:assert/strict';
import test from 'node:test';
import { partition } from '../js/structure/fracture.js';
import { analyze, connect, snapshot } from '../js/structure/graph.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../vendor/three.r170.min.js', import.meta.url), 'utf8'), context);
globalThis.window = context;
const { building } = await import('../js/structure/building.js');
function sample() {
  const b = building({ id: 2, x: 24, z: -24, walls: [{ width: 26, depth: 28, height: 17, bottom: 0 }] });
  connect(b);
  return b;
}
test('all Voronoi panels conserve area and winding', () => {
  for (const count of [9, 15, 24]) {
    for (let i = 0; i < 3; i++) {
      let sum = 0;
      for (const poly of partition(count, count * 789 + i)) {
        const area = poly.reduce((s, [x, y], j) => {
          const [u, v] = poly[(j + 1) % poly.length];
          return s + (x * v - u * y) / 2;
        }, 0);
        assert(area > 0);
        sum += area;
      }
      assert(Math.abs(sum - 1) < 1e-8);
    }
  }
});
test('facade loss alone does not destroy the load path', () => {
  const b = sample();
  for (const n of b.nodes) if (n.type === 'glass' || n.type === 'wall') n.ratio = 0;
  const result = analyze(snapshot(b), 1);
  assert.equal(result.failed.length + result.unstable.length, 0);
});
test('overloaded columns fail before a whole storey disconnects', () => {
  const b = sample();
  for (const p of b.levels[1].posts.slice(0, 9)) p.ratio = 0;
  assert(analyze(snapshot(b), 1).failed.length > 0);
  for (const p of b.levels[1].posts) p.ratio = 0;
  const result = analyze(snapshot(b), 1);
  assert(b.levels.at(-1).slabs.every((n) => result.unstable.includes(n.id)));
  assert(!b.levels[0].nodes.some((n) => result.unstable.includes(n.id)));
  assert(result.crushed.length > 0);
});
test('distance projection follows all panel orientations and cell boundaries', async () => {
  const { distanceToPart, cellsFor } = await import('../js/structure/fracture.js');
  const { V } = await import('../js/structure/building.js');
  const b = sample();
  for (const n of b.nodes) {
    const a = n.parts[0];
    assert.equal(distanceToPart(a, a.p), 0);
    const probe = V(0.2 * a.s.x, 0.1 * a.s.y, a.s.z * 0.5 + 1.5)
      .applyQuaternion(a.q)
      .add(a.p);
    assert(Math.abs(distanceToPart(a, probe) - 1.5) < 1e-6);
  }
  const a = b.levels[0].slabs[1].parts[0];
  const cells = cellsFor(context.THREE, partition(15, 712));
  for (const cell of cells) {
    const p = cell.center.clone().multiply(a.s).applyQuaternion(a.q).add(a.p);
    assert.equal(distanceToPart({ ...a, p, cell }, p), 0);
    for (const neighbor of cell.neighbors) assert(neighbor.neighbors.has(cell));
  }
});
