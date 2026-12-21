'use strict';
const navLinks = document.querySelector('.nav-links');
const more = document.querySelector('.nav-more');
if (more && navLinks) {
  const compact = matchMedia('(max-width: 900px)');
  const trigger = more.querySelector('summary');
  const panel = more.querySelector('.nav-panel');
  function layoutNav() {
    more.open = false;
    if (compact.matches) panel.prepend(navLinks);
    else more.parentElement.before(navLinks);
  }
  layoutNav();
  compact.addEventListener('change', layoutNav);
  document.addEventListener('click', event => {
    if (more.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('focusin', event => {
    if (more.open && !more.contains(event.target)) more.open = false;
  });
  more.addEventListener('keydown', event => {
    if (event.key === 'Escape' && more.open) {
      more.open = false;
      trigger.focus();
    }
  });
  panel.addEventListener('click', event => {
    if (!more.open || !event.target.closest('button, a')) return;
    more.open = false;
    trigger.focus({preventScroll:true});
  }, true);
}
const themeButton = document.querySelector('.theme-toggle');
if (themeButton) {
  themeButton.hidden = false;
  const setTheme = light => {
    document.body.classList.toggle('light', light);
    const label = light ? 'Switch to dark theme' : 'Switch to light theme';
    themeButton.setAttribute('aria-label', label);
    const caption = themeButton.querySelector('.theme-label');
    if (caption) caption.textContent = label;
  };
  try { setTheme(localStorage.getItem('portfolio-theme') === 'light'); } catch { /* Storage is optional. */ }
  themeButton.addEventListener('click', () => { const light = !document.body.classList.contains('light'); setTheme(light); try { localStorage.setItem('portfolio-theme', light ? 'light' : 'dark'); } catch { /* Keep the theme for this visit. */ } });
}
const contactForm = document.querySelector('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', event => {
    event.preventDefault();
    const fields = ['name', 'email', 'subject', 'message'].map(name => contactForm.elements.namedItem(name));
    fields.forEach(field => field.setCustomValidity(field.value.trim() ? '' : 'Please complete this field.'));
    if (!contactForm.reportValidity()) return;
    const [name, email, subject, message] = fields.map(field => field.value.trim());
    const body = `${message}\n\nFrom: ${name}\nEmail: ${email}`;
    window.location.href = `mailto:pattanachaisawet@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.querySelector('#form-status').textContent = 'Email draft requested. Please send it from your email app. If no app opens, use the email address above. Your message remains here.';
  });
  contactForm.addEventListener('input', event => event.target.setCustomValidity(''));
}
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();
const printButton = document.querySelector('#print-resume');
if (printButton) { printButton.hidden = false; printButton.addEventListener('click', () => window.print()); }
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('reveal'); observer.unobserve(entry.target); } }), { threshold: 0.1 });
  document.querySelectorAll('.section-heading, .skill-group').forEach(section => observer.observe(section));
}

// Hash routes keep direct GitHub Pages links working without a server rewrite.
if (navLinks) document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('#main');
  const pages = [...main.querySelectorAll(':scope > section')];
  const names = ['Home','About me','Projects','Skills','Experience & Education','Certificates','Contact'];
  const title = document.title;
  const index = document.createElement('nav');
  index.id = 'index';
  index.className = 'page-index';
  index.setAttribute('aria-label','Portfolio index');
  index.innerHTML = '<p class="eyebrow">PORTFOLIO INDEX</p>';
  pages.slice(1).forEach((page,i) => {
    const link = document.createElement('a');
    link.href = '#' + page.id;
    link.dataset.title = names[i+1];
    link.innerHTML = '<small>0'+(i+1)+'</small>'+names[i+1]+'<span aria-hidden="true">↗</span>';
    link.style.setProperty('--row', i);
    index.append(link);
  });
  pages[0].querySelector('.hero-grid').append(index);
  const bar = document.createElement('nav');
  bar.className = 'page-bar wrap';
  bar.setAttribute('aria-label','Page navigation');
  bar.innerHTML = '<a href="#index">← Back to index</a><a></a>';
  main.prepend(bar);
  const next = bar.lastChild;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const curtain = document.createElement('div');
  curtain.className = 'page-curtain';
  curtain.setAttribute('aria-hidden','true');
  curtain.innerHTML = '<div><small></small><strong></strong></div>';
  document.body.append(curtain);
  let sweep;
  let entrances = [];
  function stopMotion() {
    sweep?.cancel();
    entrances.forEach(animation => animation.cancel());
    entrances = [];
  }
  reduced.addEventListener('change', stopMotion);
  function transition(page,n) {
    stopMotion();
    if (reduced.matches || !page.animate || document.hidden) return;
    curtain.querySelector('small').textContent = 'PS.   /   ' + (n ? String(n).padStart(2,'0') + ' — ' + String(pages.length-1).padStart(2,'0') : 'INDEX');
    curtain.querySelector('strong').textContent = n ? names[n] : 'Portfolio';
    const ease = 'cubic-bezier(.65,0,.2,1)';
    sweep = curtain.animate([
      {clipPath:'inset(100% 0 0)', easing:ease},
      {clipPath:'inset(0)', offset:.32},
      {clipPath:'inset(0)', offset:.57, easing:ease},
      {clipPath:'inset(0 0 100%)'}
    ], {duration:720});
    entrances.push(curtain.firstChild.animate([
      {transform:'translateY(38px)',opacity:0},
      {transform:'translateY(0)',opacity:1,offset:.44},
      {transform:'translateY(-12px)',opacity:1}
    ],{duration:590,easing:'ease-out'}));
    for (const [i,child] of [...page.children].entries()) {
      entrances.push(child.animate([
        {opacity:0,transform:'translateY(22px)'}, {opacity:1,transform:'translateY(0)'}
      ],{duration:360,delay:445+Math.min(i,3)*50,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'}));
    }
  }
  let current;
  function render(initial = false) {
    const target = document.getElementById(location.hash.slice(1));
    if (target === main && current) return;
    const page = target?.closest('main > section') || pages[0];
    const n = pages.indexOf(page);
    pages.forEach(item => item.hidden = item !== page);
    index.hidden = n !== 0;
    bar.hidden = n === 0;
    bar.dataset.page = page.id;
    next.href = '#' + pages[(n+1)%pages.length].id;
    next.textContent = names[(n+1)%pages.length] + ' →';
    document.title = n ? names[n] + ' | Pattanachai Sawetbunchoed' : title;
    for (const link of navLinks.querySelectorAll('a')) {
      if (link.hash === '#' + page.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    if (!initial && current !== page) transition(page,n);
    current = page;
    document.getElementById('to-top').href = '#' + page.id;
    const anchor = (target === index && !index.closest('[hidden]')) || target?.matches('[data-project-carousel], #education') ? target : null;
    if (anchor && (anchor !== index || innerWidth < 760)) anchor.scrollIntoView({behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
    if (!initial) {
      const focus = anchor || page;
      focus.tabIndex = -1;
      focus.focus({preventScroll:true});
    }
  }
  history.scrollRestoration = 'manual';
  main.classList.add('paged');
  window.addEventListener('hashchange', () => render());
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.hash === '#main') return;
    if (!document.getElementById(link.hash.slice(1))) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    render();
  });
  render(true);
});

// Keep the original image links as a fallback when JavaScript is unavailable.
const previewLinks = document.querySelectorAll('.browser-preview a[href$=".png"]');
if (previewLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const lightbox = document.createElement('dialog');
  lightbox.className = 'preview-lightbox';
  lightbox.setAttribute('aria-labelledby', 'preview-title');
  lightbox.innerHTML = '<div class="lightbox-toolbar"><h2 id="preview-title"></h2><button type="button" class="lightbox-close" aria-label="Close project preview" autofocus>×</button></div><img class="lightbox-image" alt="">';
  document.body.append(lightbox);
  const image = lightbox.querySelector('img');
  const close = lightbox.querySelector('button');
  let opener;
  let previousOverflow;
  previewLinks.forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const figure = link.closest('figure');
      image.src = link.href;
      image.alt = figure.querySelector('img').alt;
      lightbox.querySelector('h2').textContent = figure.querySelector('.browser-address').textContent;
      previousOverflow = document.body.style.overflow;
      lightbox.showModal();
      document.body.style.overflow = 'hidden';
    });
  });
  close.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'Tab') { event.preventDefault(); close.focus(); }
  });
  lightbox.addEventListener('click', event => {
    const rect = lightbox.getBoundingClientRect();
    if (event.target === lightbox && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    opener?.focus({ preventScroll: true });
  });
}

// Pointer spotlight on project cards, with one update per animation frame.
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.project').forEach(card => {
  const stage = card.querySelector('.project-browser-visual');
  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  card.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', (pointerX - bounds.left) + 'px');
      card.style.setProperty('--pointer-y', (pointerY - bounds.top) + 'px');
      card.classList.add('pointer-active');
      if (stage?.matches(':hover')) {
        const rect = stage.getBoundingClientRect();
        stage.style.setProperty('--tilt-x', (0.5 - (pointerY - rect.top) / rect.height) * 14 + 'deg');
        stage.style.setProperty('--tilt-y', ((pointerX - rect.left) / rect.width - 0.5) * 18 + 'deg');
      }
      pointerFrame = 0;
    });
  });
  card.addEventListener('pointerleave', () => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    card.classList.remove('pointer-active');
  });
});

const learningConsole = document.querySelector('.learning-console');
const topics = document.querySelector('.learning-strip ul');
if (learningConsole && topics) {
  const list = topics.cloneNode(true);
  list.removeAttribute('class');
  learningConsole.append(list);
  learningConsole.hidden = false;
}

const localTimes = document.querySelectorAll('#id-time, #signal-clock');
const clock = document.querySelector('#bangkok-time');
if (clock) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const connection = document.querySelector('#connection');
  const updateConnection = () => {
    connection.textContent = navigator.onLine ? 'SYSTEM ONLINE' : 'SYSTEM OFFLINE';
    connection.classList.toggle('offline', !navigator.onLine);
  };
  const tick = () => {
    clock.dateTime = formatter.format(new Date());
    clock.textContent = 'BKK ' + clock.dateTime;
    for (const local of localTimes) local.dateTime = local.textContent = clock.dateTime;
  };
  let timer;
  function syncClock() {
    clearInterval(timer);
    if (document.hidden) return;
    tick();
    timer = setInterval(tick, 1000);
  }
  document.addEventListener('visibilitychange', syncClock);
  window.addEventListener('online', updateConnection);
  window.addEventListener('offline', updateConnection);
  updateConnection();
  syncClock();
  clock.hidden = connection.hidden = false;
}

const toTop = document.querySelector('#to-top');
const percentage = toTop?.querySelector('span');
toTop?.classList.add('floating');
const readingProgress = document.createElement('div');
readingProgress.className = 'reading-progress';
readingProgress.setAttribute('aria-hidden', 'true');
document.body.append(readingProgress);
const compactScreen = matchMedia('(max-width: 900px)');
let lastScrollY = 0;
let scrollingUp = false;
let progressFrame = 0;
function updateReadingProgress() {
  progressFrame = 0;
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
  readingProgress.style.transform = 'scaleX(' + progress + ')';
  if (toTop) {
    const value = (distance - window.scrollY <= 1 ? 100 : Math.floor(progress * 100)) + '%';
    if (percentage.textContent !== value) {
      percentage.textContent = value;
      toTop.style.setProperty('--read', value);
      toTop.setAttribute('aria-label', 'Back to top, ' + value + ' scrolled');
    }
    // Leave narrow screens clear while reading down the page.
    if (Math.abs(window.scrollY - lastScrollY) > 8) {
      scrollingUp = window.scrollY < lastScrollY;
      lastScrollY = window.scrollY;
    }
    const nearEnd = distance - window.scrollY < 100;
    toTop.hidden = window.scrollY < 240 || (compactScreen.matches && !scrollingUp && !nearEnd);
  }
}
function scheduleReadingProgress() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateReadingProgress);
}
window.addEventListener('scroll', scheduleReadingProgress, { passive: true });
window.addEventListener('resize', scheduleReadingProgress);
new ResizeObserver(scheduleReadingProgress).observe(document.body);
updateReadingProgress();

// Keep the PDF link available without scripting and for modified clicks.
const certificateViewer = document.querySelector('#certificate-viewer');
if (certificateViewer?.showModal) {
  const badge = document.querySelector('.badge-tilt');
  const link = document.querySelector('.certificate-actions a[href$=".pdf"]');
  const sheet = certificateViewer.querySelector('.document-sheet');
  const page = sheet.querySelector('img');
  const zoom = certificateViewer.querySelector('.document-zoom');
  function restBadge() {
    badge.classList.remove('tracking');
    for (const key of ['--x','--y','--lift','--turn']) badge.style.removeProperty(key);
  }
  badge.addEventListener('pointermove',event=>{
    if (reducedMotion.matches || event.pointerType==='touch') return;
    const rect=badge.getBoundingClientRect();
    const x=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));
    const y=Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height));
    badge.classList.add('tracking');
    badge.style.setProperty('--turn', (x-.5)*30+'deg');
    badge.style.setProperty('--lift', (.5-y)*26+'deg');
    badge.style.setProperty('--x', x*100+'%');
    badge.style.setProperty('--y', y*100+'%');
  });
  badge.onpointerleave=badge.onpointercancel=restBadge;
  reducedMotion.addEventListener('change',restBadge);

  function setZoom(enlarged,x=.5,y=.5) {
    sheet.classList.toggle('enlarged',enlarged);
    zoom.setAttribute('aria-pressed',String(enlarged));
    zoom.textContent=enlarged?'Fit page':'Zoom in';
    sheet.scrollLeft=enlarged ? sheet.scrollWidth*x-sheet.clientWidth/2 : 0;
    sheet.scrollTop=enlarged ? sheet.scrollHeight*y-sheet.clientHeight/2 : 0;
  }
  function viewCertificate() {
    restBadge();
    if(!page.src) page.src=page.dataset.src;
    certificateViewer.showModal();
    setZoom(false);
  }
  badge.disabled=false;
  badge.onclick=viewCertificate;
  link.setAttribute('aria-haspopup','dialog');
  link.setAttribute('aria-label',badge.getAttribute('aria-label'));
  link.querySelector('span').textContent='⤢';
  document.addEventListener('click',event=>{
    const target=event.target.closest('a');
    if (!target || target.href!==link.href || certificateViewer.contains(target) ||
        event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewCertificate();
  });
  zoom.onclick=()=>setZoom(!sheet.classList.contains('enlarged'));
  page.onclick=event=>setZoom(!sheet.classList.contains('enlarged'),event.offsetX/page.clientWidth,event.offsetY/page.clientHeight);
  certificateViewer.querySelector('.document-close').onclick=()=>certificateViewer.close();
  certificateViewer.onclick=event=>{
    if(event.target!==certificateViewer) return;
    const box=certificateViewer.getBoundingClientRect();
    if(event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom) certificateViewer.close();
  };
}
