'use strict';

// A single decorative preview follows the pointer without intercepting clicks.
function createProjectPreview() {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 760px) and (min-height: 540px)');
  const box = document.createElement('div');
  box.className = 'cursor-preview';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure>';
  document.body.append(box);
  const image = box.querySelector('img');
  const caption = box.querySelector('figcaption');
  let active;
  function hide() {
    active = null;
    box.classList.remove('visible');
  }
  function position(event) {
    if (event.currentTarget !== active) return;
    const bounds = active.getBoundingClientRect();
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    const x = Math.max(18, Math.min(innerWidth - width - 24, event.clientX - width * .35));
    const above = bounds.top > height + 40;
    const y = above ? event.clientY - height - 36 : event.clientY + 36;
    const edge = above ? bounds.top - height - 16 : bounds.bottom + 16;
    const top = above ? Math.min(edge,y) : Math.max(edge,y);
    box.style.transform = 'translate3d(' + x + 'px,' + Math.max(12,Math.min(innerHeight-height-20,top)) + 'px,0)';
  }
  window.addEventListener('scroll', hide, {passive:true});
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
  document.addEventListener('keydown',hide);
  document.addEventListener('click',hide,true);
  enabled.addEventListener('change',hide);
  image.onerror = hide;
  return (trigger,slide,label) => {
    trigger.addEventListener('pointerenter', event => {
      if (!enabled.matches || event.pointerType !== 'mouse') return;
      active = trigger;
      image.src = slide.querySelector('.browser-screen img').src;
      caption.textContent = label;
      position(event);
      // Start at this name, rather than travelling from the previous preview.
      box.getBoundingClientRect();
      box.classList.add('visible');
    });
    trigger.addEventListener('pointermove',position);
    trigger.addEventListener('pointerleave',hide);
    trigger.addEventListener('pointercancel',hide);
    trigger.addEventListener('pointerdown',hide);
  };
}
const attachPreview = createProjectPreview();

// Keep the original articles and picker buttons in DOM order for Skills and Developer Mode.
(() => {
  const tools = document.querySelector('.project-tools');
  if (!tools) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const filters = [...tools.querySelectorAll('.project-filters button')];
  const pad = n => String(n).padStart(2, '0');
  let selected;
  const groups = [...document.querySelectorAll('[data-project-carousel]')].map(createGroup);
  function filterBy(button) {
    const category = button.textContent.trim();
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    groups.forEach(group => group.filter(category));
    selected = document.querySelector('.project:not([inert])');
  }
  filters.forEach(button => button.onclick = () => filterBy(button));
  filterBy(filters[0]);
  tools.hidden = false;

  function createGroup(group) {
    const track = group.querySelector('.project-grid');
    const cards = [...track.querySelectorAll(':scope > .project')];
    const picker = group.querySelector('.project-picker');
    const previous = group.querySelector('.project-prev');
    const next = group.querySelector('.project-next');
    const counter = group.querySelector('.project-carousel-counter');
    const steps = group.querySelector('.slide-steps');
    const controls = group.querySelector('.project-carousel-controls');
    const buttons = new Map();
    let slides = [], current = 0, animations = [], drag, scrollFrame;
    group.classList.add('project-carousel');
    group.setAttribute('aria-roledescription', 'carousel');
    track.tabIndex = 0;
    track.setAttribute('aria-label', group.querySelector('h3').textContent + '. Use left and right arrow keys to navigate.');
    cards.forEach(card => {
      const title = card.querySelector('.project-title');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-controls', track.id);
      button.onclick = () => {
        // A shortcut from the skills graph can point outside the current filter.
        if (card.hidden) filterBy(filters[0]);
        goTo(slides.indexOf(card));
      };
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'slide');
      const label = title.textContent.trim();
      attachPreview(button, card, label);
      attachPreview(title, card, label);
      picker.append(button);
      buttons.set(card, button);
    });

    function position(i) {
      return slides[i].offsetLeft - slides[0].offsetLeft;
    }
    function update(i) {
      current = i;
      previous.disabled = i === 0;
      next.disabled = i === slides.length - 1;
      counter.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      slides.forEach((card, j) => {
        if (i !== j && card.contains(document.activeElement)) track.focus({preventScroll:true});
        card.inert = i !== j;
        steps.children[j].classList.toggle('current', j === i);
        buttons.get(card).setAttribute('aria-current', String(i === j));
      });
    }
    function stopMotion() {
      animations.forEach(effect => effect.cancel());
      animations = [];
      track.classList.remove('is-moving');
    }
    function goTo(i, instant = false) {
      if (!slides.length) return;
      stopMotion();
      i = Math.max(0, Math.min(slides.length - 1, i));
      const outgoing = slides[current];
      const incoming = slides[i];
      const direction = Math.sign(i - current);
      const from = track.scrollLeft;
      const start = position(current);
      const target = position(i);
      update(i);
      if (!instant) selected = incoming;
      if (instant || Math.abs(target - from) < 1 || reduced.matches || !incoming.animate || !track.clientWidth) {
        track.scrollLeft = target;
        return;
      }
      // Snap to the destination first. Only the two real cards move, even on long jumps.
      track.classList.add('is-moving');
      track.scrollLeft = target;
      const width = track.clientWidth;
      const distance = Math.min(width, Math.abs(target - from));
      const timing = {duration:direction ? 440 : 200, easing:'cubic-bezier(.22,.72,.2,1)'};
      if (direction) {
        const offset = target - start;
        animations.push(outgoing.animate([
          {transform:'translateX(' + (target - from) + 'px)', zIndex:1},
          {transform:'translateX(' + (offset - direction * width * .18) + 'px) scale(.93)', opacity:.28, zIndex:1}
        ], timing));
      }
      const shift = Math.sign(target - from) * distance;
      const top = incoming.animate([
        {transform:'translateX(' + shift + 'px)', zIndex:2},
        {transform:'translateX(0)', zIndex:2}
      ], timing);
      animations.push(top);
      top.onfinish = () => {
        if (!animations.includes(top)) return;
        // Focus or scrollIntoView can shift the track while a card is transformed.
        track.scrollLeft = target;
        stopMotion();
      };
    }
    previous.onclick = () => goTo(current - 1);
    next.onclick = () => goTo(current + 1);
    group.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,textarea,select')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    track.addEventListener('scroll', () => {
      if (animations.length || drag || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (animations.length || drag || !track.clientWidth || !slides.length) return;
        const nearest = slides.reduce((best, _, i) =>
          Math.abs(position(i) - track.scrollLeft) < Math.abs(position(best) - track.scrollLeft) ? i : best, 0);
        if (nearest !== current) {
          update(nearest);
          selected = slides[nearest];
        }
      });
    }, {passive:true});
    track.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse') { stopMotion(); return; }
      if (event.button !== 0 || event.target.closest('a,button,summary,input,textarea,select') || slides.length < 2) return;
      stopMotion();
      drag = {x:event.clientX, left:track.scrollLeft};
      track.setPointerCapture(event.pointerId);
    });
    track.addEventListener('pointermove', event => {
      if (!drag) return;
      const delta = event.clientX - drag.x;
      if (Math.abs(delta) > 6) {
        track.classList.add('is-moving', 'is-dragging');
        track.scrollLeft = drag.left - delta;
      }
    });
    function finishDrag(event) {
      if (!drag) return;
      const delta = track.scrollLeft - drag.left;
      drag = null;
      track.classList.remove('is-dragging');
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
      const step = event.type !== 'pointercancel' && Math.abs(delta) > Math.min(80, track.clientWidth * .15) ? Math.sign(delta) : 0;
      goTo(current + step);
    }
    track.addEventListener('pointerup', finishDrag);
    track.addEventListener('pointercancel', finishDrag);
    let width;
    new ResizeObserver(() => {
      if (track.clientWidth === width) return;
      width = track.clientWidth;
      if (width) goTo(current, true);
    }).observe(track);
    reduced.addEventListener('change', () => goTo(current, true));

    function filter(category) {
      stopMotion();
      const last = slides[current];
      slides = cards.filter(card => category === 'All' || card.dataset.category === category);
      cards.forEach(card => {
        const excluded = !slides.includes(card);
        card.hidden = card.inert = buttons.get(card).hidden = excluded;
      });
      group.hidden = !slides.length;
      group.dataset.projectCount = String(slides.length);
      picker.hidden = controls.hidden = slides.length < 2;
      steps.replaceChildren();
      slides.forEach((card, i) => {
        const name = card.querySelector('.project-title').textContent;
        card.setAttribute('aria-label', (i + 1) + ' of ' + slides.length + ': ' + name);
        buttons.get(card).textContent = pad(i + 1) + ' / ' + name;
        const ordinal = card.querySelector('.project-number');
        if (ordinal) ordinal.textContent = pad(i + 1);
        steps.append(document.createElement('span'));
      });
      current = Math.max(0, slides.indexOf(last));
      goTo(current, true);
    }
    return {filter};
  }

  // Full-viewport dialog remains usable when browser fullscreen is unavailable.
  const viewer = document.querySelector('#showcase');
  const launch = tools.querySelector('.show-launch');
  if (!viewer?.showModal) { launch.hidden = true; return; }
  const image = viewer.querySelector('img');
  const [back, forward] = viewer.querySelectorAll('.show-nav button');
  let collection, index, touchX, touchY, ownsScreen = false;
  function show(i) {
    const direction = Math.sign(i - index);
    index = (i + collection.length) % collection.length;
    const card = collection[index];
    const source = card.querySelector('.browser-screen img');
    const group = card.closest('[data-project-carousel]').querySelector('h3').textContent;
    viewer.querySelector('.show-label').textContent = group + ' / ' + card.dataset.category;
    viewer.querySelector('h2').textContent = card.querySelector('.project-title').textContent;
    viewer.querySelector('.show-nav span').textContent = pad(index + 1) + ' / ' + pad(collection.length);
    viewer.querySelector('.show-links').replaceChildren(...Array.from(card.querySelectorAll('.project-links a'), link => {
      const action = link.cloneNode(true);
      action.removeAttribute('class');
      return action;
    }));
    viewer.querySelector('.show-caption p').textContent = card.querySelector('.project-content > p:not(.eyebrow)').textContent;
    viewer.querySelector('.show-caption ul').replaceChildren(...Array.from(card.querySelectorAll('.tags li'), tag => tag.cloneNode(true)));
    image.alt = source.alt;
    image.src = source.src;
    image.getAnimations?.().forEach(effect => effect.cancel());
    if (direction && !reduced.matches && image.animate) image.animate([
      {opacity:.3, transform:'translateX(' + direction * 6 + '%) scale(.96)'}, {opacity:1, transform:'none'}
    ], {duration:320, easing:'ease-out'});
  }
  launch.onclick = () => {
    collection = [...document.querySelectorAll('#projects article.project:not([hidden])')];
    index = Math.max(0, collection.indexOf(selected));
    viewer.querySelector('.show-nav').hidden = collection.length === 1;
    show(index);
    viewer.showModal();
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        ownsScreen = true;
        if (!viewer.open) document.exitFullscreen();
      }).catch(() => { /* Keep the viewport dialog. */ });
    }
  };
  viewer.addEventListener('close', () => {
    if (ownsScreen && document.fullscreenElement) document.exitFullscreen();
    ownsScreen = false;
  });
  document.addEventListener('fullscreenchange', () => {
    if (ownsScreen && !document.fullscreenElement) viewer.close();
  });
  window.addEventListener('hashchange', () => { if (viewer.open) viewer.close(); });
  viewer.querySelector('.show-close').onclick = () => viewer.close();
  back.onclick = () => show(index - 1);
  forward.onclick = () => show(index + 1);
  viewer.onkeydown = event => {
    if (event.altKey || event.metaKey || event.ctrlKey || collection.length === 1) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  };
  viewer.ontouchstart = event => {
    touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
    touchY = event.touches[0].clientY;
  };
  viewer.ontouchend = event => {
    if (touchX === null || collection.length < 2) return;
    const dx = event.changedTouches[0].clientX - touchX;
    const dy = event.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) show(index - Math.sign(dx));
  };
})();
