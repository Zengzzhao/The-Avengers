import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
try {
  const page=await browser.newPage({viewport:{width:1200,height:750}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await page.addInitScript(()=>{
    // 记录实际播放的原音及中文语音包片段，防止系统朗读掩盖资源错误。
    window.lines=[];
    window.fallback=[];
    speechSynthesis.speak=u=>{fallback.push(u.text); u.onend?.();};
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args) {
      if(this.buffer?.duration>250 && args.length===3) {
        const key=Object.keys(cues).find(k=>Math.abs(cues[k][0]-args[1])<.1);
        lines.push(key);
      }
      return start.apply(this,args);
    };
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args) {
      if(this.src.endsWith('at-your-service.wav')) {
        this.addEventListener('playing',()=>lines.push('welcome'),{once:true});
      }
      return play.apply(this,args);
    };
  });
  await page.goto('http://127.0.0.1:8137/?debug');
  await page.evaluate(async()=>{window.cues=await (await fetch('./assets/helmet/zh.json')).json();});
  await page.click('#voiceTest');
  await page.waitForFunction(()=>lines.includes('welcome'));
  await page.waitForFunction(()=>document.querySelector('#voiceTest').textContent.includes('试听'));
  await page.evaluate(()=>{lines.length=0;});
  await page.click('#start');
  await page.evaluate(()=>{
    for(const e of city.enemies) e.t=120;
    window.guard=city.enemies.find(e=>!e.air && e.hp>0);
    guard.g.position.set(0,0,-8);
    guard.webbed=120;
    window.left=city.scene.getObjectByName('LeftGauntlet');
    window.right=city.scene.getObjectByName('RightGauntlet');
    window.rounds=0;
    const add=city.scene.add;
    city.scene.add=function(...items) {
      if(items[0].name==='Repulsor') rounds++;
      return add.apply(this,items);
    };
  });
  await page.keyboard.press('c');
  await page.waitForFunction(()=>lines.includes('welcome'));
  await page.waitForFunction(()=>lines.some(key=>key?.startsWith('range-')));
  await page.mouse.click(560,350);
  await page.waitForFunction(()=>document.querySelector('#weaponState').textContent==='装甲拳击');
  await page.waitForFunction(()=>document.querySelector('#weaponState').textContent!=='装甲拳击');
  assert(await page.evaluate(()=>rounds===0 && guard.hp===75));
  await page.evaluate(()=>guard.g.position.set(0,0,-1.8));
  await page.mouse.click(560,350);
  await page.waitForFunction(()=>guard.hp===27);
  assert.equal(await page.evaluate(()=>rounds),0);
  await page.evaluate(()=>{guard.g.position.set(0,0,-9);guard.t=.01;guard.warning=true;});
  await page.waitForFunction(()=>lines.some(key=>['left','right','hit'].includes(key)));
  await page.keyboard.down('j');
  await page.waitForFunction(()=>rounds>=2 && right.position.y>-.24 && left.position.y<-.30);
  assert(await page.evaluate(()=>{
    const muzzle=right.getObjectByName('PalmEmitter');
    const axis=muzzle.getWorldPosition(new THREE.Vector3()).sub(right.getWorldPosition(new THREE.Vector3()));
    return axis.dot(city.camera.getWorldDirection(new THREE.Vector3()))>.05 &&
      muzzle.children.every(o=>o.material.depthTest);
  }));
  await page.keyboard.up('j');
  await page.waitForFunction(()=>right.position.y<-.29);
  await page.keyboard.down('j');
  await page.waitForFunction(()=>left.position.y>-.24 && right.position.y<-.29);
  await page.keyboard.up('j');
  await page.keyboard.press('p');
  await page.waitForFunction(()=>!document.querySelector('#pilotStatus').hidden && city.hero.position.y>2);
  assert(await page.evaluate(()=>lines.includes('pilot')));
  await page.keyboard.press('c');
  await page.waitForFunction(()=>document.querySelector('#visor').hidden);
  assert(await page.isVisible('#pilotStatus'));
  await page.keyboard.press('w');
  await page.waitForFunction(()=>document.querySelector('#pilotStatus').hidden);
  assert(await page.evaluate(()=>lines.includes('release')));
  await page.keyboard.press('m');
  const count=await page.evaluate(()=>lines.length);
  await page.keyboard.press('c');
  await page.waitForFunction(()=>document.querySelector('#visor').style.opacity==='1');
  assert.equal(await page.evaluate(()=>lines.length),count);
  assert.deepEqual(await page.evaluate(()=>fallback),[]);
  console.log(await page.evaluate(()=>lines));
  assert.deepEqual(errors,[]);
  console.log('Punch range, single-hand fire, muzzle depth, voice events, pilot override and mute passed.');
} finally {
  await browser.close();
}
