// About me interactions. Keep the portrait and biography readable without effects.
(() => {
  const page = document.querySelector('#about');
  const card = page.querySelector('.about-portrait');
  const flip = card.querySelector('.id-flip');
  const front = card.querySelector('.id-front');
  const back = card.querySelector('.id-back');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  // Fine interlocking lines, clipped to a corner on each side of the card.
  const engraving = document.createElementNS('http://www.w3.org/2000/svg','svg');
  engraving.setAttribute('viewBox','-100 -100 200 200');
  engraving.setAttribute('class','id-engraving');
  engraving.setAttribute('aria-hidden','true');
  engraving.setAttribute('fill','none');
  engraving.setAttribute('stroke','currentColor');
  engraving.setAttribute('stroke-width','.46');
  for (let i=0;i<42;i++) {
    const line=document.createElementNS(engraving.namespaceURI,'ellipse');
    line.setAttribute('rx','96');
    line.setAttribute('ry',String(43+8*Math.sin(i*Math.PI/3)));
    line.setAttribute('transform','rotate('+i*180/42+')');
    engraving.append(line);
  }
  front.querySelector('.portrait-frame').prepend(engraving);
  back.prepend(engraving.cloneNode(true));
  front.querySelector('.id-action').textContent = 'Flip ID ↻';
  flip.hidden = false;
  card.addEventListener('animationend',event=>{
    if (event.animationName==='id-gleam') card.classList.remove('about-enter');
  });
  const backScan = back.querySelector('.id-scan');
  const frontScan = backScan.cloneNode();
  front.append(frontScan);
  flip.onclick = () => {
    const flipped = card.classList.toggle('flipped');
    if (motion.matches) {
      const beam = flipped ? backScan : frontScan;
      beam.getAnimations().forEach(a=>a.cancel());
      beam.animate([{transform:'translateY(-101%)'},{transform:'translateY(1%)'}],
        {delay:250,duration:720,easing:'ease-in-out'});
    }
    flip.setAttribute('aria-pressed', String(flipped));
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
  };
  function resetTilt() {
    for (const prop of ['--id-x','--id-y','--shine','--shine-y']) card.style.removeProperty(prop);
  }
  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    card.style.setProperty('--id-x', (0.5-y)*12 + 'deg');
    card.style.setProperty('--id-y', (x-0.5)*16 + 'deg');
    card.style.setProperty('--shine-y',y*100+'%');
    card.style.setProperty('--shine', (1-x)*100 + '%');
  });
  card.addEventListener('pointerleave',resetTilt);

  // The module names come from the Skills list. The diagrams are illustrative.
  const terminal = page.querySelector('.learning-console');
  const topics = document.querySelectorAll('.learning-strip li');
  const modules = {
    'Internet of Things': [
      'How sensors collect readings and send them over a network.',
      `<g transform="translate(55 47)"><circle r="5" fill="currentColor"/>
        <circle class="radio" r="15"/><circle class="radio" r="25"/><circle class="radio" r="35"/></g>
      <path class="packet" d="M93 47h55"/>
      <g transform="translate(153 22)"><rect width="56" height="21" rx="4"/><rect y="29" width="56" height="21" rx="4"/>
        <path d="M22 10h24M22 39h24"/><circle cx="10" cy="10" r="2"/><circle cx="10" cy="39" r="2"/></g>`
    ],
    'Machine Learning': [
      'How models learn patterns from examples and make predictions on new data.',
      neuralDiagram()
    ],
    'Computer Security': [
      'How authentication and access controls protect data.',
      `<path opacity=".45" d="M13 47h62M165 47h62M30 22h26l16 12h6M210 72h-26l-16-12h-6"/>
       <path class="packet" d="M13 47h62M165 47h62"/>
       <path d="M120 7Q135 18 151 19V43Q150 68 120 86Q90 68 89 43V19Q106 18 120 7Z" fill="currentColor" fill-opacity=".07"/>
       <rect x="107" y="40" width="26" height="20" rx="3"/>
       <path d="M112 40V34a8 8 0 0 1 16 0V40M120 48v6"/><circle cx="120" cy="48" r="2"/> `
    ],
    'Mobile Application Development': [
      'How mobile interfaces respond to touch and adapt to different screen sizes.',
      `<rect x="96" y="6" width="48" height="82" rx="8"/><path d="M114 12h12M114 82h12"/>
       <rect x="103" y="21" width="34" height="19" rx="2" fill="currentColor" fill-opacity=".12"/>
       <path d="M104 49h29M104 55h19M104 64h31M104 70h16M51 47h28m-9-8 9 8-9 8M189 47h-28m9-8-9 8 9 8"/>
       <circle class="radio" cx="130" cy="65" r="10"/><circle cx="130" cy="65" r="3" fill="currentColor"/>`
    ]
  };
  function neuralDiagram() {
    const layers=[[19,47,75],[10,35,59,84],[30,64]];
    return layers.map((ys,i)=>ys.map(y=>{
      const x=44+i*76;
      const edges=(layers[i+1]||[]).map(b=>`<path class="link" d="M${x+5} ${y}L${x+71} ${b}"/>`).join('');
      return edges+`<circle class="neuron" style="--layer:${i}" cx="${x}" cy="${y}" r="5"/>`;
    }).join('')).join('');
  }
  if (topics.length) {
    const list = document.createElement('ul');
    const hint = document.createElement('div');
    hint.className = 'module-hint';
    hint.innerHTML = '<svg aria-hidden="true" viewBox="0 0 240 94" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></svg><p aria-live="polite"></p>';
    list.setAttribute('aria-label','Currently learning');
    const diagram = hint.querySelector('svg');
    const text = hint.querySelector('p');
    const status = terminal.querySelector('.module-status');
    status.textContent = 'Currently learning / '+String(topics.length).padStart(2,'0');
    const buttons = Array.from(topics,item=>{
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.textContent.trim();
      li.append(btn);
      list.append(li);
      return btn;
    });
    let selected;
    function show(btn) {
      if (selected===btn) return;
      selected=btn;
      for (const item of buttons) item.setAttribute('aria-pressed',String(item===btn));
      const [note,art] = modules[btn.textContent] || [btn.textContent,''];
      diagram.innerHTML=art;
      text.textContent=note;
      if (motion.matches && !terminal.hidden) {
        diagram.animate([{opacity:.1,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:260});
      }
    }
    for (const [index,btn] of buttons.entries()) {
      btn.onclick=()=>show(btn);
      btn.onkeydown=e=>{
        const step={ArrowUp:-1,ArrowDown:1}[e.key];
        if(!step) return;
        e.preventDefault();
        const next=buttons[(index+step+buttons.length)%buttons.length];
        next.focus();
        show(next);
      };
    }
    terminal.append(list,hint);
    show(buttons[0]);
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

  // Draw each pen lift separately so the light follows the ink, including the underline.
  const signature=page.querySelector('.about-signature');
  const replay=page.querySelector('.signature-replay');
  const tip=signature.querySelector('.pen-tip');
  const strokes=[];
  for (const original of signature.querySelectorAll('path')) {
    for (const d of original.getAttribute('d').split(/(?=M)/)) {
      const path=original.cloneNode(false);
      path.setAttribute('d',d);
      original.before(path);
      strokes.push(path);
    }
    original.remove();
  }
  let writing;
  function finishWriting() {
    cancelAnimationFrame(writing);
    for (const path of strokes) path.style.strokeDashoffset='0';
    tip.setAttribute('visibility','hidden');
  }
  function sign(delay=0) {
    finishWriting();
    if(!motion.matches) return;
    const lengths=strokes.map(path=>path.getTotalLength());
    const line=lengths.length-1;
    const total=lengths.slice(0,line).reduce((sum,n)=>sum+n,0);
    for(const path of strokes) {
      path.style.strokeDasharray='1';
      path.style.strokeDashoffset='1';
    }
    const start=performance.now()+delay;
    function draw(now) {
      const elapsed=now-start;
      if (elapsed>=1500) return finishWriting();
      if (elapsed>=0) {
        let distance=elapsed<1220 ? total*elapsed/1220 : total+lengths[line]*(elapsed-1220)/280;
        for(const [i,path] of strokes.entries()) {
          const length=lengths[i];
          path.style.strokeDashoffset=String(1-Math.min(1,distance/length));
          if(distance<length) {
            const p=path.getPointAtLength(distance);
            tip.setAttribute('cx',p.x);
            tip.setAttribute('cy',p.y);
            tip.setAttribute('visibility','visible');
            break;
          }
          distance-=length;
        }
      }
      writing=requestAnimationFrame(draw);
    }
    writing=requestAnimationFrame(draw);
  }
  replay.onpointerenter=e=>{ if(e.pointerType==='mouse') sign(); };
  replay.onclick=()=>sign();

  const skyline=page.querySelector('.bkk-sky');
  page.addEventListener('pointermove',e=>{
    if(!motion.matches || e.pointerType!=='mouse') return;
    skyline.style.translate=((e.clientX/innerWidth-.5)*14)+'px '+((e.clientY/innerHeight-.5)*8)+'px';
  },{passive:true});
  page.onpointerleave=()=>skyline.style.removeProperty('translate');

  // Start below-the-fold effects only when they become visible.
  const sequence=new Map([
    [skyline,0],[card,200],[page.querySelector('.about-bio'),600],
    [page.querySelector('.about-availability'),600],[replay,800],
    [page.querySelector('.about-facts'),820],[terminal,1000]
  ]);
  let start;
  const entrance=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if(!isIntersecting || page.hidden || !motion.matches) continue;
      entrance.unobserve(target);
      const delay=Math.max(0,start+sequence.get(target)-performance.now());
      if(target===replay) sign(delay);
      else {
        target.style.setProperty('--intro-delay',delay+'ms');
        target.classList.add('about-enter');
      }
    }
  });
  function enterPage(){
    entrance.disconnect();
    finishWriting();
    dismiss();
    resetTilt();
    page.onpointerleave();
    for(const node of sequence.keys()) node.classList.remove('about-enter');
    replay.disabled=!motion.matches;
    if(page.hidden || !motion.matches) return;
    const curtain=document.querySelector('.page-curtain')?.getAnimations()[0];
    const wait=curtain ? Math.max(0,curtain.effect.getTiming().duration*.73-curtain.currentTime) : 0;
    start=performance.now()+wait;
    for(const node of sequence.keys()) entrance.observe(node);
  }
  motion.addEventListener('change',enterPage);
  new MutationObserver(enterPage).observe(page,{attributeFilter:['hidden']});
  enterPage();
})();
