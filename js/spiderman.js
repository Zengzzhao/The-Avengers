// 蜘蛛侠完整骨骼角色系统：充分利用 GLB 全部 17 段动作 + 腰腹中心翻转 + 世界空间手臂 IK
// + 锐利装甲刃状钢铁蜘蛛机械腿 + 蜘蛛感应光环 + 高速残影拖尾。
function createSpiderManRig({ T, asset, extraAnimations = [], environment, sceneRoot, parent, glow }) {
  const root = new T.Group();
  root.visible = false;
  parent.add(root);

  // 蜘蛛感应头顶金色警觉光环
  const senseCanvas = document.createElement('canvas');
  senseCanvas.width = 128;
  senseCanvas.height = 128;
  const sc = senseCanvas.getContext('2d');
  sc.translate(64, 64);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const grad = sc.createLinearGradient(Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * 60, Math.sin(a) * 60);
    grad.addColorStop(0, 'rgba(255,220,90,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sc.strokeStyle = grad;
    sc.lineWidth = i % 2 === 0 ? 5.5 : 3.2;
    sc.beginPath();
    sc.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
    sc.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
    sc.stroke();
  }
  sc.strokeStyle = 'rgba(255,244,180,0.88)';
  sc.lineWidth = 2.6;
  sc.beginPath();
  sc.arc(0, 0, 26, 0, Math.PI * 2);
  sc.stroke();
  const senseTex = new T.CanvasTexture(senseCanvas);
  const senseMat = new T.MeshBasicMaterial({
    map: senseTex, transparent: true, opacity: 0.9, side: T.DoubleSide,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  });
  const senseRing = new T.Mesh(new T.PlaneGeometry(1.18, 1.18), senseMat);
  senseRing.visible = false;
  sceneRoot.add(senseRing);

  // 高速残影池（人形轮廓合并几何体 + 冲击气环，告别单调小胶囊！）
  const ghostParts = [];
  const gpHead = new T.SphereGeometry(0.18, 8, 6); gpHead.translate(0, 1.88, 0); ghostParts.push(gpHead);
  const gpTorso = new T.BoxGeometry(0.46, 0.62, 0.26); gpTorso.translate(0, 1.38, 0); ghostParts.push(gpTorso);
  const gpPelvis = new T.BoxGeometry(0.38, 0.24, 0.24); gpPelvis.translate(0, 0.98, 0); ghostParts.push(gpPelvis);
  for (const s of [-1, 1]) {
    const arm = new T.BoxGeometry(0.14, 0.62, 0.14); arm.rotateZ(s * 0.28); arm.rotateX(-0.35); arm.translate(s * 0.34, 1.36, -0.06); ghostParts.push(arm);
    const leg = new T.BoxGeometry(0.16, 0.86, 0.17); leg.rotateX(s > 0 ? 0.34 : -0.28); leg.translate(s * 0.15, 0.52, s > 0 ? 0.08 : -0.08); ghostParts.push(leg);
  }
  const ghostGeo = T.mergeGeometries ? T.mergeGeometries(ghostParts) : new T.CapsuleGeometry(0.3, 1.1, 5, 10);
  const ghostCount = 12;
  const ghosts = Array.from({ length: ghostCount }, () => {
    const mat = new T.MeshBasicMaterial({
      color: 0xff4757, transparent: true, opacity: 0,
      depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
    });
    const m = new T.Mesh(ghostGeo, mat);
    m.visible = false;
    sceneRoot.add(m);
    return { m, mat, life: 0, dur: 0.42 };
  });
  let ghostCursor = 0;

  // 破空音爆气环池（闪避 / 飞跃 / 飞踹 / 爆发瞬间在起点炸开！）
  const ringGeo = new T.RingGeometry(0.58, 1.0, 28);
  const sonicRings = Array.from({ length: 6 }, () => {
    const mat = new T.MeshBasicMaterial({
      color: 0xe6f7ff, transparent: true, opacity: 0,
      side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
    });
    const m = new T.Mesh(ringGeo, mat);
    m.visible = false;
    sceneRoot.add(m);
    return { m, mat, life: 0, dur: 0.32, startS: 0.45, endS: 3.4 };
  });
  let ringCursor = 0;
  function spawnSonicRing(pos, dir, colorHex = 0xdff6ff, endScale = 3.2, duration = 0.3) {
    const r = sonicRings[ringCursor];
    ringCursor = (ringCursor + 1) % sonicRings.length;
    r.m.position.copy(pos);
    const d = dir && dir.lengthSq() > 0.001 ? dir.clone().normalize() : new T.Vector3(0, 0, 1);
    r.m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d);
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0.9;
    r.startS = 0.42;
    r.endS = endScale;
    r.life = r.dur = duration;
    r.m.scale.setScalar(r.startS);
    r.m.visible = true;
  }

  function spawnAfterimage(colorHex = 0xff4757, duration = 0.42, pitch = 0, bank = 0) {
    const g = ghosts[ghostCursor];
    ghostCursor = (ghostCursor + 1) % ghostCount;
    g.m.position.copy(parent.position);
    g.m.rotation.set(pitch, parent.rotation.y, bank, 'YXZ');
    g.mat.color.setHex(colorHex);
    g.mat.opacity = 0.72;
    g.m.scale.setScalar(1.03);
    g.life = g.dur = duration;
    g.m.visible = true;
  }

  function updateGhosts(dt) {
    for (const g of ghosts) {
      if (g.life <= 0) continue;
      g.life = Math.max(0, g.life - dt);
      if (g.life <= 0) { g.m.visible = false; continue; }
      const k = g.life / g.dur;
      g.mat.opacity = 0.68 * k * k;
      g.m.scale.setScalar(0.98 + 0.14 * (1 - k));
    }
    for (const r of sonicRings) {
      if (r.life <= 0) continue;
      r.life = Math.max(0, r.life - dt);
      if (r.life <= 0) { r.m.visible = false; continue; }
      const t = 1 - r.life / r.dur;
      const ease = 1 - Math.pow(1 - t, 2.5);
      r.m.scale.setScalar(r.startS + (r.endS - r.startS) * ease);
      r.mat.opacity = 0.88 * (1 - t);
    }
  }

  const tmpV = new T.Vector3();

  // 回退程序化模型（GLB 未加载成功时自动使用）
  if (!asset || !asset.scene) {
    const redMat = new T.MeshStandardMaterial({ color: 0xc91c2b, metalness: 0.25, roughness: 0.42, envMap: environment });
    const blueMat = new T.MeshStandardMaterial({ color: 0x16397a, metalness: 0.22, roughness: 0.48, envMap: environment });
    const body = new T.Group();
    const torso = new T.Mesh(new T.CapsuleGeometry(0.28, 0.62, 6, 12), redMat);
    torso.position.y = 1.32;
    const head = new T.Mesh(new T.SphereGeometry(0.2, 14, 12), redMat);
    head.position.y = 1.92;
    body.add(torso, head);
    const lHand = new T.Object3D(); lHand.position.set(-0.42, 1.25, 0.2);
    const rHand = new T.Object3D(); rHand.position.set(0.42, 1.25, 0.2);
    body.add(lHand, rHand);
    root.add(body);
    return {
      root, fallback: true, senseRing, actions: [],
      setVisible(v) { root.visible = v; if (!v) senseRing.visible = false; },
      setIronLegs() {},
      setSense(on, camera, time) {
        senseRing.visible = on;
        if (!on) return;
        senseRing.position.copy(parent.position).add(new T.Vector3(0, 2.02, 0));
        if (camera) senseRing.lookAt(camera.position);
        senseRing.scale.setScalar(1 + 0.14 * Math.sin(time * 26));
      },
      getHandWorld(side, out = new T.Vector3()) {
        return (side ? rHand : lHand).getWorldPosition(out);
      },
      getHeadWorld(out = new T.Vector3()) {
        return out.copy(parent.position).add(new T.Vector3(0, 1.98, 0));
      },
      getChestWorld(out = new T.Vector3()) {
        return out.copy(parent.position).add(new T.Vector3(0, 1.48, 0));
      },
      getLegTipWorld(idx, out = new T.Vector3()) {
        return out.copy(parent.position).add(new T.Vector3(0, 1.8, 0));
      },
      playAction() {}, playCombo() {}, triggerFlip() {}, enterCrouch() {}, triggerDodgeTilt() {}, triggerStrikeKick() {}, triggerLegStrike() {},
      spawnAfterimage, spawnSonicRing() {},
      update(dt) { updateGhosts(dt); }
    };
  }

  const model = asset.scene;
  const suitMeshes = [];
  const ironLegMeshes = [];
  const hideNames = new Set(['manhole', 'spider_wp003', 'spider_wp02', 'Object_149', 'Object_157', 'Object_159']);

  model.traverse(o => {
    if (!o.isMesh) return;
    if (hideNames.has(o.name) || hideNames.has(o.parent?.name)) {
      o.visible = false;
      return;
    }
    const isIronLeg = o.name === 'hero_spiderman01_s08_wp' || o.name.includes('wp') || o.material?.name?.includes('wp');
    if (isIronLeg) {
      o.visible = false;
      ironLegMeshes.push(o);
    } else {
      suitMeshes.push(o);
    }
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (environment) m.envMap = environment;
      if (isIronLeg) {
        m.envMapIntensity = 2.4;
        m.metalness = 0.96;
        m.roughness = 0.16;
        if (m.emissive) {
          m.emissive.setHex(0xd48b14);
          m.emissiveIntensity = 0.48;
        }
      } else {
        m.envMapIntensity = 1.48;
        if (typeof m.roughness === 'number') m.roughness = Math.min(0.52, Math.max(0.22, m.roughness * 0.76));
        if (m.color) m.color.multiplyScalar(1.16);
      }
      m.needsUpdate = true;
    }
  });

  // 中心翻转枢轴（y = 1.08），确保空翻/落地翻滚绕腰腹中心旋转
  const flipPivot = new T.Group();
  flipPivot.position.set(0, 1.08, 0);
  root.add(flipPivot);
  model.position.y -= 1.08;
  flipPivot.add(model);
  root.updateMatrixWorld(true);

  const mixer = new T.AnimationMixer(model);
  const actions = {};
  const stripFull = new Set(['idle', 'skill01', 'skill02', 'skill03', 'skill04', 'skill05-01', 'skill05-02', 'skill05-03', 'skill06', 'die']);

  function sanitizeClip(clip, shortName) {
    const tracks = [];
    for (const tr of clip.tracks) {
      if (tr.name.includes('Bip001_03.position') && stripFull.has(shortName)) {
        const vals = tr.values;
        if (vals.length >= 3) {
          const x0 = vals[0], y0 = Math.max(0.75, Math.min(1.05, vals[1])), z0 = vals[2];
          const cleaned = new Float32Array(vals.length);
          for (let i = 0; i < vals.length; i += 3) {
            cleaned[i] = x0;
            cleaned[i + 1] = y0 + Math.max(-0.08, Math.min(0.08, vals[i + 1] - vals[1]));
            cleaned[i + 2] = z0;
          }
          tracks.push(new T.VectorKeyframeTrack(tr.name, tr.times, cleaned));
          continue;
        }
      }
      if (tr.name.includes('manhole')) continue;
      tracks.push(tr);
    }
    return new T.AnimationClip(shortName, clip.duration, tracks);
  }

  for (const raw of asset.animations || []) {
    const short = raw.name.includes('@') ? raw.name.split('@').pop().split('|')[0] : raw.name;
    if (short.endsWith('_cam')) continue;
    const clean = sanitizeClip(raw, short);
    actions[short] = mixer.clipAction(clean);
  }
  // 额外挂载外部 Mixamo 动作 GLB：Three.js GLTFLoader 会把骨骼名中的空格替换为 '_'，必须先归一化再过滤，
  // 且只保留人形 Bip001 骨骼的 .quaternion 旋转轨道，彻底杜绝缩放/位移污染！
  const normBone = s => s.replace(/\s+/g, '_');
  const allowedMxBones = new Set([
    'Bip001_03',
    'Bip001 Pelvis_04','Bip001 Spine_013','Bip001 Spine1_016','Bip001 Neck_042','Bip001 Head_043',
    'Bip001 L Clavicle_017','Bip001 L UpperArm_018','Bip001 L Forearm_019','Bip001 L Hand_020',
    'Bip001 R Clavicle_044','Bip001 R UpperArm_045','Bip001 R Forearm_046','Bip001 R Hand_047',
    'Bip001 L Thigh_05','Bip001 L Calf_06','Bip001 L Foot_07','Bip001 L Toe0_08',
    'Bip001 R Thigh_09','Bip001 R Calf_010','Bip001 R Foot_011','Bip001 R Toe0_012'
  ].map(normBone));
  const clipDurations = {};
  const loadedMxClips = [];
  for (const raw of extraAnimations || []) {
    const short = raw.name.includes('@') ? raw.name.split('@').pop().split('|')[0] : raw.name;
    const tracks = raw.tracks.filter(tr => {
      if (!tr.name.endsWith('.quaternion')) return false;
      const node = normBone(tr.name.slice(0, tr.name.lastIndexOf('.')));
      return allowedMxBones.has(node);
    });
    if (tracks.length > 0) {
      const clip = new T.AnimationClip(short, raw.duration, tracks);
      clipDurations[short] = clip.duration;
      actions[short] = mixer.clipAction(clip);
      loadedMxClips.push(`${short}(${tracks.length},${clip.duration.toFixed(2)}s)`);
    }
  }
  if (loadedMxClips.length) {
    console.info('[SpiderMan] 已加载 Mixamo 动作:', loadedMxClips.join(', '));
  } else if (extraAnimations && extraAnimations.length) {
    console.warn('[SpiderMan] Mixamo 动作轨道未能匹配骨骼!', extraAnimations.map(c => c.name));
  }

  // 先采样 wait 姿势，更新整个 root 矩阵链后精确缩放至 2.16m 并贴合地面 y=0
  if (actions.wait) {
    actions.wait.reset().play();
    mixer.update(0.05);
  }
  root.updateMatrixWorld(true);
  const box = new T.Box3();
  for (const m of suitMeshes) {
    const mb = new T.Box3().setFromObject(m);
    if (isFinite(mb.min.y)) box.union(mb);
  }
  const size = box.getSize(new T.Vector3());
  const center = box.getCenter(new T.Vector3());
  const s = size.y > 0.01 ? 2.16 / size.y : 1;
  model.scale.multiplyScalar(s);
  root.updateMatrixWorld(true);

  box.makeEmpty();
  for (const m of suitMeshes) {
    const mb = new T.Box3().setFromObject(m);
    if (isFinite(mb.min.y)) box.union(mb);
  }
  box.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
  root.updateMatrixWorld(true);

  // 关键骨骼节点（兼容 GLTFLoader 把空格替换为 '_' 的命名）
  const getBone = name => model.getObjectByName(name) || model.getObjectByName(normBone(name));
  const bipRoot = getBone('Bip001_03');
  const bipRestPos = bipRoot ? bipRoot.position.clone() : null;
  const lHand = getBone('Bip001 L Hand_020');
  const rHand = getBone('Bip001 R Hand_047');
  const lUpperArm = getBone('Bip001 L UpperArm_018');
  const lForearm = getBone('Bip001 L Forearm_019');
  const rUpperArm = getBone('Bip001 R UpperArm_045');
  const rForearm = getBone('Bip001 R Forearm_046');
  const headBone = getBone('Bip001 Head_043');
  const spineBone = getBone('Bip001 Spine1_016');
  const lThigh = getBone('Bip001 L Thigh_05');
  const lCalf = getBone('Bip001 L Calf_06');
  const rThigh = getBone('Bip001 R Thigh_09');
  const rCalf = getBone('Bip001 R Calf_010');
  const lFoot = getBone('Bip001 L Foot_07');
  const rFoot = getBone('Bip001 R Foot_011');
  const lToe = getBone('Bip001 L Toe0_08');
  const rToe = getBone('Bip001 R Toe0_012');
  const footBones = [lFoot, rFoot, lToe, rToe].filter(Boolean);
  const spiderBodyBone = getBone('spider body bone_084');
  const legTipNames = [
    'spider leg L Bone005_089', 'spider leg L Bone010_094',
    'spider leg R Bone005_099', 'spider leg R Bone010_0104'
  ];
  const legTipBones = legTipNames.map(getBone).filter(Boolean);
  const legGlows = legTipBones.map(bone => {
    const g = glow(bone, 0xffd166, 0, 0, 0, 0.38, 0.38, 0.9);
    g.visible = false;
    return g;
  });
  const wristGlows = [];
  for (const h of [lHand, rHand]) {
    if (h) {
      const wg = glow(h, 0xdcf4ff, 0, 0, 0, 0.24, 0.24, 0.48);
      wg.visible = false;
      wristGlows.push(wg);
    }
  }

  // 重做锐利多面体装甲刃状钢铁蜘蛛机械腿（彻底告别黄圆柱+红圆球玩具感！）
  const dramaticLegs = new T.Group();
  dramaticLegs.visible = false;
  const bladeGold = new T.MeshStandardMaterial({
    color: 0xf4c152, metalness: 0.96, roughness: 0.14,
    emissive: 0xb56d0c, emissiveIntensity: 0.38, envMap: environment
  });
  const armorDark = new T.MeshStandardMaterial({
    color: 0x2a1016, metalness: 0.88, roughness: 0.24,
    emissive: 0x1a0508, emissiveIntensity: 0.2, envMap: environment
  });
  const seamGlow = new T.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false });
  const armorRed = new T.MeshStandardMaterial({
    color: 0x9b1222, metalness: 0.86, roughness: 0.22,
    emissive: 0x45050d, emissiveIntensity: 0.28, envMap: environment
  });

  function addFacetedBlade(parentObj, a, b, rA, rB, mat, seam = true) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const midPt = a.clone().add(b).multiplyScalar(0.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    // 4 棱扁平装甲刃截面
    const seg = new T.Mesh(new T.CylinderGeometry(rB, rA, len, 4), mat);
    seg.position.copy(midPt);
    seg.quaternion.copy(q);
    seg.scale.set(1.25, 1, 0.58);
    seg.castShadow = false;
    parentObj.add(seg);
    if (seam) {
      const strip = new T.Mesh(new T.BoxGeometry(rB * 0.42, len * 0.78, rA * 1.15), seamGlow);
      strip.position.copy(midPt);
      strip.quaternion.copy(q);
      parentObj.add(strip);
    }
    return seg;
  }
  function addKnuckle(parentObj, p, scale) {
    const k = new T.Mesh(new T.OctahedronGeometry(scale, 1), armorDark);
    k.position.copy(p);
    k.scale.set(1.1, 0.85, 1.0);
    parentObj.add(k);
    const ring = new T.Mesh(new T.TorusGeometry(scale * 0.78, scale * 0.14, 6, 10), armorRed);
    ring.position.copy(p);
    ring.rotation.y = Math.PI / 2;
    parentObj.add(ring);
  }

  // 背部紧凑装甲底座 + 六边形能量核
  const backPack = new T.Mesh(new T.CylinderGeometry(0.16, 0.20, 0.11, 6), armorDark);
  backPack.rotation.x = Math.PI / 2;
  backPack.position.set(0, 1.54, -0.17);
  dramaticLegs.add(backPack);
  const backTrim = new T.Mesh(new T.TorusGeometry(0.13, 0.018, 6, 6), bladeGold);
  backTrim.position.set(0, 1.54, -0.22);
  dramaticLegs.add(backTrim);
  const backCore = new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 0.04, 6), seamGlow);
  backCore.rotation.x = Math.PI / 2;
  backCore.position.set(0, 1.54, -0.225);
  dramaticLegs.add(backCore);

  const dPincers = [];
  const legStrikeTimers = [0, 0, 0, 0];
  for (const [s, tier] of [[-1, 0], [-1, 1], [1, 0], [1, 1]]) {
    const piv = new T.Group();
    piv.position.set(s * 0.11, 1.62 - tier * 0.15, -0.19);
    const p1 = new T.Vector3(s * (tier ? 0.62 : 0.52), tier ? 0.14 : 0.68, -0.22);
    const p2 = new T.Vector3(s * (tier ? 1.08 : 0.96), tier ? 0.04 : 0.76, 0.22);
    const tipPos = new T.Vector3(s * (tier ? 1.28 : 1.12), tier ? -0.20 : 0.48, 0.78);

    addKnuckle(piv, new T.Vector3(0, 0, 0), 0.062);
    addFacetedBlade(piv, new T.Vector3(0, 0, 0), p1, 0.068, 0.054, armorRed, false);
    addKnuckle(piv, p1, 0.072);
    addFacetedBlade(piv, p1, p2, 0.056, 0.042, bladeGold, true);
    addKnuckle(piv, p2, 0.05);
    addFacetedBlade(piv, p2, tipPos, 0.040, 0.008, bladeGold, true);

    const tip = new T.Object3D();
    tip.position.copy(tipPos);
    glow(tip, 0xffdc78, 0, 0, 0, 0.34, 0.34, 0.95);
    piv.add(tip);
    dramaticLegs.add(piv);
    dPincers.push({ piv, tip, tier, s });
  }
  dramaticLegs.position.y = -1.08;
  flipPivot.add(dramaticLegs);

  let currentClip = 'wait';
  let currentAction = actions.wait || null;
  let actionLock = 0;
  let ironLegsOn = false;
  let ironLegLerp = 0;
  let legAnimTime = 0;
  let flipTimer = 0, flipDuration = 0.52, flipDir = 1;
  let dodgeTiltTimer = 0, dodgeTiltDir = 1, dodgeBack = 0;
  let strikeKickTimer = 0;
  let basePitch = 0, smoothBank = 0;
  let swingArmBlend = 0, zipArmBlend = 0, perchBlend = 0, climbPhase = 0, groundDrop = 0, swingArcPhase = 0.25;
  let comboIdx = 0;
  const alignV = new T.Vector3();
  const isFlipClip = n => n === 'mx-front-flip' || n === 'mx-backflip';
  const comboClips = ['atk-01', 'atk-02', 'skill05-01', 'skill05-02', 'skill05-03'];

  const ikA = new T.Vector3(), ikB = new T.Vector3(), ikWant = new T.Vector3(), ikCur = new T.Vector3();
  const ikDelta = new T.Quaternion(), ikQWorld = new T.Quaternion(), ikQParent = new T.Quaternion(), ikQTarget = new T.Quaternion();

  function aimBoneTowards(bone, childBone, targetWorld, weight) {
    if (!bone || !childBone || !bone.parent || weight <= 0.01) return;
    bone.updateWorldMatrix(true, false);
    childBone.updateWorldMatrix(true, false);
    bone.getWorldPosition(ikA);
    childBone.getWorldPosition(ikB);
    ikCur.subVectors(ikB, ikA);
    if (ikCur.lengthSq() < 1e-6) return;
    ikCur.normalize();
    ikWant.subVectors(targetWorld, ikA);
    if (ikWant.lengthSq() < 1e-6) return;
    ikWant.normalize();
    ikDelta.setFromUnitVectors(ikCur, ikWant);
    bone.getWorldQuaternion(ikQWorld);
    bone.parent.getWorldQuaternion(ikQParent);
    ikQTarget.copy(ikDelta).multiply(ikQWorld);
    ikQParent.invert().multiply(ikQTarget);
    bone.quaternion.slerp(ikQParent, Math.min(1, weight));
    bone.updateMatrixWorld(true);
  }

  function switchClip(name, { loop = true, loopMode = null, speed = 1, fade = 0.14, lock = 0 } = {}) {
    const next = actions[name];
    if (!next) return;
    if (currentClip === name && !lock) {
      next.timeScale = speed;
      return;
    }
    if (currentAction && currentAction !== next) currentAction.fadeOut(fade);
    next.reset();
    next.paused = false;
    const mode = loopMode !== null ? loopMode : (loop ? T.LoopRepeat : T.LoopOnce);
    next.setLoop(mode, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.timeScale = speed;
    next.fadeIn(fade).play();
    currentAction = next;
    currentClip = name;
    if (lock > 0) actionLock = lock;
  }

  if (actions.wait) {
    actions.wait.reset().play();
    currentClip = 'wait';
    currentAction = actions.wait;
  }

  function setIronLegs(enabled) {
    ironLegsOn = !!enabled;
    dramaticLegs.visible = ironLegsOn || ironLegLerp > 0.04;
    for (const o of ironLegMeshes) o.visible = ironLegsOn || ironLegLerp > 0.04;
    for (const g of legGlows) g.visible = ironLegsOn;
    for (const wg of wristGlows) {
      wg.visible = ironLegsOn;
      wg.material.color.setHex(ironLegsOn ? 0xffc857 : 0xdcf4ff);
    }
  }

  return {
    root, fallback: false, senseRing,
    actions: Object.keys(actions),
    setVisible(v) { root.visible = v; if (!v) senseRing.visible = false; },
    setIronLegs,
    spawnAfterimage,
    spawnSonicRing,
    getLegTipWorld(idx, out = new T.Vector3()) {
      const p = dPincers[idx % dPincers.length];
      if (p) return p.tip.getWorldPosition(out);
      return out.copy(parent.position).add(new T.Vector3(0, 1.8, 0));
    },
    setSense(on, camera, time) {
      senseRing.visible = on;
      if (!on) return;
      if (headBone) headBone.getWorldPosition(tmpV);
      else tmpV.copy(parent.position).add(new T.Vector3(0, 1.98, 0));
      senseRing.position.copy(tmpV).add(new T.Vector3(0, 0.14, 0));
      if (camera) senseRing.lookAt(camera.position);
      senseRing.scale.setScalar(1 + 0.16 * Math.sin(time * 28));
      senseMat.opacity = 0.72 + 0.25 * Math.sin(time * 32);
    },
    getHandWorld(side, out = new T.Vector3()) {
      const bone = side ? rHand : lHand;
      if (bone) return bone.getWorldPosition(out);
      return out.copy(parent.position).add(new T.Vector3(side ? 0.35 : -0.35, 1.4, 0.2));
    },
    getHeadWorld(out = new T.Vector3()) {
      if (headBone) return headBone.getWorldPosition(out);
      return out.copy(parent.position).add(new T.Vector3(0, 1.98, 0));
    },
    getChestWorld(out = new T.Vector3()) {
      if (spineBone) return spineBone.getWorldPosition(out);
      return out.copy(parent.position).add(new T.Vector3(0, 1.46, 0));
    },
    playAction(name, { loop = false, speed = 1.25, fade = 0.08, lock = 0.35 } = {}) {
      if (actions[name]) switchClip(name, { loop, speed, fade, lock });
    },
    playCombo() {
      // 不再每 0.15s 硬打断全身动作导致鬼畜：等待当前攻击段播完再平滑接下一段！
      if (actionLock > 0.04) return;
      const clip = comboClips[comboIdx % comboClips.length];
      comboIdx = (comboIdx + 1) % comboClips.length;
      if (actions[clip]) switchClip(clip, { loop: false, speed: 1.22, fade: 0.09, lock: 0.34 });
    },
    triggerLegStrike(idx = 0) {
      legStrikeTimers[idx % 4] = 0.34;
    },
    triggerFlip(dir = 1, duration = 0.56) {
      // 只截取 Mixamo 空翻的“腾空旋转”区间（Blender 实测头部俯仰角穿过 ±180° 的帧段），
      // 不再播放原地下蹲起跳/落地部分；并且锁定时长 = 实际播放时长，不会半路被截断成怪异混合姿势。
      const win = dir < 0
        ? (actions['mx-backflip'] ? ['mx-backflip', 14 / 30, 43 / 30] : null)
        : (actions['mx-front-flip'] ? ['mx-front-flip', 16 / 30, 43 / 30] : null);
      if (win) {
        flipTimer = 0;
        const [clip, t0, t1] = win;
        const d = Math.max(0.36, duration);
        switchClip(clip, { loop: false, speed: (t1 - t0) / d, fade: 0.07, lock: d });
        if (currentAction) currentAction.time = t0;
        return;
      }
      flipDir = dir >= 0 ? 1 : -1;
      flipDuration = Math.max(0.28, duration);
      flipTimer = flipDuration;
    },
    enterCrouch() {
      // 直接稳稳蹲下，不播放带空翻的落地滚翻片段！
      actionLock = 0;
      flipTimer = 0;
      if (actions['mx-crouch']) {
        switchClip('mx-crouch', { loop: true, speed: 0.95, fade: 0.14 });
      }
    },
    triggerLanding() {
      if (actions['mx-swing-land']) {
        switchClip('mx-swing-land', { loop: false, speed: 1.85, fade: 0.08, lock: 0.76 });
      }
    },
    triggerDodgeTilt(sideDir = 1, back = 0) {
      dodgeTiltDir = sideDir;
      dodgeBack = back;
      dodgeTiltTimer = 0.34;
    },
    triggerStrikeKick(duration = 0.42) {
      strikeKickTimer = duration;
      if (actions['mx-flip-kick']) switchClip('mx-flip-kick', { loop: false, speed: 2.35, fade: 0.06, lock: Math.max(duration, 0.48) });
      else if (actions.skill02) switchClip('skill02', { loop: false, speed: 1.6, fade: 0.06, lock: duration });
    },
    update(dt, state) {
      const {
        menu = false, moving = false, fast = false,
        swinging = false, zipping = false, strikeZip = false, diving = false,
        wallRun = false, firing = false, airborne = false, dead = false, perching = false,
        speedRatio = 1, swingSide = 1, swingAnchor = null, zipTarget = null,
        velY = 0, bank = 0, horizSpeed = 0, climbSpeed = 0
      } = state;

      updateGhosts(dt);

      legAnimTime += dt;
      const targetLeg = ironLegsOn ? 1 : 0;
      ironLegLerp = T.MathUtils.damp(ironLegLerp, targetLeg, 10, dt);
      const showLegs = ironLegLerp > 0.04;
      dramaticLegs.visible = showLegs;
      dramaticLegs.scale.setScalar(Math.max(0.01, ironLegLerp));
      if (showLegs) {
        dPincers.forEach((p, idx) => {
          const st = legStrikeTimers[idx];
          if (st > 0) legStrikeTimers[idx] = Math.max(0, st - dt);
          const lunge = st > 0 ? Math.sin((st / 0.34) * Math.PI) : 0;
          p.piv.rotation.x = Math.sin(legAnimTime * 3.4 + idx * 1.4) * 0.11 - lunge * 0.85;
          p.piv.rotation.z = p.s * (Math.cos(legAnimTime * 2.6 + idx * 0.9) * 0.09 - lunge * 0.32);
        });
      }
      if (spiderBodyBone) spiderBodyBone.scale.setScalar(showLegs ? 1.2 * ironLegLerp : 0.01);
      for (const o of ironLegMeshes) o.visible = showLegs;
      for (const g of legGlows) g.visible = showLegs && ironLegsOn;

      if (actionLock > 0) actionLock = Math.max(0, actionLock - dt);
      if (dodgeTiltTimer > 0) dodgeTiltTimer = Math.max(0, dodgeTiltTimer - dt);
      if (strikeKickTimer > 0) strikeKickTimer = Math.max(0, strikeKickTimer - dt);
      if (dead || menu || wallRun) flipTimer = 0;

      // 切入摆荡/爬墙/急坠/非飞踹牵引时立即打断残留的翻滚锁，保证响应零延迟！
      if ((swinging || wallRun || diving || (zipping && !strikeZip) || dead) && !menu) {
        actionLock = 0;
        flipTimer = 0;
      }
      if (dead) {
        switchClip('die', { loop: false, speed: 1, fade: 0.14 });
      } else if (menu) {
        switchClip('wait', { loop: true, speed: 0.85, fade: 0.25 });
        basePitch = 0.02; smoothBank = 0;
        flipPivot.rotation.set(0.02, 0, 0);
      } else if (actionLock <= 0) {
        // 按进度“定格播放”的荡弧动作：仅在真正抓着蛛丝（swinging）时使用！
        const scrubSwing = (side, target, rate) => {
          const clip = (side && actions['mx-swing-r']) ? 'mx-swing-r' : (actions['mx-swing'] ? 'mx-swing' : null);
          if (!clip) return false;
          switchClip(clip, { loop: true, loopMode: T.LoopOnce, speed: 0, fade: 0.16 });
          swingArcPhase = T.MathUtils.damp(swingArcPhase, target, rate, dt);
          const dur = clipDurations[clip] || 1.2;
          currentAction.paused = true;
          currentAction.time = 0.033 + swingArcPhase * Math.max(0.1, dur - 0.066);
          return true;
        };
        // 按进度定格的普通跳跃/下落姿态（无“抓空手举起”的荡丝姿势！）
        const scrubPose = (clip, targetNorm, rate, fade = 0.16) => {
          if (!actions[clip]) return false;
          switchClip(clip, { loop: true, loopMode: T.LoopOnce, speed: 0, fade });
          const dur = clipDurations[clip] || 1.5;
          const wantT = T.MathUtils.clamp(targetNorm, 0.02, 0.96) * dur;
          currentAction.paused = true;
          currentAction.time = T.MathUtils.damp(currentAction.time, wantT, rate, dt);
          return true;
        };
        const arcByVel = T.MathUtils.clamp((velY + 7.5) / 15.0, 0.04, 0.96);
        if (swinging) {
          if (!scrubSwing(swingSide, arcByVel, 9.5)) switchClip('dash', { loop: true, speed: 0.65, fade: 0.12 });
        } else if (zipping && !diving && scrubSwing(swingSide, 0.72, 10)) {
          // 牵引飞跃：收膝前弓姿态 + 双手拽丝（见下方 IK）
        } else if (zipping || diving) {
          switchClip('dash', { loop: true, speed: zipping ? 1.35 : 1.0, fade: 0.1 });
        } else if (wallRun) {
          const climbClip = actions['mx-climb'] ? 'mx-climb' : 'walk';
          // 动画速度严格绑定实际攀爬垂直速度，消除「电梯升天但手慢半拍」的割裂感
          const cSpd = climbSpeed > 0.5 ? climbSpeed : (fast ? 11.5 : 6.8);
          // Blender 实测：Climbing Up Wall 抓握手相对髋部下移 0.66m/1.13s，按角色 2.16m 身高换算原速≈ 0.70m/s
          const animRate = climbClip === 'mx-climb'
            ? T.MathUtils.clamp(cSpd / 0.70, 1.0, 9.5)
            : T.MathUtils.clamp(cSpd / 4.2, 1.2, 2.8);
          switchClip(climbClip, { loop: true, speed: animRate, fade: 0.09 });
        } else if (airborne) {
          // 普通空格跳跃/滞空：绝不播荡丝手举动作！
          // 上升使用腾空跃起姿（mx-front-flip @0.84），下落使用屈膝准备落地姿（mx-swing-land @0.74）
          if (velY > 0.8 && scrubPose('mx-front-flip', 0.84, 14, 0.14)) {
            // rising leap pose
          } else if (scrubPose('mx-swing-land', velY < -6 ? 0.78 : 0.74, 10, 0.18)) {
            // falling landing-prep pose
          } else {
            switchClip('wait', { loop: true, speed: 0.85, fade: 0.16 });
          }
        } else if (perching && actions['mx-crouch']) {
          switchClip('mx-crouch', { loop: true, speed: 0.95, fade: 0.16 });
        } else if (firing && !moving) {
          switchClip('atk-01', { loop: true, speed: 1.35, fade: 0.08 });
        } else if (moving) {
          switchClip('walk', { loop: true, speed: fast ? 1.85 : Math.max(0.9, speedRatio * 1.15), fade: 0.14 });
        } else {
          switchClip('wait', { loop: true, speed: 1.0, fade: 0.18 });
        }
      }

      // 动态身体前倾/侧倾/飞踹/闪避扭转 + 中心前空翻
      const hasMxClimb = !!actions['mx-climb'];
      const hasMxCrouch = !!actions['mx-crouch'];
      const hasMxSwing = !!(actions['mx-swing'] || actions['mx-rope-swing']);
      let targetPitch = 0;
      let targetBank = 0;
      let pitchRate = 12;
      // 把身体上方向对准某个世界点（蛛丝锚点/牵引目标），以腰腹为轴
      const alignToward = (target, w, maxP, maxR) => {
        if (!target) return false;
        parent.updateMatrixWorld(true);
        alignV.copy(target);
        root.worldToLocal(alignV);
        alignV.y -= 1.08;
        if (alignV.lengthSq() < 1e-4) return false;
        alignV.normalize();
        targetPitch = T.MathUtils.clamp(Math.atan2(alignV.z, alignV.y) * w, -maxP, maxP);
        targetBank = T.MathUtils.clamp(-Math.asin(T.MathUtils.clamp(alignV.x, -1, 1)) * w, -maxR, maxR);
        return true;
      };
      if (menu) targetPitch = 0.02;
      else if (wallRun) targetPitch = hasMxClimb ? 0.14 : -1.24;
      else if (diving) targetPitch = 1.24;
      else if (strikeZip || strikeKickTimer > 0) {
        targetPitch = actions['mx-flip-kick'] ? 0.22 : 0.96;
        targetBank = actions['mx-flip-kick'] ? 0.06 : 0.18;
      } else if (zipping) {
        if (!alignToward(zipTarget, 0.62, 1.05, 0.5)) targetPitch = 0.72;
      } else if (perching) {
        // 真人蹲伏动作自带屈膝压低重心，不再叠加过大前倾
        targetPitch = hasMxCrouch ? 0.08 : 0.52;
      } else if (swinging) {
        // 身体整体顺着蛛丝方向挂住：起荡前倾、弧底垂直、上扬后仰——真正的钟摆身姿
        if (!alignToward(swingAnchor, 0.85, 1.25, 0.85)) {
          targetPitch = T.MathUtils.clamp(0.18 - velY * 0.015, -0.18, 0.36);
          targetBank = T.MathUtils.clamp(bank, -0.44, 0.44);
        }
        pitchRate = 7;
      } else if (airborne) {
        targetPitch = T.MathUtils.clamp(0.08 - velY * 0.012, -0.14, 0.24);
        targetBank = 0;
        pitchRate = 7;
      } else if (moving && fast) {
        targetPitch = 0.26;
        targetBank = T.MathUtils.clamp(bank * 0.35, -0.18, 0.18);
      }

      if (dodgeTiltTimer > 0) {
        const dk = dodgeTiltTimer / 0.34;
        targetBank += dodgeTiltDir * 0.72 * Math.sin(dk * Math.PI);
        targetPitch += dodgeBack * -0.58 * Math.sin(dk * Math.PI);
      }

      let flipPitch = 0;
      if (flipTimer > 0) {
        flipTimer = Math.max(0, flipTimer - dt);
        const t = 1 - flipTimer / flipDuration;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        flipPitch = flipDir * eased * Math.PI * 2;
      }

      // 真实空翻片段自带全身旋转：播放期间去掉程序化倾斜，避免叠加成斜着翻
      if (actionLock > 0 && isFlipClip(currentClip)) { targetPitch = 0; targetBank = 0; pitchRate = 14; }
      perchBlend = T.MathUtils.damp(perchBlend, (!menu && !dead && perching) ? 1 : 0, 10, dt);
      if (!menu) {
        basePitch = T.MathUtils.damp(basePitch, targetPitch, pitchRate, dt);
        smoothBank = T.MathUtils.damp(smoothBank, targetBank, pitchRate, dt);
        flipPivot.rotation.x = basePitch + flipPitch;
        flipPivot.rotation.z = smoothBank;
      }

      mixer.update(dt);

      // Mixamo 动作不包含 Bip001_03 位移轨道：切入 mx-* 时把根骨骼位移拉回基准中心，避免残余偏移
      const playingMx = currentClip.startsWith('mx-');
      if (playingMx && bipRoot && bipRestPos) {
        bipRoot.position.lerp(bipRestPos, Math.min(1, dt * 16));
      }

      // 真实动捕蹲伏/落地时，自动按脚掌最低点把模型贴合到地面/楼顶，防止悬空或陷地！
      let targetPivotY = 1.08;
      if (!menu && !dead && !airborne && !swinging && !zipping && !wallRun && (currentClip === 'mx-crouch' || currentClip === 'mx-swing-land') && footBones.length) {
        flipPivot.position.y = 1.08;
        root.updateMatrixWorld(true);
        let minFootY = Infinity;
        for (const fb of footBones) {
          fb.getWorldPosition(tmpV);
          if (tmpV.y < minFootY) minFootY = tmpV.y;
        }
        if (isFinite(minFootY)) {
          const footAboveGround = (minFootY - parent.position.y) - 0.08;
          groundDrop = T.MathUtils.damp(groundDrop, T.MathUtils.clamp(footAboveGround, -0.15, 0.72), 14, dt);
        }
        targetPivotY = 1.08 - groundDrop;
      } else {
        groundDrop = T.MathUtils.damp(groundDrop, 0, 12, dt);
        targetPivotY = T.MathUtils.lerp(1.08 - groundDrop, 0.68, hasMxCrouch ? 0 : perchBlend);
      }
      flipPivot.position.y = targetPivotY;

      // 骨骼后叠加：若有真实 Mixamo 动作则优先尊重动捕全身姿态，仅做轻度手部对准蛛丝！
      swingArmBlend = T.MathUtils.damp(swingArmBlend, swinging && swingAnchor ? (hasMxSwing ? 0.78 : 0.92) : 0, swinging ? 18 : 11, dt);
      zipArmBlend = T.MathUtils.damp(zipArmBlend, (zipping || strikeZip) && zipTarget ? 0.9 : 0, zipping ? 20 : 12, dt);

      if (!menu && !dead) {
        root.updateMatrixWorld(true);
        if (wallRun && !swinging && !zipping) {
          if (!hasMxClimb) {
            climbPhase += dt * (fast ? 11.5 : 8.5);
            const sL = Math.sin(climbPhase);
            const sR = Math.sin(climbPhase + Math.PI);
            const wallChest = spineBone ? spineBone.getWorldPosition(tmpV) : parent.position.clone().add(new T.Vector3(0, 1.4, 0));
            const ry = parent.rotation.y;
            const fwdX = Math.sin(ry), fwdZ = Math.cos(ry);
            const rtX = Math.cos(ry), rtZ = -Math.sin(ry);
            const lReach = wallChest.clone().add(new T.Vector3(-rtX * 0.48 + fwdX * 0.35, 0.52 + sL * 0.46, -rtZ * 0.48 + fwdZ * 0.35));
            const rReach = wallChest.clone().add(new T.Vector3(rtX * 0.48 + fwdX * 0.35, 0.52 + sR * 0.46, rtZ * 0.48 + fwdZ * 0.35));
            if (lUpperArm && lForearm) aimBoneTowards(lUpperArm, lForearm, lReach, 0.88);
            if (rUpperArm && rForearm) aimBoneTowards(rUpperArm, rForearm, rReach, 0.88);
            if (lThigh && lCalf && rThigh && rCalf) {
              lThigh.rotation.z += 0.52 + sR * 0.42;
              lCalf.rotation.z -= 0.78 + Math.max(0, sR) * 0.45;
              rThigh.rotation.z += 0.52 + sL * 0.42;
              rCalf.rotation.z -= 0.78 + Math.max(0, sL) * 0.45;
            }
          }
        } else if (perchBlend > 0.05 && !swinging && !zipping && !strikeZip && !hasMxCrouch) {
          // 回退程序化英雄蹲伏（有 mx-crouch 时完全交由动捕驱动）
          if (lThigh && lCalf && rThigh && rCalf) {
            lThigh.rotation.z += 0.95 * perchBlend;
            lCalf.rotation.z -= 1.55 * perchBlend;
            rThigh.rotation.z += 0.78 * perchBlend;
            rCalf.rotation.z -= 1.25 * perchBlend;
          }
          if (rUpperArm && rForearm && spineBone) {
            const chestP = spineBone.getWorldPosition(tmpV);
            const ry = parent.rotation.y;
            const groundTouch = chestP.clone().add(new T.Vector3(
              Math.sin(ry) * 0.55 - Math.cos(ry) * 0.35, -0.78, Math.cos(ry) * 0.55 + Math.sin(ry) * 0.35
            ));
            aimBoneTowards(rUpperArm, rForearm, groundTouch, perchBlend * 0.85);
          }
          if (lUpperArm && lForearm && spineBone) {
            const chestP = spineBone.getWorldPosition(tmpV);
            const ry = parent.rotation.y;
            const sidePose = chestP.clone().add(new T.Vector3(
              Math.sin(ry) * -0.45 + Math.cos(ry) * 0.65, -0.35, Math.cos(ry) * -0.45 - Math.sin(ry) * 0.65
            ));
            aimBoneTowards(lUpperArm, lForearm, sidePose, perchBlend * 0.62);
          }
        } else if ((strikeZip || strikeKickTimer > 0) && !actions['mx-flip-kick']) {
          // 回退程序化飞踹（有 mx-flip-kick 时交由动捕驱动）
          if (rThigh && rCalf && lThigh && lCalf) {
            rThigh.rotation.z += 0.95;
            rCalf.rotation.z += 0.1;
            lThigh.rotation.z -= 0.45;
            lCalf.rotation.z -= 0.9;
          }
          if (zipTarget) {
            aimBoneTowards(rUpperArm, rForearm, zipTarget, 0.72);
          }
        } else if (zipArmBlend > 0.02 && zipTarget) {
          aimBoneTowards(lUpperArm, lForearm, zipTarget, zipArmBlend);
          aimBoneTowards(lForearm, lHand, zipTarget, zipArmBlend * 0.72);
          aimBoneTowards(rUpperArm, rForearm, zipTarget, zipArmBlend);
          aimBoneTowards(rForearm, rHand, zipTarget, zipArmBlend * 0.72);
        } else if (swingArmBlend > 0.02 && swingAnchor) {
          const ua = swingSide ? rUpperArm : lUpperArm;
          const fa = swingSide ? rForearm : lForearm;
          const ha = swingSide ? rHand : lHand;
          aimBoneTowards(ua, fa, swingAnchor, swingArmBlend);
          aimBoneTowards(fa, ha, swingAnchor, swingArmBlend * 0.78);
          if (!hasMxSwing) {
            const offUA = swingSide ? lUpperArm : rUpperArm;
            const offFA = swingSide ? lForearm : rForearm;
            if (offUA && offFA && spineBone) {
              const chestP = spineBone.getWorldPosition(tmpV);
              const ry = parent.rotation.y;
              const sideDir = swingSide ? -1 : 1;
              const offTarget = chestP.clone().add(new T.Vector3(
                Math.sin(ry) * -1.6 + -Math.cos(ry) * sideDir * 1.45,
                -1.1,
                Math.cos(ry) * -1.6 + Math.sin(ry) * sideDir * 1.45
              ));
              aimBoneTowards(offUA, offFA, offTarget, swingArmBlend * 0.65);
            }
            if (lThigh && lCalf && rThigh && rCalf) {
              const tuck = T.MathUtils.clamp((velY + 12) / 26, 0, 1);
              lThigh.rotation.z += (0.58 + tuck * 0.42) * swingArmBlend;
              lCalf.rotation.z -= (0.85 + tuck * 0.48) * swingArmBlend;
              rThigh.rotation.z -= (0.18 + (1 - tuck) * 0.24) * swingArmBlend;
              rCalf.rotation.z -= (0.34 + tuck * 0.26) * swingArmBlend;
            }
          }
        }
      }
    }
  };
}
