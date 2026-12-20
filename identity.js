// Build a mesh when the selected model changes. Only its projection changes per frame.
(() => {
  const panel = document.querySelector('#sculpture');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const controls = document.querySelector('.identity-controls');
  const tabs = controls.querySelectorAll('[aria-controls]');
  const motion = controls.querySelector('.motion-switch');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const vertices = [];
  const faces = [];
  const {sin, cos, hypot} = Math;

  function surface(rows, columns, point) {
    const start = vertices.length;
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        vertices.push(point(row / rows, col / columns));
        if (row === rows || col === columns) continue;
        const a = start + row * (columns + 1) + col;
        const d = a + columns + 1;
        faces.push({a, b: a + 1, c: d + 1, d});
      }
    }
  }

  // Sweep a circular cross section along a curve using its tangent.
  function tube(curve, radius, rows, sides) {
    surface(rows, sides, (u, v) => {
      const [x,y,z] = curve(u);
      const [x1,y1,z1] = curve(u + .00001);
      const dx = x1 - x, dy = y1 - y, dz = z1 - z;
      const planar = hypot(dx, dy);
      const length = hypot(planar, dz);
      const a = tau * v;
      const nx = (-dy * cos(a) - dx * dz / length * sin(a)) / planar;
      const ny = (dx * cos(a) - dy * dz / length * sin(a)) / planar;
      const nz = planar / length * sin(a);
      return {x: x + radius*nx, y: y + radius*ny, z: z + radius*nz, nx, ny, nz};
    });
  }

  function helix(u, phase) {
    const t = 1.6 * tau * u + phase;
    return [1.28 * cos(t), 6*u - 3, 1.28 * sin(t)];
  }

  const models = {
    'Trefoil Knot'() {
      tube(u => {
        const t = u*tau;
        return [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -sin(3*t)];
      }, .64, 120, 20);
    },
    'Sphere'() {
      surface(32, 48, (u, v) => {
        const nx = sin(u*Math.PI)*cos(v*tau);
        const ny = cos(u*Math.PI);
        const nz = sin(u*Math.PI)*sin(v*tau);
        return {x: nx*3, y: ny*3, z: nz*3, nx, ny, nz};
      });
    },
    'DNA Helix'() {
      for (const phase of [0, Math.PI]) tube(u => helix(u, phase), .25, 80, 12);
      for (let i = 0; i < 17; i++) {
        const [x,y,z] = helix((i+.5)/17, 0);
        tube(u => [x*(2*u-1), y, z*(2*u-1)], .09, 4, 8);
      }
    },
    'Torus'() {
      tube(u => [2.3*cos(tau*u), 2.3*sin(tau*u), 0], 1.05, 72, 28);
    },
    'Cube'() {
      for (let axis = 0; axis < 3; axis++) {
        for (const sign of [-1, 1]) {
          surface(14, 14, (u,v) => {
            const coords = [0,0,0];
            coords[axis] = sign;
            coords[(axis+1)%3] = 2*u-1;
            coords[(axis+2)%3] = 2*v-1;
            const [x,y,z] = coords.map(value => value*2);
            const normal = [0,0,0];
            normal[axis] = sign;
            return {x,y,z,nx: normal[0],ny: normal[1],nz: normal[2]};
          });
        }
      }
    }
  };
  const globe = createGlobe(canvas, ctx, draw);
  const locate = panel.querySelector('#locate');
  const names = ['Data Globe', ...Object.keys(models)];
  let model = 0;
  function changeModel(delta) {
    model = (model + delta + names.length) % names.length;
    vertices.length = faces.length = 0;
    const isGlobe = model === 0;
    locate.hidden = panel.querySelector('.globe-hint').hidden = !isGlobe;
    panel.classList.toggle('is-globe', isGlobe);
    canvas.tabIndex = isGlobe ? 0 : -1;
    canvas.setAttribute('aria-hidden', String(!isGlobe));
    canvas.setAttribute('aria-label', 'Data globe. Drag or use arrow keys to rotate. Illustrative paths from Bangkok.');
    if (isGlobe) globe.reset();
    else models[names[model]]();
    panel.querySelector('.knot-label').textContent = names[model];
    rotation = 0;
    draw();
  }
  const [previous, next] = panel.querySelectorAll('.model-controls button');
  previous.onclick = () => changeModel(-1);
  next.onclick = () => changeModel(1);
  locate.onclick = () => { globe.reset(); draw(); };
  panel.addEventListener('show-globe', () => { selectView(tabs[0]); changeModel(-model); });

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

  function draw(dt = 0) {
    const {width, height} = canvas;
    const scale = Math.min(width, height) / 7.65;
    const cx = cos(tilt), sx = sin(tilt), cy = cos(angle), sy = sin(angle);
    const cr = cos(rotation), sr = sin(rotation);
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;
    if (!model) return globe.draw(dt);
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
      const shade = Math.max(0, Math.min(63, Math.round(5 + 53 * light ** 2 + f.depth)));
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
      rotation += Math.min(50, now - last) * .00015;
      angle += (.22 + pointerX - angle) * .12;
      tilt += (-.35 + pointerY - tilt) * .12;
      draw(Math.min(50, now-last));
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    motion.hidden = panel.hidden;
    motion.textContent = paused ? '▶' : 'Ⅱ';
    motion.setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation');
    if (visible && !panel.hidden && !paused && !document.hidden && !document.querySelector('dialog[open]')) frame = requestAnimationFrame(animate);
  }
  function selectView(active) {
    for (const tab of tabs) {
      const target = document.getElementById(tab.getAttribute('aria-controls'));
      target.hidden = tab !== active;
      tab.setAttribute('aria-pressed', String(tab === active));
      if (!target.hidden && target.id === 'terminal') target.querySelector('input').focus({preventScroll:true});
    }
    sync();
  }
  tabs.forEach(tab => tab.onclick = () => selectView(tab));
  motion.onclick = () => { paused = !paused; sync(); };
  preference.onchange = () => { paused = preference.matches; sync(); };
  document.addEventListener('visibilitychange', sync);
  const layers = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(dialog => layers.observe(dialog, {attributes:true, attributeFilter:['open']}));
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
  changeModel(0);
  selectView(tabs[0]);
})();
