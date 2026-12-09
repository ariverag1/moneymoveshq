(() => {
  const mascot = document.querySelector('.yorkie-mascot');
  const toggle = mascot.querySelector('.yorkie-toggle');
  const hide = mascot.querySelector('.yorkie-hide');
  const sound = mascot.querySelector('.yorkie-sound');
  const audio = new Audio('audio/yorkie-bark.mp3');
  audio.preload = 'none';
  let enabled = false;
  let lastBark = -Infinity;
  let reactionTimeout;

  function syncSound() {
    const spanish = mascot.lang === 'es';
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.setAttribute('aria-label', spanish ? 'Sonido del ladrido' : 'Yorkie bark sounds');
    hide.setAttribute('aria-label', spanish ? 'Ocultar al yorkie' : 'Hide Yorkie mascot');
    sound.textContent = spanish ? (enabled ? 'Ladrido activado' : 'Ladrido silenciado')
      : (enabled ? 'Bark sound on' : 'Bark sound off');
  }

  function bark(force = false) {
    const now = performance.now();
    if (!force && now - lastBark < 1000) return;
    lastBark = now;
    mascot.classList.add('is-barking');
    clearTimeout(reactionTimeout);
    reactionTimeout = setTimeout(() => mascot.classList.remove('is-barking'), 650);
    if (!enabled) return;

    audio.currentTime = 0;
    audio.play().catch(error => {
      if (error.name === 'AbortError') return;
      enabled = false;
      syncSound();
    });
  }

  mascot.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') bark();
  });

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    syncSound();
    if (enabled) bark(true);
    else audio.pause();
  });

  hide.addEventListener('click', () => {
    enabled = false;
    audio.pause();
    clearTimeout(reactionTimeout);
    mascot.hidden = true;
  });

  document.addEventListener('exhibit-language', syncSound);
  mascot.hidden = false;
})();
