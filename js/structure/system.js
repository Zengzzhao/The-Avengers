import { attachDetails, expose, updateDetails } from './details.js?v=2';
import { effects } from './vfx.js?v=2';
import { connect, snapshot } from './graph.js';
import R from '../../vendor/rapier.mjs';
import { V, building } from './building.js?v=2';
import { partition, cellGeometry, cellsFor, distanceToPart } from './fracture.js';
import { surfaces } from './render.js?v=2';
const T = window.THREE;
export async function createStructure({ scene, camera, owners, hero, swap = () => {}, ground = 0.16 }) {
  await R.init();
  let fractureBudget = 10,
    partBudget = 230;
  const changed = new Set();
  const solveNext = (b) => {
    const state = new Float32Array(b.nodes.length - 1 + b.levels.length);
    let i = 0;
    for (const level of b.levels) {
      const start = i++;
      let weight = 0;
      for (const n of level.nodes) {
        state[i++] = n.ratio;
        weight += n.mass * n.ratio;
      }
      state[start] = weight;
    }
    const levels = b.sent ? undefined : snapshot(b);
    worker.postMessage({ id: b.o.id, revision: b.revision, levels, state, strength: cfg.strength }, [
      state.buffer,
    ]);
    b.request = b.revision;
    b.sent = true;
    b.pending = true;
    b.dirty = false;
  };
  const cfg = {
    energy: 1,
    radius: 1,
    density: 15,
    strength: 1,
    gravity: 9.81,
    dust: 1,
    limit: 160,
    quality: 2,
    loadTier: 0,
  };
  // Preserve the F8 limit as an upper bound when frame times force a lower physics budget.
  const bodyBudget=[Infinity,128,96,64], fragmentBudget=[24,15,9,9];
  const dynamicLimit=()=>Math.min(cfg.limit,bodyBudget[cfg.loadTier]);
  const fx = effects(scene, camera, cfg);
  const cache = new Map(),
    polys = new Map(),
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let revision = 0;
  worker.onmessage = ({ data }) => {
    if (data.cells) return polys.set(data.seed, data.cells);
    const b = active.get(owners[data.id]);
    if (!b || b.request !== data.revision) return;
    b.pending = false;
    if (b.revision === data.revision) b.result = data;
    changed.add(b);
  };
  const view = surfaces(scene, fx.haze),
    active = new Map(),
    lookup = new Map(),
    dynamic = new Set();
  let world,
    clock = 0,
    events,
    player;
  const supportedBy = new Map();
  const ruins = new Set(),
    proxies = new Map(),
    shells = new Map();
  function proxy(o) {
    const cols = [];
    for (const b of o.bounds || []) {
      if (b.fixture === 'steel') continue;
      const h = (b.height - b.bottom) / 2;
      const col = world.createCollider(
        R.ColliderDesc.cuboid(b.w, h, b.d).setTranslation(b.x, b.bottom + h, b.z),
      );
      cols.push(col);
      proxies.set(col.handle, o);
    }
    shells.set(o, cols);
  }
  function reset(city=true) {
    fractureBudget = 10 - cfg.loadTier * 2;
    partBudget = 230;
    changed.clear();
    worker.postMessage({ reset: true });
    for (const o of active.keys()) swap(o, false);
    fx.reset();
    queue.length = 0;
    for (const k in metrics) metrics[k] = 0;
    view.reset();
    for (const cells of cache.values()) for (const cell of cells) cell.geo.dispose();
    cache.clear();
    active.clear();
    lookup.clear();
    dynamic.clear();
    player = null;
    events?.free();
    events = new R.EventQueue(true);
    supportedBy.clear();
    ruins.clear();
    proxies.clear();
    shells.clear();
    world?.free();
    world = new R.World(V(0, -cfg.gravity, 0));
    world.maxCcdSubsteps = 2;
    world.createCollider(
      R.ColliderDesc.cuboid(800, 64, 800)
        .setTranslation(0, ground - 64, 0)
        .setCollisionGroups(0x0002ffff),
    );
    if(city)for (const o of owners) {
      proxy(o);
      if (ground === 0)
        world.createCollider(R.ColliderDesc.cuboid(17, 0.08, 17).setTranslation(o.x, 0.08, o.z));
    }
    clock = 0;
  }
  function shape(a) {
    const { x, y, z } = a.s;
    let d;
    if (a.custom) {
      // Leave clearance along seams and wheel wells. Overlapping boxes
      // otherwise impart a large separation impulse to a freshly cut door.
      d = a.custom.wheel
        ? R.ColliderDesc.cuboid(x * 0.4, y * 0.46, z * 0.46)
        : R.ColliderDesc.cuboid(x * 0.39, y * 0.445, z * 0.43);
    } else if (a.n?.type === 'stair') {
      // Walkable incline following the nosings of the visual steps.
      const points = [];
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          for (const t of [0, -0.13]) points.push((i * x) / 2, (j * y) / 2 + t, (-j * z) / 2);
      d = R.ColliderDesc.convexHull(new Float32Array(points));
    } else if (a.n?.type === 'table') {
      d = R.ColliderDesc.cuboid(x * 0.48, y * 0.43, z * 0.39);
    } else if (a.cell) {
      const points = [];
      for (const [u, v] of a.cell.poly)
        for (const w of [-0.5, 0.5])
          points.push((u - a.cell.center.x) * x * 0.984, (v - a.cell.center.y) * y * 0.984, w * z * 0.99);
      d = R.ColliderDesc.convexHull(new Float32Array(points));
    }
    return (d || R.ColliderDesc.cuboid(x / 2, y / 2, z / 2))
      .setCollisionGroups(0x0001ffff)
      .setMass(a.mass)
      .setFriction(0.78)
      .setRestitution(0.04);
  }
  function add(a) {
    a.col = world.createCollider(
      shape(a)
        .setTranslation(...a.p.toArray())
        .setRotation(a.q),
    );
    lookup.set(a.col.handle, a);
    view.add(a);
  }
  function unlink(a) {
    if (!a.col) return;
    wakeAbove(a.col.handle);
    lookup.delete(a.col.handle);
    world.removeCollider(a.col, true);
    a.col = null;
  }
  function remove(a) {
    unlink(a);
    if (a.bin) view.remove(a);
  }
  // Untouched storeys retain one broad-phase shape and their original facade.
  // Expand the hit band before projecting damage, including adjacent floors.
  function expand(level) {
    if (!level.shell) return;
    wakeAbove(level.shell.handle);
    lookup.delete(level.shell.handle);
    world.removeCollider(level.shell, true);
    level.shell = null;
    for (const n of level.nodes) for (const a of n.parts) if (!a.col) add(a);
    for (const f of level.faces) if (f.entry) expose(f.members[0], view);
  }
  function activate(o) {
    if (active.has(o)) return active.get(o);
    for (const c of shells.get(o)) {
      wakeAbove(c.handle);
      proxies.delete(c.handle);
      world.removeCollider(c, true);
    }
    shells.delete(o);
    const b = building(o);
    b.hit = { p: V(o.x, 0, o.z), dir: V(), energy: 0 };
    connect(b);
    active.set(o, b);
    for (const n of b.nodes) n.owner = o;
    add(b.root.parts[0]);
    for (const level of b.levels) {
      const { section, bottom, top } = level;
      if (!section.wall || level.nodes.some((n) => n.type === 'roof')) {
        for (const n of level.nodes) for (const a of n.parts) add(a);
      } else {
        for (const n of level.nodes) if (n.fixtureBox) add(n.parts[0]);
        level.shell = world.createCollider(
          R.ColliderDesc.cuboid(section.width / 2, (top - bottom) / 2, section.depth / 2).setTranslation(
            o.x,
            (bottom + top) / 2,
            o.z,
          ),
        );
        lookup.set(level.shell.handle, { n: { owner: o, type: 'storey' }, level });
      }
    }
    swap(o, true);
    attachDetails(b);
    return b;
  }
  function split(a, loose = false) {
    expose(a.n, view, true);
    const { n, s, q, p } = a,
      count = Math.min(n.type === 'glass' ? 24 : cfg.density, fragmentBudget[cfg.loadTier]),
      seed = count * 789 + (n.id % 3);
    if (!cache.has(seed)) cache.set(seed, cellsFor(T, polys.get(seed) || partition(count, seed)));
    remove(a);
    const pieces = cache.get(seed).map((cell) => {
      const offset = cell.center.clone().multiply(s).applyQuaternion(q);
      const part = {
        n,
        s: s.clone(),
        p: p.clone().add(offset),
        q: q.clone(),
        color: a.color,
        cell,
        hp: (loose ? n.hp : a.hp) * 0.58,
        mass: a.mass * cell.area,
      };
      return part;
    });
    if (a.details) {
      const largest = pieces.reduce((x, y) => (x.mass > y.mass ? x : y));
      const relative = new T.Matrix4().makeTranslation(
        ...a.p.clone().sub(largest.p).applyQuaternion(a.q.clone().invert()).toArray(),
      );
      largest.details = a.details;
      for (const d of largest.details) d.offset.premultiply(relative);
    }
    if (!loose) n.parts = pieces;
    return pieces;
  }
  function trace(origin, dir, limit) {
    if (!lookup.size) return null;
    const ray = new R.Ray(origin, dir);
    const hit = world.castRayAndGetNormal(ray, limit, true, undefined, undefined, undefined, undefined, (c) =>
      lookup.has(c.handle),
    );
    if (!hit) return null;
    const a = lookup.get(hit.collider.handle);
    return {
      object: a.n.owner,
      part: a,
      distance: hit.timeOfImpact,
      p: origin.clone().addScaledVector(dir, hit.timeOfImpact),
      normal: V().copy(hit.normal),
      dir: dir.clone(),
    };
  }
  const metrics = { broken: 0, secondary: 0, collapse: 0 };
  const queue = [];
  function release(parts, p, dir, energy, structural, velocity) {
    if (!parts.length) return;
    const mass = parts.reduce((s, a) => s + a.mass, 0);
    const center = parts.reduce((s, a) => s.addScaledVector(a.p, a.mass / mass), V());
    const v = dir.clone().multiplyScalar(0.9).addScaledVector(center.clone().sub(p).normalize(), 0.47);
    if (structural) {
      // The eccentric reaction of the last bearing creates a tipping moment.
      const arm = center.clone().sub(p);
      arm.y = 0;
      const proximity = 1 / (1 + arm.length() * 0.09);
      v.addScaledVector(arm.normalize(), 0.84);
      v.multiplyScalar(Math.min(8, Math.sqrt((energy * 1950) / mass)) * (0.6 + proximity));
    } else v.multiplyScalar(Math.min(15, Math.sqrt((energy * 1650) / mass)));
    // The parent velocity is inherited once, not re-applied as an impact.
    const reaction = v.clone().multiplyScalar(mass * (structural ? 0.68 : 0.26));
    if (velocity) v.add(velocity).clampLength(0, 28);
    const rb = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...center.toArray())
        .setCcdEnabled(parts.length < 8 && (mass > 500 || v.length() > 8))
        .setLinearDamping(0.14)
        .setAngularDamping(0.62),
    );
    const coarse =
      structural && parts.length > 12 && parts.some((x) => ['post', 'slab', 'wall'].includes(x.n.type));
    const group = { rb, parts, mass, structural, cooldown: 0.11, rest: 0 };
    dynamic.add(group);
    for (const a of parts) {
      unlink(a);
      expose(a.n, view);
      if (!a.bin) view.add(a);

      const offset = a.p.clone().sub(center);
      a.local = offset;
      a.orient = a.q.clone();
      a.group = group;
      const desc = shape(a)
        .setTranslation(...offset.toArray())
        .setRotation(a.q);
      // Ground belongs to group 2. Keep contact with the ground for every
      // bar, but let only the bearing skeleton solve rubble-on-rubble contacts.
      if (coarse && ['glass', 'steel', 'room', 'beam'].includes(a.n.type))
        desc.setCollisionGroups(0x00040002);
      else desc.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(20000);
      a.col = world.createCollider(desc, rb);
      lookup.set(a.col.handle, a);
    }
    rb.setLinvel(v, true);
    const arm = p
      .clone()
      .sub(center)
      .clampLength(0, structural ? 6 : 0.7);
    rb.applyImpulseAtPoint(reaction, arm.add(center), true);
    rb.setLinvel(V().copy(rb.linvel()).clampLength(0, 28), true);
    rb.setAngvel(
      V()
        .copy(rb.angvel())
        .clampLength(0, structural ? 1.34 : 8),
      true,
    );
  }
  function detach(a, p, dir, energy, velocity) {
    expose(a.n, view);
    metrics.broken++;
    if (!a.details && a.mass < (a.n.type === 'glass' ? 34 : 60)) {
      remove(a);
      return;
    }
    if (!a.bin) view.add(a);
    else if (a.custom) view.paint(a);
    if (!a.fixture && !a.custom && a.n.type === 'steel' && !a.bent) {
      view.remove(a);
      a.bent = true;
      view.add(a);
    }
    unlink(a);
    a.group = null;
    const pressure = dynamic.size + queue.length;
    if (a.cell && pressure < dynamicLimit() * 0.52) {
      queue.push({ parts: [a], p, dir, energy, velocity });
      return;
    }
    if (pressure > dynamicLimit() * 0.65) {
      const nearby = queue.find(
        (item) =>
          !item.structural &&
          item.parts[0].n.owner === a.n.owner &&
          item.parts.length < 48 &&
          item.parts[0].p.distanceTo(a.p) < 7,
      );
      if (nearby) {
        nearby.parts.push(a);
        return;
      }
    }
    const previous = queue.at(-1);
    if (
      previous &&
      previous.parts[0].n === a.n &&
      previous.parts.length < (dynamic.size + queue.length > dynamicLimit() * 0.25 ? 24 : 4)
    )
      previous.parts.push(a);
    else queue.push({ parts: [a], p, dir, energy, velocity });
  }
  function schedule(b) {
    if (b.gone) return;
    b.revision = ++revision;
    b.result = null;
    b.dirty = true;
    changed.add(b);
  }
  function collapse(b, { failed, unstable, crushed }) {
    b.result = null;
    if (!failed.length && !unstable.length) return;
    const groups = new Map(),
      { p, dir, energy } = b.hit;
    const losses = new Set([...failed, ...unstable]);
    const buckling = new Set(crushed);
    const overload = new Set(failed);
    for (const level of b.levels) {
      if (!level.shell || !level.nodes.some((n) => losses.has(n.id))) continue;
      if (level.nodes.every((n) => losses.has(n.id))) {
        unlink({ col: level.shell });
        level.shell = null;
      } else expand(level);
    }
    const stressed = dynamic.size + queue.length > dynamicLimit() * 0.47;
    for (const id of losses) {
      const n = b.nodes[id];
      if (!n.parts.length) continue;
      for (const a of n.parts)
        if (a.col) {
          wakeAbove(a.col.handle);
          lookup.delete(a.col.handle);
          a.col.setEnabled(false);
        }
      if (buckling.has(id)) {
        expose(n, view);
        // Buckling non-bearing infill yields laterally. Break the ties at each
        // window bay so these panels cannot prop up the rest of the tower.
        for (const a of n.parts) {
          const outward = a.p
            .clone()
            .sub(V(b.o.x, a.p.y, b.o.z))
            .normalize();
          const impulse = outward.addScaledVector(dir, 0.32).normalize();
          impulse.y = -0.28;
          if (n.type === 'glass' || n.type === 'steel') {
            fx.burst(a.p, impulse, 12, 'dust');
            if (n.type === 'glass' && fractureBudget > 0) {
              fractureBudget--;
              for (const part of split(a, true)) detach(part, a.p, impulse, 65);
            } else if (n.type === 'steel' && a.mass > 110) detach(a, a.p, impulse, 52);
            else remove(a);
          } else detach(a, a.p, impulse, 93);
        }
        n.parts = [];
        n.ratio = 0;
        metrics.collapse++;
        continue;
      }
      if (overload.has(id)) {
        for (const a of [...n.parts])
          for (const piece of a.cell || fractureBudget <= 0 ? [a] : split(a, true))
            detach(piece, p, dir, energy * 0.4);
        n.parts = [];
        n.ratio = 0;
        metrics.collapse++;
        continue;
      }

      const key = stressed
        ? Math.floor((n.l + 1) / 4) * 4 + (n.bay % 3 === 0 ? 1 : 0) + (n.bay >= 6 ? 2 : 0)
        : Math.floor((n.l + (n.bay % 3)) / 3) * 9 + n.bay;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...n.parts);
      n.parts = [];
      n.ratio = 0;
      metrics.collapse++;
    }
    for (const block of b.o.bounds || []) {
      block.h = Math.min(
        block.height,
        b.levels.reduce((y, l) => (l.slabs.some((n) => n.parts.length) ? l.top : y), 0),
      );
    }
    for (const parts of groups.values()) {
      if (parts.length > 5) fx.burst(parts[0].p, dir, Math.min(240, parts.length * 6), 'dust');
      queue.unshift({ parts, p, dir, energy: energy * 115, structural: true });
    }
    if (b.levels.some((l) => l.nodes.some((n) => n.parts.length && n.type !== 'table'))) schedule(b);
    else {
      // Any surviving ground-floor furniture becomes loose, attackable debris.
      for (const n of b.nodes)
        if (n.type === 'table' && n.parts.length) {
          const parts = n.parts.splice(0);
          for (const a of parts) detach(a, p, dir, 0);
        }
      b.gone = true;
      // Free the offline graph. Debris retain only local material and owner data.
      for (const n of b.nodes) {
        n.links.length = 0;
        if (n.faces) for (const f of n.faces) f.members.length = 0;
      }
      // Queued pieces still need their strips until they have been transferred.
      b.levels.length = 0;
      b.nodes.length = 0;
      worker.postMessage({ forget: true, id: b.o.id });
    }
  }
  // Promote quiet pieces only when there is a real stationary support below.
  // Register dependency by collider, so knocking it out wakes the pile above.
  function supportHandle(g) {
    let support;
    const y = g.rb.worldCom().y;
    for (const a of g.parts) {
      if (!a.col) continue;
      world.contactPairsWith(a.col, (c) => {
        if (support !== undefined || c.parent()?.isDynamic() || c.parent()?.isKinematic()) return;
        world.contactPair(a.col, c, (m) => {
          if (Math.abs(m.normal().y) < 0.24) return;
          for (let i = 0; i < m.numSolverContacts(); i++)
            if (m.solverContactPoint(i).y <= y + 0.05 && m.solverContactDist(i) < 0.02) support = c.handle;
        });
      });
      if (support !== undefined) return support;
    }
  }
  function wakeAbove(handle) {
    const deps = supportedBy.get(handle);
    if (!deps) return;
    supportedBy.delete(handle);
    for (const g of deps) wake(g);
  }
  function settle(g) {
    const handle = supportHandle(g);
    if (handle === undefined) return;
    if (!supportedBy.has(handle)) supportedBy.set(handle, new Set());
    supportedBy.get(handle).add(g);
    g.support = handle;
    g.rb.sleep();
    g.rb.setBodyType(R.RigidBodyType.Fixed, false);
    g.speed = 0;
    g.velocity?.set(0, 0, 0);
    dynamic.delete(g);
    ruins.add(g);
  }
  function wake(g) {
    if (ruins.delete(g)) {
      const deps = supportedBy.get(g.support);
      deps?.delete(g);
      if (!deps?.size) supportedBy.delete(g.support);
      for (const a of g.parts) if (a.col) wakeAbove(a.col.handle);
      g.rb.setBodyType(R.RigidBodyType.Dynamic, true);
      dynamic.add(g);
    }
    g.quiet = 0;
    g.rest = 0;
    g.rb.wakeUp();
  }
  function shatter(a, p, dir, energy, collision = false) {
    const g = a.group;
    if (!g || !g.parts.includes(a)) return;
    wake(g);
    const v = V().copy(g.rb.linvel());
    if (a.cell || energy < 45) {
      if (!collision)
        g.rb.applyImpulseAtPoint(dir.clone().multiplyScalar(Math.sqrt(energy * 2200 * g.mass)), p, true);
      if (!a.cell || energy < 110 || collision) return;
    }
    // Contacts arrive after integration, before this frame's render sync.
    // Detaching from last frame's pose can embed fragments in the pile.
    if (collision) syncPose(g, false);
    const hits = g.parts.filter((t) => t === a || t.p.distanceTo(p) < Math.min(4.6, energy * 0.019));
    if (collision && dynamic.size + queue.length >= dynamicLimit() * 0.91) {
      // Under load keep the chunk intact until there is room for child bodies.
      return;
    }
    let cuts = fractureBudget > 0 ? 1 : 0;
    for (const t of hits) {
      g.parts.splice(g.parts.indexOf(t), 1);
      g.mass -= t.mass;
      if (!t.cell && !t.fixture && cuts > 0 && !['steel', 'stair', 'table', 'lamp'].includes(t.n.type)) {
        cuts--;
        fractureBudget--;
        for (const piece of split(t, true)) detach(piece, p, dir, energy * 0.18, v);
      } else if (!t.details && t.cell && t.mass < 120) {
        remove(t);
      } else detach(t, p, dir, energy * 0.22, v);
    }
    if (g.parts.length && !g.parts.some((x) => ['post', 'slab', 'wall'].includes(x.n.type))) {
      for (const t of g.parts) t.col.setCollisionGroups(0x0001ffff);
    }
    if (!g.parts.length) {
      dynamic.delete(g);
      world.removeRigidBody(g.rb);
    }
  }
  function contacts() {
    const impacts = [];
    events.drainContactForceEvents((e) => {
      const h1 = e.collider1(),
        h2 = e.collider2();
      const a = lookup.get(h1),
        b = lookup.get(h2);
      const first = a?.group && (!b?.group || a.group.speed > b.group.speed);
      const source = first ? a : b,
        target = first ? b : a,
        g = source?.group;
      if (!g || g.cooldown > 0 || g.speed < 3.8) return;
      const impulse = e.totalForceMagnitude() / 60;
      const joules = Math.min(impulse, g.mass * g.speed) * g.speed * 0.5;
      if (joules < 4200) return;
      g.cooldown = 0.45;
      impacts.push({ source, target, other: first ? h2 : h1, joules });
    });
    impacts.sort((a, b) => b.joules - a.joules);
    for (const { source, target, other, joules } of impacts.slice(0, 2)) {
      if ((target && !lookup.has(other)) || !source.col?.isValid() || !source.col.isEnabled()) continue;
      const g = source.group,
        dir = g.velocity.clone().normalize();
      const c = world.getCollider(other);
      if (!c) continue;
      const p = V().copy(source.col.translation());
      world.contactPair(source.col, c, (m) => {
        if (m.numSolverContacts()) p.copy(m.solverContactPoint(0));
      });
      const energy = Math.min(360, Math.sqrt(joules) * 0.39);
      const o = proxies.get(other) || target?.n.owner;
      metrics.secondary++;
      fx.burst(p, dir, energy, 'dust');
      if (target?.group && energy > 80) shatter(target, p, dir, energy, true);
      else if (o?.street && !target?.group) o.fracture?.(p, dir, energy);
      else if (o && !target?.group && target?.n.type !== 'foundation')
        damage(o, p, dir, energy, Math.min(6, 1 + energy * 0.018), true);
      if (g.structural && energy > 68 && source.col?.isValid()) {
        shatter(source, p, dir.clone().negate(), energy, true);
        // A hard landing can break a compound at the impacted storey joint.
        if (energy > 155 && g.parts.length > 18 && dynamic.size + queue.length < dynamicLimit() * 0.94) {
          const level = source.n.l;
          const broken = g.parts.filter((a) => a.n.l === level);
          if (broken.length && broken.length < g.parts.length) {
            for (const a of broken) {
              g.mass -= a.mass;
              g.parts.splice(g.parts.indexOf(a), 1);
              unlink(a);
              a.group = null;
            }
            queue.unshift({
              parts: broken,
              p,
              dir: dir.clone().negate(),
              energy: energy * 3,
              velocity: V().copy(g.rb.linvel()),
              structural: true,
            });
          }
        }
      }
    }
  }
  // Preserve world transforms when consolidating nearby fragments. New contacts
  // use the same hulls. Average linear momentum before retiring the old body.
  function compact() {
    const cells = new Map();
    for (const g of dynamic) {
      if (g.rb.isSleeping() || g.structural || g.mass > 36000 || g.parts.length > 60) continue;
      const center = g.rb.worldCom();
      const key = [center.x, center.y, center.z].map((x) => Math.floor(x / 5)).join(',');
      const other = cells.get(key);
      if (!other) {
        cells.set(key, g);
        continue;
      }
      if (other.parts.length + g.parts.length > 75) continue;
      const near = other.rb.worldCom();
      if (Math.abs(near.y - center.y) > 1.8 || Math.hypot(near.x - center.x, near.z - center.z) > 3.5)
        continue;
      const total = other.mass + g.mass;
      const velocity = V()
        .copy(other.rb.linvel())
        .lerp(g.rb.linvel(), g.mass / total);
      const origin = V().copy(other.rb.translation());
      const inverse = new T.Quaternion().copy(other.rb.rotation()).invert();
      for (const a of g.parts) {
        const offset = V().copy(a.col.translation()).sub(origin).applyQuaternion(inverse);
        const q = new T.Quaternion().copy(a.col.rotation()).premultiply(inverse);
        lookup.delete(a.col.handle);
        a.col = world.createCollider(
          shape(a)
            .setTranslation(...offset.toArray())
            .setRotation(q)
            .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
            .setContactForceEventThreshold(14000),
          other.rb,
        );
        a.local = offset;
        a.orient = q;
        lookup.set(a.col.handle, a);
        a.group = other;
        other.parts.push(a);
      }
      other.mass = total;
      other.rb.setLinvel(velocity, true);
      dynamic.delete(g);
      world.removeRigidBody(g.rb);
      if (dynamic.size <= dynamicLimit() * 0.8) break;
    }
  }
  function physicsStep() {
    for (const b of changed) {
      changed.delete(b);
      if (b.result) collapse(b, b.result);
      if (b.dirty && !b.pending) solveNext(b);
    }
    let budget = 18 - cfg.loadTier * 4,
      running = 0;
    for (const g of dynamic) {
      if (g.rb.isSleeping()) {
        if (++g.rest % 45 === 1) settle(g);
      } else {
        g.rest = 0;
        if (g.speed < 0.14) {
          const w = g.rb.angvel();
          if (w.x * w.x + w.y * w.y + w.z * w.z < 0.018) {
            const center = g.rb.worldCom();
            if (!g.quiet || g.anchor.distanceToSquared(center) > 0.0036) {
              g.anchor ??= V();
              g.anchor.copy(center);
              g.quiet = 1;
            } else if (++g.quiet >= 84 && g.quiet % 12 === 0) {
              settle(g);
              if (ruins.has(g)) continue;
            }
          } else g.quiet = 0;
        } else g.quiet = 0;
        running++;
      }
    }
    if (queue.length && running >= dynamicLimit()) {
      const count = dynamic.size;
      compact();
      running -= count - dynamic.size;
    }
    while (queue.length && running < dynamicLimit() && partBudget > 0 && budget-- > 0) {
      const { parts, p, dir, energy, structural, velocity } = queue.shift();
      partBudget -= parts.length;
      release(parts, p, dir, energy, structural, velocity);
      running++;
    }
    for (const g of dynamic) {
      g.velocity ??= V();
      g.velocity.copy(g.rb.linvel());
      g.speed = g.velocity.length();
      g.cooldown -= 1 / 60;
    }
    if (hero && lookup.size) {
      const center = hero.position.clone();
      center.y += 1;
      if (!player) {
        player = world.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased().setTranslation(...center.toArray()),
        );
        world.createCollider(R.ColliderDesc.capsule(0.48, 0.405).setFriction(0.34), player);
      }
      if (center.distanceTo(player.translation()) > 1.8) player.setTranslation(center, true);
      player.setNextKinematicTranslation(center);
    }
    world.gravity.y = -cfg.gravity;
    world.numSolverIterations = dynamic.size > 110 ? 3 : 5;
    world.step(events);
    // Deep contact stacks can eject thin pieces at implausible speeds.
    // Bound sudden gains while allowing gravity to accelerate a long fall.
    for (const g of dynamic) {
      if (g.rb.isSleeping()) continue;
      const v = g.rb.linvel(),
        w = g.rb.angvel();
      const maxSpeed = Math.min(60, Math.max(28, g.speed + cfg.gravity / 60 + 0.05));
      const maxSpin = g.structural ? 4 : 16;
      if (v.x * v.x + v.y * v.y + v.z * v.z > maxSpeed * maxSpeed)
        g.rb.setLinvel(V().copy(v).setLength(maxSpeed), true);
      if (w.x * w.x + w.y * w.y + w.z * w.z > maxSpin * maxSpin)
        g.rb.setAngvel(V().copy(w).setLength(maxSpin), true);
    }
    contacts();
  }

  function damage(o, p, dir, energy = 180, radius = 3.8, secondary = false, kind = 'blast') {
    if (!secondary && kind) fx.burst(p, dir, energy, kind);
    // Wake directly struck rubble via shatter() and lost contacts via wakeAbove().
    // A city-wide scan would repeatedly reactivate unrelated settled fragments.
    const b = activate(o);
    if (b.gone) return;
    // Impulses transmitted into the frame reach the next column line. Keep
    // this stress local to the struck storeys and separate from blast holes.
    const candidates = [];
    for (const level of b.levels) {
      if (level.bottom > p.y + radius || (level.ceiling || level.top) < p.y - radius) continue;
      expand(level);
      // Taller, more slender supports bend more. Scale only transmitted
      // column stress relative to the original 3.75 m shop posts.
      const postHeight = level.top - level.bottom - 0.29;
      const stressRadius = secondary ? radius : radius * 1.66 * Math.sqrt(Math.max(1, postHeight / 3.75));
      for (const n of level.nodes)
        for (const a of n.parts) {
          const reach = n.type === 'post' ? stressRadius : radius;
          if (a.p.distanceTo(p) > reach + a.s.length() / 2) continue;
          const distance = distanceToPart(a, p);
          if (distance < reach) candidates.push({ a, distance: (distance * radius) / reach, reach });
        }
    }
    candidates.sort((a, b) => a.distance - b.distance);
    let budget = Math.min(fractureBudget, secondary ? 2 : 7);
    for (const { a, distance, reach } of candidates) {
      const { n } = a,
        load = energy * (1 - distance / radius) ** 1.35;
      if (
        !a.cell &&
        load > n.hp * 0.34 &&
        budget > 0 &&
        ['wall', 'room', 'glass', 'slab', 'post', 'beam'].includes(n.type)
      ) {
        budget--;
        fractureBudget--;
        split(a);
      } else if (!a.cell || n.parts.includes(a)) {
        a.hp -= load;
        if (a.hp <= 0) {
          n.parts.splice(n.parts.indexOf(a), 1);
          detach(a, p, dir, load);
        } else {
          a.shade = 0.47 + 0.53 * Math.min(1, a.hp / n.hp);
          if (a.bin) view.paint(a);
        }
        continue;
      }
      for (const part of [...n.parts]) {
        const force = energy * Math.max(0, 1 - distanceToPart(part, p) / reach) ** 1.35;
        part.hp -= force;
        if (part.hp <= 0) {
          n.parts.splice(n.parts.indexOf(part), 1);
          detach(part, p, dir, force);
        }
      }
    }
    for (const n of new Set(candidates.map(({ a }) => a.n))) {
      // Islands that no longer share an edge with the original boundary fall free.
      if (n.parts[0]?.cell) {
        const supported = new Set(n.parts.filter((a) => a.cell.boundary));
        for (const t of supported)
          for (const a of n.parts) if (t.cell.neighbors.has(a.cell)) supported.add(a);
        for (const a of supported) if (!a.col) add(a);
        for (const a of n.parts) if (!supported.has(a)) detach(a, p, dir, energy * 0.2);
        n.parts = [...supported];
      }
      n.ratio = n.parts.reduce((sum, a) => sum + a.mass * (0.6 + 0.4 * Math.min(1, a.hp / n.hp)), 0) / n.mass;
    }
    if (!candidates.length) return;
    if (!secondary && kind && kind !== 'dust' && energy >= 100) {
      // Attach to the edge of the hole so flames move with the broken floor.
      const anchor = candidates.find(({ a }) => a.col && a.n.parts.includes(a) && a.n.type !== 'glass')?.a;
      const seat = anchor ? anchor.p.clone().lerp(p, 0.28) : V(p.x, 0.21, p.z);
      if (anchor) seat.addScaledVector(dir, -0.34);
      fx.ignite(seat, Math.min(1.72, 0.92 + energy / 720), anchor);
    }
    b.hit = { p, dir, energy };
    schedule(b);
  }
  const orientation = new T.Quaternion();
  function syncPose(g, draw) {
    const pos = g.rb.translation();
    orientation.copy(g.rb.rotation());
    for (const a of g.parts) {
      a.p.copy(a.local).applyQuaternion(orientation).add(pos);
      a.q.multiplyQuaternions(orientation, a.orient);
      if (draw) {
        view.paint(a, false);
        updateDetails(a);
      }
    }
  }
  function update(dt) {
    fx.update(dt);
    fractureBudget = 10 - cfg.loadTier * 2;
    // Spread queued releases across frames while keeping the fixed physics step.
    partBudget = 230 - cfg.loadTier * 45;
    if (!lookup.size && !queue.length) return;
    clock = Math.min(clock + dt, 2 / 60);
    const start = performance.now();
    while (clock >= 1 / 60) {
      clock -= 1 / 60;
      physicsStep();
      // Keep the remaining step in the accumulator instead of doubling
      // an already expensive contact solve on the same display frame.
      if (performance.now() - start > 9 - cfg.loadTier) break;
    }
    for (const g of dynamic) if (!g.rb.isSleeping() || !g.rest) syncPose(g, true);
    view.lod(camera);
  }
  reset();
  // Open an entrance when the player approaches it. Keep untouched towers
  // coarse, and unpack the next storey before the player reaches its landing.
  function approach(p, open = true) {
    for (const o of owners) {
      const dx = Math.abs(p.x - o.x),
        dz = Math.abs(p.z - o.z);
      if (dx > 18 || dz > 19 || !o.parts) continue;
      const w = o.walls[0];
      let b = active.get(o);
      if (open && !b && p.y < 2.6 && dx < 3.4 && Math.abs(dz - w.depth / 2) < 4.2) b = activate(o);
      if (!b || b.gone || dx > w.width / 2 + 1 || dz > w.depth / 2 + 4.2) continue;
      if (!open) return b;
      for (const l of b.levels)
        if (p.y >= l.bottom - 0.5 && p.y < l.top) {
          expand(l);
          if (dx < 2 && dz < 5 && p.y + 2.6 > l.top) {
            const next = b.levels[l.slabs[0].l + 1];
            if (next) expand(next);
          }
        }
      return b;
    }
  }
  function stepHeight(p) {
    const ray = trace(V(p.x, p.y + 0.52, p.z), V(0, -1, 0), 0.53);
    return ray?.normal.y > 0.6 ? Math.max(0, ray.p.y - p.y) : 0;
  }
  // 相机扫球与原有点检测使用同一组实体，忽略空中碎片。
  function cameraObstacle(c) {
    const a = lookup.get(c.handle);
    return !!a && a.n.type !== 'foundation' &&
      !(a.group && dynamic.has(a.group) && !a.group.structural);
  }
  const cameraBall = new R.Ball(0.24);
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  function cameraLimit(origin, direction, length) {
    if (!lookup.size) return length;
    const hit = world.castShape(origin, identity, direction, cameraBall, 0, length, true,
      undefined, undefined, undefined, undefined, cameraObstacle);
    return hit?.time_of_impact ?? length;
  }
  function blocked(p, r, body = true) {
    if (!lookup.size) return false;
    const radius = Math.max(0.025, r);
    const pos = V().copy(p);
    // The downward probe resolves steps up to 52 cm. Keep the horizontal
    // sweep above this band, including when the toe reaches rubble before
    // the centre ray does. The head remains at the same height.
    if (body) pos.y += 1.205;
    const shape = body ? new R.Capsule(0.235, Math.min(0.45, radius)) : new R.Ball(radius);
    return !!world.intersectionWithShape(
      pos,
      { x: 0, y: 0, z: 0, w: 1 },
      shape,
      undefined,
      undefined,
      undefined,
      undefined,
      body ? (c) => {
        const a = lookup.get(c.handle);
        if (body && a?.n.type === 'stair' && !a.group) {
          const top = a.p.y - ((p.z - a.p.z) * a.s.y) / a.s.z;
          if (p.y >= top - 0.12) return false;
        }
        return !!a && a.n.type !== 'foundation';
      } : cameraObstacle,
    );
  }
  function floor(p) {
    if (!lookup.size) return 0;
    const base = p.clone();
    base.y += 0.22;
    const hit = trace(base, V(0, -1, 0), Math.max(0.01, base.y + 0.2));
    return hit && hit.distance > 0 && hit.normal.y > 0.3 ? Math.max(0, hit.p.y) : 0;
  }
  // A round hitting rubble or paving still transmits pressure into nearby
  // exposed supports. Do not wake every tower or create a second blast.
  function splash(p, dir, energy, radius) {
    for (const [o, b] of active) {
      if (b.gone) continue;
      const w = o.walls[0];
      if (Math.abs(p.x - o.x) > w.width / 2 + radius || Math.abs(p.z - o.z) > w.depth / 2 + radius) continue;
      damage(o, p, dir, energy * 0.72 * cfg.energy, radius * cfg.radius, false, null);
    }
  }
  function hit(surface, energy, radius, kind) {
    const { object, part, p, normal } = surface,
      dir = surface.dir || normal.clone().negate();
    if (part?.group) {
      shatter(part, p, dir, energy * cfg.energy);
      splash(p, dir, energy, radius);
      fx.burst(p, dir, energy, kind);
    } else damage(object, p, dir, energy * cfg.energy, radius * cfg.radius, false, kind);
  }
  function recheck() {
    for (const b of active.values()) schedule(b);
  }
  async function warmup(renderer, sections = []) {
    const o = { id: -1, x: 0, z: 0, walls: [{ width: 21, depth: 21, height: 3.5, bottom: 0 }] };
    const b = building(o);
    const cell = cellGeometry(T, partition(9, 1)[0]);
    for (const type of ['steel', 'glass', 'slab', 'post', 'beam']) {
      const n = b.nodes.find((n) => n.type === type);
      n.owner = o;
      const a = n.parts[0];
      view.add(a);
      if (type === 'steel') view.add({ ...a, bent: true });
      else view.add({ ...a, cell });
    }
    for (const type of ['stair', 'lamp', 'table']) {
      const a = b.levels[0].slabs[0].parts[0];
      view.add({ ...a, n: { type, owner: o }, s: V(1, 1, 1) });
    }
    for (const custom of sections)
      view.add({
        custom,
        n: { owner: o, type: 'steel' },
        p: V(),
        s: custom.size,
        q: new T.Quaternion(),
        color: 0xffffff,
      });
    fx.burst(V(), V(), 80);
    fx.update(0);
    // Initialise the WASM broad phase, hull contacts and CCD before accepting
    // input. Temporary bodies live outside the playable area and are removed.
    const test = [];
    for (let i = 0; i < 8; i++) {
      const rb = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(610 + i, ground + 0.09, 0)
          .setCcdEnabled(true),
      );
      world.createCollider(
        shape({ s: V(1, 1, 0.2), mass: 40, cell })
          .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
          .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS),
        rb,
      );
      test.push(rb);
    }
    world.step(events);
    world.step(events);
    for (const rb of test) world.removeRigidBody(rb);
    events.clear();
    const preview = camera.clone();
    preview.position.set(0, 6, 22);
    preview.lookAt(0, 2, 0);
    view.lod(preview);
    await renderer.compileAsync(scene, preview);
    // The HDR pass uses a different shader variant from the default framebuffer.
    const previous = renderer.getRenderTarget();
    const rt = new T.WebGLRenderTarget(32, 32, {
      type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    });
    renderer.setRenderTarget(rt);
    renderer.render(scene, preview);
    renderer.setRenderTarget(previous);
    renderer.shadowMap.needsUpdate = true;
    rt.dispose();
    view.reset();
    cell.geo.dispose();
    fx.reset();
  }
  return {
    warmup,
    addStreetPart: add,
    detachStreetPart: detach,
    recheck,
    hit,
    approach,
    stepHeight,
    splash,
    blocked,
    cameraLimit,
    floor,
    fx,
    ruins,
    shatter,
    queue,
    activate,
    damage,
    trace,
    update,
    reset,
    cfg,
    metrics,
    active,
    dynamic,
    get world() {
      return world;
    },
  };
}
