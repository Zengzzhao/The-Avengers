export function monitor(sim, renderer, reset, show = false, quality = () => {}) {
  const box = document.createElement('aside');
  box.style.cssText =
    'position:fixed;top:14px;right:14px;z-index:9999;background:#101b23ed;border:1px solid #67818c88;border-radius:8px;color:#e3eef4;font:13px/1.7 system-ui;padding:13px 16px;width:246px;max-height:88vh;overflow:auto;pointer-events:auto';
  box.hidden = !show;
  box.innerHTML = '<b>结构监测　·　F8</b><pre style="font:12px/1.7 monospace;color:#9de0e8"></pre>';
  document.body.append(box);
  for (const [name, key, min, max, step] of [
    ['攻击能量', 'energy', 0.25, 4, 0.05],
    ['破坏范围', 'radius', 0.4, 3, 0.1],
    ['碎裂密度', 'density', 0, 2, 1],
    ['结构强度', 'strength', 0.45, 2, 0.05],
    ['重力', 'gravity', 1, 24, 0.1],
    ['烟尘数量', 'dust', 0, 2, 0.1],
    ['动态上限', 'limit', 64, 400, 16],
    ['画质等级', 'quality', 1, 3, 1],
  ]) {
    const label = document.createElement('label');
    label.style.cssText =
      'display:grid;grid-template-columns:64px 1fr 36px;gap:6px;margin-bottom:6px;align-items:center';
    label.innerHTML =
      name +
      '<input style="width:100%;accent-color:#7fcad4" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      (key === 'density' ? 1 : sim.cfg[key]) +
      '"><output>' +
      sim.cfg[key] +
      '</output>';
    const input = label.querySelector('input');
    input.oninput = () => {
      const value = key === 'density' ? [9, 15, 24][input.value] : Number(input.value);
      label.lastChild.value = sim.cfg[key] = value;
      if (key === 'quality') quality(value);
      if (key === 'strength') sim.recheck();
    };
    box.append(label);
  }
  const button = document.createElement('button');
  button.textContent = '重建城市　F9';
  button.style.cssText = 'background:#345564;color:white;border:0;padding:8px;width:100%;cursor:pointer';
  button.onclick = reset;
  box.append(button);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'F8') {
      e.preventDefault();
      box.hidden = !box.hidden;
      if (!box.hidden && document.pointerLockElement) document.exitPointerLock?.();
    }
    if (e.code === 'F9') {
      e.preventDefault();
      reset();
    }
  });
  let time = performance.now(),
    frames = 0;
  renderer.info.autoReset = false;
  const tick = () => {
    frames++;
    const now = performance.now(),
      elapsed = now - time;
    if (elapsed > 500) {
      const ms = elapsed / frames,
        fps = Math.round(1000 / ms);
      sim.fx.scale = Math.min(1, Math.max(0.25, fps / 54));
      const sleeping = [...sim.dynamic].filter((g) => g.rb.isSleeping()).length;
      const { calls, triangles } = renderer.info.render;
      box.querySelector('pre').textContent = [
        fps + ' FPS   ' + ms.toFixed(1) + ' ms',
        calls + ' 次绘制　' + triangles.toLocaleString() + ' 三角面',
        '动态 ' + (sim.dynamic.size - sleeping) + '　休眠 ' + sleeping + '　静态废墟 ' + sim.ruins.size,
        '粒子 ' + sim.fx.particles + '　待激活 ' + sim.queue.length,
        '失稳 ' + sim.metrics.collapse + '　强碰撞 ' + sim.metrics.secondary,
      ].join('\n');
      frames = 0;
      time = now;
    }
    renderer.info.reset();
  };
  tick.panel = box;
  return tick;
}
