// A tube swept along a trefoil curve. Build the mesh once, then rotate its vertices.
(() => {
  const panel = document.querySelector('#sculpture');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const controls = document.querySelector('.identity-controls');
  const [view, code, motion] = controls.querySelectorAll('button');
  const profile = document.querySelector('#profile-code');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const rings = 120;
  const sides = 20;
  const tau = Math.PI * 2;
  const vertices = [];
  const faces = [];
  const {sin, cos, hypot} = Math;

  for (let i = 0; i < rings; i++) {
    const t = i * tau / rings;
    const x = sin(t) + 2 * sin(2*t);
    const y = cos(t) - 2 * cos(2*t);
    const z = -sin(3*t);
    const dx = cos(t) + 4 * cos(2*t);
    const dy = -sin(t) + 4 * sin(2*t);
    const dz = -3 * cos(3*t);
    const planar = hypot(dx, dy);
    const length = hypot(planar, dz);
    for (let j = 0; j < sides; j++) {
      const a = j * tau / sides;
      const nx = (-dy * cos(a) - dx * dz / length * sin(a)) / planar;
      const ny = (dx * cos(a) - dy * dz / length * sin(a)) / planar;
      const nz = planar / length * sin(a);
      vertices.push({x: x + .64*nx, y: y + .64*ny, z: z + .64*nz, nx, ny, nz});
      const row = i * sides;
      const next = ((i + 1) % rings) * sides;
      const k = (j + 1) % sides;
      faces.push({a: row+j, b: row+k, c: next+k, d: next+j});
    }
  }

  let angle = .22;
  let tilt = -.35;
  let pointerX = 0;
  let pointerY = 0;
  let rotation = 0;
  let paused = preference.matches;
  let visible = false;
  let last = 0;
  let frame = 0;
  const colors = Array.from({length: 64}, (_, i) => {
    const t = i / 63;
    return 'rgb(' + [15+185*t, 30+225*t, 10+80*t].join(',') + ')';
  });

  function draw() {
    const {width, height} = canvas;
    const scale = Math.min(width, height) / 7.65;
    const cx = cos(tilt), sx = sin(tilt), cy = cos(angle), sy = sin(angle);
    const cr = cos(rotation), sr = sin(rotation);
    ctx.clearRect(0, 0, width, height);
    for (const v of vertices) {
      const x = v.x * cy + v.z * sy;
      const z = v.z * cy - v.x * sy;
      const y = v.y * cx - z * sx;
      v.u = width/2 + (x * cr - y * sr) * scale;
      v.v = height/2 + (x * sr + y * cr) * scale;
      v.depth = v.y * sx + z * cx;
      const normalZ = v.nz * cy - v.nx * sy;
      v.front = v.ny * sx + normalZ * cx;
      v.light = .72*v.front - .55*(v.ny * cx - normalZ * sx) - .28*(v.nx * cy + v.nz * sy);
    }
    for (const f of faces) f.depth = vertices[f.a].depth + vertices[f.c].depth;
    faces.sort((a, b) => a.depth - b.depth);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, scale * .012);
    for (const f of faces) {
      const a = vertices[f.a], b = vertices[f.b], c = vertices[f.c], d = vertices[f.d];
      if (a.front + c.front < -.32) continue;
      const light = Math.max(0, (a.light + c.light) / 2);
      const shade = Math.min(63, Math.round(5 + 53 * light ** 2 + f.depth));
      ctx.beginPath();
      ctx.moveTo(a.u,a.v);
      ctx.lineTo(b.u,b.v);
      ctx.lineTo(c.u,c.v);
      ctx.lineTo(d.u,d.v);
      ctx.closePath();
      ctx.fillStyle = colors[shade];
      ctx.fill();
      ctx.strokeStyle = shade > 26 ? '#18350c' : '#8abb40';
      ctx.stroke();
    }
  }

  function animate(now) {
    if (now - last >= 1000 / 30) {
      rotation += Math.min(50, now - last) * .00023;
      angle += (.22 + pointerX - angle) * .12;
      tilt += (-.35 + pointerY - tilt) * .12;
      draw();
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    motion.hidden = panel.hidden;
    motion.textContent = paused ? '▶' : 'Ⅱ';
    motion.setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation');
    if (visible && !panel.hidden && !paused && !document.hidden) frame = requestAnimationFrame(animate);
  }
  function selectView(showCode) {
    panel.hidden = showCode;
    profile.hidden = !showCode;
    view.setAttribute('aria-pressed', String(!showCode));
    code.setAttribute('aria-pressed', String(showCode));
    sync();
  }
  view.onclick = () => selectView(false);
  code.onclick = () => selectView(true);
  motion.onclick = () => { paused = !paused; sync(); };
  preference.onchange = () => { paused = preference.matches; sync(); };
  document.addEventListener('visibilitychange', sync);
  panel.addEventListener('pointermove', event => {
    const rect = panel.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) / rect.width - .5;
    pointerY = (event.clientY - rect.top) / rect.height - .5;
  });
  panel.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(panel);
  new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    draw();
  }).observe(canvas);
  controls.hidden = false;
  selectView(false);
})();
