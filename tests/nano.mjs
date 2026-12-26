import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const press=key=>page.keyboard.press(key);
  const wait=async fn=>{
    try {await page.waitForFunction(fn,null,{timeout:5000});}
    catch(e) {
      console.log(String(fn),await page.evaluate(()=>[unit.hp,unit.g.position.toArray(),hint(),health(),selected(),city.camera.rotation.x]),errors);
      throw e;
    }
  };
  const attack=async()=>{await page.mouse.down();await page.mouse.up();};
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await press('m');
  await page.evaluate(()=>{
    window.unit=city.enemies.find(e=>!e.air && e.hp>0);
    for(const e of city.enemies){e.t=100;e.hp=0;}
    unit.hp=1000;
    unit.webbed=100;
    unit.g.position.set(0,0,-2.6);
    window.item=name=>city.scene.getObjectByName(name);
    window.root=item('NanoArmament');
    window.hint=()=>document.querySelector('#handHint').textContent;
    window.health=()=>document.querySelector('#health').textContent;
    window.selected=()=>document.querySelector('#nanoSlots .selected b')?.textContent;
    window.incoming=(x,z)=>{
      const start=city.hero.position.clone().add(new THREE.Vector3(x,1.65,z));
      const v=new THREE.Vector3(-x,0,-z).normalize().multiplyScalar(20);
      const o=new THREE.Group();
      o.position.copy(start);
      city.scene.add(o);
      city.shots.push({o,v,life:1,age:0,kind:'enemy',target:unit});
    };
  });
  await page.keyboard.down('1');
  await page.keyboard.down('1');
  await page.keyboard.up('1');
  await wait(()=>selected()==='1' && root.visible && item('NanoBlade').visible && hint()==='就绪');
  await attack();
  await wait(()=>item('SilverArc').visible);
  await wait(()=>unit.hp===910);
  await wait(()=>hint()==='就绪' && !item('SilverArc').visible);
  await press('c');
  await wait(()=>document.querySelector('#visor').style.opacity==='1');
  await page.evaluate(()=>unit.g.position.set(0,0,-2.6));
  await attack();
  await wait(()=>item('SilverArc').visible && unit.hp===820);
  await press('2');
  await wait(()=>selected()==='2' && item('NanoCannon').visible && hint()==='就绪');
  await page.evaluate(()=>unit.g.position.set(0,0,-12));
  await attack();
  await wait(()=>hint()==='蓄能');
  await wait(()=>item('NanoDischarge').visible && unit.hp===640);
  await wait(()=>hint()==='就绪');
  // 让移动靶留在两种视角的准星范围内，切换时伤害仅结算一次。
  await page.evaluate(()=>unit.g.position.set(.55,0,-15));
  await attack();
  await press('c');
  await wait(()=>document.querySelector('#visor').hidden && unit.hp===460);
  await press('3');
  await wait(()=>selected()==='3' && item('NanoShield').visible && hint()==='防御');
  await page.evaluate(()=>incoming(0,-4));
  await wait(()=>hint()==='格挡');
  assert.equal(await page.evaluate(()=>health()),'100%');
  await press('c');
  await wait(()=>document.querySelector('#visor').style.opacity==='1');
  await page.mouse.down();
  await wait(()=>hint()==='强化');
  await page.evaluate(()=>incoming(4,-1));
  await wait(()=>hint()==='格挡');
  assert.equal(await page.evaluate(()=>health()),'100%');
  await page.mouse.up();
  await page.evaluate(()=>incoming(0,4));
  await wait(()=>health()==='96%');
  await press('3');
  await wait(()=>!root.visible && !selected() && hint()==='左键');
  await page.evaluate(()=>unit.g.position.set(0,0,-1.9));
  await attack();
  await wait(()=>unit.hp===412);
  for(const key of ['1','2']) {
    await press(key);
    await wait(()=>root.visible && hint()==='就绪');
    await press(key);
    await wait(()=>!root.visible && !selected());
  }
  await press('1');
  await press('3');
  await press('2');
  await wait(()=>selected()==='2' && item('NanoCannon').visible && hint()==='就绪');
  // 重炮蓄能中点按 J，收势前不能从同一只手补发掌心炮。
  await page.evaluate(()=>unit.g.position.set(0,0,-13));
  await attack();
  await wait(()=>hint()==='蓄能');
  await press('j');
  await wait(()=>unit.hp===232);
  await wait(()=>unit.hp===207 && item('NanoCannon').visible && hint()==='就绪');
  await press('Tab');
  await wait(()=>document.body.classList.contains('spidey') && !root.visible);
  await press('Tab');
  await wait(()=>!document.body.classList.contains('spidey') && !selected());
  // 把炮管伸到店面外墙边。挥刀和开炮都不能穿过完整外墙伤到屋内目标。
  await page.evaluate(()=>{
    const b=city.buildings.find(b=>b.x===24 && b.z===-24);
    const wall=b.z+b.walls[0].depth/2;
    city.hero.position.set(30,0,wall+.95);
    unit.g.position.set(30,0,wall-1.7);
  });
  await press('1');
  await wait(()=>hint()==='就绪');
  await attack();
  await wait(()=>item('SilverArc').visible);
  await wait(()=>hint()==='就绪');
  assert.equal(await page.evaluate(()=>unit.hp),207);
  await press('2');
  await wait(()=>hint()==='就绪' && item('NanoCannon').visible);
  await attack();
  await wait(()=>city.structure.metrics.broken>0);
  assert.equal(await page.evaluate(()=>unit.hp),207);
  // 飞行时跨视角切换和收回附件，手腕与武器的原点保持一致。
  await page.keyboard.down('Space');
  await wait(()=>city.hero.position.y>5);
  await page.keyboard.up('Space');
  await page.evaluate(()=>city.hero.position.set(0,140,0));
  await page.keyboard.down('w');
  await page.keyboard.down('Shift');
  await press('1');
  await wait(()=>selected()==='1' && hint()==='就绪' && city.camera.fov>67);
  await press('c');
  await wait(()=>document.querySelector('#visor').style.opacity==='1');
  await attack();
  await wait(()=>item('SilverArc').visible);
  assert(await page.evaluate(()=>root.position.distanceTo(item('RightGauntlet').getWorldPosition(new THREE.Vector3()))<1e-4));
  await press('3');
  await press('c');
  await wait(()=>hint()==='防御' && document.querySelector('#visor').hidden);
  assert(await page.evaluate(()=>root.position.distanceTo(city.hero.getObjectByName('joint_182').getWorldPosition(new THREE.Vector3()))<1e-4));
  await press('3');
  await wait(()=>!root.visible);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert.deepEqual(errors,[]);
  console.log('Nano weapons: both views, slash trail, damage, guard angles, retraction and rapid swaps passed.');
} finally { await browser.close(); }
