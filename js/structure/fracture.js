// Unit panels share a seeded Voronoi partition. Clip against each perpendicular bisector.
export function partition(count, seed) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sites = Array.from({ length: count }, () => [random() - 0.5, random() - 0.5]);
  return sites.map((a) => {
    let poly = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ];
    for (const b of sites) {
      if (a === b) continue;
      const side = ([x, y]) =>
        (x - (a[0] + b[0]) / 2) * (b[0] - a[0]) + (y - (a[1] + b[1]) / 2) * (b[1] - a[1]);
      const clipped = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length],
          u = side(p),
          v = side(q);
        if (u <= 0) clipped.push(p);
        if (u <= 0 != v <= 0) clipped.push(p.map((x, j) => x + ((q[j] - x) * u) / (u - v)));
      });
      poly = clipped;
    }
    return poly;
  });
}

export function cellGeometry(T, poly) {
  const positions = [],
    colors = [],
    uv = [],
    center = new T.Vector3();
  for (const [x, y] of poly) {
    center.x += x;
    center.y += y;
  }
  center.divideScalar(poly.length);
  let area = 0;
  function tri(a, b, c, cut = false) {
    for (const [x, y, z] of [a, b, c]) {
      positions.push(x - center.x, y - center.y, z);
      uv.push(x + 0.5, y + 0.5);
      colors.push(...(cut ? [0.42, 0.36, 0.31] : [1, 1, 1]));
    }
  }
  const top = poly.map((p) => [...p, 0.5]),
    bottom = poly.map((p) => [...p, -0.5]);
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length,
      a = top[i],
      b = top[j];
    area += (a[0] * b[1] - b[0] * a[1]) / 2;
    if (i && j) {
      tri(top[0], a, b);
      tri(bottom[0], bottom[j], bottom[i]);
    }
    const cut = Math.abs((a[0] + b[0]) / 2) < 0.49999 && Math.abs((a[1] + b[1]) / 2) < 0.49999;
    tri(a, bottom[i], b, cut);
    tri(b, bottom[i], bottom[j], cut);
  }
  const geo = new T.BufferGeometry();
  for (const [k, v, n] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(v, n));
  geo.computeVertexNormals();
  return { geo, center, area, poly };
}

// Cached half-edge adjacency, shared by all panels with the same Voronoi seed.
export function cellsFor(T, polygons) {
  const cells = polygons.map((poly) => cellGeometry(T, poly));
  for (const cell of cells) {
    cell.boundary = cell.poly.some(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > 0.49999);
    cell.neighbors = new Set();
    for (const other of cells) {
      if (cell === other) continue;
      let shared = 0;
      for (const [x, y] of cell.poly)
        if (other.poly.some(([u, v]) => Math.abs(u - x) + Math.abs(v - y) < 1e-6)) shared++;
      if (shared > 1) cell.neighbors.add(other);
    }
  }
  return cells;
}

// Static panels have only three orthogonal orientations. Project on the
// original convex polygon before allocating a WASM shape for surviving cells.
export function distanceToPart(a, p) {
  const { s, q, cell } = a;
  const dx = p.x - a.p.x,
    dy = p.y - a.p.y,
    dz = p.z - a.p.z;
  const x = q.y ? -dz : dx,
    y = q.x ? -dz : dy,
    z = q.y ? dx : q.x ? dy : dz;
  const depth = Math.max(0, Math.abs(z) - s.z * 0.5);
  if (!cell)
    return Math.sqrt(
      Math.max(0, Math.abs(x) - s.x * 0.5) ** 2 + Math.max(0, Math.abs(y) - s.y * 0.5) ** 2 + depth * depth,
    );
  const { poly, center } = cell;
  const u = x + center.x * s.x,
    v = y + center.y * s.y;
  let outside = false,
    min = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const px = poly[j][0] * s.x,
      py = poly[j][1] * s.y;
    const ex = poly[i][0] * s.x - px,
      ey = poly[i][1] * s.y - py;
    const rx = u - px,
      ry = v - py;
    if (ex * ry - ey * rx < 0) outside = true;
    const t = Math.min(1, Math.max(0, (rx * ex + ry * ey) / (ex * ex + ey * ey || 1)));
    min = Math.min(min, (rx - t * ex) ** 2 + (ry - t * ey) ** 2);
  }
  return Math.sqrt(depth * depth + (outside ? min : 0));
}
