// Homepage countdown and price switch (1 Dec 2026, redesign). Times are fixed in UTC on the timer element, so every
// visitor sees the same moment. Before the opening it counts to the opening; during founders' week it counts to the end
// of the founders' price; after that the timer hides and every [data-founders] price swaps to its [data-after] price
// by itself, so the page never shows an expired deal. For testing, ?preview_time=2026-12-09T00:00:00Z pretends a time.
(() => {
  const box = document.querySelector('.cf-timer');
  const ends = Date.parse(box?.dataset.ends || '2026-12-08T14:00:00Z');
  const launch = Date.parse(box?.dataset.launch || '2026-12-01T14:00:00Z');
  const fake = Date.parse(new URLSearchParams(location.search).get('preview_time') || '');
  const offset = Number.isNaN(fake) ? 0 : fake - Date.now();
  const clock = () => Date.now() + offset;
  const label = box?.querySelector('.cf-timer-l'), main = document.querySelector('.cf-main');
  const u = (k) => box?.querySelector(`[data-u="${k}"]`);
  const pad = (n) => String(n).padStart(2, '0');
  const swapPrices = (after) => {
    document.querySelectorAll('[data-founders]').forEach((el) => { el.hidden = after; });
    document.querySelectorAll('[data-after]').forEach((el) => { el.hidden = !after; });
  };
  let mode = '';
  let timer = 0;
  function tick() {
    const now = clock();
    const next = now < launch ? 'pre' : now < ends ? 'open' : 'done';
    if (next !== mode) {
      mode = next;
      swapPrices(mode === 'done');
      // before the opening the course page isn't live yet: every course link on the page goes to the waitlist
      document.querySelectorAll('.cf-go').forEach((a) => { a.href = mode === 'pre' ? 'lessons.html#join' : 'course.html'; });
      if (label) {
        if (mode === 'pre') label.textContent = box.classList.contains('pick-timer') ? 'The course opens in' : 'Opens in';
        if (mode === 'open') label.textContent = box.classList.contains('pick-timer') ? 'Founders’ price ends in' : 'Open now · founders’ price ends in';
      }
      if (main) {
        main.textContent = mode === 'pre' ? 'Get the link first' : 'See the course';
        main.href = mode === 'pre' ? 'lessons.html#join' : 'course.html';
      }
      if (mode === 'done') { if (box) box.hidden = true; clearInterval(timer); return; }
    }
    if (!box) return;
    const target = mode === 'pre' ? launch : ends;
    let s = Math.max(0, Math.floor((target - now) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    u('d').textContent = d; u('h').textContent = pad(h); u('m').textContent = pad(m); u('s').textContent = pad(s);
    u('d').parentElement.classList.toggle('no-days', d === 0);
  }
  tick();
  if (mode !== 'done') timer = setInterval(tick, 1000);
})();
