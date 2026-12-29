// Keep the original project articles as the source of truth for both views.
function initProjectUniverse(tools, viewer, currentClassic) {
  const page = tools.closest('#projects');
  const root = page.querySelector('.universe');
  const classic = page.querySelector('.project-showcase');
  const views = tools.querySelector('.project-views');
  const [spaceButton, classicButton] = views.querySelectorAll('button');
  const launch = tools.querySelector('.show-launch');
  const stage = root.querySelector('.orbit-stage');
  const slides = stage.querySelector('.orbit-slides');
  const titleButton = root.querySelector('h3 button');
  const dock = root.querySelector('.orbit-dock');
  const rail = root.querySelector('.orbit-rail');
  const strip = root.querySelector('.orbit-strip');
  const tech = root.querySelector('.orbit-tech');
  const scenes = new Map();
  const thumbs = new Map();
  const fullStage = viewer.querySelector('.show-stage');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const cards = [...classic.querySelectorAll('article.project')];
  const pad = n => String(n).padStart(2,'0');
  const title = card => card.querySelector('.project-title').textContent.trim();
  const image = card => card.querySelector('.browser-screen img');
  const cmd = name => dock.querySelector('[data-cmd="' + name + '"]');
  const devices = new Map();
  let collection, active, xray = false, ownsScreen = false, returnFocus;

  // Four layers per project. The explanations come from the same tags as Classic View.
  const layers = {
    traffic: ['Pandas','MySQL','Flask','Chart.js'],
    geo: ['React','MapLibre','FastAPI','PostGIS'],
    expense: ['Flask','MySQL','Python','Chart.js'],
    wellness: ['Next.js','React','FastAPI','PostgreSQL'],
    evolvia: ['React','TypeScript','FastAPI','PostgreSQL'],
    fashion: ['JavaScript','Node.js','Express','MySQL'],
    condo: ['React','TypeScript','Recharts','Local Storage'],
    schema: ['ER/EER Modelling','Relational Schema','Normalization (3NF)','Data Dictionary']
  };
  const blueprint = createProjectBlueprint();
  const detailsToggle = viewer.querySelector('.show-toggle');
  const details = viewer.querySelector('.show-caption');
  const img = fullStage.querySelector('.focus-image img');
  function revealImage(from) {
    if (!motion.matches || xray) return;
    img.getAnimations().forEach(animation => animation.cancel());
    const to = img.getBoundingClientRect();
    const origin = from && to.width ? 'translate(' +
      (from.left + from.width/2 - to.left - to.width/2) + 'px,' +
      (from.top + from.height/2 - to.top - to.height/2) + 'px) scale(' +
      from.width/to.width + ')' : 'scale(.92)';
    img.animate([{transform:origin,opacity:from ? .8 : .25},{transform:'none',opacity:1}],
      {duration:380,easing:'cubic-bezier(.18,.74,.23,1)'});
  }
  let detailsOpen = true;
  function updateDetails() {
    detailsToggle.hidden = xray;
    detailsToggle.setAttribute('aria-expanded',String(!xray && detailsOpen));
    details.hidden = xray || !detailsOpen;
    fullStage.querySelector('.focus-image').hidden = xray;
  }
  detailsToggle.onclick = () => {
    const from = img.getBoundingClientRect();
    detailsOpen = !detailsOpen;
    fullStage.scrollTop = 0;
    updateDetails();
    revealImage(from);
  };
  function layerTags() {
    const tags = [...active.querySelectorAll('.tags li[data-use]')];
    const stack = layers[active.dataset.art];
    const parts = stack ? stack.map(name => tags.find(t => t.textContent.trim() === name)) : tags.slice(0,4);
    return parts.filter(Boolean);
  }
  function setXray(enabled) {
    const leaving = xray && !enabled;
    xray = enabled;
    cmd('preview').setAttribute('aria-pressed',String(!enabled));
    cmd('xray').setAttribute('aria-pressed',String(enabled));
    const target = viewer.open ? fullStage : stage;
    slides.inert = enabled;
    updateDetails();
    if (enabled) blueprint.show(active,target);
    else blueprint.hide();
    if (viewer.open) {
      fullStage.scrollTop = 0;
      if (leaving) revealImage();
    }
  }

  // The Skills list supplies the same local brand marks as the rest of the site.
  const marks = new Map();
  const symbols = {
    Express:'M2 7h10M2 12h8M2 17h10M13 7l9 10M22 7l-9 10',
    Recharts:'M3 3v18h18M6 15l5-6 4 4 6-10',
    'Local Storage':'M3 4h18v16H3zM3 10h18M6 7h3',
    'ER/EER Modelling':'M2 2h8v7H2zM14 15h8v7h-8zM6 9v9h8',
    'Relational Schema':'M2 4h20v16H2zM2 10h20M9 10v10',
    'Normalization (3NF)':'M3 12l6 6L21 5',
    'Data Dictionary':'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
  };
  function renderTech() {
    tech.replaceChildren(...layerTags().map(tag => {
      const name = tag.textContent.trim();
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tech-hint';
      button.setAttribute('aria-description', tag.dataset.use);
      if (marks.has(name)) button.append(marks.get(name).cloneNode(true));
      else if (symbols[name]) {
        button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[name]+'"/></svg>';
      }
      button.append(name);
      return button;
    }));
  }
  document.addEventListener('DOMContentLoaded', () => {
    for (const icon of document.querySelectorAll('#skill-list li .tech-mark')) {
      marks.set(icon.closest('li').textContent.trim(), icon);
    }
    // Classic artwork is built by project-art.js after the carousel initializes.
    for (const [card, scene] of scenes) {
      const artwork = card.querySelector('.project-art');
      if (artwork) scene.append(artwork.cloneNode(true));
    }
    renderTech();
  });

  cards.forEach(card => {
    const scene = document.createElement('div');
    scene.className = 'orbit-scene';
    scene.dataset.art = card.dataset.art;
    scene.setAttribute('aria-hidden','true');
    stage.prepend(scene);
    scenes.set(card,scene);

    const device = document.createElement('button');
    device.type = 'button';
    device.className = 'orbit-device';
    device.dataset.kind = card.dataset.art;
    device.innerHTML = `<span class="orbit-frame">
      <span class="orbit-panel"></span><span class="orbit-mirror"></span>
    </span><span class="orbit-name"></span>`;
    const img = image(card).cloneNode();
    img.draggable = false;
    img.alt = '';
    device.querySelector('.orbit-panel').append(img);
    device.querySelector('.orbit-mirror').append(img.cloneNode());
    device.querySelector('.orbit-name').textContent = title(card);
    device.onclick = () => {
      if (card === active) openViewer();
      else select(card);
    };
    devices.set(card, device);
    slides.append(device);

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.title = title(card);
    tile.setAttribute('aria-label', 'Select ' + title(card));
    tile.append(img.cloneNode());
    tile.onclick = () => select(card);
    thumbs.set(card,tile);
    strip.append(tile);
  });
  function centerThumbnail() {
    const tile = thumbs.get(active);
    if (!strip.clientWidth || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({left:tile.offsetLeft+(tile.offsetWidth-strip.clientWidth)/2,
      behavior:motion.matches ? 'smooth' : 'instant'});
  }
  new ResizeObserver(centerThumbnail).observe(strip);
  function select(card, from) {
    const changed = active !== card;
    if (!page.hidden && (changed || viewer.open)) portfolioVisit.record('project:'+card.dataset.art);
    active = card;
    const index = collection.indexOf(card);
    const total = collection.length;
    const label = card.closest('[data-project-carousel]').querySelector('h3').textContent + ' / ' + card.dataset.category;
    const hadFocus = slides.contains(document.activeElement);
    strip.hidden = total < 2;
    devices.forEach((device,item) => {
      const i = collection.indexOf(item);
      const tile = thumbs.get(item);
      tile.hidden = i < 0;
      tile.setAttribute('aria-pressed', String(item === active));
      scenes.get(item).classList.toggle('lit', item === active);
      let offset = i - index;
      if (Math.abs(offset) > total/2) offset -= Math.sign(offset)*total;
      const visible = i !== -1 && Math.abs(offset) <= 1;
      device.inert = !visible;
      if (visible && offset) device.dataset.side = offset;
      device.dataset.slot = visible ? String(offset) : 'away';
      device.setAttribute('aria-label', (offset ? 'Select ' : 'Enlarge ') + title(item));
    });
    centerThumbnail();
    if (hadFocus && !viewer.open) devices.get(active).focus({preventScroll:true});
    titleButton.textContent = title(card);
    const subtitle = card.querySelector('.project-subtitle');
    const caption = root.querySelector('.orbit-label');
    root.querySelector('.project-subtitle')?.remove();
    caption.textContent = subtitle ? card.querySelector('.eyebrow').textContent : label;
    if (subtitle) titleButton.closest('h3').after(subtitle.cloneNode(true));
    renderTech();
    if (changed && motion.matches && !viewer.open && root.getClientRects().length) {
      const heading = titleButton.closest('h3');
      heading.getAnimations().forEach(effect => effect.cancel());
      heading.animate([{opacity:0,translate:'0 9px',clipPath:'inset(0 0 85% 0)'},
        {opacity:1,translate:'0 0',clipPath:'inset(-8px)'}],
        {duration:420,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
    dock.querySelector('.orbit-count').textContent = pad(index+1) + ' / ' + pad(total);
    cmd('prev').disabled = cmd('next').disabled = total < 2;
    const target = viewer.open ? viewer : root;
    target.querySelector('.show-links').replaceChildren(...Array.from(card.querySelectorAll('.project-links a, .study-launch'), link => {
      const action = link.cloneNode(true);
      if (action.matches('a')) action.removeAttribute('class');
      return action;
    }));
    if (viewer.open) {
      viewer.dataset.art = card.dataset.art;
      viewer.querySelector('.show-label').textContent = label;
      details.scrollTop = 0;
      viewer.querySelector('h2').textContent = title(card);
      img.src = image(card).src;
      img.alt = image(card).alt;
      details.querySelector('p').textContent = card.querySelector('.project-content > p:not(.eyebrow)').textContent;
      details.querySelector('ul').replaceChildren(...Array.from(card.querySelectorAll('.tags li'), tag => tag.cloneNode(true)));
      revealImage(from);
    }
    setXray(xray);
  }
  function refresh() {
    collection = cards.filter(card => !card.hidden);
    select(collection.includes(active) ? active : collection[0]);
  }
  function step(n) {
    if (collection.length < 2) return;
    select(collection[(collection.indexOf(active) + n + collection.length) % collection.length]);
  }
  function openClassic() {
    if (xray) setXray(false);
    root.hidden = true;
    classic.hidden = launch.hidden = false;
    spaceButton.setAttribute('aria-pressed','false');
    classicButton.setAttribute('aria-pressed','true');
  }
  function syncClassic() {
    const group = active.closest('[data-project-carousel]');
    const i = [...group.querySelectorAll('article.project')].indexOf(active);
    group.querySelectorAll('.project-picker button')[i].click();
  }
  function openSpace() {
    classic.hidden = launch.hidden = true;
    root.hidden = false;
    spaceButton.setAttribute('aria-pressed','true');
    classicButton.setAttribute('aria-pressed','false');
    active = currentClassic();
    refresh();
  }
  classicButton.onclick = () => {
    if (root.hidden) return;
    if (active.closest('#team-projects') && !page.querySelector('#personal-projects').hidden) {
      titleButton.click();
    } else syncClassic();
  };
  spaceButton.onclick = () => { if (root.hidden) openSpace(); };
  titleButton.onclick = () => {
    syncClassic();
    const group = active.closest('[data-project-carousel]');
    group.querySelector('.project-grid').focus({preventScroll:true});
    group.scrollIntoView({block:'start',behavior:motion.matches?'smooth':'instant'});
  };

  // One dock, moved into the native modal so focus and shortcuts stay together.
  function openViewer() {
    if (viewer.open) return;
    returnFocus = document.activeElement;
    const from = root.hidden ? null : devices.get(active).getBoundingClientRect();
    detailsOpen = true;
    updateDetails();
    viewer.append(dock);
    viewer.showModal();
    select(root.hidden ? currentClassic() || collection[0] : active, from);
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        ownsScreen = true;
        if (!viewer.open && document.fullscreenElement) document.exitFullscreen();
      }).catch(() => { /* The modal already fills the viewport. */ });
    }
  }
  linkImageMotion(viewer,img,()=>root.hidden ? image(active) : devices.get(active)?.querySelector('.orbit-panel img'),false);
  launch.onclick = openViewer;
  viewer.querySelector('.show-close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    if (ownsScreen && document.fullscreenElement) document.exitFullscreen();
    ownsScreen = false;
    rail.append(dock);
    if (root.hidden) { setXray(false); syncClassic(); }
    select(active);
    if (page.getClientRects().length) {
      const focus = slides.contains(returnFocus) ? devices.get(active) : returnFocus;
      focus?.focus({preventScroll:true});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (ownsScreen && !document.fullscreenElement) viewer.close();
  });
  window.addEventListener('hashchange', () => { if (viewer.open) viewer.close(); });
  cmd('prev').onclick = () => step(-1);
  cmd('next').onclick = () => step(1);
  cmd('preview').onclick = () => setXray(false);
  cmd('xray').onclick = () => setXray(!xray);
  cmd('architecture').onclick = () => active.querySelector('.architecture-link')?.click();
  cmd('full').onclick = () => viewer.open ? viewer.close() : openViewer();
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey ||
        e.target.closest('input,textarea,select,[contenteditable],.nav-more[open],[role="slider"]') ||
        document.querySelector('dialog[open]:not(#showcase)') ||
        (!viewer.open && !root.getClientRects().length)) return;
    const key = e.key.toLowerCase();
    if (key === 'i' && viewer.open && !xray && !e.repeat) {
      detailsToggle.click();
      return;
    }
    const action = {arrowleft:'prev',arrowright:'next',x:'xray',a:'architecture',f:'full'}[key];
    if (action) {
      e.preventDefault();
      if (!e.repeat || key.startsWith('arrow')) cmd(action).click();
      if (key.startsWith('arrow') && strip.contains(e.target)) {
        thumbs.get(active).focus({preventScroll:true});
      }
    } else if (key === 'escape' && !viewer.open && xray) setXray(false);
  });
  // Direct manipulation on desktop. Touch retains native vertical scrolling.
  let drag;
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button || collection.length < 2 || xray) return;
    drag = {id:e.pointerId, start:e.clientX, x:e.clientX, time:e.timeStamp, speed:0};
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!(e.buttons & 1)) {
      release(e);
      return;
    }
    const dx = e.clientX - drag.start;
    if (!drag.moving && Math.abs(dx) < 6) return;
    if (!drag.moving) {
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('pulling');
      drag.moving = true;
    }
    drag.speed = (e.clientX - drag.x) / Math.max(8,e.timeStamp - drag.time);
    drag.time = e.timeStamp;
    drag.x = e.clientX;
    if (motion.matches) slides.style.translate = 105*Math.tanh(dx/180)+'px 0';
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const pull = drag;
    drag = null;
    stage.classList.remove('pulling');
    slides.style.removeProperty('translate');
    if (!pull.moving || e.type !== 'pointerup') return;
    const projected = e.clientX - pull.start + (e.timeStamp-pull.time < 90 ? pull.speed*85 : 0);
    if (Math.abs(projected) > 45) step(-Math.sign(projected));
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(type,release);
  for (const area of [stage,fullStage]) {
    let start, sum = 0, last = 0, lock = 0;
    area.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    area.addEventListener('touchcancel', () => { start = null; }, {passive:true});
    area.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(40,Math.abs(dy)*1.5)) step(-Math.sign(dx));
      start = null;
    }, {passive:true});
    area.addEventListener('wheel', e => {
      if (e.ctrlKey || collection.length < 2 || e.target.closest('.show-caption')) return;
      if (area.scrollHeight > area.clientHeight && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (xray && !viewer.open && !sideways) return;
      const d = sideways ? e.deltaX : e.deltaY;
      const now = performance.now();
      const next = collection.indexOf(active) + Math.sign(d);
      if (!viewer.open && !sideways && (next < 0 || next >= collection.length)) return;
      e.preventDefault();
      if (now < lock) return;
      if (now - last > 170 || d * sum < 0) sum = 0;
      last = now;
      sum += d * (e.deltaMode ? 32 : 1);
      if (Math.abs(sum) < 40) return;
      step(Math.sign(sum));
      sum = 0;
      lock = now + 460;
    }, {passive:false});
  }

  const skyline = document.createElement('div');
  skyline.className = 'tokyo-skyline';
  skyline.setAttribute('aria-hidden','true');
  page.querySelector('.section-heading').append(skyline);
  page.addEventListener('pointermove', e => {
    if (!motion.matches || e.pointerType !== 'mouse' || drag) return;
    skyline.style.transform = 'translateX(' + (e.clientX / innerWidth - .5)*16 + 'px)';
  });
  stage.addEventListener('pointermove', e => {
    if (!motion.matches || e.pointerType !== 'mouse' || drag) return;
    const box = stage.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - .5;
    const y = (e.clientY - box.top) / box.height - .5;
    stage.style.setProperty('--tilt-y', x*17+'deg');
    stage.style.setProperty('--tilt-x', -y*14+'deg');
    stage.style.setProperty('--glint', (50+x*130)+'%');
  });
  stage.addEventListener('pointerleave', () => {
    for (const name of ['--tilt-x','--tilt-y','--glint']) stage.style.removeProperty(name);
  });
  // About and Skills both link to projects, even after changing filters or layouts.
  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('a[href="#projects"][data-project]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const card = cards.find(item => item.dataset.art === link.dataset.project);
    if (!card) return;
    if (card.hidden) tools.querySelector('.project-filters button').click();
    if (root.hidden) openSpace();
    setXray(false);
    select(card);
  });
  views.hidden = false;
  openSpace();
  // Direct links to an original project group should still land on that group.
  function visitGroup() {
    const group = document.getElementById(location.hash.slice(1));
    if (!group?.matches('[data-project-carousel]')) return;
    if (group.hidden) tools.querySelector('.project-filters button').click();
    openClassic();
    group.scrollIntoView({block:'start',behavior:'instant'});
  }
  visitGroup();
  window.addEventListener('hashchange', visitGroup);
  return {openClassic,refresh};
}
