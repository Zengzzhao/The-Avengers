import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--enable-precise-memory-info'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const faults = [];
  page.on('pageerror', (e) => faults.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') faults.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/lab.html');
  await page.waitForFunction(() => window.lab);
  await page.keyboard.press('F8');
  await page.evaluate(() => {
    const { sim: s, renderer } = lab;
    const check = (window.health = { invalid: 0, below: 0, peak: 0, maxSpeed: 0, scene: 0 });
    renderer.domElement.addEventListener('webglcontextlost', () => check.invalid++);
    const render = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
      check.scene = scene.children.length;
      render(scene, camera);
    };
    function sample() {
      check.peak = Math.max(check.peak, s.dynamic.size);
      for (const g of s.dynamic) {
        const p = g.rb.worldCom(),
          v = g.rb.linvel(),
          speed = Math.hypot(v.x, v.y, v.z);
        if (!Number.isFinite(p.x + p.y + p.z + speed)) check.invalid++;
        if (p.y < -0.5) check.below++;
        check.maxSpeed = Math.max(check.maxSpeed, speed);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const record = async () =>
    page.evaluate(() => {
      const { sim: s, renderer: r } = lab;
      return {
        heap: Math.round((performance.memory.usedJSHeapSize / 1048576) * 10) / 10,
        objects: health.scene,
        ...r.info.memory,
        programs: r.info.programs.length,
        bodies: s.world.bodies.len(),
        colliders: s.world.colliders.len(),
        pending: s.queue.length,
        moving: [...s.dynamic].filter((g) => !g.rb.isSleeping()).length,
        static: s.ruins.size,
      };
    });
  await page.waitForTimeout(500);
  const initial = await record(),
    history = [];
  for (let i = 0; i < Number(process.env.CYCLES || 10); i++) {
    await page.keyboard.press('b');
    await page.waitForTimeout(4200);
    if (i === 0) {
      console.log('impact', await record());
      await page.waitForTimeout(15500);
      console.log('settled', await record());
      // Apply a small impulse to one stationary support. Only its dependents
      // should wake up, while unrelated debris remains fixed.
      const awake = await page.evaluate(() => {
        const s = lab.sim;
        const byHandle = new Map();
        for (const g of s.ruins) for (const a of g.parts) byHandle.set(a.col.handle, a);
        const top = [...s.ruins].find((g) => byHandle.has(g.support));
        if (!top) return false;
        const support = byHandle.get(top.support);
        s.shatter(support, support.p.clone(), new THREE.Vector3(0, 1, 0), 15);
        return s.dynamic.has(top) && s.dynamic.has(support.group) && s.ruins.size > 0;
      });
      assert(awake, 'striking a support should wake the pile above it');
    }
    await page.keyboard.press('r');
    await page.waitForTimeout(320);
    await page.requestGC();
    const stats = await record();
    console.log(i + 1, JSON.stringify(stats));
    history.push(stats);
    assert.equal(stats.bodies, 0);
    assert.equal(stats.colliders, initial.colliders);
    assert.equal(stats.pending, 0);
    assert.equal(stats.objects, initial.objects);
  }
  const health = await page.evaluate(() => window.health);
  console.log({ health, faults: faults.slice(0, 3) });
  assert.equal(faults.length, 0);
  assert.equal(health.invalid + health.below, 0);
  assert(health.maxSpeed < 61);
  for (const key of ['geometries', 'textures', 'programs'])
    assert.equal(history[0][key], history.at(-1)[key]);
  assert(history.at(-1).heap - history[Math.floor(history.length / 2)].heap < 12);
} finally {
  await browser.close();
}
