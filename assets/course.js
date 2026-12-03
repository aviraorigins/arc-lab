/* Course page: the price gate and the lesson browser. Without this file the page still lists every lesson with its summary. */

// The course's Polar checkout link ("Course: public", made at launch). Empty: the price block, the lesson dates and the
// founders' question stay hidden and nothing can be bought here. Filled in: they show and the buy button goes to Polar,
// carrying the visit's link tags. ?course=preview shows the hidden blocks on our own previews, with no working link.
// Founder, 1 Dec 2026 20:00: the course includes the Series Skill, so it sells the "Skill + Course" product ($89, $59
// with FOUNDERS until 8 Dec 14:00 UTC). The old course-only link (polar_cl_Z9REUduc9SSzLt11l6YPCM78R99KFIDkEV17w18i2zp) is retired.
const COURSE_CHECKOUT = 'https://buy.polar.sh/polar_cl_bJA8rHp7FFNy4kJwKYfYpkvIaHofVKk7mrfa90YxGUI';
const BUNDLE_CHECKOUT = 'https://buy.polar.sh/polar_cl_bJA8rHp7FFNy4kJwKYfYpkvIaHofVKk7mrfa90YxGUI';
// The course alone for people who already own the Series Skill (3 Dec 2026, "your $24 counts"): $65, $35 with FOUNDERS.
const OWNER_CHECKOUT = 'https://buy.polar.sh/polar_cl_4KvUpIyG1fLhdrAHlDMtDRvxlwZSZBjraODIn1yG3fi';

(() => {
  const preview = new URLSearchParams(location.search).get('course') === 'preview';
  const on = Boolean(COURSE_CHECKOUT) || preview;
  document.querySelectorAll('[data-has-link="course"]').forEach((el) => { el.hidden = !on; });
  document.querySelectorAll('[data-no-link="course"]').forEach((el) => { el.hidden = on; });
  const wire = (key, url, event) => document.querySelectorAll(`a[data-buy="${key}"]`).forEach((a) => {
    if (!url) return;
    a.href = window.arcTags ? window.arcTags.withTags(url, a.dataset.place) : url;
    a.addEventListener('click', () => { if (window.arcCount) window.arcCount(event, { place: a.dataset.place || '' }); });
  });
  wire('course', COURSE_CHECKOUT, 'buy-course');
  wire('bundle', BUNDLE_CHECKOUT, 'buy-bundle');
  wire('owner', OWNER_CHECKOUT, 'buy-owner');
})();

(() => {
  const lb = document.querySelector('.lb');
  if (!lb) return;
  const rows = [...lb.querySelectorAll('.lb-row')];
  const stage = lb.querySelector('.lb-stage');
  const body = lb.querySelector('.lb-body');
  const vid = stage.querySelector('.lb-vid');
  const $ = (s) => stage.querySelector(s);
  const narrow = matchMedia('(max-width: 919px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let cur = null;

  lb.classList.add('js');
  stage.hidden = false;

  function visible() { return rows.filter((r) => !r.closest('.lb-item').hidden); }

  function place() {
    if (narrow.matches && cur) cur.closest('.lb-item').after(stage);
    else if (stage.parentElement !== body) body.append(stage);
  }

  function show(row, opts = {}) {
    if (!row) return;
    cur = row;
    rows.forEach((r) => r.setAttribute('aria-pressed', String(r === row)));
    const d = row.dataset, n = +d.n, part = n <= 8 ? 'Part 1 · Make it' : 'Part 2 · Grow it on Instagram';
    $('.lb-kick').textContent = `Lesson ${n} of 17 · ${part} · ${d.len} video`;
    $('.lb-h').textContent = row.querySelector('.lb-t').textContent;
    $('.lb-p').textContent = row.querySelector('.lb-sum').textContent;
    $('.lb-s b').innerHTML = row.querySelector('.lb-save').innerHTML;
    $('.lb-reel').textContent = d.reel;
    stage.querySelectorAll('.lb-frames img').forEach((img, i) => {
      img.src = `assets/course/${d.k}-${i + 1}.webp`;
      img.alt = `A frame from Lesson ${n}'s video`;
    });
    vid.pause();
    vid.poster = `assets/course/${d.k}-p.webp`;
    vid.src = `assets/course/${d.k}.mp4`;
    vid.setAttribute('aria-label', `Free preview of Lesson ${n}`);
    const list = visible(), i = list.indexOf(row);
    $('.lb-prev').disabled = i <= 0;
    $('.lb-next').disabled = i >= list.length - 1;
    place();
    if (opts.play && !still.matches) vid.play().catch(() => {});
    if (opts.scroll && narrow.matches) stage.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'nearest' });
    if (opts.hash) history.replaceState(null, '', `#lesson-${n}`);
  }

  rows.forEach((r) => r.addEventListener('click', () => show(r, { play: true, scroll: true, hash: true })));
  $('.lb-prev').addEventListener('click', () => { const l = visible(); show(l[l.indexOf(cur) - 1], { play: true, hash: true }); });
  $('.lb-next').addEventListener('click', () => { const l = visible(); show(l[l.indexOf(cur) + 1], { play: true, hash: true }); });

  lb.querySelectorAll('.lb-tab').forEach((tab) => tab.addEventListener('click', () => {
    const want = tab.dataset.show;
    lb.querySelectorAll('.lb-tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
    lb.querySelectorAll('.lb-item, .lb-sep').forEach((el) => { el.hidden = want !== 'all' && el.dataset.part !== want; });
    if (cur && cur.closest('.lb-item').hidden) show(visible()[0]);
    else show(cur);
  }));

  // arrow keys move through the list
  lb.querySelector('.lb-list').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const l = visible(), i = l.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = l[Math.max(0, Math.min(l.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    next.focus(); show(next);
  });

  narrow.addEventListener('change', place);
  addEventListener('hashchange', () => {
    const h = location.hash.match(/^#lesson-(\d+)$/);
    if (h && rows[+h[1] - 1]) { show(rows[+h[1] - 1]); (narrow.matches ? cur : lb).scrollIntoView({ block: 'start' }); }
  });
  const m = location.hash.match(/^#lesson-(\d+)$/);
  show(rows[m ? Math.min(17, Math.max(1, +m[1])) - 1 : 0]);
  if (m) requestAnimationFrame(() => (narrow.matches ? cur : lb).scrollIntoView({ block: 'start' }));
})();
