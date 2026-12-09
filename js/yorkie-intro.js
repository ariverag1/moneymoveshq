(() => {
  const intro = document.querySelector('.yorkie-intro');
  const stage = intro.querySelector('.yorkie-intro-stage');
  const art = intro.querySelector('.yorkie-intro-art');
  const scene = intro.querySelector('.yorkie-intro-scene');
  const portrait = intro.querySelector('.yorkie-intro-portrait');
  const iris = intro.querySelector('.yorkie-intro-iris');
  const eye = intro.querySelector('.yorkie-intro-eye');
  const die = intro.querySelector('.yorkie-intro-die');
  const backdrop = intro.querySelector('.yorkie-intro-backdrop');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ready = false;
  let frame = 0;
  let camera;

  function ease(progress, start, end) {
    const t = Math.max(0, Math.min(1, (progress - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function measure() {
    const style = getComputedStyle(scene);
    const size = scene.offsetWidth;
    const pupilX = size * parseFloat(style.getPropertyValue('--pupil-x')) / 100;
    const pupilY = size * parseFloat(style.getPropertyValue('--pupil-y')) / 100;
    const chipSize = size * parseFloat(style.getPropertyValue('--chip-size')) / 100;
    const landingScale = parseFloat(style.getPropertyValue('--asic-landing-scale'));
    camera = {
      panX: size / 2 - pupilX,
      panY: size / 2 - pupilY + stage.clientHeight * .03,
      maxZoom: Math.max(stage.clientWidth, stage.clientHeight) * landingScale / Math.max(1, chipSize),
    };
  }

  function draw() {
    frame = 0;
    const bounds = intro.getBoundingClientRect();
    const flight = bounds.height - stage.offsetHeight;
    const cinematic = intro.classList.contains('is-cinematic');
    const progress = flight > 0 ? Math.max(0, Math.min(1, -bounds.top / flight)) : 0;
    const pan = ease(progress, .015, .32);
    const approach = ease(progress, .012, .91);
    const zoom = camera.maxZoom ** approach;
    const irisBlend = ease(progress, .12, .39);
    const openReflection = ease(progress, .59, .85);
    const fadeToFlyover = ease(progress, .89, .998);

    // The portrait, iris and chip share one transform. Any point in the pupil
    // stays registered throughout the zoom, including when scrolling backward.
    scene.style.transform = `translate(${camera.panX * pan}px, ${camera.panY * pan}px) scale(${zoom})`;
    portrait.style.visibility = progress > .87 ? 'hidden' : '';
    iris.style.opacity = cinematic ? irisBlend : 0;
    iris.style.visibility = progress > .87 ? 'hidden' : '';
    die.style.opacity = cinematic ? .68 + .32 * irisBlend : 0;
    die.style.setProperty('--reflection-core', `${57 + 83 * openReflection}%`);
    die.style.setProperty('--reflection-edge', `${100 + 55 * openReflection}%`);
    art.style.opacity = 1 - fadeToFlyover;
    backdrop.style.opacity = 1 - fadeToFlyover;
    document.body.classList.toggle('yorkie-intro-visible', bounds.bottom > stage.offsetHeight * .68);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    measure();
    schedule();
  }

  function syncMotion() {
    intro.classList.toggle('is-cinematic', ready && !motion.matches);
    resize();
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', resize);
  motion.addEventListener('change', syncMotion);
  syncMotion();
  Promise.all([portrait.decode(), eye.decode(), die.decode()]).then(() => {
    ready = true;
    syncMotion();
  }).catch(() => {
    // The portrait and direct link still work if a transition image fails.
  });
})();
