// The Trainer Card maker (4 Dec 2026). A soft lock (this month's code from the subscriber channel), then name + starter
// + size, a live preview, and a saved PNG. The name never leaves the phone: the card is drawn here, in the browser.
// Umami (links.js) counts only "trainer-card-save" with the starter and size, never the name.
import { drawCard, drawThumb, SIZES, KINDS } from './render.js';

// SHA-256 of this month's code (upper case, letters and digits only). To change the code: hash the new one and
// replace the line. Old codes stop working the moment their line is gone.
const CODES = [
  'b6d0091c8ad6bee26dad00228c96fd4f7839c6a6e901f055fae73c96178628cb', // December 2026
];
const KEY = 'yta.card.open';

const $ = (s) => document.querySelector(s);
const norm = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const opened = () => { try { return CODES.includes(localStorage.getItem(KEY)); } catch { return false; } };

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const now = new Date(), SINCE = `${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const state = { name: '', kind: 'charmander', size: 'story' };
let fontsReady = false;

// ------------------------------------------------------------------------------------------------ lock
function showMaker() {
  $('#lock').hidden = true; $('#maker').hidden = false;
  start();
}
$('#lock-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#lock-msg'), code = norm($('#code').value);
  if (!code) { msg.textContent = 'Type the code first.'; return; }
  let h = '';
  try { h = await sha(code); } catch { msg.textContent = 'This browser can’t check the code. Open the page in Safari or Chrome.'; return; }
  if (CODES.includes(h)) {
    try { localStorage.setItem(KEY, h); } catch { /* private window: asks again next time */ }
    msg.textContent = '';
    showMaker();
  } else {
    msg.textContent = 'That code didn’t work. Check this month’s code in the subscriber channel.';
    $('#code').select();
  }
});

// ------------------------------------------------------------------------------------------------ maker
const live = $('#live'), lx = live.getContext('2d');
function sizeLive() {
  const [W, H] = SIZES[state.size];
  const dpr = Math.min(2, window.devicePixelRatio || 1), cssW = live.clientWidth || 320;
  const px = Math.round(cssW * dpr), scale = px / W;
  live.width = px; live.height = Math.round(H * scale);
  live.dataset.scale = scale;
  live.style.aspectRatio = `${W} / ${H}`;
}
function paint(t) {
  if (!fontsReady) return;
  drawCard(lx, { size: state.size, name: state.name, kind: state.kind, since: SINCE, t, scale: +live.dataset.scale });
}
let raf = 0, t0 = 0;
function loop(ts) {
  if (!t0) t0 = ts;
  paint((ts - t0) / 1000);
  raf = requestAnimationFrame(loop);
}
function restart() {
  cancelAnimationFrame(raf); t0 = 0;
  if (reduce.matches || document.hidden) paint(0); else raf = requestAnimationFrame(loop);
}

function thumbs() {
  document.querySelectorAll('.pick canvas').forEach((c) => {
    const s = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1)) || 160;
    c.width = c.height = s;
    drawThumb(c.getContext('2d'), c.dataset.kind, s);
  });
}

async function start() {
  try {
    await Promise.all([document.fonts.load('700 100px "Oswald"'), document.fonts.load('600 100px "Oswald"'), document.fonts.load('500 30px "Satoshi"')]);
  } catch { /* the fallback faces still draw */ }
  fontsReady = true;
  sizeLive(); thumbs(); restart();
}

const nameIn = $('#tname');
nameIn.addEventListener('input', () => {
  // letters (any language), digits, spaces and . - ' only; 12 characters, like a trainer name
  const clean = nameIn.value.replace(/[^\p{L}\p{N} .'\-]/gu, '').replace(/\s{2,}/g, ' ').slice(0, 12);
  if (clean !== nameIn.value) nameIn.value = clean;
  state.name = clean;
  $('#save').disabled = !clean.trim();
  if (reduce.matches) paint(0);
});
document.querySelectorAll('input[name="starter"]').forEach((r) => r.addEventListener('change', () => { state.kind = r.value; if (reduce.matches) paint(0); }));
document.querySelectorAll('input[name="size"]').forEach((r) => r.addEventListener('change', () => { state.size = r.value; sizeLive(); restart(); }));
window.addEventListener('resize', () => { if (!$('#maker').hidden) { sizeLive(); thumbs(); restart(); } });
document.addEventListener('visibilitychange', () => { if (!$('#maker').hidden) restart(); });
reduce.addEventListener?.('change', restart);

// ------------------------------------------------------------------------------------------------ save
function cardBlob() {
  const [W, H] = SIZES[state.size], c = document.createElement('canvas');
  c.width = W; c.height = H;
  drawCard(c.getContext('2d'), { size: state.size, name: state.name, kind: state.kind, since: SINCE, still: true });
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
$('#save').addEventListener('click', async () => {
  const btn = $('#save'), done = $('#done');
  if (!state.name.trim()) return;
  btn.disabled = true;
  const blob = await cardBlob();
  btn.disabled = false;
  if (!blob) { done.textContent = 'The card couldn’t be made in this browser. Try Safari or Chrome.'; return; }
  const file = new File([blob], `trainer-card-${state.kind}-${state.size}.png`, { type: 'image/png' });
  if (window.arcCount) window.arcCount('trainer-card-save', { starter: state.kind, size: state.size });
  // phones: the share sheet (Save Image, or straight into an Instagram Story)
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file] }); done.textContent = 'Saved. Share it in your Story and tag @yourtrainerarc.'; return; }
    catch (err) { if (err && err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  done.textContent = 'Saved to your downloads. Share it in your Story and tag @yourtrainerarc.';
});

// open straight away on a phone that already used this month's code
if (opened()) showMaker(); else $('#lock').hidden = false;
export { KINDS };
