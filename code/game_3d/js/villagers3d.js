// ════════════════════════════════════════
// js/villagers3d.js — the people of Treetop Village (Planet 2)
//   Zara  — herbalist: shawl, long braid, leaves in her hair
//   Grax  — rock trader: big beard, miner's helmet, pickaxe on his back
//   Pip   — fuel runner: small, goggles, a pack of glowing fuel
//   Elder — bent over a glowing staff, long white beard and feathers
// Uses the helpers in aliens3d.js, astronaut3d.js and wildlife3d.js.
// Their shops and words are in p2-data.js and are not changed here.
// ════════════════════════════════════════

const VILLAGERS = {
  zara:  { skin: 0x8a5a3c, hair: 0x1d1410, eye: 0x4a6a2a, top: 0x5d6b3c, legs: 0x4c3a4e, accent: 0xa8748e, tall: 0.98, wide: 0.92 },
  grax:  { skin: 0xb98562, hair: 0x6e3f20, eye: 0x3e2c1c, top: 0x7a6250, legs: 0x453d38, accent: 0x5a3a20, tall: 1.0, wide: 1.3 },
  pip:   { skin: 0xd0a07c, hair: 0x8a4c1e, eye: 0x3a5a6a, top: 0xb8683a, legs: 0x4a4436, accent: 0x3f6a72, tall: 0.84, wide: 0.9 },
  elder: { skin: 0x7a5038, hair: 0xd8d4c8, eye: 0x6a7a80, top: 0xa39a78, legs: 0x8d8462, accent: 0x7a2f22, tall: 0.96, wide: 0.95 }
};

function villagerHead(id, o) {
  const dark = new THREE.Color(o.skin).multiplyScalar(0.7).getHex(), old = id === 'elder', list = [
    [alienBlob(0, 0.15, 0, 0.096, 0.13, 0.11, v => { const low = Math.max(0, -v.y); v.x *= 1 - 0.3 * low * low; v.z *= v.z < 0 ? 1 - 0.3 * low : 1; }, 36), o.skin],
    [alienLimb([[0, 0.06, -0.012], [0, 0, -0.012], [0, -0.06, -0.012]], [0.05, 0.048, 0.056], 10, 12), dark],
    [alienLimb([[0, 0.18, 0.104], [0, 0.148, 0.124], [0, 0.124, 0.13], [0, 0.116, 0.112]], [0.009, 0.013, old || id === 'grax' ? 0.022 : 0.016, 0.01], 14, 9), o.skin],
    [alienLimb([[-0.03, 0.09, 0.096], [0, 0.084, 0.11], [0.03, 0.09, 0.096]], [0.003, 0.008, 0.003], 10, 7), 0x8a4238],
    ...[-1, 1].flatMap(s => [[alienBlob(s * 0.097, 0.146, -0.006, 0.014, 0.03, 0.02, null, 12), dark], [alienLimb([[s * 0.017, 0.173, 0.1], [s * 0.038, 0.182, 0.099], [s * 0.059, 0.17, 0.084]], [0.004, 0.0065, 0.004], 8, 6), dark],
      [alienLimb([[s * 0.014, 0.193, 0.106], [s * 0.038, 0.203, 0.102], [s * 0.066, 0.19, 0.082]], [0.005, old ? 0.012 : 0.0075, 0.003], 10, 6), o.hair], [alienBlob(s * 0.042, 0.128, 0.062, 0.036, 0.034, 0.03, null, 14), o.skin]])];
  const cap = (n, len, flow, grow, keep) => list.push(...furry(alienBlob(0, 0.17, -0.012, 0.1 * grow, 0.122 * grow, 0.114 * grow, v => { if (v.z > 0.1 && v.y < 0.42) v.z = 0.1; if (v.y < -0.75) v.y = -0.75; }, 30), o.hair, n, len, flow, keep));
  if (id === 'zara') {
    cap(500, 0.05, [0, -1, -0.3], 1.06, (x, y) => y < 0.27);
    list.push(...furry(alienLimb([[0, 0.12, -0.1], [0.04, 0.0, -0.13], [0.1, -0.12, -0.06], [0.115, -0.26, 0.05], [0.11, -0.42, 0.1]], [0.045, 0.042, 0.036, 0.032, 0.016], 40, 10).scale(1, 1, 1), o.hair, 420, 0.045, [0, -1, 0.3]), [heroRing(0.02, 0.009, 0, 1, 1).translate(0.112, -0.37, 0.088), 0xb58a3a]);
    for (let i = 0; i < 11; i++) { const a = -1.9 + i * 0.38; const l = alienBlob(0, 0, 0, 0.018, 0.042, 0.006, null, 10); l.rotateX(-0.5); l.rotateY(a); l.translate(Math.sin(a) * 0.106, 0.252, Math.cos(a) * 0.108 - 0.012); list.push([l, i % 2 ? 0x4f8a34 : 0x76a83e]); }
    list.push([alienDot(0.045, 0.262, 0.098, 0.016), 0xd86a9a], [alienDot(-0.06, 0.258, 0.085, 0.013), 0xe8c04a]);
  } else if (id === 'grax') {
    cap(260, 0.05, [0, -1, -0.4], 1.03);
    list.push(...furry(alienBlob(0, 0.045, 0.062, 0.1, 0.12, 0.066, v => { v.x *= 1 - 0.35 * Math.max(0, -v.y); }, 26), o.hair, 900, 0.085, [0, -1, 0.1], (x, y) => y < 0.12), ...[-1, 1].flatMap(s => furry(alienLimb([[0, 0.106, 0.122], [s * 0.035, 0.1, 0.122], [s * 0.075, 0.07, 0.095]], [0.012, 0.015, 0.004], 10, 7), o.hair, 60, 0.04, [s, -0.6, 0])));
    const dome = new THREE.SphereGeometry(0.122, 28, 14, 0, 6.2832, 0, 1.5); dome.scale(1, 0.95, 1.1); dome.translate(0, 0.205, -0.008);
    list.push([dome, 0x8a7a3a], [heroRing(0.13, 0.012, 0.207, 1, 1.12), 0x6a5c2c], [softBox(0, 0.262, 0.118, 0.05, 0.05, 0.04), 0x3a3a3a]);
  } else if (id === 'pip') {
    cap(700, 0.1, [0.3, 0.8, -0.5], 1.05);
    list.push([alienLimb([[-0.1, 0.23, 0.02], [-0.06, 0.245, 0.09], [0.06, 0.245, 0.09], [0.1, 0.23, 0.02]], [0.012, 0.014, 0.012], 18, 8), 0x4a2f1c], ...[-1, 1].map(s => { const r = new THREE.TorusGeometry(0.031, 0.009, 8, 20); r.rotateX(-0.25); r.translate(s * 0.038, 0.247, 0.108); return [r, 0xa8854a]; }),
      ...[-1, 1].flatMap(s => [0, 1, 2].map(i => [alienDot(s * (0.036 + i * 0.012), 0.128 + (i % 2) * 0.01, 0.096 - i * 0.005, 0.0035), 0x9a6040])));
  } else {
    cap(600, 0.13, [0, -1, -0.35], 1.03, (x, y) => y < 0.24);
    list.push(...furry(alienBlob(0, 0.02, 0.07, 0.078, 0.15, 0.05, v => { v.x *= 1 - 0.45 * Math.max(0, -v.y); }, 26), o.hair, 800, 0.13, [0, -1, 0.05], (x, y) => y < 0.1), ...[-1, 1].flatMap(s => furry(alienLimb([[0, 0.106, 0.12], [s * 0.035, 0.09, 0.12], [s * 0.05, 0.03, 0.115]], [0.01, 0.012, 0.004], 10, 7), o.hair, 50, 0.05, [s * 0.4, -1, 0])),
      [heroRing(0.106, 0.014, 0.225, 1, 1.12), o.accent], ...[-0.35, 0, 0.35].map((a, i) => { const f = wildFeather(0, 0, 0, 0, 0.27 - Math.abs(a) * 0.12, 0.026); f.rotateX(-1.3); f.rotateZ(-a * 1.2); f.translate(a * 0.16, 0.22, -0.112); return [f, [0x2f6f86, 0xc4502a, 0x2f6f86][i]]; }), [alienDot(0, 0.232, 0.119, 0.014), 0x4fd0a0]);
  }
  return list;
}

function makeVillager(id) {
  const o = VILLAGERS[id], root = new THREE.Group(), g = new THREE.Group(), C = o.top; g.scale.set(o.tall, o.tall, o.tall); root.add(g);
  const cloth = wildMat(C, 0.85, { scale: 22, bump: 0.014, grain: 0.35 }), add = (p, name, b) => wildAdd(p, id + name, cloth, C, b), J = wildJoint, robe = id === 'zara' || id === 'elder', w = o.wide;
  const hips = J(g, 0, 0.8, 0), spine = J(hips, 0, 0.09, 0), head = J(spine, 0, 0.47, 0.005), stoop = id === 'elder' ? 0.24 : 0.02;
  // Legs, or a long skirt with toes peeking out
  add(hips, 'Hips', () => {
    const l = [[suitTube(0.25, [[0, 0.11 * w], [0.5, 0.15 * w], [1, 0.1 * w]], { y: 0.14, deep: 0.78, fold: 0.02 }), robe ? o.top : o.legs], [heroRing(0.138 * w, 0.02, 0.1, 1, 0.8), o.accent], [softBox(0, 0.1, 0.118 * w, 0.05, 0.05, 0.02), 0xb08a3c]];
    if (robe) {
      l.push([suitTube(0.86, [[0, 0.1], [0.2, 0.152], [0.6, 0.2], [0.93, 0.262], [1, 0.25]], { y: 0.1, deep: 0.86, fold: 0.0 }).applyMatrix4(new THREE.Matrix4()), (x, y, z, nx, ny, nz, c) => { const a = Math.atan2(z, x); c.set(id === 'zara' ? o.legs : o.top).multiplyScalar(0.86 + 0.2 * Math.sin(a * 13 + y * 3)); if (y < -0.62 && y > -0.69) c.set(o.accent); if (id === 'elder' && y < -0.55 && y > -0.575) c.set(o.accent); }]);
    }
    else l.push([suitTube(0.27, [[0, 0.1 * w], [0.2, 0.135 * w], [0.9, 0.172 * w], [1, 0.165 * w]], { y: 0.13, deep: 0.82, fold: 0.03 }), o.top]); // the bottom of the shirt
    [-1, 1].forEach(s => {
      if (!robe) l.push([suitTube(0.76, [[0, 0.08], [0.2, 0.09], [0.5, 0.068], [0.8, 0.062], [1, 0.05]], { x: s * 0.085 * w, y: 0.03, fold: 0.05 }), o.legs], [suitTube(0.2, [[0, 0.064], [0.5, 0.06], [1, 0.06]], { x: s * 0.085 * w, y: -0.58, fold: 0.03 }), 0x3a281a]);
      l.push([alienBlob(s * 0.085 * w, -0.755, 0.055, 0.052, 0.045, 0.115, v => { if (v.y < 0) v.y *= 0.7; }, 20), 0x3a281a]);
    });
    if (id === 'zara') l.push([softBox(-0.19, -0.08, 0.03, 0.07, 0.17, 0.16), 0x6b4526], [softBox(-0.196, -0.035, 0.03, 0.075, 0.09, 0.165), 0x553519], [wildHair(alienBlob(-0.19, 0.02, 0.03, 0.025, 0.02, 0.06, null, 12), 70, 0.08, 0.008, [0, 1, 0]), 0x5a9a3c]);
    if (id === 'grax') l.push([alienBlob(0, -0.17, 0.165, 0.15, 0.24, 0.04, v => { v.z *= 1 - 0.3 * v.x * v.x; }, 22), o.accent], [softBox(0.2, 0.0, 0.05, 0.05, 0.11, 0.09), 0x4a3018]);
    return l;
  });
  const body = add(spine, 'Torso', () => {
    const l = [[suitTube(0.47, [[0, 0.055], [0.13, 0.13 * w], [0.3, 0.182 * w], [0.6, 0.165 * w], [0.85, (id === 'grax' ? 0.175 : 0.132) * w], [1, 0.115 * w]], { y: 0.445, deep: id === 'grax' ? 0.82 : 0.68, fold: 0.02 }), o.top]];
    if (id === 'zara') l.push([alienBlob(0, 0.335, 0, 0.235, 0.135, 0.155, v => { if (v.y < 0) v.x *= 1 + 0.12 * Math.sin(v.z * 9); }, 34), (x, y, z, nx, ny, nz, c) => { c.set(o.accent).multiplyScalar(0.85 + 0.18 * Math.sin(Math.atan2(z, x) * 17)); }], [wildHair(alienBlob(0, 0.27, 0, 0.225, 0.05, 0.15, null, 20), 260, 0.08, 0.004, [0, -1, 0], (x, y) => y < 0.27), 0xd8b0c0], [alienDot(0, 0.32, 0.155, 0.02), 0x4fb070]);
    if (id === 'grax') l.push([alienBlob(0, 0.15, 0.165, 0.15, 0.17, 0.05, v => { v.z -= 0.6 * v.x * v.x; }, 24), o.accent], ...[-1, 1].map(s => [alienLimb([[s * 0.1, 0.24, 0.185], [s * 0.125, 0.345, 0.15], [s * 0.14, 0.405, 0.02], [s * 0.12, 0.33, -0.15], [s * 0.1, 0.2, -0.18]], [0.017, 0.019, 0.017], 18, 8), o.accent]),
      [alienLimb([[-0.24, 0.05, -0.235], [0, 0.28, -0.24], [0.25, 0.52, -0.235]], [0.017, 0.016, 0.017], 14, 9), 0x6b4a28], [alienLimb([[0.09, 0.62, -0.235], [0.23, 0.53, -0.235], [0.33, 0.36, -0.235]], [0.006, 0.028, 0.005], 16, 8), 0x8d939a]);
    if (id === 'pip') l.push([softBox(0, 0.22, -0.19, 0.26, 0.34, 0.15), 0x5a4028], [softBox(0, 0.4, -0.19, 0.27, 0.05, 0.16), 0x3f2c1a], ...[-1, 1].map(s => [alienLimb([[s * 0.1, 0.4, -0.12], [s * 0.115, 0.42, 0.02], [s * 0.11, 0.26, 0.12], [s * 0.13, 0.1, 0.02], [s * 0.11, 0.08, -0.12]], [0.014, 0.014], 20, 8), 0x3f2c1a]),
      [heroRing(0.082, 0.034, 0.425, 1, 0.95), o.accent], [alienLimb([[0.05, 0.42, 0.08], [0.08, 0.33, 0.13], [0.075, 0.2, 0.135], [0.09, 0.12, 0.13]], [0.028, 0.03, 0.028, 0.02], 16, 8).scale(1, 1, 1), o.accent], [alienLimb([[0, 0.42, 0.1], [0, 0.25, 0.128], [0, 0.03, 0.105]], [0.006, 0.006], 12, 5), 0x8a8a8a]);
    if (id === 'elder') l.push([alienBlob(0, 0.35, 0, 0.215, 0.11, 0.15, null, 28), o.accent], ...Array.from({ length: 13 }, (_, i) => { const a = -1.5 + i * 0.25; return [alienDot(Math.sin(a) * 0.125, 0.4 - Math.cos(a) * 0.09, Math.cos(a) * 0.135, 0.016), [0x4fd0a0, 0xe8d8b0, 0xd0803a][i % 3]]; }));
    return l;
  });
  add(head, 'Head', () => villagerHead(id, o));
  const eyes = wildAdd(head, id + 'Eyes', wildEye(), 0xffffff, () => [-1, 1].flatMap(s => [[alienBlob(s * 0.038, 0.163, 0.088, 0.0185, 0.0125, 0.0145, null, 12), 0xeee8e0], [alienDot(s * 0.037, 0.163, 0.0985, 0.0068), o.eye], [alienDot(s * 0.037, 0.163, 0.1035, 0.0034), 0x050505]]));
  // Shoulder → elbow → hand
  const arms = [-1, 1].map(s => {
    const up = J(spine, s * 0.172 * w, 0.35, 0), low = J(up, 0, -0.25, 0), end = J(low, 0, -0.23, 0), n = s < 0 ? 'R' : 'L', bare = id === 'grax';
    add(up, 'ArmUp', () => [[suitTube(0.3, [[0, 0.055], [0.2, 0.068 * w], [0.6, 0.054 * w], [1, 0.05 * w]], { y: 0.045 }), o.top]]);
    add(low, 'ArmLow', () => [[suitTube(0.25, bare ? [[0, 0.05 * w], [0.35, 0.05 * w], [1, 0.032 * w]] : robe ? [[0, 0.05], [0.5, 0.058], [0.95, 0.08], [1, 0.07]] : [[0, 0.046], [0.35, 0.05], [1, 0.04]], { y: 0.03, fold: bare ? 0 : 0.05 }), bare ? o.skin : o.top], [alienLimb([[0, -0.1, 0], [0, -0.18, 0], [0, -0.265, 0.002]], [0.028, 0.026, 0.024], 8, 9), o.skin], ...(robe ? [[heroRing(0.074, 0.009, -0.195), o.accent]] : [[heroRing(0.04 * w, 0.009, -0.19), 0x4a3018]])]);
    add(end, 'Hand' + n, () => [[alienBlob(0, -0.045, 0.004, 0.02, 0.046, 0.037, null, 16), o.skin], ...[0, 1, 2, 3].map(i => { const z = 0.029 - i * 0.018, l = [0.05, 0.057, 0.053, 0.042][i]; return [alienLimb([[0, -0.07, z], [-s * 0.008, -0.07 - l * 0.6, z], [-s * 0.026, -0.07 - l * 0.95, z]], [0.01, 0.0095, 0.007], 8, 6), o.skin]; }), [alienLimb([[-s * 0.004, -0.025, 0.03], [-s * 0.014, -0.055, 0.052], [-s * 0.022, -0.08, 0.052]], [0.011, 0.0105, 0.008], 8, 6), o.skin]]);
    return { up, low, end };
  });
  // The glowing things: staff crystal, fuel, helmet lamp
  if (id === 'zara') add(arms[1].end, 'Herbs', () => [[wildHair(alienBlob(-0.02, -0.03, 0.08, 0.02, 0.02, 0.05, null, 12), 90, 0.17, 0.007, [0, 0.4, 1]), 0x5f9a3a], ...[0, 1, 2, 3].map(i => [alienDot(-0.05 + i * 0.022, 0.02 + (i % 2) * 0.03, 0.2 + (i % 3) * 0.02, 0.013), i % 2 ? 0xd86a9a : 0xe8c04a])]);
  let glow = null; const light = (parent, name, color, shapes) => { glow = wildGlow(color, 1); parent.add(new THREE.Mesh(wildShape(id + name, () => heroJoin(shapes())), glow)); };
  if (id === 'grax') light(head, 'Lamp', 0xffd890, () => [alienBlob(0, 0.262, 0.139, 0.02, 0.02, 0.01, null, 14)]);
  if (id === 'pip') { light(spine, 'Fuel', 0xffa020, () => [-1, 0, 1].map(i => alienLimb([[i * 0.08, 0.4, -0.2], [i * 0.08, 0.47, -0.2], [i * 0.08, 0.54, -0.2]], [0.028, 0.03, 0.028], 12, 12))); add(spine, 'Caps', () => [-1, 0, 1].map(i => [heroRing(0.03, 0.007, 0.51).translate(i * 0.08, 0, -0.2), 0x6a6f76])); }
  if (id === 'elder') {
    const staff = J(g, -0.36, 0, 0.2);
    add(staff, 'Staff', () => [[alienLimb([[0, 0.01, 0], [0.012, 0.4, 0.008], [-0.008, 0.9, 0], [0.01, 1.3, 0], [0.0, 1.42, 0]], [0.019, 0.02, 0.022, 0.026, 0.02], 34, 9), 0x5a3d22], ...[-1, 1].map(s => [alienLimb([[0, 1.38, 0], [s * 0.065, 1.46, 0], [s * 0.062, 1.56, 0], [s * 0.02, 1.62, 0]], [0.02, 0.017, 0.012, 0.004], 16, 7), 0x5a3d22]), ...[0, 1].map(i => { const f = wildFeather(0, 0, 0, 0, 0.16, 0.017); f.rotateX(-1.45 + Math.PI); f.translate(0.02 + i * 0.012, 1.33, 0.025); return [f, i ? 0xc4502a : 0x2f6f86]; })]);
    light(staff, 'Gem', 0x3fe0a0, () => [new THREE.OctahedronGeometry(0.036, 0).scale(1, 1.5, 1).translate(0, 1.52, 0)]); staff.add(Object.assign(realGlow(0x2fc890, 0.55), {})); staff.children[staff.children.length - 1].position.y = 1.52;
  }
  // Floating gold marker so you know you can talk to them
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0xffa020, emissiveIntensity: 1.1 })); marker.material.userData.rough = true; root.add(marker);
  root.userData.marker = marker; root.userData.markerY = 1.62 * o.tall + (id === 'elder' ? 0.42 : 0.3); root.userData.body = body; marker.position.y = root.userData.markerY;

  let t = Math.random() * 9, hi = 0, face = 0, look = 0;
  root.userData.villager = (dt, p) => {
    t += dt; const dx = p.x - root.position.x, dz = p.z - root.position.z, d = Math.hypot(dx, dz), near = d < 4.5, turnTo = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    const want = near ? Math.atan2(dx, dz) : Math.sin(t * 0.13 + o.tall * 40) * 0.7; face += turnTo(want, face) * Math.min(1, dt * 2); root.rotation.y = face; // turns to greet you
    look += (wildClamp(near ? turnTo(want, face) : Math.sin(t * 0.5) * 0.5, -0.9, 0.9) - look) * Math.min(1, dt * 5); hi += ((near && d > 1.8 ? 1 : 0) - hi) * Math.min(1, dt * 4);
    const b = Math.sin(t * 1.6), sway = Math.sin(t * 0.5); hips.position.set(sway * 0.012, 0.8, 0); hips.rotation.z = sway * 0.015;
    spine.rotation.set(stoop + b * 0.01, -look * 0.15, -sway * 0.02); body.scale.z = 1 + b * 0.018; head.rotation.set(-stoop * 0.9 + (near ? -0.02 : 0.04) + b * 0.01, look, sway * 0.04);
    const talk = near && d <= 1.8 ? 1 : 0, wave = Math.sin(t * 9) * 0.3;
    const set = (a, s, x, z, e, y) => { a.up.rotation.set(x, y || 0, s * z); a.low.rotation.set(e, 0, 0); };
    if (id === 'elder') { set(arms[0], -1, -0.62, 0.3, -0.62); set(arms[1], 1, -0.15 - hi * 0.9, 0.12, -0.45 - hi * 0.6 + wave * hi * 0.4); }
    else {
      set(arms[0], -1, wildMix(0.03 + b * 0.02 - talk * (0.35 + 0.12 * Math.sin(t * 2.3)), -2.5, hi), wildMix(0.14, 0.35 + wave * 0.5, hi), wildMix(-0.25 - talk * 0.7, -0.45, hi));
      set(arms[1], 1, id === 'zara' ? -0.5 : 0.02 - b * 0.02 - talk * 0.2, 0.14, id === 'zara' ? -1.15 : id === 'pip' ? -0.4 : -0.3 - talk * (0.5 + 0.2 * Math.sin(t * 1.9)));
    }
    if (glow) glow.emissiveIntensity = 1.1 + Math.sin(t * 2.4) * 0.3;
    eyes.scale.y = (t % 3.7) < 0.12 ? 0.94 : 1;
  };
  root.userData.villager(0, { x: 0, z: 99 });
  return root;
}
