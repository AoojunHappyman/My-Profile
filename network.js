// Positions are percentages. A link requires both a useful pairing and a shared project.
function initSkillNetwork(cards, projects) {
  const section = document.querySelector('#skills');
  const list = section.querySelector('.skills-grid');
  const skills = [
    ['Pandas', 14,17, 'Clean and validate traffic survey spreadsheets before importing them into MySQL.'],
    ['GeoPandas', 36,11, 'Join public datasets to Bangkok district boundaries for spatial analysis.'],
    ['PostGIS', 56,10, 'Use spatial joins to match geographic features to Bangkok district boundaries.'],
    ['PostgreSQL', 78,15, 'Store district metrics with PostGIS and keep account history for EXMELLO.'],
    ['Chart.js', 10,41, 'Compare traffic counts and spending patterns with interactive charts.'],
    ['Flask', 30,39, 'Handle dashboard filters, transaction forms and queries against MySQL.'],
    ['Python', 50,46, 'Prepare survey data, work with geographic boundaries and build web applications.'],
    ['FastAPI', 70,39, 'Serve district indicators and handle account check-ins through web APIs.'],
    ['Next.js', 90,41, 'Build the check-in experience and study tools for EXMELLO.'],
    ['MySQL', 20,68, 'Store survey records, financial transactions and second-hand clothing listings.'],
    ['SQL', 44,73, 'Query relational data for maps, reports and product management.'],
    ['TypeScript', 62,68, 'Model data for interactive maps, study tools and property management screens.'],
    ['React', 85,65, 'Build interactive interfaces from reusable components.'],
    ['MapLibre', 76,87, 'Render district boundaries on the interactive map and shade them by the selected indicator.'],
    ['Node.js', 31,87, 'Connect SAITOR’s admin pages to MySQL through an Express product API.']
  ];
  const links = {
    Python:['Flask','Pandas','GeoPandas','FastAPI','SQL'],
    Flask:['Pandas','Chart.js','MySQL'],
    MySQL:['Chart.js','SQL','Node.js'],
    GeoPandas:['PostGIS','FastAPI'],
    PostGIS:['PostgreSQL','FastAPI'],
    MapLibre:['TypeScript','React'],
    FastAPI:['PostgreSQL','TypeScript','React','Next.js'],
    SQL:['PostgreSQL','Node.js'],
    React:['TypeScript','Next.js'],
    TypeScript:['Next.js','PostgreSQL']
  };
  const data = new Map();
  for(const card of cards.values()){
    const tags=new Set([...card.querySelectorAll('.tags li')].map(li=>li.textContent.trim()));
    if(tags.has('PostgreSQL') || tags.has('MySQL')) tags.add('SQL');
    data.set(card,tags);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titleOf = card => card.querySelector('.project-title').textContent.trim();
  const pad = n => String(n).padStart(2,'0');
  function projectLink(card) {
    const link = document.createElement('a');
    link.href = '#projects';
    link.dataset.project = card.dataset.art;
    link.textContent = titleOf(card);
    return link;
  }

  // A local mask keeps the marks monochrome until a list item is highlighted.
  const brands = {
    Tableau:['tableau','#5799d2','simple-icons'],Excel:['microsoftexcel','#21a366','simple-icons'],
    GeoPandas:['geopandas','#139c5a','simple-icons'],MapLibre:['maplibre','#396cb2','simple-icons'],
    'Leaflet.js':['leaflet','#199900','simple-icons'],
    Python:['python','#ffd845'],Java:['java','#ea2d2e'],TypeScript:['typescript','#3178c6'],
    HTML:['html5','#e44d26'],CSS:['css3','#1572b6'],JavaScript:['javascript','#f0db4f'],
    React:['react','#61dafb'],'Next.js':['nextjs'],'Tailwind CSS':['tailwindcss','#38bdf8'],
    Flask:['flask'],FastAPI:['fastapi','#009688'],'Node.js':['nodejs','#5fa04e'],
    MySQL:['mysql','#00758f'],PostgreSQL:['postgresql','#336791'],Pandas:['pandas','#e70488'],
    'Chart.js':['chartjs','#ff6384'],Git:['git','#f34f29'],GitHub:['github'],
    'VS Code':['vscode','#3c99d4'],Figma:['figma','#f24e1e'],Postman:['postman','#ff6c37']
  };
  const symbols = {
    db:'M3 6C3 1 21 1 21 6S3 11 3 6V18C3 23 21 23 21 18V6M3 12C3 17 21 17 21 12',
    pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    flow:'M3 3h6v6H3zM15 15h6v6h-6zM9 6h9v9m-4-4 4 4 4-4',
    plot:'M3 2v19h19M7 16v-3m6 3V7m6 9V4',
    clean:'M3 13l6 6L21 5',
    find:'M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0'
  };
  const symbolNames = {SQL:'db',PostGIS:'pin',
    'ER Modelling':'flow','ETL / Data Pipeline':'flow','Data Cleaning':'clean','Exploratory Data Analysis':'find'};
  function mark(name) {
    const icon = document.createElement('i');
    icon.className = 'tech-mark';
    icon.setAttribute('aria-hidden','true');
    const brand = brands[name];
    if (brand) {
      const src='vendor/'+(brand[2] || 'devicon')+'/'+brand[0]+'.svg';
      if (location.protocol==='file:') {
        // Browsers block external masks on local file previews.
        const img=new Image();
        img.src=src;
        img.alt='';
        icon.append(img);
      } else icon.style.setProperty('--mark','url("'+src+'")');
      if (brand[1]) icon.style.setProperty('--brand',brand[1]);
    } else {
      icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[symbolNames[name] || 'plot']+'"/></svg>';
    }
    return icon;
  }
  const modes=document.createElement('div');
  modes.className='skill-modes view-switch';
  modes.setAttribute('role','group');
  modes.setAttribute('aria-label','Skills view');
  modes.innerHTML=`<button type="button" aria-controls="skill-network">Network</button>
    <button type="button" aria-controls="skill-trace">Project Trace</button>
    <button type="button" aria-controls="skill-list">List View</button>`;
  list.id='skill-list';
  const graph=document.createElement('div');
  graph.id='skill-network';
  graph.className='skill-board';
  graph.innerHTML=`
    <div class="constellation" role="group" aria-label="Skills connected through shared projects">
      <div class="skill-plane">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
      </div>
    </div>
    <div class="skill-inspector">
      <div class="skill-summary">
        <div class="skill-description" aria-live="polite" aria-atomic="true">
          <div class="skill-symbol"></div>
          <small>Selected skill</small><h3></h3><p></p>
        </div>
        <figure class="skill-preview" hidden><img alt=""><figcaption></figcaption></figure>
      </div>
      <small class="uses-title"></small>
      <div class="skill-uses"></div>
    </div>`;
  const field=graph.querySelector('.constellation');
  const plane=field.querySelector('.skill-plane');
  const svg=plane.querySelector('svg');
  const uses=graph.querySelector('.skill-uses');
  const preview=graph.querySelector('.skill-preview');
  const nodes=new Map(),edges=[];
  let selected;
  function illuminate(name, stack) {
    const related=new Set();
    for(const {a,b,line} of edges){
      const lit=stack ? stack.has(a) && stack.has(b) : a===name || b===name;
      line.classList.toggle('lit',lit);
      if(lit) related.add(a===name?b:a);
    }
    for(const [key,node] of nodes) {
      node.button.classList.toggle('related',stack ? stack.has(key) : related.has(key));
      node.button.classList.toggle('highlighted',name===key);
    }
  }
  function hidePreview() {
    preview.hidden=true;
    field.classList.remove('tracing');
    illuminate(selected);
  }
  function showPreview(card) {
    const stack=data.get(card);
    illuminate(null,stack);
    field.classList.add('tracing');
    preview.querySelector('img').src=card.querySelector('.browser-screen img').src;
    preview.querySelector('figcaption').textContent=[...stack].slice(0,5).join(' · ');
    preview.hidden=false;
  }
  function select(name){
    selected=name;
    hidePreview();
    for(const [key,node] of nodes) node.button.setAttribute('aria-pressed',String(key===name));
    const node=nodes.get(name);
    graph.querySelector('h3').textContent=name;
    graph.querySelector('.skill-symbol').replaceChildren(mark(name));
    graph.querySelector('p').textContent=node.note;
    graph.querySelector('.uses-title').textContent='Used in '+node.cards.length+(node.cards.length===1?' project':' projects');
    uses.replaceChildren();
    for(const card of node.cards) {
      const link=projectLink(card);
      link.onpointerenter=e=>{ if(e.pointerType==='mouse') showPreview(card); };
      link.onfocus=()=>{ if(link.matches(':focus-visible')) showPreview(card); };
      link.onpointerleave=link.onblur=link.onclick=hidePreview;
      uses.append(link);
    }
  }
  for(const [name,x,y,note] of skills){
    const examples=[...data.keys()].filter(card=>data.get(card).has(name));
    if(!examples.length) continue;
    const button=document.createElement('button');
    button.type='button';
    button.className='skill-node';
    button.style.left=x+'%';
    button.style.top=y+'%';
    button.innerHTML='<i aria-hidden="true"></i><span>'+name+'</span>';
    button.onclick=()=>{
      select(name);
      const rect=graph.getBoundingClientRect();
      if(matchMedia('(max-width:960px)').matches && uses.getBoundingClientRect().bottom>innerHeight) {
        const distance=Math.min(rect.bottom-innerHeight,rect.top-76);
        if(distance>0) window.scrollBy({top:distance,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
      }
    };
    button.onpointerenter=e=>{if(e.pointerType==='mouse' && matchMedia('(hover:hover)').matches) illuminate(name);};
    button.onpointerleave=()=>illuminate(selected);
    button.onfocus=()=>illuminate(name);
    button.onblur=()=>illuminate(selected);
    nodes.set(name,{button,x,y,note,cards:examples});
    plane.append(button);
  }
  for(const [a,targets] of Object.entries(links)){
    const start=nodes.get(a);
    for(const b of targets){
      const end=nodes.get(b);
      if(!start || !end || !start.cards.some(card=>end.cards.includes(card))) continue;
      const line=document.createElementNS(svg.namespaceURI,'path');
      const mx=(start.x+end.x)/2-(end.y-start.y)*.09;
      const my=(start.y+end.y)/2+(end.x-start.x)*.09;
      line.setAttribute('d',`M${start.x} ${start.y} Q${mx} ${my} ${end.x} ${end.y}`);
      line.setAttribute('pathLength','100');
      const pulse=line.cloneNode();
      const group=document.createElementNS(svg.namespaceURI,'g');
      group.append(line,pulse);
      svg.append(group);
      edges.push({a,b,line:group});
    }
  }
  if(!nodes.size) return;
  select(nodes.has('Python') ? 'Python' : nodes.keys().next().value);
  field.onpointermove=event=>{
    if(event.pointerType!=='mouse' || reduced.matches) return;
    const rect=field.getBoundingClientRect();
    const x=event.clientX-rect.left, y=event.clientY-rect.top;
    field.style.setProperty('--px',x+'px');
    field.style.setProperty('--py',y+'px');
    field.style.setProperty('--pitch', (0.5-y/rect.height)*7+'deg');
    field.style.setProperty('--yaw', (x/rect.width-0.5)*6+'deg');
    field.classList.add('tracking');
  };
  field.onpointerleave=()=>field.classList.remove('tracking');
  reduced.addEventListener('change',()=>field.classList.remove('tracking'));

  // Trace and the Architecture dialog share one description of each project.
  const trace=document.createElement('div');
  trace.id='skill-trace';
  trace.className='skill-board';
  trace.innerHTML=`<div class="trace-map">
    <label>Project<select aria-label="Trace a project"></select></label>
    <ol aria-label="Project steps"></ol>
  </div>
  <div class="skill-inspector">
    <img alt="" class="trace-image">
    <div class="trace-note" aria-live="polite" aria-atomic="true">
      <small></small><h3></h3><p></p>
    </div>
  </div>`;
  const picker=trace.querySelector('select');
  const path=trace.querySelector('ol');
  const inspector=trace.querySelector('.skill-inspector');
  for (const name of cards.keys()) if (projects[name]) picker.add(new Option(name,name));
  const geo=document.querySelector('article[data-art="geo"]');
  if (geo && projects[titleOf(geo)]) picker.value=titleOf(geo);
  function drawTrace(origins) {
    const card=cards.get(picker.value);
    const [label,steps]=projects[picker.value];
    const img=inspector.querySelector('img');
    const source=card.querySelector('.browser-screen img');
    img.src=source.src;
    img.alt=source.alt;
    inspector.querySelector('a')?.remove();
    inspector.append(projectLink(card));
    path.replaceChildren();
    function inspect(i) {
      const [,tech,detail]=steps[i];
      Array.from(path.children).forEach((row,j)=>{
        row.firstChild.setAttribute('aria-pressed',String(j===i));
        row.classList.toggle('visited',j<i);
      });
      inspector.querySelector('small').textContent=label+' / '+pad(i+1)+' of '+pad(steps.length);
      inspector.querySelector('h3').textContent=tech;
      inspector.querySelector('p').textContent=detail;
      path.querySelector('p')?.remove();
      const inline = document.createElement('p');
      inline.textContent = detail;
      path.children[i].append(inline);
    }
    steps.forEach(([stage,tech],i)=>{
      const li=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.innerHTML='<small></small><strong></strong>';
      button.querySelector('small').textContent=pad(i+1)+' / '+stage;
      button.querySelector('strong').textContent=tech;
      button.onclick=()=>inspect(i);
      li.append(button);
      path.append(li);
    });
    inspect(0);
    if (reduced.matches) return;
    Array.from(path.children).forEach((row,i)=>{
      const box=row.getBoundingClientRect();
      const source=origins?.get(steps[i][1].split(' · ')[0]);
      const dx=source ? source.left+source.width/2-box.left-box.width/2 : 0;
      const dy=source ? source.top+source.height/2-box.top-box.height/2 : 12;
      row.animate([{opacity:0, transform:'translate('+dx+'px,'+dy+'px) scale('+(source ? .18 : .96)+')'},
        {opacity:1,transform:'none'}],{duration:410,delay:i*55,easing:'cubic-bezier(.2,.74,.18,1)',fill:'backwards'});
    });
  }
  picker.onchange=()=>drawTrace();

  // Only associate extra concepts with projects that explicitly document them.
  const examplesByConcept = {
    'ER Modelling':['schema'], 'Data Cleaning':['traffic'], 'ETL / Data Pipeline':['traffic','geo']
  };
  const bubble = document.createElement('div');
  bubble.className='skill-evidence';
  bubble.setAttribute('aria-hidden','true');
  const dismiss=()=>bubble.remove();
  for(const tag of list.querySelectorAll('.tags li')){
    const name=tag.textContent.trim();
    const examples=[...data].filter(([card,stack])=>stack.has(name) ||
      examplesByConcept[name]?.includes(card.dataset.art)).map(([card])=>titleOf(card));
    let target=tag.querySelector('button');
    if(!target && examples.length) {
      target=document.createElement('button');
      target.type='button';
      target.textContent=name;
      tag.replaceChildren(target);
      target.className='evidence-toggle';
      target.onclick=()=>bubble.isConnected && bubble.dataset.skill===name ? dismiss() : reveal();
    }
    (target||tag).prepend(mark(name));
    if(!examples.length) continue;
    target.setAttribute('aria-description','Used in '+examples.join(', '));
    function reveal() {
      bubble.dataset.skill=name;
      bubble.replaceChildren();
      for (const project of examples) {
        const line=document.createElement('div');
        line.textContent=project;
        bubble.append(line);
      }
      document.body.append(bubble);
      const rect=tag.getBoundingClientRect();
      const x=rect.left+(rect.width-bubble.offsetWidth)/2;
      bubble.style.left=Math.max(12,Math.min(x,document.documentElement.clientWidth-bubble.offsetWidth-12))+'px';
      const top=rect.top-bubble.offsetHeight-10;
      bubble.style.top=(top>76?top:rect.bottom+10)+'px';
    }
    tag.onpointerenter=e=>{ if(e.pointerType==='mouse') reveal(); };
    tag.onpointerleave=e=>{ if(e.pointerType==='mouse') dismiss(); };
    target.onfocus=()=>{ if(target.matches(':focus-visible') && !target.classList.contains('evidence-toggle')) reveal(); };
    target.onblur=dismiss;
    if(!target.classList.contains('evidence-toggle')) target.addEventListener('click',dismiss);
  }
  document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.skill-group li')) dismiss(); });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') { dismiss(); hidePreview(); }
  });
  window.addEventListener('scroll',dismiss,{passive:true});
  window.addEventListener('resize',dismiss);
  const panels=[graph,trace,list];
  const subtitle=section.querySelector('.section-heading > p');
  const captions=['Select a skill to see where I used it.','Choose a project, then select a step to explore how it works.','Explore the toolkit and its connections to my projects.'];
  function view(index) {
    const origins=new Map();
    if(index===1 && !graph.hidden && !reduced.matches) {
      for (const [name,n] of nodes) origins.set(name,n.button.getBoundingClientRect());
    }
    dismiss();
    hidePreview();
    panels.forEach((panel,i)=>{
      panel.hidden=index!==i;
      modes.children[i].setAttribute('aria-pressed',String(i===index));
    });
    subtitle.textContent=captions[index];
    if(index===1) drawTrace(origins);
  }
  [...modes.children].forEach((button,i)=>button.onclick=()=>view(i));
  section.querySelector('.section-heading').append(modes);
  list.before(graph,trace);
  view(0);

  const boot=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting)) return;
    boot.disconnect();
    if(reduced.matches) return;
    const delay=document.querySelector('.page-curtain')?.getAnimations().length ? 580 : 0;
    const intro=(el,frames,start,duration)=>el.animate(frames,{
      duration,delay:delay+start,fill:'backwards',easing:'cubic-bezier(.18,.7,.24,1)'
    });
    for (const [name,{button,x,y}] of nodes) {
      const distance=Math.hypot(x-50,y-46);
      intro(button,[{opacity:0,scale:.6},{opacity:1,scale:1}],name==='Python'?0:200+distance*9,300);
    }
    intro(svg,[{clipPath:'circle(0% at 50% 46%)'},{clipPath:'circle(80% at 50% 46%)'}],140,820);
    intro(graph.querySelector('.skill-inspector'),[{opacity:0,transform:'translateX(14px)'},{opacity:1,transform:'none'}],680,425);
  });
  boot.observe(field);
  new MutationObserver(()=>{ if(section.hidden) { dismiss();hidePreview(); } }).observe(section,{attributes:true,attributeFilter:['hidden']});
}
