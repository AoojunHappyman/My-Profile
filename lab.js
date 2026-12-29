(() => {
  const $ = selector => document.querySelector(selector);
  const lab = $('#lab');
  const body = $('#lab-body');
  const rain = $('#rain');
  const desk = $('#workspace');
  const controls = $('#commands');
  const panel = $('#sculpture');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const projects = {
    'BKK Traffic Insight': ['Survey pipeline', [
      ['Source', 'BMA reports', 'Traffic surveys record observations at specific places and times. They do not measure live congestion.'],
      ['Transform', 'Python · Pandas', 'Clean and validate the spreadsheet records before importing them.'],
      ['Store', 'MySQL', 'Keep the survey records available for filtering by observation date, location and time period.'],
      ['Serve', 'Flask', 'Apply the selected filters and prepare traffic summaries and location comparisons.'],
      ['Visualize', 'Chart.js', 'Compare observed periods with charts and tables, keeping the survey coverage visible.']
    ]],
    'BKK Geospatial Intelligence': ['Geospatial pipeline', [
      ['Source', 'Public datasets', 'Combine district boundaries and public data from BMA, DOPA, DRT and OpenStreetMap.'],
      ['Transform', 'Python · GeoPandas', 'Validate the source data and align geographic features with Bangkok’s 50 districts.'],
      ['Store', 'PostgreSQL · PostGIS', 'Join locations to districts and prepare spatial metric views.'],
      ['Serve', 'FastAPI', 'Serve 8 district indicators, citywide benchmarks and rankings to the dashboard.'],
      ['Explore', 'React · MapLibre', 'Explore 2D and 3D maps, save districts locally and compare 2–4 matches. Share the view or export a filtered CSV.']
    ]],
    'Expense Tracker': ['Transaction flow', [
      ['Input', 'Transaction form', 'Record an income or expense with its amount, category and date.'],
      ['Application', 'Python · Flask', 'Handle the submitted transaction and retrieve records for the selected filters.'],
      ['Storage', 'MySQL', 'Store financial records for use in summaries and comparisons.'],
      ['Serve', 'Flask', 'Return the filtered records for the financial overview.'],
      ['Output', 'Chart.js', 'Compare monthly income and spending or review expenses by category.']
    ]],
    'EXMELLO': ['Account check-in flow', [
      ['Client', 'Next.js · React', 'Choose a mood and what is on your mind. Guest history stays in the browser.'],
      ['API', 'FastAPI', 'Support account-based check-ins, recommendations and focus sessions.'],
      ['Storage', 'PostgreSQL', 'Persist account activity so a signed-in user can revisit earlier sessions.'],
      ['Serve', 'FastAPI', 'Return saved check-ins for the signed-in user.'],
      ['Experience', 'Study tools', 'Use rule-based suggestions to choose a focus timer, guided breathing or a short break.']
    ]],
    'EVOLVIA': ['Artificial Life & Evolution Simulator', [
      ['Interface', 'React UI', 'Configure ecosystems, launch survival missions, and adjust environmental conditions through an interactive simulation dashboard.'],
      ['Simulation', 'Evolution Engine', 'A deterministic TypeScript simulation engine running in Web Workers, modeling genetic inheritance, mutations, reproduction, and natural selection.'],
      ['Intelligence', 'Neural Networks', 'Organisms use evolving neural networks to perceive their surroundings, make decisions, and adapt their behavior across generations.'],
      ['Analytics', 'Live Analytics', 'Track population dynamics, genetic diversity, survival rates, and behavioral changes through real-time charts and statistical analysis.'],
      ['Persistence', 'Storage & Replay', 'Save and replay experiments using deterministic checkpoints and IndexedDB, with optional FastAPI and PostgreSQL integration for server-side backups.']
    ]],
    'CondoFlow': ['Frontend prototype', [
      ['Entry', 'Role switcher', 'Preview the application as an administrator, owner, tenant or general user.'],
      ['Interface', 'React · TypeScript', 'Walk through simulated workflows for leases, billing, maintenance and parcel tracking.'],
      ['Persistence', 'Local storage', 'Keep sample data in the browser for repeat walkthroughs of the prototype.']
    ]],
    'SAITOR': ['Product management', [
      ['Admin', 'JavaScript', 'Add a listing, update product details and photos, or remove an item from the catalog.'],
      ['Service', 'Node.js · Express', 'Handle product requests and restrict create, update and delete operations to signed-in admins.'],
      ['Storage', 'MySQL', 'Store product records and linked images together, starting with the initial catalog seed data.'],
      ['API', 'Express', 'Return product details and images for the public catalog.'],
      ['Storefront', 'JavaScript', 'Browse the storefront on Vercel and check photos, condition and ratings.']
    ]],
    'STARBUCKS DB SYSTEM': ['Database design process', [
      ['Scope', 'Business rules', 'Identify how ordering, stock replenishment and loyalty rewards interact.'],
      ['Model', 'Chen ER/EER', 'Map entities, attributes and relationship cardinalities in the ER diagram.'],
      ['Schema', 'Relational model', 'Transform the conceptual model into relations and normalize the schema to third normal form.'],
      ['Reference', 'Data dictionary', 'Document attribute definitions so the team can interpret the schema consistently.']
    ]]
  };
  const rows = [];
  const cards = new Map();
  for (const card of document.querySelectorAll('article.project')) {
    const name = card.querySelector('.project-title').textContent.trim();
    cards.set(name, card);
    const skills = [...card.querySelectorAll('.tags li')].map(li=>li.textContent).join(', ');
    rows.push([name, card.dataset.category || 'Other', card.closest('#team-projects') ? 'Team' : 'Personal', skills]);
    if (!projects[name]) continue;
    const launch = button('Details & architecture', () => architecture(name));
    launch.className = 'architecture-link';
    launch.setAttribute('aria-haspopup','dialog');
    const details = card.querySelector('.project-details');
    details.hidden = true;
    const highlights = card.querySelector('.project-highlights');
    if (highlights) highlights.hidden = true;
    card.querySelector('.project-links').append(launch);
  }

  function button(text, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = action;
    return b;
  }
  let worker, timeout, treeObserver;
  function stopQuery() {
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
  }
  function cleanup() {
    stopQuery();
    treeObserver?.disconnect();
  }
  function open(view,title) {
    cleanup();
    lab.dataset.view = view;
    $('#lab-title').textContent = title;
    body.replaceChildren();
    if (!lab.open) lab.showModal();
    lab.scrollTop = 0;
  }
  lab.onclose = cleanup;
  $('.lab-close').onclick = () => lab.close();
  lab.addEventListener('click', e => {
    if (e.target !== lab) return;
    const r = lab.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) lab.close();
  });

  function architecture(name) {
    portfolioVisit.record('project:'+cards.get(name).dataset.art);
    open('architecture', 'Project details');
    const [label,steps] = projects[name];
    body.innerHTML = '<select aria-label="Select a project"></select><p class="lab-caption"></p><div class="route"></div><div class="stage" aria-live="polite"></div><div class="route-controls"></div>';
    const select = body.querySelector('select');
    for (const project of cards.keys()) if (projects[project]) select.add(new Option(project,project));
    select.value = name;
    select.onchange = () => architecture(select.value);
    const card = cards.get(name);
    const notes = card.querySelector('.project-details > div').cloneNode(true);
    notes.className = 'project-notes';
    const highlights = card.querySelector('.project-highlights')?.cloneNode(true);
    if (highlights) {
      highlights.hidden = false;
      notes.prepend(highlights);
    }
    // The interactive route already presents the five stages of the static fallback.
    notes.querySelector('.data-pipeline')?.remove();
    const route = body.querySelector('.route');
    route.setAttribute('role','group');
    route.setAttribute('aria-label', label);
    route.style.setProperty('--hops', steps.length - 1);
    const toggle = button('Ⅱ Pause', () => {
      const paused = route.classList.toggle('paused');
      toggle.textContent = paused ? '▷ Play' : 'Ⅱ Pause';
      toggle.setAttribute('aria-label', paused ? 'Resume flow animation' : 'Pause flow animation');
    });
    toggle.className = 'flow-toggle';
    toggle.setAttribute('aria-label','Pause flow animation');
    body.append(notes);
    const heading = body.querySelector('.lab-caption');
    heading.classList.add('flow-heading');
    heading.append('Architecture / ' + label, toggle);
    let current = 0;
    const nodes = steps.map(([kind,tech],i) => {
      const node = button('', () => activate(i));
      const caption = document.createElement('small');
      caption.textContent = '0'+(i+1)+' / '+kind;
      node.append(caption,tech);
      if (i) {
        const wire = document.createElement('span');
        wire.className = 'flow-wire';
        wire.setAttribute('aria-hidden','true');
        wire.style.setProperty('--hop', i - 1);
        route.append(wire);
      }
      route.append(node);
      return node;
    });
    const previous = button('← Previous', () => activate(current-1));
    const next = button('Next →', () => activate(current+1));
    const controls = $('.route-controls');
    controls.append(previous);
    const source = card.querySelector('a[href*="github.com/"]')?.cloneNode(true);
    if (source) {
      source.textContent = 'GitHub ↗';
      source.className = '';
      controls.append(source);
    }
    controls.append(next);
    function activate(index) {
      current = index;
      nodes.forEach((node,i)=>node.setAttribute('aria-pressed', String(i===index)));
      previous.disabled = index===0;
      next.disabled = index===nodes.length-1;
      const title = document.createElement('strong');
      title.textContent = steps[index][1];
      $('.stage').replaceChildren(title,steps[index][2]);
    }
    activate(0);
    select.focus();
  }

  function go(fn) {
    return () => {
      lab.close();
      if (desk.open) desk.close();
      requestAnimationFrame(fn);
    };
  }
  function showProject(card) {
    // Use the same deep link as the skill tree. It also resets incompatible filters.
    const link = $('.page-index a[href="#projects"]');
    link.dataset.project = card.dataset.art;
    link.click();
    delete link.dataset.project;
    portfolioVisit.record('project:'+card.dataset.art);
    $('.universe h3 button').focus({preventScroll:true});
  }

  // Selected examples, grouped by project so multiple tools can converge on one card.
  const treeData = {
    Python: [
      {names:['BKK Traffic Insight'], tools:{
        Pandas:'Cleaned and validated traffic survey spreadsheets before loading them into MySQL.'
      }},
      {names:['BKK Geospatial Intelligence'], tools:{
        GeoPandas:'Joined public datasets to district boundaries for spatial analysis across all 50 Bangkok districts.',
        FastAPI:'Served district metrics for interactive maps, comparisons and CSV exports.'
      }}
    ],
    SQL: [
      {names:['BKK Traffic Insight','Expense Tracker'], tools:{
        MySQL:'Stored validated traffic surveys and financial transactions in their respective project databases.'
      }},
      {names:['BKK Geospatial Intelligence','EXMELLO'], tools:{
        PostgreSQL:'Used PostGIS for district metrics in BKK Geospatial Intelligence and PostgreSQL for account history in EXMELLO.'
      }}
    ],
    TypeScript: [
      {names:['BKK Geospatial Intelligence'], tools:{MapLibre:'Rendered interactive district maps with a React and TypeScript interface.'}},
      {names:['EXMELLO'], tools:{'Next.js':'Built the mood check-in and study tools in a TypeScript web interface.'}},
      {names:['CondoFlow'], tools:{React:'Designed responsive components and a Kanban board for maintenance requests.'}}
    ]
  };

  function skillTree(language = 'Python', initialTool) {
    open('tree','Interactive Skill Tree');
    body.innerHTML = `
      <div class="tree-tabs" role="group" aria-label="Choose a language"></div>
      <div class="tree-graph">
        <svg aria-hidden="true"></svg>
        <strong class="tree-root"></strong>
        <div class="tree-tools"></div>
        <div class="tree-projects"></div>
      </div>
      <p class="tree-note" aria-live="polite"></p>`;
    const graph = $('.tree-graph');
    const svg = graph.querySelector('svg');
    const root = $('.tree-root');
    const note = $('.tree-note');
    const tools = $('.tree-tools');
    const leaves = $('.tree-projects');
    const tabs = $('.tree-tabs');
    const hint = 'Select a tool to highlight its connections, or open a project below.';
    let edges = [];
    function draw() {
      const box = svg.getBoundingClientRect();
      for (const {from,to,path} of edges) {
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const x = a.left + a.width/2 - box.left;
        const y = a.bottom - box.top;
        const end = b.left + b.width/2 - box.left;
        const bottom = b.top - box.top;
        const mid = (y+bottom)/2;
        const targetX = Math.abs(x-end) < 6 ? x : end;
        path.setAttribute('d', 'M '+x+' '+y+' V '+mid+' H '+targetX+' V '+bottom);
      }
    }
    function connect(from,to,tool) {
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      svg.append(path);
      edges.push({from,to,tool,path});
    }
    function selectTool(active,description) {
      for (const item of tools.children) item.setAttribute('aria-pressed',String(item===active));
      for (const {tool,path} of edges) {
        path.classList.toggle('lit',tool===active);
        if (tool===active) svg.append(path);
      }
      for (const group of leaves.children) {
        group.classList.toggle('connected',edges.some(e=>e.tool===active && e.to===group));
      }
      note.textContent = active ? active.textContent+' — '+description : hint;
    }
    function render(name,selected) {
      for (const tab of tabs.children) tab.setAttribute('aria-pressed',String(tab.textContent===name));
      root.textContent = name;
      tools.replaceChildren();
      leaves.replaceChildren();
      svg.replaceChildren();
      edges = [];
      note.textContent = hint;
      for (const group of treeData[name]) {
        const branch = document.createElement('div');
        for (const title of group.names) {
          const link = button(title,go(()=>showProject(cards.get(title))));
          link.setAttribute('aria-label','View project: '+title);
          branch.append(link);
        }
        leaves.append(branch);
        for (const [label,description] of Object.entries(group.tools)) {
          const tool = button(label, () => selectTool(tool.getAttribute('aria-pressed')==='true' ? null : tool,description));
          tool.setAttribute('aria-pressed','false');
          tool.setAttribute('aria-label',label+' · '+group.names.join(', '));
          tools.append(tool);
          connect(root,tool,tool);
          connect(tool,branch,tool);
        }
      }
      draw();
      if (selected) [...tools.children].find(b=>b.textContent===selected)?.click();
    }
    for (const name of Object.keys(treeData)) tabs.append(button(name,()=>render(name)));
    render(language,initialTool);
    treeObserver = new ResizeObserver(draw);
    treeObserver.observe(graph);
    tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  const treeLaunch = $('#skill-launch');
  treeLaunch.hidden = false;
  treeLaunch.onclick = () => skillTree();
  for (const tag of document.querySelectorAll('.skill-group .tags li')) {
    const label = tag.textContent.trim();
    const language = Object.keys(treeData).find(key=>key===label || treeData[key].some(group=>Object.hasOwn(group.tools,label)));
    if (!language) continue;
    const launch = button(label,()=>skillTree(language,label===language ? null : label));
    launch.title = 'Explore '+label+' in the skill tree';
    launch.setAttribute('aria-label',label);
    launch.setAttribute('aria-haspopup','dialog');
    tag.replaceChildren(launch);
  }

  window.initSkillNetwork?.(cards,projects);

  function playground() {
    open('sql','SQL playground');
    body.innerHTML = `
      <p class="lab-caption">SQLite / Portfolio data / Read only</p>
      <div class="schema"><strong>projects</strong> (project_name, category, team, tech_stack)</div>
      <div class="examples"></div>
      <textarea id="query" aria-label="SQL query" spellcheck="false" autocapitalize="off" rows="4" maxlength="2000"></textarea>
      <div class="query-bar"><button>Run query ↵</button><span role="status"></span></div>
      <div class="result-table" tabindex="0" aria-label="Query results"></div>`;
    const examples = {
      'Data projects': "SELECT project_name, tech_stack\nFROM projects\nWHERE category = 'Data';",
      'All projects': "SELECT project_name, category, team\nFROM projects\nORDER BY project_name;",
      'By team': "SELECT team, COUNT(*) AS total\nFROM projects\nGROUP BY team;",
      'Python': "SELECT project_name, tech_stack\nFROM projects\nWHERE tech_stack LIKE '%Python%';"
    };
    const input = $('#query');
    const run = $('.query-bar button');
    const status = $('.query-bar span');
    const output = $('.result-table');
    const choices = Object.entries(examples).map(([title,sql]) => {
      const b = button(title, () => {
        input.value = sql;
        input.oninput();
        execute();
      });
      $('.examples').append(b);
      return b;
    });
    input.oninput = () => choices.forEach(b=>b.setAttribute('aria-pressed', String(input.value === examples[b.textContent])));
    function done(message) {
      clearTimeout(timeout);
      status.textContent = message;
      run.disabled = false;
      choices.forEach(b=>b.disabled = false);
    }
    function execute() {
      if (run.disabled) return;
      output.replaceChildren();
      status.textContent = 'Running…';
      run.disabled = true;
      choices.forEach(b=>b.disabled = true);
      function failure() {
        stopQuery();
        done('Could not start SQLite. Check your connection and retry.');
      }
      try {
        if (!worker) worker = new Worker('query-worker.js');
        worker.onerror = failure;
        worker.onmessage = ({data:{columns,values,error}}) => {
          if (error) return done(error);
          const table = document.createElement('table');
          [columns,...values].forEach((row,index) => {
            const tr = table.insertRow();
            row.forEach(value=>{
              const cell = document.createElement(index ? 'td' : 'th');
              cell.textContent = value;
              tr.append(cell);
            });
          });
          output.append(table);
          done(values.length === 100 ? 'First 100 rows' : values.length+' row'+(values.length===1?'':'s'));
        };
        timeout = setTimeout(() => { stopQuery(); done('Timed out. Try a simpler query or retry.'); },10000);
        worker.postMessage({sql:input.value,rows});
      } catch { failure(); }
    }
    run.onclick = execute;
    input.onkeydown = e => {
      if ((e.ctrlKey||e.metaKey) && e.key==='Enter') { e.preventDefault(); execute(); }
    };
    run.title = 'Ctrl / Cmd + Enter';
    choices[0].click();
    if (!matchMedia('(pointer: coarse)').matches) input.focus();
  }

  function matrix() {
    if (rain.open) return;
    const canvas = rain.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    rain.showModal();
    let drops;
    function resize() {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      drops = Array.from({length:Math.ceil(innerWidth/18)},()=>Math.random()*innerHeight);
      for(let i=0;i<24;i++) draw();
    }
    function draw() {
      ctx.fillStyle = 'rgba(3,10,6,.105)';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.font = '15px monospace';
      drops.forEach((y,i)=>{
        ctx.fillStyle = Math.random()>.85 ? '#efffd1' : '#96ef40';
        ctx.fillText('01PS<>/{}+アツカナ'[Math.floor(Math.random()*14)],i*18,y);
        drops[i] = y>canvas.height && Math.random()>.91 ? 0 : y+18;
      });
    }
    resize();
    const timer = reduced.matches ? null : setInterval(draw,64);
    window.addEventListener('resize',resize);
    rain.onclose = () => {
      clearInterval(timer);
      window.removeEventListener('resize',resize);
      canvas.width = canvas.height = 0;
    };
  }
  $('#rain button').onclick = () => rain.close();
  document.addEventListener('portfolio-tool', e => e.detail==='matrix' ? matrix() : playground());

  function globe() {
    document.querySelector('a[href="#home"]').click();
    document.querySelector('.view-switch [aria-controls=portfolio-list]')?.click();
    panel.dispatchEvent(new Event('show-globe'));
    panel.scrollIntoView({block:'center'});
    panel.querySelector('canvas').focus({preventScroll:true});
  }
  let bootTimer;
  function boot() {
    const overlay = $('#boot');
    const status = overlay.querySelector('samp');
    clearInterval(bootTimer);
    overlay.hidden = false;
    const lines = ['Mounting portfolio…',rows.length+' project files indexed','Bangkok / Globe ready','System online'];
    let i = 0;
    status.textContent = lines[i];
    function close() {
      clearInterval(bootTimer);
      overlay.hidden = true;
    }
    overlay.querySelector('button').onclick = close;
    bootTimer = setInterval(()=>{
      if (++i===lines.length || panel.hidden || document.querySelector('dialog[open]')) close();
      else status.textContent = lines[i];
    },380);
  }
  try {
    // The full-size globe opens directly. Boot remains available via the command palette.
    if (!$('#atlas') && !location.hash && !reduced.matches && !sessionStorage.getItem('ps-boot')) {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .4) return;
        observer.disconnect();
        try { sessionStorage.setItem('ps-boot','1'); } catch {}
        if (!reduced.matches && !document.querySelector('dialog[open]')) boot();
      }, {threshold: .4});
      observer.observe(panel);
    }
  } catch { /* Storage is optional. */ }

  function palette() {
    open('palette','Command palette');
    body.innerHTML = '<input type="search" autocomplete="off" aria-label="Search portfolio" placeholder="Search projects, skills, certificates…" role="combobox" aria-expanded="true" aria-controls="options"><div role="listbox" id="options" aria-label="Portfolio results"></div><small role="status">↑ ↓ Move　 ↵ Open　 Esc Close</small>';
    const input = body.querySelector('input');
    if (innerWidth<530) input.placeholder='Search portfolio…';
    const options = $('#options');
    const activeCard = $('.universe:not([hidden]) .orbit-info h3 button')?.textContent ||
      [...cards].filter(([,card])=>!card.hidden && !card.inert)
        .sort(([,a],[,b])=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top))[0]?.[0];
    const current = $('.desk-editor h2')?.textContent;
    const tools = [
      ['Interactive Skill Tree','Skills',()=>skillTree()],
      ['SQL playground', 'Lab', playground],
      ['Interactive data globe', '3D', go(()=>{
        if ($('.atlas-header')?.hidden !== false) return globe();
        document.querySelector('a[href="#home"]').click();
        document.querySelector('[aria-controls="atlas"]').click();
        document.querySelector('#atlas canvas').focus({preventScroll:true});
      })],
      ['Project architecture', 'Diagram', () => architecture(desk.open && cards.has(current) ? current : activeCard)],
      ['Matrix mode','FX', () => { lab.close(); matrix(); }],
      ['Replay boot sequence','FX',go(()=>{ globe(); boot(); })],
      [desk.open?'Exit Developer Mode':'Developer Mode', 'VS Code', desk.open ? go(()=>{}) : go(()=>$('#dev-launch').click())],
    ];
    const quick = [
      ['View résumé PDF','Resume',()=>{lab.close();$('.nav-resume').click();}],
      ['Copy email','Contact',async()=>{
        const address=$('.email-link').href.slice(7);
        const status=body.querySelector('[role=status]');
        try {
          await navigator.clipboard.writeText(address);
          status.textContent='Email copied · '+address;
        } catch {
          input.value=address;
          input.select();
          status.textContent='Copy the selected email address.';
        }
      }],
      ['Switch theme','Display',()=>{lab.close();$('.theme-toggle').click();}]
    ];
    const pages=Array.from(document.querySelectorAll('.page-index a'),link=>
      [link.dataset.title,'Go to',go(()=>link.click()),'page:'+link.hash.slice(1)]);
    const work=[...cards].map(([name,card])=>[name,'Project',go(()=>showProject(card)),
      'project:'+card.dataset.art,card.querySelector('.tags').textContent+' '+card.dataset.category]);
    function locate(page,node) {
      $('.page-index a[href="#'+page+'"]').click();
      if (page==='skills') $('.skill-modes [aria-controls="skill-list"]')?.click();
      node.scrollIntoView({block:'center',behavior:'instant'});
      const target=node.querySelector('button') || node;
      if (!target.matches('button')) target.tabIndex=-1;
      target.focus({preventScroll:true});
      node.classList.add('found-result');
      setTimeout(()=>node.classList.remove('found-result'),2600);
    }
    const skills=Array.from(document.querySelectorAll('.skill-group .tags li,.learning-strip li'),tag=>{
      const name=tag.textContent.trim();
      const group=tag.closest('.skill-group');
      return [name,group?'Skill':'Learning',go(()=>{
        locate('skills',tag);
        portfolioVisit.record('skill:'+name);
      }),'skill:'+name,group?.querySelector('h3').textContent];
    });
    const certs=Array.from(document.querySelectorAll('.certificate-card'),card=>
      [card.querySelector('h3').textContent,'Certificate',go(()=>{
        if(card.hidden) $('.cert-empty button').click();
        locate('certificates',card);
        portfolioVisit.record('cert:'+card.dataset.preview);
      }),'cert:'+card.dataset.preview,card.dataset.filter+' '+card.querySelector('.cert-skills').textContent]);
    const actions=[...quick,...pages,...work,...skills,...certs,...tools];
    const recent=portfolioVisit.recent.map(id=>actions.find(a=>a[3]===id))
      .filter(a=>a && a[3]!=='page:'+document.body.dataset.route).slice(0,3);
    const groups=[['Recently visited',recent],['Quick actions',quick],['Navigate',pages],
      ['Projects',work],['Tools',tools],['Skills',skills],['Certificates',certs]];
    const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    let index, matches, buttons;
    function highlight(i) {
      if (!matches.length) return;
      index = (i+matches.length)%matches.length;
      buttons.forEach((b,j)=>b.setAttribute('aria-selected',String(j===index)));
      const selected = buttons[index];
      selected.scrollIntoView({block:'nearest',behavior:'instant'});
      input.setAttribute('aria-activedescendant',selected.id);
    }
    input.oninput = () => {
      options.replaceChildren();
      options.scrollTop=0;
      const term = normalize(input.value.trim());
      const parts = term.split(/\s+/);
      const score=([name])=>normalize(name)===term?0:normalize(name).startsWith(term)?1:normalize(name).includes(term)?2:3;
      const results=term ? actions.filter(([name,category,,,keywords])=>{
        const text=normalize(name+' '+category+' '+(keywords||''));
        return parts.every(part=>text.includes(part));
      }).sort((a,b)=>score(a)-score(b)) : [];
      matches=[];
      buttons=[];
      for (const [name,items] of term ? [['Results',results]] : groups) {
        const group=document.createElement('div');
        group.setAttribute('role','group');
        group.setAttribute('aria-label',name);
        for (const item of items) {
          if (matches.includes(item)) continue;
          const b=button(item[0],item[2]);
          b.tabIndex=-1;
          b.id='action-'+matches.length;
          b.setAttribute('role','option');
          const tag=document.createElement('small');
          tag.textContent=item[1];
          b.append(tag);
          buttons.push(b);
          matches.push(item);
          group.append(b);
        }
        if (group.childElementCount) options.append(group);
      }
      if (!matches.length) {
        input.removeAttribute('aria-activedescendant');
        options.textContent = 'No matches';
      }
      highlight(0);
    };
    input.onkeydown = e=>{
      if (e.isComposing) return;
      if (e.key==='Escape') {
        e.preventDefault();
        lab.close();
        return;
      }
      if (e.key==='Enter' && matches.length) {
        e.preventDefault();
        matches[index][2]();
      }
      if (e.key==='ArrowUp'||e.key==='ArrowDown') {
        e.preventDefault();
        highlight(index+(e.key==='ArrowUp'?-1:1));
      }
    };
    input.oninput();
    input.focus();
  }
  controls.hidden = $('#sql-launch').hidden = false;
  if (/Mac/.test(navigator.platform)) controls.querySelector('kbd').textContent = '⌘ K';
  controls.onclick = palette;
  $('#sql-launch').onclick = playground;
  document.addEventListener('keydown', e=>{
    if (!(e.ctrlKey||e.metaKey) || e.key.toLowerCase()!=='k' || rain.open || $('dialog[open]:not(#workspace,#lab)')) return;
    e.preventDefault();
    if (lab.open && lab.dataset.view==='palette') lab.close();
    else palette();
  });
})();
