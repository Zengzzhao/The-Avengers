import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Exercise the conservative initial budget and delayed frames independently of the host GPU.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 });
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => window.slowFrames ? raf(() => setTimeout(() => raf(cb), 36)) : raf(cb);
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.waitForSelector('#start:enabled');
  const read = () => page.evaluate(() => {
    const { hero, scene, renderer, vehicles, hydrants, budget } = city;
    const skyline = scene.getObjectByName('Skyline');
    let meshes = 0, near = 0, far = 0;
    hero.traverseVisible((o) => {
      if (!o.isMesh) return;
      if (o.layers.mask !== 2) throw Error('hero mesh in the city pass');
      meshes++;
    });
    for (const o of [...vehicles, ...hydrants]) {
      const visible = (lod) => o.parts.some((part) => part.lod === lod && part.slot >= 0);
      if (visible('near') && visible('far')) throw Error('duplicate detail levels');
      if (visible('near')) near++;
      if (visible('far')) far++;
    }
    return { ...budget(), meshes, near, far, width: renderer.domElement.width,
      shadows: renderer.shadowMap.enabled, skyTriangles: skyline.geometry.index.count / 3 };
  });
  const initial = await read();
  assert.equal(initial.loadTier, 1);
  assert(initial.skyTriangles > 0 && initial.skyTriangles < 600);
  assert(initial.meshes > 0 && initial.width > 1440 * initial.worldRatio);
  await page.click('#quality');
  await page.click('#start');
  await page.keyboard.press('Tab');
  await page.keyboard.press('t');
  await page.waitForTimeout(400);
  const smooth = await read();
  assert(!smooth.shadows && smooth.meshes && smooth.near && smooth.far);
  await page.evaluate(() => { window.slowFrames = true; });
  await page.waitForFunction((tier) => city.budget().loadTier > tier, smooth.loadTier, { timeout: 6000 });
  const loaded = await read();
  assert(loaded.worldRatio < smooth.worldRatio);
  assert.equal(loaded.width, smooth.width);
  assert.deepEqual(errors, []);
  console.log({ initial, smooth, loaded });
} finally {
  await browser.close();
}
