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
  const overlay = document.createElement('div');
  overlay.className = 'orbit-xray';
  overlay.innerHTML = `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
    <path d="M350 75H405L480 150H520L595 75H650M350 225H405L480 150M520 150L595 225H650"/>
    <circle cx="500" cy="150" r="13"/><circle cx="500" cy="150" r="4" fill="currentColor"/>
  </svg>`;
  function renderLayers() {
    const tags = [...active.querySelectorAll('.tags li[data-use]')];
    const stack = layers[active.dataset.art];
    const parts = stack ? stack.map(name => tags.find(t => t.textContent.trim() === name)) : tags.slice(0,4);
    overlay.querySelectorAll('div').forEach(node => node.remove());
    for (const tag of parts.filter(Boolean)) {
      const box = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = tag.textContent;
      box.append(name, tag.dataset.use);
      overlay.append(box);
    }
  }
  function setXray(enabled) {
    xray = enabled;
    cmd('preview').setAttribute('aria-pressed',String(!enabled));
    cmd('xray').setAttribute('aria-pressed',String(enabled));
    const target = viewer.open ? fullStage : stage;
    slides.inert = enabled;
    fullStage.querySelector('.show-caption').inert = enabled;
    if (enabled) {
      renderLayers();
      target.append(overlay);
    } else overlay.remove();
  }

  cards.forEach(card => {
    const device = document.createElement('button');
    device.type = 'button';
    device.className = 'orbit-device';
    device.dataset.kind = card.dataset.art;
    device.innerHTML = `<span class="orbit-frame">
      <span class="orbit-panel"></span><span class="orbit-base"></span>
    </span><span class="orbit-name"></span>`;
    const img = image(card).cloneNode();
    img.draggable = false;
    img.alt = '';
    device.querySelector('.orbit-panel').append(img);
    device.querySelector('.orbit-name').textContent = title(card);
    device.onclick = () => {
      if (card === active) openViewer();
      else select(card);
    };
    devices.set(card, device);
    slides.append(device);
  });
  function select(card, from) {
    active = card;
    const index = collection.indexOf(card);
    const total = collection.length;
    const label = card.closest('[data-project-carousel]').querySelector('h3').textContent + ' / ' + card.dataset.category;
    const hadFocus = slides.contains(document.activeElement);
    devices.forEach((device,item) => {
      const i = collection.indexOf(item);
      let offset = i - index;
      if (Math.abs(offset) > total/2) offset -= Math.sign(offset)*total;
      const visible = i !== -1 && Math.abs(offset) <= 1;
      device.inert = !visible;
      device.dataset.slot = visible ? String(offset) : 'away';
      device.setAttribute('aria-label', (offset ? 'Select ' : 'Enlarge ') + title(item));
    });
    if (hadFocus && !viewer.open) devices.get(active).focus({preventScroll:true});
    titleButton.textContent = title(card);
    const subtitle = card.querySelector('.project-subtitle');
    const caption = root.querySelector('.orbit-label');
    root.querySelector('.project-subtitle')?.remove();
    if (subtitle) {
      caption.replaceChildren(...card.querySelector('.eyebrow').cloneNode(true).childNodes);
      titleButton.closest('h3').after(subtitle.cloneNode(true));
    } else caption.textContent = label;
    dock.querySelector('.orbit-count').textContent = pad(index+1) + ' / ' + pad(total);
    cmd('prev').disabled = cmd('next').disabled = total < 2;
    const target = viewer.open ? viewer : root;
    target.querySelector('.show-links').replaceChildren(...Array.from(card.querySelectorAll('.project-links a'), link => {
      const action = link.cloneNode(true);
      action.removeAttribute('class');
      return action;
    }));
    if (viewer.open) {
      viewer.querySelector('.show-label').textContent = label;
      viewer.querySelector('h2').textContent = title(card);
      const img = fullStage.querySelector('img');
      img.src = image(card).src;
      img.alt = image(card).alt;
      fullStage.querySelector('p').textContent = card.querySelector('.project-content > p:not(.eyebrow)').textContent;
      fullStage.querySelector('ul').replaceChildren(...Array.from(card.querySelectorAll('.tags li'), tag => tag.cloneNode(true)));
      if (motion.matches && !xray) {
        const to = img.getBoundingClientRect();
        const origin = from && to.width ? 'translate(' +
          (from.left + from.width/2 - to.left - to.width/2) + 'px,' +
          (from.top + from.height/2 - to.top - to.height/2) + 'px) scale(' +
          Math.min(1,from.width/to.width) + ')' : 'scale(.92)';
        img.animate([{transform:origin,opacity:from ? .8 : .25},{transform:'none',opacity:1}],
          {duration:380,easing:'cubic-bezier(.18,.74,.23,1)'});
      }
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
  launch.onclick = openViewer;
  viewer.querySelector('.show-close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    if (ownsScreen && document.fullscreenElement) document.exitFullscreen();
    ownsScreen = false;
    root.append(dock);
    if (root.hidden) syncClassic();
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
    const action = {arrowleft:'prev',arrowright:'next',x:'xray',a:'architecture',f:'full'}[key];
    if (action) {
      e.preventDefault();
      if (!e.repeat || key.startsWith('arrow')) cmd(action).click();
    } else if (key === 'escape' && !viewer.open && xray) setXray(false);
  });
  for (const area of [stage,fullStage]) {
    let start, sum = 0, last = 0, lock = 0;
    area.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    area.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(40,Math.abs(dy)*1.5)) step(-Math.sign(dx));
      start = null;
    }, {passive:true});
    area.addEventListener('wheel', e => {
      if (e.ctrlKey || collection.length < 2) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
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
    if (!motion.matches || e.pointerType !== 'mouse') return;
    skyline.style.transform = 'translateX(' + (e.clientX / innerWidth - .5)*16 + 'px)';
  });
  stage.addEventListener('pointermove', e => {
    if (!motion.matches || e.pointerType !== 'mouse') return;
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
