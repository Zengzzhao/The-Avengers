// Shared, unit-sized assemblies. The physics and drawing use the same
// per-storey transform, including when a support breaks free.
export function interior(T) {
  const parts = [];
  function box(x, y, z, w, h, d, color, tilt = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z);
    const c = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  function merge() {
    const geo = T.mergeGeometries(parts);
    parts.length = 0;
    return geo;
  }
  const iron = 0x332f2c,
    oak = 0xb67540;
  box(0, 0.26, 0, 1, 0.07, 0.39, oak);
  box(0, -0.47, 0, 0.49, 0.045, 0.28, iron);
  box(0, -0.12, 0, 0.09, 0.72, 0.07, iron);
  for (const s of [-1, 1]) {
    box(0, -0.025, s * 0.35, 0.84, 0.08, 0.24, 0x753c24);
    box(0, 0.245, s * 0.46, 0.84, 0.5, 0.045, 0x553627);
    for (const i of [-1, 1]) box(i * 0.32, -0.27, s * 0.35, 0.055, 0.46, 0.15, iron);
  }
  box(0.26, 0.36, 0, 0.11, 0.15, 0.07, 0xd9b883);
  for (let i = 0; i < 6; i++) box(0.26, 0.45, 0, 0.036, 0.13, 0.026, i % 2 ? 0x788640 : 0x4d632f, i * 0.56);
  box(-0.26, 0.307, 0, 0.23, 0.016, 0.125, 0xffefd0);
  box(-0.31, 0.375, 0, 0.069, 0.123, 0.049, 0xf9ebce);
  const table = merge();
  for (let j = 0; j < 20; j++) {
    const t = (j + 0.5) / 20;
    box(0, t - 0.513, 0.5 - t, 1, 0.049, 0.051, 0xa69f92);
    box(0, t - 0.484, 0.5 - t + 0.02, 1, 0.009, 0.016, 0xcebeaa);
    for (const s of [-1, 1]) if (j % 4 === 0) box(0.46 * s, t - 0.373, 0.5 - t, 0.021, 0.285, 0.008, iron);
  }
  for (const s of [-1, 1]) {
    box(s * 0.46, 0.254, 0, 0.033, 0.023, Math.SQRT2, iron, Math.PI / 4);
    box(s * 0.42, -0.035, 0, 0.06, 0.046, Math.SQRT2, iron, Math.PI / 4);
  }
  const stair = merge();
  box(0, 0.15, 0, 1, 0.7, 1, iron);
  box(0, -0.34, 0, 0.96, 0.32, 0.88, 0xffffff);
  const lamp = merge();
  const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69 });
  const light = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0xffd99a,
    emissiveIntensity: 1.9,
  });
  return { table, stair, lamp, finish, light };
}
