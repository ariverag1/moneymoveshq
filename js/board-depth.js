(() => {
  const stage = document.querySelector('.circuit-stage');
  const circuit = stage.closest('.paycheck-circuit');
  const blueprint = circuit.querySelector('.blueprint-toggle input');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let finger;
  let startX;
  let frame = 0;

  const flat = () => circuit.dataset.demo === 'routing'
    || (!blueprint.checked && ['payday', 'repair'].includes(circuit.dataset.demo));
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

  function tilt(x, y, lightX = 46, lightY = 30) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      stage.style.setProperty('--tilt-x', `${x}deg`);
      stage.style.setProperty('--tilt-y', `${y}deg`);
      stage.style.setProperty('--light-x', `${lightX}%`);
      stage.style.setProperty('--light-y', `${lightY}%`);
    });
  }

  stage.addEventListener('pointerdown', event => {
    if (!motion.matches || flat() || event.pointerType !== 'touch' || event.target.closest('button')) return;
    finger = event.pointerId;
    startX = event.clientX;
  });

  stage.addEventListener('pointermove', event => {
    if (!motion.matches) return;
    if (event.pointerType === 'touch' && event.pointerId === finger) {
      tilt(0, clamp((event.clientX - startX) / 5, 14));
    } else if (event.pointerType === 'mouse' && !event.buttons) {
      const { left, top, width, height } = stage.getBoundingClientRect();
      const x = clamp((event.clientX - left) / width - 0.5, 0.5);
      const y = clamp((event.clientY - top) / height - 0.5, 0.5);
      tilt(y * -9, x * 13, 50 + x * 80, 50 + y * 80);
    }
  }, { passive: true });

  stage.addEventListener('pointerup', event => {
    if (event.pointerId === finger) finger = undefined;
  });
  stage.addEventListener('pointercancel', () => {
    finger = undefined;
    tilt(0, 0);
  });
  stage.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') tilt(0, 0);
  });
  circuit.querySelector('#run-payday').addEventListener('click', () => {
    finger = undefined;
    tilt(0, 0);
  });
  motion.addEventListener('change', () => {
    finger = undefined;
    tilt(0, 0);
  });
})();
