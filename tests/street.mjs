import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await page.waitForTimeout(400);
  const layout = await page.evaluate(() => {
    const { buildings, hero, blocked, floorBelow, damage } = city;
    window.V = (...a) => new THREE.Vector3(...a);
    window.tower = buildings.find((o) => o.x === 24 && o.z === -24);
    for (const o of buildings) {
      const [ground, ...upper] = o.walls;
      if (ground.style !== 5) continue; // The station and headquarters have fixed envelopes.
      if (ground.height !== 5 || ground.floors !== 1) throw Error('unexpected shop height');
      let y = ground.height;
      for (const section of upper) {
        if (section.bottom !== y || section.height !== section.floors * 4) throw Error('misaligned storey');
        y += section.height;
        if (!o.bounds.some((b) => !b.fixture && b.h === y && b.w === section.width / 2 && b.d === section.depth / 2))
          throw Error('terrace collision does not match the facade');
      }
    }
    window.hut = tower.bounds.find((b) => b.fixture === 'roof' && b.w === 3.72);
    const { x, z, h, bottom } = hut;
    hero.position.set(x, bottom, z + hut.d + 1);
    window.shot = (from, to, kind = 'hand') => {
      const hit = damage.trace(from, to.clone().sub(from).normalize(), from.distanceTo(to) + 0.1);
      if (!hit?.object) throw Error('missed ' + to.toArray());
      damage.strike(hit, kind);
      return hit.object;
    };
    return [
      blocked(V(x, bottom, z), 0.49),
      floorBelow(V(x, h + 2, z)),
      h,
      buildings.filter((o) => o.height <= 18).length,
    ];
  });
  console.log({ layout });
  assert(layout[0] && layout[1] === layout[2] && layout[3] > 45);
  await page.keyboard.down('w');
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => city.hero.position.z >= hut.z + hut.d));
  await page.keyboard.press('Space');
  await page.waitForFunction(() => city.hero.position.z < hut.z + 1.25, null, { timeout: 2400 });
  await page.keyboard.up('w');
  await page.waitForTimeout(750);
  const jump = await page.evaluate(() => [city.hero.position.y, hut.h]);
  console.log({ jump });
  assert(Math.abs(jump[0] - jump[1]) < 0.03);
  await page.evaluate(() => {
    city.hero.position.set(0, 0, 0);
    const b = city.structure.activate(tower);
    if (b.levels.map((l) => l.top).join(',') !== '5,9,13,17') throw Error('incorrect slab heights');
  });
  await page.waitForTimeout(150);
  assert(
    await page.evaluate(
      () =>
        Math.abs(city.floorBelow(V(hut.x, hut.h + 1, hut.z)) - hut.h) < 0.03 &&
        city.blocked(V(hut.x, hut.bottom, hut.z), 0.49),
    ),
  );
  await page.keyboard.press('F9');
  const support = await page.evaluate(() => {
    const b = tower.bounds.find((b) => b.fixture === 'steel' && b.bottom === 0.16 && b.z > tower.z + 11);
    if (Math.abs(b.h - (tower.walls[0].height - 0.29)) > 1e-6) throw Error('storefront support misses slab');
    shot(V(b.x, 1.85, b.z + 2), V(b.x, 1.85, b.z));
    const beam = city.structure.active.get(tower).levels[0].nodes.find((n) => n.fixtureBox === b);
    return [beam?.parts.length, city.structure.fx.fires.length];
  });
  console.log({ support });
  assert.deepEqual(support, [0, 1]);
  await page.keyboard.press('F9');
  await page.evaluate(() => {
    window.tap = city.hydrants.find((o) => o.x > 7 && o.x < 8 && o.z < 0 && o.z > -40);
    shot(V(tap.x - 1, 0.8, tap.z), V(tap.x, 0.8, tap.z));
  });
  await page.waitForTimeout(800);
  assert(
    await page.evaluate(
      () => tap.detailed && city.structure.fx.jets.length === 1 && city.structure.fx.particles > 45,
    ),
  );
  await page.keyboard.press('F9');
  const result = await page.evaluate(() => {
    window.car = city.vehicles.find((v) => v.paint === 0xffae0a && v.x === 5.6 && v.z === 16);
    const { x, z } = car;
    shot(V(x - 2, 0.72, z + 1.3), V(x, 0.72, z + 1.3));
    return [car.sections.length, car.remaining.length];
  });
  assert(result[1] > 0 && result[1] < result[0]);
  await page.waitForTimeout(450);
  const second = await page.evaluate(() => {
    const { x, z } = car;
    shot(V(x - 2, 0.72, z - 1.5), V(x, 0.72, z - 1.5));
    return car.remaining.length;
  });
  assert(second < result[1]);
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const a = car.remaining[0];
    city.damage.strike(
      { object: car, part: a, p: a.p.clone(), dir: V(1, 0, 0), normal: V(-1, 0, 0) },
      'missile',
    );
  });
  await page.waitForTimeout(2200);
  const wreck = await page.evaluate(() => {
    const s = city.structure;
    const pieces = [...s.dynamic, ...s.ruins].flatMap((g) => g.parts).filter((a) => a.n.owner === car);
    return [
      car.remaining.length,
      pieces.length,
      pieces.filter((a) => a.p.distanceTo(V(car.x, 0, car.z)) < 4).length,
    ];
  });
  console.log({ carSections: [...result, second], wreck });
  assert(wreck[0] === 0 && wreck[1] === result[0] && wreck[2] > 0);
  await page.keyboard.press('F9');
  await page.waitForTimeout(150);
  assert(
    await page.evaluate(
      () =>
        [tap, car, tower].every((o) => !o.detailed && o.parts.every((e) => !e.removed)) &&
        !city.structure.dynamic.size &&
        !city.structure.ruins.size &&
        !city.structure.fx.jets.length &&
        !city.structure.fx.fires.length,
    ),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
