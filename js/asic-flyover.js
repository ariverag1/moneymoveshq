(() => {
  const backdrop = document.querySelector('.asic-background');
  const photo = document.querySelector('.asic-photo');
  const canvas = document.querySelector('.asic-signals');
  const ctx = canvas.getContext('2d');
  const intro = document.querySelector('.yorkie-intro');
  const toggle = document.querySelector('.asic-motion');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [
    [0, 0, 0, 1, 0],
    [.23, -.035, .04, 1.16, -1.4],
    [.48, .08, -.035, 1.36, 1.6],
    [.73, -.07, -.08, 1.30, -1.6],
    [1, .02, .01, 1.12, 0],
  ];

  // Trace centerlines in the 720 x 720 chip image. The photo and canvas move together.
  const amber = '#ffbd71';
  const mint = '#82ffe2';
  const amberBus = trace(amber, [[168, 399], [194, 388], [183, 367], [185, 359], [440, 250],
    [463, 249], [471, 245], [479, 241], [483, 235], [476, 231], [480, 227], [700, 133]]);
  const mintBus = trace(mint, [[274, 147], [374, 203], [382, 200], [407, 187], [414, 188],
    [471, 216], [491, 220], [471, 245], [454, 249], [608, 323], [633, 334],
    [639, 329], [645, 338], [717, 385]]);
  const routes = [
    amberBus, mintBus,
    trace(amber, [[203, 416], [228, 404], [211, 381], [207, 369], [215, 362], [444, 261], [466, 257], [486, 247], [493, 242]]),
    trace(amber, [[324, 150], [343, 160], [353, 169], [437, 214], [446, 210], [442, 206], [374, 172]]),
    trace(amber, [[476, 234], [490, 244], [579, 280], [580, 287]]),
    trace(mint, [[137, 365], [227, 328], [230, 315], [237, 311], [253, 330], [281, 318]]),
    trace(mint, [[463, 254], [616, 329], [625, 334], [627, 347], [640, 355], [707, 389]]),
    trace(amber, [[259, 448], [288, 475], [318, 509], [340, 538], [371, 561]]),
    trace(amber, [[372, 556], [438, 518], [519, 470], [603, 417], [651, 385]]),
  ];
  // The two projected buses meet at the same pixel from different directions.
  const crossing = [[amberBus, amberBus.distances[6]], [mintBus, mintBus.distances[7]]];

  let cameraFrame = 0;
  let signalFrame = 0;
  let timer;
  let paused = false;
  let firstFrame = 0;
  let travel = 1;
  let pulses = [];

  function trace(color, points) {
    const distances = [0];
    for (let index = 1; index < points.length; index += 1) {
      const [x, y] = points[index];
      const [previousX, previousY] = points[index - 1];
      distances.push(distances.at(-1) + Math.hypot(x - previousX, y - previousY));
    }
    return { color, points, distances, length: distances.at(-1) };
  }

  function pointAlong(route, distance) {
    const index = route.distances.findIndex(end => end >= distance);
    if (index < 0) return route.points.at(-1);
    if (index === 0) return route.points[0];
    const start = route.distances[index - 1];
    const fraction = (distance - start) / (route.distances[index] - start);
    return route.points[index - 1].map((axis, i) => axis + (route.points[index][i] - axis) * fraction);
  }

  function drawCamera() {
    cameraFrame = 0;
    const progress = reduce.matches ? 0 : Math.min(1, Math.max(0, (window.scrollY - firstFrame) / travel));
    const next = stops.findIndex(([position]) => position > progress);
    const start = next < 0 ? stops.at(-1) : stops[next - 1];
    const end = stops[next] ?? start;
    const t = next < 0 ? 0 : (progress - start[0]) / (end[0] - start[0]);
    const smooth = t * t * (3 - 2 * t);
    const [x, y, scale, roll] = start.slice(1).map((value, index) => value + (end[index + 1] - value) * smooth);

    photo.style.transform = `translate(${x * 100}%, ${y * 100}%) rotate(${roll}deg) scale(${scale})`;
    backdrop.style.setProperty('--asic-scrim', reduce.matches ? .65 : Math.min(.65, Math.max(0, (window.scrollY - firstFrame) / 260)));
  }

  function requestCamera() {
    if (!cameraFrame) cameraFrame = requestAnimationFrame(drawCamera);
  }

  function active() {
    return ctx && !document.hidden && !reduce.matches && !paused && window.scrollY >= firstFrame;
  }

  function makePulse(route, from, run, start, duration) {
    return { route, from, run, start, duration };
  }

  function playBurst() {
    timer = undefined;
    if (!active()) return;
    const now = performance.now();
    const paired = Math.random() < .66;
    pulses = paired ? crossing.map(([route, position]) => makePulse(route, position - 70, 140, now, 1050)) : [];
    const available = paired ? routes.slice(2) : [...routes];

    while (pulses.length < 6 && available.length) {
      const [route] = available.splice(Math.floor(Math.random() * available.length), 1);
      const run = Math.min(route.length, 100 + Math.random() * 110);
      const from = Math.random() * (route.length - run);
      pulses.push(makePulse(route, from, run, now + 130 * pulses.length, 900 + Math.random() * 450));
    }
    signalFrame = requestAnimationFrame(drawSignals);
  }

  function drawSignals(now) {
    signalFrame = 0;
    ctx.clearRect(0, 0, 720, 720);
    if (!active()) return;

    pulses = pulses.filter(({ start, duration }) => now < start + duration);
    for (const { route, from, run, start, duration } of pulses) {
      const progress = (now - start) / duration;
      if (progress < 0) continue;
      const tip = from + run * progress;
      const tail = Math.max(from, tip - 28);
      const opacity = Math.min(1, progress * 8, (1 - progress) * 6);
      const head = pointAlong(route, tip);
      ctx.beginPath();
      ctx.moveTo(...pointAlong(route, tail));
      route.distances.forEach((distance, index) => {
        if (distance > tail && distance < tip) ctx.lineTo(...route.points[index]);
      });
      ctx.lineTo(...head);
      ctx.strokeStyle = route.color;
      ctx.lineCap = 'round';
      ctx.globalAlpha = .29 * opacity;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.globalAlpha = .94 * opacity;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(...head, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (pulses.length) signalFrame = requestAnimationFrame(drawSignals);
    else timer = setTimeout(playBurst, 650 + Math.random() * 1200);
  }

  function syncSignals() {
    if (active()) {
      if (!timer && !signalFrame) timer = setTimeout(playBurst, 80);
      return;
    }
    if (!timer && !signalFrame) return;
    clearTimeout(timer);
    cancelAnimationFrame(signalFrame);
    timer = undefined;
    signalFrame = 0;
    pulses = [];
    ctx.clearRect(0, 0, 720, 720);
  }

  function resize() {
    firstFrame = Math.max(0, intro.offsetTop + intro.offsetHeight - window.innerHeight);
    travel = Math.max(1, document.documentElement.scrollHeight - window.innerHeight - firstFrame);
    if (!paused || reduce.matches) requestCamera();
    syncSignals();
  }

  function updateToggle() {
    const spanish = document.querySelector('.exhibit-intro').lang === 'es';
    toggle.hidden = reduce.matches || !ctx;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', spanish ? 'Pausar el vuelo sobre el chip' : 'Pause chip flyover');
    toggle.textContent = spanish ? (paused ? 'Reanudar vuelo' : 'Pausar vuelo')
      : (paused ? 'Resume flyover' : 'Pause flyover');
  }

  if (ctx) ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateToggle();
    syncSignals();
    if (!paused) requestCamera();
  });
  window.addEventListener('scroll', () => {
    if (!paused && !reduce.matches) requestCamera();
    syncSignals();
  }, { passive: true });
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(document.body);
  reduce.addEventListener('change', () => {
    updateToggle();
    requestCamera();
    syncSignals();
  });
  document.addEventListener('visibilitychange', syncSignals);
  document.addEventListener('exhibit-language', updateToggle);
  updateToggle();
  resize();
})();
