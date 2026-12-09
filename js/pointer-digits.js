(() => {
  const trail = document.querySelector('.pointer-digits');
  const wantsMotion = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let lastDigitAt = -Infinity;

  wantsMotion.addEventListener('change', () => {
    if (!wantsMotion.matches) trail.replaceChildren();
  });

  window.addEventListener('pointermove', (event) => {
    if (!wantsMotion.matches || event.pointerType !== 'mouse' || event.buttons) return;
    if (event.timeStamp - lastDigitAt < 105) return;
    lastDigitAt = event.timeStamp;

    const digit = document.createElement('span');
    digit.textContent = String(Math.floor(Math.random() * 10));
    digit.style.left = `${event.clientX + 8}px`;
    digit.style.top = `${event.clientY + 12}px`;
    trail.append(digit);

    const drift = Math.round(Math.random() * 20 - 10);
    const fall = digit.animate([
      { transform: 'translate(0, 0)', opacity: 0.8 },
      { opacity: 0.55, offset: 0.4 },
      { transform: `translate(${drift}px, 44px)`, opacity: 0 },
    ], { duration: 720, easing: 'ease-in' });
    fall.addEventListener('finish', () => digit.remove(), { once: true });
    fall.addEventListener('cancel', () => digit.remove(), { once: true });
  }, { passive: true });
})();
