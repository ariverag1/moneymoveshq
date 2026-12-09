(() => {
  const mascot = document.querySelector('.yorkie-mascot');
  const figure = mascot.querySelector('.yorkie-figure');
  const canvas = figure.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return;

  const vertex = `
    attribute vec3 unit;
    uniform vec3 center, size;
    uniform vec2 view;
    uniform float turn, taper;
    varying vec3 surface, normal;

    vec2 rotate(vec2 v, float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a)) * v;
    }

    vec3 camera(vec3 v) {
      v.xz = rotate(v.xz, view.x);
      v.yz = rotate(v.yz, view.y);
      return v;
    }

    void main() {
      surface = unit;
      vec3 p = unit * size;
      p.xz *= 1.0 - taper * unit.y;
      p.xy = rotate(p.xy, turn);
      p += center - vec3(0.10, 0.77, 0.0);
      p = camera(p);
      gl_Position = vec4(p.xy * 0.9, -p.z * 0.29, 1.0);

      vec3 n = normalize(unit / size);
      n.xy = rotate(n.xy, turn);
      normal = camera(n);
    }`;

  const fragment = `
    precision mediump float;
    uniform vec3 pigment;
    uniform float ball, shine;
    varying vec3 surface, normal;
    void main() {
      vec3 n = normalize(normal);
      vec3 light = normalize(vec3(-0.45, 0.7, 0.82));
      float diffuse = max(0.0, dot(n, light));
      float glint = pow(max(0.0, dot(n, normalize(light + vec3(0.0, 0.0, 1.0)))), 22.0);
      float stripe = ball * (1.0 - smoothstep(0.065, 0.13, abs(surface.y)));
      vec3 paint = mix(pigment, vec3(0.97, 0.71, 0.33), stripe);
      gl_FragColor = vec4(paint * (0.54 + 0.46 * diffuse) + glint * shine, 1.0);
    }`;

  function makeShader(kind, source) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, makeShader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, makeShader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  const vertices = [];
  const rows = 12;
  const columns = 16;

  function spherePoint(row, column) {
    const polar = Math.PI * row / rows;
    const azimuth = 2 * Math.PI * column / columns;
    return [Math.sin(polar) * Math.cos(azimuth), Math.cos(polar), Math.sin(polar) * Math.sin(azimuth)];
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = spherePoint(row, column);
      const b = spherePoint(row + 1, column);
      const c = spherePoint(row, column + 1);
      const d = spherePoint(row + 1, column + 1);
      vertices.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  }

  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const unit = gl.getAttribLocation(program, 'unit');
  gl.enableVertexAttribArray(unit);
  gl.vertexAttribPointer(unit, 3, gl.FLOAT, false, 0, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const uniform = Object.fromEntries(
    ['center', 'size', 'view', 'turn', 'taper', 'pigment', 'ball', 'shine']
      .map(name => [name, gl.getUniformLocation(program, name)]),
  );

  const coat = [0.22, 0.25, 0.29];
  const darkCoat = [0.13, 0.15, 0.19];
  const tan = [0.79, 0.47, 0.22];
  const gold = [0.95, 0.68, 0.39];
  const cream = [0.96, 0.77, 0.52];
  const innerEar = [0.72, 0.37, 0.27];
  const ink = [0.055, 0.04, 0.035];
  const aqua = [0.14, 0.71, 0.67];

  function part(center, size, color, turn = 0, taper = 0, ball = 0, shine = 0.08) {
    gl.uniform3fv(uniform.center, center);
    gl.uniform3fv(uniform.size, size);
    gl.uniform3fv(uniform.pigment, color);
    gl.uniform1f(uniform.turn, turn);
    gl.uniform1f(uniform.taper, taper);
    gl.uniform1f(uniform.ball, ball);
    gl.uniform1f(uniform.shine, shine);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 3);
  }

  function draw(time, reacting) {
    const wave = Math.sin(time * 3);
    const play = Math.pow(Math.max(0, Math.sin(time * 1.7)), 12);
    const lift = wave * 0.018 + (reacting ? 0.065 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(uniform.view, 0.33 + 0.11 * wave, 0.23);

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
      part([eyeX, h + 0.045, 0.639], [0.075, 0.086, 0.043], ink, 0, 0, 0, 0.23);
      part([eyeX - 0.018, h + 0.069, 0.675], [0.019, 0.021, 0.01], cream);
      part([-0.17 + side * 0.105, h - 0.125, 0.63], [0.15, 0.13, 0.135], cream, side * 0.30);
      part([-0.17 + side * 0.25, h - 0.14, 0.49], [0.13, 0.19, 0.13], tan, side * 0.29);
    }

    part([-0.17, h - 0.16, 0.746], [0.09, reacting ? 0.067 : 0.035, 0.038], ink);
    if (reacting) part([-0.17, h - 0.185, 0.772], [0.041, 0.028, 0.018], innerEar);
    part([-0.17, h - 0.055, 0.771], [0.093, 0.065, 0.061], ink, 0, 0, 0, 0.32);

    part([0.49 + play * 0.22, 0.16 + play * 0.035, 0.55], [0.16, 0.16, 0.16], aqua, play * -2.5, 0, 1, 0.3);
  }

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let frame = 0;
  let lastDraw = -Infinity;
  let failed = false;

  function animate(timestamp) {
    frame = 0;
    if (failed || mascot.hidden || document.hidden) return;
    if (timestamp - lastDraw >= 1000 / 30 || !motion.matches) {
      lastDraw = timestamp;
      draw(motion.matches ? timestamp / 1000 : 0, motion.matches && mascot.classList.contains('is-barking'));
    }
    if (motion.matches) frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!failed && !mascot.hidden && !document.hidden) frame = requestAnimationFrame(animate);
  }

  canvas.addEventListener('webglcontextlost', () => {
    failed = true;
    refresh();
    figure.classList.remove('has-model');
  });
  new MutationObserver(refresh).observe(mascot, { attributeFilter: ['hidden', 'class'] });
  motion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  draw(0, false);
  figure.classList.add('has-model');
  refresh();
})();
