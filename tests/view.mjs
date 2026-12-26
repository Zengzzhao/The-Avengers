import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await page.evaluate(() => {
    const {hero, camera, scene, enemies} = city;
    for (const e of enemies) e.t = 120;
    window.guard = enemies.find(e => !e.air && !e.boss && e.hp > 0);
    guard.g.position.set(.4,0,-13);
    guard.webbed = 60;
    window.visor = document.querySelector('#visor');
    window.hands = scene.getObjectByName('HelmetGauntlets');
    window.direction = camera.getWorldDirection(hero.position.clone());
    window.frames = [];
    function sample() {
      frames.push([+visor.style.opacity, camera.position.z, hero.position.z]);
      requestAnimationFrame(sample);
    }
    sample();
  });
  const waitView = first => page.waitForFunction(first =>
    first ? hands.visible && visor.style.opacity === '1' : !hands.visible && visor.hidden, first);
  const toggle = async first => {
    await page.keyboard.press('c');
    await waitView(first);
  };
  assert(await page.evaluate(() => visor.hidden && city.camera.position.z > 5));
  await page.keyboard.down('c');
  await page.keyboard.down('c');
  await waitView(true);
  await page.keyboard.up('c');
  assert(await page.evaluate(() => {
    const {camera,hero} = city;
    const eye = hero.getObjectByName('joint_205').localToWorld(new THREE.Vector3(0,.06,.125));
    return camera.position.distanceTo(eye)<.025 && hero.position.length()===0 &&
      camera.getWorldDirection(eye).distanceTo(direction)<1e-6 &&
      frames.some(([a,z]) => a>.1 && a<.9 && z>.2 && z<5);
  }));
  await page.waitForFunction(() => document.querySelector('#weaponState').textContent==='目标锁定');
  await page.keyboard.down('j');
  await page.waitForFunction(() => guard.hp < guard.maxHp);
  await toggle(false);
  await page.waitForFunction(() => guard.hp===0);
  await page.keyboard.up('j');

  // 在过渡途中反向切换，同时按住移动键。
  await page.keyboard.down('w');
  await page.evaluate(() => new Promise(resolve => {
    const press = () => {
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC'}));
      dispatchEvent(new KeyboardEvent('keyup',{code:'KeyC'}));
    };
    press();
    function reverse() {
      if (+visor.style.opacity > .12) { press(); resolve(); }
      else requestAnimationFrame(reverse);
    }
    requestAnimationFrame(reverse);
  }));
  await waitView(false);
  await page.keyboard.up('w');
  assert(await page.evaluate(() => city.hero.position.z<-.5));
  await page.keyboard.down('Space');
  await page.waitForFunction(() => city.hero.position.y>9);
  await page.keyboard.up('Space');
  const hover = await page.evaluate(() => city.hero.position.y);
  await toggle(true);
  assert.equal(await page.evaluate(() => city.hero.position.y),hover);
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForFunction(() => city.camera.fov>70 && +document.querySelector('#speedLines').style.opacity>.2);
  await page.evaluate(() => dispatchEvent(new MouseEvent('mousemove',{movementY:-140})));
  const before = await page.evaluate(() => city.hero.position.toArray());
  await toggle(false);
  await page.waitForFunction(() => city.camera.position.z-city.hero.position.z>7);
  const after = await page.evaluate(() => city.hero.position.toArray());
  assert(after[2]<before[2]-9 && after[1]>before[1]);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');

  // 面向街道，背后 2 米处为外墙。相机应在墙前收回，离墙后平滑恢复。
  await page.evaluate(() => {
    dispatchEvent(new MouseEvent('mousemove',{movementY:140}));
    const b=city.buildings.find(b=>b.x===24 && b.z===24);
    window.wall=b.z-b.walls[0].depth/2;
    city.hero.position.set(b.x+6,6,wall-2);
  });
  await page.waitForFunction(() => city.camera.position.z>wall-2.1 && city.camera.position.z<wall);
  assert(await page.evaluate(() => !city.blocked(city.camera.position,.15)));
  await page.evaluate(() => { city.hero.position.z-=5; });
  await page.waitForFunction(() => city.camera.position.z-city.hero.position.z>5);
  await toggle(true);
  await page.keyboard.press('Tab');
  await waitView(false);
  await page.keyboard.press('Tab');
  await waitView(false);
  assert.deepEqual(errors,[]);
  console.log('Camera transition, lock, fire, flight, wall clearance and hero switch passed.');
} finally {
  await browser.close();
}
