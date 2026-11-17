// arclabstudios.com/scene/: the "Copy the prompt" buttons. If the browser won't copy, the prompt text is selected so it
// can be copied by hand. Counts the copy (no text is sent anywhere).
(() => {
  const code = document.getElementById('master-prompt');
  if (!code) return;
  const select = () => { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  document.querySelectorAll('[data-copy-prompt]').forEach((b) => {
    const label = b.textContent;
    b.addEventListener('click', () => {
      const ok = () => {
        document.querySelectorAll('[data-copy-prompt]').forEach((x) => { x.textContent = 'Copied. Now paste it into Claude'; });
        setTimeout(() => document.querySelectorAll('[data-copy-prompt]').forEach((x) => { x.textContent = label; }), 2600);
        if (window.arcCount) window.arcCount('scene-prompt-copy', { place: b.dataset.copyPrompt });
      };
      const fail = () => { select(); code.scrollIntoView({ block: 'nearest' }); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.textContent).then(ok, fail);
      else fail();
    });
  });
})();
