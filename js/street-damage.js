// Cut the original model once in local space. Interpolate all attributes at
// each cut so even triangles spanning the entire car separate at the hit.
function vehicleSections(T, model, reflection) {
  const sedan = !!model.paint,
    zones = new Map();
  const material = sedan
    ? new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        metalness: 0.4,
        roughness: 0.29,
        envMap: reflection,
        envMapIntensity: 0.9,
      })
    : model.material;
  if (sedan)
    material.onBeforeCompile = (shader) => {
      // UV.x marks painted vertices. Tyres, chrome and the exposed frame keep their own colour.
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        `
    #include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
      vColor.rgb = color.rgb * mix(vec3(1.),instanceColor,uv.x);
    #endif
    `,
      );
    };
  function append(poly, key) {
    let zone = zones.get(key);
    if (!zone) zones.set(key, (zone = { position: [], normal: [], uv: [], color: [] }));
    for (let i = 2; i < poly.length; i++)
      for (const v of [poly[0], poly[i - 1], poly[i]]) {
        zone.position.push(v[0], v[1], v[2]);
        zone.normal.push(v[3], v[4], v[5]);
        zone.uv.push(v[6], v[7]);
        zone.color.push(v[8], v[9], v[10]);
      }
  }
  // Stagger the seams through the two door pillars and the belt line.
  const planes = [
    (v) => v[0],
    (v) => v[2] + 1.12 + 0.09 * v[1],
    (v) => v[2] - 0.13 * v[1],
    (v) => v[2] - 1.12 + 0.08 * v[1],
    (v) => v[1] - (sedan ? 0.19 : 0),
  ];
  function cut(poly, i = 0, key = 0) {
    if (i === planes.length) return append(poly, key);
    const plane = planes[i],
      left = [],
      right = [];
    let a = poly.at(-1),
      da = plane(a);
    for (const b of poly) {
      const db = plane(b);
      if (da < 0 !== db < 0) {
        const t = da / (da - db),
          v = a.map((x, j) => x + t * (b[j] - x));
        left.push(v);
        right.push(v);
      }
      (db < 0 ? left : right).push(b);
      a = b;
      da = db;
    }
    if (left.length >= 3) cut(left, i + 1, key);
    if (right.length >= 3) cut(right, i + 1, key + (1 << i));
  }
  for (const { geometry, material: finish, wheel } of sedan ? model.sources : [model]) {
    const { position: p, normal: n, uv, color: c } = geometry.attributes;
    const vertices = Array.from({ length: p.count }, (_, i) => [
      p.getX(i),
      p.getY(i) - (sedan ? model.size.y / 2 : 0),
      p.getZ(i),
      n.getX(i),
      n.getY(i),
      n.getZ(i),
      sedan ? Number(finish === model.paint) : uv.getX(i),
      sedan ? 0 : uv.getY(i),
      c?.getX(i) ?? 1,
      c?.getY(i) ?? 1,
      c?.getZ(i) ?? 1,
    ]);
    const idx = geometry.index?.array;
    for (let i = 0; i < (idx?.length ?? p.count); i += 3) {
      const poly = [
        vertices[idx?.[i] ?? i],
        vertices[idx?.[i + 1] ?? i + 1],
        vertices[idx?.[i + 2] ?? i + 2],
      ];
      if (wheel) append(poly, wheel);
      else cut(poly);
    }
  }
  const parts = [];
  for (const [key, data] of zones) {
    let g = new T.BufferGeometry();
    for (const [attr, array] of Object.entries(data))
      g.setAttribute(attr, new T.Float32BufferAttribute(array, attr === 'uv' ? 2 : 3));
    const wheel = typeof key === 'string';
    if (sedan && !wheel) {
      // Fold the exposed cut edges back into the shell. Dark torn metal
      // lining hides the void between the original panels and the frame.
      const points = g.attributes.position,
        vertices = [],
        colours = [];
      g.computeBoundingBox();
      const middle = g.boundingBox.getCenter(new T.Vector3());
      const inset = (p) => {
        const ripple = Math.sin(p.x * 21 + p.y * 15 + p.z * 32);
        return p
          .clone()
          .lerp(middle, 0.46 + 0.19 * ripple)
          .addScalar(0.045 * ripple);
      };
      for (let i = 0; i < points.count; i += 3)
        for (let j = 0; j < 3; j++) {
          const a = new T.Vector3().fromBufferAttribute(points, i + j);
          const b = new T.Vector3().fromBufferAttribute(points, i + ((j + 1) % 3));
          if (a.distanceToSquared(b) < 0.003) continue;
          const u = a.toArray(),
            v = b.toArray();
          if (!planes.some((plane) => Math.abs(plane(u)) < 0.0001 && Math.abs(plane(v)) < 0.0001)) continue;
          const c = inset(a),
            d = inset(b);
          for (const point of [a, b, c, c, b, d, c, d, middle]) {
            vertices.push(...point.toArray());
            const grey = point === middle ? 0.025 : point === c || point === d ? 0.071 : 0.146;
            colours.push(grey * 0.86, grey * 0.94, grey);
          }
        }
      if (vertices.length) {
        const lining = new T.BufferGeometry();
        lining.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
        lining.setAttribute(
          'uv',
          new T.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2),
        );
        lining.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
        lining.computeVertexNormals();
        g = T.mergeGeometries([g, lining]);
      }
    }
    const section = streetSection(T, g, material, wheel ? 68 : key & 16 ? 78 : 135);
    section.wheel = wheel;
    section.chassis = !wheel && !(key & 16) && Math.abs(section.center.z) < 1.05;
    section.painted = sedan;
    parts.push(section);
  }
  return parts;
}
function streetSection(T, geometry, material, mass) {
  geometry.computeBoundingBox();
  const center = geometry.boundingBox.getCenter(new T.Vector3());
  const size = geometry.boundingBox.getSize(new T.Vector3()).max(new T.Vector3(0.04, 0.04, 0.04));
  geometry.translate(-center.x, -center.y, -center.z).scale(1 / size.x, 1 / size.y, 1 / size.z);
  return { center, size, geometry, material, mass };
}

function installHydrants({ T, place, addBlock, reflection, hydrants, vehicles }) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.42,
    envMap: reflection,
    envMapIntensity: 1.08,
  });
  const red = 0xe62124,
    dark = 0x29252b,
    gold = 0xffc66a,
    parts = [];
  function add(g, color) {
    g = g.toNonIndexed();
    const c = new T.Color(color),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  function ring(y, r, h, c, n = 20) {
    add(new T.CylinderGeometry(r, r, h, n).translate(0, y, 0), c);
  }
  ring(0.051, 0.235, 0.102, dark);
  ring(0.11, 0.248, 0.045, red);
  const base = T.mergeGeometries(parts);
  parts.length = 0;
  ring(0.456, 0.18, 0.66, red);
  ring(0.158, 0.217, 0.054, red);
  ring(0.808, 0.221, 0.059, red);
  add(new T.SphereGeometry(0.19, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.83, 0), red);
  ring(1.018, 0.076, 0.024, dark);
  ring(1.057, 0.049, 0.066, gold, 6);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    add(new T.BoxGeometry(0.029, 0.6, 0.029).translate(0, 0.481, 0.18).rotateY(angle), 0xca171b);
    if (i % 2)
      for (const y of [0.164, 0.843])
        add(new T.CylinderGeometry(0.018, 0.018, 0.035, 6).translate(0, y, 0.201).rotateY(angle), dark);
  }
  for (const yaw of [-Math.PI / 2, 0, Math.PI / 2]) {
    const r = yaw ? 0.095 : 0.126;
    for (const [z, radius, h, c, n] of [
      [0.208, r, 0.165, red, 16],
      [0.253, r + 0.009, 0.025, dark, 16],
      [0.293, r + 0.012, 0.058, red, 16],
      [0.337, 0.038, 0.033, gold, 6],
    ])
      add(
        new T.CylinderGeometry(radius, radius, h, n)
          .rotateX(Math.PI / 2)
          .translate(0, 0.55, z)
          .rotateY(yaw),
        c,
      );
  }
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    add(
      new T.TorusGeometry(0.022, 0.008, 4, 8)
        .rotateY((i % 2) * 1.25)
        .translate(0.065 + t * 0.133, 0.461 - 0.104 * Math.sin(t * Math.PI) + t * 0.073, 0.25 - 0.161 * t),
      dark,
    );
  }
  const body = T.mergeGeometries(parts),
    section = streetSection(T, body.clone(), material, 76);
  parts.length = 0;
  ring(0.49, 0.18, 0.78, red, 8);
  ring(0.9, 0.17, 0.17, red, 8);
  add(new T.CylinderGeometry(0.095, 0.095, 0.64, 8).rotateZ(Math.PI / 2).translate(0, 0.55, 0), red);
  const distant = T.mergeGeometries(parts);
  for (let i = -5; i < 5; i++)
    for (let j = -5; j < 5; j++)
      for (const side of [-1, 1]) {
        const x = i * 48 + 24 + side * 16.13,
          mid = j * 48 + 24;
        const gap = [6, 12, 1, -12].find(
          (off) => !vehicles.some((v) => Math.abs(v.x - x) < 3 && Math.abs(v.z - mid + side * off) < 3.6),
        );
        const z = mid - side * (gap ?? 6);
        const o = {
          street: true,
          hydrant: true,
          x,
          z,
          parts: [],
          bounds: [],
          walls: [],
          sections: [section],
        };
        hydrants.push(o);
        place(material, x, 0.16, z, 1, 1, 1, 0xffffff, base, 0, null);
        place(material, x, 0.16, z, 1, 1, 1, 0xffffff, body, (side * Math.PI) / 2, o).lod = 'near';
        place(material, x, 0.16, z, 1, 1, 1, 0xffffff, distant, (side * Math.PI) / 2, o).lod = 'far';
        addBlock(o, 0.32, 0.32, 1.25, 0, 0, 0.27);
      }
}

// Intact street props live in static city batches. Only hit objects acquire
// individual colliders. The same pooled solver handles wrecks and buildings.
function streetDamage(T, structure, refresh) {
  const damaged = new Set();
  const local = new T.Vector3(),
    inverse = new T.Quaternion();
  function open(o) {
    const matrix = o.parts[0][2],
      rotation = new T.Quaternion().setFromRotationMatrix(matrix);
    o.detailed = true;
    damaged.add(o);
    for (const e of o.parts) if (!e.shadow) e.removed = true;
    refresh();
    o.remaining = o.sections.map((custom) => {
      const n = { owner: o, type: 'steel', parts: [] };
      const a = {
        n,
        custom,
        p: custom.center.clone().applyMatrix4(matrix),
        q: rotation.clone(),
        s: custom.size,
        mass: custom.mass,
        color: custom.painted ? o.paint : 0xffffff,
      };
      n.parts.push(a);
      structure.addStreetPart(a);
      return a;
    });
    o.fracture = (p, dir, energy) => {
      if (!o.remaining.length) return;
      for (const a of o.remaining) {
        local.copy(p).sub(a.p).applyQuaternion(inverse.copy(a.q).invert());
        a.distance = Math.hypot(
          Math.max(0, Math.abs(local.x) - a.s.x / 2),
          Math.max(0, Math.abs(local.y) - a.s.y / 2),
          Math.max(0, Math.abs(local.z) - a.s.z / 2),
        );
      }
      o.remaining.sort((a, b) => a.distance - b.distance);
      const count = energy >= 380 || o.remaining.length <= 5 ? o.remaining.length : energy >= 170 ? 5 : 2;
      const released = o.remaining.splice(0, count);
      for (const a of released) {
        a.n.parts.length = 0;
        a.shade = a.custom.chassis ? 0.24 : 0.42 + Math.random() * 0.27;
        if (a.custom.chassis) a.q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0.15, 0.11, 0.22)));
        const out = a.p.clone().sub(p).normalize().addScaledVector(dir, 0.55);
        out.y = 0.45 + Math.random() * 0.62;
        structure.detachStreetPart(
          a,
          p,
          out.normalize(),
          a.custom.chassis ? 0.09 : Math.min(a.custom.wheel ? 2.6 : 4.1, energy * 0.015),
        );
      }
      if (!o.remaining.length) {
        for (const entry of o.parts) entry.removed = true;
        refresh();
      }
    };
  }
  function hit(o, p, dir, energy) {
    if (!o.detailed) open(o);
    o.fracture(p, dir, energy);
    if (o.hydrant) structure.fx.jet(new T.Vector3(o.x, 0.29, o.z));
  }
  function reset() {
    for (const o of damaged) {
      o.detailed = false;
      o.remaining = o.fracture = null;
      for (const e of o.parts) e.removed = false;
    }
    damaged.clear();
  }
  return { hit, reset };
}
