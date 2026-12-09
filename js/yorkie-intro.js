(() => {
  const intro = document.querySelector('.yorkie-intro');
  const stage = intro.querySelector('.yorkie-intro-stage');
  const portrait = intro.querySelector('.yorkie-intro-portrait');
  const eye = intro.querySelector('.yorkie-intro-eye');
  const die = intro.querySelector('.yorkie-intro-die');
  const backdrop = intro.querySelector('.yorkie-intro-backdrop');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ready = false;
  let frame = 0;

  function ease(progress, start, end) {
    const t = Math.max(0, Math.min(1, (progress - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function draw() {
    frame = 0;
    const bounds = intro.getBoundingClientRect();
    const flight = bounds.height - stage.offsetHeight;
    const progress = flight > 0 ? Math.max(0, Math.min(1, -bounds.top / flight)) : 0;
    const portraitZoom = ease(progress, .04, .38);
    const eyeZoom = ease(progress, .35, .7);
    const dieZoom = ease(progress, .58, .98);
    const viewOfEye = ease(progress, .19, .37);
    const viewOfDie = ease(progress, .53, .71);
    const fadeToFlyover = ease(progress, .82, .995);

    portrait.style.transform = `translate(${-33 * portraitZoom}%, ${48 * portraitZoom}%) scale(${1 + 3.15 * portraitZoom})`;
    portrait.style.opacity = 1 - viewOfEye;
    eye.style.transform = `translate(${-13 * eyeZoom}%, ${-9 * eyeZoom}%) scale(${1 + 2.2 * eyeZoom})`;
    eye.style.opacity = viewOfEye * (1 - viewOfDie);
    die.style.transform = `scale(${1 + .24 * dieZoom})`;
    die.style.opacity = viewOfDie * (1 - fadeToFlyover);
    backdrop.style.opacity = 1 - fadeToFlyover;
    document.body.classList.toggle('yorkie-intro-visible', bounds.bottom > stage.offsetHeight * .68);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function syncMotion() {
    intro.classList.toggle('is-cinematic', ready && !motion.matches);
    schedule();
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  motion.addEventListener('change', syncMotion);
  syncMotion();
  Promise.all([eye.decode(), die.decode()]).then(() => {
    ready = true;
    syncMotion();
  }).catch(() => {
    // The portrait and direct link still work if either transition image fails.
  });
})();
