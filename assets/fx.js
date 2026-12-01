// Arc Lab site v6, the motion layer (16 Nov 2026). Loads after site.js on every page and only adds polish: headlines
// that rise word by word, numbers that count up, lists that arrive one item at a time, a reading-progress line in
// the vote colours, a top bar that tucks away while you read, a soft light that follows the pointer, a phone that
// tilts toward it, buttons that lean toward the pointer, confetti when you vote, the "How it works" steps lighting
// up in time with the skill's run, and a big Arc Lab wordmark in the footer. Nothing here is needed to read or buy:
// with reduced motion (or without this file) every word and button is still there and still works.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mk = (cls, tag = 'span') => { const e = document.createElement(tag); e.className = cls; return e; };
  root.classList.add('fx');
  if (reduce) root.classList.add('fx-still');

  // ---------- the price in the visitor's own currency ----------
  // Polar's checkout picks the currency from where the buyer connects; we can't see that, so we read the device's time
  // zone (no outside service, nothing sent anywhere) and show the matching Polar price. Prices as set in Polar on
  // 16 Nov 2026 (India ₹1,499 and Brazil R$99 from 16 Nov); if they change in Polar, change them here too.
  // `was` = $24 converted at mid-Nov 2026 rates (₹85, R$5.6, MX$18, Rp17,300, ₱62.9), rounded down; only where the local price is 25%+ under $24. ?cur=inr (etc.) previews one.
  const PRICES = {
    usd: { p: '$24', note: '' },
    inr: { p: '₹1,499', was: '₹2,000', note: 'Price for India, GST included. Pay by UPI or card.' },
    eur: { p: '€22', note: 'Price for the euro area.' },
    gbp: { p: '£18', note: 'Price for the UK.' },
    cad: { p: 'C$33', note: 'Price for Canada.' },
    aud: { p: 'A$34', note: 'Price for Australia.' },
    brl: { p: 'R$99', was: 'R$130', note: 'Price for Brazil.' },
    mxn: { p: 'MX$279', was: 'MX$430', note: 'Price for Mexico.' },
    idr: { p: 'Rp269,000', was: 'Rp410,000', note: 'Price for Indonesia.' },
    php: { p: '₱949', was: '₱1,500', note: 'Price for the Philippines.' },
  };
  const curFor = (tz) => {
    if (/^Asia\/(Kolkata|Calcutta)$/.test(tz)) return 'inr';
    if (/^Europe\/(London|Belfast|Guernsey|Jersey|Isle_of_Man)$/.test(tz)) return 'gbp';
    if (/^(Europe\/(Amsterdam|Andorra|Athens|Berlin|Bratislava|Brussels|Busingen|Dublin|Helsinki|Lisbon|Luxembourg|Madrid|Malta|Monaco|Paris|Riga|Rome|Ljubljana|San_Marino|Tallinn|Vatican|Vienna|Vilnius|Zagreb|Nicosia|Mariehamn)|Asia\/(Nicosia|Famagusta)|Atlantic\/(Canary|Madeira|Azores)|Africa\/Ceuta)$/.test(tz)) return 'eur';
    if (/^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Yellowknife|Thunder_Bay|Nipigon|Rainy_River|Atikokan|Blanc-Sablon|Coral_Harbour)$|^Canada\//.test(tz)) return 'cad';
    if (/^Australia\//.test(tz)) return 'aud';
    if (/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Maceio|Belem|Araguaina|Santarem|Manaus|Boa_Vista|Porto_Velho|Cuiaba|Campo_Grande|Rio_Branco|Eirunepe|Noronha)$|^Brazil\//.test(tz)) return 'brl';
    if (/^America\/(Mexico_City|Cancun|Merida|Monterrey|Matamoros|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Tijuana)$|^Mexico\//.test(tz)) return 'mxn';
    if (/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/.test(tz)) return 'idr';
    if (/^Asia\/Manila$/.test(tz)) return 'php';
    return 'usd';
  };
  // Black Friday (site.js sets data-sale="bf" only between 27 Nov 00:00 and 30 Nov 23:59 IST): 30% off each price above
  const SALE_P = { usd: '$16.80', inr: '₹1,049.30', eur: '€15.40', gbp: '£12.60', cad: 'C$23.10', aud: 'A$23.80',
    brl: 'R$69.30', mxn: 'MX$195.30', idr: 'Rp188,300', php: '₱664.30' };
  const SALE_ENDS = '2026-11-30T18:29:00Z';
  let cur = 'usd';
  try { cur = curFor(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { /* stays usd */ }
  const asked = new URLSearchParams(location.search).get('cur');
  if (asked && PRICES[asked]) cur = asked;
  if (root.dataset.sale === 'bf') {
    if (cur !== 'usd') root.dataset.cur = cur;
    $$('[data-price]').forEach((el) => {
      el.textContent = SALE_P[cur];
      if (el.closest('.sticky-cta')) return;
      const s = document.createElement('s');
      s.className = 'was';
      s.textContent = PRICES[cur].p;
      s.title = 'Our normal price';
      s.setAttribute('aria-label', `Normal price ${PRICES[cur].p}`);
      el.before(s);
    });
    const end = new Date(SALE_ENDS).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    $$('[data-sale-end]').forEach((el) => { el.textContent = `${end}, your time`; });
    $$('[data-sale]').forEach((el) => { el.hidden = false; });
    if (cur !== 'usd') $$('[data-price-note]').forEach((el) => {
      el.textContent = `${PRICES[cur].note} Checkout confirms the final price for where you're connecting from.`;
      el.hidden = false;
    });
  } else if (cur !== 'usd') {
    root.dataset.cur = cur;
    $$('[data-price]').forEach((el) => {
      el.textContent = PRICES[cur].p;
      // where the local price is well under $24, show $24 in their currency struck through, just before it
      // (rounded DOWN from the rate, so the gap is never overstated; skipped in the small sticky button)
      if (PRICES[cur].was && !el.closest('.sticky-cta')) {
        const s = document.createElement('s');
        s.className = 'was';
        s.textContent = PRICES[cur].was;
        s.title = 'Our standard price, $24, in your currency';
        s.setAttribute('aria-label', `Standard price ${PRICES[cur].was}`);
        el.before(s);
      }
    });
    $$('[data-price-note]').forEach((el) => {
      el.textContent = `${PRICES[cur].note} Checkout confirms the final price for where you're connecting from.`;
      el.hidden = false;
    });
  }

  // ---------- the course and the bundle in the same currency (1 Dec 2026) ----------
  // Founder: "keep regional pricing", and never mix currencies on one page. Read from Polar on 1 Dec 2026: course and
  // bundle prices per currency, and the FOUNDERS code's fixed amount off in each (until 8 Dec 14:00 UTC). If a price
  // changes in Polar, change it here too. [symbol, course, course with FOUNDERS, bundle, bundle with FOUNDERS, skill, off]
  const REGION = {
    usd: ['$', 79, 49, 89, 59, 24, 30], eur: ['€', 72, 45, 81, 54, 22, 27], gbp: ['£', 59, 37, 66, 44, 18, 22],
    cad: ['C$', 112, 69, 125, 82, 33, 43], aud: ['A$', 112, 70, 125, 83, 34, 42], inr: ['₹', 4999, 3699, 5499, 4199, 1499, 1300],
    brl: ['R$', 269, 165, 292, 188, 99, 104], mxn: ['MX$', 919, 579, 949, 609, 279, 340],
    idr: ['Rp', 899000, 549000, 1149000, 799000, 269000, 350000], php: ['₱', 3149, 1949, 3299, 2099, 949, 1200],
  };
  if (cur !== 'usd' && REGION[cur]) {
    const [sym, cr, cf, br, bf, sk, off] = REGION[cur];
    const val = { 'c.r': cr, 'c.f': cf, 'b.r': br, 'b.f': bf, s: sk, off, 'two.r': cr + sk, 'two.f': cf + sk, save: cr + sk - br };
    $$('[data-p]').forEach((el) => { const v = val[el.dataset.p]; if (v != null) el.textContent = sym + v.toLocaleString('en-US'); });
    $$('[data-cur-line]').forEach((el) => { el.textContent = PRICES[cur].note.replace(/^Price for/, 'Prices for'); });
  }

  // run fn once, the first time each element comes on screen
  const onView = (els, fn, margin = '0px 0px -10% 0px', threshold = 0.12) => {
    if (!els.length) return;
    if (!hasIO || reduce) { els.forEach(fn); return; }
    const o = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { fn(e.target); o.unobserve(e.target); }
    }), { rootMargin: margin, threshold });
    els.forEach((e) => o.observe(e));
  };

  // ---------- headlines rise word by word (letters, for the closing line) ----------
  const split = (h, chars) => {
    let i = 0;
    const walk = (el) => {
      [...el.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p) && !/ /.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const w = mk('w');
            if (chars) {
              [...p].forEach((ch) => { const c = mk('wi'); c.textContent = ch; c.style.setProperty('--i', i++); w.appendChild(c); });
            } else {
              const c = mk('wi'); c.textContent = p; c.style.setProperty('--i', i++); w.appendChild(c);
            }
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'svg') {
          if (n.classList.contains('scrawl')) { n.classList.add('w-free'); n.style.setProperty('--i', i++); } else walk(n);
        }
      });
    };
    walk(h);
    h.classList.add('split');
  };
  const heroH = $('.pick h1') || $('.hero h1');
  if (heroH) { split(heroH); requestAnimationFrame(() => setTimeout(() => heroH.classList.add('on'), 60)); }
  const heads = $$('.hero .hero-h, .two-head h2, .sec-head h2,.offer-copy h2, .lessons-copy h2, .cmp-copy h3, .doc > h1, .doc > h2, .byyou-wrap h3, .shelf-head h3');
  heads.forEach((h) => split(h));
  const closeH = $('.close h2');
  if (closeH) split(closeH, true);
  onView([...heads, closeH].filter(Boolean), (h) => h.classList.add('on'));
  onView($$('.sec-head, .close, .lessons-copy, .offer-copy'), (el) => el.classList.add('fx-on'), '0px 0px -15% 0px');

  // ---------- lists arrive one item at a time ----------
  const groups = $$('.hero-stats, .covers, .byyou, .path, .trust, .ticks, .moves, .faq, .vd-opts, .need dl, .figures, .steps, .ls-outline, .lessons, .give, .foot-cols, .cmp-list, .toc');
  groups.forEach((g) => { g.classList.add('stagger'); [...g.children].forEach((c, k) => c.style.setProperty('--i', Math.min(k, 10))); });
  onView(groups, (g) => g.classList.add('fx-on'), '0px 0px -8% 0px', 0.05);

  // ---------- images fade in as they load ----------
  $$('.covers img, .byyou img, .wall img, .pb-fan img').forEach((im) => {
    if (im.complete && im.naturalWidth) return;
    im.classList.add('fx-img');
    const done = () => im.classList.add('ld');
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', done, { once: true });
  });

  // ---------- numbers count up ----------
  const counters = $$('.hero-stats b, .path b, .price b' + ($('.figures') && !window.__arcSite ? ', .figures b' : ''));
  counters.forEach((b) => {
    const m = b.textContent.trim().match(/^(\D*?)([\d][\d.,]*)(\D*)$/);
    if (!m || reduce) return;
    const [, pre, num, tail] = m;
    const end = parseFloat(num.replace(/,/g, '')), dec = (num.split('.')[1] || '').length, comma = num.includes(',');
    const fmt = (v) => pre + (comma ? Math.round(v).toLocaleString('en-US') : v.toFixed(dec)) + tail;
    b.classList.add('fx-num');
    b.dataset.final = b.textContent;
    if (b.getBoundingClientRect().top > innerHeight) b.textContent = fmt(0);
    onView([b], () => {
      const t0 = performance.now(), dur = 1400 + Math.min(600, String(Math.round(end)).length * 90);
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        b.textContent = fmt(end * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(step); else { b.textContent = b.dataset.final; b.classList.add('landed'); }
      };
      requestAnimationFrame(step);
      setTimeout(() => { b.textContent = b.dataset.final; }, dur + 400);
    }, '0px 0px -5% 0px', 0.5);
  });

  // ---------- reading progress, the bar tucking away, the hero's depth ----------
  const bar = $('.bar');
  const prog = mk('fx-progress', 'div');
  prog.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prog);
  const back = $('.hero-back'), show = $('.hero-show');
  let lastY = scrollY, queued = false;
  const onScroll = () => {
    queued = false;
    const y = scrollY, max = root.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (bar) {
      const open = $('dialog[open]');
      if (y > lastY + 6 && y > 520 && !open) bar.classList.add('tuck');
      else if (y < lastY - 6 || y < 200) bar.classList.remove('tuck');
    }
    if (!reduce && y < 1400) {
      if (back) back.style.translate = `0 ${Math.round(y * 0.32)}px`;
      if (show) show.style.translate = `0 ${Math.round(y * -0.05)}px`;
    }
    lastY = y;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- the pointer: a soft light, lit cards, a tilting phone, leaning buttons, tilting covers ----------
  if (fine && !reduce) {
    // a small gold ring trails the pointer; over something you can use it grows and says what happens
    const ring = mk('fx-ring', 'div'), tag = mk('fx-ring-t');
    ring.setAttribute('aria-hidden', 'true');
    ring.appendChild(tag);
    document.body.appendChild(ring);
    let px = innerWidth / 2, py = innerHeight / 3, gx = px, gy = py, moving = false;
    const follow = () => {
      gx += (px - gx) * 0.2; gy += (py - gy) * 0.2;
      ring.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      if (Math.abs(px - gx) + Math.abs(py - gy) > 0.3) requestAnimationFrame(follow); else moving = false;
    };
    const SAYS = [['video', 'Play'], ['.vd:not(.voted) .vd-opt', 'Vote'], ['.covers a', 'Watch'], ['.byyou a', 'Open'], ['.cmp-how summary, .faq summary', 'Read']];
    const CARDS = '.path li, .trust li, .byyou a, .need, .vd-panel, .lessons-band, .tier, .cmp, .offer-card, .lesson-card, .steps > li, .figures li, .give-card, .idea, .ls-outline li, .term';
    addEventListener('pointermove', (e) => {
      px = e.clientX; py = e.clientY;
      ring.classList.add('on');
      if (!moving) { moving = true; requestAnimationFrame(follow); }
      const t = e.target.closest ? e.target : null;
      const say = t && SAYS.find(([s]) => t.closest(s));
      const saying = !!say && !(say[1] === 'Play' && !t.closest('video').paused);
      if (saying) tag.textContent = say[1];
      ring.classList.toggle('say', saying);
      ring.classList.toggle('hot', !saying && !!(t && t.closest('a, button, summary, input, label, [role="button"]')));
      const c = t && t.closest(CARDS);
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }
    }, { passive: true });
    addEventListener('pointerdown', () => ring.classList.add('down'));
    addEventListener('pointerup', () => ring.classList.remove('down'));
    document.addEventListener('pointerleave', () => ring.classList.remove('on'));

    // the hero phone turns toward the pointer; the poll card floats the other way
    const hero = $('.hero');
    if (hero && show) {
      hero.addEventListener('pointermove', (e) => {
        const r = show.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.6)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.1)));
        show.style.setProperty('--ry', `${(nx * 9).toFixed(2)}deg`);
        show.style.setProperty('--rx', `${(-ny * 7).toFixed(2)}deg`);
        show.style.setProperty('--gx', `${(50 + nx * 40).toFixed(1)}%`);
        show.style.setProperty('--px', `${(-nx * 14).toFixed(1)}px`);
        show.style.setProperty('--py', `${(-ny * 10).toFixed(1)}px`);
      });
      hero.addEventListener('pointerleave', () => ['--ry', '--rx', '--gx', '--px', '--py'].forEach((v) => show.style.removeProperty(v)));
    }

    // buttons lean toward the pointer a little
    $$('.pill-xl, .bar-cta, .bar-free, .tier .pill, .close .pill, .offer .pill, .vd-next .pill').forEach((b) => {
      b.classList.add('mag');
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.translate = `${(dx * 8).toFixed(1)}px ${(dy * 6).toFixed(1)}px`;
        b.style.setProperty('--sx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });

    // covers tilt in 3D under the pointer
    $$('.covers a, .byyou img').forEach((a) => {
      a.addEventListener('pointermove', (e) => {
        const r = a.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        a.style.setProperty('--tx', `${(nx * 14).toFixed(1)}deg`);
        a.style.setProperty('--ty', `${(-ny * 14).toFixed(1)}deg`);
      });
      a.addEventListener('pointerleave', () => { a.style.removeProperty('--tx'); a.style.removeProperty('--ty'); });
    });
  }

  // ---------- the vote demo: a ripple, the percentages counting, and confetti in the vote colours ----------
  const COLORS = ['#2FB45A', '#F2C230', '#E5383B', '#FFD84A', '#F4F1E8'];
  const burst = (x, y) => {
    if (reduce || !document.body.animate) return;
    const layer = mk('fx-confetti', 'div');
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    for (let k = 0; k < 34; k++) {
      const p = mk('fx-bit');
      const sz = 5 + Math.random() * 7;
      p.style.width = `${sz}px`; p.style.height = `${sz * (Math.random() < 0.5 ? 1 : 0.45)}px`;
      p.style.background = COLORS[k % COLORS.length];
      p.style.left = `${x}px`; p.style.top = `${y}px`;
      layer.appendChild(p);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25, v = 120 + Math.random() * 220;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      p.animate([
        { transform: 'translate(-50%, -50%) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) rotate(${Math.random() * 360}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 260}px)) rotate(${Math.random() * 720}deg) scale(.6)`, opacity: 0 },
      ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    }
    setTimeout(() => layer.remove(), 2400);
  };
  $$('.vd').forEach((vd) => {
    vd.addEventListener('click', (e) => {
      const b = e.target.closest('.vd-opt');
      if (!b || vd.dataset.fx) return;
      vd.dataset.fx = '1';
      const r = b.getBoundingClientRect();
      const rip = mk('fx-ripple');
      rip.style.left = `${e.clientX - r.left}px`; rip.style.top = `${e.clientY - r.top}px`;
      b.appendChild(rip);
      setTimeout(() => rip.remove(), 900);
      burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
      if (!reduce) $$('.vd-p', vd).forEach((p) => {
        const end = parseInt(p.textContent, 10) || 0, t0 = performance.now() + 300;
        const step = (t) => {
          const k = Math.max(0, Math.min(1, (t - t0) / 1100));
          p.textContent = `${Math.round(end * (1 - Math.pow(1 - k, 3)))}%`;
          if (k < 1) requestAnimationFrame(step);
        };
        p.textContent = '0%';
        requestAnimationFrame(step);
      });
    });
  });

  // ---------- "How it works": each step lights up as the skill's run reaches it ----------
  const term = $('#term'), moves = $('.moves');
  if (term && moves) {
    const steps = [...moves.children];
    const lights = { 0: 0, 1: 1, 6: 2 };   // first line done → step 1, script approved → step 2, frame check → step 3
    const sync = () => {
      if (term.classList.contains('typing')) moves.classList.add('playing');
      $$('.t-ln.on', term).forEach((l) => { const s = lights[l.dataset.n]; if (s !== undefined) steps[s].classList.add('lit'); });
      if (steps.every((s) => s.classList.contains('lit'))) moves.classList.add('done');
    };
    new MutationObserver(sync).observe(term, { subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
  }

  // ---------- the footer signs off with a big Arc Lab wordmark ----------
  const foot = $('.foot');
  if (foot && !$('.foot-word', foot)) {
    const w = mk('foot-word', 'p');
    w.setAttribute('aria-hidden', 'true');
    w.textContent = 'Arc Lab';
    foot.appendChild(w);
    onView([w], () => w.classList.add('on'), '0px', 0.2);
  }
})();
