// Dimensions in metres. All models share the same buffers and use the existing
// parking, distance culling and vehicle impact transforms.
function streetSedan(T, reflection, texture) {
  const sets = new Map();
  const material = (roughness, metalness, extra = {}) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      envMap: reflection,
      envMapIntensity: 0.86,
      roughness,
      metalness,
      ...extra,
    });
  const paint = material(0.21, 0.48),
    rubber = material(0.82, 0.08),
    metal = material(0.24, 0.78),
    windows = material(0.1, 0.48, { transparent: true, opacity: 0.78, side: T.DoubleSide }),
    label = material(0.42, 0.15, {
      map: texture(512, 256, (c) => {
        c.fillStyle = '#17191c';
        c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#ffc333';
        c.font = 'bold 74px sans-serif';
        c.textAlign = 'center';
        c.fillText('3M29  TAXI', 256, 87);
        c.fillStyle = '#efa709';
        c.fillRect(0, 128, 512, 128);
        c.fillStyle = '#15171a';
        c.font = 'bold 93px sans-serif';
        c.fillText('NYC  ● T', 256, 229);
      }),
    });
  const black = 0x18191d,
    chrome = 0xb5bec6,
    white = 0xffffff;
  const sources = [];
  let wheel = null;
  function add(mat, g, color) {
    if (g.index) g = g.toNonIndexed();
    const a = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    if (!sets.has(mat)) sets.set(mat, []);
    sets.get(mat).push(g);
    if (mat !== label) sources.push({ geometry: g, material: mat, wheel });
  }
  const box = (m, c, x, y, z, w, h, d, angle = 0) =>
    add(m, new T.BoxGeometry(w, h, d).rotateX(angle).translate(x, y, z), c);
  function loft(mat, rings, tint) {
    // Rounded belt, fenders and bonnet, laid out as closed cross sections.
    const vertices = [],
      uv = [],
      idx = [];
    for (const [z, w, b, h, r] of rings) {
      const corners = [
        [-w + r, b],
        [w - r, b],
        [w, b + 0.055],
        [w, h - r],
        [w - r * 0.64, h - r * 0.21],
        [w - r, h],
        [0, h + 0.018],
        [-w + r, h],
        [-w + r * 0.64, h - r * 0.21],
        [-w, h - r],
        [-w, b + 0.055],
      ];
      const start = vertices.length / 3,
        n = corners.length;
      corners.forEach(([x, y], j) => {
        vertices.push(x, y, z);
        uv.push(x, y);
        if (start) {
          const a = start + j,
            b = start + ((j + 1) % n);
          idx.push(a - n, b - n, b, b, a, a - n);
        }
        if (j > 0 && j < n - 1) {
          if (!start) idx.push(0, j + 1, j);
          if (z === rings.at(-1)[0]) idx.push(start, start + j, start + j + 1);
        }
      });
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(mat, g, tint);
  }
  loft(
    paint,
    [
      [-2.49, 0.81, 0.73, 0.95, 0.06],
      [-2.36, 0.95, 0.72, 1, 0.09],
      [-1.6, 0.978, 0.71, 1.015, 0.11],
      [1, 0.976, 0.71, 0.976, 0.08],
      [1.89, 0.955, 0.71, 0.94, 0.09],
      [2.34, 0.904, 0.7, 0.876, 0.07],
      [2.45, 0.8, 0.71, 0.85, 0.05],
    ],
    white,
  );
  loft(
    paint,
    [
      [-1.147, 0.966, 0.236, 0.796, 0.042],
      [0, 0.982, 0.222, 0.81, 0.046],
      [1.147, 0.965, 0.236, 0.79, 0.042],
    ],
    white,
  );
  loft(
    paint,
    [
      [1.918, 0.963, 0.24, 0.782, 0.057],
      [2.31, 0.943, 0.246, 0.78, 0.072],
      [2.438, 0.872, 0.272, 0.759, 0.071],
      [2.477, 0.742, 0.299, 0.727, 0.058],
    ],
    white,
  );
  loft(
    paint,
    [
      [-2.49, 0.819, 0.264, 0.77, 0.05],
      [-2.37, 0.943, 0.23, 0.789, 0.066],
      [-1.93, 0.97, 0.23, 0.774, 0.056],
    ],
    white,
  );
  for (const s of [-1, 1]) {
    const fascia = [
      [-0.13, 0.78, 0.282, 0.49, 0.039],
      [-0.065, 0.916, 0.257, 0.525, 0.051],
      [0.09, 0.941, 0.245, 0.505, 0.041],
    ];
    const rings = fascia.map(([dz, ...params]) => [s * (2.39 - dz), ...params]).sort((a, b) => a[0] - b[0]);
    loft(paint, rings, white);
    for (const y of [0.29, 0.35, 0.41]) box(rubber, black, 0, y, s * 2.52, 1.27, 0.034, 0.02);
  }
  box(rubber, black, 0, 0.45, 0, 1.48, 0.36, 4.61);
  loft(
    windows,
    [
      [-1.68, 0.872, 0.986, 1.05, 0.025],
      [-0.99, 0.763, 0.98, 1.487, 0.066],
      [0.45, 0.758, 0.969, 1.48, 0.07],
      [1.22, 0.873, 0.94, 1.006, 0.022],
    ],
    0x53677c,
  );
  loft(
    paint,
    [
      [-1.08, 0.72, 1.46, 1.498, 0.028],
      [-0.9, 0.785, 1.46, 1.539, 0.047],
      [0.34, 0.788, 1.46, 1.536, 0.045],
      [0.54, 0.71, 1.448, 1.485, 0.028],
    ],
    white,
  );
  for (const side of [-1, 1]) {
    for (const z of [-1.55, 1.55]) {
      const x = 0.893 * side;
      wheel = 'tyre' + x + '/' + z;
      function disc(mat, c, r, w, off) {
        add(
          mat,
          new T.CylinderGeometry(r, r, w, 24).rotateZ(Math.PI / 2).translate(x + off * side, 0.36, z),
          c,
        );
      }
      disc(rubber, 0x111216, 0.358, 0.212, 0);
      disc(metal, chrome, 0.238, 0.034, 0.099);
      disc(rubber, 0x23262a, 0.211, 0.024, 0.108);
      disc(metal, 0x878b8d, 0.085, 0.04, 0.115);
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        box(
          metal,
          chrome,
          x + 0.122 * side,
          0.36 + 0.143 * Math.cos(a),
          z + 0.143 * Math.sin(a),
          0.018,
          0.15,
          0.036,
          a,
        );
      }
      wheel = null;
      add(
        paint,
        new T.TorusGeometry(0.405, 0.043, 6, 20, Math.PI)
          .rotateY(Math.PI / 2)
          .translate(0.94 * side, 0.36, z),
        white,
      );
    }
    for (const [a, b, w] of [
      [-1.66, -1, 0.14],
      [-0.27, -0.27, 0.085],
      [1.2, 0.47, 0.074],
    ]) {
      const start = new T.Vector3(side * 0.88, 0.975, a),
        end = new T.Vector3(side * 0.756, 1.494, b),
        v = end.clone().sub(start);
      add(
        a === -0.27 ? rubber : paint,
        new T.BoxGeometry(0.074, v.length(), w)
          .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
          .translate(...start.lerp(end, 0.5).toArray()),
        a === -0.27 ? black : white,
      );
    }
    for (const z of [-0.95, -0.14]) {
      box(rubber, black, side * 0.98, 0.83, z, 0.034, 0.052, 0.2);
      box(rubber, 0x363235, side * 0.984, 0.577, z - 0.12, 0.012, 0.61, 0.012);
    }
    box(metal, chrome, side * 0.924, 0.978, -0.17, 0.035, 0.033, 2.93, 0.014);
    box(rubber, black, side * 0.97, 0.331, 0, 0.025, 0.053, 2.26);
    box(rubber, black, side * 1.008, 1.043, 0.88, 0.27, 0.111, 0.135);
    box(metal, chrome, side * 1.045, 1.05, 0.807, 0.18, 0.075, 0.012);
    box(rubber, black, side * 0.4, 1.127, -0.22, 0.35, 0.19, 0.17);
    box(rubber, black, side * 0.4, 0.862, -0.22, 0.5, 0.48, 0.215);
    box(rubber, black, side * 0.655, 0.739, 2.455, 0.432, 0.198, 0.063);
    for (const i of [-1, 1]) {
      box(metal, 0xc9e2ec, side * (0.645 + i * 0.094), 0.739, 2.49, 0.18, 0.156, 0.024);
      box(metal, 0xffffff, side * (0.645 + i * 0.094), 0.758, 2.505, 0.154, 0.042, 0.01);
    }
    box(metal, 0xff8d12, side * 0.85, 0.721, 2.489, 0.065, 0.113, 0.025);
    box(metal, 0xb61116, side * 0.67, 0.8, -2.49, 0.46, 0.174, 0.05);
    box(rubber, black, 0, 0.475, side * 2.45, 1.785, 0.062, 0.15);
    box(metal, chrome, 0, 0.514, side * 2.47, 1.765, 0.025, 0.11);
    box(metal, 0xf9ae2b, 0, 0.476, side * 2.54, 0.396, 0.161, 0.018);
  }
  for (const x of [-0.566, 0.566]) box(metal, chrome, x, 0.964, 1.718, 0.008, 0.011, 1.06, 0.083);
  box(rubber, black, 0, 0.717, 2.465, 0.899, 0.295, 0.096);
  for (let i = -10; i <= 10; i++) box(metal, chrome, i * 0.041, 0.718, 2.519, 0.019, 0.273, 0.02);
  for (const y of [0.57, 0.86]) box(metal, chrome, 0, y, 2.518, 0.91, 0.034, 0.03);
  const size = new T.Vector3(2, 1.54, 5.08);
  const pack = () =>
    Array.from(sets, ([m, list]) => ({
      material: m,
      geometry: T.mergeGeometries(list).translate(0, -size.y / 2, 0),
    }));
  const body = pack();
  sets.clear();
  box(rubber, black, 0, 1.663, -0.21, 0.97, 0.224, 0.296);
  for (const s of [-1, 1]) {
    for (const roof of [true, false]) {
      const g = new T.PlaneGeometry(roof ? 0.94 : 0.605, roof ? 0.206 : 0.184);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + (roof ? 1 : 0)) * 0.5);
      if (roof) g.rotateY(s === 1 ? 0 : Math.PI).translate(0, 1.665, -0.21 + s * 0.15);
      else g.rotateY((s * Math.PI) / 2).translate(s * 0.987, 0.633, 0.453);
      add(label, g, white);
    }
  }
  // Distant cars keep their silhouette and paint without the interior,
  // transparent glazing, wheel spokes or grille. Never fracture this proxy.
  const taxi=pack(), sourceCount=sources.length;
  sets.clear();
  box(paint,white,0,.61,0,1.93,.73,4.91);
  box(paint,white,0,1.49,-.25,1.55,.08,1.62);
  loft(rubber,[[-1.66,.87,.95,1,.025],[-1,.76,.95,1.47,.04],
    [.52,.76,.95,1.47,.04],[1.22,.87,.95,1,.025]],0x445263);
  for(const x of [-.91,.91])for(const z of [-1.55,1.55])
    add(rubber,new T.CylinderGeometry(.36,.36,.21,9).rotateZ(Math.PI/2).translate(x,.36,z),black);
  for(const x of [-.67,.67]){
    box(rubber,0xf0ebcc,x,.72,2.46,.47,.18,.035);
    box(rubber,0xb11f19,x,.73,-2.46,.47,.18,.035);
  }
  sources.length=sourceCount;
  return { size, body, taxi, distant:pack(), paint, sources };
}
