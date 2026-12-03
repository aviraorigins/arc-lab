// Browser copy of pokemon-series/src5/starters5.mjs (the Part 5 starters, drawn in code). Only the import line changed.
// Part 5 kit / starters5: THE THREE STARTERS (Bulbasaur, Charmander, Squirtle), chibi, drawn in code in the same style
// as reel03/src3 pika3 (pika_emote3): thick soft dark-brown ink, two-tone cel shading (the base shape offset up-left over
// the shade), a soft highlight on the head, glossy eyes with a big upper-left catch-light. Never traced from official art.
// Local units like pika3: origin = the ground point between the feet, y up is negative. At the same s as the Pikachu
// (s = hero s x STARTER_PER_HERO) all three stand about as tall as it (head tops at about -300..-345).
// Pure functions of their params (t included): no Math.random, no counters, no caches. No mouth movement: every pose
// has ONE fixed mouth (a pose blend keeps the mouth of the pose you end in, or pass `mouth`).
// API: KIT5_API.md, section "KIT: THE THREE STARTERS".
import { spline, ink, TAU, clamp, lerp, smooth, VIEW } from './lib.js';

const INK = '#2B1D17';
export const STARTER_PER_HERO = 0.32;            // = pika3 PIKA_PER_HERO: a starter next to you at the Pikachu's scale
export const STARTER_KINDS = ['bulbasaur', 'charmander', 'squirtle'];
// h = crown (bulb tip) height, w = width, headY/headR = head centre and radius (units), seed = life phase
export const STARTERS = {
  bulbasaur: { h: 335, w: 250, headY: -168, headR: 114, seed: 3, shadowR: 128 },
  charmander: { h: 345, w: 300, headY: -262, headR: 100, seed: 7, shadowR: 92 },
  squirtle: { h: 316, w: 230, headY: -238, headR: 96, seed: 11, shadowR: 98 },
};
export const PAL_STARTERS = {
  bulbasaur: { base: '#7FD0B3', shade: '#4FA58B', light: '#C6F3E0', spot: '#3F8E75', spotShade: '#2F6F5B', bulb: '#6CC25C', bulbShade: '#3C8D3F', bulbLine: '#2C6B31', bulbLight: '#BDEDA3',
    white: '#FFFFFF', iris: '#D8343C', irisDark: '#8C1B25', pupil: '#1E1416', claw: '#F7F4EB', mouth: '#86263A', tongue: '#F08896', nostril: '#2E5B4D', ink: INK },
  charmander: { base: '#F8963F', shade: '#D8692A', light: '#FFD7A0', belly: '#FBE3A2', bellyShade: '#EAC27C', white: '#FFFFFF', eyeDark: '#141A33', iris: '#3C70D6', irisLight: '#8AB8FF',
    claw: '#FFFFFF', mouth: '#8C2530', tongue: '#F07C84', nostril: '#7A3410', flameOut: '#F04A26', flameMid: '#FF972F', flameIn: '#FFE150', flameCore: '#FFF9DC', flameInk: '#8A2A12', ink: INK },
  squirtle: { base: '#91D3EF', shade: '#5CA7D3', light: '#D4F4FF', shell: '#B4723A', shellShade: '#86501F', shellLine: '#6A3C16', rim: '#F6EDD3', rimShade: '#D9CBA6', belly: '#F6D98A',
    bellyShade: '#DDB45C', bellyLine: '#A9792E', white: '#FFFFFF', iris: '#93302C', irisDark: '#5A1716', pupil: '#1E1416', stripe: '#4A8BBC', mouth: '#8C2530', tongue: '#F07C84', ink: INK },
};

// ------------------------------------------------------------------------------------------------------------ helpers
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, k) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => lerp(v, B[i], k))); };
const lum = (h) => { const [r, g, b] = hx(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const fract = (v) => v - Math.floor(v);
const hash = (n) => fract(Math.sin(n * 12.9898 + 78.233) * 43758.5453);
const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
/** the palette tinted for the white pop-in (white), the red recall (red) and backlight (lit < 1) */
function tintPal(P, { white = 0, red = 0, lit = 1 } = {}) {
  const w = clamp(white), r = clamp(red), d = 1 - clamp(lit);
  if (w < 1e-3 && r < 1e-3 && d < 1e-3) return P;
  const out = {};
  for (const k in P) {
    let c = P[k];
    if (typeof c !== 'string' || c[0] !== '#') { out[k] = c; continue; }
    if (d > 0) c = mixHex(c, k === 'ink' ? '#1A1218' : '#4A3A4E', d * 0.82);
    if (r > 0) { const L = lum(c); c = mixHex(c, k === 'ink' || k === 'flameInk' ? '#5C0F16' : L > 0.82 ? '#FFC2B8' : L > 0.5 ? '#F2403C' : '#B21C22', r); }
    if (w > 0) c = mixHex(c, k === 'ink' || k === 'flameInk' ? '#E8B270' : '#FFFFFF', w);
    out[k] = c;
  }
  return out;
}
// a 2D affine that mirrors the ctx ops, so the returned points are in the CALLER's coordinates (frame px)
class Xf {
  constructor(m) { this.m = m ? m.slice() : [1, 0, 0, 1, 0, 0]; }
  tr(x, a, b) { x.translate(a, b); const m = this.m; m[4] += m[0] * a + m[2] * b; m[5] += m[1] * a + m[3] * b; return this; }
  sc(x, a, b = a) { x.scale(a, b); const m = this.m; m[0] *= a; m[1] *= a; m[2] *= b; m[3] *= b; return this; }
  rot(x, r) { x.rotate(r); const c = Math.cos(r), s = Math.sin(r), m = this.m; const a = m[0] * c + m[2] * s, b = m[1] * c + m[3] * s, cc = -m[0] * s + m[2] * c, d = -m[1] * s + m[3] * c; m[0] = a; m[1] = b; m[2] = cc; m[3] = d; return this; }
  ap(p) { const m = this.m; return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
  copy() { return new Xf(this.m); }
  get k() { const m = this.m; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); }
}
const S = (pts) => (c, ox, oy) => spline(c, pts.map((p) => [p[0] + ox, p[1] + oy, p[2]]));
const E = (cx, cy, rx, ry, r = 0) => (c, ox, oy) => c.ellipse(cx + ox, cy + oy, rx, ry, r, 0, TAU);
const shift = (pts, dx, dy = 0) => pts.map((p) => [p[0] + dx, p[1] + dy, p[2]]);
/** one cel-shaded part: shade everywhere, the base shape offset up-left (pika3's cel), an optional rim band on the light
 *  side (R = { col, d: [dx, dy] local, w, k }), `inner` drawn clipped (spots, plates), then the ink outline */
function part(x, build, base, shade, off, lw, R, inner, inkW = 1) {
  x.save();
  x.beginPath(); build(x, 0, 0); x.clip();
  x.fillStyle = shade; x.fillRect(-900, -900, 1800, 1800);
  x.beginPath(); build(x, -off[0], -off[1]); x.fillStyle = base; x.fill();
  if (inner) inner(x);
  if (R && R.k > 0.01) { x.beginPath(); build(x, 0, 0); build(x, -R.d[0] * R.w, -R.d[1] * R.w); x.globalAlpha = clamp(R.k) * 0.85; x.fillStyle = R.col; x.fill('evenodd'); x.globalAlpha = 1; }
  x.restore();
  if (inkW > 0) { x.beginPath(); build(x, 0, 0); ink(x, lw * inkW, R && R.ink ? R.ink : INK); }
}
function inkPath(x, lw, col, fn) { x.beginPath(); fn(x); ink(x, lw, col); }

// ------------------------------------------------------------------------------------------------------------ timing
/** landing from a ball. land = seconds since touchdown (negative = still in the air; null = standing).
 *  -air-0.14 .. -air: a white blob grows out of the ball's light; -air .. 0: it falls `drop` units, stretched, its
 *  colour coming in (white 1 -> 0); 0: contact, SQUASHED fully by +0.05 s; then a damped squash/stretch settle (~0.6 s).
 *  Returns { lift, sx, sy, white, grow, sec (follow-through for bulb / tail / flame), hide } */
export function landState(land, { drop = 170, air = 0.32 } = {}) {
  if (land == null || !isFinite(land)) return { lift: 0, sx: 1, sy: 1, white: 0, grow: 1, sec: 0, hide: false };
  if (land < -air - 0.14) return { hide: true, lift: drop, sx: 1, sy: 1, white: 1, grow: 0, sec: 0 };
  if (land < -air) { const g = smooth((land + air + 0.14) / 0.14); return { lift: drop, sx: 0.8 + 0.2 * g, sy: 0.8 + 0.25 * g, white: 1, grow: g, sec: 0, hide: false }; }
  if (land < 0) {
    const u = clamp(-land / air), v = 1 - u;                      // u 1 at the top of the fall, 0 at contact
    return { lift: drop * u * u, sx: 1 - 0.08 * v, sy: 1 + 0.13 * v, white: smooth((u - 0.22) / 0.7), grow: 1, sec: -0.3 * v, hide: false };
  }
  // r4: the stretch -> squash happens over the first 0.05 s (not in one step), so a motion-blurred render never
  // double-exposes the contact frame (the r3 contact frame showed a see-through ghost)
  const r = smooth(land / 0.05), l2 = Math.max(0, land - 0.05), sq = 0.24 * Math.exp(-l2 * 7) * Math.cos(l2 * TAU * 2.6);
  return { lift: 0, sx: lerp(0.92, 1 + sq * 0.75, r), sy: lerp(1.13, 1 - sq, r), white: 0, grow: 1, sec: lerp(-0.3, Math.exp(-land * 4.2) * Math.sin(land * TAU * 2.1 + 0.6), r), hide: false };
}
/** Squirtle's landing spin: one full turn that starts as it leaves the light and ends 0.1 s after contact (0..1) */
export function spinOf(land, air = 0.32) { return land == null ? 0 : smooth((land + air + 0.04) / (air + 0.14)); }
/** auto blink: one ~6-frame blink every 3.0-4.1 s (seeded) -> 0..1 */
export function starterBlink(t, seed = 0) {
  const p = 3.0 + fract(seed * 0.613) * 1.1, u = ((t + seed * 1.37) % p + p) % p;
  return u < 0.2 ? Math.sin(Math.PI * u / 0.2) : 0;
}
/** eye darts: a new small gaze offset every ~1.9 s, moved over 3 frames (local units) */
function dart(t, seed, amt = 3.2) {
  const P = 1.9 + fract(seed * 0.37) * 0.6, n = Math.floor((t + seed) / P), u = smooth(((t + seed) - n * P) / 0.1);
  const a = [hash(n * 7 + seed) - 0.5, hash(n * 13 + seed * 3) - 0.5], b = [hash((n - 1) * 7 + seed) - 0.5, hash((n - 1) * 13 + seed * 3) - 0.5];
  return [lerp(b[0], a[0], u) * amt * 2, lerp(b[1], a[1], u) * amt];
}

// ------------------------------------------------------------------------------------------------------------ face parts
/** an eye. kind 'sclera' (white + iris + pupil: Bulbasaur red, Squirtle maroon) or 'dark' (Charmander: dark with a blue
 *  iris glow). E = { c, rx, ry, rot }, q = { look, blink, lid, slant, open, happy, irisR } */
function drawEye(x, P, lw, E, q, kind) {
  const [cx, cy] = E.c, rx = E.rx * (q.open ?? 1), bl = clamp(q.blink ?? 0), o = 1 - bl;
  if (q.happy) {                                                     // ^ ^ (shut, smiling)
    inkPath(x, lw * 1.25, P.ink, (c) => { c.moveTo(cx - rx * 1.0, cy + E.ry * 0.18); c.quadraticCurveTo(cx, cy - E.ry * 0.62, cx + rx * 1.0, cy + E.ry * 0.18); });
    return;
  }
  if (o < 0.16) {
    inkPath(x, lw * 1.2, P.ink, (c) => { c.moveTo(cx - rx * 1.02, cy + E.ry * 0.08); c.quadraticCurveTo(cx, cy + E.ry * 0.5, cx + rx * 1.02, cy + E.ry * 0.08); });
    return;
  }
  const ry = E.ry * (q.open ?? 1) * (0.18 + 0.82 * o), ey = cy + E.ry * (1 - o) * 0.3;
  const lk = q.look || [0, 0], rot = E.rot || 0;
  const shape = (c) => { c.ellipse(cx, ey, rx, ry, rot, 0, TAU); };
  x.save(); x.beginPath(); shape(x); x.clip();
  if (kind === 'sclera') {
    x.fillStyle = P.white; x.fillRect(cx - rx * 2, ey - ry * 2, rx * 4, ry * 4);
    const ir = (q.irisR ?? 0.74) * Math.min(rx, E.ry), lx = clamp(lk[0], -(rx - ir * 0.55), rx - ir * 0.55), ly = clamp(lk[1], -(ry - ir * 0.4), ry - ir * 0.4);
    const ix = cx + lx + (E.inX ?? 0), iy = ey + ly + ry * 0.06;
    const g = x.createLinearGradient(0, iy - ir, 0, iy + ir); g.addColorStop(0, P.irisDark); g.addColorStop(0.55, P.iris); g.addColorStop(1, P.iris);
    x.beginPath(); x.ellipse(ix, iy, ir * 0.92, ir, 0, 0, TAU); x.fillStyle = g; x.fill();
    x.beginPath(); x.ellipse(ix, iy + ir * 0.05, ir * 0.42, ir * 0.55, 0, 0, TAU); x.fillStyle = P.pupil; x.fill();
    x.beginPath(); x.ellipse(ix - ir * 0.36, iy - ir * 0.42, ir * 0.3, ir * 0.24, -0.4, 0, TAU); x.fillStyle = '#FFFFFF'; x.fill();
    x.beginPath(); x.arc(ix + ir * 0.36, iy + ir * 0.4, ir * 0.12, 0, TAU); x.fill();
  } else {
    x.fillStyle = P.eyeDark; x.fillRect(cx - rx * 2, ey - ry * 2, rx * 4, ry * 4);
    const lx = clamp(lk[0], -rx * 0.3, rx * 0.3), ly = clamp(lk[1], -ry * 0.25, ry * 0.25);
    const g = x.createRadialGradient(cx + lx, ey + ly + ry * 0.55, 0, cx + lx, ey + ly + ry * 0.55, ry * 0.9);
    g.addColorStop(0, P.irisLight); g.addColorStop(0.45, P.iris); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - rx * 2, ey - ry * 2, rx * 4, ry * 4);
    x.beginPath(); x.ellipse(cx + lx * 0.6 - rx * 0.22, ey + ly * 0.6 - ry * 0.36, rx * 0.46, ry * 0.3, -0.25, 0, TAU); x.fillStyle = '#FFFFFF'; x.fill();
    x.beginPath(); x.arc(cx + lx * 0.6 + rx * 0.34, ey + ly * 0.6 + ry * 0.34, rx * 0.17, 0, TAU); x.fill();
  }
  // the upper lid: skin over the top of the eye, slanted (slant > 0 = the outer end lower: a confident / sly look)
  const lid = clamp(q.lid ?? 0), sl = (q.slant ?? 0) * (E.side ?? 1);
  if (lid > 0.01 || Math.abs(sl) > 0.01) {
    const top = ey - ry, yl = top + lid * ry * 1.05, dy = sl * ry * 0.5;
    x.beginPath(); x.moveTo(cx - rx * 1.3, yl - dy - ry); x.lineTo(cx - rx * 1.3, yl - dy); x.quadraticCurveTo(cx, yl - ry * 0.08, cx + rx * 1.3, yl + dy); x.lineTo(cx + rx * 1.3, yl + dy - ry * 2); x.closePath();
    x.fillStyle = q.skin || P.base; x.fill();
    x.beginPath(); x.moveTo(cx - rx * 1.3, yl - dy); x.quadraticCurveTo(cx, yl - ry * 0.08, cx + rx * 1.3, yl + dy); ink(x, lw * 1.1, P.ink);
  }
  x.restore();
  x.beginPath(); shape(x); ink(x, lw * (kind === 'sclera' ? 1.05 : 0.9), P.ink);
}
/** the ONE static mouth. kinds: 'smile' (closed curve), 'open' (happy D, tongue), 'grin' (wide open grin), 'smirk',
 *  'o' (small round). [mx, my] centre, hw half width. */
function drawMouth(x, P, lw, kind, mx, my, hw, side = 1) {
  if (kind === 'smile' || kind === 'flat') {
    inkPath(x, lw * 0.95, P.ink, (c) => { c.moveTo(mx - hw, my - hw * 0.05); c.quadraticCurveTo(mx, my + hw * (kind === 'flat' ? 0.12 : 0.42), mx + hw, my - hw * 0.05); });
    return;
  }
  if (kind === 'smirk') {
    inkPath(x, lw * 0.95, P.ink, (c) => { c.moveTo(mx - hw * 0.75 * side, my + hw * 0.04); c.quadraticCurveTo(mx + hw * 0.25 * side, my + hw * 0.3, mx + hw * side, my - hw * 0.32); });
    inkPath(x, lw * 0.7, P.ink, (c) => { c.moveTo(mx + hw * 0.9 * side, my - hw * 0.44); c.lineTo(mx + hw * 1.08 * side, my - hw * 0.22); });
    return;
  }
  let path;
  if (kind === 'o') path = (c) => c.ellipse(mx, my + hw * 0.3, hw * 0.42, hw * 0.48, 0, 0, TAU);
  else if (kind === 'grin') path = (c) => { c.moveTo(mx - hw, my - hw * 0.22); c.quadraticCurveTo(mx, my + hw * 0.18, mx + hw, my - hw * 0.22); c.quadraticCurveTo(mx + hw * 0.7, my + hw * 0.95, mx, my + hw * 0.98); c.quadraticCurveTo(mx - hw * 0.7, my + hw * 0.95, mx - hw, my - hw * 0.22); c.closePath(); };
  else path = (c) => { c.moveTo(mx - hw * 0.86, my); c.quadraticCurveTo(mx, my + hw * 0.12, mx + hw * 0.86, my); c.quadraticCurveTo(mx + hw * 0.72, my + hw * 0.92, mx, my + hw * 0.94); c.quadraticCurveTo(mx - hw * 0.72, my + hw * 0.92, mx - hw * 0.86, my); c.closePath(); };
  x.beginPath(); path(x); x.fillStyle = P.mouth; x.fill();
  x.save(); x.beginPath(); path(x); x.clip();
  x.beginPath(); x.ellipse(mx + hw * 0.08, my + hw * (kind === 'o' ? 0.72 : 0.9), hw * 0.55, hw * 0.36, 0, 0, TAU); x.fillStyle = P.tongue; x.fill();
  if (kind === 'grin') { x.fillStyle = '#FFFDF4'; for (const k of [-0.62, 0.62]) { x.beginPath(); x.moveTo(mx + hw * k - hw * 0.1, my - hw * 0.2); x.lineTo(mx + hw * k + hw * 0.1, my - hw * 0.16); x.lineTo(mx + hw * k * 0.96, my + hw * 0.06); x.closePath(); x.fill(); } }
  x.restore();
  x.beginPath(); path(x); ink(x, lw * 0.9, P.ink);
}
function claw(x, P, lw, px, py, r, ang = 0) {
  x.save(); x.translate(px, py); x.rotate(ang);
  x.beginPath(); x.moveTo(-r, -r * 0.9); x.quadraticCurveTo(-r * 0.8, r * 0.5, 0, r * 1.05); x.quadraticCurveTo(r * 0.8, r * 0.5, r, -r * 0.9); x.closePath();
  x.fillStyle = P.claw; x.fill(); ink(x, lw * 0.62, P.ink); x.restore();
}
/** a short soft limb from S to E: a tapered tube with a rounded hand (r) at E */
function limbPts(Sp, Ep, w0, r) {
  const dx = Ep[0] - Sp[0], dy = Ep[1] - Sp[1], l = Math.hypot(dx, dy) || 1, d = [dx / l, dy / l], n = [-d[1], d[0]];
  const at = (p, al, si) => [p[0] + d[0] * al + n[0] * si, p[1] + d[1] * al + n[1] * si];
  return { d, n, at, pts: [at(Sp, -w0 * 0.45, 0), at(Sp, -w0 * 0.25, w0 * 0.5), at(Sp, l * 0.5, (w0 * 0.5 + r) / 2 + 1), at(Ep, -r * 0.55, r * 0.98), at(Ep, r * 0.3, r * 1.02), at(Ep, r * 0.95, r * 0.55), at(Ep, r * 1.08, 0), at(Ep, r * 0.95, -r * 0.55), at(Ep, r * 0.3, -r * 1.02), at(Ep, -r * 0.55, -r * 0.98), at(Sp, l * 0.5, -(w0 * 0.5 + r) / 2 - 1), at(Sp, -w0 * 0.25, -w0 * 0.5)] };
}
function miterPoly(c, w) {
  const n = c.length, L = [], R = [];
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  for (let i = 0; i < n; i++) {
    let m;
    if (i === 0) m = nrm(c[0], c[1]); else if (i === n - 1) m = nrm(c[n - 2], c[n - 1]);
    else { const a = nrm(c[i - 1], c[i]), b = nrm(c[i], c[i + 1]), s = [a[0] + b[0], a[1] + b[1]], sl = Math.hypot(s[0], s[1]) || 1, u = [s[0] / sl, s[1] / sl], k = 1 / Math.max(0.4, u[0] * b[0] + u[1] * b[1]); m = [u[0] * k, u[1] * k]; }
    L.push([c[i][0] + m[0] * w[i] / 2, c[i][1] + m[1] * w[i] / 2]); R.push([c[i][0] - m[0] * w[i] / 2, c[i][1] - m[1] * w[i] / 2]);
  }
  return [...L, ...R.reverse()];
}

// ------------------------------------------------------------------------------------------------------------ poses
// Per kind. pitch: look-up amount (0..1); tilt (rad); look: pupil offset (units, before lookAt); lid / slant; open (eye
// size); mouth; arms (rad from hanging: + = forward/up); cross (Squirtle arms crossed 0..1); crouch; lean (rad, + back)
const POSES = {
  bulbasaur: {
    idle: { mouth: 'smile', look: [0, 1] },
    lookUp: { mouth: 'open', pitch: 1, look: [1, -9], tilt: -0.04, lean: 0.02 },
    pop: { mouth: 'open', open: 1.1, look: [0, -2], crouch: 0.4 },
    lineup: { mouth: 'smile', pitch: 0.8, look: [2, -8], tilt: -0.03 },
    grin: { mouth: 'open', happy: 1 },
  },
  charmander: {
    idle: { mouth: 'smile', arms: [0.35, 0.25], look: [0, 1] },
    lookUp: { mouth: 'open', pitch: 1, look: [0, -9], arms: [0.5, 0.4], lean: 0.05 },
    pop: { mouth: 'open', open: 1.1, arms: [1.0, 0.9], look: [0, -2] },
    grin: { mouth: 'grin', arms: [1.25, 0.45], fists: 1, tilt: 0.05, lid: 0.12, look: [-2, -3] },
    lineup: { mouth: 'smile', pitch: 0.8, arms: [0.45, 0.35], look: [0, -8], tail: 0.35 },
  },
  squirtle: {
    idle: { mouth: 'smile', arms: [0.35, 0.3], look: [0, 1] },
    lookUp: { mouth: 'open', pitch: 1, look: [0, -9], arms: [0.5, 0.45], lean: 0.05 },
    pop: { mouth: 'open', open: 1.1, arms: [1.1, 1.0], look: [0, -2] },
    spin: { mouth: 'grin', arms: [1.45, 1.3], look: [0, -2] },
    armsCrossed: { mouth: 'smirk', cross: 1, lid: 0.42, slant: 0.18, tilt: 0.07, lean: 0.06, look: [-3, -1] },
    lineup: { mouth: 'smile', pitch: 0.8, arms: [0.45, 0.4], look: [0, -8] },
  },
};
export const STARTER_POSES = Object.fromEntries(Object.entries(POSES).map(([k, v]) => [k, Object.keys(v)]));
function resolvePose(kind, pose) {
  const T = POSES[kind], base = { pitch: 0, tilt: 0, look: [0, 0], lid: 0, slant: 0, open: 1, arms: [0.35, 0.3], cross: 0, crouch: 0, lean: 0, fists: 0, happy: 0, tail: 0 };
  const one = (p) => (typeof p === 'string' ? { ...base, ...(T[p] || T.idle) } : { ...base, ...p });
  if (pose && typeof pose === 'object' && pose.a !== undefined) {         // { a, b, u }: a blend; the mouth is b's
    const A = one(pose.a), B = one(pose.b), u = clamp(pose.u ?? 0), q = {};
    for (const k of Object.keys(base)) { const a = A[k], b = B[k]; q[k] = Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], u)) : typeof a === 'number' ? lerp(a, b, u) : (u < 0.5 ? a : b); }
    q.mouth = B.mouth; q.happy = B.happy;
    return q;
  }
  return one(pose || 'idle');
}

// ------------------------------------------------------------------------------------------------------------ stage
// The shared wrapper: placement, mirror, the landing squash, the recall shrink, the palette tint, life, lookAt.
// o: { cx, cy, s, pose, t, lookAt, blink, expr, facing, rim, rimCol, rimDir, lit, land, drop, air, shrink, beamTo, turn,
//      mouth, seed, lw, white, spin (squirtle), glow (charmander) }
function stage(x, o, kind, draw) {
  const spec = STARTERS[kind], t = o.t ?? 0, s = o.s ?? 1, f = (o.facing ?? 1) < 0 ? -1 : 1, seed = spec.seed + (o.seed ?? 0);
  const cx = o.cx ?? 540, cy = o.cy ?? 1200;
  // r4: the landing SHAPE (squash / stretch, white, follow-through) is frame-locked: every shutter sub-frame of one
  // 30 fps frame gets the same shape, so a motion-blurred render never double-exposes the squash (only the fall itself
  // blurs). frameLock: false turns it off.
  const tq = o.t != null && o.land != null && o.frameLock !== false ? Math.round(o.t * 30) / 30 : null;
  const Ld0 = landState(o.land, { drop: o.drop ?? 170, air: o.air ?? 0.32 });
  const Ld = tq == null || Ld0.hide ? Ld0 : { ...landState(o.land + (tq - o.t), { drop: o.drop ?? 170, air: o.air ?? 0.32 }), lift: Ld0.lift, hide: false };
  const sh = clamp(o.shrink ?? 0), red = smooth(sh / 0.3), g = (1 - smooth((sh - 0.15) / 0.75)) * (Ld.grow ?? 1);
  const empty = { kind, hidden: true, head: [cx, cy], headR: 0, eyes: [], ground: [cx, cy], box: { x0: cx, y0: cy, x1: cx, y1: cy }, lift: 0, g: 0 };
  if (Ld.hide || g < 0.015) return empty;
  const q = resolvePose(kind, o.pose);
  if (o.expr === 'happy') q.happy = 1; else if (o.expr === 'smug') { q.lid = Math.max(q.lid, 0.42); q.slant = 0.18; } else if (o.expr === 'surprised') { q.open = 1.14; q.lid = 0; } else if (o.expr === 'soft') q.lid = Math.max(q.lid, 0.22);
  if (o.mouth) q.mouth = o.mouth;
  const P = tintPal(PAL_STARTERS[kind], { white: Math.max(Ld.white, o.white ?? 0), red, lit: o.lit ?? 1 });
  // life: breathing, a slow sway, blinks, eye darts (never frozen)
  const L = { br: Math.sin(t * TAU * 0.52 + seed), sw: Math.sin(t * TAU * 0.21 + seed * 1.7), sw2: Math.sin(t * TAU * 0.137 + seed * 0.6) };
  const blink = o.blink ?? (o.blinkAuto === false ? 0 : starterBlink(t, seed));
  const d = o.life === false ? [0, 0] : dart(t, seed);
  const X = new Xf();
  x.save();
  const mid = [cx, cy - spec.h * 0.45 * s], bt = o.beamTo || mid;
  if (g < 0.999) { X.tr(x, lerp(bt[0], mid[0], g), lerp(bt[1], mid[1], g)); X.sc(x, g); X.tr(x, -mid[0], -mid[1]); }
  X.tr(x, cx, cy); X.sc(x, s * f, s);
  const m0 = x.getTransform(), sc = Math.sqrt(Math.abs(m0.a * m0.d - m0.b * m0.c)) / (VIEW.s || 1) || 1;
  const lw = o.lw ?? Math.max(1.2, 4.4 * sc);
  // spin (Squirtle): a turn about the vertical axis; the drawing narrows to a sliver and shows the shell's back half way
  let spinC = 1;
  let spinU = o.spin != null ? clamp(o.spin) : (kind === 'squirtle' && o.pose === 'spin' && o.land != null ? spinOf(o.land, o.air) : 0);
  // the landing spin (spin = spinOf(land)) is frame-locked like the squash: one clean silhouette per frame
  if (tq != null && (o.spin == null || Math.abs(o.spin - spinOf(o.land, o.air ?? 0.32)) < 1e-6) && spinU > 0) spinU = clamp(spinOf(o.land + (tq - o.t), o.air ?? 0.32));
  if (spinU > 0 && spinU < 1) spinC = Math.cos(spinU * TAU);
  const back = spinC < 0, ssx = Math.sign(spinC || 1) * Math.max(0.1, Math.abs(spinC));
  X.tr(x, 0, -Ld.lift);
  X.sc(x, Ld.sx * ssx, Ld.sy);
  if (o.life !== false) X.rot(x, 0.012 * L.sw2 + (q.lean ?? 0) * -1 * 0);
  // lookAt (frame px) -> pupil offsets in local units
  const R = { col: o.rimCol || '#FFE3AE', d: [((o.rimDir || [-0.75, -0.66])[0]) * f, (o.rimDir || [-0.75, -0.66])[1]], w: 7, k: o.rim ?? 0 };
  const ctx = { o, q, P, lw, t, s, f, L, Ld, blink, dart: d, R, X, seed, back, v: clamp(o.turn ?? 0.35, -0.6, 0.6), spec };
  ctx.lookOf = (eyeLocal, headXf) => {
    let lk = [q.look[0] + d[0], q.look[1] + d[1]];
    if (o.lookAt) {
      const ef = headXf.ap(eyeLocal), dx = o.lookAt[0] - ef[0], dy = o.lookAt[1] - ef[1], l = Math.hypot(dx, dy) || 1;
      const k = clamp(l / (180 * s * Math.max(0.3, g)), 0, 1) * 10;
      lk = [(dx / l) * k * f * Math.sign(ssx) + d[0] * 0.6, (dy / l) * k + d[1] * 0.6];
    }
    return lk;
  };
  const pts = draw(x, ctx) || {};
  x.restore();
  const bx = [[-spec.w / 2, -spec.h], [spec.w / 2, -spec.h], [-spec.w / 2, 0], [spec.w / 2, 0]].map((p) => X.ap(p));
  const xs = bx.map((p) => p[0]), ys = bx.map((p) => p[1]);
  return { kind, hidden: false, ground: X.ap([0, 0]), head: pts.head || X.ap([0, spec.headY]), headR: (pts.headR ?? spec.headR) * s * g, eyes: pts.eyes || [], mouth: pts.mouth, flame: pts.flame,
    box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, top: X.ap([0, -spec.h]), lift: Ld.lift * s, g, sec: Ld.sec, white: Ld.white, red, P };
}
/** the head group: pivot, tilt, bob; returns the head's Xf for points */
function headGroup(x, X, pivot, ang, dy, fn) {
  x.save(); const H = X.copy(); H.tr(x, pivot[0], pivot[1] + dy); H.rot(x, ang); H.tr(x, -pivot[0], -pivot[1]);
  const r = fn(H); x.restore(); return r;
}

// ------------------------------------------------------------------------------------------------------------ limbs (r4)
// r4 anatomy pass (founder, 24 Oct: "make the starter pokemon look better, make sure the limbs and anatomy is nice"):
// arms are two-segment chains (shoulder -> elbow -> paw) drawn as ONE soft outline with a rounded elbow on the outer
// side and a soft crease on the inner side; legs have a thigh / knee bulge and feet with toes. No rubber tubes.
const nz = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const along = (p, d, al, si) => [p[0] + d[0] * al - d[1] * si, p[1] + d[1] * al + d[0] * si];   // + si = the normal [-dy, dx]
const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** a soft capsule from A (radius ra) to B (radius rb), round at both ends */
function capsulePts(A, B, ra, rb) {
  const d = nz([B[0] - A[0], B[1] - A[1]]), P = (p, al, si) => along(p, d, al, si);
  return [P(A, -ra, 0), P(A, -ra * 0.7, ra * 0.72), P(A, 0, ra), P(B, 0, rb), P(B, rb * 0.7, rb * 0.72), P(B, rb, 0), P(B, rb * 0.7, -rb * 0.72), P(B, 0, -rb), P(A, 0, -ra), P(A, -ra * 0.7, -ra * 0.72)];
}
/** the paw outline points at W (direction d), wider than the wrist, a little flat at the tip (pika3's paw) */
const pawSide = (W, d, pawL, pawW, s) => [along(W, d, -pawL * 0.1, s * pawW), along(W, d, pawL * 0.55, s * pawW * 0.86), along(W, d, pawL * 0.95, s * pawW * 0.4)];
/** a forearm from the elbow E (round cap, radius r1) to the paw centre W */
function forePts(E, W, r1, pawL, pawW) {
  const d = nz([W[0] - E[0], W[1] - E[1]]), P = (p, al, si) => along(p, d, al, si), wr = Math.min(pawL * 0.6, dist(E, W) * 0.5);
  return [P(E, -r1, 0), P(E, -r1 * 0.7, r1 * 0.72), P(E, 0, r1), P(W, -wr, r1 * 0.94), ...pawSide(W, d, pawL, pawW, 1), P(W, pawL * 1.02, 0),
    ...pawSide(W, d, pawL, pawW, -1).reverse(), P(W, -wr, -r1 * 0.94), P(E, 0, -r1), P(E, -r1 * 0.7, -r1 * 0.72)];
}
/** a whole arm as ONE outline: shoulder cap (r0) -> upper arm -> elbow (rounded outside, creased inside) -> forearm
 *  (r1 at the wrist) -> paw at W */
function armPts(Sp, E, W, r0, r1, pawL, pawW) {
  const d1 = nz([E[0] - Sp[0], E[1] - Sp[1]]), d2 = nz([W[0] - E[0], W[1] - E[1]]);
  const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]], nm = nz([n1[0] + n2[0], n1[1] + n2[1]]);
  const cr = d1[0] * d2[1] - d1[1] * d2[0], dot = d1[0] * d2[0] + d1[1] * d2[1], kIn = cr >= 0 ? 1 : -1, bendK = clamp(Math.atan2(Math.abs(cr), dot) / 1.5);
  const re = (r0 + r1) / 2 + 1, rm = (r0 + re) / 2, l1 = dist(Sp, E), l2 = dist(E, W), wr = Math.min(pawL * 0.6, l2 * 0.45);
  const A = (al, si) => along(Sp, d1, al, si), B = (al, si) => along(W, d2, al, si);
  const side = (s) => {
    if (s === kIn) {                                                   // inside of the elbow: where the two edges meet
      const p = [Sp[0] + n1[0] * s * rm, Sp[1] + n1[1] * s * rm], q2 = [E[0] + n2[0] * s * r1, E[1] + n2[1] * s * r1], den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 0.3) return { pts: [[E[0] + nm[0] * s * re * 0.94, E[1] + nm[1] * s * re * 0.94]], keepA: true };
      const tt = ((q2[0] - p[0]) * d2[1] - (q2[1] - p[1]) * d2[0]) / den, ip = [p[0] + d1[0] * tt, p[1] + d1[1] * tt];
      return { pts: [ip], keepA: tt > l1 * 0.62 };
    }
    const o1 = [E[0] + n1[0] * s * re, E[1] + n1[1] * s * re], om = [E[0] + nm[0] * s * re * 1.05, E[1] + nm[1] * s * re * 1.05], o2 = [E[0] + n2[0] * s * re * 0.98, E[1] + n2[1] * s * re * 0.98];
    return { pts: bendK > 0.22 ? [o1, om, o2] : [om], keepA: true };
  };
  const sp = side(1), sm = side(-1);
  return [A(-r0 * 0.95, 0), A(-r0 * 0.6, r0 * 0.8), ...(sp.keepA ? [A(l1 * 0.4, rm)] : []), ...sp.pts, B(-wr, r1), ...pawSide(W, d2, pawL, pawW, 1), B(pawL * 1.02, 0),
    ...pawSide(W, d2, pawL, pawW, -1).reverse(), B(-wr, -r1), ...sm.pts.slice().reverse(), ...(sm.keepA ? [A(l1 * 0.4, -rm)] : []), A(-r0 * 0.6, -r0 * 0.8)];
}
/** the elbow and paw of an arm. side +1 = the screen-right arm, -1 = screen-left. a = the pose's arm amount (0 hanging,
 *  + = the forearm swings in front of the body / up). k = [upper arm base, per a, elbow bend base, per a] */
function armChain(sh, side, a, L1, L2, k) {
  const f1 = side * (k[0] + k[1] * a), f2 = f1 + side * (k[2] + k[3] * clamp(a, 0, 1.5));
  const E = [sh[0] - Math.sin(f1) * L1, sh[1] + Math.cos(f1) * L1];
  return { E, W: [E[0] - Math.sin(f2) * L2, E[1] + Math.cos(f2) * L2] };
}
/** claws / finger notches at a paw tip (d = the forearm direction) */
function pawClaws(x, P, lw, W, d, pawL, pawW, n = 3, r = 4.4) {
  const ang = Math.atan2(d[1], d[0]) - Math.PI / 2, ks = n === 3 ? [-1, 0, 1] : [-1, 1];
  for (const k of ks) claw(x, P, lw, ...along(W, d, pawL * 0.86 - Math.abs(k) * 2.4, k * pawW * 0.52), r, ang);
}
function pawNotches(x, P, lw, W, d, pawL, pawW, ks = [-0.36, 0.36]) {
  for (const k of ks) inkPath(x, lw * 0.7, P.ink, (c) => { c.moveTo(...along(W, d, pawL * (1.0 - 0.06 * Math.abs(k)), k * pawW)); c.lineTo(...along(W, d, pawL * 0.6, k * pawW * 0.86)); });
}

// ------------------------------------------------------------------------------------------------------------ BULBASAUR
// A sturdy QUADRUPED: the wide body behind the head, the bulb sitting IN the back (its base under the body's top line),
// two thick front legs under the head, the hind legs at the haunches (the near one beside, the far one peeking out
// behind the far front leg). Every leg: a knee / elbow bulge on the outer side with a crease, a flared foot, 3 claws.
export function drawBulbasaur(x, o = {}) {
  return stage(x, o, 'bulbasaur', (x, C) => {
    const { q, P, lw, t, L, Ld, R, X, v } = C, br = L.br;
    const cr = clamp(q.crouch) * 0.6;
    const bcx = -34 - 40 * v, by = -88 + 8 * cr, brs = 1 + 0.02 * br;
    const farTone = { base: mixHex(P.base, P.shade, 0.5), shade: mixHex(P.shade, P.spotShade, 0.45) };
    // 1) the hind legs (behind the body: the body's underside covers their tops); far one first, darker
    bLeg(x, P, lw, null, 94 - 110 * v, 54, 66, 1, farTone, null, -7);
    bLeg(x, P, lw, R, -124 - 46 * v, 58, 70, -1, null, [[-8, -40], [10, -46], [14, -30], [-2, -26]], -5);
    // 2) the BULB: sits in the back (its base hidden under the body's top line), sways and squashes late on a landing
    const bb = [-22 - 40 * v, -126 - 3 * br + 6 * cr], sway = 0.045 * Math.sin(t * TAU * 0.37 + 1.1) + 0.025 * L.sw + 0.2 * Ld.sec * 0.7, bsq = 1 - 0.1 * Ld.sec;
    x.save(); x.translate(bb[0], bb[1]); x.rotate(sway - 0.06); x.scale(1 / Math.sqrt(bsq), bsq);
    const BULB = [[-96, 10], [-106, -40], [-92, -98], [-58, -142], [-20, -172], [4, -190, 1], [26, -170], [64, -140], [96, -96], [106, -40], [98, 10], [56, 30], [0, 36], [-56, 30]];
    part(x, S(BULB), P.bulb, P.bulbShade, [10, 8], lw, R, (c) => {
      for (const [a, b, e] of [[[-60, 22], [-80, -80], [-6, -176]], [[0, 30], [6, -90], [4, -186]], [[60, 22], [76, -80], [14, -176]]]) { c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...e); ink(c, lw * 0.85, P.bulbLine); }
      c.beginPath(); c.ellipse(-46, -104, 13, 36, 0.42, 0, TAU); c.fillStyle = P.bulbLight; c.globalAlpha = 0.7; c.fill(); c.globalAlpha = 1;
      // its base is in shadow where it sinks into the back
      const g = c.createLinearGradient(0, -40, 0, 30); g.addColorStop(0, 'rgba(30,70,40,0)'); g.addColorStop(1, 'rgba(30,70,40,0.45)'); c.fillStyle = g; c.fillRect(-120, -40, 240, 80);
    });
    x.restore();
    // 3) the body: a wide low barrel, spots on the skin, the near haunch drawn as a soft line on the flank
    part(x, E(bcx, by, 128, 62 * brs), P.base, P.shade, [10, 7], lw, R, (c) => {
      c.fillStyle = P.spot;
      for (const sp of [[[-112, -30], [-90, -44], [-78, -26], [-98, -14]], [[-122, 6], [-104, -2], [-98, 14], [-114, 22]], [[-40, 34], [-22, 28], [-16, 44], [-34, 48]]]) { c.beginPath(); spline(c, sp.map((p) => [bcx + p[0], by + p[1]])); c.fill(); }
      const hx0 = -124 - 46 * v; c.beginPath(); c.moveTo(hx0 - 34, by + 34); c.quadraticCurveTo(hx0 - 30, by - 22, hx0 + 24, by - 6); ink(c, lw * 0.7, mixHex(P.ink, P.shade, 0.35));
    });
    // 4) the front legs (thick columns under the chest, the elbows bulging out), near (left) last
    const fh = 98 - 14 * cr;
    bLeg(x, P, lw, R, 60 + 26 * v, 58, fh, 1, null, null, 0);
    bLeg(x, P, lw, R, -52 + 20 * v, 58, fh, -1, null, [[-10, -64], [8, -72], [14, -54], [-2, -48]], 0);
    // 5) the head (tilts, bobs, looks up), with its pointed ears behind it
    const pitch = q.pitch, hdy = -2 * br + 10 * cr - 6 * pitch, tilt = q.tilt + 0.025 * L.sw - 0.02 * Ld.sec;
    return headGroup(x, X, [0, -104], tilt, hdy, (H) => {
      const fx = 26 * v, hx = 12 * v, fy = -9 * pitch;
      for (const [bx0, by0, a, k] of [[-66 + hx * 0.6, -226, -0.42 - 0.04 * L.sw, -1], [72 + hx * 1.2, -224, 0.4 + 0.04 * L.sw, 1]]) {
        const tw = 0.06 * Math.max(0, Math.sin(t * TAU * 0.29 + bx0)) ** 8;
        x.save(); x.translate(bx0, by0); x.rotate(a + k * tw);
        part(x, S([[-24, 10], [-16, -24], [-2, -50, 1], [12, -26], [24, 10]]), P.base, P.shade, [4, 4], lw, R, (c) => { c.beginPath(); spline(c, [[-12, 6], [-7, -18], [-1, -36, 1], [6, -18], [12, 6]]); c.fillStyle = P.shade; c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1; });
        x.restore();
      }
      const HEAD = shift([[0, -250], [52, -246], [94, -226], [117, -190], [120, -150], [106, -116], [68, -98], [0, -92], [-68, -98], [-106, -116], [-120, -150], [-117, -190], [-92, -226], [-50, -246]], hx);
      part(x, S(HEAD), P.base, P.shade, [13, 9], lw, R, (c) => {
        c.fillStyle = P.spot;                                          // forehead patches (dark teal, angular)
        for (const sp of [[[-14, -242], [16, -246], [26, -226], [6, -214], [-12, -222]], [[-58, -232], [-40, -238], [-38, -222], [-54, -218]], [[52, -236], [70, -228], [60, -216], [46, -222]]]) { c.beginPath(); spline(c, sp.map((p) => [p[0] + fx * 0.7 + hx, p[1] + fy * 0.5])); c.fill(); }
        c.beginPath(); c.ellipse(-48 + hx, -214, 30, 13, -0.35, 0, TAU); c.fillStyle = P.light; c.globalAlpha = 0.7; c.fill(); c.globalAlpha = 1;
        // the jaw's soft shade under the cheeks
        c.beginPath(); c.ellipse(hx + fx * 0.5, -96, 92, 18, 0, 0, TAU); c.fillStyle = P.shade; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      });
      const eyes = [[-50 + fx, -166 + fy], [52 + fx, -166 + fy]];
      eyes.forEach((e, i) => drawEye(x, P, lw, { c: e, rx: 23, ry: 26, side: i ? 1 : -1, rot: (i ? 1 : -1) * 0.12 }, { look: C.lookOf(e, H), blink: C.blink, lid: q.lid, slant: q.slant + 0.12, open: q.open, happy: q.happy, irisR: 0.82 }, 'sclera'));
      for (const k of [-1, 1]) { x.beginPath(); x.ellipse(fx + k * 9, -140 + fy * 0.8, 3, 2.2, 0, 0, TAU); x.fillStyle = P.nostril; x.fill(); }
      const mo = [fx, -124 + fy * 0.7];
      drawMouth(x, P, lw, q.mouth, mo[0], mo[1], 40);
      return { head: H.ap([hx, -170]), headR: 118, eyes: eyes.map((e) => H.ap(e)), mouth: H.ap(mo) };
    });
  });
}
/** one Bulbasaur leg: a short thick column; side = the OUTER side (-1 screen-left); the elbow / knee bulges out on that
 *  side with a small crease, the wrist narrows, the foot flares at the ground with 3 white claws. tone = { base, shade }
 *  for a far leg (darker, no rim). gy = its ground y (hind legs a few units up: further back). */
function bLeg(x, P, lw, R, cx, w, h, side, tone, spot, gy = 0) {
  const k = side, X = (a) => cx + k * a * w;
  const pts = [[X(-0.42), gy - h], [X(-0.5), gy - h * 0.6], [X(-0.43), gy - h * 0.3], [X(-0.52), gy - h * 0.11], [X(-0.5), gy - 1], [X(-0.2), gy + 2], [X(0.16), gy + 2], [X(0.52), gy - 1],
    [X(0.6), gy - h * 0.12], [X(0.47), gy - h * 0.3], [X(0.6), gy - h * 0.52], [X(0.61), gy - h * 0.72], [X(0.46), gy - h]];
  const base = tone ? tone.base : P.base, shade = tone ? tone.shade : P.shade;
  part(x, S(pts), base, shade, [4 * k, 4], lw, tone ? null : R, spot ? (c) => { c.beginPath(); spline(c, spot.map((p) => [cx + p[0] * k, gy + p[1]])); c.fillStyle = tone ? P.spotShade : P.spot; c.fill(); } : null);
  // the elbow / knee crease and two toe splits
  inkPath(x, lw * 0.62, P.ink, (c) => { c.moveTo(X(0.56), gy - h * 0.47); c.quadraticCurveTo(X(0.44), gy - h * 0.39, X(0.3), gy - h * 0.41); });
  for (const a of [-0.12, 0.2]) inkPath(x, lw * 0.6, P.ink, (c) => { c.moveTo(X(a), gy + 1); c.lineTo(X(a), gy - 9); });
  for (const a of [-0.28, 0.04, 0.36]) claw(x, tone ? { ...P, claw: mixHex(P.claw, P.shade, 0.25) } : P, lw, X(a), gy - 3, w * 0.105);
}

// ------------------------------------------------------------------------------------------------------------ CHARMANDER
/** the tail flame's outline (local units at the tip, pointing up), flickering every frame (pure in t) */
function flamePts(t, W, H, seed, k = 1) {
  const fl = (i, f) => Math.sin(t * TAU * f + i * 1.7 + seed);
  const h = H * (1 + 0.1 * fl(0, 4.3) + 0.06 * fl(1, 7.9)) * k, w = W * (1 + 0.05 * fl(2, 5.1)) * k, sway = W * 0.22 * fl(3, 2.7) + W * 0.12 * fl(4, 6.3);
  const P = [[sway, -h, 1], [w * 0.2 + sway * 0.6, -h * 0.66], [w * 0.36 + w * 0.06 * fl(5, 9.2), -h * 0.5], [w * 0.3, -h * 0.4, 1], [w * 0.52, -h * 0.22], [w * 0.5, 0], [w * 0.3, w * 0.36], [0, w * 0.46], [-w * 0.3, w * 0.36], [-w * 0.5, 0],
    [-w * 0.5 + w * 0.05 * fl(6, 8.1), -h * 0.24], [-w * 0.42, -h * 0.48 - h * 0.05 * fl(7, 6.7), 1], [-w * 0.24, -h * 0.38], [-w * 0.16 + sway * 0.4, -h * 0.66]];
  return P;
}
const CH_ARM = [-0.2, 0.45, 0.35, 0.75];
// A BIPED with a real stance: the round head on a short neck (the chin's shadow on it), sloped shoulders, a pear body
// with the cream belly, chubby two-segment arms with three-claw hands, round thighs over the hips, feet with 3 claws,
// the tail out of the base of the spine.
export function drawCharmander(x, o = {}) {
  return stage(x, o, 'charmander', (x, C) => {
    const { q, P, lw, t, L, Ld, R, X, v } = C, br = L.br;
    // 1) the tail (behind): from the base of the spine out to the left and up; it swishes slowly and lags the landing
    const ta = 0.07 * Math.sin(t * TAU * 0.33 + 0.4) + 0.035 * L.sw - 0.22 * Ld.sec + (o.tailUp ?? q.tail);
    const root = [-28 - 12 * v, -50];
    const TC = [[0, 0], [-60, 2], [-112, -20], [-148, -64], [-158, -118]].map((p) => { const r = rot2(p, ta); return [r[0] + root[0], r[1] + root[1]]; });
    part(x, S(miterPoly(TC, [50, 44, 37, 31, 26])), P.base, P.shade, [6, 6], lw, R, (c) => {
      c.beginPath(); spline(c, miterPoly(TC.map((p) => [p[0] + 2, p[1] + 9]), [20, 18, 15, 12, 10]), true); c.fillStyle = P.bellyShade; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
    });
    const tip = TC[TC.length - 1], tdir = Math.atan2(TC[4][1] - TC[3][1], TC[4][0] - TC[3][0]);
    // 2) the flame on the tip: four layers, flickering every frame, flaring on the landing, a soft warm halo
    const fk = 1 + 0.25 * Math.max(0, Ld.sec) + 0.12 * Math.max(0, -Ld.sec), FW = 44, FH = 84;
    x.save(); x.translate(tip[0], tip[1]); x.rotate((tdir + Math.PI / 2) * 0.35);
    if (o.glow !== false) {
      const gR = FH * 1.5 * fk, g = x.createRadialGradient(0, -FH * 0.35, 0, 0, -FH * 0.35, gR);
      g.addColorStop(0, `rgba(255,190,90,${0.42 * (1 - Ld.white)})`); g.addColorStop(0.5, `rgba(255,150,60,${0.14 * (1 - Ld.white)})`); g.addColorStop(1, 'rgba(255,140,50,0)');
      x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = g; x.fillRect(-gR, -FH * 0.35 - gR, gR * 2, gR * 2); x.restore();
    }
    const layer = (k, dy, col, inkW) => { const pp = flamePts(t, FW, FH, k * 3.1, fk * k); x.save(); x.translate(0, dy); x.beginPath(); spline(x, pp); x.fillStyle = col; x.fill(); if (inkW) ink(x, lw * inkW, P.flameInk); x.restore(); };
    layer(1, 4, P.flameOut, 0.75); layer(0.74, 6, P.flameMid, 0); layer(0.5, 8, P.flameIn, 0); layer(0.26, 9, P.flameCore, 0);
    x.restore();
    const flameLocal = [tip[0], tip[1] - FH * 0.4];
    // 3) the body: a short neck, sloped shoulders, a pear belly; the cream belly from the chest down; the chin's shadow
    const bs = 1 + 0.018 * br, sx = 8 * v;
    const BODY = shift([[-34, -214], [-52, -196], [-66, -176], [-75, -140], [-79, -98], [-73, -60], [-56, -36], [-24, -25], [24, -25], [58, -36], [78, -60], [85, -100], [80, -142], [70, -178], [56, -198], [42, -214]], sx).map((p) => [p[0], p[1] * (p[1] < -60 ? bs : 1)]);
    part(x, S(BODY), P.base, P.shade, [10, 7], lw, R, (c) => {
      c.save(); c.beginPath(); c.ellipse(14 + 16 * v, -100, 46, 74, 0.04, 0, TAU); c.clip(); c.fillStyle = P.bellyShade; c.fillRect(-200, -300, 400, 400);
      c.beginPath(); c.ellipse(10 + 16 * v, -106, 44, 70, 0.04, 0, TAU); c.fillStyle = P.belly; c.fill(); c.restore();
      c.beginPath(); c.ellipse(10 + 10 * v, -200, 84, 20, 0, 0, TAU); c.fillStyle = P.shade; c.globalAlpha = 0.8; c.fill(); c.globalAlpha = 1;
    });
    // 4) the legs: a round thigh over each hip, the foot under it toward the camera with 3 white claws
    for (const [lx, side] of [[44 + 14 * v, 1], [-42 + 8 * v, -1]]) {
      part(x, E(lx + side * 4, -46, 30, 31, side * 0.25), P.base, P.shade, [4 * side, 4], lw, R);
      inkPath(x, lw * 0.6, P.ink, (c) => { c.moveTo(lx - side * 18, -30); c.quadraticCurveTo(lx - side * 4, -22, lx + side * 12, -26); });
      const fx = lx + 6 * v + side * 3, FOOT = [[fx - 31, -6], [fx - 27, -19], [fx - 8, -26], [fx + 12, -26], [fx + 28, -18], [fx + 32, -5], [fx + 20, 3], [fx, 4], [fx - 20, 3]];
      part(x, S(FOOT), P.base, P.shade, [3, 3], lw, R);
      for (const k of [-1, 0, 1]) claw(x, P, lw, fx + 1 + k * 13 + 3 * v, -2, 4.8, k * 0.12);
    }
    // 5) the head: big, round, the muzzle toward the facing side
    const pitch = q.pitch, hdy = -2.4 * br - 7 * pitch, tilt = q.tilt + 0.028 * L.sw - 0.03 * Ld.sec + q.lean * 0.3;
    const res = headGroup(x, X, [6, -196], tilt, hdy + 6, (H) => {
      const fx = 22 * v, hx = 10 * v, fy = -9 * pitch;
      const HEAD = shift([[4, -358], [50, -352], [84, -328], [106, -294], [117, -262], [115, -234], [99, -212], [66, -196], [30, -189], [-6, -190], [-40, -199], [-66, -218], [-84, -250], [-86, -290], [-70, -326], [-38, -352]], hx);
      part(x, S(HEAD), P.base, P.shade, [13, 9], lw, R, (c) => { c.beginPath(); c.ellipse(-36 + hx, -312, 30, 13, -0.4, 0, TAU); c.fillStyle = P.light; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1; });
      const eyes = [[-14 + fx, -272 + fy], [46 + fx, -274 + fy]];
      eyes.forEach((e, i) => drawEye(x, P, lw, { c: e, rx: i ? 17 : 15.5, ry: 23, side: i ? 1 : -1 }, { look: C.lookOf(e, H), blink: C.blink, lid: q.lid, slant: q.slant, open: q.open, happy: q.happy }, 'dark'));
      x.beginPath(); x.ellipse(99 + fx * 0.6, -250 + fy * 0.6, 2.6, 2, 0.3, 0, TAU); x.ellipse(87 + fx * 0.6, -252 + fy * 0.6, 2.4, 1.9, 0.3, 0, TAU); x.fillStyle = P.nostril; x.fill();
      const mo = [48 + fx * 1.1, -230 + fy * 0.6];
      drawMouth(x, P, lw, q.mouth, mo[0], mo[1], q.mouth === 'grin' ? 36 : 30);
      return { head: H.ap([10 + hx, -264]), headR: 102, eyes: eyes.map((e) => H.ap(e)), mouth: H.ap(mo) };
    });
    // 6) the arms: chubby, an elbow, three white claws (or fists); the far (facing-side) one first
    const shR = [60 + 14 * v, -164], shL = [-58 + 8 * v, -164];
    for (const i of [0, 1]) {
      const side = i ? -1 : 1, sh = i ? shL : shR, a = q.arms[i] + 0.05 * L.sw * (i ? -1 : 1) + 0.12 * Ld.sec;
      const { E: el, W } = armChain(sh, side, a, 28, 27, CH_ARM), fist = q.fists > 0.5, pawL = fist ? 14 : 16, pawW = fist ? 17 : 15.5;
      part(x, S(armPts(sh, el, W, 17, 13.5, pawL, pawW)), P.base, P.shade, [4, 4], lw, R);
      const d = nz([W[0] - el[0], W[1] - el[1]]);
      if (fist) pawNotches(x, P, lw, W, d, pawL, pawW, [-0.4, 0, 0.4]);
      else pawClaws(x, P, lw, W, d, pawL, pawW, 3, 4.4);
    }
    return { ...res, flame: [...X.ap(flameLocal), FH * 1.3 * C.s * fk] };
  });
}

// ------------------------------------------------------------------------------------------------------------ SQUIRTLE
export function drawSquirtle(x, o = {}) {
  return stage(x, o, 'squirtle', (x, C) => (C.back ? squirtleBack(x, C) : squirtleFront(x, C)));
}
function squirtleTail(x, C, root, side = -1, front = false) {
  const { P, lw, t, L, Ld, R } = C;
  const wag = 0.08 * Math.sin(t * TAU * 0.6 + 0.3) + 0.03 * L.sw - 0.2 * Ld.sec;
  const pts = [[0, 0], [side * 34, -2]], c0 = [side * 74, -42];
  for (let i = 0; i <= 12; i++) { const u = i / 12, a = Math.PI / 2 + side * (-0.15 - u * 1.75 * Math.PI) * -1, r = lerp(42, 13, u); pts.push([c0[0] + Math.cos(a) * r * -side, c0[1] + Math.sin(a) * r]); }
  const TP = pts.map((p) => { const r = rot2(p, wag * -side); return [r[0] + root[0], r[1] + root[1]]; });
  const W = TP.map((_, i) => lerp(34, 15, i / (TP.length - 1)));
  part(x, S(miterPoly(TP, W)), P.base, P.shade, [4, 4], lw, R);
  x.beginPath(); TP.slice(4).forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); ink(x, lw * 1.25, P.stripe);
}
/** a Squirtle leg: a thick short leg out from under the shell, a rounded foot with two toe splits */
function sqLeg(x, P, lw, R, lx, side, v = 0, far = false) {
  const tone = far ? mixHex(P.base, P.shade, 0.35) : P.base;
  part(x, S(capsulePts([lx, -64], [lx + side * 3, -22], 24, 22)), tone, P.shade, [4 * side, 4], lw, far ? null : R);
  const fx = lx + 5 * v + side * 3, FOOT = [[fx - 29, -6], [fx - 25, -19], [fx - 7, -25], [fx + 13, -25], [fx + 28, -16], [fx + 31, -4], [fx + 19, 3], [fx - 1, 4], [fx - 20, 3]];
  part(x, S(FOOT), tone, P.shade, [3, 3], lw, far ? null : R);
  for (const k of [-1, 1]) inkPath(x, lw * 0.62, P.ink, (c) => { c.moveTo(fx + 1 + k * 9, 3); c.lineTo(fx + 1 + k * 8, -6); });
}
const SQ_ARM = [-0.18, 0.06, 0.35, 0.95];
// A BIPED wearing its shell: the brown carapace behind (its cream edge showing round the trailing side), the shell's
// front = the cream bridge rim round the yellow plastron with its plates; the upper arms come out from under the rim at
// the shoulders (drawn behind it), the forearms + paws in front; the legs out from under the shell's lower edge; the
// curled tail out from under the back of the shell; a short neck under the round head.
function squirtleFront(x, C) {
  const { q, P, lw, L, Ld, R, X, v } = C, br = L.br, sx = 8 * v;
  // 1) the tail (from under the back of the shell) and the CARAPACE behind the body
  squirtleTail(x, C, [-48 - 8 * v, -40], -1);
  const shc = [-18 - 30 * v, -104];
  part(x, E(shc[0], shc[1], 84, 88), P.shell, P.shellShade, [8, 6], lw, R, (c) => {
    c.beginPath(); c.ellipse(shc[0], shc[1], 84, 88, 0, 0, TAU); c.lineWidth = 22; c.strokeStyle = P.rim; c.stroke();
    c.beginPath(); c.ellipse(shc[0], shc[1], 73, 77, 0, 0, TAU); ink(c, lw * 0.6, P.shellLine);
    c.beginPath(); c.moveTo(shc[0] - 73, shc[1] + 6); c.quadraticCurveTo(shc[0] - 40, shc[1] - 16, shc[0] - 10, shc[1] + 6); ink(c, lw * 0.6, P.shellLine);
  });
  // 2) the legs (the shell's lower edge covers their tops)
  sqLeg(x, P, lw, R, -36 + 6 * v, -1, v, false); sqLeg(x, P, lw, R, 38 + 14 * v, 1, v, false);
  // 3) the arms: geometry (free: from the pose's arm amounts; crossed: forearms stacked across the chest, the RIGHT
  //    one under and higher, its paw at the left elbow; the LEFT one over and lower, its paw at the right elbow)
  const shR = [64 + 12 * v, -156], shL = [-64 + 6 * v, -156], cr = clamp(q.cross);
  const arms = [0, 1].map((i) => {
    const side = i ? -1 : 1, sh = i ? shL : shR, a = q.arms[i] + 0.05 * L.sw * (i ? -1 : 1) + 0.12 * Ld.sec, f = armChain(sh, side, a, 32, 28, SQ_ARM);
    const cE = i ? [-74 + 6 * v, -104 + 2 * br] : [76 + 12 * v, -118 + 2 * br], cW = i ? [44 + 14 * v, -108 + 2 * br] : [-44 + 10 * v, -136 + 2 * br];
    return { side, sh, E: lerp2(f.E, cE, smooth(cr)), W: lerp2(f.W, cW, smooth(cr)) };
  });
  for (const A of arms) part(x, S(capsulePts(A.sh, A.E, 16, 15)), P.base, P.shade, [4, 4], lw, R);   // upper arms: under the rim
  // 4) the neck, then the shell's front: the cream rim round the yellow plastron (plates)
  part(x, S(capsulePts([4 + sx, -206], [4 + sx, -168], 46, 50)), P.base, P.shade, [6, 4], lw, R, (c) => { c.beginPath(); c.ellipse(6 + sx, -180, 70, 14, 0, 0, TAU); c.fillStyle = P.shade; c.fill(); });
  const bs = 1 + 0.016 * br;
  const RIM = shift([[0, -166], [26, -174], [50, -170], [66, -152], [73, -120], [71, -84], [62, -52], [44, -30], [20, -20], [0, -18], [-20, -20], [-44, -30], [-62, -52], [-71, -84], [-73, -120], [-66, -152], [-50, -170], [-26, -174]], sx).map((p) => [p[0], -98 + (p[1] + 98) * bs]);
  const pc = [2 + sx + 3 * v, -98], PL = RIM.map((p) => [pc[0] + (p[0] - sx) * 0.84, pc[1] + (p[1] - pc[1]) * 0.87]);
  part(x, S(RIM), P.rim, P.rimShade, [7, 5], lw, R, (c) => {
    c.save(); c.beginPath(); spline(c, PL); c.clip(); c.fillStyle = P.bellyShade; c.fillRect(-300, -400, 600, 600);
    c.beginPath(); spline(c, PL.map((p) => [p[0] - 6, p[1] - 5])); c.fillStyle = P.belly; c.fill();
    for (const yy of [-130, -98, -66]) { c.beginPath(); c.moveTo(pc[0] - 70, yy - 7); c.quadraticCurveTo(pc[0], yy + 7, pc[0] + 70, yy - 7); ink(c, lw * 0.72, P.bellyLine); }
    c.beginPath(); c.moveTo(pc[0], -170); c.lineTo(pc[0], -20); ink(c, lw * 0.72, P.bellyLine);
    c.restore();
    c.beginPath(); spline(c, PL); ink(c, lw * 0.8, P.bellyLine);
  });
  // 5) the head
  const pitch = q.pitch, hdy = -2.2 * br - 7 * pitch, tilt = q.tilt + 0.026 * L.sw - 0.03 * Ld.sec + q.lean * 0.3;
  const res = headGroup(x, X, [4, -178], tilt, hdy + 4, (H) => {
    const fx = 20 * v, hx = 10 * v, fy = -9 * pitch;
    const HEAD = shift([[0, -322], [44, -318], [80, -300], [101, -270], [106, -238], [96, -206], [70, -186], [32, -177], [-8, -178], [-48, -189], [-78, -212], [-90, -246], [-84, -280], [-60, -308], [-30, -320]], hx);
    part(x, S(HEAD), P.base, P.shade, [13, 9], lw, R, (c) => { c.beginPath(); c.ellipse(-36 + hx, -292, 30, 13, -0.4, 0, TAU); c.fillStyle = P.light; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1; });
    const eyes = [[-12 + fx, -248 + fy], [46 + fx, -250 + fy]];
    eyes.forEach((e, i) => drawEye(x, P, lw, { c: e, rx: i ? 19.5 : 18, ry: 25, side: i ? 1 : -1 }, { look: C.lookOf(e, H), blink: C.blink, lid: q.lid, slant: q.slant, open: q.open, happy: q.happy, irisR: 0.74, skin: P.base }, 'sclera'));
    const mo = [22 + fx * 1.1, -206 + fy * 0.6];
    drawMouth(x, P, lw, q.mouth, mo[0], mo[1], q.mouth === 'grin' ? 32 : 26, 1);
    return { head: H.ap([8 + hx, -246]), headR: 98, eyes: eyes.map((e) => H.ap(e)), mouth: H.ap(mo) };
  });
  // 6) the forearms + paws in front of the shell (crossed: the under one first)
  for (const i of [0, 1]) {
    const A = arms[i];
    part(x, S(forePts(A.E, A.W, 14.5, 16, 16.5)), P.base, P.shade, [4, 4], lw, R);
    pawNotches(x, P, lw, A.W, nz([A.W[0] - A.E[0], A.W[1] - A.E[1]]), 16, 16.5);
  }
  return res;
}
// the back view (half way through a spin): the shell's plates and cream rim, the round head above, the curl in front
function squirtleBack(x, C) {
  const { P, lw, L, R, X } = C, br = L.br;
  sqLeg(x, P, lw, R, -36, -1, 0, false); sqLeg(x, P, lw, R, 36, 1, 0, false);
  for (const k of [-1, 1]) part(x, S(forePts([k * 66, -152], [k * 104, -136], 15, 15, 16)), P.base, P.shade, [4, 4], lw, R);
  const res = headGroup(x, X, [0, -178], 0.02 * L.sw, -2 * br, (H) => {
    part(x, S([[0, -322], [48, -314], [86, -288], [100, -248], [92, -208], [60, -184], [0, -176], [-60, -184], [-92, -208], [-100, -248], [-86, -288], [-48, -314]]), P.base, P.shade, [12, 9], lw, R);
    return { head: H.ap([0, -246]), headR: 96, eyes: [] };
  });
  part(x, E(0, -108, 86, 92), P.shell, P.shellShade, [8, 6], lw, R, (c) => {
    c.beginPath(); c.ellipse(0, -108, 86, 92, 0, 0, TAU); c.lineWidth = 22; c.strokeStyle = P.rim; c.stroke();
    c.beginPath(); c.ellipse(0, -108, 75, 81, 0, 0, TAU); ink(c, lw * 0.6, P.shellLine);
    const hexA = (cx, cy, r) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; i ? c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.05) : c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.05); } c.closePath(); ink(c, lw * 0.8, P.shellLine); };
    hexA(0, -112, 30);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * 30, -112 + Math.sin(a) * 31.5); c.lineTo(Math.cos(a) * 74, -112 + Math.sin(a) * 78); ink(c, lw * 0.8, P.shellLine); }
  });
  squirtleTail(x, C, [6, -46], -1, true);
  return res;
}

// ------------------------------------------------------------------------------------------------------------ helpers
/** one call for any of the three: kind = 'bulbasaur' | 'charmander' | 'squirtle' */
export function drawStarter(x, kind, o = {}) {
  return kind === 'bulbasaur' ? drawBulbasaur(x, o) : kind === 'charmander' ? drawCharmander(x, o) : drawSquirtle(x, o);
}
/** the soft contact shadow under one of them, for the surface's layer (under it). Shrinks and fades as it lifts. */
export function drawStarterShadow(x, kind, o = {}) {
  const spec = STARTERS[kind], s = o.s ?? 1, Ld = landState(o.land, { drop: o.drop ?? 170, air: o.air ?? 0.32 });
  if (Ld.hide) return;
  const sh = clamp(o.shrink ?? 0), g = 1 - smooth((sh - 0.1) / 0.6), up = Ld.lift / 170, k = (o.k ?? 1) * g * (1 - 0.6 * up) * (Ld.grow ?? 1) * (1 - 0.7 * Ld.white);
  if (k < 0.01) return;
  const r = spec.shadowR * s * (1 - 0.35 * up) * (Ld.lift > 0 ? 1 : Ld.sx);
  x.save(); x.translate(o.cx, o.cy + 3 * s); x.scale(1, o.flat ?? 0.3);
  const gr = x.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(45,25,30,${0.55 * k})`); gr.addColorStop(0.6, `rgba(45,25,30,${0.24 * k})`); gr.addColorStop(1, 'rgba(45,25,30,0)');
  x.fillStyle = gr; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore();
}
/** Charmander's flame light on the surface it stands on (a warm flickering pool, screen-blended; draw on the table's
 *  layer after the table) — pts = drawCharmander's return. */
export function flameLight(x, pts, o = {}) {
  if (!pts || pts.hidden || !pts.flame) return;
  const t = o.t ?? 0, k = (o.k ?? 1) * (1 - (pts.white ?? 0)) * (1 - (pts.red ?? 0)) * (0.88 + 0.08 * Math.sin(t * TAU * 4.3) + 0.05 * Math.sin(t * TAU * 7.9));
  const [fx, fy, fr] = pts.flame, gy = pts.ground[1], R = (o.r ?? 2.6) * fr;
  x.save(); x.globalCompositeOperation = 'screen';
  x.translate(lerp(fx, pts.ground[0], 0.35), gy); x.scale(1, o.flat ?? 0.32);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(255,170,80,${0.42 * k})`); g.addColorStop(0.5, `rgba(255,130,50,${0.16 * k})`); g.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore();
  return { x: fx, y: fy, r: R * 1.4, col: '#FF9A40', k: 0.7 * k };
}
/** a visible halo round the flame for an AIR / screen layer */
export function flameGlow(x, pts, o = {}) {
  if (!pts || pts.hidden || !pts.flame) return;
  const t = o.t ?? 0, [fx, fy, fr] = pts.flame, k = (o.k ?? 1) * (1 - (pts.white ?? 0)) * (0.9 + 0.1 * Math.sin(t * TAU * 5.3)), R = fr * 1.6;
  x.save(); x.globalCompositeOperation = 'screen';
  const g = x.createRadialGradient(fx, fy, 0, fx, fy, R); g.addColorStop(0, `rgba(255,200,110,${0.5 * k})`); g.addColorStop(0.4, `rgba(255,150,60,${0.2 * k})`); g.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = g; x.fillRect(fx - R, fy - R, R * 2, R * 2); x.restore();
}
/** the glow round a starter while it is still the white pop-in shape (screen layer): pts = a draw call's return */
export function drawPopGlow(x, pts, o = {}) {
  if (!pts || pts.hidden) return;
  const w = clamp(pts.white ?? 0); if (w < 0.02) return;
  const b = pts.box, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.8 * (o.k ?? 1) * Math.max(0.3, pts.g ?? 1);
  x.save(); x.globalCompositeOperation = 'screen';
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(255,252,240,${0.8 * w})`); g.addColorStop(0.45, `rgba(255,246,225,${0.42 * w})`); g.addColorStop(1, 'rgba(255,240,220,0)');
  x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.restore();
}
/** the white pop-in burst at the ball (u 0..1 over ~0.35 s) and the RED recall beam from the ball to the starter.
 *  Draw on an add / screen layer. from = the ball (frame px), to = the starter's middle. k 0..1 */
export function drawRecallBeam(x, from, to, k = 1, o = {}) {
  if (k < 0.01) return;
  const t = o.t ?? 0, col = o.col || [255, 70, 60], w = (o.w ?? 18) * (0.85 + 0.15 * Math.sin(t * TAU * 9));
  const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L, dx / L];
  x.save(); x.globalCompositeOperation = 'screen'; x.lineCap = 'round';
  for (const [ww, a] of [[w * 3.2, 0.22], [w * 1.6, 0.45], [w * 0.55, 1]]) {
    x.beginPath(); x.moveTo(from[0], from[1]);
    const wob = (i) => Math.sin(t * TAU * 6 + i * 2.3) * w * 0.25;
    x.bezierCurveTo(from[0] + dx * 0.33 + n[0] * wob(1), from[1] + dy * 0.33 + n[1] * wob(1), from[0] + dx * 0.66 + n[0] * wob(2), from[1] + dy * 0.66 + n[1] * wob(2), to[0], to[1]);
    x.strokeStyle = a === 1 ? `rgba(255,${200},${190},${k})` : `rgba(${col[0]},${col[1]},${col[2]},${a * k})`; x.lineWidth = ww * (VIEW.s || 1); x.stroke();
  }
  x.restore();
}
export function drawPopBurst(x, at, u, o = {}) {
  if (u <= 0 || u >= 1) return;
  const R = (o.r ?? 120) * (0.3 + 0.9 * Math.sqrt(u)), a = (1 - u) * (1 - u);
  x.save(); x.globalCompositeOperation = 'screen';
  const g = x.createRadialGradient(at[0], at[1], 0, at[0], at[1], R); g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); g.addColorStop(0.35, `rgba(255,250,235,${0.55 * a})`); g.addColorStop(1, 'rgba(255,240,220,0)');
  x.fillStyle = g; x.fillRect(at[0] - R, at[1] - R, R * 2, R * 2); x.restore();
}
/** the three side by side looking up (S17 'the starters blink at it'). at = { bulbasaur: [x, y], charmander, squirtle }
 *  (ground points, frame px; or an array in STARTER_KINDS order), s (number or per kind), t, lookAt, pose ('lineup').
 *  Default layout LEFT to right: Charmander (faces right: its tail + flame on the open outer side), Bulbasaur in the
 *  middle (nearly front), Squirtle (faces left). Drawn Charmander, Squirtle, then Bulbasaur (the middle one, nearest).
 *  Returns { bulbasaur, charmander, squirtle } point sets. */
export const LINEUP_LOOK = { bulbasaur: { facing: 1, turn: 0.1 }, charmander: { facing: 1, turn: 0.3 }, squirtle: { facing: -1, turn: 0.3 } };
export function drawLineup(x, o = {}) {
  const t = o.t ?? 0, def = { charmander: [300, 1200], bulbasaur: [540, 1206], squirtle: [780, 1200] };
  const atOf = (k, i) => (Array.isArray(o.at) ? o.at[i] : (o.at && o.at[k]) || def[k]);
  const sOf = (k, i) => (typeof o.s === 'number' ? o.s : Array.isArray(o.s) ? o.s[i] : (o.s && o.s[k]) ?? 1);
  const common = { t, lookAt: o.lookAt, rim: o.rim, rimCol: o.rimCol, rimDir: o.rimDir, lit: o.lit, pose: o.pose || 'lineup', blinkAuto: o.blinkAuto };
  const out = {};
  for (const k of o.order || ['charmander', 'squirtle', 'bulbasaur']) {
    const i = STARTER_KINDS.indexOf(k), [gx, gy] = atOf(k, i);
    out[k] = drawStarter(x, k, { ...common, cx: gx, cy: gy, s: sOf(k, i), ...LINEUP_LOOK[k], seed: i * 5, ...(o.each ? o.each[k] : {}) });
  }
  return out;
}
