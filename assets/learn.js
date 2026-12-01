/* Watch-online page for the course (1 Dec 2026). Signs in with the buyer's Polar "Watch online key", plays each lesson
   from the private store, shows its guide, and remembers where each lesson was left (this device + synced).
   Saved on this device: the key and the 7-day pass (to stay signed in), and the progress. Nothing else. */
const API = 'https://arclab-learn.arclabstudios.workers.dev';
const LESSONS = [
  [0, 'Start here: how the course works', '2:08'],
  [1, 'Claude in 10 minutes', '4:22'], [2, 'Set up Claude Code, no coding', '4:27'], [3, 'Find a series idea people come back for', '4:37'],
  [4, 'Script an episode that ends on a vote', '4:42'], [5, 'Characters, voices and a look that stays the same', '4:38'],
  [6, 'From script to finished video', '4:37'], [7, 'Covers, captions and posting', '4:37'], [8, 'Grow it: votes, messages and a first product', '4:41'],
  [9, 'The first second', '4:32'], [10, 'One reel goes big, then repeat it', '4:36'], [11, 'Keep them for Part 2', '4:45'],
  [12, 'A profile that turns viewers into followers', '4:40'], [13, 'Comments into messages, safely', '4:34'], [14, 'Stories that sell', '4:41'],
  [15, 'Read your numbers like we do', '4:35'], [16, 'Brand deals', '4:33'], [17, 'Claude as your whole team', '4:46'],
];
const STORE = 'arclab.learn.v1';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
  const save = (s) => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* storage blocked: works for this visit */ } };
  let st = load();                      // { key, pass, passUntil, prog: { lessons: { '01': { t, d } }, last } }
  st.prog = st.prog || { lessons: {}, last: '00' };
  st.prog.lessons = st.prog.lessons || {};

  const inSec = $('.lr-in'), app = $('.lr-app'), form = $('.lr-form'), err = $('.lr-err'), out = $('.lr-out');
  const vid = $('.lr-vid'), list = $('.lr-list');
  let cur = null, dirty = false;
  // phones: the lesson list folds away under the video; on a wide screen it's always open beside it
  const narrow = matchMedia('(max-width: 919px)');
  const fitList = () => { $('.lr-pick').open = !narrow.matches; };
  fitList(); narrow.addEventListener('change', fitList);
  $('.lr-pick > summary').addEventListener('click', (e) => { if (!narrow.matches) e.preventDefault(); });

  // ---- sign in: an account (learn-auth.js), then a lesson pass from our backend ----
  const WHY = {
    format: 'That doesn\'t look like a key. It starts with ARCLAB-.',
    unknown: 'We couldn\'t find that key. Copy it again from your Polar order page.',
    revoked: 'This key no longer works (the order was refunded or cancelled). Email contact@arclabstudios.com if that\'s a mistake.',
    taken: 'This key is already linked to another account. Sign in with that account, or email contact@arclabstudios.com.',
    haskey: 'This account already has a course key linked. Sign out and try the account you used before.',
    polar: 'Our shop didn\'t answer. Try again in a minute.', signin: 'Your sign-in ran out. Sign in again.',
    slow: 'Too many tries in a row. Wait a minute and try again.', busy: 'We\'re busy for a moment. Try again in a minute.',
  };
  const err2 = $('.lr-err2');
  const showStep = (which) => {
    inSec.hidden = false; app.hidden = true;
    $('.lr-signin').hidden = which !== 'signin'; $('.lr-link').hidden = which !== 'link';
    out.hidden = which === 'signin';
    if (which === 'link') $('.lr-who').textContent = `Signed in as ${window.arcAuth ? window.arcAuth.who() : ''}.`;
  };
  async function call(path, body) {
    const r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false }));
  }
  function keep(j) { st.pass = j.pass; st.passUntil = Date.now() + (j.hours || 6) * 36e5 - 30 * 6e4; save(st); }
  async function session() {
    const idToken = window.arcAuth && await window.arcAuth.token();
    if (!idToken) return 'out';
    try {
      const j = await call('/session', { idToken });
      if (j.ok) { keep(j); return 'ok'; }
      if (j.why === 'nokey') return 'nokey';
      err.textContent = WHY[j.why] || 'Something went wrong. Try again in a minute.';
      return 'err';
    } catch { err.textContent = 'No connection. Check your internet and try again.'; return 'err'; }
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = $('#lr-key').value.trim();
    if (!key) return;
    err2.textContent = 'Checking your key…';
    try {
      const j = await call('/link', { idToken: await window.arcAuth.token(true), key });
      if (!j.ok) { err2.textContent = WHY[j.why] || 'Something went wrong. Try again in a minute.'; return; }
      keep(j); err2.textContent = ''; open();
    } catch { err2.textContent = 'No connection. Check your internet and try again.'; }
  });
  out.addEventListener('click', async () => {
    await flush(); st = { prog: { lessons: {}, last: '01' } }; save(st);
    try { await window.arcAuth.out(); } catch { /* already out */ }
    location.reload();
  });
  const auth = () => ({ Authorization: `Bearer ${st.pass}` });
  async function ensurePass() {
    if (st.pass && st.passUntil > Date.now()) return true;
    return (await session()) === 'ok';
  }

  // ---- progress (this device first, then the synced copy) ----
  async function pull() {
    try {
      const r = await fetch(`${API}/progress`, { headers: auth() });
      const j = await r.json();
      const remote = (j && j.progress) || {};
      if (remote.at && (!st.prog.at || remote.at > st.prog.at)) { st.prog = { lessons: {}, last: '01', ...remote }; save(st); }
    } catch { /* offline: keep this device's */ }
  }
  async function flush() {
    if (!dirty || !st.pass) return;
    dirty = false;
    try { await fetch(`${API}/progress`, { method: 'PUT', headers: { ...auth(), 'Content-Type': 'application/json' }, body: JSON.stringify(st.prog), keepalive: true }); } catch { dirty = true; }
  }
  setInterval(flush, 60000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  function mark(n, patch) {
    const k = pad(n);
    st.prog.lessons[k] = { ...(st.prog.lessons[k] || {}), ...patch };
    st.prog.at = Date.now(); save(st); dirty = true;
  }

  // ---- the list ----
  function drawList() {
    list.innerHTML = '';
    let done = 0;
    LESSONS.forEach(([n, title, len]) => {
      if (n === 1 || n === 9) {
        const sep = document.createElement('li'); sep.className = 'lr-sep';
        sep.textContent = n === 1 ? 'Part 1 · Make it' : 'Part 2 · Grow it on Instagram'; list.append(sep);
      }
      const p = st.prog.lessons[pad(n)] || {};
      if (p.d && n > 0) done++;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lr-row' + (p.d ? ' is-done' : '') + (cur === n ? ' is-cur' : '');
      b.dataset.n = n;
      if (cur === n) b.setAttribute('aria-current', 'true');
      const sec = toSec(len);
      const pct = p.d ? 100 : Math.min(99, Math.round(((p.t || 0) / sec) * 100));
      b.innerHTML = `<i class="lr-n">${p.d ? '✓' : pad(n)}</i><span class="lr-t"></span><span class="lr-len">${len}</span><span class="lr-p"><i></i></span>`;
      b.querySelector('.lr-t').textContent = title;
      b.querySelector('.lr-p i').style.width = `${pct}%`;
      b.addEventListener('click', () => { if (narrow.matches) $('.lr-pick').open = false; show(n, true); });
      li.append(b); list.append(li);
    });
    $('.lr-count').textContent = `${done} of 17 done`;
    $('.lr-bar i').style.width = `${Math.round((done / 17) * 100)}%`;
  }
  const toSec = (s) => { const [m, x] = s.split(':').map(Number); return m * 60 + x; };

  // ---- one lesson ----
  async function show(n, play) {
    flush();
    cur = n; st.prog.last = pad(n); st.prog.at = Date.now(); save(st); dirty = true;
    const [, title] = LESSONS.find((l) => l[0] === n);
    $('.lr-kick').textContent = n === 0 ? 'Start here · watch this first' : `Lesson ${n} of 17 · ${n <= 8 ? 'Part 1: Make it' : 'Part 2: Grow it on Instagram'}`;
    $('.lr-title').textContent = title;
    document.title = n === 0 ? 'Start here | Make it, grow it' : `Lesson ${n}: ${title} | Make it, grow it`;
    const p = st.prog.lessons[pad(n)] || {};
    $('.lr-done').textContent = p.d ? 'Done ✓' : 'Mark as done';
    $('.lr-done').classList.toggle('is-on', !!p.d);
    $('.lr-next').hidden = n === 17;
    if (!(await ensurePass())) { signedOut(); return; }
    vid.src = `${API}/v/${pad(n)}.mp4?t=${encodeURIComponent(st.pass)}`;
    const resume = p.t && !p.d && p.t > 5 ? p.t - 3 : 0;
    vid.addEventListener('loadedmetadata', () => { if (resume) vid.currentTime = resume; if (play) vid.play().catch(() => {}); }, { once: true });
    $('.lr-pdf a').href = `${API}/g/${pad(n)}.pdf?t=${encodeURIComponent(st.pass)}`;
    $('.lr-pdf a').textContent = n === 0 ? 'Open the Start here guide (PDF)' : 'Open the guide as a PDF';
    drawList();
    loadGuide(n);
    if (play) $('.lr-player').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  async function loadGuide(n) {
    const box = $('.lr-guide');
    if (n === 0) {
      box.innerHTML = '<h2>Before you start</h2><p>This short video shows how the course works: each lesson is a video, a guide under it and one task with prompts to copy. Go in order, Part 1 then Part 2.</p><p>The <b>Start here guide</b> below lists what you need for each lesson and the files you\'ll have by the end. When you\'re ready, press <b>Next lesson</b>.</p>';
      return;
    }
    box.innerHTML = '<p class="fine">Loading the guide…</p>';
    try {
      const r = await fetch(`${API}/g/${pad(n)}.html`, { headers: auth() });
      if (!r.ok) throw new Error(r.status);
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      doc.querySelectorAll('script, style, link, meta, iframe, object, embed, header.hero, .hero').forEach((e) => e.remove());
      doc.querySelectorAll('*').forEach((e) => [...e.attributes].forEach((a) => { if (/^on/i.test(a.name)) e.removeAttribute(a.name); }));
      doc.querySelectorAll('a[href]').forEach((a) => { if (!/^https:\/\//.test(a.getAttribute('href'))) a.removeAttribute('href'); else { a.target = '_blank'; a.rel = 'noopener'; } });
      const main = doc.querySelector('main') || doc.body;
      if (cur !== n) return;
      box.innerHTML = '';
      box.append(...[...main.childNodes].map((x) => document.importNode(x, true)));
      box.querySelectorAll('pre').forEach((pre) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pill pill-line lr-copy'; b.textContent = 'Copy prompt';
        b.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(pre.innerText); b.textContent = 'Copied'; }
          catch { const r2 = document.createRange(); r2.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r2); b.textContent = 'Selected: press Ctrl+C'; }
          setTimeout(() => { b.textContent = 'Copy prompt'; }, 2200);
        });
        pre.after(b);
      });
    } catch { if (cur === n) box.innerHTML = '<p>The guide didn\'t load. Use the PDF link below, or refresh the page.</p>'; }
  }

  // ---- player events ----
  let lastSave = 0;
  vid.addEventListener('timeupdate', () => {
    if (!cur || Date.now() - lastSave < 4000) return;
    lastSave = Date.now();
    mark(cur, { t: Math.floor(vid.currentTime) });
    if (vid.duration && vid.currentTime / vid.duration > 0.95 && !(st.prog.lessons[pad(cur)] || {}).d) { mark(cur, { d: 1 }); drawList(); }
  });
  vid.addEventListener('playing', () => { delete vid.dataset.retried; });
  vid.addEventListener('pause', () => { if (cur) { mark(cur, { t: Math.floor(vid.currentTime) }); flush(); } });
  vid.addEventListener('ended', () => { if (cur) { mark(cur, { d: 1, t: 0 }); drawList(); $('.lr-done').textContent = 'Done ✓'; flush(); } });
  vid.addEventListener('error', async () => {
    // an expired pass: get a fresh one once, then retry from the same second
    if (!cur || vid.dataset.retried) return;
    vid.dataset.retried = '1';
    st.passUntil = 0;
    if (await ensurePass()) { const t = vid.currentTime; await show(cur, false); vid.currentTime = t; }
  });
  $('.lr-done').addEventListener('click', () => {
    const on = !(st.prog.lessons[pad(cur)] || {}).d;
    mark(cur, { d: on ? 1 : 0 });
    $('.lr-done').textContent = on ? 'Done ✓' : 'Mark as done';
    $('.lr-done').classList.toggle('is-on', on);
    drawList(); flush();
  });
  $('.lr-next').addEventListener('click', () => { if (cur < 17) show(cur + 1, true); });

  // ---- start ----
  function signedOut() { showStep('signin'); }
  let opened = false;
  async function open() {
    if (opened) return;
    opened = true;
    inSec.hidden = true; app.hidden = false; out.hidden = false;
    $('.lr-start').href = `${API}/g/00.pdf?t=${encodeURIComponent(st.pass)}`;
    await pull();
    const lastN = parseInt(st.prog.last ?? '00', 10);
    const first = Number.isNaN(lastN) ? 0 : Math.min(17, Math.max(0, lastN));
    show(first, false);
  }
  // learn-auth.js says whether someone is signed in (on load, and after each sign-in or sign-out)
  document.addEventListener('arc-auth', async (e) => {
    if (!e.detail.signedIn) { opened = false; signedOut(); return; }
    if (st.pass && st.passUntil > Date.now()) { open(); return; }
    err.textContent = 'Opening your lessons…';
    const r = await session();
    if (r === 'ok') { err.textContent = ''; open(); } else if (r === 'nokey') { err.textContent = ''; showStep('link'); } else if (r === 'out') signedOut();
  });
})();
