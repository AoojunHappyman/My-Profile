document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.site-header');
  const links = header.querySelector('.nav-links');
  const resume = header.querySelector('.nav-resume');
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');

  function markLink(link = links.querySelector('[aria-current]')) {
    if (!links.parentElement.matches('.nav')) return;
    if (link) links.style.setProperty('--rule-left', link.offsetLeft + 'px');
    links.style.setProperty('--rule-width', (link?.offsetWidth || 0) + 'px');
  }
  links.classList.add('tracked');
  links.addEventListener('pointerover', e => {
    const link = e.target.closest('a');
    if (link && e.pointerType === 'mouse') markLink(link);
  });
  links.addEventListener('pointerleave', () => markLink());
  links.addEventListener('focusin', e => markLink(e.target));
  links.addEventListener('focusout', () => markLink());
  new ResizeObserver(() => markLink()).observe(links);
  new MutationObserver(() => markLink()).observe(links, {subtree:true, attributeFilter:['aria-current']});
  function updateHeader() {
    header.classList.toggle('scrolled', scrollY > 8);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, {passive:true});

  // Match the title entrance, including the shorter transition from the globe.
  function entranceDelay() {
    const curtain = document.querySelector('.page-curtain')?.getAnimations()[0];
    return curtain ? Math.max(0, curtain.effect.getTiming().duration * .73 - curtain.currentTime) : 0;
  }
  const bar = document.querySelector('.page-bar');
  const entrances = new Set();
  function animate(element, frames, options) {
    const effect = element.animate(frames, options);
    entrances.add(effect);
    const done = () => entrances.delete(effect);
    effect.finished.then(done, done);
    return effect;
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) for (const effect of entrances) effect.cancel();
  });
  function drawDivider() {
    if (!motion.matches || !bar || bar.hidden) return;
    animate(bar, {backgroundSize:['0% 1px','100% 1px']}, {
      duration:560, delay:entranceDelay(), easing:'ease-out', fill:'backwards'
    });
  }
  new MutationObserver(drawDivider).observe(document.body, {attributeFilter:['data-route']});
  drawDivider();

  // Animate only the central screen on entry. The carousel owns subsequent slides.
  function reveal(stage) {
    const screen = stage.querySelector('.orbit-device[data-slot="0"] .orbit-panel, .browser-screen');
    if (!screen || screen.closest('[inert]') || screen.querySelector('.screen-scan')) return;
    const image = screen.querySelector('img');
    const frame = screen.closest('.orbit-frame, .browser-preview');
    if (!image || !frame) return;
    const scan = document.createElement('i');
    scan.className = 'screen-scan';
    scan.setAttribute('aria-hidden','true');
    // The monitor bezel varies by project. Trace the image, not the bezel.
    scan.style.left = image.offsetLeft + 'px';
    scan.style.width = image.offsetWidth + 'px';
    screen.append(scan);
    const timing = {duration:670, delay:entranceDelay(), easing:'cubic-bezier(.22,.72,.22,1)', fill:'backwards'};
    animate(image, {clipPath:['inset(0 100% 0 0)','inset(0)'], scale:[1.05,1]}, timing);
    animate(frame, {translate:['0 10px','0 0']}, timing);
    const sweep = animate(scan, {transform:['scaleX(1.05) translateX(-100%)','scaleX(1) translateX(0)']}, timing);
    sweep.onfinish = sweep.oncancel = () => scan.remove();
  }
  const screens = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .2 && motion.matches) reveal(entry.target);
    }
  }, {threshold:.2});
  document.querySelectorAll('.orbit-stage, .project-browser-visual').forEach(stage => screens.observe(stage));

  const ring = document.createElement('div');
  ring.className = 'pointer-hint';
  ring.setAttribute('aria-hidden','true');
  const label = document.createElement('span');
  function action(target) {
    if (target.matches('.atlas-map canvas')) return target.style.cursor === 'pointer' ? '' : 'DRAG';
    if (target.closest('.cert-check, .credential-verify a')) return 'VERIFY';
    if (target.closest('.orbit-device[data-slot="0"], .browser-screen, .badge-tilt:enabled')) return 'VIEW';
    if (target.closest('.id-flip, .about-portrait')) return 'EXPLORE';
    if (target.closest('#copy-email:not(.copied)')) return 'COPY';
    return '';
  }
  function resetPointer() {
    label.remove();
    resume.style.removeProperty('translate');
  }
  function movePointer(e) {
    if (e.pointerType !== 'mouse' || e.target.closest('dialog, input, textarea, select, [contenteditable]')) {
      resetPointer();
      return;
    }
    const {clientX:x, clientY:y, target} = e;
    if (header.contains(target)) {
      const box = resume.getBoundingClientRect();
      const dx = x - box.left - box.width / 2, dy = y - box.top - box.height / 2;
      const pull = Math.max(0, 1 - Math.hypot(dx,dy) / 105) * .15;
      resume.style.translate = dx * pull + 'px ' + dy * pull + 'px';
    } else if (resume.style.translate) {
      resume.style.removeProperty('translate');
    }
    const screen = target.closest('.browser-screen');
    if (screen) {
      const box = screen.getBoundingClientRect();
      screen.style.setProperty('--glint', (100 - (x - box.left) / box.width * 100) + '%');
    }
    const hint = action(target);
    if (!hint) return label.remove();
    if (label.textContent !== hint) label.textContent = hint;
    if (!label.isConnected) ring.append(label);
    ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    ring.classList.toggle('flip', x > innerWidth - 115);
  }
  function syncPointer() {
    resetPointer();
    if (fine.matches) {
      document.body.append(ring);
      document.addEventListener('pointermove', movePointer, {passive:true});
    } else {
      document.removeEventListener('pointermove', movePointer);
      ring.remove();
    }
  }
  fine.addEventListener('change', syncPointer);
  syncPointer();
  document.documentElement.addEventListener('pointerleave', resetPointer);
  for (const event of ['blur','keydown','scroll','pointerdown','hashchange']) {
    window.addEventListener(event, resetPointer, {passive:true});
  }
});
