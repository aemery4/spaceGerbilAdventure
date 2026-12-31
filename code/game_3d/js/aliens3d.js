// ════════════════════════════════════════
// js/aliens3d.js — the aliens of Area 51
// Three kinds, each keeping its own colour from p1-data.js:
//   Grey    — thin, long arms, huge black eyes
//   Drifter — a see-through floating bell with a glowing brain
//   Strider — four long bent legs and one giant eye
// Health, speed and damage are not changed here, only looks.
// ════════════════════════════════════════

const ALIEN = { geo: {}, time: { value: 0 } };

// ── Shape helpers ───────────────────────────────────────────────
// A smooth, tapering tube through some points (arms, legs, necks...)
function alienLimb(pts, radii, seg, around) {
  seg = seg || 16; around = around || 9;
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), fr = curve.computeFrenetFrames(seg, false);
  const pos = [], idx = [], p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, f = t * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), k = f - a, s = k * k * (3 - 2 * k);
    const edge = Math.max(0, 1 - Math.min(t, 1 - t) / 0.09), r = (radii[a] * (1 - s) + radii[a + 1] * s) * Math.sqrt(Math.max(0, 1 - edge * edge)) + 0.0004;
    curve.getPoint(t, p);
    for (let j = 0; j < around; j++) {
      const q = j / around * 6.28319, c = Math.cos(q) * r, d = Math.sin(q) * r, N = fr.normals[i], B = fr.binormals[i];
      pos.push(p.x + N.x * c + B.x * d, p.y + N.y * c + B.y * d, p.z + N.z * c + B.z * d);
      if (i < seg) { const o = i * around, j2 = (j + 1) % around; idx.push(o + j, o + j2, o + around + j, o + j2, o + around + j2, o + around + j); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A ball pushed into any shape by `bend`
function alienBlob(x, y, z, sx, sy, sz, bend, detail) {
  const W = detail || 30, H = Math.round(W * 0.7), g = new THREE.SphereGeometry(1, W, H), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (bend) bend(v); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let r = 0; r <= H; r++) { // hide the seam
    const a = r * (W + 1), b = a + W; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  g.translate(x, y, z); return g;
}
const alienDot = (x, y, z, r) => alienBlob(x, y, z, r, r, r, null, 8);
// Join shapes into one, painted darker on the back and paler in front
function alienJoin(list, ox, oy, oz) {
  const v = [], n = [], c = [];
  list.forEach(g => {
    const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nz = N.getZ(i), ny = N.getY(i);
      v.push(x - (ox || 0), y - (oy || 0), z - (oz || 0)); n.push(N.getX(i), ny, nz);
      const spot = Math.sin(x * 31 + 2 * Math.sin(y * 17)) * Math.sin(y * 27 + z * 23), k = 0.82 + 0.3 * nz - 0.06 * ny - (spot > 0.45 && nz < 0.45 ? 0.24 : 0);
      c.push(k, k, k);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
const alienShape = (name, build) => ALIEN.geo[name] || (ALIEN.geo[name] = build());

// ── Materials ───────────────────────────────────────────────────
function alienMaterials(color) {
  const hsl = color.getHSL({}), skin = new THREE.Color().setHSL(hsl.h, 0.3, 0.42), glow = new THREE.Color().setHSL(hsl.h, 1, 0.55);
  const m = {
    skin: new THREE.MeshStandardMaterial({ color: skin, vertexColors: true, roughness: 0.5, envMapIntensity: 1.3, emissive: glow.clone().multiplyScalar(0.16), emissiveIntensity: 0.5 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: glow, emissiveIntensity: 1.3 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x030306, roughness: 0.06, metalness: 0.3, envMapIntensity: 4 }),
    shine: new THREE.MeshBasicMaterial({ color: 0xdfe9ff }),
    hue: glow
  };
  m.glow.userData.rough = m.eye.userData.rough = true; // keep these smooth and shiny
  return m;
}

// ── The three kinds ─────────────────────────────────────────────
// Each is built standing on y = 0 and returns its moving parts.
function buildGrey(g, M, add) {
  const side = s => (s < 0 ? 'L' : 'R');
  const body = add(g, alienShape('greyBody', () => alienJoin([
    alienLimb([[0, 0.54, 0], [0, 0.7, -0.015], [0, 0.9, 0], [0, 1.02, 0.01], [0, 1.16, 0.03]], [0.085, 0.07, 0.125, 0.06, 0.042], 22, 14),
    ...[0, 1, 2].map(i => alienLimb([[-0.1, 0.9 - i * 0.055, 0.03], [0, 0.88 - i * 0.055, 0.105 - i * 0.012], [0.1, 0.9 - i * 0.055, 0.03]], [0.008, 0.013, 0.008], 10, 6))])), M.skin);
  add(g, alienShape('greyGlow', () => alienJoin([0, 1, 2, 3, 4].map(i => alienDot(0, 0.64 + i * 0.09, -0.085 - Math.sin(i * 0.8) * 0.035, 0.019)).concat(alienDot(0, 0.95, 0.118, 0.026)))), M.glow);
  const head = new THREE.Group(); head.position.set(0, 1.14, 0.03); g.add(head);
  add(head, alienShape('greyHead', () => alienJoin([alienBlob(0, 0.19, 0, 0.235, 0.25, 0.23, v => { // wide skull, tiny chin
    const low = Math.max(0, -v.y), up = Math.max(0, v.y + 0.2); v.x *= 1 - 0.68 * Math.pow(low, 1.25) + 0.05 * up; v.z *= v.z < 0 ? 1.18 + 0.2 * up - 0.5 * low : 1 - 0.32 * low;
    v.x *= 1 - 0.05 * Math.exp(-v.x * v.x * 60) * up; }, 40),
    alienLimb([[-0.035, 0.012, 0.166], [0, 0.006, 0.18], [0.035, 0.012, 0.166]], [0.004, 0.007, 0.004], 8, 6)])), M.skin);
  add(head, alienShape('greyEyes', () => alienJoin([-1, 1].map(s => { const e = alienBlob(0, 0, 0, 0.108, 0.066, 0.05, v => { v.y *= 1 - 0.45 * v.x * v.x; }, 24); e.rotateZ(s * 0.5); e.rotateY(s * 0.52); e.translate(s * 0.108, 0.165, 0.185); return e; }))), M.eye);
  add(head, alienShape('greyShine', () => alienJoin([-1, 1].map(s => alienDot(s * 0.098 + 0.02, 0.198, 0.232, 0.014)))), M.shine);
  add(head, alienShape('greyMarks', () => alienJoin([-1, 1].flatMap(s => [0, 1, 2].map(i => alienDot(s * (0.05 + i * 0.05), 0.4 - i * 0.022, 0.125 - i * 0.04, 0.015 - i * 0.002))))), M.glow);
  const arms = [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * 0.125, 0.95, 0); g.add(a);
    add(a, alienShape('greyArm' + side(s), () => alienJoin([alienLimb([[s * 0.1, 0.95, 0], [s * 0.185, 0.88, -0.01], [s * 0.255, 0.68, -0.04], [s * 0.255, 0.44, 0.08]], [0.045, 0.036, 0.024, 0.032, 0.02], 20),
      ...[-1, 0, 1].map(f => alienLimb([[s * 0.255, 0.455, 0.075], [s * 0.255 + f * 0.035, 0.38, 0.115], [s * 0.255 + f * 0.045, 0.28, 0.115]], [0.014, 0.011, 0.014], 10, 6))], s * 0.125, 0.95, 0)), M.skin);
    add(a, alienShape('greyTips' + side(s), () => alienJoin([-1, 0, 1].map(f => alienDot(s * 0.255 + f * 0.045, 0.285, 0.115, 0.019)), s * 0.125, 0.95, 0)), M.glow);
    return a;
  });
  const legs = [-1, 1].map(s => {
    const l = new THREE.Group(); l.position.set(s * 0.06, 0.58, 0); g.add(l);
    add(l, alienShape('greyLeg' + side(s), () => alienJoin([alienLimb([[s * 0.05, 0.6, 0], [s * 0.095, 0.34, 0.075], [s * 0.085, 0.13, -0.045], [s * 0.09, 0.03, 0]], [0.055, 0.045, 0.03, 0.022], 18),
      ...[-1, 0, 1].map(f => alienLimb([[s * 0.09, 0.035, -0.01], [s * 0.09 + f * 0.03, 0.03, 0.07], [s * 0.09 + f * 0.05, 0.012, 0.14]], [0.022, 0.016, 0.012], 8, 6))], s * 0.06, 0.58, 0)), M.skin);
    return l;
  });
  return { body, move(en, t, d, near) {
    g.rotation.x = 0.06 + near * 0.1; // leans in when it's after you
    legs.forEach((l, i) => { l.rotation.x = Math.sin(en.gait * 1.5 + i * Math.PI) * 0.5; });
    arms.forEach((a, i) => { a.rotation.x = -near * (1.15 + Math.sin(t * 5 + i * 2) * 0.12) - (1 - near) * Math.sin(en.gait * 1.5 + i * Math.PI) * 0.35; a.rotation.z = (i ? 1 : -1) * (0.04 + Math.sin(t * 1.7 + i) * 0.03); });
    head.rotation.set(-0.16 - near * 0.1, Math.sin(t * 0.7 + en.seed) * 0.3 * (1 - near), Math.sin(t * 0.9 + en.seed * 2) * 0.16);
    return 0.015 * Math.abs(Math.sin(en.gait * 1.5));
  } };
}

function buildDrifter(g, M, add) {
  const wob = v => { const k = 1 + 0.075 * Math.sin(v.x * 11 + 3 * Math.sin(v.y * 6)) * Math.cos(v.z * 9 + v.y * 5), cleft = 1 - 0.16 * Math.exp(-v.x * v.x * 90) * Math.max(0, v.y + 0.3); v.multiplyScalar(k * cleft); };
  const body = add(g, alienShape('brain', () => alienJoin([alienBlob(0, 1.04, -0.01, 0.2, 0.165, 0.22, wob, 44)])), new THREE.MeshStandardMaterial({ color: M.hue.clone().lerp(new THREE.Color(0xffffff), 0.25), vertexColors: true, roughness: 0.35, emissive: M.hue, emissiveIntensity: 0.5 }));
  add(g, alienShape('drifterFace', () => alienJoin([alienBlob(0, 0.8, 0.1, 0.23, 0.15, 0.25, v => { v.x *= 1 - 0.3 * Math.max(0, -v.y); }, 30)])), M.skin);
  add(g, alienShape('drifterEyes', () => alienJoin([[-0.15, 0.8, 0.28, 0.06], [0, 0.82, 0.345, 0.075], [0.15, 0.8, 0.28, 0.06]].map(([x, y, z, r]) => alienBlob(x, y, z, r, r * 1.2, r * 0.8, null, 18)))), M.eye);
  add(g, alienShape('drifterShine', () => alienJoin([[-0.135, 0.835, 0.325], [0.018, 0.865, 0.395], [0.165, 0.835, 0.325]].map(([x, y, z]) => alienDot(x, y, z, 0.013)))), M.shine);
  const bell = new THREE.Group(); bell.position.y = 0.92; g.add(bell);
  const film = new THREE.MeshStandardMaterial({ color: M.hue.clone().lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, roughness: 0.12, envMapIntensity: 3, emissive: M.hue, emissiveIntensity: 0.3 });
  film.onBeforeCompile = s => { // clear in the middle, bright at the edge, like jelly
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.a *= 0.14 + 0.72 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);`);
  };
  const skirt = add(bell, alienShape('bell', () => {
    const q = new THREE.LatheGeometry([[0.001, 0.36], [0.12, 0.345], [0.24, 0.285], [0.33, 0.18], [0.375, 0.05], [0.385, -0.05], [0.36, -0.1]].map(p => new THREE.Vector2(p[0], p[1])), 48), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.cos(a * 12) * Math.max(0, 0.2 - y) / 0.3; p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); }
    q.computeVertexNormals(); return q;
  }), film); skirt.castShadow = true;
  add(bell, alienShape('bellDots', () => alienJoin(Array.from({ length: 12 }, (_, i) => alienDot(Math.cos(i / 12 * 6.2832) * 0.385, -0.08, Math.sin(i / 12 * 6.2832) * 0.385, 0.021)))), M.glow);
  const wave = (m, amt) => { m.userData.rough = true; m.onBeforeCompile = s => {
    s.uniforms.uT = ALIEN.time;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hang = max(0.0, 0.8 - transformed.y), wa = atan(position.z, position.x) * 2.0;
      transformed.x += sin(uT * 2.6 + transformed.y * 7.0 + wa) * hang * ${amt};
      transformed.z += cos(uT * 2.1 + transformed.y * 6.0 + wa) * hang * ${amt};`); }; return m; };
  add(g, alienShape('tentacles', () => alienJoin(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.2832 + 0.5, c = Math.cos(a), s = Math.sin(a); return alienLimb([[c * 0.11, 0.8, s * 0.11], [c * 0.2, 0.6, s * 0.2], [c * 0.15, 0.36, s * 0.15], [c * 0.26, 0.12 + (i % 2) * 0.08, s * 0.26]], [0.045, 0.034, 0.022, 0.008], 22, 8); }))), wave(M.skin.clone(), '0.16'));
  add(g, alienShape('threads', () => alienJoin(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.2832, c = Math.cos(a), s = Math.sin(a); return alienLimb([[c * 0.36, 0.84, s * 0.36], [c * 0.33, 0.6, s * 0.33], [c * 0.37, 0.34 + (i % 3) * 0.07, s * 0.37]], [0.006, 0.006, 0.012], 14, 5); }))), wave(M.glow.clone(), '0.2'));
  return { body, move(en, t, d, near) {
    const beat = Math.sin(t * (3 + near * 2) + en.seed);
    bell.scale.set(1 + beat * 0.055, 1 - beat * 0.07, 1 + beat * 0.055);
    g.rotation.x = 0.1 + near * 0.16; g.rotation.z = Math.sin(t * 1.3 + en.seed) * 0.07;
    return 0.12 + Math.sin(t * 1.8 + en.seed) * 0.07 + beat * 0.02;
  } };
}

function buildStrider(g, M, add) {
  const trunk = new THREE.Group(); g.add(trunk);
  const body = add(trunk, alienShape('striderBody', () => alienJoin([
    alienBlob(0, 0.78, -0.05, 0.215, 0.2, 0.31, v => { v.y *= v.y > 0 ? 1.12 : 0.8; v.x *= 1 - 0.3 * Math.max(0, -v.z); v.y += 0.09 * Math.sin(v.z * 13) * Math.max(0, v.y); }, 40),
    ...[0, 1, 2, 3].map(i => alienLimb([[0, 0.92 - i * 0.035, 0.03 - i * 0.1], [0, 1.03 - i * 0.03, -0.03 - i * 0.11], [0, 1.09 - i * 0.05, -0.13 - i * 0.12]], [0.05 - i * 0.006, 0.026, 0.004], 10, 7)),
    ...[-1, 1].map(s => alienLimb([[s * 0.1, 0.66, 0.16], [s * 0.15, 0.55, 0.27], [s * 0.07, 0.48, 0.35], [s * 0.015, 0.47, 0.36]], [0.035, 0.03, 0.018, 0.005], 14, 7)),
    ...[-1, 1].map(s => alienLimb([[s * 0.09, 0.92, 0.13], [s * 0.16, 1.1, 0.16], [s * 0.23, 1.22, 0.24]], [0.02, 0.011, 0.012], 12, 6)),
    alienLimb([[-0.15, 0.86, 0.17], [0, 0.985, 0.215], [0.15, 0.86, 0.17]], [0.02, 0.045, 0.02], 14, 8)])), M.skin);
  const eye = new THREE.Group(); eye.position.set(0, 0.81, 0.17); trunk.add(eye);
  add(eye, alienShape('bigEye', () => alienJoin([alienBlob(0, 0, 0, 0.155, 0.155, 0.155, null, 30)])), M.eye);
  const iris = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: M.hue, emissiveIntensity: 1.1 }); iris.userData.rough = true;
  add(eye, alienShape('iris', () => alienJoin([alienBlob(0, 0, 0.062, 0.105, 0.105, 0.105, null, 26)])), iris);
  add(eye, alienShape('pupil', () => alienJoin([alienBlob(0, 0, 0.13, 0.026, 0.086, 0.052, null, 18)])), M.eye);
  add(trunk, alienShape('striderGlow', () => alienJoin([-1, 1].flatMap(s => [alienDot(s * 0.23, 1.22, 0.24, 0.036), ...[0, 1, 2].map(i => alienDot(s * (0.195 - i * 0.02), 0.84, -0.03 - i * 0.1, 0.022))]))), M.glow);
  add(eye, alienShape('striderShine', () => alienJoin([alienDot(0.05, 0.075, 0.142, 0.018)])), M.shine);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz], i) => {
    const l = new THREE.Group(); l.position.set(sx * 0.14, 0.76, sz * 0.12 - 0.05); g.add(l);
    add(l, alienShape('striderLeg' + i, () => alienJoin([alienLimb([[0, 0, 0], [sx * 0.17, 0.27, sz * 0.09], [sx * 0.3, 0.2, sz * 0.18], [sx * 0.36, -0.3, sz * 0.24], [sx * 0.42, -0.75, sz * 0.3]], [0.055, 0.042, 0.05, 0.026, 0.007], 26, 8)])), M.skin);
    add(l, alienShape('striderKnee' + i, () => alienJoin([alienDot(sx * 0.265, 0.292, sz * 0.15, 0.03)])), M.glow);
    return l;
  });
  return { body, move(en, t, d, near) {
    legs.forEach((l, i) => { const p = en.gait * 2.2 + (i === 0 || i === 3 ? 0 : Math.PI), side = i % 2 ? 1 : -1; l.rotation.y = side * Math.sin(p) * 0.3; l.rotation.z = side * Math.max(0, Math.cos(p)) * 0.2; });
    trunk.position.y = Math.sin(en.gait * 4.4) * 0.018 - near * 0.05; trunk.rotation.z = Math.sin(en.gait * 2.2) * 0.05; trunk.rotation.x = Math.sin(t * 1.4 + en.seed) * 0.04;
    eye.rotation.set(-0.22, Math.sin(t * 1.1 + en.seed) * 0.45 * (1 - near), 0);
    return 0;
  } };
}

// Keep the whole alien, not just its middle, out of the walls. Pushes from
// opposite sides cancel out, so it settles in the middle of a narrow gap.
function keepOffWalls(pos, reach) {
  for (let pass = 0; pass < 2; pass++) {
    let left = 0, right = 0, up = 0, down = 0;
    const cx = Math.floor(pos.x), cz = Math.floor(pos.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (!isSolid(x + 0.5, z + 0.5)) continue;
      const dx = pos.x - Math.max(x, Math.min(x + 1, pos.x)), dz = pos.z - Math.max(z, Math.min(z + 1, pos.z)), d = Math.hypot(dx, dz);
      if (d < 1e-5 || d >= reach) continue;
      const px = dx / d * (reach - d), pz = dz / d * (reach - d);
      right = Math.max(right, px); left = Math.min(left, px); down = Math.max(down, pz); up = Math.min(up, pz);
    }
    pos.x += left + right; pos.z += up + down;
  }
}

// ── Called by the engine ────────────────────────────────────────
function makeAreaAlien(size, color, n) {
  const mesh = new THREE.Group(), g = new THREE.Group(), M = alienMaterials(color), scale = size / 0.38;
  g.scale.setScalar(scale); g.position.y = -size; mesh.add(g);
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; m.receiveShadow = !mat.transparent; to.add(m); return m; };
  const a = [buildGrey, buildDrifter, buildStrider][n % 3](g, M, add);
  mesh.userData.body = a.body;
  const reach = [0.74, 0.58, 0.76][n % 3] * scale; // how far each kind sticks out from its middle
  mesh.userData.alien = (en, dt, d, hostile) => {
    if (en.seed === undefined) { en.seed = Math.random() * 6; en.gait = en.seed; en.near = 0; en.face = mesh.rotation.y; }
    keepOffWalls(mesh.position, reach);
    const p = E.player.position;
    if (hostile && d < 6) mesh.rotation.y = Math.atan2(p.x - mesh.position.x, p.z - mesh.position.z); // look at you even when a wall is in the way
    ALIEN.time.value = E.time; en.gait += dt * en.speed * 2.4;
    en.near += ((hostile && d < 6 ? 1 : 0) - en.near) * Math.min(1, dt * 4);
    const turn = Math.atan2(Math.sin(mesh.rotation.y - en.face), Math.cos(mesh.rotation.y - en.face)); // turn smoothly
    en.face += turn * Math.min(1, dt * 7); mesh.rotation.y = en.face; mesh.rotation.z = 0;
    // Only the picture moves up and down; the spot you hit stays where it was
    g.position.y = -mesh.position.y + a.move(en, E.time, d, en.near) * scale;
    g.position.z = -[0.16, 0.14, 0][n % 3] * en.near * scale; // balance the lean, so it doesn't tip into things
    M.glow.emissiveIntensity = 1.15 + Math.sin(E.time * (2 + en.near * 5) + en.seed) * 0.4;
  };
  return mesh;
}
