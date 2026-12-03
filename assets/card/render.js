// Trainer Card drawing: one pure function of its inputs (same inputs, same pixels). Two sizes:
// story 1080x1920 (text and art inside the Story safe frame: x 150-930, y 330-1440; below 1480 only background)
// square 1080x1080. Nothing here stores or sends anything.
import { drawStarter, drawStarterShadow, flameGlow, STARTERS } from './starters.js';
import { VIEW, TAU, clamp } from './lib.js';

export const SIZES = { story: [1080, 1920], square: [1080, 1080] };
export const KINDS = {
  bulbasaur: { label: 'Bulbasaur', glow: '#6CD08A', deep: '#123A2A', pose: 'grin', facing: 1, turn: 0.15 },
  charmander: { label: 'Charmander', glow: '#FF9A3E', deep: '#47200F', pose: 'grin', facing: 1, turn: 0.3 },
  squirtle: { label: 'Squirtle', glow: '#62B8EE', deep: '#0F2E47', pose: 'armsCrossed', facing: -1, turn: 0.3 },
};
const GOLD = '#FFD84A', INKC = '#0A0A10', WHITE = '#FFFFFF', MIST = '#A7AFC0';
const OSW = '"Oswald", "Arial Narrow", sans-serif', SAT = '"Satoshi", system-ui, sans-serif';

const fract = (v) => v - Math.floor(v);
const hash = (n) => fract(Math.sin(n * 12.9898 + 78.233) * 43758.5453);
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

function rr(x, x0, y0, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(x0, y0, w, h, r) : x.rect(x0, y0, w, h); }

/** the cover type: bold uppercase Oswald, white (or gold) with a thick black outline */
function coverText(x, str, cx, y, size, { fill = WHITE, align = 'center', weight = 700, stroke = 0.16 } = {}) {
  x.save();
  x.font = `${weight} ${size}px ${OSW}`; x.textAlign = align; x.textBaseline = 'alphabetic';
  x.lineJoin = 'round'; x.miterLimit = 2;
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = size * 0.12; x.shadowOffsetY = size * 0.05;
  x.lineWidth = size * stroke; x.strokeStyle = INKC; x.strokeText(str, cx, y);
  x.shadowColor = 'transparent';
  x.fillStyle = fill; x.fillText(str, cx, y);
  x.restore();
}
/** a run of [text, colour] pieces in one line, centred (or left) at cx */
function coverRuns(x, runs, cx, y, size, { align = 'center', weight = 600 } = {}) {
  x.save(); x.font = `${weight} ${size}px ${OSW}`;
  const ws = runs.map(([s]) => x.measureText(s).width), total = ws.reduce((a, b) => a + b, 0);
  let px = align === 'center' ? cx - total / 2 : cx;
  x.restore();
  runs.forEach(([s, col], i) => { coverText(x, s, px, y, size, { fill: col, align: 'left', weight, stroke: 0.14 }); px += ws[i]; });
}
function fitSize(x, str, maxW, maxSize, minSize, weight = 700) {
  let s = maxSize;
  for (; s > minSize; s -= 2) { x.font = `${weight} ${s}px ${OSW}`; if (x.measureText(str).width <= maxW) break; }
  return s;
}

// ---------------------------------------------------------------------------------------------------- background
function sky(x, W, H, k) {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070912'); g.addColorStop(0.45, '#121733'); g.addColorStop(0.8, '#2A2245'); g.addColorStop(1, '#3A2A42');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // the starter's own colour, low on the horizon
  const hz = x.createRadialGradient(W / 2, H * 0.86, 0, W / 2, H * 0.86, W * 0.9);
  hz.addColorStop(0, hexA(k.glow, 0.32)); hz.addColorStop(1, hexA(k.glow, 0));
  x.fillStyle = hz; x.fillRect(0, 0, W, H);
  // stars
  for (let i = 0; i < 140; i++) {
    const sx = hash(i * 3.1) * W, sy = hash(i * 7.7) * H * 0.7, r = 0.8 + hash(i * 1.3) * 2.2;
    x.fillStyle = `rgba(255,246,225,${0.18 + hash(i * 5.9) * 0.5})`;
    x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill();
  }
}
function hills(x, W, H, y0) {
  x.fillStyle = '#1B1A33';
  x.beginPath(); x.moveTo(0, H);
  for (let i = 0; i <= 12; i++) { const px = (i / 12) * W; x.lineTo(px, y0 - 50 - Math.sin(i * 0.9) * 40 - hash(i) * 30); }
  x.lineTo(W, H); x.closePath(); x.fill();
}
function grass(x, W, H, y0, k) {
  // ground band
  const g = x.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, '#173621'); g.addColorStop(1, '#09160D');
  x.fillStyle = g; x.fillRect(0, y0 + 110, W, H - y0);
  // blades (each row is solid below its tips, so the rows stack like the series' grass): three rows, back to front
  const rows = [[y0 + 70, 26, '#1D4A2B', 120], [y0 + 170, 34, '#16391F', 170], [y0 + 300, 44, '#0E2716', 230]];
  rows.forEach(([base, n, col, len], r) => {
    x.fillStyle = col; x.fillRect(0, base + 40, W, H - base);
    for (let i = 0; i < n * 3; i++) {
      const bx = hash(i * 2.3 + r * 50) * (W + 80) - 40, h = len * (0.55 + hash(i * 4.1 + r) * 0.6), lean = (hash(i * 9.7 + r) - 0.5) * 70, w = 10 + hash(i * 3.3) * 12;
      x.fillStyle = col;
      x.beginPath(); x.moveTo(bx - w, base + 60);
      x.quadraticCurveTo(bx + lean * 0.3, base - h * 0.5, bx + lean, base - h);
      x.quadraticCurveTo(bx + lean * 0.4, base - h * 0.45, bx + w, base + 60);
      x.closePath(); x.fill();
    }
  });
  // a little of the starter's light on the grass tips
  const rim = x.createLinearGradient(0, y0 - 60, 0, y0 + 160);
  rim.addColorStop(0, hexA(k.glow, 0.0)); rim.addColorStop(0.5, hexA(k.glow, 0.1)); rim.addColorStop(1, hexA(k.glow, 0));
  x.fillStyle = rim; x.fillRect(0, y0 - 60, W, 220);
}

// ---------------------------------------------------------------------------------------------------- card parts
function panel(x, x0, y0, w, h) {
  x.save();
  x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 60; x.shadowOffsetY = 24;
  rr(x, x0, y0, w, h, 40); x.fillStyle = 'rgba(14,17,29,.94)'; x.fill();
  x.restore();
  rr(x, x0, y0, w, h, 40); x.lineWidth = 5; x.strokeStyle = GOLD; x.stroke();
  rr(x, x0 + 14, y0 + 14, w - 28, h - 28, 28); x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,216,74,.35)'; x.stroke();
}
/** the starter's window: its colour glowing behind it, a beam from above, sparkles, a soft spot of ground */
function stageWindow(x, x0, y0, w, h, k, t) {
  x.save();
  rr(x, x0, y0, w, h, 26); x.clip();
  const g = x.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#0B0E1C'); g.addColorStop(1, k.deep);
  x.fillStyle = g; x.fillRect(x0, y0, w, h);
  const cx = x0 + w / 2, gy = y0 + h * 0.86;
  const glow = x.createRadialGradient(cx, gy - h * 0.35, 0, cx, gy - h * 0.35, h * 0.62);
  glow.addColorStop(0, hexA(k.glow, 0.55)); glow.addColorStop(0.5, hexA(k.glow, 0.16)); glow.addColorStop(1, hexA(k.glow, 0));
  x.fillStyle = glow; x.fillRect(x0, y0, w, h);
  // the beam
  x.save(); x.globalCompositeOperation = 'screen';
  const bm = x.createLinearGradient(0, y0, 0, gy);
  bm.addColorStop(0, 'rgba(255,248,225,.20)'); bm.addColorStop(1, 'rgba(255,248,225,0)');
  x.fillStyle = bm; x.beginPath(); x.moveTo(cx - w * 0.16, y0); x.lineTo(cx + w * 0.16, y0); x.lineTo(cx + w * 0.42, gy); x.lineTo(cx - w * 0.42, gy); x.closePath(); x.fill();
  x.restore();
  // ground: a lit oval of grass
  const gr = x.createRadialGradient(cx, gy, 0, cx, gy, w * 0.42);
  gr.addColorStop(0, hexA(k.glow, 0.35)); gr.addColorStop(1, hexA(k.glow, 0));
  x.save(); x.translate(cx, gy); x.scale(1, 0.22); x.translate(-cx, -gy);
  x.fillStyle = gr; x.beginPath(); x.arc(cx, gy, w * 0.42, 0, TAU); x.fill(); x.restore();
  // sparkles drifting up (t moves them; still at t = 0 for the saved card)
  for (let i = 0; i < 26; i++) {
    const sx = x0 + 20 + hash(i * 6.1) * (w - 40), base = y0 + 20 + hash(i * 2.9) * (h - 60);
    const sy = y0 + ((base - y0 - t * 18 * (0.5 + hash(i)) + h * 4) % h), r = 1.4 + hash(i * 8.3) * 3.2;
    x.fillStyle = `rgba(255,240,200,${0.25 + hash(i * 4.4) * 0.5})`;
    x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill();
  }
  x.restore();
  rr(x, x0, y0, w, h, 26); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.12)'; x.stroke();
  return { cx, gy };
}
function starter(x, kind, cx, gy, s, t, still) {
  const k = KINDS[kind];
  drawStarterShadow(x, kind, { cx, cy: gy, s, k: 0.9 });
  const o = { cx, cy: gy, s, t, pose: k.pose, facing: k.facing, turn: k.turn, rim: 0.6, rimCol: '#FFF1D0', seed: 2 };
  if (still) { o.blink = 0; o.life = false; }
  const pts = drawStarter(x, kind, o);
  if (kind === 'charmander') flameGlow(x, pts, { t });
  return pts;
}
/** the gold badge: a star and FOUNDING TRAINER */
function badge(x, cx, cy, size, align = 'center') {
  x.save();
  x.font = `700 ${size}px ${OSW}`;
  const label = 'FOUNDING TRAINER', tw = x.measureText(label).width, star = size * 0.95, pad = size * 0.62, gap = size * 0.34;
  const w = pad * 2 + star + gap + tw, h = size * 1.75, x0 = align === 'center' ? cx - w / 2 : cx, y0 = cy - h / 2;
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 24; x.shadowOffsetY = 8;
  rr(x, x0, y0, w, h, h / 2);
  const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#FFE27A'); g.addColorStop(1, '#F2B92A');
  x.fillStyle = g; x.fill();
  x.shadowColor = 'transparent';
  x.lineWidth = 4; x.strokeStyle = INKC; x.stroke();
  // star
  const sx = x0 + pad + star / 2, sy = cy;
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? star * 0.22 : star * 0.5; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
  x.closePath(); x.fillStyle = '#E5383B'; x.fill(); x.lineWidth = 3; x.strokeStyle = INKC; x.stroke();
  x.fillStyle = '#1A1208'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(label, x0 + pad + star + gap, cy + size * 0.04);
  x.restore();
  return { w, h };
}
function smallLine(x, str, px, y, size, col, align = 'left', weight = 600) {
  x.save(); x.font = `${weight} ${size}px ${OSW}`; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillStyle = col; x.fillText(str, px, y); x.restore();
}
function footLine(x, str, px, y, size, align = 'center') {
  x.save(); x.font = `500 ${size}px ${SAT}`; x.textAlign = align; x.fillStyle = MIST; x.fillText(str, px, y); x.restore();
}

// ---------------------------------------------------------------------------------------------------- the card
/**
 * o: { size: 'story' | 'square', name, kind, since ('DEC 2026'), t (seconds, for the live preview), still (true when saving),
 *      scale (canvas px per card px, for a smaller live preview) }
 */
export function drawCard(x, o) {
  const [W, H] = SIZES[o.size] || SIZES.story, k = KINDS[o.kind] || KINDS.charmander;
  const name = (o.name || '').trim().toUpperCase() || 'YOUR NAME';
  const t = o.still ? 0 : o.t || 0, sc = o.scale || 1;
  VIEW.s = sc;
  x.save(); x.setTransform(sc, 0, 0, sc, 0, 0);
  if (o.size === 'square') drawSquare(x, W, H, k, o, name, t); else drawStory(x, W, H, k, o, name, t);
  x.restore();
  VIEW.s = 1;
}

function drawStory(x, W, H, k, o, name, t) {
  sky(x, W, H, k); hills(x, W, H, 1520); grass(x, W, H, 1500, k);
  // the card: x 150-930, y 330-1440 (Story safe frame x 100-980, y 250-1670, kept tighter on purpose)
  const X0 = 150, Y0 = 330, CW = 780, CH = 1110;
  panel(x, X0, Y0, CW, CH);
  smallLine(x, 'YOUR TRAINER ARC', X0 + 48, Y0 + 82, 40, GOLD);
  smallLine(x, 'TRAINER CARD', X0 + CW - 48, Y0 + 82, 40, WHITE, 'right');
  const st = stageWindow(x, X0 + 40, Y0 + 116, CW - 80, 610, k, t);
  const S = 1.3;
  starter(x, o.kind, st.cx, st.gy, S, t, o.still);
  smallLine(x, `SINCE ${o.since}`, X0 + CW - 64, Y0 + 116 + 52, 30, 'rgba(255,255,255,.75)', 'right', 500);
  // name, partner, badge (all inside x 220-860)
  const ns = fitSize(x, name, 640, 128, 56);
  coverText(x, name, W / 2, Y0 + 116 + 610 + 50 + ns * 0.86, ns);
  coverRuns(x, [['PARTNER: ', WHITE], [k.label.toUpperCase(), GOLD]], W / 2, Y0 + 940, 50);
  badge(x, W / 2, Y0 + 1012, 40);
  footLine(x, 'Your Trainer Arc is a free, unofficial fan series', W / 2, Y0 + CH - 34, 22);
}

function drawSquare(x, W, H, k, o, name, t) {
  sky(x, W, H, k); grass(x, W, H, 900, k);
  const X0 = 70, Y0 = 70, CW = 940, CH = 940;
  panel(x, X0, Y0, CW, CH);
  smallLine(x, 'YOUR TRAINER ARC', X0 + 48, Y0 + 78, 38, GOLD);
  smallLine(x, 'TRAINER CARD', X0 + CW - 48, Y0 + 78, 38, WHITE, 'right');
  const st = stageWindow(x, X0 + 40, Y0 + 110, 430, 780, k, t);
  starter(x, o.kind, st.cx + (o.kind === 'charmander' ? 34 : 0), st.gy, 1.24, t, o.still); // Charmander's flame stays inside the window
  // the right column: x 580-962, its block centred on the starter's window
  const L = X0 + 510, R = X0 + CW - 48, cw = R - L;
  // the block flows from the name's size and is centred on the window (y 180-960)
  const ns = fitSize(x, name, cw, 112, 34);
  const hBlock = 40 + ns * 1.0 + 96 + 66 + 108 + 84, top = Y0 + 110 + 390 - hBlock / 2;
  let y = top + 32;
  smallLine(x, `SINCE ${o.since}`, L, y, 32, 'rgba(255,255,255,.75)', 'left', 500);
  y += 12 + ns * 0.95; coverText(x, name, L, y, ns, { align: 'left' });
  y += 96; coverRuns(x, [['PARTNER:', WHITE]], L, y, 44, { align: 'left' });
  y += 66; coverRuns(x, [[k.label.toUpperCase(), GOLD]], L, y, 60, { align: 'left' });
  y += 104; badge(x, L, y, 30, 'left');
  y += 90; footLine(x, 'A free, unofficial fan series', L, y, 22, 'left');
}

/** a small round portrait of one starter, for the picker */
export function drawThumb(x, kind, size, t = 0) {
  const k = KINDS[kind], sc = size / 200;
  VIEW.s = sc;
  x.save(); x.setTransform(sc, 0, 0, sc, 0, 0);
  x.clearRect(0, 0, 200, 200);
  const g = x.createRadialGradient(100, 110, 0, 100, 110, 110);
  g.addColorStop(0, hexA(k.glow, 0.5)); g.addColorStop(1, hexA(k.glow, 0));
  x.fillStyle = g; x.fillRect(0, 0, 200, 200);
  const spec = STARTERS[kind], s = 150 / spec.h;
  drawStarter(x, kind, { cx: 100, cy: 182, s, t, pose: 'idle', facing: k.facing, turn: k.turn, seed: 2 });
  x.restore();
  VIEW.s = 1;
}
export { clamp };
