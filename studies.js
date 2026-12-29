(() => {
  const studies = {
    evolvia: {
      title:'EVOLVIA',
      steps:[
        ['What makes a population survive?', 'A population count tells you how many organisms survived, but it doesn’t explain why. I wanted to see how food, temperature and inherited traits change which behaviours survive across generations.'],
        ['Change one condition at a time.', 'I built a dashboard where you can change the environment and inspect individual organisms. Comparing rule-based behaviour with evolving neural networks makes it easier to see how different strategies play out.'],
        ['Keep the simulation off the UI thread.', 'A TypeScript engine runs at 30 Hz in Web Workers. React displays the latest population and trait data. Checkpoints stay in IndexedDB, with an optional FastAPI and PostgreSQL service for backups.'],
        ['Replay a run without storing every frame.', 'I used seeded randomness and deterministic checkpoints to reconstruct the same experiment. A bounded replay cache limits memory use, and a spatial index narrows the search for nearby organisms.'],
        ['Make experiments repeatable.', 'A saved checkpoint lets me revisit the conditions before a population changed. I learned to test simulation logic separately from rendering. The project has 171 automated tests and covers four browser profiles.']
      ],
      flow:['React controls','Web Workers · 30 Hz','IndexedDB','Optional API → PostgreSQL'],
      compare:['Seed + checkpoint','Replay the same run'],
      results:[['171','Automated tests'],['4','Browser profiles']]
    },
    geo: {
      title:'BKK Geospatial Intelligence',
      steps:[
        ['Where does density meet transit access?', 'Comparing districts by population alone overlooks their size and access to services. I wanted a map that could show how population density, rail coverage and healthcare vary across Bangkok’s 50 districts.'],
        ['Give each district a common key.', 'I used Python and GeoPandas to align district codes and check public datasets from BMA, DOPA, DRT and OpenStreetMap. This lets the map compare different indicators for the same area.'],
        ['From public records to map layers.', 'PostGIS spatial joins connect locations to district boundaries. FastAPI serves district metrics to a React dashboard, where MapLibre renders the same data in 2D and 3D.'],
        ['Keep repeated imports consistent.', 'I validated 5,100 age-group records and used upserts or source-specific replacement to avoid duplicating rows on reruns. I also kept the meaning of each metric explicit. Land within 800 m of a station measures proximity, not walking time.'],
        ['Compare districts side by side.', 'You can filter by multiple criteria, compare two to four districts, and share a view or export a CSV. Building the explorer taught me how much a clear definition and unit matter when comparing places.']
      ],
      flow:['Public datasets','Python · GeoPandas','PostgreSQL · PostGIS','FastAPI → React / MapLibre'],
      compare:['Validate source rows','Update matching records'],
      results:[['50','Bangkok districts'],['8','Indicators']]
    }
  };
  const chapters=['The problem','My approach','System architecture','Engineering challenges','Results & learnings'];
  const pad = n => String(n).padStart(2,'0');
  const dialog = document.createElement('dialog');
  dialog.className='case-study';
  dialog.setAttribute('aria-labelledby','study-title');
  dialog.innerHTML=`
    <div class="study-header"><small>Case study</small><strong id="study-title"></strong>
      <button type="button" aria-label="Close case study" autofocus>×</button></div>
    <div class="study-scroll" tabindex="0" role="region" aria-label="Case study chapters">
      <div class="study-scene" aria-hidden="true"></div>
      <div class="study-text"></div>
    </div>
    <div class="study-footer">
      <button type="button" aria-label="Previous chapter">←</button>
      <div class="study-steps"></div>
      <output></output>
      <button type="button" aria-label="Next chapter">→</button>
    </div>`;
  document.body.append(dialog);
  const scroll = dialog.querySelector('.study-scroll');
  const text = dialog.querySelector('.study-text');
  const scene = dialog.querySelector('.study-scene');
  const steps = dialog.querySelector('.study-steps');
  const [close,prev,next] = dialog.querySelectorAll('button');
  let current;
  function jump(index) {
    const target=text.children[index];
    if (target) scroll.scrollTo({top:target.offsetTop});
  }
  chapters.forEach((name,i)=>{
    const step=document.createElement('button');
    step.type='button';
    step.setAttribute('aria-label',name);
    step.title=name;
    step.onclick=()=>jump(i);
    steps.append(step);
  });
  prev.onclick=()=>jump(current-1);
  next.onclick=()=>jump(current+1);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target===dialog) dialog.close();
  };
  window.addEventListener('hashchange',()=>{if(dialog.open) dialog.close();});
  dialog.onkeydown=e=>{
    if(e.key==='ArrowRight' || e.key==='ArrowLeft'){
      e.preventDefault();
      jump(current+(e.key==='ArrowLeft'?-1:1));
    }
  };
  function sync() {
    if (!dialog.open) return;
    const middle=scroll.scrollTop+text.children[0].offsetHeight/2;
    const index=Array.from(text.children).findLastIndex(el=>el.offsetTop<=middle);
    if (index===current || index<0) return;
    current=index;
    prev.disabled=!index;
    next.disabled=index===chapters.length-1;
    dialog.querySelector('output').textContent=pad(index+1)+' / '+pad(chapters.length);
    Array.from(steps.children).forEach((button,i)=>{
      button.setAttribute('aria-current',String(i===index));
      scene.children[i].classList.toggle('on',i===index);
    });
  }
  scroll.onscroll=sync;
  new ResizeObserver(sync).observe(scroll);
  function diagram(key) {
    const geo=key==='geo';
    const layers=geo ?
      '<path d="M32 142l148-74 148 74-148 74Z M32 110l148-74 148 74-148 74Z M32 78L180 4l148 74-148 74Z"/><path d="M118 36l94 46-75 36M181 152v64M253 116v64"/>' :
      '<circle cx="180" cy="110" r="87"/><circle cx="180" cy="110" r="56"/><path d="M60 110L146 68 214 152 300 110 214 68 146 152Z M146 68H214M146 152H214"/>';
    const dots=geo?[[118,36],[212,82],[137,118],[253,116]]:[[60,110],[146,68],[146,152],[214,68],[214,152],[300,110]];
    return '<svg viewBox="0 0 360 220" fill="none" stroke="currentColor">'+layers+
      dots.map(([x,y],i)=>'<circle class="signal-node" style="--i:'+i+'" cx="'+x+'" cy="'+y+'" r="5" fill="currentColor"/>').join('')+'</svg>';
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('.study-launch');
    if (!trigger) return;
    const key=trigger.dataset.study;
    const card=document.querySelector('article[data-art="'+key+'"]');
    const data=studies[key];
    dialog.querySelector('#study-title').textContent=data.title;
    const preview=card.querySelector('.browser-screen img');
    scene.innerHTML=`
      <div><img alt="" src="${preview.src}"></div>
      <div>${diagram(key)}</div>
      <div class="study-flow">${data.flow.map(label=>'<span>'+label+'</span>').join('')}</div>
      <div class="study-flow">${data.compare.map(label=>'<span>'+label+'</span>').join('')}</div>
      <div class="study-outcome">${data.results.map(([n,label])=>'<span><b>'+n+'</b>'+label+'</span>').join('')}</div>`;
    text.innerHTML=data.steps.map(([headline,copy],i)=>`
      <div class="study-part">
        <small>${pad(i+1)} / ${chapters[i]}</small>
        <h3>${headline}</h3><p>${copy}</p>
      </div>`).join('');
    const links=document.createElement('div');
    links.className='show-links';
    card.querySelectorAll('.project-links a').forEach(a=>{
      const link=a.cloneNode(true);
      link.removeAttribute('class');
      links.append(link);
    });
    text.lastElementChild.append(links);
    current=-1;
    dialog.showModal();
    scroll.scrollTo({top:0,behavior:'instant'});
    sync();
  });
})();
