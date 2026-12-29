// 车辆、地面弹痕与建筑共用最近命中查询。
function createDamageSystem({
  T,
  scene,
  inArea,
  nearby,
  structure,
  curb,
  impact,
  audio,
  hero,
  texture,
  refresh,
  crowd,
}) {
  const ray = new T.Ray(),
    point = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const street = streetDamage(T, structure, refresh),
    dummy = new T.Object3D(),
    color = new T.Color();
  const rnd = Math.random;

  // 取线段上最近的表面。摄像机瞄准、光束和高速弹体使用相同的遮挡规则。
  function trace(origin, dir, limit) {
    ray.set(origin, dir);
    let nearest = null;
    if (dir.y < 0) {
      let t = -origin.y / dir.y;
      if (t >= 0 && t <= limit + 0.16 / -dir.y) {
        ray.at(t, point);
        t = (curb(point) - origin.y) / dir.y;
        if (t >= 0 && t <= limit) {
          limit = t;
          nearest = { p: ray.at(t, new T.Vector3()), normal: up, distance: t };
        }
      }
    }
    for (const b of limit <= 1.9 ? nearby(origin) : inArea(origin, dir.x * limit, dir.z * limit)) {
      if (
        b.owner.detailed ||
        !b.h ||
        Math.abs(origin.x - b.x) > b.w + limit ||
        Math.abs(origin.z - b.z) > b.d + limit
      )
        continue;
      if (!ray.intersectBox(b.box, point)) continue;
      const distance = point.distanceTo(origin);
      if (distance > limit) continue;
      limit = distance;
      const normal = new T.Vector3();
      if (Math.abs(point.y - b.h) < 0.001) normal.y = 1;
      else if (Math.abs(Math.abs(point.x - b.x) - b.w) < 0.001) normal.x = Math.sign(point.x - b.x);
      else normal.z = Math.sign(point.z - b.z);
      nearest = { p: point.clone(), normal, distance, object: b.owner };
    }
    const exact = structure.trace(origin, dir, limit);
    if (nearest) nearest.dir = dir.clone();
    return exact || nearest;
  }

  const scorch = texture(256, 256, (c) => {
    c.translate(128, 128);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 122);
    for (const [r, v] of [
      [0, '#090707'],
      [0.31, '#151215'],
      [0.39, '#655247'],
      [0.47, '#211d1bef'],
      [0.87, '#1815163a'],
      [1, '#14121000'],
    ])
      g.addColorStop(r, v);
    c.fillStyle = g;
    c.fillRect(-128, -128, 256, 256);
    for (let j = 0; j < 21; j++) {
      c.rotate(rnd() * 0.65);
      c.beginPath();
      c.moveTo(0, 0);
      for (let x = 25; x < 65 + rnd() * 60; x += 7) c.lineTo(x, rnd() * 16 - 8);
      c.strokeStyle = '#151417df';
      c.lineWidth = 0.6 + rnd() * 2.6;
      c.stroke();
    }
    for (let i = 0; i < 1000; i++) {
      const a = rnd() * Math.PI * 2,
        r = 34 + rnd() * 73;
      c.fillStyle = i % 4 ? '#12101180' : '#b6ada874';
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1 + rnd() * 3, 2);
    }
  });
  function instances(geometry, material, count) {
    const batch = new T.InstancedMesh(geometry, material, count);
    batch.count = 0;
    batch.visible = false;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
    return batch;
  }
  const marks = instances(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: scorch,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    128,
  );
  // 弹坑边缘由不规则的沥青断片组成，位移很小，玩家仍能从上面走过。
  const rim = instances(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial(), 128 * 13);
  const decals = [],
    front = new T.Vector3(0, 0, 1);
  function redrawMarks() {
    marks.count = rim.count = 0;
    for (const d of decals) marks.setMatrixAt(marks.count++, d.matrix);
    marks.instanceMatrix.needsUpdate = true;
    for (const d of decals)
      if (d.ring) {
        for (const [matrix, tint] of d.ring) {
          rim.setMatrixAt(rim.count, matrix);
          rim.setColorAt(rim.count++, color.set(tint));
        }
      }
    marks.visible = marks.count > 0;
    rim.visible = rim.count > 0;
    rim.instanceMatrix.needsUpdate = true;
    if (rim.instanceColor) rim.instanceColor.needsUpdate = true;
  }
  function mark({ p, normal, object }, size) {
    dummy.position.copy(p).addScaledVector(normal, 0.02);
    dummy.quaternion.setFromUnitVectors(front, normal);
    dummy.rotateZ(rnd() * 6.28);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    if (decals.length === 128) decals.shift();
    const decal = { object, matrix: dummy.matrix.clone() };
    decals.push(decal);
    if (!object) {
      decal.ring = [];
      for (let i = 0; i < 13; i++) {
        const angle = ((i + rnd() * 0.58) * Math.PI * 2) / 13,
          radius = size * (0.16 + rnd() * 0.087);
        const x = p.x + Math.cos(angle) * radius,
          z = p.z + Math.sin(angle) * radius;
        dummy.position.set(x, curb({ x, z }) + 0.022, z);
        dummy.rotation.set(rnd() * 0.38, -angle, (rnd() - 0.5) * 0.93);
        dummy.scale.set(size * 0.062, size * 0.031, size * (0.038 + 0.038 * rnd()));
        dummy.updateMatrix();
        decal.ring.push([dummy.matrix.clone(), i % 3 ? 0x39373a : 0x605956]);
      }
    }
    redrawMarks();
  }

  let ramTime = 0;
  function ram(center, radius, dir) {
    if (ramTime > 0) return;
    if (dir) {
      const hit = trace(center, dir, radius);
      if (hit?.object) {
        strike(hit, 'ram');
        ramTime = 0.11;
      }
      return;
    }
    for (const b of inArea(center, 0, 0, radius)) {
      if (!b.h || b.box.distanceToPoint(center) > radius) continue;
      b.box.clampPoint(center, point);
      const d = point.clone().sub(center);
      if (!d.lengthSq()) d.set(b.x - center.x, 0, b.z - center.z);
      d.normalize();
      const hit = b.owner.detailed
        ? structure.trace(center, d, radius)
        : { object: b.owner, p: point.clone(), dir: d, normal: d.clone().negate() };
      if (hit) {
        strike(hit, 'ram');
        ramTime = 0.16;
        return;
      }
    }
  }
  function strike(surface, kind) {
    const { object: o, p, normal } = surface;
    const distance = hero.position.distanceTo(p);
    if (kind.startsWith('web')) {
      impact(p, false, true);
      audio.play('thwip', distance);
      return;
    }
    const [energy, radius] = { beam: [620, 9], ram: [390, 5.5], missile: [510, 8], hand: [202, 4.9] }[
      kind
    ] || [0, 0];
    const big = energy > 300;
    const dir = surface.dir || normal.clone().negate();
    if (o && !energy) return;
    if(o?.traffic){
      o.hit(o,energy);
      audio.play(o.hp?'hit':'boom',distance);
      if(!o.hp)mark({p:new T.Vector3(o.x,0,o.z),normal:up},4.6);
      return;
    }
    if (o?.street) {
      if (surface.part?.group) structure.shatter(surface.part, p, dir, energy);
      else {
        street.hit(o, p, dir, energy);
        if (o.car && !o.remaining.length) mark({ p: new T.Vector3(o.x, 0, o.z), normal: up }, 4.4);
      }
      structure.fx.burst(p, dir, o.hydrant ? 32 : energy * 0.29, o.hydrant ? 'dust' : 'blast');
    } else if (o) {
      structure.hit(surface, energy, radius, kind === 'beam' ? 'beam' : kind === 'ram' ? 'dust' : 'blast');
    } else {
      if (energy) {
        structure.splash(p, dir, energy, radius);
        for (const b of inArea(p, 0, 0, big ? 4 : 1.45))
          if (b.owner.street && !b.owner.detailed && b.box.distanceToPoint(p) < (big ? 4 : 1.45))
            street.hit(b.owner, p, dir, energy);
      }
      mark(surface, big ? 6.7 : kind === 'enemy' ? 1.2 : 2.35);
      structure.fx.burst(p, dir, energy || 25);
    }
    audio.play(big ? 'boom' : 'hit', distance);
    crowd.alarm(p, big ? 30 : 11);
  }
  function update(dt) {
    ramTime -= dt;
    structure.update(dt);
  }
  function reset(city=true) {
    street.reset();
    structure.reset(city);
    ramTime = decals.length = rim.count = marks.count = 0;
    marks.visible = rim.visible = false;
    refresh();
  }
  function blast(p, size) {
    structure.fx.burst(p, up, 240 * size);
  }
  function touchDown(p, size, support) {
    structure.fx.burst(p, up, 110 * size, 'dust');
    if (!support) mark({ p, normal: up }, Math.min(5.4, 2.9 * size));
  }
  return { trace, strike, ram, update, reset, blast, touchDown, structure };
}
