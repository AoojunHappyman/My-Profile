// About me interactions. Keep the portrait and biography readable without effects.
(() => {
  const page = document.querySelector('#about');
  const card = page.querySelector('.about-portrait');
  const flip = card.querySelector('.id-flip');
  const front = card.querySelector('.id-front');
  const back = card.querySelector('.id-back');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  front.querySelector('.id-action').textContent = 'Flip ID ↻';
  flip.hidden = false;
  flip.onclick = () => {
    const flipped = card.classList.toggle('flipped');
    flip.setAttribute('aria-pressed', String(flipped));
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
  };
  function resetTilt() {
    for (const prop of ['--id-x','--id-y','--shine']) card.style.removeProperty(prop);
  }
  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    card.style.setProperty('--id-x', (0.5-y)*12 + 'deg');
    card.style.setProperty('--id-y', (x-0.5)*16 + 'deg');
    card.style.setProperty('--shine', (1-x)*100 + '%');
  });
  card.addEventListener('pointerleave',resetTilt);
  motion.addEventListener('change',resetTilt);

  // Pull the four course names from Skills, with the same order and spelling.
  const terminal = page.querySelector('.learning-console');
  const topics = document.querySelector('.learning-strip ul');
  const notes = {
    'Internet of Things':'How sensors collect readings and share them over a network.',
    'Machine Learning':'How models learn from examples and make predictions on new data.',
    'Computer Security':'How systems protect data and control access.',
    'Mobile Application Development':'How mobile apps handle touch, navigation and changing screen sizes.'
  };
  if (topics) {
    const list = document.createElement('ul');
    const hint = document.createElement('div');
    hint.className = 'module-hint';
    const status = terminal.querySelector('.module-status');
    status.textContent = topics.children.length + ' modules active';
    const idle = 'Select a module to explore';
    hint.textContent = idle;
    let pinned;
    for (const item of topics.children) {
      const name = item.textContent.trim();
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = name;
      btn.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-description', notes[name] || name);
      const show = target => {
        hint.textContent = target ? notes[target.textContent] || target.textContent : idle;
      };
      btn.onpointerenter = e => { if (e.pointerType === 'mouse') show(btn); };
      btn.onfocus = () => show(btn);
      btn.onpointerleave = btn.onblur = () => show(pinned);
      btn.onclick = () => {
        pinned?.setAttribute('aria-pressed','false');
        pinned = pinned === btn ? null : btn;
        pinned?.setAttribute('aria-pressed','true');
        show(pinned);
      };
      li.append(btn);
      list.append(li);
    }
    terminal.append(list,hint);
    terminal.hidden = false;
  }

  const preview = document.createElement('div');
  preview.className = 'about-peek';
  preview.setAttribute('aria-hidden','true');
  const descriptions = {
    '#education':['Mahidol University','B.Sc. in Digital Science and Technology · GPA 3.08'],
    '#contact':['Data & Software Internship','Available June–July 2027 · 2 months'],
    python:['Python skill tree','Explore the tools and projects connected to Python.']
  };
  function dismiss() { preview.remove(); }
  function reveal(key) {
    const project = key.dataset.project && document.querySelector('article[data-art="'+key.dataset.project+'"]');
    const title = document.createElement('strong');
    const text = document.createElement('span');
    preview.replaceChildren();
    if (project) {
      const img = project.querySelector('.browser-screen img').cloneNode();
      img.loading = 'eager';
      img.alt = '';
      title.textContent = project.querySelector('.project-title').textContent;
      text.textContent = [...project.querySelectorAll('.tags li')].slice(0,4).map(t=>t.textContent).join(' · ');
      preview.append(img);
    } else {
      [title.textContent,text.textContent] = descriptions[key.hash || 'python'];
    }
    preview.append(title,text);
    document.body.append(preview);
    const box = key.getBoundingClientRect();
    const x = box.left + (box.width - preview.offsetWidth) / 2;
    const above = box.top - preview.offsetHeight - 12;
    preview.style.left = Math.max(12,Math.min(x,document.documentElement.clientWidth-preview.offsetWidth-12))+'px';
    preview.style.top = (above > 76 ? above : box.bottom+12)+'px';
  }
  for (const key of page.querySelectorAll('.about-key')) {
    key.onpointerenter = e => { if (e.pointerType === 'mouse') reveal(key); };
    key.onfocus = () => { if (key.matches(':focus-visible')) reveal(key); };
    key.onpointerleave = key.onblur = dismiss;
    key.addEventListener('click',dismiss);
  }
  page.querySelector('button.about-key').onclick = () => document.querySelector('#skill-launch').click();
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); });
  window.addEventListener('resize',dismiss);
  window.addEventListener('scroll',dismiss,{passive:true});

  // Start only on first sight, after the page curtain. Keep later visits instant.
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const node = entry.target;
      entrance.unobserve(node);
      if (!motion.matches) continue;
      const transitioning = document.querySelector('.page-curtain')?.getAnimations().length;
      node.style.setProperty('--intro-delay', transitioning ? '560ms' : '0ms');
      node.classList.add('about-enter');
      setTimeout(() => node.classList.remove('about-enter'), transitioning ? 2200 : 1650);
    }
  });
  for (const node of [card, terminal,page.querySelector('.about-signature')]) entrance.observe(node);
  new MutationObserver(() => {
    if (page.hidden) {
      dismiss();
      resetTilt();
    }
  }).observe(page,{attributes:true,attributeFilter:['hidden']});
})();
