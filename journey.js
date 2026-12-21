// Keep the map, school entries and campus seal in sync for mouse, keyboard and touch.
(() => {
  const education = document.getElementById('education');
  const campus = education.querySelector('.mahidol-entry');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const labels = education.querySelectorAll('.stop-label');
  let pinned = '';
  function highlight(stop) {
    education.dataset.active = stop;
  }
  for (const label of labels) {
    const stop = label.dataset.stop;
    const row = stop === 'campus' ? campus : education.querySelector('.school-entry');
    for (const target of [label, row]) {
      target.onpointerenter = e => { if (e.pointerType === 'mouse') highlight(stop); };
      target.onpointerleave = () => highlight(pinned);
    }
    row.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch' && !window.getSelection().toString()) label.click();
    });
    label.onfocus = () => highlight(stop);
    label.onblur = () => highlight(pinned);
    label.onclick = () => {
      pinned = pinned === stop ? '' : stop;
      for (const item of labels) item.setAttribute('aria-pressed', String(item.dataset.stop === pinned));
      highlight(pinned);
    };
  }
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
