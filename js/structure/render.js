import { interior } from './interior.js';
import { facadePatches } from './facade.js';
const T = window.THREE;
export function surfaces(scene, haze) {
  const patches = facadePatches(scene);
  const decor = interior(T);
  // Reuse a fixed light count so entering and leaving rooms never recompiles
  // the city shaders. Only fixtures still attached to a ceiling can illuminate.
  const lights = Array.from({ length: 3 }, () => {
    const light = new T.PointLight(0xffdc9a, 0, 10, 1.6);
    scene.add(light);
    return light;
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  for (let i = 0; i < 65536; i++) {
    const a = 155 + Math.random() * 100;
    c.fillStyle = 'rgb(' + a + ',' + a + ',' + a + ')';
    c.fillRect(i % 256, i >> 8, 1, 1);
  }
  for (let i = 0; i < 140; i++) {
    c.fillStyle = '#3526190e';
    c.fillRect(Math.random() * 256, 0, Math.random() * 6, Math.random() * 220);
  }
  for (let i = 0; i < 6; i++) {
    let x = Math.random() * 256,
      y = Math.random() * 256;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 8; j++) c.lineTo((x += Math.random() * 8 - 2), (y += Math.random() * 10 - 5));
    c.strokeStyle = '#17171766';
    c.lineWidth = 0.7;
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  // Procedural skyline radiance for glazing, independent of the game's HDR assets.
  const sky = document.createElement('canvas');
  sky.width = 512;
  sky.height = 256;
  const ctx = sky.getContext('2d'),
    ramp = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [
    [0, '#688caf'],
    [0.45, '#fff0d8'],
    [0.53, '#8d7763'],
    [1, '#544e47'],
  ])
    ramp.addColorStop(at, color);
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512;) {
    const h = Math.floor(Math.random() * 70),
      w = Math.floor(6 + Math.random() * 21);
    ctx.fillStyle = ['#475664', '#617382', '#343e48'][x % 3];
    ctx.fillRect(x, 128 - h, w, h + 19);
    ctx.fillStyle = '#e5d8bc55';
    for (let j = 0; j < h; j += 4) ctx.fillRect(x, 128 - h + j, w, 1);
    x += w + 1;
  }
  const envMap = new T.CanvasTexture(sky);
  envMap.colorSpace = T.SRGBColorSpace;
  envMap.mapping = T.EquirectangularReflectionMapping;
  const stone = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.028, roughness: 0.88 });
  const glass = new T.MeshStandardMaterial({
    color: 0xffffff,
    envMap,
    metalness: 0.57,
    roughness: 0.16,
    transparent: true,
    opacity: 0.78,
    roughnessMap: map,
    envMapIntensity: 1.3,
  });
  const steel = new T.MeshStandardMaterial({ envMap, metalness: 0.7, roughness: 0.41, roughnessMap: map });
  const bent = steel.clone();
  bent.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.z += 0.55 * sin(6.283 * uv.y) * sin(3.14159 * uv.x);',
    );
  };
  function surfaceShader(shader) {
    shader.uniforms.dustCloud = { value: haze };
    shader.fragmentShader =
      'uniform vec4 dustCloud;\n' +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        // Dither geometry that would otherwise fill the camera during penetration.
        float fade=smoothstep(.38,.84,1./gl_FragCoord.w);
        if(fade<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))>fade)discard;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 cloudView=(viewMatrix*vec4(dustCloud.xyz,1.)).xyz;
        float extinction=1.-smoothstep(.0,10.,length(-vViewPosition-cloudView));
        outgoingLight*=1.-extinction*min(.42,dustCloud.w*.32);
        #include <opaque_fragment>
      `,
        );
  }
  for (const m of [steel, glass, stone]) m.onBeforeCompile = surfaceShader;
  const bend = bent.onBeforeCompile;
  bent.onBeforeCompile = (s) => {
    bend(s);
    surfaceShader(s);
  };
  const cutStone = stone.clone(),
    cutGlass = glass.clone();
  cutStone.vertexColors = cutGlass.vertexColors = true;
  cutGlass.onBeforeCompile = surfaceShader;
  cutStone.onBeforeCompile = (shader) => {
    surfaceShader(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = mix(.99,roughnessFactor,step(.8,vColor.r+vColor.g+vColor.b));`,
    );
  };
  // Brick courses and floor joints are generated in metres, in local
  // coordinates so that the pattern follows a falling column or wall.
  const masonry = stone.clone(),
    tile = stone.clone();
  tile.emissive.setHex(0x372c24);
  masonry.emissive.setHex(0x211813);
  for (const material of [masonry, tile]) {
    material.customProgramCacheKey = () => (material === tile ? 'tile' : 'brick');
    material.onBeforeCompile = (shader) => {
      surfaceShader(shader);
      shader.vertexShader =
        'varying vec3 localSurface;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      localSurface=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`,
        );
      shader.fragmentShader =
        'varying vec3 localSurface;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec2 grid=vec2(localSurface.x+localSurface.z,localSurface.y);
        ${material === tile ? 'grid*=.96;' : 'grid/=vec2(.43,.16);grid.x+=.5*mod(floor(grid.y),2.);'}
        vec2 edge=abs(fract(grid)-.5);
        float joint=smoothstep(.46,.5,max(edge.x,edge.y));
        float value=fract(sin(dot(floor(grid),vec2(13.71,65.39)))*1847.34);
        diffuseColor.rgb*=${material === tile ? 'vec3(1.12,1.09,1.05)*(.93+.11*value)*(1.-.51*joint)' : 'mix(vec3(.43,.24,.16)*(.59+.68*value),vec3(.49,.42,.36),joint)'};
      `,
        );
    };
  }
  const beam = new T.BoxGeometry(1, 1, 1, 4, 6, 1);
  const cube = new T.BoxGeometry(),
    bins = new Map(),
    matrix = new T.Matrix4(),
    color = new T.Color();
  function resize(bin, capacity) {
    const old = bin.mesh;
    if (old) {
      scene.remove(old);
      old.dispose();
    }
    const m = (bin.mesh = new T.InstancedMesh(bin.geo, bin.mat, capacity));
    m.count = 0;
    m.boundingSphere = new T.Sphere();
    bin.dirty = true;
    m.receiveShadow = true;
    m.castShadow = !bin.mat.transparent;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
    for (const a of bin.list) {
      a.slot = m.count++;
      paint(a);
    }
  }
  function paint(a, style = true) {
    if (a.fixture) return;
    const m = a.bin.mesh;
    matrix.compose(a.p, a.q, a.s);
    // Avoid z-fighting with the sidewalk without changing the physical floor.
    if (a.n.type === 'foundation') matrix.elements[13] += 0.014;
    m.setMatrixAt(a.slot, matrix);
    a.bin.dirty = true;
    if (style) {
      m.setColorAt(a.slot, color.set(a.color).multiplyScalar(a.shade || 1));
      m.instanceColor.needsUpdate = true;
      a.extent = a.s.length() * (a.cell || a.n.type === 'stair' ? 1 : 0.51);
    }
    // Conservative incremental bounds. Recomputing all bounds for every moving
    // fragment used to scan all resting shards in the same instance buffer.
    if (m.boundingSphere.isEmpty()) {
      m.boundingSphere.center.copy(a.p);
      m.boundingSphere.radius = a.extent;
    } else
      m.boundingSphere.radius = Math.max(
        m.boundingSphere.radius,
        m.boundingSphere.center.distanceTo(a.p) + a.extent,
      );
  }
  function add(a) {
    if (a.fixture) return;
    const type = a.n.type,
      geo = a.custom?.geometry || a.cell?.geo || decor[type] || (a.bent ? beam : cube);
    const mat =
      a.custom?.material ??
      (type === 'lamp'
        ? decor.light
        : decor[type]
          ? decor.finish
          : type === 'room' || type === 'post'
            ? masonry
            : ['landing', 'foundation', 'slab'].includes(type)
              ? tile
              : type === 'glass'
                ? glass
                : type === 'steel'
                  ? a.bent
                    ? bent
                    : steel
                  : stone);
    const key =
      geo.id +
      '-' +
      (a.cell ? (mat === glass ? cutGlass : cutStone) : mat).id +
      (a.custom || a.cell || decor[type] ? '' : ':' + a.n.owner.id);
    let bin = bins.get(key);
    if (!bin) {
      const material = a.cell ? (mat === glass ? cutGlass : cutStone) : mat;
      bin = { geo, mat: material, list: [] };
      bins.set(key, bin);
      resize(bin, a.custom || a.cell ? 8 : 256);
    }
    if (bin.mesh.count === bin.mesh.instanceMatrix.count) resize(bin, bin.mesh.count * 2);
    a.bin = bin;
    a.slot = bin.mesh.count++;
    bin.idle = 0;
    bin.mesh.visible = true;
    bin.list.push(a);
    paint(a);
  }
  function remove(a) {
    const bin = a.bin,
      last = bin.list.pop();
    bin.mesh.count--;
    if (!bin.mesh.count) {
      bin.mesh.boundingSphere.makeEmpty();
      bin.mesh.visible = false;
    }
    if (last !== a) {
      bin.list[a.slot] = last;
      last.slot = a.slot;
      paint(last);
    }
    a.bin = null;
  }
  function reset() {
    for (const l of lights) l.intensity = 0;
    patches.reset();
    for (const bin of bins.values()) {
      scene.remove(bin.mesh);
      bin.mesh.dispose();
    }
    bins.clear();
  }
  function lod(camera) {
    for (const l of lights) l.intensity = 0;
    const fixtures = bins.get(decor.lamp.id + '-' + decor.light.id);
    if (fixtures) {
      const near = [];
      for (const a of fixtures.list) {
        if (a.group || a.p.y < camera.position.y || a.p.y > camera.position.y + 4.5) continue;
        const d = a.p.distanceToSquared(camera.position);
        if (d < 196) near.push({ d, a });
      }
      near.sort((a, b) => a.d - b.d);
      for (let i = 0; i < Math.min(near.length, lights.length); i++) {
        lights[i].position.copy(near[i].a.p);
        lights[i].position.y -= 0.41;
        lights[i].intensity = 70 * Math.min(1, (196 - near[i].d) / 72);
      }
    }
    for (const [key, bin] of bins) {
      const m = bin.mesh;
      if (!m.count) {
        m.visible = false;
        if (++bin.idle > 90) {
          scene.remove(m);
          m.dispose();
          bins.delete(key);
        }
        continue;
      }
      if (bin.dirty) {
        m.instanceMatrix.needsUpdate = true;
        bin.dirty = false;
      }
      const d = camera.position.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius;
      m.visible = d < (bin.geo === cube ? 540 : 195);
      m.castShadow = !bin.mat.transparent && d < 110;
    }
  }
  return { patches, add, remove, paint, reset, lod };
}
