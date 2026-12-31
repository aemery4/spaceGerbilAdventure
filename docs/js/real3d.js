// ════════════════════════════════════════
// js/real3d.js — realistic surfaces and lighting
// A planet gets this when it has a `real: {...}` entry in planets3d.js.
// Planets without one look exactly as they did before.
// ════════════════════════════════════════

const REAL = { env: null, on: false, offset: new THREE.Vector3(), grain: null, glow: null };

// ── Rough, natural surfaces ─────────────────────────────────────
// Adds bumps, grain and stains to a material. The roughness pattern is
// worked out once, stored in a small repeating texture, and projected
// from three sides so there are no seams.
function grainTexture() {
  if (REAL.grain) return REAL.grain;
  const N = 512, h = new Float32Array(N * N), data = new Uint8Array(N * N * 4);
  h.fill(0.48);
  let amp = 0.5;
  for (const cells of [8, 16, 32, 64]) { // gradient noise: no visible squares or stripes
    const a = Float32Array.from({ length: cells * cells }, () => Math.random() * 6.2832), gx = a.map(Math.cos), gy = a.map(Math.sin), k = N / cells;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = Math.floor(x / k), j = Math.floor(y / k), i2 = (i + 1) % cells, j2 = (j + 1) % cells, fx = x / k - i, fy = y / k - j;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), A = j * cells + i, B = j * cells + i2, C = j2 * cells + i, D = j2 * cells + i2;
      const top = (gx[A] * fx + gy[A] * fy) * (1 - u) + (gx[B] * (fx - 1) + gy[B] * fy) * u, bot = (gx[C] * fx + gy[C] * (fy - 1)) * (1 - u) + (gx[D] * (fx - 1) + gy[D] * (fy - 1)) * u;
      h[y * N + x] += amp * (top * (1 - v) + bot * v);
    }
    amp *= 0.5;
  }
  const enc = s => Math.max(0, Math.min(255, 127.5 + s * 64 * 127.5 / 6)); // slope per cell, -6..6
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, a = h[y * N + x];
    data[o] = Math.max(0, Math.min(255, a * 255)); data[o + 1] = enc((h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) / 2); data[o + 2] = enc((h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) / 2); data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return (REAL.grain = tex);
}
const REAL_GLSL = `
uniform float uRW, uRS, uRB, uRC, uRM; uniform vec3 uRT; uniform sampler2D uRG; varying vec3 vRP;
vec4 rGrain(vec3 p, vec3 w) { // roughness in x, slope in yzw
  p *= 0.125; vec4 s = vec4(0.0);
  if (w.y > 0.02) { vec3 a = texture2D(uRG, p.xz).xyz; vec2 g = a.yz * 12.0 - 6.0; s += w.y * vec4(a.x, g.x, 0.0, g.y); }
  if (w.x > 0.02) { vec3 a = texture2D(uRG, p.zy).xyz; vec2 g = a.yz * 12.0 - 6.0; s += w.x * vec4(a.x, 0.0, g.y, g.x); }
  if (w.z > 0.02) { vec3 a = texture2D(uRG, p.xy).xyz; vec2 g = a.yz * 12.0 - 6.0; s += w.z * vec4(a.x, g.x, g.y, 0.0); }
  return s;
}
`;
function roughen(mat, o) {
  if (!mat || mat.userData.rough || !mat.isMeshStandardMaterial) return mat;
  mat.userData.rough = true;
  const u = { uRG: { value: grainTexture() }, uRW: { value: o.world ? 1 : 0 }, uRS: { value: o.scale }, uRB: { value: o.bump }, uRC: { value: o.grain }, uRM: { value: o.stain || 0 }, uRT: { value: new THREE.Color(o.stainColor || 0) } };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform float uRW; varying vec3 vRP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 rp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        rp = instanceMatrix * rp;
      #endif
      vRP = uRW > 0.5 ? (modelMatrix * rp).xyz : transformed;`);
    s.fragmentShader = REAL_GLSL + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef FLAT_SHADED
          vec3 rn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        #else
          vec3 rn = normalize(vNormal);
        #endif
        vec3 rw = abs(inverseTransformDirection(rn, viewMatrix)); rw = rw * rw * rw * rw; rw /= rw.x + rw.y + rw.z;
        vec4 rg = rGrain(vRP * uRS, rw);
        float rBig = texture2D(uRG, (vRP.xz + vRP.y * vec2(0.7, 0.4)) * 0.043, 2.5).x * 1.07;
        diffuseColor.rgb = mix(diffuseColor.rgb, uRT, smoothstep(0.42, 0.72, rBig) * uRM);
        diffuseColor.rgb *= 1.0 + uRC * (rg.x - 0.47) * 2.0;
        if (uRW > 0.5 && vRP.y > 0.02) diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.0, 0.55, vRP.y)); // grime where things meet the ground`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal - uRB * (viewMatrix * vec4(rg.yzw, 0.0)).xyz);`);
  };
  return mat;
}

// A lumpy boulder shape, shared by every rock
function realRockGeo() {
  const geo = new THREE.IcosahedronGeometry(0.5, 4), pos = geo.attributes.position, nor = geo.attributes.normal;
  const lump = v => 0.5 * (1 + 0.16 * Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.y * 2.7 + v.z * 1.9) + 0.1 * Math.sin(v.z * 5.3 + v.x * 2.2) + 0.05 * Math.sin(v.y * 9.1 + v.x * 7.3)
    - 0.22 * Math.max(0, v.x * 0.6 + v.y * 0.7 + v.z * 0.38 - 0.72) - 0.3 * Math.max(0, -v.x * 0.8 + v.y * 0.5 - v.z * 0.33 - 0.7));
  const d = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
  const at = (dir, out) => { out.copy(dir).normalize(); return out.multiplyScalar(lump(out)); };
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    t.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); b.crossVectors(d, t);
    at(d, p); at(q.copy(d).addScaledVector(t, 0.02), q); at(r.copy(d).addScaledVector(b, 0.02), r);
    pos.setXYZ(i, p.x, p.y, p.z);
    q.sub(p); r.sub(p); q.cross(r).normalize(); nor.setXYZ(i, q.x, q.y, q.z);
  }
  return geo;
}

function realGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(0.35, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function realGlow(color, size) {
  if (!REAL.glow) REAL.glow = realGlowTexture();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: REAL.glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  s.scale.setScalar(size); s.raycast = () => {}; // never blocks a click
  return s;
}

// Called whenever the engine makes something you can collect
function realResource(mesh, type) {
  if (!REAL.on) return;
  if (type === 'fuel') { mesh.material.color.set(0xffb400); mesh.material.emissive.set(0xff9d00); mesh.material.emissiveIntensity = 0.75; mesh.add(realGlow(0xffa020, 1.5)); }
  else if (type === 'crystal') { mesh.material.roughness = 0.08; mesh.material.emissive.set(0x2f6fd0); mesh.material.emissiveIntensity = 0.45; mesh.add(realGlow(0x3f7fff, 1.2)); }
  else if (type === 'plant') {
    mesh.geometry.dispose(); mesh.geometry = broadPlantGeo().scale(0.62, 0.7, 0.62).translate(0, -0.42, 0);
    Object.assign(mesh.material, { map: jungleTextures().broad, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
    mesh.material.color.set(0xb4ff8a); mesh.material.emissive.set(0x1d5a18); mesh.material.emissiveIntensity = 0.6; mesh.customDepthMaterial = leafDepth('broad'); mesh.add(realGlow(0x3fd050, 1.3));
  }
  else if (type === 'rock') { mesh.geometry.dispose(); mesh.geometry = realRockGeo(); mesh.scale.setScalar(0.66); mesh.material.roughness = 0.95; mesh.material.metalness = 0; roughen(mesh.material, { scale: 9, bump: 0.05, grain: 0.7 }); }
}

// ── Lighting ────────────────────────────────────────────────────
function realEnv(tint) { // faint reflections of a night sky
  if (REAL.env) return REAL.env;
  const s = new THREE.Scene(), box = (w, h, d, color, side) =>
    new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color, side: side || THREE.FrontSide }));
  s.add(box(20, 10, 20, new THREE.Color(0.02, 0.03, 0.055), THREE.BackSide));
  const lamp = box(5, 2, 0.1, new THREE.Color(1.4, 1.6, 2)); lamp.position.set(3, 3.5, -9.5); s.add(lamp);
  const pm = new THREE.PMREMGenerator(E.renderer);
  REAL.env = pm.fromScene(s, 0.04).texture; pm.dispose();
  s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return REAL.env;
}

// Called by buildWorld right after the normal lights are made
function applyReal(scene, cfg, amb, sun) {
  const c = cfg.real; REAL.on = !!c; JUNGLE.chunks = [];
  E.renderer.toneMapping = c ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  E.renderer.toneMappingExposure = c ? c.exposure : 1;
  // Very sharp screens: cap the pixels drawn, since these worlds cost more to draw
  const touch = (typeof IS_TOUCH !== 'undefined' && IS_TOUCH), top = touch ? 1.4 : 2;
  E.renderer.setPixelRatio(Math.min(window.devicePixelRatio, c ? Math.min(top, c.jungle ? 1.25 : 1.5) : top)); REAL.avg = 16; REAL.wait = 0;
  if (!c) return;
  scene.environment = realEnv();
  amb.intensity = 0; // replaced by sky light, which is softer
  scene.add(new THREE.HemisphereLight(c.skyLight, c.groundLight, c.hemi));
  sun.color.set(c.moon); sun.intensity = c.moonPower;
  REAL.offset.fromArray(c.moonPos);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  scene.add(sun.target);
}

// Called by buildWorld once everything is in place
function finishReal(scene, cfg) {
  const c = cfg.real; if (!c) return;
  const touch = (typeof IS_TOUCH !== 'undefined' && IS_TOUCH);
  roughen(E.groundPlane.material, { world: true, scale: 3.4, bump: 0.12, grain: 0.7, stain: 0.75, stainColor: c.dirt });
  scene.traverse(o => {
    if (o.type === 'GridHelper') o.visible = false; // no more graph-paper floor
    const kind = o.userData.kind;
    if (kind === 'wall') roughen(o.material, { world: true, scale: 3.2, bump: 0.035, grain: 0.4, stain: 0.55, stainColor: c.wallStain });
    if (kind === 'rock') {
      o.geometry.dispose(); o.geometry = realRockGeo(); o.receiveShadow = true; o.material.roughness = 0.95;
      roughen(o.material, { world: true, scale: 5, bump: 0.09, grain: 0.7, stain: 0.4, stainColor: c.dirt });
    }
  });
  const skin = (obj, o) => obj && obj.traverse(m => { if (m.isMesh && m.material && !m.material.transparent) roughen(m.material, o); });
  E.enemies.forEach(en => skin(en.mesh, { scale: 7, bump: 0.02, grain: 0.35 }));
  skin(E.player, { scale: 26, bump: 0.006, grain: 0.14 });

  (E.merchants || []).forEach(m => skin(m.mesh, { scale: 13, bump: 0.012, grain: 0.3 }));

  if (c.jungle) buildJungle(scene, cfg, c, touch);
  else { scatterGround(scene, c, touch); addNightSky(scene); addFloodlights(scene, c, touch); }
}

// Pebbles and dry grass on open ground (just for looks, you walk through them)
function scatterGround(scene, c, touch) {
  const spots = n => { const a = []; for (let g = 0; a.length < n && g < n * 6; g++) { const x = 1 + Math.random() * (E.cols - 2), z = 1 + Math.random() * (E.rows - 2); if (E.map[Math.floor(z)][Math.floor(x)] === 0) a.push([x, z]); } return a; };
  const put = (geo, mat, pts, size, flat) => {
    const im = new THREE.InstancedMesh(geo, mat, pts.length), o = new THREE.Object3D();
    pts.forEach(([x, z], i) => { const s = size * (0.5 + Math.random()); o.position.set(x, flat ? s * 0.12 : 0, z); o.rotation.set(0, Math.random() * 6.28, 0); o.scale.set(s, s * (flat ? 0.6 : 0.7 + Math.random() * 0.6), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; scene.add(im);
  };
  put(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: c.pebble, roughness: 1 }), spots(touch ? 150 : 700), 0.14, true);
  put(grassTuft(), new THREE.MeshStandardMaterial({ color: c.grass, roughness: 1, side: THREE.DoubleSide }), spots(touch ? 250 : 1100), 1, false);
}
// One tuft of grass = nine thin bent blades
function grassTuft() {
  const v = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.05 + (i % 3) * 0.035, lean = 0.1 + (i % 4) * 0.05, h = 0.26 + (i % 5) * 0.05, w = 0.014;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    v.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
  }
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); // lit from above, like the ground
  return blade;
}

// Stars and far-off desert mountains beyond the wall
function addNightSky(scene) {
  const p = [], col = [];
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * 6.283, y = Math.pow(Math.random(), 1.4) * 0.9 + 0.02, r = Math.sqrt(1 - y * y), b = 0.35 + Math.pow(Math.random(), 3) * 0.65, warm = Math.random();
    p.push(E.cols / 2 + Math.cos(a) * r * 130, y * 130, E.rows / 2 + Math.sin(a) * r * 130);
    col.push(b * (0.8 + warm * 0.2), b * 0.9, b * (1.05 - warm * 0.25));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, fog: false })));
  [[0x0d1526, 78, 11, 1.7], [0x080d19, 62, 7, 4.2]].forEach(([color, dist, high, seed]) => {
    const v = [], n = 90, cx = E.cols / 2, cz = E.rows / 2;
    const top = i => high * (0.45 + 0.3 * Math.sin(i * 0.42 + seed) + 0.17 * Math.sin(i * 1.13 + seed * 2) + 0.08 * Math.sin(i * 2.9 + seed));
    const pt = (i, y) => { const a = i / n * 6.2832; return [cx + Math.cos(a) * dist, y, cz + Math.sin(a) * dist]; };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = pt(i, -3), B = pt(j, -3), C = pt(j, top(j)), D = pt(i, top(i)); v.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    scene.add(new THREE.Mesh(m, new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide })));
  });
}

// Security floodlights on the outer wall, shining into the base
function addFloodlights(scene, c, touch) {
  const W = E.cols, D = E.rows, metal = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.45, metalness: 0.7 });
  const lens = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const places = [[W * 0.2, 0.5, W * 0.24, D * 0.28], [W * 0.62, 0.5, W * 0.56, D * 0.32], [0.5, D * 0.72, W * 0.2, D * 0.68], [W - 0.5, D * 0.6, W * 0.8, D * 0.62]];
  places.slice(0, touch ? 2 : 4).forEach(([x, z, tx, tz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.4, 10), metal); pole.position.set(x, 3.2, z); pole.castShadow = true; scene.add(pole);
    const head = new THREE.Group(); head.position.set(x, 6.4, z); head.lookAt(tx, 0, tz);
    head.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.4), metal));
    [-0.4, 0.4].forEach(dx => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.23, 20), lens); l.position.set(dx, 0, 0.21); head.add(l); });
    const flare = realGlow(0xbfd4ff, 3.2); flare.position.z = 0.4; head.add(flare); scene.add(head);
    const spot = new THREE.SpotLight(c.flood, c.floodPower, 46, 0.62, 0.75, 1);
    spot.position.set(x, 6.4, z); spot.target.position.set(tx, 0, tz); scene.add(spot, spot.target);
  });
}

// On slow computers, draw slightly fewer pixels instead of getting choppy
function easeOff() {
  const now = performance.now(), dt = now - (REAL.last || now); REAL.last = now;
  if (dt <= 0 || dt > 250 || document.hidden) return;
  REAL.avg = (REAL.avg || 16) * 0.97 + dt * 0.03;
  if (REAL.avg > 42 && (REAL.wait = (REAL.wait || 0) + 1) > 60 && E.renderer.getPixelRatio() > 0.6) { E.renderer.setPixelRatio(E.renderer.getPixelRatio() * 0.8); REAL.avg = 16; REAL.wait = 0; }
}

// Called every frame: moon shadows follow the player so they stay sharp
function updateReal() {
  if (!REAL.on || !E.player || !E.sunLight) return;
  easeOff();
  const p = E.player.position, x = Math.round(p.x), z = Math.round(p.z) - 4;
  E.sunLight.target.position.set(x, 0, z);
  E.sunLight.position.set(x, 0, z).add(REAL.offset);
  updateJungle();
}
