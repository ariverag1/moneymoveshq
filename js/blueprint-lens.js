(() => {
  const canUseLens = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');

  for (const section of document.querySelectorAll('[data-blueprint-lens]')) {
    const lens = section.querySelector('.blueprint-lens');
    let frame = 0;
    let x;
    let y;

    function hideLens() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lens.classList.remove('is-active');
    }

    section.addEventListener('pointermove', event => {
      if (!canUseLens.matches || event.pointerType !== 'mouse' || event.buttons) {
        hideLens();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (frame) return;

      frame = requestAnimationFrame(() => {
        frame = 0;
        const bounds = section.getBoundingClientRect();
        lens.style.setProperty('--lens-x', `${x - bounds.left}px`);
        lens.style.setProperty('--lens-y', `${y - bounds.top}px`);
        lens.classList.add('is-active');
      });
    }, { passive: true });

    section.addEventListener('pointerleave', hideLens);
    section.addEventListener('pointercancel', hideLens);
    window.addEventListener('scroll', hideLens, { passive: true });
    window.addEventListener('blur', hideLens);
    canUseLens.addEventListener('change', hideLens);
  }
})();
