const T = window.THREE;
const unit = new T.Vector3(1, 1, 1),
  hidden = new T.Matrix4().makeScale(0, 0, 0);
function hide(entry) {
  if (entry.removed) return;
  entry.removed = true;
  if (entry.slot >= 0) {
    entry.batch.setMatrixAt(entry.slot, hidden);
    entry.batch.instanceMatrix.needsUpdate = true;
  }
}
// All original decorations stay in their city batches. Register the floor each
// decoration depends on, including overhanging crowns and the terminal facade.
export function attachDetails(b) {
  const o = b.o;
  if (!o.parts) return;
  function nearest(pos) {
    const level = b.levels.reduce((a, l) => (Math.abs(l.top - pos.y) < Math.abs(a.top - pos.y) ? l : a));
    return level.slabs.reduce((a, t) =>
      a.parts[0].p.distanceToSquared(pos) < t.parts[0].p.distanceToSquared(pos) ? a : t,
    );
  }
  for (const entry of o.parts) {
    if (entry.fixture) continue;
    const pos = new T.Vector3().setFromMatrixPosition(entry[2]);
    const anchor = nearest(pos);
    const size = new T.Vector3().setFromMatrixScale(entry[2]);
    const spans =
      entry.cap === undefined &&
      entry.batch.geometry.type === 'BoxGeometry' &&
      Math.max(size.x, size.y, size.z) > 12;
    if (spans) {
      // A long mullion must not remain suspended after the neighbouring bays fall.
      const axis = size.y > Math.max(size.x, size.z) ? 'y' : size.x > size.z ? 'x' : 'z';
      const extent = size[axis];
      const start = pos[axis] - extent / 2;
      const count = Math.ceil(extent / (axis === 'y' ? 3.4 : 8));
      for (let i = 0; i < count; i++) {
        const sample = pos.clone();
        sample[axis] = start + ((i + 0.5) * extent) / count;
        const n = nearest(sample);
        (n.spans ??= new Set()).add(entry);
      }
    } else {
      const a = anchor.parts[0];
      const offset = new T.Matrix4().compose(a.p, a.q, unit).invert().multiply(entry[2]);
      (a.details ??= []).push({ entry, offset });
    }
  }
  for (const m of o.lights || []) {
    const n = nearest(m.position);
    (n.lights ??= []).push(m);
  }
}
export function expose(n, view, fracture = false) {
  view.patches.remove(n);
  if (n.faces)
    for (const strip of n.faces) {
      if (!strip.wall || strip.opened) continue;
      strip.opened = true;
      const p = strip.wall.position,
        i = strip.start * 3;
      p.array.fill(0, i, i + 12);
      p.addUpdateRange(i, 12);
      p.needsUpdate = true;
      for (const m of strip.members) {
        if (m !== n) view.patches.attach(m, strip);
        for (const a of m.parts) if (!a.bin) view.add(a);
      }
    }
  if (!n.parts.length) {
    for (const e of n.spans || []) hide(e);
    for (const m of n.lights || []) m.visible = false;
  }
  if (fracture)
    for (const a of n.parts)
      if (a.details) {
        // The structural slab supplies the exposed roof surface after a cut.
        a.details = a.details.filter((d) => {
          if (d.entry.cap === undefined) return true;
          hide(d.entry);
          return false;
        });
      }
}
export function updateDetails(a) {
  if (!a.details) return;
  for (const { entry, offset } of a.details) {
    if (entry.removed) continue;
    entry[0].compose(a.p, a.q, unit).multiply(offset);
    if (entry.slot >= 0) {
      entry.batch.setMatrixAt(entry.slot, entry[0]);
      entry.batch.instanceMatrix.needsUpdate = true;
    }
  }
}
