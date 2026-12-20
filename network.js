// Positions are percentages. A link requires both a useful pairing and a shared project.
function initSkillNetwork(cards, showProject) {
  const section = document.querySelector('#skills');
  const list = section.querySelector('.skills-grid');
  const skills = [
    ['Pandas', 21,14, 'Clean and validate traffic survey spreadsheets before importing them into MySQL.'],
    ['GeoPandas', 49,10, 'Join public datasets to Bangkok district boundaries for spatial analysis.'],
    ['PostgreSQL', 77,14, 'Store district metrics with PostGIS and keep account history for EXMELLO.'],
    ['Chart.js', 10,41, 'Compare traffic counts and spending patterns with interactive charts.'],
    ['Flask', 30,39, 'Handle dashboard filters, transaction forms and queries against MySQL.'],
    ['Python', 50,46, 'Prepare survey data, work with geographic boundaries and build web applications.'],
    ['FastAPI', 70,39, 'Serve district indicators and handle account check-ins through web APIs.'],
    ['Next.js', 90,41, 'Build the check-in experience and study tools for EXMELLO.'],
    ['MySQL', 20,68, 'Store survey records, financial transactions and second-hand clothing listings.'],
    ['SQL', 44,73, 'Query relational data for maps, reports and product management.'],
    ['TypeScript', 64,72, 'Model data for interactive maps, study tools and property management screens.'],
    ['React', 85,68, 'Build interactive interfaces from reusable components.'],
    ['Node.js', 31,88, 'Connect SAITOR’s admin pages to MySQL through an Express product API.']
  ];
  const links = {
    Python:['Flask','Pandas','GeoPandas','FastAPI','SQL'],
    Flask:['Pandas','Chart.js','MySQL'],
    MySQL:['Chart.js','SQL','Node.js'],
    GeoPandas:['PostgreSQL','FastAPI'],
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
  const modes=document.createElement('div');
  modes.className='skill-modes view-switch';
  modes.setAttribute('role','group');
  modes.setAttribute('aria-label','Skills view');
  modes.innerHTML='<button type="button" aria-controls="skill-network">Network</button><button type="button" aria-controls="skill-list">List View</button>';
  list.id='skill-list';
  const graph=document.createElement('div');
  graph.id='skill-network';
  graph.innerHTML=`
    <div class="constellation" role="group" aria-label="Skills connected through shared projects">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
    </div>
    <div class="skill-inspector">
      <div aria-live="polite" aria-atomic="true">
        <small>Selected skill</small><h3></h3><p></p>
      </div>
      <small class="uses-title"></small>
      <div class="skill-uses"></div>
    </div>`;
  const field=graph.querySelector('.constellation');
  const svg=field.querySelector('svg');
  const uses=graph.querySelector('.skill-uses');
  const nodes=new Map(),edges=[];
  let selected;
  function illuminate(name) {
    const related=new Set();
    for(const {a,b,line} of edges){
      const lit=a===name || b===name;
      line.classList.toggle('lit',lit);
      if(lit) related.add(a===name?b:a);
    }
    for(const [key,node] of nodes) {
      node.button.classList.toggle('related',related.has(key));
      node.button.classList.toggle('highlighted',name===key);
    }
  }
  function select(name){
    selected=name;
    for(const [key,node] of nodes) node.button.setAttribute('aria-pressed',String(key===name));
    illuminate(name);
    const node=nodes.get(name);
    graph.querySelector('h3').textContent=name;
    graph.querySelector('p').textContent=node.note;
    graph.querySelector('.uses-title').textContent='Used in '+node.cards.length+(node.cards.length===1?' project':' projects');
    uses.replaceChildren();
    for(const card of node.cards) {
      const link=document.createElement('button');
      link.type='button';
      link.textContent=card.querySelector('.project-title').textContent;
      link.onclick=()=>showProject(card);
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
    button.innerHTML='<span>'+name+'</span>';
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
    field.append(button);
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
    if(event.pointerType!=='mouse') return;
    const rect=field.getBoundingClientRect();
    field.style.setProperty('--px',(event.clientX-rect.left)+'px');
    field.style.setProperty('--py',(event.clientY-rect.top)+'px');
    field.classList.add('tracking');
  };
  field.onpointerleave=()=>field.classList.remove('tracking');
  const [networkButton,listButton]=modes.children;
  const subtitle=section.querySelector('.section-heading > p');
  const original=subtitle.innerHTML;
  function view(network) {
    list.hidden=network;
    graph.hidden=!network;
    networkButton.setAttribute('aria-pressed',String(network));
    listButton.setAttribute('aria-pressed',String(!network));
    subtitle.innerHTML=network?'Select a skill to see where I used it.':original;
  }
  networkButton.onclick=()=>view(true);
  listButton.onclick=()=>view(false);
  section.querySelector('.section-heading').append(modes);
  list.before(graph);
  view(true);
}
