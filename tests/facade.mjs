import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 560 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await page.waitForTimeout(900);
  const results = await page.evaluate(() => {
    const { structure: s, buildings, renderer: r, scene, camera } = city;
    const cam = camera.clone();
    cam.fov = 69;
    cam.updateProjectionMatrix();
    const target = document.createElement('canvas');
    const canvas = r.domElement;
    target.width = canvas.width;
    target.height = canvas.height;
    const ctx = target.getContext('2d', { willReadFrequently: true });
    const images = [];
    function draw() {
      r.render(scene, cam);
      ctx.drawImage(canvas, 0, 0);
      images.push(target.toDataURL('image/jpeg', 0.91));
      return ctx.getImageData(0, 0, target.width, target.height).data;
    }
    const samples = [];
    for (const [x, z] of [
      [24, -24],
      [-24, -24],
      [24, -72],
      [-24, 24],
      [24, 24],
    ]) {
      const o = buildings.find((o) => o.x === x && o.z === z);
      const section = o.walls.find((w) => w.height > 8);
      const y = section.bottom + Math.min(12, section.height * 0.54);
      cam.position.set(x, y, z + section.depth / 2 + 17);
      cam.lookAt(x, y, z);
      const before = draw();
      const start = performance.now();
      s.damage(o, new THREE.Vector3(x, y, z + section.depth / 2), new THREE.Vector3(0, 0, -1), 155, 2.1);
      const elapsed = performance.now() - start;
      s.update(1 / 60);
      s.fx.reset();
      const after = draw();
      let changed = 0,
        total = 0;
      for (let i = 0; i < target.width * target.height; i++) {
        if (
          Math.abs((i % target.width) - target.width / 2) < target.width * 0.26 &&
          Math.abs(Math.floor(i / target.width) - target.height / 2) < target.height * 0.32
        )
          continue;
        total++;
        if (
          Math.abs(before[i * 4] - after[i * 4]) +
            Math.abs(before[i * 4 + 1] - after[i * 4 + 1]) +
            Math.abs(before[i * 4 + 2] - after[i * 4 + 2]) >
          30
        )
          changed++;
      }
      const opened = s.active
        .get(o)
        .levels.flatMap((l) => l.faces)
        .filter((a) => a.opened).length;
      samples.push({ x, z, elapsed, opened, changed: changed / total });
      s.reset();
      for (const { wall, start, end } of o.walls) {
        for (let k = start * 3; k < end * 3; k++) {
          if (wall.position.array[k] !== wall.base[k]) throw Error('Facade did not reset');
        }
      }
      if (o.parts.some((e) => e.removed || !e[0].equals(e[2]))) throw Error('Decoration did not reset');
    }
    return { samples, images };
  });
  console.table(results.samples);
  if (process.env.FRAMES)
    results.images.forEach((url, i) =>
      writeFileSync(process.env.FRAMES + i + '.jpg', Buffer.from(url.split(',')[1], 'base64')),
    );
  assert.deepEqual(errors, []);
  for (const s of results.samples) assert(s.opened > 0 && s.changed < 0.04);
} finally {
  await browser.close();
}
