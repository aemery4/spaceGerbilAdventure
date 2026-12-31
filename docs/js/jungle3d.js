// ════════════════════════════════════════
// js/jungle3d.js — realistic plants for the Zorbax jungle
// Swaps the simple cone trees, ball bushes and square swamp tiles for
// palms, leafy trees, ferns and pools. Only looks change: the map
// underneath (what blocks you, what slows you) stays exactly the same.
// The jungle is huge, so it is split into chunks and only the chunks
// near the player are drawn.
// ════════════════════════════════════════

const JUNGLE = { tex: null, depth: {}, chunks: [], size: 16,
  view: new THREE.Frustum(), mat: new THREE.Matrix4(), box: new THREE.Box3(),
  time: { value: 0 }, player: { value: new THREE.Vector3(0, 0, -10) } };

// ── Leaf pictures, painted by code ──────────────────────────────
function paintTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function jungleTextures() {
  if (JUNGLE.tex) return JUNGLE.tex;
  const R = (a, b) => a + Math.random() * (b - a);
  const leaf = (g, len, wid, color, rib) => { // points along +x from 0,0
    g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.4, -wid, len, 0); g.quadraticCurveTo(len * 0.4, wid, 0, 0); g.fill();
    if (rib) { g.strokeStyle = rib; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.94, 0); g.stroke(); }
  };
  const frond = paintTexture(256, 512, (g, w, h) => {
    for (let y = 498; y > 16; y -= 8) {
      const t = 1 - y / h, L = 118 * Math.pow(Math.sin(Math.PI * (0.13 + 0.84 * t)), 0.7);
      [-1, 1].forEach(s => { g.save(); g.translate(w / 2, y); g.scale(s, 1); g.rotate(R(-0.62, -0.38)); leaf(g, L * R(0.88, 1.08), 7, `hsl(${R(88, 118)},${R(38, 52)}%,${R(30, 50)}%)`, 'rgba(210,230,140,0.25)'); g.restore(); });
    }
    g.strokeStyle = '#8b9a4c'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 14); g.stroke();
  });
  const cluster = paintTexture(256, 256, g => {
    for (let i = 0; i < 60; i++) {
      const a = R(0, 6.283), r = R(0, 62), deep = i / 60;
      g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(a + R(-0.7, 0.7));
      leaf(g, R(40, 60), R(13, 19), `hsl(${R(92, 128)},${R(34, 50)}%,${R(18, 28) + deep * 22}%)`, 'rgba(215,240,160,0.35)'); g.restore();
    }
  });
  const broad = paintTexture(256, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, h, 0, 0); grad.addColorStop(0, '#3c7a34'); grad.addColorStop(0.6, '#5a9c42'); grad.addColorStop(1, '#86b850');
    g.fillStyle = grad; g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(-60, h * 0.8, 10, h * 0.2, w / 2, 4); g.bezierCurveTo(w - 10, h * 0.2, w + 60, h * 0.8, w / 2, h); g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(205,232,150,0.55)'; g.lineWidth = 3;
    for (let y = h - 30; y > 20; y -= 34) [-1, 1].forEach(s => { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * 60, y - 14, w / 2 + s * 130, y - 74); g.stroke(); });
    g.restore(); g.strokeStyle = '#b6d084'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke();
  });
  return (JUNGLE.tex = { frond, cluster, broad });
}

// Leaves that sway, and melt away when they would hide the player
function leafMaterial(map, sway, color) {
  const m = new THREE.MeshLambertMaterial({ map, color: color || 0xc4ccbc, alphaTest: map ? 0.4 : 0, side: THREE.DoubleSide });
  const u = { uT: JUNGLE.time, uPl: JUNGLE.player, uSway: { value: sway } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform float uT, uSway; varying vec3 vVP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vVP = -mvPosition.xyz;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
      #else
        float ph = 0.0;
      #endif
      float bend = uSway * transformed.y;
      transformed.x += (sin(uT * 1.2 + ph) + 0.5 * sin(uT * 2.7 + position.z * 3.0 + ph)) * bend;
      transformed.z += cos(uT * 1.0 + ph + position.x * 2.0) * bend * 0.7;`);
    s.fragmentShader = 'uniform vec3 uPl; varying vec3 vVP;\n' + s.fragmentShader.replace(/gl_FrontFacing/g, 'true')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vVP.z < -uPl.z - 0.5) {
          float off = length(vVP.xy / vVP.z - uPl.xy / uPl.z) * -uPl.z;
          float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (smoothstep(0.7, 1.7, off) <= dith) discard;
        }`);
  };
  return m;
}
function leafDepth(name) { // so shadows are leaf-shaped too
  return JUNGLE.depth[name] || (JUNGLE.depth[name] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: jungleTextures()[name], alphaTest: 0.4, side: THREE.DoubleSide }));
}

// ── Plant shapes ────────────────────────────────────────────────
function leafShape(build) {
  const v = [], n = [], uv = [];
  const vert = (p, nn, a, b) => { v.push(p[0], p[1], p[2]); const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; n.push(nn[0] / l, nn[1] / l, nn[2] / l); uv.push(a, b); };
  const quad = (a, b, c, d, n1, n2, v0, v1) => { vert(a, n1, 0, v0); vert(b, n1, 1, v0); vert(c, n2, 1, v1); vert(a, n1, 0, v0); vert(c, n2, 1, v1); vert(d, n2, 0, v1); };
  // an arching leaf growing outward from (0, y, 0)
  const arch = (yaw, y, len, wid, rise, droop, start) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), S = 5;
    const at = t => { const r = (start || 0) + len * t * (1 - 0.12 * t); return [c * r, y + rise * t - droop * t * t, s * r]; };
    for (let i = 0; i < S; i++) {
      const p = at(i / S), q = at((i + 1) / S), h = wid / 2, nn = [c * 0.35, 0.93, s * 0.35];
      quad([p[0] + s * h, p[1], p[2] - c * h], [p[0] - s * h, p[1], p[2] + c * h], [q[0] - s * h, q[1], q[2] + c * h], [q[0] + s * h, q[1], q[2] - c * h], nn, nn, i / S, (i + 1) / S);
    }
  };
  build({ quad, arch });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
const palmLeavesGeo = () => leafShape(({ arch }) => { for (let i = 0; i < 13; i++) arch(i * 2.4, 2.92, 1.15 + (i % 3) * 0.16, 0.5, 0.75 - (i % 4) * 0.2, 1.0 + (i % 3) * 0.18); });
const fernGeo = () => leafShape(({ arch }) => { for (let i = 0; i < 11; i++) arch(i * 2.4, 0, 0.5 + (i % 3) * 0.1, 0.24, 0.95 - (i % 4) * 0.12, 0.85); });
const broadPlantGeo = () => leafShape(({ arch }) => { for (let i = 0; i < 7; i++) { arch(i * 2.4, 0, 0.16, 0.03, 0.55 + (i % 3) * 0.2, 0); arch(i * 2.4, 0.55 + (i % 3) * 0.2, 0.5, 0.36, 0.16, 0.42, 0.14); } });
const canopyGeo = () => leafShape(({ quad }) => {
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 64; i++) {
    const y = 1 - 1.4 * (i + 0.5) / 64, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), k = 0.6 + R() * 0.45;
    const c = new THREE.Vector3(d.x * k, 3.05 + d.y * 0.72 * k, d.z * k), f = d.clone().add(new THREE.Vector3(R() - 0.5, R() * 0.8, R() - 0.5)).normalize();
    const t = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(f).normalize(), b = new THREE.Vector3().crossVectors(f, t), h = 0.33 + R() * 0.12;
    const P = (u, w) => [c.x + (t.x * u + b.x * w) * h, c.y + (t.y * u + b.y * w) * h, c.z + (t.z * u + b.z * w) * h], nn = [d.x, d.y + 0.45, d.z];
    quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), nn, nn, 0, 1);
  }
});
const flatLeafGeo = () => leafShape(({ quad }) => quad([-0.05, 0, 0.1], [0.05, 0, 0.1], [0.05, 0.015, -0.1], [-0.05, 0.015, -0.1], [0, 1, 0], [0, 1, 0], 0, 1));
const palmTrunkGeo = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.1, 0], [0.09, 0.8, 0.03], [0.1, 1.8, -0.03], [0, 2.95, 0]].map(p => new THREE.Vector3(...p))), 8, 0.095, 8);
const treeTrunkGeo = () => { // wide roots at the bottom
  const g = new THREE.LatheGeometry([[0.46, 0], [0.29, 0.16], [0.2, 0.5], [0.15, 1.2], [0.12, 2.9]].map(p => new THREE.Vector2(...p)), 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.32 * Math.sin(a * 5) * Math.max(0, 1 - p.getY(i) / 0.9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
};
function poolGeo() {
  const g = new THREE.CircleGeometry(0.72, 18), p = g.attributes.position; g.rotateX(-Math.PI / 2);
  for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return g;
}
function brambleGeo(dropY) { // tangled thorny vines for the sealed path
  const v = [], n = [], add = g => { const q = g.index ? g.toNonIndexed() : g; v.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); };
  let seed = 11; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 9; i++) {
    const pts = [0, 1, 2, 3, 4].map(k => new THREE.Vector3((R() - 0.5) * 1.15, k === 0 ? 0 : (0.35 + R() * 0.65) * (k === 4 ? 0.7 : 2.4), (R() - 0.5) * 1.15)), curve = new THREE.CatmullRomCurve3(pts);
    add(new THREE.TubeGeometry(curve, 12, 0.045 + R() * 0.035, 5));
    for (let k = 1; k < 9; k++) { const c = new THREE.ConeGeometry(0.03, 0.2, 4); c.translate(0, 0.12, 0); c.rotateX(R() * 6); c.rotateZ(R() * 6); const p = curve.getPoint(k / 9); c.translate(p.x, p.y, p.z); add(c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.translate(0, -dropY, 0); return g;
}

// ── Put it all into the world ───────────────────────────────────
function buildJungle(scene, cfg, c, touch) {
  const T = jungleTextures(), CH = JUNGLE.size, R = (a, b) => a + Math.random() * (b - a);
  const old = []; scene.traverse(o => { if (['tree', 'bush', 'vine', 'swamp'].includes(o.userData.kind)) old.push(o); });
  old.forEach(o => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); });

  const bark = (color, stain) => roughen(new THREE.MeshStandardMaterial({ color, roughness: 1 }), { world: true, scale: 7, bump: 0.09, grain: 0.8, stain: 0.7, stainColor: stain });
  const kinds = {
    palmTrunk: [palmTrunkGeo(), bark(0x6b5a42, 0x4a4a30), true], palmLeaves: [palmLeavesGeo(), leafMaterial(T.frond, 0.012), true, 'frond'],
    trunk: [treeTrunkGeo(), bark(0x4f3d2a, 0x35502a), true], canopy: [canopyGeo(), leafMaterial(T.cluster, 0.01), true, 'cluster'],
    fern: [fernGeo(), leafMaterial(T.frond, 0.03), true, 'frond'], broad: [broadPlantGeo(), leafMaterial(T.broad, 0.03), true, 'broad'],
    pool: [poolGeo(), new THREE.MeshStandardMaterial({ color: 0x16261c, roughness: 0.16, metalness: 0.1, envMapIntensity: 1 }), false],
    grass: [grassTuft(), leafMaterial(null, 0.06, c.grass), false], litter: [flatLeafGeo(), leafMaterial(T.broad, 0), false]
  };
  const tint = new THREE.Color(), dummy = new THREE.Object3D();
  for (let cz = 0; cz < E.rows; cz += CH) for (let cx = 0; cx < E.cols; cx += CH) {
    const put = {}; const add = (k, x, y, z, s, sy, col) => (put[k] = put[k] || []).push([x, y, z, s, sy, col, R(0, 6.283)]);
    for (let z = cz; z < Math.min(cz + CH, E.rows); z++) for (let x = cx; x < Math.min(cx + CH, E.cols); x++) {
      const v = E.map[z][x], px = x + 0.5, pz = z + 0.5;
      if (v === 3) {
        const s = R(0.85, 1.2), sy = s * R(0.92, 1.1), jx = px + R(-0.12, 0.12), jz = pz + R(-0.12, 0.12), l = R(0.62, 1);
        if (Math.random() < 0.42) { add('palmTrunk', jx, 0, jz, s, sy); add('palmLeaves', jx, 0, jz, s, sy, [l * 0.95, l, l * 0.8]); }
        else { add('trunk', jx, 0, jz, s, sy); add('canopy', jx, 0, jz, s, sy, [l * R(0.75, 1), l, l * R(0.6, 0.85)]); }
      } else if (v === 2) { const s = R(0.95, 1.4), l = R(0.7, 1); add('fern', px, 0, pz, s, s, [l * 0.9, l, l * 0.75]); }
      else if (v === 4) { const s = R(0.85, 1.2), l = R(0.7, 1); add('broad', px, 0, pz, s, s, [l * 0.85, l, l * 0.8]); }
      else if (v === 6) add('pool', px, 0.022 + Math.random() * 0.006, pz, R(0.95, 1.15), 1);
      if (v === 0 || v === 2 || v === 3 || v === 4) {
        if (Math.random() < (touch ? 0.12 : 0.34)) add('grass', x + Math.random(), 0, z + Math.random(), R(0.5, 1.2), R(0.5, 1.1), [R(0.6, 1), R(0.75, 1), 0.7]);
        if (Math.random() < (touch ? 0.08 : 0.3)) add('litter', x + Math.random(), 0.015, z + Math.random(), R(0.7, 1.7), 1, Math.random() < 0.6 ? [0.75, 0.42, 0.25] : [0.6, 0.62, 0.35]);
      }
    }
    const meshes = Object.entries(put).map(([k, list]) => {
      const [geo, mat, shadow, depth] = kinds[k], im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, s, sy, col, yaw], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, yaw, 0); dummy.scale.set(s, sy, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (col) im.setColorAt(i, tint.setRGB(col[0], col[1], col[2])); });
      if (depth) im.customDepthMaterial = leafDepth(depth);
      im.castShadow = shadow; im.receiveShadow = true; im.matrixAutoUpdate = false; im.userData.shadow = shadow; scene.add(im); return im;
    });
    if (meshes.length) JUNGLE.chunks.push({ x: cx + CH / 2, z: cz + CH / 2, meshes });
  }

  // Village: planks, thatched roofs. Temple: old mossy stone.
  scene.traverse(o => {
    if (o.userData.kind === 'floor') roughen(o.material, { world: true, scale: 6, bump: 0.07, grain: 0.7, stain: 0.35, stainColor: c.dirt });
    const p = o.geometry && o.geometry.parameters;
    if (o.isMesh && o.geometry.type === 'ConeGeometry' && p.radius === 0.8 && p.height === 0.8) {
      const thatch = new THREE.Mesh(leafShape(({ arch }) => { for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 15; i++) arch(i / 15 * 6.283 + ring * 0.21, 0.5 - ring * 0.2, 0.62, 0.3, -0.42, 0.2, 0.04 + ring * 0.2); }), leafMaterial(T.frond, 0, 0xd8b070));
      thatch.castShadow = true; thatch.customDepthMaterial = leafDepth('frond'); o.material.color.set(0x5a4426); o.add(thatch);
      o.parent.children.forEach(m => { if (m !== thatch && m.isMesh) roughen(m.material, { scale: 7, bump: 0.05, grain: 0.7 }); });
    }
  });
  const stone = o => { if (o.isMesh && !(o.material.emissiveIntensity > 1)) roughen(o.material, { world: true, scale: 3.4, bump: 0.09, grain: 0.6, stain: 0.75, stainColor: 0x3a5a26 }); };
  if (E.temple && E.temple.group) E.temple.group.traverse(stone);
  const q = E.templeQuest;
  if (q) {
    q.totems.forEach(t => t.mesh.traverse(o => { if (o.isMesh && o.material.roughness === 1 && o.geometry.type !== 'OctahedronGeometry') stone(o); }));
    if (q.gateMesh) q.gateMesh.traverse(stone);
    if (q.barrierGroup) q.barrierGroup.children.forEach((im, i) => { im.geometry.dispose(); im.geometry = brambleGeo(i ? 2.2 : 1.05); im.material.color.set(i ? 0x47512c : 0x3a2c1e); roughen(im.material, { world: true, scale: 8, bump: 0.08, grain: 0.7 }); });
  }
}

// Called every frame: sway, see-through leaves, and only drawing what's near
function updateJungle() {
  if (!JUNGLE.chunks.length) return;
  const p = E.player.position;
  JUNGLE.time.value = E.time;
  E.camera.updateMatrixWorld();
  JUNGLE.player.value.set(p.x, 0.7, p.z).applyMatrix4(E.camera.matrixWorldInverse);
  JUNGLE.view.setFromProjectionMatrix(JUNGLE.mat.multiplyMatrices(E.camera.projectionMatrix, E.camera.matrixWorldInverse));
  const far = E.scene.fog.far + 6, half = JUNGLE.size / 2 + 1.5;
  JUNGLE.chunks.forEach(k => {
    const d = Math.hypot(k.x - p.x, k.z - p.z), near = d < 22; // near chunks stay on so their shadows don't pop
    JUNGLE.box.min.set(k.x - half, 0, k.z - half); JUNGLE.box.max.set(k.x + half, 5, k.z + half);
    const on = near || (d < far && JUNGLE.view.intersectsBox(JUNGLE.box));
    k.meshes.forEach(m => { m.visible = on && (near || m.userData.shadow || d < 34); m.castShadow = m.userData.shadow && d < 32; });
  });
}
