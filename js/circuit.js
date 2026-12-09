(() => {
  const circuit = document.querySelector('.paycheck-circuit');
  const buttons = [...circuit.querySelectorAll('[data-branch]')];
  const wires = [...circuit.querySelectorAll('[data-wire]')];
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let selected = buttons[0];
  let pulse;

  function showTrace(button, animate) {
    const wire = wires.find(path => path.dataset.wire === button.dataset.branch);
    wires.forEach(path => path.classList.toggle('active', path === wire));
    pulse?.cancel();

    if (animate && motion.matches) {
      pulse = wire.animate([
        { strokeDasharray: '24 76', strokeDashoffset: '24' },
        { strokeDasharray: '24 76', strokeDashoffset: '-100' },
      ], { duration: 640, easing: 'ease-out' });
    }
  }

  showTrace(selected, false);
  motion.addEventListener('change', () => pulse?.cancel());

  buttons.forEach(button => {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showTrace(button, true);
    });
    button.addEventListener('pointerleave', () => showTrace(selected, false));
    button.addEventListener('focus', () => showTrace(button, true));
    button.addEventListener('blur', () => showTrace(selected, false));
    button.addEventListener('click', () => {
      selected = button;
      buttons.forEach(terminal => {
        const active = terminal === selected;
        terminal.setAttribute('aria-pressed', String(active));
        document.getElementById(terminal.getAttribute('aria-controls')).hidden = !active;
      });
      showTrace(button, true);
    });
  });

  const divider = document.querySelector('.signal-divider');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    divider.classList.add('is-visible');
    observer.disconnect();
  }, { threshold: 0.5 });
  observer.observe(divider);
})();
