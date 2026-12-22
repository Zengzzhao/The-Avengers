// Give a detached slab a known launch speed across a street. The receiving
// building gets no scripted damage. Only a Rapier contact can activate it.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 680 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.stack));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto('http://127.0.0.1:8137/?debug');
  await p.click('#start');
  await p.waitForTimeout(450);
  await p.evaluate(() => {
    const { structure: s, buildings } = city;
    const o = buildings.find((o) => o.x === 24 && o.z === 24);
    const b = s.activate(o);
    const slab = b.levels[3].slabs[1].parts[0];
    s.damage(o, slab.p.clone(), new THREE.Vector3(-1, 0, 0), 450, 5.6);
  });
  await p.waitForFunction(
    () => [...city.structure.dynamic].some((g) => g.parts.some((a) => a.n.type === 'slab')),
    {},
    { timeout: 3500 },
  );
  const mass = await p.evaluate(() => {
    const s = city.structure;
    const g = [...s.dynamic]
      .filter((g) => g.parts.some((a) => a.n.type === 'slab'))
      .sort((x, y) => y.mass - x.mass)[0];
    const v = new THREE.Vector3(-23, 0, 0);
    // Place the test body just outside the source facade to isolate street flight.
    g.rb.setTranslation(new THREE.Vector3(6, 13, 24), true);
    g.rb.setLinvel(v, true);
    return g.mass;
  });
  await p.waitForTimeout(1700);
  const result = await p.evaluate(() => {
    const s = city.structure,
      o = city.buildings.find((o) => o.x === -24 && o.z === 24);
    const b = s.active.get(o);
    return {
      receivingDamage: b?.nodes.filter((n) => n.ratio < 0.99).length || 0,
      contacts: s.metrics.secondary,
    };
  });
  console.log({ mass, ...result });
  assert(result.receivingDamage > 0 && result.contacts > 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
