// prompt.html: the free series prompt page that DM 1 links to (growth plan 05_DM_FLOW.md, 28 Nov 2026).
// 1. Runs before links.js: a link like /prompt?w=command becomes utm_source=instagram&utm_medium=dm&utm_campaign=yta_command,
//    so the visit, the sign-up and any later sale show which reel's word sent it. A link that already has utm tags is left alone.
// 2. After the page loads: the Copy buttons, and the email form. A sign-up goes to the founder's Google Form, tagged
//    place=prompt-page and the word. It is NOT sent to Kit yet: the weekly email's tool is still the founder's choice.
//    The Part 2 prompt shows on the page straight away, so nobody waits for an email.
(() => {
  const params = new URLSearchParams(location.search);
  const word = (params.get('w') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  if (word && !params.get('utm_source')) {
    params.delete('w');
    params.set('utm_source', 'instagram');
    params.set('utm_medium', 'dm');
    params.set('utm_campaign', `yta_${word}`);
    try { history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`); } catch { /* keep the old address */ }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const SIGNUP_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSewkPRQWSLJ-YFXJQhqC8vCXSqQUzKB2HUtBGYMsRI-ACy_Cw/formResponse';
    const ENTRY = { email: 'entry.1251555446', emails: 'entry.1006105774', source: 'entry.1430600887' };
    const count = (name, data) => { if (window.arcCount) window.arcCount(name, data); };

    // Copy buttons: copy the prompt above; if the browser won't, select the text so it can be copied by hand
    document.querySelectorAll('.prompt').forEach((box) => {
      const b = box.querySelector('.copy'), code = box.querySelector('code');
      if (!b || !code) return;
      const label = b.textContent;
      b.addEventListener('click', () => {
        const select = () => { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
        const ok = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = label; }, 1600); count('prompt-copy', { which: box.dataset.which || '' }); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.textContent).then(ok, select);
        else select();
      });
    });

    const form = document.querySelector('.prompt-form');
    const bonus = document.querySelector('.pr-bonus');
    const showBonus = () => {
      if (form) form.hidden = true;
      if (bonus) bonus.hidden = false;
    };
    try { if (localStorage.getItem('arclab-prompt2') === '1') showBonus(); } catch { /* storage blocked: show the form */ }
    if (!form) return;

    const email = form.querySelector('input[type=email]'), tick = form.querySelector('input[type=checkbox]');
    const err = form.querySelector('.su-err'), btn = form.querySelector('button');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { err.textContent = 'Type your email first.'; email.focus(); return; }
      if (!tick.checked) { err.textContent = 'Tick the box so we can email you.'; tick.focus(); return; }
      err.textContent = '';
      btn.disabled = true;
      const tags = window.arcTags ? String(window.arcTags.linkTags()) : '';
      const body = new URLSearchParams({ [ENTRY.email]: v, [ENTRY.emails]: 'Yes', [ENTRY.source]: [tags, 'place=prompt-page', word ? `word=${word}` : ''].filter(Boolean).join('&') });
      fetch(SIGNUP_FORM, { method: 'POST', mode: 'no-cors', body }).then(() => {
        count('signup', { place: 'prompt-page', word });
        try { localStorage.setItem('arclab-prompt2', '1'); localStorage.setItem('arclab-joined', '1'); } catch { /* fine */ }
        showBonus();
        if (bonus) bonus.focus();
      }, () => {
        btn.disabled = false;
        err.textContent = "That didn't send. Check your connection and try again.";
      });
    });
  });
})();
