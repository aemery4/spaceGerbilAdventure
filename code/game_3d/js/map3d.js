// ════════════════════════════════════════
// js/map3d.js — the Village Elder's map of Jungle Zorbax
// Buy "Reveal Map" from the Elder, then open it with M or the Map button.
// It is drawn from the real world tiles each time, so it is always right.
// Owning it is saved in save.zorbax.map.
// ════════════════════════════════════════

const hasElderMap = () => !!(save.zorbax && save.zorbax.map);
const elderMapOpen = () => document.getElementById('mapPanel').style.display === 'block';

// The Map button only shows on Zorbax, once you own the map
function updateMapButton() {
  document.getElementById('mapBtn').style.display = E.planetNo === 2 && !E.interior && hasElderMap() ? '' : 'none';
}

function toggleElderMap() {
  const p = document.getElementById('mapPanel');
  if (elderMapOpen()) { p.style.display = 'none'; gamePaused = false; return; }
  if (gamePaused || E.planetNo !== 2 || !E.temple || !E.player || !hasElderMap()) return;
  gamePaused = true; p.style.display = 'block'; document.getElementById('toast').style.opacity = '0'; drawElderMap();
}

function drawElderMap() {
  const cv = document.getElementById('mapCanvas'), W = cv.clientWidth, k = W / E.cols, H = Math.round(E.rows * k), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.scale(dpr, dpr);

  // Old paper, with the land painted on it one tile at a time
  const land = document.createElement('canvas'); land.width = E.cols; land.height = E.rows;
  const lc = land.getContext('2d'), img = lc.createImageData(E.cols, E.rows);
  const INK = { 1: [62, 74, 40], 2: [150, 158, 92], 3: [104, 118, 62], 6: [104, 138, 138], 7: [150, 104, 58], 8: [200, 88, 40], 9: [158, 146, 122], 20: [92, 82, 70], 21: [122, 72, 30], 22: [70, 92, 40] };
  for (let z = 0; z < E.rows; z++) for (let x = 0; x < E.cols; x++) {
    const rgb = INK[E.map[z][x]] || [207, 184, 136], worn = 1 + 0.05 * Math.sin(x * 0.13 + z * 0.05) * Math.sin(z * 0.11 - x * 0.04), i = (z * E.cols + x) * 4;
    for (let j = 0; j < 3; j++) img.data[i + j] = rgb[j] * worn;
    img.data[i + 3] = 255;
  }
  lc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(land, 0, 0, W, H);
  const edge = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  edge.addColorStop(0, 'rgba(70,40,10,0)'); edge.addColorStop(1, 'rgba(70,40,10,0.55)'); c.fillStyle = edge; c.fillRect(0, 0, W, H);

  // Places
  const size = Math.max(13, Math.min(17, W / 38)), t = E.temple, s = zq(), used = [];
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = (text, x, y) => { // a name under (or over) its place, moved if it would cover another
    c.font = `700 ${size}px "Exo 2",sans-serif`; const w = c.measureText(text).width + 8, h = size + 5, side = w / 2 + size, inside = v => Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, v));
    const free = ([a, b]) => b > h / 2 && b < H - h / 2 && !used.some(u => Math.abs(u[0] - a) < (u[2] + w) / 2 && Math.abs(u[1] - b) < (u[3] + h) / 2);
    const spots = [[x, y + size * 1.6], [x, y - size * 1.6], [x + side, y], [x - side, y], [x, y + size * 2.8], [x, y - size * 2.8]].map(([a, b]) => [inside(a), b]);
    const [xx, yy] = spots.find(free) || spots[0]; used.push([xx, yy, w, h]);
    c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#f0dfb4'; c.strokeText(text, xx, yy); c.fillStyle = '#3a2410'; c.fillText(text, xx, yy);
  };
  const places = [], place = (x, z, icon, text) => { places.push([x * k, z * k, text]); used.push([x * k, z * k, size * 1.7, size * 1.7]); return () => { c.font = `${size * 1.5}px "Exo 2",sans-serif`; c.fillStyle = '#000'; c.fillText(icon, x * k, z * k); }; };
  const icons = [];
  if (E.merchants && E.merchants.length) { const n = E.merchants.length; icons.push(place(E.merchants.reduce((a, m) => a + m.x, 0) / n, E.merchants.reduce((a, m) => a + m.z, 0) / n, '🛖', 'Village')); }
  if (E.exit) icons.push(place(E.exit.x, E.exit.z, '🚀', 'Rocket'));
  icons.push(place(t.cx + 0.5, t.cz + 0.5, '🏛️', 'Temple'));
  E.templeQuest.totems.forEach((tt, i) => icons.push(place(tt.x, tt.z, '🗿', 'Totem ' + (i + 1) + (tt.lit ? ' ✓' : ''))));
  E.templeQuest.totems.forEach(tt => { // lit totems glow blue
    c.beginPath(); c.arc(tt.x * k, tt.z * k, size * 1.05, 0, 6.2832); c.fillStyle = tt.lit ? '#38d6ffcc' : '#5a3c1c55'; c.fill(); c.lineWidth = 2; c.strokeStyle = tt.lit ? '#0a6f94' : '#5a3c1c'; c.stroke();
  });
  icons.forEach(draw => draw());
  // You: an arrow pointing the way you face
  const p = E.player.position, a = E.player.rotation.y; used.push([p.x * k, p.z * k, size * 1.5, size * 1.5]);
  c.save(); c.translate(p.x * k, p.z * k); c.rotate(Math.PI - a); c.beginPath(); c.moveTo(0, -size * 0.85); c.lineTo(size * 0.62, size * 0.7); c.lineTo(0, size * 0.35); c.lineTo(-size * 0.62, size * 0.7); c.closePath();
  c.fillStyle = '#e0281c'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.restore();
  words('You', p.x * k, p.z * k); places.forEach(q => words(q[2], q[0], q[1]));

  const boss = E.enemies.some(e => e.boss);
  document.getElementById('mapHint').textContent = !s.gate ? `Totems lit: ${totemsLit()} of ${TOTEM_COUNT}. Light them all to open the temple gate.`
    : boss ? 'The temple gate is open. The Jungle King is waiting inside!' : 'The Jungle King is beaten. Head for your rocket!';
}

// While the map is open, M or Esc closes it and other keys do nothing
window.addEventListener('keydown', e => {
  if (elderMapOpen()) { e.stopImmediatePropagation(); if (!e.repeat && (e.key === 'm' || e.key === 'M' || e.key === 'Escape')) toggleElderMap(); }
  else if (!e.repeat && (e.key === 'm' || e.key === 'M') && document.getElementById('hud').style.display !== 'none') toggleElderMap();
}, true);
window.addEventListener('resize', () => { if (elderMapOpen()) drawElderMap(); });
