// Use an isolated browser context against an already running local server.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const faults = [];
  page.on('pageerror', (e) => faults.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') faults.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.waitForFunction(() => window.city && !document.querySelector('#start').disabled);
  await page.click('#start');
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const { structure: s, buildings, renderer } = city;
    const gl = renderer.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    window.gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const frames = (window.frameTimes = []);
    const update = s.update;
    window.steps = 0;
    s.update = (dt) => {
      window.steps++;
      update(dt);
    };
    let last = performance.now();
    function sample() {
      const now = performance.now();
      frames.push(now - last);
      last = now;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    const targets = buildings.filter((o) => Math.abs(o.x) === 24 && Math.abs(o.z) === 24).slice(0, 3);
    targets.forEach((o, i) =>
      setTimeout(
        () => {
          const b = s.activate(o);
          for (const n of b.levels[0].posts) {
            if (n.parts.length)
              s.damage(o, n.parts[0].p.clone(), new THREE.Vector3(Math.sign(-o.x), 0, 0), 480, 3.3);
          }
        },
        300 + i * 850,
      ),
    );
  });
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await page.keyboard.up('w');
  await page.waitForTimeout(5100 + Number(process.env.EXTRA_MS || 0));
  const result = await page.evaluate(() => {
    const { structure: s, hero, renderer: r } = city;
    const times = window.frameTimes.slice().sort((a, b) => a - b);
    const tail = window.frameTimes.slice(-120);
    return {
      gpu,
      last120fps: (1000 * tail.length) / tail.reduce((a, b) => a + b, 0),
      framesOver50ms: times.filter((t) => t > 50).length,
      frames: times.length,
      updates: window.steps,
      fps: (1000 * times.length) / times.reduce((a, b) => a + b, 0),
      p95: times[Math.floor(times.length * 0.95)],
      worst: times.at(-1),
      position: hero.position.toArray(),
      ...s.metrics,
      active: s.active.size,
      bodies: s.dynamic.size,
      pending: s.queue.length,
      static: s.ruins.size,
      memory: r.info.memory,
    };
  });
  console.log(result);
  assert(result.position[2] < 0 && result.collapse > 0 && result.secondary > 0 && result.active >= 3);
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT });
  await page.keyboard.press('F9');
  await page.waitForTimeout(120);
  const cleared = await page.evaluate(() => {
    const s = city.structure;
    return [
      s.active.size,
      s.dynamic.size,
      s.queue.length,
      s.ruins.size,
      s.world.bodies.len(),
      s.fx.particles,
    ];
  });
  assert.deepEqual(cleared, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
