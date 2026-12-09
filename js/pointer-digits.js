(() => {
  const trail = document.querySelector('.pointer-digits');
  const board = document.querySelector('.circuit-board');
  const circuit = board.closest('.paycheck-circuit');
  const blueprint = circuit.querySelector('.blueprint-toggle input');
  const wires = [...board.querySelectorAll('[data-wire]')];
  const wantsMotion = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let lastDigitAt = -Infinity;

  wantsMotion.addEventListener('change', () => {
    if (!wantsMotion.matches) trail.replaceChildren();
  });

  function closestTrace(x, y) {
    let match;
    let distance = 30;
    for (const wire of wires) {
      const matrix = wire.getScreenCTM();
      const length = wire.getTotalLength();
      const pointAt = fraction => wire.getPointAtLength(length * fraction).matrixTransform(matrix);
      for (let i = 0; i <= 12; i += 1) {
        const point = pointAt(i / 12);
        const gap = Math.hypot(point.x - x, point.y - y);
        if (gap < distance) {
          distance = gap;
          match = [point, pointAt(Math.min(1, (i + 2) / 12)), pointAt(Math.min(1, (i + 4) / 12))];
        }
      }
    }
    return match;
  }

  window.addEventListener('pointermove', (event) => {
    if (!wantsMotion.matches || event.pointerType !== 'mouse' || event.buttons) return;
    if (event.timeStamp - lastDigitAt < 105) return;
    lastDigitAt = event.timeStamp;

    const digit = document.createElement('span');
    digit.textContent = String(Math.floor(Math.random() * 10));
    const flat = circuit.dataset.demo === 'routing'
      || (!blueprint.checked && ['payday', 'repair'].includes(circuit.dataset.demo));
    const trace = flat && board.contains(event.target) && closestTrace(event.clientX, event.clientY);
    const [start, middle, end] = trace || [];
    digit.style.left = `${start?.x ?? event.clientX + 8}px`;
    digit.style.top = `${start?.y ?? event.clientY + 12}px`;
    trail.append(digit);

    const drift = Math.round(Math.random() * 20 - 10);
    const alongTrace = trace ? [
      { transform: `translate(${middle.x - start.x}px, ${middle.y - start.y}px)`, opacity: 0.78, offset: 0.23 },
      { transform: `translate(${end.x - start.x}px, ${end.y - start.y}px)`, opacity: 0.65, offset: 0.45 },
    ] : [];
    const fall = digit.animate([
      { transform: 'translate(0, 0)', opacity: 0.8 },
      ...alongTrace,
      { transform: `translate(${end ? end.x - start.x + drift : drift}px, ${end ? end.y - start.y + 36 : 44}px)`, opacity: 0 },
    ], { duration: 720, easing: 'ease-in' });
    fall.addEventListener('finish', () => digit.remove(), { once: true });
    fall.addEventListener('cancel', () => digit.remove(), { once: true });
  }, { passive: true });
})();
