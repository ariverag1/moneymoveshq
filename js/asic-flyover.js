(() => {
  const canvas = document.querySelector('.asic-flyover');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const toggle = document.querySelector('.asic-motion');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const panels = [document.querySelector('#hero'), document.querySelector('#la-tanda'),
    document.querySelector('#teach'), document.querySelector('#starter'), document.querySelector('#contact')];
  const regions = [
    { x: -6, height: 14, z: -13, yaw: .18, pitch: .31 },
    { x: 7, height: 8, z: 21, yaw: -.25, pitch: .44 },
    { x: -8, height: 5, z: 48, yaw: .25, pitch: .32 },
    { x: 8, height: 12, z: 76, yaw: -.26, pitch: .53 },
    { x: 0, height: 21, z: 100, yaw: -.05, pitch: .65 },
  ];

  const base = [];
  const raised = [];
  const point = (x, z, y = 0) => [x, y, z];

  function face(target, points, fill, stroke = null) {
    target.push({ points, fill, stroke, order: points.reduce((total, vertex) => total + vertex[2], 0) / points.length });
  }

  function tile(target, x, z, w, d, y, fill, stroke) {
    face(target, [point(x, z, y), point(x + w, z, y), point(x + w, z + d, y), point(x, z + d, y)], fill, stroke);
  }

  function route(points, color) {
    face(base, points.map(([x, z]) => point(x, z, .015)), null, color);
  }

  function block(x, z, w, d, height, top) {
    const walls = [point(x, z), point(x + w, z), point(x + w, z + d), point(x, z + d)];
    const roof = walls.map(([px, , pz]) => point(px, pz, height));
    const shades = ['#193747', '#163441', '#122e3d', '#1e4751'];
    for (let i = 0; i < walls.length; i += 1) {
      const next = (i + 1) % walls.length;
      face(raised, [walls[i], walls[next], roof[next], roof[i]], shades[i]);
    }
    face(raised, roof, top, '#587f80');
  }

  function memoryBank(x, start, top) {
    for (let col = 0; col < 6; col += 1) {
      for (let row = 0; row < 4; row += 1) {
        block(x + col * 2.24, start + row * 2.8, 1.93, 2.48, .32, top);
      }
    }
    for (let wire = 0; wire < 8; wire += 1) {
      const offset = wire * .38;
      route([[x - 3.4 + offset, start - 2], [x - 3.4 + offset, start + 12],
        [x - 1 + offset, start + 14], [x + 14 + offset, start + 14]], '#66a8a0');
    }
  }

  tile(base, -42, -1, 84, 133, -.08, '#102936', '#458485');
  tile(base, -37, 1, 74, 127, 0, '#102633', '#568c88');

  for (let x = -34; x <= 34; x += 2) route([[x, 2], [x, 127]], '#244253');
  for (let z = 3; z <= 128; z += 2) route([[-37, z], [37, z]], '#244253');

  for (let index = 0; index < 27; index += 1) {
    const x = -30 + index * 2.3;
    tile(base, x, 2, 1.55, 3.2, .035, index % 3 === 0 ? '#b1cead' : '#c79461', '#efcc8c');
    tile(base, x, 121, 1.55, 3.2, .035, '#b88c5f', '#e6c389');
    const end = x + (x < 0 ? 12 : -12);
    route([[x + .77, 5], [x + .77, 8 + index * .23], [end, 19 + index * .23], [end, 105]], index % 4 === 0 ? '#a1d9c2' : '#aa8158');
  }

  const macroGroups = [
    [-28, 14, '#27514c'], [13, 17, '#224853'], [-25, 42, '#2b5560'],
    [9, 49, '#225750'], [-27, 77, '#315260'], [12, 85, '#3c574f'],
    [-24, 102, '#284e58'], [9, 108, '#28524b'],
  ];
  macroGroups.forEach(([x, z, color]) => memoryBank(x, z, color));

  for (const z of [10, 34, 57, 82, 108]) {
    block(-5.8, z, 10.5, 8.3, 1.03, '#28574e');
    for (let lane = 0; lane < 6; lane += 1) {
      const y = 1.04;
      const px = -5.3 + lane * 1.6;
      tile(raised, px, z + .55, 1.14, 7.15, y, lane % 2 ? '#254a4d' : '#356c60', '#5a9382');
    }
  }

  for (let bus = 0; bus < 12; bus += 1) {
    const x = -35 + bus * .57;
    const right = 30 + bus * .45;
    const bend = 28 + bus * 1.3;
    route([[x, 7], [x, bend], [x + 6, bend + 6], [right - 8, bend + 6],
      [right, bend + 14], [right, 124]], bus % 3 === 0 ? '#9edbc6' : '#b28663');
  }
  for (let z = 8; z < 122; z += 3.1) {
    for (const x of [-35.2, 34.2]) tile(base, x, z, 1.06, 1.5, .025, '#c69965', '#e4bf84');
  }

  let width;
  let height;
  let stops = [];
  let frame = 0;
  let paused = false;
  let camera;

  function lerp(start, end, fraction) {
    return start + (end - start) * fraction;
  }

  function sample() {
    const offset = window.scrollY;
    if (reduce.matches || stops.at(-1) === 0) return regions[0];
    const next = stops.findIndex(stop => stop > offset);
    if (next < 0) return regions.at(-1);
    if (next === 0) return regions[0];
    const raw = Math.min(1, (offset - stops[next - 1]) / Math.max(1, stops[next] - stops[next - 1]));
    const fraction = raw * raw * (3 - 2 * raw);
    const start = regions[next - 1];
    const end = regions[next];
    return Object.fromEntries(Object.keys(start).map(key => [key, lerp(start[key], end[key], fraction)]));
  }

  function cameraPoint(vertex, camera, yaw, pitch) {
    const x = vertex[0] - camera.x;
    const y = vertex[1] - camera.height;
    const z = vertex[2] - camera.z;
    const sideways = x * yaw.cos - z * yaw.sin;
    const forward = x * yaw.sin + z * yaw.cos;
    return [sideways, y * pitch.cos + forward * pitch.sin, forward * pitch.cos - y * pitch.sin];
  }

  function clipPlane(points, closed) {
    const result = [];
    const near = .8;
    for (let i = 0; i < points.length; i += 1) {
      const current = points[i];
      const previous = i === 0 ? (closed ? points.at(-1) : null) : points[i - 1];
      if (previous && (current[2] >= near) !== (previous[2] >= near)) {
        const fraction = (near - previous[2]) / (current[2] - previous[2]);
        result.push([lerp(previous[0], current[0], fraction), lerp(previous[1], current[1], fraction), near]);
      }
      if (current[2] >= near) result.push(current);
      else if (!closed && result.length && result.at(-1) !== null) result.push(null);
    }
    return result;
  }

  function draw() {
    frame = 0;
    if (!reduce.matches && (!paused || !camera)) camera = sample();
    const active = reduce.matches ? regions[0] : camera;
    const yaw = { sin: Math.sin(active.yaw), cos: Math.cos(active.yaw) };
    const pitch = { sin: Math.sin(active.pitch), cos: Math.cos(active.pitch) };
    const focal = Math.max(height * .82, width * .56);

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#081523');
    sky.addColorStop(.43, '#172f42');
    sky.addColorStop(1, '#07131f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.lineJoin = 'round';

    function paint(surface) {
      const vertices = surface.points.map(vertex => cameraPoint(vertex, active, yaw, pitch));
      const clipped = clipPlane(vertices, Boolean(surface.fill));
      if (clipped.length < 2) return;
      ctx.beginPath();
      let penDown = false;
      for (const vertex of clipped) {
        if (!vertex) {
          penDown = false;
          continue;
        }
        const sx = width * .52 + focal * vertex[0] / vertex[2];
        const sy = height * .49 - focal * vertex[1] / vertex[2];
        if (penDown) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
        penDown = true;
      }
      if (surface.fill) {
        ctx.closePath();
        ctx.fillStyle = surface.fill;
        ctx.fill();
      }
      if (surface.stroke) {
        ctx.strokeStyle = surface.stroke;
        ctx.lineWidth = surface.fill ? .85 : 1.2;
        ctx.stroke();
      }
    }

    base.forEach(paint);
    raised.forEach(paint);
    const fog = ctx.createLinearGradient(0, 0, 0, height);
    fog.addColorStop(0, '#07131ffe');
    fog.addColorStop(.29, '#07131f73');
    fog.addColorStop(.58, '#07131f00');
    fog.addColorStop(1, '#07131f85');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, width, height);
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const flightLimit = Math.max(0, document.documentElement.scrollHeight - height);
    const offsets = panels.map((panel, index) => index === 0 ? 0
      : Math.max(0, panel.getBoundingClientRect().top + window.scrollY - height * .3));
    const last = Math.max(1, offsets.at(-1));
    stops = offsets.map(offset => offset / last * flightLimit);
    requestDraw();
  }

  function updateToggle() {
    const spanish = document.querySelector('.exhibit-intro').lang === 'es';
    toggle.hidden = reduce.matches;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', spanish ? 'Pausar el vuelo sobre el chip' : 'Pause chip flyover');
    toggle.textContent = spanish ? (paused ? 'Reanudar vuelo' : 'Pausar vuelo')
      : (paused ? 'Resume flyover' : 'Pause flyover');
  }

  raised.sort((a, b) => b.order - a.order);
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateToggle();
    requestDraw();
  });
  window.addEventListener('scroll', () => {
    if (!paused && !reduce.matches) requestDraw();
  }, { passive: true });
  new ResizeObserver(resize).observe(document.body);
  window.addEventListener('resize', resize);
  reduce.addEventListener('change', () => {
    updateToggle();
    requestDraw();
  });
  document.addEventListener('exhibit-language', updateToggle);
  updateToggle();
  resize();
})();
