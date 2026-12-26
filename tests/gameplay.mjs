import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 700 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await page.evaluate(() => {
    // Keep enemy pursuit enabled but delay volleys during the camera check.
    // An enemy hit intentionally shakes the camera independently of demolition.
    for (const enemy of city.enemies) enemy.t = 60;
    const o = (window.tower = city.buildings.find((o) => o.x === 24 && o.z === -24));
    city.hero.position.set(24, o.height + 25, -24);
  });
  await page.keyboard.press('f');
  await page.waitForFunction(() => city.hero.position.y <= tower.height + 0.1, null, { timeout: 3000 });
  const dive = await page.evaluate(() => [
    city.hero.position.y,
    tower.height,
    city.structure.metrics.broken,
    city.structure.active.has(tower),
  ]);
  console.log({ dive });
  assert.equal(dive[0], dive[1]);
  assert.equal(dive[2], 0);
  assert.equal(dive[3], false);
  await page.evaluate(() => {
    city.hero.position.set(24, 0, 0);
    window.guard = city.enemies.find((e) => !e.air && !e.boss && !e.final);
    guard.g.position.set(25, 0, -3);
  });
  await page.keyboard.down('w');
  await page.waitForFunction(() => city.hero.position.z < -29, null, { timeout: 7000 });
  await page.keyboard.up('w');
  await page.waitForFunction(() => guard.g.position.z < tower.z + tower.walls[0].depth / 2 - 1, null, {
    timeout: 4000,
  });
  const entered = await page.evaluate(() => [
    city.hero.position.toArray(),
    guard.g.position.toArray(),
    city.structure.metrics.broken,
  ]);
  console.log({ entered });
  assert(Math.abs(entered[0][1] - 5) < 0.1);
  assert.equal(entered[2], 0);
  await page.keyboard.press('F9');
  await page.evaluate(() => city.hero.position.set(24, 0, 0));
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const strike = city.damage.strike;
    window.rounds = 0;
    city.damage.strike = (hit, k) => {
      if (k === 'hand') rounds++;
      strike(hit, k);
    };
    window.pose = city.camera.position.clone();
  });
  await page.keyboard.down('j');
  await page.waitForFunction(() => city.structure.metrics.collapse > 500, null, { timeout: 3600 });
  await page.keyboard.up('j');
  const attack = await page.evaluate(() => {
    const b = city.structure.active.get(tower);
    return {
      rounds,
      failed: city.structure.metrics.collapse,
      cameraDelta: city.camera.position.distanceTo(pose),
      columns: b.levels[0]?.posts.filter((n) => n.ratio > 0.43).length || 0,
      top: b.levels.at(-1)?.slabs.filter((n) => n.ratio > 0.26).length || 0,
    };
  });
  console.log({ attack, errors });
  assert(attack.rounds > 0 && attack.rounds < 20 && attack.columns < 16 && attack.top < 9);
  assert(attack.cameraDelta < 0.001);
  const materials = await page.evaluate(() => {
    const s = city.structure,
      results = {};
    for (const type of ['post', 'wall', 'slab', 'beam']) {
      s.reset();
      const b = s.activate(tower);
      const n = b.levels[1].nodes.find((n) => n.type === type);
      const a = n.parts[0];
      city.damage.strike(
        {
          object: tower,
          part: a,
          p: a.p.clone(),
          dir: new THREE.Vector3(0, -1, 0),
          normal: new THREE.Vector3(0, 1, 0),
        },
        'hand',
      );
      results[type] = n.ratio;
    }
    s.reset();
    return results;
  });
  console.log({ materials });
  assert(Object.values(materials).every((v) => v < 0.99));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
