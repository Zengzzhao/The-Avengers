// Vertical reactions through the slab corners. Beams can bridge one adjacent
// failed post, but cannot support an island disconnected from the foundations.
export function connect(b) {
  let below = [b.root];
  for (const level of b.levels) {
    const { posts, slabs, beams, nodes } = level;
    posts.forEach((post, i) => (post.links = below.filter((n) => !n.corners || n.corners.includes(i))));
    for (const beam of beams) beam.links = beam.ends.map((i) => posts[i]);
    for (const slab of slabs) slab.links = beams.filter((e) => e.ends.every((i) => slab.corners.includes(i)));
    for (const n of nodes) if (!n.links.length) n.links = [slabs[n.bay], below[n.bay] || below[0]];
    level.designMass = nodes.reduce((s, n) => s + n.mass, 0);
    below = slabs;
  }
  let total = 0;
  for (const level of [...b.levels].reverse()) {
    total += level.designMass;
    for (const n of level.posts) n.capacity = (1.47 * total) / level.posts.length;
  }
}
export function analyze(levels, strength) {
  const failed = [],
    unstable = [],
    crushed = [],
    grounded = new Set([0]);
  let weight = levels.reduce((s, l) => s + l.weight, 0);
  for (const { nodes, weight: w } of levels) {
    const posts = nodes.filter(
      (n) => n.type === 'post' && n.ratio > 0.43 && n.links.some((i) => grounded.has(i)),
    );
    // Offset between the load centre and the remaining support centroid
    // increases bending at the unsupported edge of the 4 x 4 column grid.
    const grid = nodes.filter((n) => n.type === 'post');
    let x = 0,
      z = 0,
      area = 0;
    for (const n of posts) {
      const i = grid.indexOf(n);
      x += (Math.floor(i / 4) - 1.5) * n.ratio;
      z += ((i % 4) - 1.5) * n.ratio;
      area += n.ratio;
    }
    const eccentricity = Math.hypot(x, z) / Math.max(1, area);
    const capacity =
      posts.reduce((s, n) => s + n.capacity * n.ratio * strength, 0) / (1 + eccentricity * 0.86);
    if (capacity < weight && posts.length) {
      // Crush the weakest support first. Recompute after its load redistributes.
      posts.sort((a, b) => a.ratio - b.ratio);
      for (const p of posts.slice(0, Math.ceil((1 - capacity / weight) * posts.length))) failed.push(p.id);
    }
    for (const n of posts) grounded.add(n.id);
    for (const n of nodes) {
      if (n.type === 'beam' && n.ratio > 0.34 && n.links.some((i) => grounded.has(i))) grounded.add(n.id);
    }
    for (const n of nodes) {
      if (n.type === 'slab' && n.ratio > 0.26 && n.links.filter((i) => grounded.has(i)).length >= 2)
        grounded.add(n.id);
    }
    for (const n of nodes) {
      if (!n.ratio || grounded.has(n.id)) continue;
      if (!['post', 'beam', 'slab'].includes(n.type)) {
        // A curtain wall cannot carry the reaction from an unsupported floor.
        if (grounded.has(n.links[n.type === 'table' ? 1 : 0])) continue;
        if (grounded.has(n.links[1]) && weight > w * 1.05) crushed.push(n.id);
      }
      unstable.push(n.id);
    }
    weight -= w;
  }
  return { failed, unstable, crushed };
}
export function snapshot(b) {
  return b.levels.map((l) => ({
    weight: l.nodes.reduce((s, n) => s + n.mass * n.ratio, 0),
    nodes: l.nodes.map((n) => ({
      type: n.type,
      id: n.id,
      ratio: n.ratio,
      capacity: n.capacity,
      links: n.links.map((x) => x.id),
    })),
  }));
}
