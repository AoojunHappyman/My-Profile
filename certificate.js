(() => {
  const section = document.querySelector('#certificates');
  const viewer = document.querySelector('#certificate-viewer');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!section) return;

  const grid = section.querySelector('.certificate-grid');
  const controls = section.querySelector('.cert-controls');
  const topics = controls.querySelector('div');
  topics.className = 'cert-topics';
  const views = [...controls.querySelectorAll('.cert-views button')];
  const search = controls.querySelector('input');
  const smallScreen = matchMedia('(max-width:760px)');
  const placeholder = search.placeholder;
  function sizeHint() { search.placeholder = smallScreen.matches ? 'Search certificates' : placeholder; }
  smallScreen.addEventListener('change',sizeHint);
  sizeHint();
  const empty = section.querySelector('.cert-empty');
  const cards = [...grid.querySelectorAll('.certificate-card')];
  const issuer = controls.querySelector('select');
  for (const name of new Set(cards.map(card => card.dataset.filter.split(' ')[1]).sort()))
    issuer.add(new Option(name,name));
  issuer.onchange = () => update(true);
  function underline() {
    const active = topics.querySelector('[aria-pressed=true]');
    topics.style.setProperty('--left',active.offsetLeft+'px');
    topics.style.setProperty('--width',active.offsetWidth+'px');
  }
  const dates = new Map(cards.map(card => [card,card.querySelector('time').dateTime]));
  const chronological = [...cards].sort((a,b)=>dates.get(b).localeCompare(dates.get(a)));
  const terms = new Map();
  let filter = 'All';
  let timeline = false;
  const matches = (card,key) => key === 'All' || card.dataset.filter.split(' ').includes(key);

  cards.forEach((card,i)=>{
    const title = card.querySelector('h3').textContent;
    const fields = card.querySelectorAll('h3,.eyebrow,.cert-skills button,.certificate-date,.cert-id');
    terms.set(card,[card.dataset.filter,...Array.from(fields,node=>node.textContent)].join(' ').toLowerCase());
    card.style.setProperty('--stagger', Math.min(i,6)*38+'ms');
    const source = card.querySelector('.credential-verify a');
    const verify = document.createElement('a');
    verify.className = 'cert-check';
    verify.href = source.href;
    verify.target = '_blank';
    verify.rel = 'noopener noreferrer';
    verify.title = 'Verify '+title+' on '+source.hostname.replace('www.','');
    verify.setAttribute('aria-label',verify.title);
    verify.append(source.querySelector('svg').cloneNode(true));
    card.querySelector('.badge-stage').append(verify);
    card.addEventListener('pointermove',event=>{
      if (reducedMotion.matches || event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', event.clientX-rect.left+'px');
      card.style.setProperty('--spot-y', event.clientY-rect.top+'px');
    });
  });

  function update(animate=false) {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    let count=0, month='';
    for (const card of timeline ? chronological : cards) {
      card.hidden = !matches(card,filter) || (issuer.value && !matches(card,issuer.value)) || !words.every(word=>terms.get(card).includes(word));
      if (card.hidden) continue;
      const date = dates.get(card).slice(0,7);
      card.classList.toggle('month-start',timeline && month!==date);
      card.dataset.month = new Date(date+'-01').toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'});
      card.style.setProperty('--month',JSON.stringify(card.dataset.month));
      month=date;
      if (animate && !reducedMotion.matches)
        card.animate([{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:210});
      count++;
    }
    for (const button of topics.children) button.setAttribute('aria-pressed',button.textContent===filter);
    underline();
    issuer.parentElement.querySelector('span').textContent = issuer.value || 'Issuer';
    issuer.parentElement.classList.toggle('selected',!!issuer.value);
    controls.querySelector('[role=status]').textContent = count+' matching certificates';
    empty.hidden = count!==0;
  }
  for (const name of ['All','Data','AI','Networking']) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.onclick=()=>{ filter=name; update(true); };
    topics.append(button);
  }
  views.forEach((button,index)=>button.onclick=()=>{
    if (timeline===Boolean(index)) return;
    timeline=Boolean(index);
    views.forEach(item=>item.setAttribute('aria-pressed',item===button));
    grid.classList.toggle('timeline',timeline);
    grid.append(...(timeline ? chronological : cards));
    update(true);
  });
  search.oninput=()=>update();
  empty.querySelector('button').onclick=()=>{
    search.value='';
    filter='All';
    issuer.value='';
    update();
    topics.firstElementChild.focus();
  };
  document.addEventListener('keydown',e=>{
    if (e.key!=='/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented ||
        e.target.closest('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open]') || !search.getClientRects().length) return;
    e.preventDefault();
    search.focus();
    search.select();
  });
  update();
  controls.hidden=false;
  const resize = new ResizeObserver(underline);
  for (const button of topics.children) resize.observe(button);
  resize.observe(topics);
  search.onkeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      search.value='';
      update();
      search.blur();
    }
  };

  let timer;
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      clearTimeout(timer);
      section.classList.remove('arriving');
      if (!entry.isIntersecting || reducedMotion.matches) continue;
      const delay = document.querySelector('.page-curtain')?.getAnimations().length ? 300 : 0;
      section.style.setProperty('--start', delay + 'ms');
      section.classList.add('arriving');
      timer=setTimeout(()=>section.classList.remove('arriving'),delay+900);
    }
  });
  entrance.observe(section);

  function setupDetails(card) {
    const copy = card.querySelector('.cert-copy');
    const id = card.querySelector('.cert-id');
    const result = card.querySelector('.copy-result');
    let feedback;
    copy.hidden = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(id.textContent);
        result.textContent = 'ID copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(id);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        result.textContent = 'ID selected. Use Copy to save it.';
      }
      clearTimeout(feedback);
      feedback = setTimeout(() => result.textContent = '', 2200);
    };

    // Mouse hover and keyboard focus are temporary. Taps pin a single popover.
    const verify = card.querySelector('.credential-verify');
    const qr = verify.querySelector('.qr-toggle');
    const code = verify.querySelector('.cert-qr');
    qr.hidden = false;
    let active, pinned;
    function show(item) {
      active?.classList.remove('show-tip');
      active = item;
      pinned = false;
      code.hidden = item !== verify;
      qr.setAttribute('aria-expanded', String(!code.hidden));
      qr.setAttribute('aria-label', code.hidden ? 'Show verification QR code' : 'Hide verification QR code');
      if (!item || item === verify) return;
      item.classList.add('show-tip');
      const tip = item.querySelector('[role=tooltip]');
      const rect = item.getBoundingClientRect();
      const left = Math.min(rect.left, document.documentElement.clientWidth - tip.offsetWidth - 12);
      tip.style.setProperty('--tip-left', (left - rect.left) + 'px');
    }
    for (const item of [...card.querySelectorAll('.cert-skills li'), verify]) {
      item.onpointerenter = e => {
        if (e.pointerType === 'mouse' && !pinned) show(item);
      };
      item.onpointerleave = () => {
        if (active === item && !pinned && !item.querySelector(':focus-visible')) show(null);
      };
      item.onfocusin = e => {
        if (e.target.matches(':focus-visible') && active !== item) show(item);
      };
      item.onfocusout = e => {
        if (active === item && !item.contains(e.relatedTarget)) show(null);
      };
      item.querySelector('button').onclick = () => {
        if (active === item && pinned) return show(null);
        show(item);
        pinned = true;
      };
    }
    document.addEventListener('pointerdown', e => {
      if (active && !active.contains(e.target)) show(null);
    });
    document.addEventListener('keydown', e => {
      if (active && e.key === 'Escape') show(null);
    });
    window.addEventListener('resize', () => show(null));
    window.addEventListener('hashchange', () => {
      show(null);
      if (viewer?.open) viewer.close();
    });
  }

  cards.forEach(setupDetails);
  if (!viewer?.showModal) return;
  const sheet = viewer.querySelector('.document-sheet');
  const page = sheet.querySelector('img');
  const plus = viewer.querySelector('.zoom-in');
  const minus = viewer.querySelector('.zoom-out');
  const reset = viewer.querySelector('.zoom-reset');
  const full = viewer.querySelector('.document-full');
  // 100% fits the whole sheet. Preserve the point being read on zoom.
  let zoom = 1;
  function setZoom(value, point) {
    const area = sheet.getBoundingClientRect();
    const old = page.getBoundingClientRect();
    const x = point?.clientX ?? area.left + sheet.clientWidth / 2;
    const y = point?.clientY ?? area.top + sheet.clientHeight / 2;
    const fx = old.width ? (x - old.left) / old.width : .5;
    const fy = old.height ? (y - old.top) / old.height : .5;
    zoom = Math.max(1, Math.min(4, value));
    const ratio = page.naturalHeight ? page.naturalWidth / page.naturalHeight : Infinity;
    const fit = Math.min(sheet.offsetWidth, sheet.offsetHeight * ratio);
    page.style.width = Math.floor(fit * zoom) + 'px';
    sheet.classList.toggle('enlarged', zoom > 1);
    sheet.scrollLeft = page.offsetWidth * fx - sheet.clientWidth / 2;
    sheet.scrollTop = page.offsetHeight * fy - sheet.clientHeight / 2;
    minus.disabled = zoom === 1;
    plus.disabled = zoom === 4;
    reset.textContent = Math.round(zoom * 100) + '%';
  }
  plus.onclick = () => setZoom(zoom + .5);
  minus.onclick = () => setZoom(zoom - .5);
  reset.onclick = () => setZoom(1);
  new ResizeObserver(() => { if (viewer.open) setZoom(zoom); }).observe(sheet, { box:'border-box' });
  let drag, moved;
  page.onpointerdown = e => {
    moved = false;
    if (zoom === 1 || e.pointerType === 'touch' || e.button !== 0) return;
    drag = { x:e.clientX, y:e.clientY, left:sheet.scrollLeft, top:sheet.scrollTop };
    page.setPointerCapture(e.pointerId);
  };
  page.onpointermove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) moved = true;
    sheet.scrollLeft = drag.left - dx;
    sheet.scrollTop = drag.top - dy;
  };
  page.onlostpointercapture = () => drag = null;
  page.onclick = e => { if (!moved) setZoom(zoom === 1 ? 2 : 1, e); };

  function expanded(value) {
    viewer.classList.toggle('is-full', value);
    full.setAttribute('aria-pressed', String(value));
    full.setAttribute('aria-label', value ? 'Exit fullscreen' : 'Fullscreen');
    full.title = full.getAttribute('aria-label') + ' (F)';
  }
  let enteredFullscreen = false;
  function exitFull() {
    expanded(false);
    if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen();
    enteredFullscreen = false;
  }
  full.onclick = async () => {
    if (viewer.classList.contains('is-full')) return exitFull();
    expanded(true);
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
      enteredFullscreen = true;
      if (!viewer.open) exitFull();
    } catch { /* Keep the in-page fullscreen layout on unsupported devices. */ }
  };
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && enteredFullscreen) exitFull();
  });
  viewer.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const action = { '+':plus, '=':plus, '-':minus, '0':reset, f:full, F:full }[e.key];
    if (action) { e.preventDefault(); action.click(); }
  };

  cards.forEach(setupPreview);
  function setupPreview(card) {
    const badge = card.querySelector('.badge-tilt');
    const link = card.querySelector('.certificate-actions a[href$=".pdf"]');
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

    function viewCertificate() {
      restBadge();
      const title = card.querySelector('h3').textContent;
      viewer.querySelector('#document-title').textContent = title;
      viewer.querySelectorAll('a').forEach(anchor => anchor.href = link.href);
      page.alt = title + ' certificate awarded to Pattanachai Sawetbunchoed';
      page.onload = () => { if (viewer.open) setZoom(zoom); };
      page.src = card.dataset.preview;
      viewer.showModal();
      setZoom(1);
      if (reducedMotion.matches) return;
      const rect = badge.getBoundingClientRect();
      if (rect.width && rect.bottom > 0 && rect.top < innerHeight) {
        const spin = badge.querySelector('img').cloneNode();
        spin.className = 'cert-spin';
        spin.alt = '';
        Object.assign(spin.style, { left:rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px' });
        viewer.append(spin);
        const dx = (innerWidth - rect.width)/2 - rect.left;
        const dy = (innerHeight - rect.height)/2 - rect.top;
        const animation = spin.animate([
          { transform:'perspective(900px) rotateY(0deg)' },
          { transform:'translate('+dx+'px,'+dy+'px) perspective(900px) rotateY(275deg) scale(1.55)', opacity:0 }
        ], { duration:460, easing:'ease-in-out' });
        animation.onfinish = () => spin.remove();
      }
      sheet.animate([{ opacity:0, transform:'scale(.72)' }, { opacity:1, transform:'scale(1)' }],
        { delay:200, duration:360, easing:'cubic-bezier(.2,.7,.28,1)', fill:'backwards' });
    }
    badge.disabled = false;
    badge.onclick = viewCertificate;
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-label', badge.getAttribute('aria-label'));
    link.querySelector('span').textContent = '\u2922';
    // Preserve direct PDF access for modified clicks and the download link.
    document.addEventListener('click', e => {
      const target = e.target.closest('a');
      if (!target || target.href !== link.href || viewer.contains(target) ||
          e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      viewCertificate();
    });
  }

  viewer.querySelector('.document-close').onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === viewer || e.target === sheet) viewer.close(); };
  viewer.onclose = () => {
    exitFull();
    viewer.querySelector('.cert-spin')?.remove();
    sheet.getAnimations().forEach(animation => animation.cancel());
  };
})();
