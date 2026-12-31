// ════════════════════════════════════════
// js/astronaut3d.js — the astronaut you play as
// A human-shaped body with real joints (hips, knees, ankles, spine,
// shoulders, elbows) and movement that is worked out from them.
// Uses the shape helpers in aliens3d.js. Speed and reach are unchanged.
// ════════════════════════════════════════

const HERO = { geo: {}, hipY: 0.8, thigh: 0.37, shin: 0.34, sole: 0.075 };
const heroShape = (name, build) => HERO.geo[name] || (HERO.geo[name] = build());

// Join shapes into one, moved so (ox, oy, oz) becomes the joint
function heroJoin(list) {
  const v = [], n = [];
  list.forEach(g => { const q = g.index ? g.toNonIndexed() : g; v.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
// A sleeve of suit hanging down from y = 0, with cloth folds near the joints.
// prof is [[how far down 0..1, thickness], ...]
function suitTube(len, prof, o) {
  o = Object.assign({ x: 0, y: 0, z: 0, wide: 1, deep: 1, fold: 0.05, bow: 0 }, o);
  const R = t => { let i = 0; while (i < prof.length - 2 && t > prof[i + 1][0]) i++; const k = Math.min(1, Math.max(0, (t - prof[i][0]) / (prof[i + 1][0] - prof[i][0]))), s = k * k * (3 - 2 * k); return prof[i][1] * (1 - s) + prof[i + 1][1] * s; };
  return alienBlob(o.x, o.y, o.z, 1, 1, 1, v => {
    const t = Math.acos(Math.max(-1, Math.min(1, v.y))) / Math.PI, a = Math.atan2(v.z, v.x), end = Math.max(0, 1 - Math.min(t, 1 - t) / 0.07);
    const joint = 0.25 + Math.exp(-Math.pow(t / 0.2, 2)) + Math.exp(-Math.pow((1 - t) / 0.2, 2));
    const r = R(t) * Math.sqrt(Math.max(0, 1 - end * end)) * (1 + o.fold * joint * Math.sin(t * len * 105 + 1.7 * Math.sin(a * 2 + t * 5)));
    v.set(Math.cos(a) * r * o.wide, -t * len, Math.sin(a) * r * o.deep + o.bow * Math.sin(t * Math.PI));
  }, 42);
}
// A box with soft edges
const softBox = (x, y, z, w, h, d) => alienBlob(x, y, z, w / 2, h / 2, d / 2, v => { const n = 7; v.multiplyScalar(Math.pow(Math.pow(Math.abs(v.x), n) + Math.pow(Math.abs(v.y), n) + Math.pow(Math.abs(v.z), n), -1 / n)); }, 26);
const heroRing = (r, thick, y, wide, deep) => { const g = new THREE.TorusGeometry(r, thick, 10, 32); g.rotateX(Math.PI / 2); g.scale(wide || 1, 1, deep || 1); g.translate(0, y, 0); return g; };

function makeAstronaut(skinId) {
  const sc = SKIN_SUITS[skinId] || SKIN_SUITS.astronaut, plain = !SKIN_SUITS[skinId] || skinId === 'astronaut';
  const M = (color, rough, more) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough }, more));
  const accentColor = new THREE.Color(sc.accent);
  const suit = M(sc.suit, 0.8), grey = M(0x59616e, 0.7), metal = M(0xa9b2be, 0.35, { metalness: 0.55 });
  const accent = M(sc.accent, 0.55, { emissive: accentColor.clone().multiplyScalar(0.15), emissiveIntensity: 0.4 });
  const root = new THREE.Group();
  const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
  const add = (parent, name, mat, build) => { const m = new THREE.Mesh(heroShape(name, () => heroJoin(build())), mat); m.castShadow = !mat.transparent; m.receiveShadow = !mat.transparent; parent.add(m); return m; };

  // Hips, waist and chest
  const hips = joint(root, 0, HERO.hipY, 0);
  add(hips, 'pelvis', suit, () => [suitTube(0.23, [[0, 0.12], [0.45, 0.158], [1, 0.1]], { y: 0.13, deep: 0.74, fold: 0.025 })]);
  add(hips, 'belt', grey, () => [heroRing(0.143, 0.016, 0.085, 1, 0.76), softBox(0.115, 0.055, 0.085, 0.07, 0.08, 0.045), softBox(-0.115, 0.055, 0.085, 0.07, 0.08, 0.045)]);
  const spine = joint(hips, 0, 0.09, 0);
  const chest = add(spine, 'torso', suit, () => [suitTube(0.47, [[0, 0.06], [0.13, 0.135], [0.3, 0.19], [0.55, 0.172], [0.82, 0.138], [1, 0.12]], { y: 0.445, deep: 0.7, fold: 0.022 })]);
  add(spine, 'harness', grey, () => [-1, 1].map(s => alienLimb([[s * 0.1, 0.405, -0.1], [s * 0.112, 0.435, 0], [s * 0.105, 0.35, 0.115], [s * 0.09, 0.2, 0.128], [s * 0.1, 0.05, 0.098]], [0.014, 0.016, 0.014], 22, 8)));
  add(spine, 'chestBox', metal, () => [softBox(0, 0.215, 0.138, 0.15, 0.105, 0.05), heroRing(0.1, 0.018, 0.425, 1, 0.95)]);
  add(spine, 'chestLights', accent, () => [softBox(-0.022, 0.23, 0.163, 0.075, 0.04, 0.012), alienDot(0.045, 0.24, 0.164, 0.012), alienDot(0.045, 0.205, 0.164, 0.012), heroRing(0.112, 0.01, 0.405, 1, 0.92)]);
  add(spine, 'pack', M(sc.suit, 0.6), () => [softBox(0, 0.235, -0.185, 0.27, 0.38, 0.14), softBox(0, 0.13, -0.265, 0.2, 0.13, 0.045)]);
  add(spine, 'packBits', grey, () => [alienLimb([[0.11, 0.12, -0.19], [0.21, 0.11, -0.06], [0.17, 0.17, 0.1], [0.07, 0.2, 0.14]], [0.014, 0.014], 20, 8), alienLimb([[-0.11, 0.12, -0.19], [-0.21, 0.11, -0.06], [-0.17, 0.17, 0.1], [-0.07, 0.2, 0.14]], [0.014, 0.014], 20, 8),
    alienLimb([[0.1, 0.4, -0.2], [0.1, 0.5, -0.2], [0.1, 0.6, -0.2]], [0.006, 0.005], 6, 6), softBox(0, 0.33, -0.257, 0.17, 0.05, 0.02)]);
  const antTip = add(spine, 'packLight', new THREE.MeshStandardMaterial({ color: 0xff5050, emissive: 0xcc2020, emissiveIntensity: 1 }), () => [alienDot(0.1, 0.605, -0.2, 0.017)]);

  // Head: a helmet with a window in front
  const head = joint(spine, 0, 0.45, 0.012), bowl = joint(head, 0, 0.135, 0.01), r = 0.168, open = 1.08;
  bowl.rotation.x = -0.2;
  const shellGeo = (rad, a, b) => { const g = new THREE.SphereGeometry(rad, 40, 26, 0, Math.PI * 2, a, b); g.rotateX(Math.PI / 2); return g; };
  add(bowl, 'helmet', suit, () => [shellGeo(r, open, Math.PI - open)]);
  add(bowl, 'helmetTrim', metal, () => { const g = new THREE.TorusGeometry(r * Math.sin(open), 0.012, 10, 44); g.translate(0, 0, r * Math.cos(open)); return [g, ...[-1, 1].map(s => { const c = new THREE.CylinderGeometry(0.042, 0.047, 0.03, 20); c.rotateZ(Math.PI / 2); c.translate(s * 0.166, -0.005, -0.015); return c; })]; });
  add(bowl, 'helmetStripe', accent, () => { const g = new THREE.TorusGeometry(r + 0.001, 0.008, 6, 30, 1.75); g.rotateZ(0.65 + 0.03); g.rotateY(Math.PI / 2); return [g]; });
  // Fogged-up white glass hides the astronaut's face. The skeleton's glass is
  // clear so its skull shows, and the other skins have tinted glass.
  const clear = skinId === 'skeleton';
  if (clear) add(bowl, 'liner', M(0x39424f, 0.9, { side: THREE.BackSide }), () => [shellGeo(r * 0.97, open, Math.PI - open)]);
  add(bowl, 'glass', clear ? M(0xbfe4ff, 0.04, { metalness: 0.1, transparent: true, opacity: 0.17, depthWrite: false, envMapIntensity: 3 })
    : plain ? M(0xd3e0ea, 0.32, { emissive: 0x8fa6b8, emissiveIntensity: 0.42, envMapIntensity: 1.5 })
    : M(sc.visor, 0.12, { metalness: 0.5, envMapIntensity: 2.5 }), () => [shellGeo(r * 0.985, 0, open + 0.03)]);
  if (!plain) {
    // The skins' ears, manes, hats... were made for a bigger, lower head
    const extras = joint(head, 0, 0.135, 0.01), inner = joint(extras, 0, -1.12, 0); extras.scale.setScalar(r / 0.262);
    applySkinAdornments(inner, skinId);
  }

  // Arms: shoulder → elbow → hand
  const arms = [], elbows = [], hands = [];
  [-1, 1].forEach(s => {
    const a = joint(spine, s * 0.183, 0.355, 0), side = s < 0 ? 'R' : 'L';
    add(a, 'upperArm', suit, () => [suitTube(0.3, [[0, 0.06], [0.2, 0.076], [0.6, 0.058], [1, 0.05]], { y: 0.045 })]);
    add(a, 'armBand', accent, () => [heroRing(0.064, 0.007, -0.1)]);
    const e = joint(a, 0, -0.245, 0);
    add(e, 'foreArm', suit, () => [suitTube(0.25, [[0, 0.05], [0.35, 0.056], [1, 0.042]], { y: 0.03 })]);
    add(e, 'cuff', metal, () => [heroRing(0.043, 0.01, -0.2)]);
    const h = joint(e, 0, -0.215, 0);
    add(h, 'hand' + side, grey, () => [softBox(0, -0.045, 0.004, 0.034, 0.085, 0.074),
      ...[0, 1, 2, 3].map(i => { const z = 0.031 - i * 0.02, l = [0.05, 0.057, 0.053, 0.042][i]; return alienLimb([[0, -0.075, z], [-s * 0.006, -0.075 - l * 0.6, z], [-s * 0.024, -0.075 - l, z]], [0.0115, 0.0115, 0.0095], 10, 7); }),
      alienLimb([[-s * 0.004, -0.025, 0.034], [-s * 0.012, -0.055, 0.055], [-s * 0.02, -0.085, 0.056]], [0.013, 0.013, 0.01], 10, 7)]);
    arms.push(a); elbows.push(e); hands.push(h);
  });

  // Legs: hip → knee → ankle
  const legs = [], knees = [], feet = [];
  [-1, 1].forEach(s => {
    const l = joint(hips, s * 0.083, -0.02, 0);
    add(l, 'thigh', suit, () => [suitTube(0.44, [[0, 0.075], [0.2, 0.093], [0.65, 0.074], [1, 0.062]], { y: 0.045, bow: 0.008 })]);
    const k = joint(l, 0, -HERO.thigh, 0);
    add(k, 'shin', suit, () => [suitTube(0.36, [[0, 0.06], [0.3, 0.068], [0.75, 0.052], [1, 0.05]], { y: 0.035, bow: -0.012 })]);
    add(k, 'kneePad', grey, () => [alienBlob(0, -0.005, 0.044, 0.045, 0.058, 0.03, null, 20)]);
    add(k, 'shinBand', accent, () => [heroRing(0.064, 0.007, -0.215)]);
    const f = joint(k, 0, -HERO.shin, 0);
    add(f, 'boot', grey, () => [suitTube(0.13, [[0, 0.055], [0.5, 0.058], [1, 0.052]], { y: 0.075, fold: 0.02 }), alienBlob(0, -0.032, 0.05, 0.05, 0.042, 0.118, v => { if (v.y < 0) v.y *= 0.85; v.x *= 1 + 0.12 * v.z; }, 28)]);
    add(f, 'bootSole', metal, () => [alienBlob(0, -0.062, 0.05, 0.054, 0.014, 0.125, v => { v.x *= 1 + 0.12 * v.z; }, 24)]);
    legs.push(l); knees.push(k); feet.push(f);
  });

  const st = { phase: 0, v: 0, move: 0, swing: 0, time: Math.random() * 9 };
  root.userData = { arms, legs, antTip, head, swing: () => { if (st.swing <= 0 || st.swing > 0.45) st.swing = 0.0001; },
    pose: (dt, speed) => heroPose({ hips, spine, chest, head, arms, elbows, hands, legs, knees, feet }, st, dt, speed) };
  root.userData.pose(0, 0);
  root.scale.setScalar(1.1);
  return root;
}

// ── Movement ────────────────────────────────────────────────────
// speed = how fast the astronaut is really travelling. The step length and
// the walk → run change come from that, so the feet match the ground.
function heroPose(b, st, dt, speed) {
  const mix = (a, c, k) => a + (c - a) * k, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), ease = k => k * k * (3 - 2 * k);
  st.time += dt; st.v += (speed - st.v) * Math.min(1, dt * 12);
  st.move += ((speed > 0.25 ? 1 : 0) - st.move) * Math.min(1, dt * 11);
  const m = st.move, run = clamp((st.v - 1.6) / 2.4, 0, 1), t = st.time;
  st.phase += dt * st.v * 6.2832 / (1 + 0.35 * st.v);
  const breathe = Math.sin(t * 1.7), shift = Math.sin(t * 0.45); // standing still: breathe, shift weight

  let lowest = 0;
  const lead = Math.cos(st.phase);
  [0, 1].forEach(i => {
    const p = st.phase + i * Math.PI, s = i ? 1 : -1;
    const swing = Math.max(0, -Math.sin(p + 0.4)), stance = Math.max(0, Math.sin(p));
    const hip = mix(-0.03, -mix(0.42, 0.78, run) * Math.cos(p) - mix(0.04, 0.2, run), m);
    const knee = mix(0.06, 0.1 + swing * mix(0.95, 1.65, run) + stance * mix(0.1, 0.38, run), m);
    const pitch = mix(0, mix(0.1, 0.2, run) - mix(0.3, 0.45, run) * Math.cos(p) + swing * 0.35 * run, m); // angle of the sole
    b.legs[i].rotation.set(hip, 0, s * mix(0.045, 0.005, m)); b.knees[i].rotation.x = knee; b.feet[i].rotation.x = clamp(pitch - hip - knee, -0.75, 0.75);
    const sole = hip + knee + b.feet[i].rotation.x, ankle = -0.02 - HERO.thigh * Math.cos(hip) - HERO.shin * Math.cos(hip + knee);
    const tip = Math.min(-HERO.sole * Math.cos(sole) + 0.06 * Math.sin(sole), -HERO.sole * Math.cos(sole) - 0.16 * Math.sin(sole));
    lowest = Math.min(lowest, ankle + tip);
    // arms swing opposite to the legs
    b.arms[i].rotation.set(mix(0.05 + breathe * 0.015, mix(0.38, 0.72, run) * Math.cos(p) + 0.1 * run, m), 0, s * mix(0.13, 0.1 + 0.06 * run, m));
    b.elbows[i].rotation.set(-mix(0.24 + breathe * 0.02, mix(0.3, 1.5, run) - 0.22 * Math.cos(p), m), 0, -s * 0.22 * run * m);
    b.hands[i].rotation.x = -0.1;
  });
  // The lower foot always rests on the ground; runners leave it briefly
  b.hips.position.set(shift * 0.012 * (1 - m), -lowest + m * run * 0.045 * Math.max(0, Math.cos(2 * st.phase + 0.5)), 0);
  const twist = mix(0.1, 0.17, run) * lead * m, lean = mix(0.015, mix(0.05, 0.2, run), m);
  b.hips.rotation.set(0, -twist, mix(shift * 0.012, 0.035 * Math.sin(st.phase), m));
  b.spine.rotation.set(lean + breathe * 0.008 * (1 - m), twist * 2.1, -b.hips.rotation.z * 1.3);
  b.chest.scale.set(1 + breathe * 0.008, 1, 1 + breathe * 0.02);
  const look = Math.sin(t * 0.37) * Math.sin(t * 0.83);
  b.head.rotation.set(-lean * 0.75 - 0.04, -twist * 1.1 + look * 0.45 * (1 - m), 0);

  // Hitting and gathering: wind up, swing through, settle back
  if (st.swing > 0) {
    st.swing += dt; const k = st.swing / 0.42;
    if (k >= 1) st.swing = 0;
    else {
      const w = k < 0.16 ? ease(k / 0.16) : k > 0.62 ? 1 - ease((k - 0.62) / 0.38) : 1, hit = ease(clamp((k - 0.14) / 0.24, 0, 1));
      const over = (rot, axis, v) => { rot[axis] = mix(rot[axis], v, w); };
      over(b.arms[0].rotation, 'x', mix(0.55, -1.45, hit)); over(b.arms[0].rotation, 'z', mix(-0.45, 0.12, hit)); over(b.elbows[0].rotation, 'x', mix(-1.9, -0.2, hit));
      over(b.arms[1].rotation, 'x', mix(-0.7, 0.35, hit)); over(b.elbows[1].rotation, 'x', -1.2);
      over(b.spine.rotation, 'y', mix(-0.5, 0.5, hit)); over(b.spine.rotation, 'x', mix(0, 0.3, hit)); over(b.head.rotation, 'y', mix(0.4, -0.4, hit));
    }
  }
}

// Called every frame for the player
function updateAstronaut(dt) {
  const g = E.player, ud = g.userData, p = g.position;
  if (ud.lastX === undefined) { ud.lastX = p.x; ud.lastZ = p.z; ud.punch = 0; }
  const v = dt > 0 ? Math.hypot(p.x - ud.lastX, p.z - ud.lastZ) / dt : 0; ud.lastX = p.x; ud.lastZ = p.z;
  if (E.punch > ud.punch) ud.swing();
  ud.punch = E.punch || 0;
  ud.pose(dt, v > 9 ? 0 : v); // faster than 9 is a jump to a new place, not a run
  // Turn the short way round, leaning into it
  const turn = Math.atan2(Math.sin(E.faceAngle - g.rotation.y), Math.cos(E.faceAngle - g.rotation.y));
  g.rotation.y += turn * Math.min(1, dt * 14);
  g.rotation.z += (-turn * 0.09 * Math.min(1, v / 4) - g.rotation.z) * Math.min(1, dt * 10);
}
