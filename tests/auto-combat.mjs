import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];
page.on('pageerror',e=>errors.push(e.stack));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const press=key=>page.keyboard.press(key);
const wait=predicate=>page.waitForFunction(predicate,null,{timeout:6500});
const capture=async name=>{
  if(process.env.CAPTURE) await page.screenshot({path:name+'.jpg',quality:92});
};
try {
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.click('#start');
  await page.evaluate(()=>{
    for(const e of city.enemies) e.t=120;
    window.mode=document.querySelector('#pilotMode');
    window.pilot=document.querySelector('#pilotStatus');
    window.weapon=document.querySelector('#weaponState');
    window.guard=city.enemies.find(e=>!e.air && e.hp>0);
    window.shotsFired={GuidedMissile:0,Repulsor:0};
    const add=city.scene.add;
    city.scene.add=function(...args){
      if(args[0].name in shotsFired) shotsFired[args[0].name]++;
      return add.apply(this,args);
    };
  });
  await press('Tab');
  await wait(()=>document.body.classList.contains('spidey'));
  await press('Tab');
  await wait(()=>!document.body.classList.contains('spidey'));
  await press('c');
  await wait(()=>document.querySelector('#visor').style.opacity==='1');
  // 空锁不得凭空射击或消耗冷却。
  await page.evaluate(()=>{
    window.healthSnapshot=city.enemies.map(e=>e.hp);
    city.enemies.forEach(e=>e.hp=0);
  });
  await press('l');
  await wait(()=>weapon.textContent==='导弹锁定中');
  await wait(()=>document.querySelector('#missile em').textContent==='就绪');
  assert.equal(await page.evaluate(()=>shotsFired.GuidedMissile),0);
  await page.evaluate(()=>city.enemies.forEach((e,i)=>e.hp=healthSnapshot[i]));
  await press('l');
  await wait(()=>weapon.textContent==='导弹锁定中');
  assert.equal(await page.evaluate(()=>shotsFired.GuidedMissile),0);
  await capture('scan');
  await wait(()=>weapon.textContent==='目标锁定' && document.querySelector('#missile em').textContent==='目标锁定');
  assert.equal(await page.evaluate(()=>shotsFired.GuidedMissile),0);
  await capture('locked');
  await wait(()=>shotsFired.GuidedMissile>0);
  await capture('salvo');
  await wait(()=>shotsFired.GuidedMissile>=2);
  await page.waitForTimeout(1500);
  assert(await page.evaluate(()=>shotsFired.GuidedMissile<=5 && shotsFired.Repulsor===0));
  console.log('Hero keys, helmet lock, delayed salvo passed.');
  // 高速横移并转向时，弹道尾端应和右掌发射点完全重合。
  await page.keyboard.down('Space');
  await wait(()=>city.hero.position.y>12);
  await page.keyboard.up('Space');
  await page.evaluate(()=>city.hero.position.y=150);
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  await page.keyboard.down('j');
  await wait(()=>shotsFired.Repulsor>=1);
  const samples=await page.evaluate(async()=>{
    const errors=[];
    for(let i=0;i<16;i++) {
      dispatchEvent(new MouseEvent('mousemove',{movementX:5,movementY:-2}));
      await new Promise(r=>requestAnimationFrame(r));
      const s=city.shots.find(s=>s.pulse?.visible && s.age>.035);
      if(!s) continue;
      const muzz=city.scene.getObjectByName('RightGauntlet').getObjectByName('PalmEmitter');
      const tail=s.pulse.localToWorld(new THREE.Vector3(0,0,-1));
      errors.push(tail.distanceTo(muzz.getWorldPosition(new THREE.Vector3())));
    }
    return errors;
  });
  await capture('strafe');
  assert(samples.length>1 && Math.max(...samples)<.0001,JSON.stringify(samples));
  console.log('Moving muzzle samples',samples.length,'max error',Math.max(...samples));
  await page.keyboard.up('d');
  await page.keyboard.down('w');
  await press('c');
  await wait(()=>document.querySelector('#visor').hidden && city.camera.fov>67);
  const third=await page.evaluate(async()=>{
    const palm=city.hero.getObjectByName('joint_156').children.find(o=>o.isGroup);
    const errors=[],extension=[];
    const aim=city.camera.getWorldDirection(new THREE.Vector3());
    const shoulder=city.hero.getObjectByName('joint_150');
    let alignment=1;
    for(let i=0;i<20;i++) {
      await new Promise(r=>requestAnimationFrame(r));
      const normal=new THREE.Vector3(1,0,0).applyQuaternion(palm.getWorldQuaternion(new THREE.Quaternion()));
      alignment=Math.min(alignment,normal.dot(aim));
      extension.push(palm.getWorldPosition(new THREE.Vector3())
        .sub(shoulder.getWorldPosition(new THREE.Vector3())).dot(aim));
      const s=city.shots.find(s=>s.pulse?.visible && s.age>.035 && s.side===0);
      if(!s) continue;
      const tail=s.pulse.localToWorld(new THREE.Vector3(0,0,-1));
      errors.push(tail.distanceTo(palm.getWorldPosition(new THREE.Vector3())));
    }
    return {errors,alignment,recoil:Math.max(...extension)-Math.min(...extension)};
  });
  assert(third.errors.length>1 && Math.max(...third.errors)<.0001,JSON.stringify(third));
  assert(third.alignment>.99 && third.recoil>.025,JSON.stringify(third));
  console.log('Third-person muzzle samples',third.errors.length,'recoil',third.recoil);
  for(const key of ['j','w','Shift']) await page.keyboard.up(key);

  // 在地面连续出两拳，躯干应交替转动，拳头随之向前送出。
  await page.reload();
  await page.click('#start');
  await page.evaluate(()=>city.enemies.forEach(e=>e.t=120));
  await page.mouse.down();
  for(const [id,sign] of [[156,1],[182,-1]]) {
    await page.waitForFunction(([id,sign])=>{
      const chest=city.hero.getObjectByName('joint_122');
      const fist=city.hero.getObjectByName('joint_'+id).getWorldPosition(new THREE.Vector3());
      const shoulder=city.hero.getObjectByName('joint_'+(id-6)).getWorldPosition(new THREE.Vector3());
      return chest.rotation.y*sign>.5 && fist.sub(shoulder).dot(city.camera.getWorldDirection(new THREE.Vector3()))>.5;
    },[id,sign],{timeout:2500});
  }
  await page.mouse.up();
  await wait(()=>city.hero.getObjectByName('joint_122').rotation.y===0);
  console.log('Alternating strikes and recovery passed.');

  // 单一目标按交战距离依次触发四类武器。
  await page.reload();
  await page.click('#start');
  await page.evaluate(()=>{
    window.mode=document.querySelector('#pilotMode');
    window.pilot=document.querySelector('#pilotStatus');
    window.weapon=document.querySelector('#weaponState');
    window.guard=city.enemies.find(e=>!e.air && e.hp>0);
    for(const e of city.enemies) { e.t=120; e.hp=0; }
    guard.hp=1000;
    guard.webbed=120;
    guard.g.position.set(0,0,-1.8);
  });
  await press('c');
  await wait(()=>document.querySelector('#visor').style.opacity==='1');
  await press('p');
  await wait(()=>guard.hp===952);
  await page.evaluate(()=>guard.g.position.set(0,0,-11));
  await wait(()=>city.shots.some(s=>s.kind==='hand'));
  await page.evaluate(()=>guard.g.position.set(0,0,-28));
  await wait(()=>weapon.textContent==='胸口炮发射');
  await page.evaluate(()=>guard.g.position.set(0,0,-55));
  await wait(()=>weapon.textContent==='导弹锁定中');
  await wait(()=>city.shots.some(s=>s.kind==='missile'));
  console.log('Automatic punch, repulsor, beam and rocket passed.');
  await press('p');
  await wait(()=>pilot.hidden);
  await page.evaluate(()=>{
    guard.g.position.copy(city.hero.position);
    guard.g.position.y=0;
    guard.g.position.z-=11;
    guard.t=.01;
    guard.warning=true;
  });
  await wait(()=>city.shots.some(s=>s.kind==='enemy'));
  // 前一段高速接近会让敌人的提前量偏离静止目标，固定为直射来弹。
  await page.evaluate(()=>{
    const bolt=city.shots.find(s=>s.kind==='enemy');
    bolt.o.position.copy(city.hero.position).add(new THREE.Vector3(0,1.65,-13));
    bolt.v.set(0,0,25);
  });
  await press('p');
  await wait(()=>mode.textContent==='紧急规避');
  await capture('evade');
  await press('j');
  await wait(()=>pilot.hidden);
  await press('p');
  await wait(()=>!pilot.hidden);
  await page.mouse.click(590,360);
  await wait(()=>pilot.hidden && weapon.textContent==='装甲拳击');
  await page.evaluate(()=>guard.hp=0);
  await press('p');
  await wait(()=>!pilot.hidden && mode.textContent==='警戒悬停');
  await press('p');
  await wait(()=>pilot.hidden);
  assert.deepEqual(errors,[]);
  console.log('Dodge, manual weapon override, standby and P release passed.');
} catch(e) {
  console.log(errors,await page.evaluate(()=>[window.mode?.textContent,window.weapon?.textContent,window.guard?.hp,
    city.hero.position.toArray(),window.guard?.g.position.toArray(),city.shots.map(s=>s.kind)]));
  await capture('error');
  throw e;
} finally {await browser.close();}
