// Reuse the original facade's UVs and vertex gradient on surviving panels
// within a breached bay. One growing buffer per architectural material.
const T = window.THREE;
export function facadePatches(scene) {
  const batches = new Map();
  function resize(batch, size) {
    const old = batch.mesh;
    const g = new T.BufferGeometry(),
      index = [];
    for (const key of ['position', 'normal', 'color', 'uv']) {
      const n = key === 'uv' ? 2 : 3;
      const data = new Float32Array(size * 4 * n);
      if (old) data.set(old.geometry.attributes[key].array);
      g.setAttribute(key, new T.BufferAttribute(data, n));
    }
    for (let j = 0; j < size * 4; j += 4) index.push(j, j + 1, j + 2, j, j + 2, j + 3);
    g.setIndex(index);
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
    }
    const m = (batch.mesh = new T.Mesh(g, batch.wall.material));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    batch.capacity = size;
  }
  function attach(n, strip) {
    if (!n.parts.length || n.parts[0].cell) return;
    const { wall, start } = strip;
    let batch = batches.get(wall);
    if (!batch) {
      batch = { wall, entries: [] };
      batches.set(wall, batch);
      resize(batch, 64);
    }
    if (batch.entries.length === batch.capacity) resize(batch, batch.capacity * 2);
    const slot = batch.entries.length;
    batch.entries.push(n);
    n.patch = { batch, slot };
    const g = batch.mesh.geometry;
    const { s, p } = n.parts[0];
    const offset = start * 3;
    const horizontal = wall.base[offset] === wall.base[offset + 3] ? 2 : 0;
    const from = wall.base[offset + horizontal],
      length = wall.base[offset + 3 + horizontal] - from;
    const bottom = wall.base[offset + 1],
      height = wall.base[offset + 7] - bottom;
    const mid = (p.getComponent(horizontal) - from) / length;
    const w = s.x / (2 * Math.abs(length));
    for (let j = 0; j < 4; j++) {
      const u = Math.max(0, Math.min(1, mid + (j === 1 || j === 2 ? w : -w)));
      const v = Math.max(0, Math.min(1, (p.y - bottom + (j >= 2 ? 0.5 : -0.5) * s.y) / height));
      for (const [key, attr] of Object.entries(g.attributes)) {
        const src = key === 'position' ? wall.base : wall.attributes[key].array;
        const k = attr.itemSize;
        for (let i = 0; i < k; i++) {
          const at = start * k + i;
          attr.array[(slot * 4 + j) * k + i] =
            src[at] + u * (src[at + k] - src[at]) + v * (src[at + 3 * k] - src[at]);
        }
        attr.needsUpdate = true;
      }
    }
    g.setDrawRange(0, batch.entries.length * 6);
    batch.mesh.visible = true;
  }
  function remove(n) {
    if (!n.patch) return;
    const { batch, slot } = n.patch;
    const g = batch.mesh.geometry;
    const last = batch.entries.pop();
    if (last !== n) {
      last.patch.slot = slot;
      batch.entries[slot] = last;
      for (const attr of Object.values(g.attributes)) {
        const k = 4 * attr.itemSize;
        attr.array.copyWithin(slot * k, batch.entries.length * k, (batch.entries.length + 1) * k);
        attr.needsUpdate = true;
      }
    }
    n.patch = null;
    g.setDrawRange(0, batch.entries.length * 6);
    if (!batch.entries.length) batch.mesh.visible = false;
  }
  function reset() {
    for (const { mesh } of batches.values()) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    batches.clear();
  }
  return { attach, remove, reset };
}
