// Contact actions stay local. Only the existing mailto form prepares a draft.
(() => {
  const contact = document.querySelector('#contact');
  const compose = contact.querySelector('#compose');
  const panel = contact.querySelector('#message-panel');
  const address = contact.querySelector('.email-link').href.slice('mailto:'.length);
  const copy = contact.querySelector('#copy-email');
  const status = contact.querySelector('#copy-result');
  contact.querySelector('.mission-resume').href = document.querySelector('.nav-resume').href;
  if (panel.showModal) {
    compose.hidden = false;
    compose.onclick = () => {
      panel.showModal();
      contact.querySelector('#name').focus({preventScroll:true});
    };
    panel.querySelector('.message-head button').onclick = () => panel.close();
    panel.addEventListener('click', event => {
      if (event.target !== panel) return;
      const rect = panel.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) panel.close();
    });
    window.addEventListener('hashchange', () => { if (panel.open) panel.close(); });
  }
  copy.hidden = false;
  let reset;
  copy.onclick = async () => {
    clearTimeout(reset);
    status.classList.add('atlas-sr');
    try {
      await navigator.clipboard.writeText(address);
      copy.classList.add('copied');
      copy.querySelector('span').textContent = 'Copied';
      status.textContent = 'Email address copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(contact.querySelector('.email-link span'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.classList.remove('atlas-sr');
      status.textContent = 'Copy the selected address.';
    }
    reset = setTimeout(() => {
      copy.classList.remove('copied');
      copy.querySelector('span').textContent = 'Copy';
      status.textContent = '';
      status.classList.add('atlas-sr');
    },2400);
  };

  // Plot the same Natural Earth land bands as the atlas on a flat, regular dot grid.
  const map = contact.querySelector('.signal-map');
  const canvas = map.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context || typeof landBands === 'undefined') return;
  const project = (lon, lat) => [450 + lon * 2.36, 266 - lat * 2.72];
  const [x, y] = project(100.50,13.75);
  function drawLand() {
    const color = getComputedStyle(map).color;
    context.setTransform(2,0,0,2,0,0);
    context.clearRect(0,0,900,480);
    context.fillStyle = color;
    landBands.forEach(([samples,...ranges], row) => {
      const latitude = row * 1.5 - 89.25;
      if (latitude < -58) return;
      for (let column = 0; column < 210; column++) {
        const fraction = (column + .5) / 210;
        const index = Math.floor(fraction * samples);
        if (!ranges.some((start,i) => i%2 === 0 && index >= start && index < ranges[i+1])) continue;
        const [px,py] = project(fraction * 360 - 180, latitude);
        const distance = Math.hypot(px-x,py-y);
        const grain = Math.sin(column*57 + row*31) * .07;
        context.globalAlpha = .31 + .36 * Math.exp(-distance/210) + grain;
        context.beginPath();
        context.arc(px,py,1.32,0,Math.PI*2);
        context.fill();
      }
    });
    context.globalAlpha = 1;
  }
  drawLand();
  // Only a theme change requires repainting the static land layer.
  let light = document.body.classList.contains('light');
  new MutationObserver(() => {
    if (light !== document.body.classList.contains('light')) {
      light = !light;
      drawLand();
    }
  }).observe(document.body,{attributes:true,attributeFilter:['class']});

  // Decorative routes, not network activity. All pulses originate at Bangkok.
  const svg = map.querySelector('.signal-field > svg');
  const draw = (tag, attributes, parent = svg) => {
    const node = document.createElementNS(svg.namespaceURI,tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    parent.append(node);
    return node;
  };
  const glow = draw('radialGradient',{id:'bkk-aura'},draw('defs',{}));
  draw('stop',{offset:0,'stop-color':'currentColor','stop-opacity':.48},glow);
  draw('stop',{offset:1,'stop-color':'currentColor','stop-opacity':0},glow);
  draw('circle',{cx:x,cy:y,r:62,fill:'url(#bkk-aura)'});
  const lines = draw('g',{class:'signal-lines'});
  for (const r of [43,85,127]) {
    draw('circle',{cx:x,cy:y,r,'stroke-dasharray':r===85?'2 6':'none',opacity:.16},lines);
  }
  for (let i=0;i<4;i++) {
    const wave = draw('circle',{cx:x,cy:y,r:232,class:'signal-ring'},lines);
    wave.style.setProperty('--delay',(-1.5*i)+'s');
  }
  const cities = [
    // Longitude, latitude, route control point, map label and offset.
    [-74.01,40.71,475,-56,'NYC',-46,4],
    [-.13,51.51,586,54,'LON',-18,-16],
    [-46.63,-23.55,492,128,'SAO',-48,5],
    [18.42,-33.92,514,276,'CPT',-18,25],
    [139.69,35.69,708,137,'TYO',15,3],
    [151.21,-33.87,802,247,'SYD',12,10]
  ];
  cities.forEach(([lon,lat,cx,cy,code,dx,dy],i) => {
    const [tx,ty] = project(lon,lat);
    const d = `M${x},${y} Q${cx},${cy} ${tx},${ty}`;
    draw('path',{d,class:'signal-underlay'},lines);
    draw('path',{d,class:'signal-path'},lines);
    for (const part of ['signal-packet','signal-packet signal-head']) {
      const packet = draw('path',{d,pathLength:100,class:part},lines);
      packet.style.setProperty('--delay',(-i*.93)+'s');
      packet.style.setProperty('--duration',(3 + Math.hypot(tx-x,ty-y)/175)+'s');
    }
    draw('circle',{cx:tx,cy:ty,r:8,fill:'var(--bg)',stroke:'currentColor'});
    draw('circle',{cx:tx,cy:ty,r:3.5,fill:'currentColor'});
    draw('text',{x:tx+dx,y:ty+dy,class:'signal-tag'}).textContent = code;
  });
  const beacon = draw('g',{transform:`translate(${x},${y})`});
  // Fine azimuth marks distinguish the origin from destination nodes.
  for (let angle=0;angle<360;angle+=6) {
    draw('path',{d:angle%30 ? 'M0 36v3' : 'M0 33v8',stroke:'currentColor',
      transform:'rotate('+angle+')',opacity:angle%30 ? .5 : .95},beacon);
  }
  draw('circle',{r:24,fill:'currentColor',opacity:.25},beacon);
  draw('circle',{r:14,fill:'var(--bg)',stroke:'currentColor','stroke-width':2},beacon);
  draw('circle',{r:7,fill:'currentColor'},beacon);
  draw('path',{d:'M-10 12l-42 58v22',stroke:'currentColor',fill:'none','stroke-width':1.5},beacon);
  draw('rect',{x:-92,y:91,width:80,height:35,fill:'currentColor'},beacon);
  draw('text',{x:-52,y:116,fill:'var(--bg)','text-anchor':'middle',
    'font-family':'Consolas, monospace','font-weight':800,'font-size':24,'letter-spacing':2},beacon).textContent='BKK';

  const pause = map.querySelector('#signal-pause');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let paused = false;
  let visible = false;
  function sync() {
    pause.hidden = reduced.matches;
    map.classList.toggle('transmitting', visible && !document.hidden && !paused && !panel.open && !reduced.matches);
  }
  pause.onclick = () => {
    paused = !paused;
    pause.querySelector('path').setAttribute('d',paused?'M5 2l12 8-12 8Z':'M5 3h3v14H5zm7 0h3v14h-3z');
    pause.setAttribute('aria-label',paused?'Play map animation':'Pause map animation');
    sync();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(map);
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
