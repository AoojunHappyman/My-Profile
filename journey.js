// Link the two academic periods with the map and school entries.
(() => {
  const section = document.getElementById('experience');
  const grid = section.querySelector('.background-grid');
  const campus = grid.querySelector('.mahidol-entry');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const stops = grid.querySelectorAll('button[data-stop]');
  let pinned = '';
  function highlight(stop) {
    grid.dataset.active = stop;
  }
  function pin(stop) {
    pinned = stop;
    for (const item of stops) item.setAttribute('aria-pressed', String(item.dataset.stop === pinned));
    highlight(pinned);
  }
  function preview(target, stop) {
    target.onpointerenter = event => { if (event.pointerType === 'mouse') highlight(stop); };
    target.onpointerleave = () => highlight(pinned);
    target.onfocus = () => highlight(stop);
    target.onblur = () => highlight(pinned);
  }
  for (const button of stops) {
    const stop = button.dataset.stop;
    preview(button, stop);
    button.onclick = () => pin(pinned === stop ? '' : stop);
  }
  for (const [row, stop] of [[campus, 'campus'], [grid.querySelector('.school-entry'), 'school']]) {
    preview(row, stop);
    row.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch' && !window.getSelection().toString()) pin(pinned === stop ? '' : stop);
    });
  }
  grid.addEventListener('keydown', event => {
    if (event.key === 'Escape') pin('');
  });

  // A decorative light tracks the pointer between the first and last event dots.
  const rail = section.querySelector('#activities .journey');
  const rows = rail.querySelectorAll('.timeline-row');
  let lit;
  function light(row) {
    if (lit === row) return;
    lit?.classList.remove('is-lit');
    lit = row;
    lit?.classList.add('is-lit');
  }
  rail.onpointermove = event => {
    if (event.pointerType !== 'mouse') return;
    light(event.target.closest('.timeline-row'));
    if (!motion.matches) return;
    const y = event.clientY - rail.getBoundingClientRect().top;
    const marker = parseFloat(getComputedStyle(rows[0]).getPropertyValue('--marker'));
    const end = rows[rows.length - 1].offsetTop + marker;
    rail.style.setProperty('--cursor', Math.min(end, Math.max(marker, y)) + 'px');
    rail.classList.add('tracking');
  };
  rail.onpointerdown = event => light(event.target.closest('.timeline-row'));
  rail.onpointerleave = rail.onpointercancel = () => {
    rail.classList.remove('tracking');
    light(null);
  };

  // Only delay the details that would otherwise finish below the fold.
  const details = section.querySelectorAll('.seal-orbit, .academic-path, .map-panel');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('await-view', 'in-view');
      observer.unobserve(entry.target);
    }
  });
  function syncEntrance() {
    observer.disconnect();
    const curtain = document.querySelector('.page-curtain');
    section.classList.toggle('after-curtain', !section.hidden && !!curtain?.getAnimations().length);
    for (const detail of details) {
      detail.classList.remove('await-view', 'in-view');
      if (section.hidden || !motion.matches || detail.getBoundingClientRect().top < innerHeight) continue;
      detail.classList.add('await-view');
      observer.observe(detail);
    }
  }
  new MutationObserver(syncEntrance).observe(section, { attributes:true, attributeFilter:['hidden'] });
  syncEntrance();

  campus.onpointermove = event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    const box = campus.getBoundingClientRect();
    campus.style.setProperty('--type-x', ((event.clientX - box.left) / box.width - .5) * 15 + 'px');
    campus.style.setProperty('--type-y', ((event.clientY - box.top) / box.height - .5) * 10 + 'px');
  };
  campus.addEventListener('pointerleave', () => {
    campus.style.removeProperty('--type-x');
    campus.style.removeProperty('--type-y');
  });
})();
