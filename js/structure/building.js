const T = window.THREE;
export const V = (...args) => new T.Vector3(...args);
export const properties = {
  stair: [175, 75],
  landing: [2350, 92],
  table: [27, 18],
  lamp: [90, 12],
  foundation: [2500, Infinity],
  slab: [2450, 94],
  post: [2500, 112],
  beam: [2500, 95],
  wall: [2200, 70],
  room: [820, 36],
  glass: [2500, 13],
  steel: [7700, 54],
  roof: [1550, 78],
};
export function building(o) {
  const levels = [],
    nodes = [];
  const seed = Math.abs(Math.floor(o.x * 37 + o.z * 17)) + o.id;
  const tint = o.tone || 0xcabeb0;
  const glass = [0x7398a9, 0x515d63, 0x78939e, 0x686d70, 0x627b88][o.style || 0];
  // Panels use local XY and thickness Z, including horizontal diaphragms.
  function panel(type, x, y, z, w, h, d, axis, color, bay = 0) {
    const q = new T.Quaternion();
    if (axis === 1) q.setFromAxisAngle(V(0, 1, 0), Math.PI / 2);
    if (axis === 2) q.setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
    const [density, hp] = properties[type];
    const n = {
      id: nodes.length,
      type,
      bay,
      l: levels.length - 1,
      parts: [],
      hp,
      ratio: 1,
      mass: density * w * h * d,
      links: [],
    };
    const part = { n, p: V(x, y, z), s: V(w, h, d), q, color, hp, mass: n.mass };
    n.parts.push(part);
    nodes.push(n);
    if (n.l >= 0) levels[n.l].nodes.push(n);
    return n;
  }
  const base = o.walls[0];
  const root = panel('foundation', o.x, 0.08, o.z, base.width, base.depth, 0.16, 2, 0x817c72);
  for (const section of o.walls) {
    const floors = section.floors || Math.max(1, Math.round(section.height / 3.45)),
      step = section.height / floors;
    const dx = section.width / 3,
      dz = section.depth / 3;
    for (let f = 0; f < floors; f++) {
      const y = section.bottom + step * f + (levels.length ? 0 : 0.16),
        top = section.bottom + step * (f + 1),
        h = top - y - 0.29;
      const level = { nodes: [], posts: [], slabs: [], beams: [], top, bottom: y, section, faces: [] };
      levels.push(level);
      const X = (i) => o.x + (i - 1.5) * dx,
        Z = (j) => o.z + (j - 1.5) * dz;
      const inset = (i) => (i === 0 ? 0.62 : i === 3 ? -0.62 : 0);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = X(i) + inset(i),
            z = Z(j) + inset(j),
            id = i * 4 + j;
          const bay = Math.min(i, 2) * 3 + Math.min(j, 2);
          const post = panel('post', x, y + h / 2, z, 0.57, h, 0.57, 0, 0xaca496, bay);
          level.posts.push(post);
          for (const axis of [0, 1]) {
            if ((axis ? j : i) === 3) continue;
            const end = axis ? Z(j + 1) + inset(j + 1) : X(i + 1) + inset(i + 1);
            const beam = panel(
              'beam',
              axis ? x : (x + end) / 2,
              y + h - 0.19,
              axis ? (z + end) / 2 : z,
              end - (axis ? z : x) - 0.57,
              0.38,
              0.36,
              axis,
              0x938d83,
              bay,
            );
            beam.ends = [id, id + (axis ? 1 : 4)];
            level.beams.push(beam);
          }
          if (i === 3 || j === 3) continue;
          const cx = X(i + 0.5),
            cz = Z(j + 0.5);
          const furnished = !!section.wall;
          const well =
            furnished && bay === 4 && top < o.walls.at(-1).bottom + o.walls.at(-1).height - 0.01 && dz > 6.4;
          const wing = well ? (dx - 2.2) / 2 : dx;
          const slab = panel('slab', cx - (dx - wing) / 2, top - 0.145, cz, wing, dz, 0.29, 2, 0x938d82, bay);
          if (well) {
            const run = dz - 2.34;
            panel('landing', cx + (dx - wing) / 2, top - 0.145, cz, wing, dz, 0.29, 2, 0x938d82, bay);
            for (const side of [-1, 1])
              panel(
                'landing',
                cx,
                top - 0.145,
                cz + (side * (run + 1.17)) / 2,
                2.2,
                1.17,
                0.29,
                2,
                0x938d82,
                bay,
              );
            panel('stair', cx, (top + y) / 2, cz, 2.16, top - y, run, 0, 0xffffff, bay);
          }
          if (furnished && (bay === 3 || bay === 5 || bay === 1 || bay === 7)) {
            panel('lamp', cx, top - 0.35, cz, 1.56, 0.1, 0.56, 0, 0xffffff, bay);
            if (dx > 6.4)
              for (const side of [-1, 1]) {
                const x = cx + side * (dx * 0.5 - 1.53);
                panel('table', x, y + 0.49, cz, 1.72, 0.98, 2.38, 0, 0xffffff, bay);
              }
          }
          slab.faces = [];
          slab.corners = [id, id + 1, id + 4, id + 5];
          level.slabs.push(slab);
          if (furnished ? i !== 1 && j !== 1 : i === 1 || j === 1 || ((seed + f) % 3 === 0 && i === 2)) {
            const axis = (i + j + seed) % 2;
            panel(
              'room',
              cx + (axis ? 0 : 0.68),
              y + (h - 0.39) / 2,
              cz + (axis ? 0.68 : 0),
              (axis ? dz : dx) - 2.2,
              h - 0.39,
              0.14,
              axis,
              0xb2a99b,
              bay,
            );
          }
          for (const axis of [0, 1])
            for (const side of [-1, 1]) {
              if ((axis ? i : j) !== (side === 1 ? 2 : 0)) continue;
              const span = axis ? dz : dx;
              const index = axis ? (side > 0 ? 1 : 3) : side > 0 ? 0 : 2;
              const column = [i, 2 - j, 2 - i, j][index];
              const strip = {
                wall: section.wall,
                start: section.start + ((index * floors + f) * 3 + column) * 4,
                members: [],
                opened: false,
              };
              level.faces.push(strip);
              slab.faces.push(strip);
              const face = (type, u, v, w, height, depth, c, offset = 0) => {
                const member = panel(
                  type,
                  axis ? cx + side * (dx / 2 - depth / 2 + offset) : cx + u,
                  y + v,
                  axis ? cz + u : cz + side * (dz / 2 - depth / 2 + offset),
                  w,
                  height,
                  depth,
                  axis,
                  c,
                  bay,
                );
                member.faces = [strip];
                strip.members.push(member);
              };
              const style = section.style ?? o.style;
              const sill = style === 5 ? 0.32 : style === 1 || style === 3 ? 0.94 : style === 4 ? 0.68 : 0.48;
              const metal = [0x79838c, 0x756457, 0x36414b, 0x533e37, 0x969998, 0x435268][style] ?? 0x5e5b57;
              const trim = style === 1 || style === 3 ? 0.22 : 0.098;
              const entry = furnished && levels.length === 1 && !axis && i === 1;
              if (entry) {
                strip.entry = true;
                for (const sign of [-1, 1]) {
                  face(
                    'wall',
                    (sign * (span + 2.7)) / 4,
                    sill / 2,
                    (span - 2.7) / 2,
                    sill,
                    0.24,
                    section.color ?? tint,
                    -0.015,
                  );
                  face('steel', sign * 1.41, h / 2, 0.12, h, 0.28, metal, -0.015);
                }
                face('steel', 0, h - 0.4, 2.7, 0.44, 0.29, metal, -0.015);
              } else face('wall', 0, sill / 2, span, sill, 0.24, section.color ?? tint, -0.015);
              face('steel', 0, h - 0.09, span, 0.18, 0.21, metal, -0.01);
              const gh = h - sill - 0.18,
                mid = sill + gh / 2;
              const panes = entry
                ? 5
                : section.wall
                  ? Math.max(3, Math.round(span / (style === 5 ? 2.6 : 2)))
                  : 3;
              for (let k = 0; k < panes; k++) {
                if (entry && k === 2) continue;
                const paneWidth = entry ? (span - 2.8) / 4 : span / panes;
                const u = entry
                  ? Math.sign(k - 2) * (1.4 + (Math.abs(k - 2) - 0.5) * paneWidth)
                  : ((k + 0.5) / panes - 0.5) * span;
                face(
                  'glass',
                  u,
                  mid,
                  paneWidth - trim,
                  gh,
                  0.055,
                  new T.Color(glass).multiplyScalar(0.66 + 0.14 * ((k + bay + f * 7 + seed) % 5)),
                  -0.11,
                );
                face('steel', u - paneWidth / 2, mid, trim, gh, 0.2, metal, -0.01);
              }
            }
        }
    }
  }
  const top = levels.at(-1).top;
  for (const b of o.bounds || []) {
    if (!b.fixture) continue;
    const l =
      b.fixture === 'ledge'
        ? levels.findIndex((t) => t.top > b.bottom)
        : b.fixture === 'steel'
          ? 0
          : levels.length - 1;
    if (l < 0) continue;
    const level = levels[l];
    const p = V(b.x, (b.bottom + b.height) / 2, b.z);
    const closest = level.slabs.reduce((a, t) =>
      a.parts[0].p.distanceToSquared(p) < t.parts[0].p.distanceToSquared(p) ? a : t,
    );
    const n = panel(
      b.fixture === 'ledge' ? 'steel' : b.fixture,
      p.x,
      p.y,
      p.z,
      2 * b.w,
      b.height - b.bottom,
      2 * b.d,
      0,
      0x49545e,
      closest.bay,
    );
    if (n.l !== l) {
      levels[n.l].nodes.pop();
      n.l = l;
      level.nodes.push(n);
    }
    level.ceiling = Math.max(level.ceiling || level.top, b.height);
    const a = n.parts[0];
    // Keep the original instanced meshes, including grilles and trim, on one rigid body.
    n.fixtureBox = b;
    a.fixture = true;
    const inverse = new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z);
    a.details = b.entries.map((entry) => ({ entry, offset: inverse.clone().multiply(entry[2]) }));
    a.mass = n.mass = Math.min(n.mass, b.fixture === 'steel' ? 390 : 1700);
  }
  if (!o.parts) panel('roof', o.x, top + 1, o.z, 5.8, 2, 4.2, 0, 0x88857b, 4);
  if (!o.parts)
    for (let i = 0; i < 3; i++)
      panel('steel', o.x - 2 + i * 2, top + 2.14, o.z, 1.45, 0.28, 1.6, 0, 0x45484a, 4);
  return { o, root, nodes, levels };
}
