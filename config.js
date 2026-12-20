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
    document.querySelector('#form-status').textContent = 'Email draft requested. Please send it from your email app. If no app opens, use the email address above; your message remains here.';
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

// Track the section crossing the reading line below the sticky navigation.
if (navLinks && 'IntersectionObserver' in window) {
  const sectionLinks = [...navLinks.querySelectorAll('a[href^="#"]')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const header = document.querySelector('.site-header');
  let sectionObserver;
  let endObserver;
  function observeSections() {
    sectionObserver?.disconnect();
    endObserver?.disconnect();
    // Keep the reading line inside the section after a jump on short mobile headers.
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const line = Math.min(Math.max(Math.ceil(header.getBoundingClientRect().height) + 24, offset + 2), innerHeight - 2);
    const updateActive = () => {
      const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
      const section = atEnd ? sections[sections.length - 1] : sections.find(section => {
        const rect = section.getBoundingClientRect();
        return rect.top <= line + 1 && rect.bottom > line;
      });
      sectionLinks.forEach(link => {
        if (section && link.hash === `#${section.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    sectionObserver = new IntersectionObserver(updateActive, {
      rootMargin: `-${line}px 0px -${Math.max(0, innerHeight - line - 2)}px 0px`, threshold: 0
    });
    sections.forEach(section => sectionObserver.observe(section));
    endObserver = new IntersectionObserver(updateActive, { threshold: [0, 1] });
    const footer = document.querySelector('.footer');
    if (footer) endObserver.observe(footer);
    updateActive();
  }
  new ResizeObserver(observeSections).observe(header);
  window.addEventListener('resize', observeSections);
  observeSections();
}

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
      pointerFrame = 0;
    });
  });
  card.addEventListener('pointerleave', () => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    card.classList.remove('pointer-active');
  });
});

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
