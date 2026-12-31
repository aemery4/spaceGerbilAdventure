// ════════════════════════════════════════
// js/wildlife3d.js — the creatures of Jungle Zorbax
// Monkeys, the Jungle King, stone golems, lizards, panthers and parrots.
// Each has real joints, and its feet are planted from how fast it really moves.
// Uses the shape helpers in aliens3d.js. Health, speed and damage are not
// changed here, only looks. (The villagers are in villagers3d.js.)
// ════════════════════════════════════════

const WILD = { geo: {}, eye: null };
const wildShape = (name, build) => WILD.geo[name] || (WILD.geo[name] = build());
const wildMix = (a, b, k) => a + (b - a) * k;
const wildClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ── Shapes ──────────────────────────────────────────────────────
// Join [shape, colour] pairs into one shape. A colour can also be a function
// (x, y, z, nx, ny, nz, out) that paints each point, for spots and stripes.
// Colours are stored compared to `base`, the material's own colour.
function wildJoin(base, list) {
  const B = new THREE.Color(base), v = [], n = [], c = [], col = new THREE.Color(), lo = x => Math.max(x, 0.02);
  list.forEach(([g, color]) => {
    const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal, own = q.attributes.color, fn = typeof color === 'function';
    if (!fn) col.set(color);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      if (fn) color(x, y, z, nx, ny, nz, col);
      const k = own ? own.getX(i) : 0.94 + 0.1 * Math.sin(x * 41 + 2 * Math.sin(y * 23)) * Math.sin(y * 37 + z * 31);
      v.push(x, y, z); n.push(nx, ny, nz); c.push(col.r * k / lo(B.r), col.g * k / lo(B.g), col.b * k / lo(B.b));
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
// Tufts of fur growing out of a shape, combed towards `flow`
function wildHair(shape, count, len, wide, flow, keep) {
  const q = shape.index ? shape.toNonIndexed() : shape, P = q.attributes.position, N = q.attributes.normal, sum = [], v = [], n = [], c = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), nor = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), f = new THREE.Vector3(flow[0], flow[1], flow[2]);
  let total = 0;
  for (let i = 0; i < P.count; i += 3) { A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1).sub(A); C.fromBufferAttribute(P, i + 2).sub(A); total += B.cross(C).length(); sum.push(total); }
  for (let h = 0; h < count; h++) {
    const want = Math.random() * total; let a = 0, b = sum.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (sum[m] < want) a = m + 1; else b = m; }
    let r = Math.random(), s = Math.random(); if (r + s > 1) { r = 1 - r; s = 1 - s; }
    const i = a * 3, blend = (attr, out) => out.fromBufferAttribute(attr, i).multiplyScalar(1 - r - s).addScaledVector(B.fromBufferAttribute(attr, i + 1), r).addScaledVector(C.fromBufferAttribute(attr, i + 2), s);
    blend(P, A); blend(N, nor).normalize();
    if (keep && !keep(A.x, A.y, A.z, nor)) continue;
    dir.copy(f).addScaledVector(nor, -f.dot(nor)); dir.x += (Math.random() - 0.5) * 0.7; dir.y += (Math.random() - 0.5) * 0.7; dir.z += (Math.random() - 0.5) * 0.7;
    dir.normalize().addScaledVector(nor, 0.3 + Math.random() * 0.35).normalize();
    side.crossVectors(dir, nor).normalize().multiplyScalar(wide * (0.6 + Math.random() * 0.8));
    const l = len * (0.6 + Math.random() * 0.8), k = 0.66 + Math.random() * 0.62;
    A.addScaledVector(nor, -0.15 * len);
    v.push(A.x - side.x, A.y - side.y, A.z - side.z, A.x + side.x, A.y + side.y, A.z + side.z, A.x + dir.x * l, A.y + dir.y * l, A.z + dir.z * l);
    for (let j = 0; j < 3; j++) { n.push(nor.x, nor.y, nor.z); const t = j === 2 ? k * 1.15 : k * 0.85; c.push(t, t, t); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
const furry = (shape, color, count, len, flow, keep) => [[shape, color], [wildHair(shape, count, len, len * 0.13, flow, keep), color]];
// A chiselled boulder
function wildRock(seed, x, y, z, sx, sy, sz) {
  let s = seed * 7919 + 13; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), cuts = [], g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < 15; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - u * u); cuts.push([new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a)), 0.76 + rnd() * 0.2]); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let r = 1;
    cuts.forEach(([n, h]) => { const c = v.dot(n); if (c > 0.05) r = Math.min(r, h / c); });
    p.setXYZ(i, x + v.x * r * sx, y + v.y * r * sy, z + v.z * r * sz);
  }
  g.computeVertexNormals(); return g;
}
// A feather lying flat, pointing at angle `a` (0 = backwards, + = outwards)
function wildFeather(x, y, z, a, len, wide) {
  const v = [], n = [], W = [0.45, 0.9, 1, 0.85, 0.05], pt = (i, s) => { const t = i / 4, w = W[i] * wide * s, dx = Math.sin(a), dz = -Math.cos(a); return [x + dx * len * t - dz * w, y - 0.12 * len * t * t, z + dz * len * t + dx * w]; };
  for (let i = 0; i < 4; i++) {
    const A = pt(i, -1), B = pt(i, 1), C = pt(i + 1, 1), D = pt(i + 1, -1);
    [[A, B, C, 1], [A, C, D, 1], [A, C, B, -1], [A, D, C, -1]].forEach(([p, q, r, up]) => {
      const flip = ((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])) * up < 0 ? -up : up;
      v.push(...p, ...q, ...r); for (let j = 0; j < 3; j++) n.push(0, flip, 0);
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}

// ── Materials and joints ────────────────────────────────────────
function wildMat(color, rough, o, vary) {
  const c = new THREE.Color(color); if (vary) c.multiplyScalar(0.86 + Math.random() * 0.28); // no two are quite the same
  const m = new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: rough, emissive: new THREE.Color(color).multiplyScalar(0.16), emissiveIntensity: 0.5 });
  if (REAL.on) roughen(m, o);
  return m;
}
// Wet, shiny eyes, shared by everything. The colours are painted on.
function wildEye() {
  if (!WILD.eye) { WILD.eye = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.08, envMapIntensity: 2.5 }); WILD.eye.userData.rough = true; }
  return WILD.eye;
}
function wildGlow(color, power) { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: power }); m.userData.rough = true; return m; }
const wildJoint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
const wildAdd = (parent, name, mat, base, build) => { const m = new THREE.Mesh(wildShape(name, () => wildJoin(base, build())), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
// Two eyeballs with a coloured iris, a pupil and a glint
const wildEyes = (x, y, z, r, iris, slit) => [-1, 1].flatMap(s => [[alienDot(s * x, y, z, r), iris], [alienBlob(s * (x + r * 0.12), y, z + r * 0.62, r * (slit ? 0.16 : 0.5), r * (slit ? 0.7 : 0.5), r * 0.5, null, 8), 0x050505], [alienDot(s * x + r * 0.3, y + r * 0.42, z + r * 0.82, r * 0.17), 0xffffff]]);

// Bend a two-part limb so its end lands on (ty, tz), measured from the hip or
// shoulder. k = 1 bends like a knee, -1 like an elbow. par = the parent's tilt.
function wildReach(limb, par, ty, tz, l1, l2, k, pitch) {
  const d = wildClamp(Math.hypot(ty, tz), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.003), ac = v => Math.acos(wildClamp(v, -1, 1));
  const A = ac((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), B = ac((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d)), top = Math.atan2(-tz, -ty) - k * A;
  limb.up.rotation.x = top - par; limb.low.rotation.x = k * (A + B); limb.end.rotation.x = (pitch || 0) - top - k * (A + B);
}
// Where a foot is during a step: on the ground sliding back, then lifted forward
function wildStep(phase, stride, lift) {
  const p = phase - Math.floor(phase); if (p < 0.6) return [0, stride * (1 - 2 * p / 0.6)];
  const u = (p - 0.6) / 0.4, e = u * u * (3 - 2 * u); return [lift * Math.sin(u * Math.PI), stride * (2 * e - 1)];
}

// Wraps a creature so the engine can use it. o: { reach, stride, fly, pose }
function wildCreature(size, nominal, o, build) {
  const mesh = new THREE.Group(), g = new THREE.Group(), scale = size / nominal; g.scale.setScalar(scale); g.position.y = o.fly ? 0 : -size; mesh.add(g);
  const made = build(g), st = { t: Math.random() * 20, seed: Math.random() * 6, phase: Math.random(), v: 0, go: 0, near: 0, rear: 0, sleep: 0 };
  mesh.userData.body = made.body; mesh.userData.stand = size; made.pose(st, {}, 99);
  mesh.userData.alien = (en, dt, d, hostile) => {
    const p = mesh.position, me = E.player.position, chase = hostile && d < 6 && !en.dormant;
    if (o.reach) keepOffWalls(p, o.reach * scale);
    if (st.x === undefined) { st.x = p.x; st.z = p.z; st.face = mesh.rotation.y; }
    const v = dt > 0 ? Math.hypot(p.x - st.x, p.z - st.z) / dt : 0; st.x = p.x; st.z = p.z;
    if (!en.boss && chase) mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z);
    const turn = Math.atan2(Math.sin(mesh.rotation.y - st.face), Math.cos(mesh.rotation.y - st.face));
    st.face += turn * Math.min(1, dt * 7); mesh.rotation.y = st.face; mesh.rotation.z = 0;
    g.visible = d < 46; if (!g.visible) return; // lost in the mist
    st.t += dt; st.v += (Math.min(v, 9) - st.v) * Math.min(1, dt * 10); st.go += ((st.v > 0.2 ? 1 : 0) - st.go) * Math.min(1, dt * 8);
    st.near += ((chase ? 1 : 0) - st.near) * Math.min(1, dt * 4); st.phase += dt * st.v * 0.3 / (o.stride * scale);
    // Only the picture is moved, so the spot you hit stays where it was
    if (!o.fly) g.position.y = (en.mode === 'jump' ? p.y - size : 0) - p.y;
    made.pose(st, en, d, dt);
  };
  return mesh;
}

// ── Monkeys and the Jungle King ─────────────────────────────────
const MONKEY = { name: 'monkey', fur: 0x7a4a24, dark: 0x4d2c14, pale: 0xa9774a, skin: 0xb98a68, skinDark: 0x7d5640, hip: 0.4, back: -0.22, spine: 0.44, a1: 0.29, a2: 0.28, l1: 0.215, l2: 0.215, hipW: 0.085, armW: 0.125, sole: 0.03, quad: 1.08, up: 0.22, stride: 0.15, lift: 0.09, hs: 1, r: 1 };
const KING = { name: 'king', fur: 0x3d2815, dark: 0x2a1a0d, pale: 0xa39a8c, skin: 0x3d2d25, skinDark: 0x241a16, hip: 0.8, back: -0.45, spine: 1.0, a1: 0.7, a2: 0.66, l1: 0.42, l2: 0.38, hipW: 0.25, armW: 0.46, sole: 0.06, quad: 0.82, up: 0.1, stride: 0.3, lift: 0.14, hs: 1.85, r: 2.75, king: true };

function apeHead(D) {
  const k = D.king, list = [
    ...furry(alienBlob(0, 0.09, -0.015, 0.128, 0.13, 0.14, v => { if (k) { const c = Math.max(0, v.y) * Math.exp(-v.x * v.x * 5); v.y += 0.45 * c * (0.6 - 0.5 * v.z); } }, 30), D.fur, k ? 700 : 380, k ? 0.035 : 0.05, [0, 0.3, -1], (x, y, z) => z < 0.05),
    [alienBlob(0, 0.075, 0.075, 0.098, 0.1, 0.062, null, 24), D.skin],
    [alienLimb([[-0.092, 0.095, 0.095], [-0.045, 0.128, 0.136], [0, 0.118, 0.142], [0.045, 0.128, 0.136], [0.092, 0.095, 0.095]], [0.016, k ? 0.034 : 0.022, k ? 0.028 : 0.018, k ? 0.034 : 0.022, 0.016], 20, 9), k ? D.skinDark : D.skin],
    [alienBlob(0, 0.012, 0.135, 0.08, 0.06, k ? 0.07 : 0.078, v => { v.x *= 1 - 0.18 * Math.max(0, v.z); }, 26), (x, y, z, nx, ny, nz, c) => c.set(D.skin).lerp(new THREE.Color(D.skinDark), k ? 0.35 : 0.1)],
    [alienBlob(0, 0.052, k ? 0.192 : 0.19, k ? 0.042 : 0.024, 0.016, 0.016, null, 14), D.skinDark],
    ...[-1, 1].map(s => [alienDot(s * (k ? 0.021 : 0.011), 0.047, k ? 0.206 : 0.204, k ? 0.011 : 0.006), 0x0c0705]),
    [alienLimb([[-0.066, 0.006, 0.172], [-0.03, -0.007, 0.2], [0, -0.004, 0.208], [0.03, -0.007, 0.2], [0.066, 0.006, 0.172]], [0.003, 0.0055, 0.0055, 0.0055, 0.003], 18, 6), 0x1c0d09],
    ...[-1, 1].flatMap(s => [[alienBlob(s * 0.138, 0.078, -0.01, 0.018, k ? 0.03 : 0.044, k ? 0.024 : 0.036, null, 16), D.skinDark], [alienBlob(s * 0.147, 0.078, 0.004, 0.011, k ? 0.018 : 0.028, k ? 0.014 : 0.022, null, 12), D.skin]])
  ];
  if (k) list.push(...[-1, 1].map(s => [alienLimb([[s * 0.036, -0.022, 0.186], [s * 0.037, 0.004, 0.203], [s * 0.034, 0.034, 0.203]], [0.009, 0.009, 0.002], 8, 6), 0xe9dfc4]));
  else list.push([wildHair(alienBlob(0, 0.03, 0.02, 0.12, 0.09, 0.08, null, 18), 220, 0.055, 0.007, [0, -0.6, -0.6], (x, y, z) => Math.abs(x) > 0.07), D.pale]);
  list.forEach(e => e[0].scale(D.hs, D.hs, D.hs)); return list;
}
function apeTrunk(D) {
  const L = D.spine, r = D.r, k = D.king;
  const body = alienLimb([[0, -0.1 * r * 0.6, 0], [0, L * 0.2, 0.02 * r], [0, L * 0.55, 0], [0, L * 0.85, 0], [0, L * 1.12, 0.015 * r]], k ? [0.29, 0.37, 0.36, 0.4, 0.2] : [0.105, 0.125, 0.128, 0.122, 0.07], 26, 20);
  if (k) body.scale(1.24, 1, 0.92);
  const paint = (x, y, z, nx, ny, nz, c) => { c.set(D.fur); if (k) c.lerp(new THREE.Color(D.pale), 0.8 * wildClamp(-nz * 1.6, 0, 1) * wildClamp(1.2 - Math.abs(y / L - 0.35) * 2.2, 0, 1)); else c.lerp(new THREE.Color(D.pale), wildClamp(nz * 1.5 - 0.5, 0, 0.75)); };
  const out = furry(body, paint, k ? 3400 : 1100, k ? 0.075 : 0.045, [0, -1, 0]);
  if (k) out.push([alienBlob(0, L * 0.78, 0.235, 0.38, 0.21, 0.135, v => { v.z *= 1 - 0.2 * Math.exp(-v.x * v.x * 70); if (v.y < 0) v.y *= 1 - 0.25 * Math.exp(-v.x * v.x * 9); }, 34), D.skin]); // bare leathery chest
  return out;
}
const apeLimb = (D, l, a, b, c, hair) => furry(alienLimb([[0, 0.05 * D.r, 0], [0, -l * 0.35, 0], [0, -l, 0], [0, -l - 0.02 * D.r, 0]], [a * D.r, b * D.r, c * D.r, c * D.r * 0.9], 16, 11), D.fur, hair * (D.king ? 3 : 1.3), D.king ? 0.07 : 0.042, [0, -1, -0.25]);
function apePaw(D, foot) {
  const r = D.r, w = foot ? 0.03 : 0.028;
  return [[alienBlob(0, -0.006 * r, 0.015 * r, w * r, 0.02 * r, (foot ? 0.058 : 0.04) * r, null, 18), D.skinDark],
    ...[-1.5, -0.5, 0.5, 1.5].map(i => [alienLimb([[i * 0.014 * r, -0.004 * r, 0.04 * r], [i * 0.018 * r, 0.004 * r, 0.075 * r], [i * 0.019 * r, -0.014 * r, 0.1 * r]], [0.01 * r, 0.0095 * r, 0.007 * r], 9, 6), D.skinDark]),
    [alienLimb([[0.02 * r, -0.004 * r, 0.0], [0.042 * r, -0.004 * r, 0.03 * r], [0.044 * r, -0.012 * r, 0.052 * r]], [0.011 * r, 0.01 * r, 0.007 * r], 8, 6), D.skinDark]];
}
function buildApe(g, D) {
  const mat = wildMat(D.fur, 0.85, { scale: 9, bump: 0.025, grain: 0.4 }, true), n = D.name, add = (p, name, b) => wildAdd(p, n + name, mat, D.fur, b);
  const hips = wildJoint(g, 0, D.hip, D.back), trunk = wildJoint(hips, 0, 0, 0), body = add(trunk, 'Trunk', () => apeTrunk(D)), head = wildJoint(trunk, 0, D.spine * 1.13, 0.03 * D.r);
  add(head, 'Head', () => apeHead(D));
  wildAdd(head, n + 'Eyes', D.king ? wildGlowEye() : wildEye(), 0xffffff, () => wildEyes(0.041 * D.hs, 0.087 * D.hs, 0.128 * D.hs, (D.king ? 0.015 : 0.02) * D.hs, D.king ? 0xff4a18 : 0x8a4a14));
  const limb = (parent, x, y, z, l1, l2, kind) => {
    const up = wildJoint(parent, x, y, z), low = wildJoint(up, 0, -l1, 0), end = wildJoint(low, 0, -l2, 0), arm = kind === 'Arm';
    add(up, kind + 'Up', () => apeLimb(D, l1, arm ? 0.05 : 0.066, arm ? 0.047 : 0.06, 0.036, 170)); add(low, kind + 'Low', () => apeLimb(D, l2, 0.036, arm ? 0.043 : 0.034, 0.024, 190)); add(end, kind + 'End', () => apePaw(D, !arm));
    if (arm) add(up, 'Shoulder' + (x < 0 ? 'R' : 'L'), () => furry(alienBlob(-Math.sign(x) * 0.022 * D.r, 0.002 * D.r, 0, 0.072 * D.r, 0.078 * D.r, 0.07 * D.r, null, 22), D.fur, D.king ? 420 : 130, D.king ? 0.075 : 0.045, [0, -1, -0.2])); // rounded shoulder
    return { up, low, end };
  };
  const arms = [-1, 1].map(s => limb(trunk, s * D.armW, D.spine * 0.92, 0, D.a1, D.a2, 'Arm')), legs = [-1, 1].map(s => limb(hips, s * D.hipW, -0.01, 0, D.l1, D.l2, 'Leg'));
  let tail = null, tip = null;
  if (!D.king) {
    tail = wildJoint(hips, 0, 0.04, -0.07); tip = wildJoint(tail, 0, 0.2, -0.36);
    add(tail, 'Tail', () => furry(alienLimb([[0, 0, 0.03], [0, -0.03, -0.14], [0, 0.03, -0.29], [0, 0.2, -0.36], [0, 0.24, -0.36]], [0.036, 0.032, 0.028, 0.025, 0.024], 22, 9), D.fur, 220, 0.04, [0, 0, -1]));
    add(tip, 'Tip', () => furry(alienLimb([[0, -0.03, 0], [0, 0.16, 0.02], [0, 0.3, 0.12], [0, 0.27, 0.24], [0, 0.17, 0.23]], [0.025, 0.023, 0.021, 0.019, 0.012], 22, 9), D.dark, 220, 0.04, [0, 1, 0.3]));
  }
  const pose = (st, en, d, dt) => {
    const k = Math.min(1, (dt || 0) * (D.king ? 6 : 7)), t = st.t + st.seed, mode = en.mode, beat = D.king && mode === 'telegraph', fly = mode === 'jump';
    st.rear += ((D.king ? beat || fly || !dt : st.near > 0.5 && d < 2.6) - st.rear) * (dt ? k : 1);
    st.sleep += ((en.dormant ? 1 : 0) - st.sleep) * (dt ? Math.min(1, dt * 1.6) : 1); st.air = wildMix(st.air || 0, fly ? 1 : 0, k);
    const breathe = Math.sin(t * (st.near > 0.5 ? 4 : 1.8)), r = st.rear, z = st.sleep, a = wildMix(D.quad, D.up, r) + z * 0.22 + breathe * 0.012, m = st.go * (1 - r * 0.4);
    const bob = Math.sin(st.phase * 12.566) * D.lift * 0.14 * m - z * D.hip * 0.42 - (1 - r) * st.near * 0.02 * D.r, hy = D.hip + bob + r * D.hip * 0.04, hz = wildMix(D.back, -0.03 * D.r, r);
    hips.position.set(0, hy, hz); hips.rotation.y = Math.sin(st.phase * 6.2832) * 0.1 * m; trunk.rotation.x = a;
    body.scale.set(1 + breathe * 0.012, 1, 1 + breathe * 0.02);
    const sy = Math.cos(a) * D.spine * 0.92, sz = Math.sin(a) * D.spine * 0.92;
    legs.forEach((l, i) => {
      const [up, fz] = wildStep(st.phase + i * 0.5, D.stride, D.lift); l.up.rotation.z = (i ? 1 : -1) * (0.06 + z * 0.5);
      wildReach(l, 0, -(hy - 0.01) + D.sole + up * m + st.air * D.hip * 0.35, wildMix(0.02 * D.r, fz, m) + z * 0.12 * D.r + st.air * 0.1 * D.r, D.l1, D.l2, 1, st.air * 0.5);
    });
    arms.forEach((l, i) => {
      const [up, fz] = wildStep(st.phase + 0.25 + i * 0.5 + 0.25, D.stride, D.lift), s = i ? 1 : -1;
      const gy = -(hy + sy) + D.sole + up * m, gz = wildMix(0.05 * D.r, fz, m) + z * 0.05 * D.r;
      let ry, rz, side;
      if (D.king) { const hit = Math.abs(Math.sin(st.t * 13 + i * 1.57)); ry = wildMix(-0.12 + hit * 0.12, 0.9, st.air); rz = wildMix(0.4 + hit * 0.36, 0.5, st.air); side = wildMix(-0.3, 0.25, st.air); if (!dt) { ry = -0.95; rz = 0.35; side = 0.12; } }
      else { ry = 0.02 + Math.sin(st.t * 9 + i * 2.6) * 0.13; rz = 0.46 + Math.cos(st.t * 9 + i * 2.6) * 0.06; side = 0.12; }
      l.up.rotation.z = s * wildMix(0.07, side, r); wildReach(l, a, wildMix(gy, ry, r), wildMix(gz, rz, r), D.a1, D.a2, -1, 0);
    });
    const look = Math.sin(t * 0.6) * Math.sin(t * 0.23) * 0.7 * (1 - st.near) * (1 - z);
    head.rotation.set(-a + 0.06 + z * 0.75 - st.air * 0.3 - (beat ? 0.25 : 0), look, Math.sin(t * 0.9) * 0.1 * (1 - z));
    if (tail) { tail.rotation.set(-0.12 * r, Math.sin(t * 1.6) * 0.25, 0); tip.rotation.set(Math.sin(t * 1.3) * 0.12, 0, Math.sin(t * 1.6 - 0.8) * 0.35); }
  };
  return { body, pose, arms };
}
// The King's burning eyes
function wildGlowEye() {
  if (!WILD.hot) { WILD.hot = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.1, emissive: 0xff3a10, emissiveIntensity: 0.55 }); WILD.hot.userData.rough = true; }
  return WILD.hot;
}
function makeMonkeyMesh(size) { return wildCreature(size, 0.45, { reach: 0.52, stride: MONKEY.stride }, g => buildApe(g, MONKEY)); }
function makeApeBossMesh(size) { return wildCreature(size, 0.95, { stride: KING.stride }, g => buildApe(g, KING)); }

// ── Stone golem: boulders held together by old magic ────────────
const GOLEM = { stone: 0x747b70, hip: 0.6, l1: 0.26, l2: 0.25, a1: 0.38, a2: 0.4 };
function makeGolemMesh(size) {
  return wildCreature(size, 0.6, { reach: 0.78, stride: 0.17 }, g => {
    const C = GOLEM.stone, mat = wildMat(C, 0.95, { scale: 6, bump: 0.09, grain: 0.75 }, true), add = (p, name, b) => wildAdd(p, 'golem' + name, mat, C, b);
    const moss = (tone) => (x, y, z, nx, ny, nz, c) => { c.set(C).multiplyScalar(tone); const m = ny * 1.3 - 0.35 + 0.45 * Math.sin(x * 13 + z * 9 + tone * 20) * Math.sin(z * 11 - x * 5); if (m > 0.2) c.lerp(new THREE.Color(0x3f6424), wildClamp(m * 1.6, 0, 0.92)); };
    const rock = (seed, x, y, z, a, b, c, tone) => [wildRock(seed, x, y, z, a, b, c), moss(tone || 1)];
    const trunk = wildJoint(g, 0, GOLEM.hip, 0), chestRock = () => wildRock(3, 0, 0.46, 0, 0.5, 0.36, 0.37);
    const face = (geo, x, y) => { const p = geo.attributes.position; let best = 9, z = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { const q = Math.hypot(p.getX(i) - x, p.getY(i) - y); if (q < best) { best = q; z = p.getZ(i); } } return z; };
    const body = add(trunk, 'Body', () => { const chest = chestRock(); return [[chest, moss(1)], rock(5, 0, 0.04, -0.01, 0.29, 0.2, 0.25, 0.82), rock(8, -0.23, 0.72, -0.12, 0.22, 0.16, 0.22, 0.92), rock(9, 0.2, 0.7, -0.14, 0.24, 0.17, 0.2, 1.08), rock(11, 0.02, 0.36, -0.27, 0.3, 0.27, 0.17, 0.88),
      [alienLimb([[-0.36, 0.72], [-0.2, 0.62], [0, 0.45], [0.18, 0.36], [0.33, 0.22]].map(([x, y]) => [x, y, face(chest, x, y) + 0.012]), [0.014, 0.017, 0.013, 0.012, 0.005], 22, 6), 0x3a2c18],
      ...[[-0.27, 0.68], [-0.1, 0.57], [0.03, 0.4], [0.13, 0.41], [0.28, 0.25]].map(([x, y], i) => [alienBlob(x, y, face(chest, x, y) + 0.025, 0.05, 0.032, 0.008, null, 10), i % 2 ? 0x4f8030 : 0x3b6a28])]; });
    const glow = wildGlow(0xff8a1c, 1.3);
    const lines = new THREE.Mesh(wildShape('golemGlow', () => { const c = chestRock(), path = pts => alienLimb(pts.map(([x, y]) => [x, y, face(c, x, y) + 0.003]), [0.004, 0.011, 0.009, 0.003], 14, 6); return wildJoin(0xffffff, [[path([[0.05, 0.68], [0.1, 0.58], [0.04, 0.52], [0.12, 0.44]]), 0xffffff], [path([[0.1, 0.58], [0.2, 0.56], [0.25, 0.48], [0.31, 0.49]]), 0xffffff], [path([[-0.12, 0.4], [-0.2, 0.36], [-0.17, 0.29], [-0.25, 0.24]]), 0xffffff]]); }), glow); trunk.add(lines);
    const head = wildJoint(trunk, 0, 0.8, 0.13);
    add(head, 'Head', () => [rock(17, 0, 0.12, 0, 0.21, 0.19, 0.2), rock(21, 0, 0.2, 0.09, 0.22, 0.055, 0.14, 0.9), rock(23, 0, -0.015, 0.075, 0.17, 0.075, 0.145, 0.84), rock(27, 0, 0.1, 0.17, 0.04, 0.06, 0.05, 0.95),
      ...[-1, 1].map(s => [alienBlob(s * 0.085, 0.118, 0.155, 0.052, 0.034, 0.03, null, 14), 0x14120f])]);
    head.add(new THREE.Mesh(wildShape('golemEyes', () => wildJoin(0xffffff, [-1, 1].map(s => [alienDot(s * 0.085, 0.116, 0.176, 0.021), 0xffffff]))), glow));
    const limb = (parent, x, y, l1, l2, parts, name) => { const up = wildJoint(parent, x, y, 0), low = wildJoint(up, 0, -l1, 0), end = wildJoint(low, 0, -l2, 0); [up, low, end].forEach((j, i) => add(j, name + i, parts[i])); return { up, low, end }; };
    const legs = [-1, 1].map(s => limb(g, s * 0.21, 0.58, GOLEM.l1, GOLEM.l2, [() => [rock(31, 0, -0.12, 0, 0.16, 0.2, 0.17, 0.95)], () => [rock(33, 0, -0.1, 0, 0.145, 0.16, 0.15, 0.86)], () => [rock(37, 0, -0.005, 0.05, 0.165, 0.085, 0.215, 1.02)]], 'Leg'));
    const arms = [-1, 1].map(s => limb(trunk, s * 0.52, 0.56, GOLEM.a1, GOLEM.a2, [() => [rock(41, 0, 0.02, 0, 0.23, 0.2, 0.22), rock(43, 0, -0.23, 0, 0.12, 0.18, 0.13, 0.85)], () => [rock(47, 0, -0.17, 0, 0.18, 0.25, 0.18, 1.04)],
      () => [rock(51, 0, -0.04, 0, 0.16, 0.13, 0.15, 0.9), ...[-1, 0, 1].map(i => rock(55 + i, i * 0.095, -0.12, 0.075, 0.055, 0.1, 0.07, 1))]], 'Arm'));
    return { body, pose(st, en, d, dt) {
      const m = st.go, t = st.t, step = Math.sin(st.phase * 6.2832), hit = st.near * (d < 2.4 ? 1 : 0); st.rear += (hit - st.rear) * Math.min(1, (dt || 0) * 5);
      const thud = Math.abs(Math.cos(st.phase * 6.2832)) * 0.035 * m, sway = Math.sin(t * 1.2) * 0.01; g.rotation.z = step * 0.05 * m;
      trunk.position.y = GOLEM.hip - thud + sway; trunk.rotation.set(0.1 + st.near * 0.1, step * 0.13 * m, 0);
      legs.forEach((l, i) => { const [up, z] = wildStep(st.phase + i * 0.5, 0.17, 0.13); wildReach(l, 0, -0.58 + 0.085 + up * m, z * m, GOLEM.l1, GOLEM.l2, 1, 0); });
      arms.forEach((l, i) => { // swings its arms, and smashes when it's close to you
        const s = i ? 1 : -1, sm = 0.5 + 0.5 * Math.sin(t * 5 + i * Math.PI), smash = sm * sm;
        l.up.rotation.set(wildMix((i ? 1 : -1) * step * 0.4 * m - 0.1, -0.6 - smash * 1.7, st.rear), 0, s * wildMix(0.12, 0.05, st.rear)); l.low.rotation.x = wildMix(-0.32, -0.75 + smash * 0.4, st.rear); l.end.rotation.x = -0.1;
      });
      head.rotation.set(-0.02, Math.sin(t * 0.5 + st.seed) * 0.4 * (1 - st.near), 0); glow.emissiveIntensity = 1.15 + st.near * 0.7 + Math.sin(t * 2.2) * 0.3;
    } };
  });
}

// ── Lizard: low, sprawling, and always tasting the air ──────────
function makeLizardMesh(size) {
  return wildCreature(size, 0.42, { reach: 0.8, stride: 0.13 }, g => {
    const C = 0x55802f, mat = wildMat(C, 0.5, { scale: 24, bump: 0.05, grain: 0.5 }, true), add = (p, name, b) => wildAdd(p, 'lizard' + name, mat, C, b);
    const dark = new THREE.Color(0x1f3015), gold = new THREE.Color(0xb9b23c), pale = new THREE.Color(0xc8b67c);
    const skin = off => (x, y, z, nx, ny, nz, c) => { // bands, gold spots and a pale belly
      const w = z + off; c.set(C); const band = Math.sin(w * 24 + 1.5 * Math.sin(x * 14)); if (band > 0.1) c.lerp(dark, wildClamp((band - 0.1) * 2.2, 0, 0.8));
      const spot = Math.sin(w * 48 + 1) * Math.sin(x * 46 + y * 30); if (spot > 0.55 && ny > -0.2) c.lerp(gold, 0.7); c.lerp(pale, wildClamp(-ny * 2.2 - 0.5, 0, 0.9)); };
    const spike = (y, z, h) => [alienLimb([[0, y - 0.02, z + 0.01], [0, y + h * 0.5, z - 0.005], [0, y + h, z - 0.045]], [0.018, 0.011, 0.002], 6, 6), 0x8d8a3a];
    const trunk = wildJoint(g, 0, 0.24, 0), body = add(trunk, 'Body', () => { const b = alienLimb([[0, 0, -0.46], [0, 0.01, -0.28], [0, 0, 0], [0, 0.015, 0.25], [0, 0.05, 0.42], [0, 0.07, 0.56]], [0.1, 0.145, 0.175, 0.15, 0.095, 0.08], 34, 18); b.scale(1.12, 0.82, 1); return [[b, skin(0)], ...[0.36, 0.26, 0.16, 0.06, -0.04, -0.14, -0.24, -0.34].map((z, i) => spike(0.1 + 0.035 * Math.sin((z + 0.45) * 3.5), z, 0.085 - Math.abs(i - 2) * 0.007))]; });
    const head = wildJoint(trunk, 0, 0.06, 0.5), jaw = wildJoint(head, 0, -0.012, 0.01);
    add(head, 'Head', () => [[alienBlob(0, 0.025, 0.13, 0.1, 0.066, 0.185, v => { v.x *= 1 - 0.42 * Math.max(0, v.z); v.y *= 1 - 0.35 * Math.max(0, v.z); if (v.y < 0) v.y *= 0.5; }, 32), skin(0.5)],
      ...[-1, 1].flatMap(s => [[alienLimb([[s * 0.06, 0.078, 0.03], [s * 0.078, 0.089, 0.085], [s * 0.056, 0.074, 0.14]], [0.01, 0.018, 0.008], 10, 7), 0x3a5522], [alienDot(s * 0.028, 0.045, 0.297, 0.008), 0x0c1008], ...[0, 1, 2, 3].map(i => [alienLimb([[s * (0.082 - i * 0.011), 0.002, 0.13 + i * 0.045], [s * (0.081 - i * 0.011), -0.018, 0.132 + i * 0.045]], [0.006, 0.001], 4, 5), 0xe8e0c4])])]);
    add(jaw, 'Jaw', () => [[alienBlob(0, -0.022, 0.12, 0.088, 0.03, 0.165, v => { v.x *= 1 - 0.42 * Math.max(0, v.z); }, 24), 0xc8b67c], [alienBlob(0, -0.004, 0.12, 0.066, 0.016, 0.14, v => { v.x *= 1 - 0.42 * Math.max(0, v.z); }, 18), 0x9a3f3a]]);
    wildAdd(head, 'lizardEyes', wildEye(), 0xffffff, () => wildEyes(0.072, 0.062, 0.088, 0.024, 0xffa41c, true));
    const tongue = add(jaw, 'Tongue', () => [[alienLimb([[0, 0.008, 0], [0, 0.012, 0.1], [0, 0.006, 0.2]], [0.008, 0.007, 0.006], 10, 6), 0xc2304a], ...[-1, 1].map(s => [alienLimb([[0, 0.006, 0.19], [s * 0.012, 0.01, 0.23], [s * 0.026, 0.004, 0.265]], [0.006, 0.004, 0.001], 8, 5), 0xc2304a])]); tongue.position.z = 0.14;
    const tail = []; [[0.108, 0.1, 0.078], [0.08, 0.066, 0.05], [0.052, 0.034, 0.004]].forEach((r, i) => {
      const j = wildJoint(i ? tail[i - 1] : trunk, 0, i ? -0.055 : -0.005, i ? -0.36 : -0.38); tail.push(j);
      add(j, 'Tail' + i, () => [[alienLimb([[0, 0.006, 0.06], [0, -0.01, -0.12], [0, -0.055, -0.36], [0, -0.062, -0.42]], [r[0], r[0], r[1], r[2]], 20, 13), skin(-0.4 - i * 0.36)], ...(i < 2 ? [0, 1, 2, 3].map(k => spike(r[0] * (1 - k * 0.13) - k * 0.013, -0.03 - k * 0.085, 0.055 - i * 0.02)) : [])]);
    });
    const legs = [[-1, 0.27], [1, 0.27], [-1, -0.26], [1, -0.26]].map(([s, z], i) => {
      const l = wildJoint(g, s * 0.1, 0.23, z), f = i < 2 ? 0.035 : -0.02;
      add(l, 'Leg' + i, () => [[alienLimb([[0, 0, 0], [s * 0.13, 0.05, -f * 0.6], [s * 0.215, 0, -f], [s * 0.225, -0.12, 0], [s * 0.235, -0.205, f * 0.5]], [0.066, 0.054, 0.04, 0.032, 0.026], 24, 10), skin(z)],
        ...[-1.5, -0.5, 0.5, 1.5].flatMap(k => { const a = s * 0.5 + k * 0.42, c = Math.sin(a), e = Math.cos(a), x = s * 0.235; return [[alienLimb([[x, -0.205, 0], [x + c * 0.05, -0.198, e * 0.05], [x + c * 0.1, -0.22, e * 0.1]], [0.018, 0.012, 0.008], 8, 6), 0x3f6124], [alienLimb([[x + c * 0.095, -0.216, e * 0.095], [x + c * 0.125, -0.226, e * 0.125]], [0.007, 0.001], 4, 5), 0x15130e]]; })]);
      return l;
    });
    return { body, pose(st, en, d) {
      const p = st.phase * 6.2832, m = st.go, t = st.t; trunk.rotation.y = Math.sin(p) * 0.13 * m; trunk.position.y = 0.24 + Math.sin(t * 2.4) * 0.004 + st.near * 0.02;
      legs.forEach((l, i) => { const [up, z] = wildStep(st.phase + (i === 0 || i === 3 ? 0 : 0.5), 1, 1), s = i % 2 ? 1 : -1; l.rotation.set(0, -s * z * 0.5 * m, s * up * 0.32 * m); });
      tail.forEach((j, i) => { j.rotation.y = Math.sin(p - 1 - i * 0.9) * 0.28 * m + Math.sin(t * 1.1 - i * 0.8) * 0.14; });
      head.rotation.set(-0.05 - st.near * 0.12, -trunk.rotation.y + Math.sin(t * 0.7 + st.seed) * 0.35 * (1 - st.near), 0); jaw.rotation.x = 0.04 + st.near * (0.3 + 0.12 * Math.sin(t * 5));
      const lick = (t * 0.55 + st.seed) % 1; tongue.scale.z = lick < 0.22 ? 0.12 + Math.sin(lick / 0.22 * Math.PI) * (0.9 + 0.25 * Math.sin(t * 40)) : 0.12;
    } };
  });
}

// ── Panther: a low, silent hunter ───────────────────────────────
function makePantherMesh(size) {
  return wildCreature(size, 0.48, { reach: 0.76, stride: 0.17 }, g => {
    const C = 0x24222c, mat = wildMat(C, 0.42, { scale: 14, bump: 0.012, grain: 0.35 }, true), add = (p, name, b) => wildAdd(p, 'panther' + name, mat, C, b); mat.envMapIntensity = 1.6;
    const coat = (x, y, z, nx, ny, nz, c) => { c.set(C); const s = Math.sin(z * 30 + 2 * Math.sin(y * 19 + x * 7)) * Math.sin(y * 34 + 1.5 * Math.sin(z * 21)); if (s > 0.35) c.multiplyScalar(0.42); c.multiplyScalar(1 + 0.35 * Math.max(0, ny)); }; // faint spots, like a real black panther
    const fur = (shape, n, flow) => furry(shape, coat, n, 0.03, flow || [0, -0.3, -1]);
    const trunk = wildJoint(g, 0, 0.62, 0), body = add(trunk, 'Body', () => { const b = alienLimb([[0, -0.01, -0.5], [0, 0, -0.36], [0, -0.015, -0.08], [0, -0.03, 0.2], [0, 0.03, 0.4], [0, 0.1, 0.56]], [0.1, 0.15, 0.135, 0.17, 0.13, 0.09], 34, 18); b.scale(0.84, 1, 1); return fur(b, 1100); });
    const head = wildJoint(trunk, 0, 0.13, 0.55);
    add(head, 'Head', () => [...fur(alienBlob(0, 0.03, 0.03, 0.108, 0.1, 0.12, v => { v.y -= 0.12 * Math.max(0, v.z) * Math.max(0, v.y); }, 28), 300), [alienBlob(0, -0.022, 0.125, 0.062, 0.047, 0.07, null, 20), 0x35323e], [alienBlob(0, -0.058, 0.105, 0.045, 0.026, 0.06, null, 16), 0x2c2a34], [alienBlob(0, 0.008, 0.186, 0.022, 0.014, 0.014, null, 12), 0x5a3a40],
      [alienLimb([[-0.05, -0.044, 0.14], [0, -0.03, 0.192], [0.05, -0.044, 0.14]], [0.003, 0.004, 0.003], 12, 5), 0x050507],
      ...[-1, 1].flatMap(s => [...fur(alienBlob(s * 0.076, 0.118, -0.005, 0.034, 0.042, 0.016, null, 14), 60, [0, 1, 0]), [alienBlob(s * 0.074, 0.115, 0.009, 0.021, 0.028, 0.008, null, 10), 0x4a3a40], [alienLimb([[s * 0.022, 0.056, 0.128], [s * 0.05, 0.07, 0.122], [s * 0.082, 0.062, 0.088]], [0.008, 0.012, 0.006], 10, 6), 0x1a1820],
        ...[-1, 0, 1].map(i => [alienLimb([[s * 0.045, -0.018 + i * 0.012, 0.165], [s * 0.11, -0.01 + i * 0.028, 0.17], [s * 0.17, -0.02 + i * 0.045, 0.145]], [0.0022, 0.0016, 0.0006], 8, 4), 0xb8b8c4])])]);
    if (!WILD.cat) { WILD.cat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.1, emissive: 0x7bd63a, emissiveIntensity: 0.55 }); WILD.cat.userData.rough = true; }
    wildAdd(head, 'pantherEyes', WILD.cat, 0xffffff, () => wildEyes(0.046, 0.042, 0.122, 0.019, 0xb6f05a, true));
    const L1 = 0.29, L2 = 0.27, legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => {
      const up = wildJoint(trunk, s * 0.095, f > 0 ? -0.05 : -0.03, f > 0 ? 0.3 : -0.36), low = wildJoint(up, 0, -L1, 0), end = wildJoint(low, 0, -L2, 0), n = f > 0 ? 'F' : 'H';
      add(up, 'Up' + n, () => fur(alienLimb([[0, 0.08, 0], [0, -0.06, f > 0 ? 0 : 0.015], [0, -L1, 0], [0, -L1 - 0.02, 0]], f > 0 ? [0.045, 0.078, 0.047, 0.04] : [0.09, 0.098, 0.05, 0.042], 18, 11), 180, [0, -1, -0.2]));
      add(low, 'Low' + n, () => fur(alienLimb([[0, 0.03, 0], [0, -0.1, 0], [0, -L2, 0], [0, -L2 - 0.02, 0]], [0.045, 0.04, 0.031, 0.03], 14, 10), 90, [0, -1, 0]));
      add(end, 'Paw', () => [[alienBlob(0, -0.012, 0.03, 0.045, 0.03, 0.062, null, 18), C], ...[-1.5, -0.5, 0.5, 1.5].map(i => [alienBlob(i * 0.021, -0.016, 0.082, 0.014, 0.018, 0.022, null, 10), 0x1a1820])]);
      return { up, low, end, f, y: up.position.y };
    });
    const tail = [0, 1, 2].map(() => null); tail.forEach((_, i) => { const j = wildJoint(i ? tail[i - 1] : trunk, 0, i ? -0.05 : 0.03, i ? -0.24 : -0.47); tail[i] = j; add(j, 'Tail' + i, () => fur(alienLimb([[0, 0.01, 0.05], [0, 0, -0.1], [0, -0.05, -0.24], [0, -0.055, -0.27]], [0.036 - i * 0.004, 0.034 - i * 0.004, 0.031 - i * 0.004, 0.028 - i * 0.004], 14, 9), 90)); });
    return { body, pose(st, en, d) {
      const m = st.go, t = st.t, p = st.phase * 6.2832, y = 0.6 - st.near * 0.09 + Math.sin(p * 2) * 0.012 * m; trunk.position.y = y; trunk.rotation.y = Math.sin(p) * 0.04 * m; body.scale.x = 1 + Math.sin(t * 2) * 0.015;
      legs.forEach((l, i) => { const [up, z] = wildStep(st.phase + (i === 0 || i === 3 ? 0 : 0.5) + (i > 1 ? 0.08 : 0), 0.17, 0.09); wildReach(l, 0, -(y + l.y) + 0.042 + up * m, z * m + (l.f > 0 ? 0.02 : -0.03), L1, L2, l.f > 0 ? -1 : 1, up * m * 3); });
      head.rotation.set(0.1 - st.near * 0.05, Math.sin(t * 0.6 + st.seed) * 0.5 * (1 - st.near), 0); head.position.y = 0.13 - st.near * 0.04;
      tail.forEach((j, i) => { j.rotation.set([-0.55, 0.12, 0.6][i] + Math.sin(t * 1.2 - i) * 0.08, Math.sin(t * 1.5 - i * 0.9) * (0.2 + st.near * 0.15), 0); });
    } };
  });
}

// ── Parrot: a scarlet macaw in flight ───────────────────────────
function makeParrotMesh(size) {
  return wildCreature(size, 0.37, { fly: true, stride: 0.3 }, g => {
    const C = 0xc9271c, mat = wildMat(C, 0.6, { scale: 20, bump: 0.015, grain: 0.3 }, false), add = (p, name, b) => wildAdd(p, 'parrot' + name, mat, C, b), Y = 0xf0b51c, B = 0x1d56b8, D = 0x153a80;
    const bird = wildJoint(g, 0, 0, 0), body = add(bird, 'Body', () => [...furry(alienLimb([[0, -0.01, -0.27], [0, -0.01, -0.12], [0, 0, 0.05], [0, 0.04, 0.17], [0, 0.075, 0.24]], [0.03, 0.082, 0.108, 0.078, 0.06], 26, 16), C, 420, 0.045, [0, 0, -1]),
      ...[-2, -1, 0, 1, 2].map(i => [wildFeather(i * 0.013, -0.012 + Math.abs(i) * -0.004, -0.2, i * 0.055, 0.62 - Math.abs(i) * 0.09, 0.02), Math.abs(i) === 2 ? B : C]), ...[-1, 1].map(s => [wildFeather(s * 0.02, 0.004, -0.17, s * 0.1, 0.24, 0.026), B]),
      ...[-1, 1].flatMap(s => [-1, 0, 1].map(k => [alienLimb([[s * 0.04, -0.085, -0.06], [s * 0.042, -0.108, -0.1 + k * 0.004], [s * 0.042 + k * 0.012, -0.1, -0.15]], [0.013, 0.01, 0.004], 8, 5), 0x3a3632]))]);
    const head = wildJoint(bird, 0, 0.085, 0.24);
    add(head, 'Head', () => [...furry(alienBlob(0, 0.015, 0.02, 0.07, 0.073, 0.082, null, 24), C, 160, 0.028, [0, 0, -1]), ...[-1, 1].flatMap(s => [[alienBlob(s * 0.042, 0.008, 0.055, 0.032, 0.04, 0.04, null, 14), 0xeee6da], ...[0, 1, 2].map(i => [alienLimb([[s * 0.071, -0.006 - i * 0.009, 0.036], [s * 0.066, -0.008 - i * 0.009, 0.07]], [0.0018, 0.0018], 4, 4), 0xb03a2a])]),
      [alienLimb([[0, 0.034, 0.074], [0, 0.036, 0.118], [0, 0.004, 0.146], [0, -0.042, 0.134]], [0.03, 0.03, 0.019, 0.002], 16, 10), 0xe9dcc0], [alienLimb([[0, -0.018, 0.07], [0, -0.028, 0.1], [0, -0.026, 0.118]], [0.024, 0.018, 0.005], 8, 8), 0x1b1816]]);
    wildAdd(head, 'parrotEyes', wildEye(), 0xffffff, () => wildEyes(0.066, 0.022, 0.05, 0.0135, 0xf2d84a));
    const wings = [-1, 1].map(s => {
      const a = wildJoint(bird, s * 0.065, 0.045, 0.075), b = wildJoint(a, s * 0.25, 0, 0.01), n = s < 0 ? 'L' : 'R';
      add(a, 'WingIn' + n, () => [[alienBlob(s * 0.125, 0.004, -0.01, 0.16, 0.02, 0.06, null, 20), C], ...[0, 1, 2, 3, 4, 5].flatMap(i => [[wildFeather(s * (0.02 + i * 0.045), -0.004 - i * 0.001, -0.02, s * 0.04, 0.25, 0.031), i % 2 ? B : D], [wildFeather(s * (0.025 + i * 0.045), 0.006, -0.02, s * 0.04, 0.145, 0.029), Y], [wildFeather(s * (0.03 + i * 0.045), 0.012, -0.005, s * 0.04, 0.09, 0.028), C]])]);
      add(b, 'WingOut' + n, () => [[alienBlob(s * 0.05, 0.004, -0.012, 0.085, 0.015, 0.036, null, 16), C], ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [[wildFeather(s * (0.0 + i * 0.016), -0.004 - i * 0.0012, -0.012, s * (0.1 + i * 0.2), 0.26 + 0.05 * Math.sin(i * 0.5), 0.027), i % 2 ? B : D], [wildFeather(s * (0.005 + i * 0.016), 0.007, -0.008, s * (0.1 + i * 0.2), 0.115, 0.022), i < 4 ? Y : B]])]);
      return [a, b];
    });
    return { body, pose(st) {
      const t = st.t, beat = t * 11 + st.seed, glide = wildClamp(Math.sin(t * 0.8 + st.seed) * 3 - 1.4, 0, 1), f = Math.sin(beat);
      wings.forEach(([a, b], i) => { const s = i ? 1 : -1; a.rotation.set(-0.12 * Math.cos(beat) * (1 - glide), 0, s * wildMix(0.12 + f * 0.62, 0.14, glide)); b.rotation.z = s * wildMix(Math.sin(beat - 1) * 0.55 - 0.1, -0.06, glide); });
      bird.position.y = -f * 0.025 * (1 - glide); bird.rotation.set(-0.16 - 0.1 * (1 - glide), 0, Math.sin(t * 0.9 + st.seed) * 0.16); head.rotation.set(0.2, Math.sin(t * 0.7) * 0.4, 0);
    } };
  });
}
