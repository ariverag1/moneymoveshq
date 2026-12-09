(() => {
  const mascot = document.querySelector('.yorkie-mascot');
  const figure = mascot.querySelector('.yorkie-figure');
  const canvas = figure.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pixelScale = canvas.width * 0.45;
  let parts = [];
  let yaw;

  const coat = [0.22, 0.25, 0.29];
  const darkCoat = [0.13, 0.15, 0.19];
  const tan = [0.79, 0.47, 0.22];
  const gold = [0.95, 0.68, 0.39];
  const cream = [0.96, 0.77, 0.52];
  const innerEar = [0.72, 0.37, 0.27];
  const ink = [0.055, 0.04, 0.035];
  const aqua = [0.14, 0.71, 0.67];

  function project(x, y, z) {
    const u = x * Math.cos(yaw) - z * Math.sin(yaw);
    const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
    return [u, y * 0.974 - depth * 0.227, y * 0.227 + depth * 0.974];
  }

  function part(center, size, color, turn = 0, taper = 0, ball = 0) {
    const [x, y, z] = project(center[0] - 0.10, center[1] - 0.77, center[2]);
    const cosine = Math.cos(turn);
    const sine = Math.sin(turn);
    const axes = [
      project(size[0] * cosine, size[0] * sine, 0),
      project(-size[1] * sine, size[1] * cosine, 0),
      project(0, 0, size[2]),
    ];
    const xx = axes.reduce((sum, axis) => sum + axis[0] ** 2, 0);
    const yy = axes.reduce((sum, axis) => sum + axis[1] ** 2, 0);
    const xy = axes.reduce((sum, axis) => sum + axis[0] * axis[1], 0);
    const spread = Math.hypot(xx - yy, 2 * xy);
    parts.push({
      x: canvas.width / 2 + x * pixelScale, y: canvas.height / 2 - y * pixelScale, z,
      rx: pixelScale * Math.sqrt((xx + yy + spread) / 2),
      ry: pixelScale * Math.sqrt(Math.max(0, (xx + yy - spread) / 2)),
      angle: -0.5 * Math.atan2(2 * xy, xx - yy), color, turn, taper, ball,
    });
  }

  function shade(color, light, highlight = 0) {
    return `rgb(${color.map(channel => Math.round(Math.min(1, channel * light + highlight) * 255)).join(',')})`;
  }

  function paint(piece) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.ball ? piece.turn : piece.angle);
    ctx.scale(piece.rx, piece.ry);
    const gradient = ctx.createRadialGradient(-0.28, -0.20, 0.08, 0.08, 0.1, 1.05);
    gradient.addColorStop(0, shade(piece.color, 1.15, 0.15));
    gradient.addColorStop(0.55, shade(piece.color, 0.98));
    gradient.addColorStop(1, shade(piece.color, 0.52));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    if (piece.taper) {
      ctx.moveTo(-0.96, 0);
      ctx.quadraticCurveTo(-0.52, -0.8, 0.94, 0);
      ctx.quadraticCurveTo(-0.45, 0.92, -0.96, 0);
    } else {
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
    }
    ctx.fill();
    if (piece.ball) {
      ctx.clip();
      ctx.strokeStyle = '#f4bd6d';
      ctx.lineWidth = 0.22;
      ctx.beginPath();
      ctx.ellipse(-0.42, 0, 0.29, 1.04, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(time, reacting) {
    const wave = Math.sin(time * 3);
    const play = Math.pow(Math.max(0, Math.sin(time * 1.7)), 12);
    const lift = wave * 0.018 + (reacting ? 0.065 : 0);
    yaw = 0.33 + 0.11 * wave;
    parts = [];
    part([-0.20, 0.52, -0.16], [0.37, 0.35, 0.49], coat);
    part([-0.39, 0.43, -0.34], [0.22, 0.31, 0.34], darkCoat, 0.12);
    part([-0.56 - 0.08 * wave, 0.78, -0.59 + 0.1 * wave], [0.12, 0.30, 0.12], coat, 0.62 + wave * 0.38);
    part([-0.18, 0.62, 0.21], [0.27, 0.33, 0.28], tan);
    part([-0.41, 0.20, 0.30], [0.15, 0.21, 0.15], tan);
    part([-0.40, 0.105, 0.45], [0.16, 0.10, 0.20], gold);
    part([0.06 + play * 0.28, 0.20 + play * 0.16, 0.33 + play * 0.2], [0.135, 0.20, 0.15], tan, -play * 0.52);
    part([0.08 + play * 0.34, 0.105 + play * 0.17, 0.45 + play * 0.2], [0.145, 0.10, 0.20], gold, -play * 0.3);

    const h = 1.03 + lift;
    part([-0.17, h, 0.36], [0.37, 0.34, 0.31], gold);
    part([-0.17, h + 0.185, 0.318], [0.32, 0.20, 0.27], coat, 0.05);
    part([-0.43, h + 0.31, 0.32], [0.145, 0.27, 0.10], tan, 0.36, 0.60);
    part([0.10, h + 0.31, 0.32], [0.145, 0.27, 0.10], tan, -0.36, 0.60);
    part([-0.435, h + 0.315, 0.398], [0.09, 0.195, 0.045], innerEar, 0.36, 0.65);
    part([0.105, h + 0.315, 0.398], [0.09, 0.195, 0.045], innerEar, -0.36, 0.65);
    part([-0.23, h + 0.185, 0.575], [0.16, 0.12, 0.11], tan, -0.56);
    part([-0.14, h + 0.14, 0.595], [0.13, 0.11, 0.09], gold, -0.38);

    for (const side of [-1, 1]) {
      const eyeX = -0.17 + side * 0.153;
      part([eyeX, h + 0.045, 0.639], [0.075, 0.086, 0.043], ink);
      part([eyeX - 0.018, h + 0.069, 0.675], [0.019, 0.021, 0.01], cream);
      part([-0.17 + side * 0.105, h - 0.125, 0.63], [0.15, 0.13, 0.135], cream, side * 0.30);
      part([-0.17 + side * 0.25, h - 0.14, 0.49], [0.13, 0.19, 0.13], tan, side * 0.29);
    }

    part([-0.17, h - 0.16, 0.746], [0.09, reacting ? 0.067 : 0.035, 0.038], ink);
    if (reacting) part([-0.17, h - 0.185, 0.772], [0.041, 0.028, 0.018], innerEar);
    part([-0.17, h - 0.055, 0.771], [0.093, 0.065, 0.061], ink);

    part([0.49 + play * 0.22, 0.16 + play * 0.035, 0.55], [0.16, 0.16, 0.16], aqua, play * -2.5, 0, 1);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts.sort((a, b) => a.z - b.z).forEach(paint);
  }

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let frame = 0;
  let lastDraw = -Infinity;

  function animate(timestamp) {
    frame = 0;
    if (mascot.hidden || document.hidden) return;
    if (timestamp - lastDraw >= 1000 / 30 || !motion.matches) {
      lastDraw = timestamp;
      draw(motion.matches ? timestamp / 1000 : 0, motion.matches && mascot.classList.contains('is-barking'));
    }
    if (motion.matches) frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!mascot.hidden && !document.hidden) frame = requestAnimationFrame(animate);
  }

  new MutationObserver(refresh).observe(mascot, { attributeFilter: ['hidden', 'class'] });
  motion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  draw(0, false);
  figure.classList.add('has-model');
  refresh();
})();
