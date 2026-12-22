import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/lab.html');
  await page.waitForFunction(() => window.lab && lab.sim.world.colliders.len() > 1000);
  await page.waitForTimeout(250);
  await page.keyboard.press('F8');
  const read = () =>
    page.evaluate(() => {
      const { sim: s, renderer } = lab;
      const p = new THREE.Vector3(1.5, 8.45, 16);
      const ray = s.trace(p, new THREE.Vector3(0, 0, -1), 80);
      return {
        distance: ray?.distance ?? 80,
        blocked: s.blocked(new THREE.Vector3(1.5, 7, 10.42), 0.45),
        colliders: s.world.colliders.len(),
        bodies: s.world.bodies.len(),
        ...s.metrics,
        ...renderer.info.memory,
      };
    });
  const before = await read();
  console.log({ before });
  assert(before.blocked && before.distance < 6);
  const fire = () =>
    page.evaluate(() => {
      const { sim: s, owners } = lab;
      s.damage(owners[0], new THREE.Vector3(1.5, 8.45, 10.36), new THREE.Vector3(0, 0, -1), 240, 3.7);
    });
  const reset = () => page.keyboard.press('r');
  const samples = [];
  for (let i = 0; i < 5; i++) {
    await fire();
    await page.waitForTimeout(i ? 360 : 1100);
    const after = await read();
    if (!i) {
      console.log({ after });
      assert(!after.blocked && after.distance > before.distance + 0.3 && after.broken > 0);
      await fire();
      await page.waitForTimeout(150);
      assert((await read()).broken > after.broken);
    }
    await reset();
    await page.waitForTimeout(120);
    const state = await read();
    assert(state.blocked && state.colliders === before.colliders && !state.bodies && !state.broken);
    samples.push([state.geometries, state.textures]);
  }
  console.log({ samples });
  assert(samples.at(-1)[0] <= samples.at(-2)[0] + 3 && samples.at(-1)[1] === samples.at(-2)[1]);
  await page.keyboard.press('b');
  await page.waitForTimeout(4600);
  const collapsed = await read();
  console.log({ collapsed });
  assert(collapsed.collapse > 0 && collapsed.secondary > 0 && collapsed.bodies > 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
