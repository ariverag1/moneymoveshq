(() => {
  const canvas = document.querySelector('.asic-flyover');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const signals = document.querySelector('.asic-signals');
  const signalCtx = signals.getContext('2d');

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
  const signalRoutes = [];
  const crossings = [];
  const crossingRows = [[9, 23], [31, 45.5], [53, 68], [75, 90.6], [97, 105]];
  const point = (x, z, y = 0) => [x, y, z];

  function face(target, points, fill, stroke = null) {
    target.push({ points, fill, stroke, order: points.reduce((total, vertex) => total + vertex[2], 0) / points.length });
  }

  function tile(target, x, z, w, d, y, fill, stroke) {
    face(target, [point(x, z, y), point(x + w, z, y), point(x + w, z + d, y), point(x, z + d, y)], fill, stroke);
  }

  function route(points, color, channel = null, elevation = .015) {
    const vertices = points.map(([x, z]) => point(x, z, elevation));
    face(base, vertices, null, color);
    if (!channel) return;
    const distances = [0];
    vertices.slice(1).forEach((vertex, index) => {
      const previous = vertices[index];
      distances.push(distances.at(-1) + Math.hypot(vertex[0] - previous[0], vertex[2] - previous[2]));
    });
    return { vertices, distances, length: distances.at(-1), channel };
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
  // The cross-die traces span above routing channels between the raised blocks.
  for (const [z, crossZ] of crossingRows) {
    const crossDie = route([[-9, crossZ], [9, crossZ]], '#a77c51', 'cross-die', .085);
    for (let lane = 0; lane < 5; lane += 1) {
      for (const side of [-1, 1]) {
        const x = side * (6 + lane * .34);
        const jog = side * .6;
        const vertical = route([[x, z], [x, z + 5], [x + jog, z + 6], [x + jog, z + 15],
          [x, z + 16], [x, z + 21]], lane % 2 ? '#9c7655' : '#527e79', `${side}:${z}`);
        signalRoutes.push(vertical);
        const afterElbow = Math.max(0, crossZ - z - 15);
        const verticalDistance = crossZ - z + (1 + afterElbow) * (Math.hypot(.6, 1) - 1);
        const crossX = x + jog * (1 - afterElbow);
        crossings.push({ vertical, verticalDistance, crossDie, horizontalDistance: crossX + 9 });
      }
    }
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
  let projection;
  let timer;
  let signalFrame = 0;
  let pulses = [];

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
    const toScreen = ([x, y, depth]) => [width * .52 + focal * x / depth, height * .49 - focal * y / depth];
    const toCamera = vertex => cameraPoint(vertex, active, yaw, pitch);
    projection = { toCamera, toScreen };

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#081523');
    sky.addColorStop(.43, '#172f42');
    sky.addColorStop(1, '#07131f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.lineJoin = 'round';

    function paint(surface) {
      const vertices = surface.points.map(toCamera);
      const clipped = clipPlane(vertices, Boolean(surface.fill));
      if (clipped.length < 2) return;
      ctx.beginPath();
      let penDown = false;
      for (const vertex of clipped) {
        if (!vertex) {
          penDown = false;
          continue;
        }
        const [sx, sy] = toScreen(vertex);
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
    if (pulses.length) drawSignals(performance.now());
  }

  function pointAlong(route, travel) {
    const end = route.distances.findIndex(distance => distance >= travel);
    if (end <= 0) return end === 0 ? route.vertices[0] : route.vertices.at(-1);
    const start = route.distances[end - 1];
    const amount = (travel - start) / (route.distances[end] - start);
    return route.vertices[end - 1].map((axis, i) => lerp(axis, route.vertices[end][i], amount));
  }

  function activeSignals() {
    return signalCtx && !paused && !reduce.matches && !document.hidden;
  }

  function drawSignals(now) {
    signalCtx.clearRect(0, 0, width, height);
    if (!projection) return;
    const { toCamera, toScreen } = projection;
    pulses = pulses.filter(pulse => now - pulse.start < pulse.duration);

    for (const pulse of pulses) {
      const progress = (now - pulse.start) / pulse.duration;
      if (progress < 0) continue;
      const distance = pulse.from + progress * pulse.run;
      const tip = toCamera(pointAlong(pulse.route, distance));
      if (tip[2] < .8) continue;
      const opacity = Math.min(1, progress * 7, (1 - progress) * 6);
      const trail = [];
      for (let step = 9; step >= 0; step -= 1) {
        trail.push(toCamera(pointAlong(pulse.route, Math.max(0, distance - step * .28))));
      }

      signalCtx.beginPath();
      let penDown = false;
      for (const vertex of clipPlane(trail, false)) {
        if (!vertex) {
          penDown = false;
          continue;
        }
        const [x, y] = toScreen(vertex);
        if (penDown) signalCtx.lineTo(x, y);
        else signalCtx.moveTo(x, y);
        penDown = true;
      }

      signalCtx.lineCap = 'round';
      signalCtx.strokeStyle = pulse.color;
      signalCtx.globalAlpha = .21 * opacity;
      signalCtx.lineWidth = 6;
      signalCtx.stroke();
      signalCtx.globalAlpha = .92 * opacity;
      signalCtx.lineWidth = 1.7;
      signalCtx.stroke();
      const [x, y] = toScreen(tip);
      signalCtx.beginPath();
      signalCtx.arc(x, y, 2, 0, Math.PI * 2);
      signalCtx.fillStyle = '#f1fff9';
      signalCtx.fill();
    }
    signalCtx.globalAlpha = 1;
  }

  function animateSignals(now) {
    signalFrame = 0;
    if (!activeSignals()) return;
    drawSignals(now);
    if (pulses.length) signalFrame = requestAnimationFrame(animateSignals);
    else queueBurst(1100 + Math.random() * 2600);
  }

  function crossingPulses(now) {
    if (Math.random() >= .65) return [];
    const { toCamera, toScreen } = projection;
    const visible = crossings.filter(({ vertical, verticalDistance }) => {
      const vertex = toCamera(pointAlong(vertical, verticalDistance));
      if (vertex[2] < 1) return false;
      const [x, y] = toScreen(vertex);
      return x > width * .12 && x < width * .88 && y > height * .35 && y < height * .88;
    });
    if (!visible.length) return [];

    const { vertical, verticalDistance, crossDie, horizontalDistance } = visible[Math.floor(Math.random() * visible.length)];
    // Both heads reach the intersection halfway through their runs.
    return [[vertical, verticalDistance, '#83f5d6'], [crossDie, horizontalDistance, '#f0bc7d']]
      .map(([route, distance, color]) => {
        const halfRun = Math.min(3.4, distance, route.length - distance);
        return { route, from: distance - halfRun, run: halfRun * 2, start: now + 80, duration: 1090, color };
      });
  }

  function queueBurst(delay) {
    timer = setTimeout(() => {
      timer = undefined;
      if (!activeSignals() || !projection) return;
      const { toCamera, toScreen } = projection;
      const available = signalRoutes.flatMap(route => {
        const chosen = [];
        for (const from of [3, 8, 13]) {
          const vertex = toCamera(pointAlong(route, from));
          if (vertex[2] < 1) continue;
          const [x, y] = toScreen(vertex);
          if (x > 14 && x < width - 14 && y > height * .3 && y < height - 28) {
            chosen.push({ route, from });
            break;
          }
        }
        return chosen;
      });
      const channels = new Map();
      for (const candidate of available) {
        const key = candidate.route.channel;
        if (!channels.has(key)) channels.set(key, []);
        channels.get(key).push(candidate);
      }

      const now = performance.now();
      pulses = crossingPulses(now);
      const occupiedRoutes = new Set(pulses.map(pulse => pulse.route));
      for (const [key, routes] of channels) {
        const free = routes.filter(candidate => !occupiedRoutes.has(candidate.route));
        if (free.length) channels.set(key, free);
        else channels.delete(key);
      }

      for (let burst = 0; burst < 2 && channels.size; burst += 1) {
        const groups = [...channels.entries()];
        const largest = Math.max(...groups.map(([, routes]) => routes.length));
        const candidates = groups.filter(([, routes]) => routes.length >= Math.min(3, largest));
        const [key, routes] = candidates[Math.floor(Math.random() * candidates.length)];
        const color = burst === 0 ? '#83f5d6' : '#f0bc7d';
        const duration = 950 + Math.random() * 260;
        for (let lane = 0; lane < 3 && routes.length && pulses.length < 6; lane += 1) {
          const [{ route, from }] = routes.splice(Math.floor(Math.random() * routes.length), 1);
          pulses.push({ route, from, run: Math.min(8, route.length - from), start: now + burst * 250 + lane * 63,
            duration, color });
        }
        if (!routes.length || channels.size > 1) channels.delete(key);
      }
      signalFrame = requestAnimationFrame(animateSignals);
    }, delay);
  }

  function syncSignals() {
    clearTimeout(timer);
    cancelAnimationFrame(signalFrame);
    pulses = [];
    if (signalCtx) signalCtx.clearRect(0, 0, width || 0, height || 0);
    if (activeSignals()) queueBurst(500);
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
    if (signalCtx) {
      signals.width = canvas.width;
      signals.height = canvas.height;
      signalCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const flightLimit = Math.max(0, document.documentElement.scrollHeight - height);
    const flightStart = Math.min(flightLimit, Math.max(0,
      panels[0].getBoundingClientRect().top + window.scrollY - height));
    const offsets = panels.map((panel, index) => index === 0 ? 0
      : Math.max(0, panel.getBoundingClientRect().top + window.scrollY - height * .3 - flightStart));
    const last = Math.max(1, offsets.at(-1));
    stops = offsets.map(offset => flightStart + offset / last * (flightLimit - flightStart));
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
    syncSignals();
    requestDraw();
  });
  window.addEventListener('scroll', () => {
    if (!paused && !reduce.matches) requestDraw();
  }, { passive: true });
  new ResizeObserver(resize).observe(document.body);
  window.addEventListener('resize', resize);
  reduce.addEventListener('change', () => {
    updateToggle();
    syncSignals();
    requestDraw();
  });
  document.addEventListener('visibilitychange', syncSignals);
  document.addEventListener('exhibit-language', updateToggle);
  updateToggle();
  resize();
  syncSignals();
})();
