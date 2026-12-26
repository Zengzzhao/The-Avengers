import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 720 } });
  const errors = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('pageerror', (e) => errors.push(e.stack));
  await p.goto('http://127.0.0.1:8137/?debug');
  await p.click('#start');
  const target = async () => {
    await p.evaluate(() => city.hero.position.set(24, 0, 0));
    await p.waitForTimeout(200);
  };
  const metrics = () =>
    p.evaluate(() => [
      city.structure.active.size,
      city.structure.metrics.broken,
      city.hero.position.toArray(),
    ]);
  await target();
  await p.keyboard.down('j');
  await p.waitForTimeout(720);
  await p.keyboard.up('j');
  console.log('hand', await metrics());
  assert((await metrics())[1] > 0);
  await p.keyboard.press('F9');
  await target();
  await p.keyboard.press('k');
  await p.waitForTimeout(550);
  console.log('beam', await metrics());
  assert((await metrics())[1] > 0);
  await p.keyboard.press('F8');
  await p.waitForTimeout(120);
  assert(await p.locator('aside').isVisible());
  await p.keyboard.press('F8');
  await p.keyboard.press('F9');
  await target();
  await p.keyboard.down('Space');
  await p.waitForTimeout(600);
  await p.keyboard.up('Space');
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await p.waitForTimeout(620);
  await p.keyboard.up('w');
  await p.keyboard.up('Shift');
  console.log('ram', await metrics());
  assert((await metrics())[1] > 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
