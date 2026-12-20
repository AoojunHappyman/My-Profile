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
    'BKK Traffic Insight': ['Data', 'Survey pipeline', [
      ['Source', 'BMA reports', 'Traffic surveys record observations at specific places and times. They do not measure live congestion.'],
      ['Transform', 'Python · Pandas', 'Clean and validate the spreadsheet records before importing them.'],
      ['Store', 'MySQL', 'Keep the survey records available for filtering by observation date, location and time period.'],
      ['Serve', 'Flask', 'Apply the selected filters and prepare traffic summaries and location comparisons.'],
      ['Visualize', 'Chart.js', 'Compare observed periods with charts and tables, keeping the survey coverage visible.']
    ]],
    'BKK Geospatial Intelligence': ['Data', 'Geospatial pipeline', [
      ['Source', 'Public datasets', 'Combine district boundaries and public data from BMA, DOPA, DRT and OpenStreetMap.'],
      ['Transform', 'Python · GeoPandas', 'Validate the source data and align geographic features with Bangkok’s 50 districts.'],
      ['Store', 'PostgreSQL · PostGIS', 'Join locations to districts and prepare spatial metric views.'],
      ['Serve', 'FastAPI', 'Expose district data and indicators to the web interface.'],
      ['Explore', 'React · MapLibre', 'Choose a metric, explore a choropleth map and compare districts in the TypeScript interface.']
    ]],
    'Expense Tracker': ['Web', 'Transaction flow', [
      ['Input', 'Transaction form', 'Record an income or expense with its amount, category and date.'],
      ['Application', 'Python · Flask', 'Handle the submitted transaction and retrieve records for the selected filters.'],
      ['Storage', 'MySQL', 'Store financial records for use in summaries and comparisons.'],
      ['Output', 'Chart.js', 'Compare monthly income and spending or review expenses by category.']
    ]],
    'EXMELLO': ['Web', 'Account check-in flow', [
      ['Client', 'Next.js · React', 'Choose a mood and what is on your mind. Guest history stays in the browser.'],
      ['API', 'FastAPI', 'Support account-based check-ins, recommendations and focus sessions.'],
      ['Storage', 'PostgreSQL', 'Persist account activity so a signed-in user can revisit earlier sessions.'],
      ['Experience', 'Study tools', 'Use rule-based suggestions to choose a focus timer, guided breathing or a short break.']
    ]],
    'CondoFlow': ['Web', 'Frontend prototype', [
      ['Entry', 'Role switcher', 'Preview the application as an administrator, owner, tenant or general user.'],
      ['Interface', 'React · TypeScript', 'Walk through simulated workflows for leases, billing, maintenance and parcel tracking.'],
      ['Persistence', 'Local storage', 'Keep sample data in the browser for repeat walkthroughs of the prototype.']
    ]],
    'STARBUCKS DB SYSTEM': ['Database', 'Database design process', [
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
    rows.push([name, projects[name]?.[0] || 'Other', card.closest('#team-projects') ? 'Team' : 'Personal', skills]);
    if (!projects[name]) continue;
    const launch = button('View architecture', () => architecture(name));
    launch.className = 'architecture-link';
    launch.setAttribute('aria-haspopup','dialog');
    card.querySelector('.project-details').before(launch);
  }

  function button(text, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = action;
    return b;
  }
  let worker, timeout;
  function stopQuery() {
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
  }
  function open(view,title) {
    stopQuery();
    lab.dataset.view = view;
    $('#lab-title').textContent = title;
    body.replaceChildren();
    if (!lab.open) lab.showModal();
    lab.scrollTop = 0;
  }
  lab.onclose = stopQuery;
  $('.lab-close').onclick = () => lab.close();
  lab.addEventListener('click', e => {
    if (e.target !== lab) return;
    const r = lab.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) lab.close();
  });

  function architecture(name) {
    open('architecture', 'Project architecture');
    const [,label,steps] = projects[name];
    body.innerHTML = '<select aria-label="Select a project"></select><p class="lab-caption"></p><div class="route"></div><div class="stage" aria-live="polite"></div><div class="route-controls"></div>';
    const select = body.querySelector('select');
    for (const project of cards.keys()) if (projects[project]) select.add(new Option(project,project));
    select.value = name;
    select.onchange = () => architecture(select.value);
    $('.lab-caption').textContent = label + ' / Select a step';
    let current = 0;
    const nodes = steps.map(([kind,tech],i) => {
      const node = button('', () => activate(i));
      const caption = document.createElement('small');
      caption.textContent = '0'+(i+1)+' / '+kind;
      node.append(caption,tech);
      $('.route').append(node);
      return node;
    });
    const previous = button('← Previous', () => activate(current-1));
    const next = button('Next →', () => activate(current+1));
    const source = cards.get(name).querySelector('a[href*="github.com/"]').cloneNode(true);
    source.textContent = 'GitHub ↗';
    source.className = '';
    $('.route-controls').append(previous,source,next);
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
    if (!location.hash && !reduced.matches && !sessionStorage.getItem('ps-boot')) {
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
    body.innerHTML = '<input type="search" autocomplete="off" aria-label="Find a command" placeholder="Search commands or projects…" role="combobox" aria-expanded="true" aria-controls="options"><div role="listbox" id="options"></div><small>↑ ↓ Move　 ↵ Open　 Esc Close</small>';
    const input = body.querySelector('input');
    const options = $('#options');
    const activeCard = [...document.querySelectorAll('article.project:not([inert])')]
      .sort((a,b)=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top))[0];
    const current = $('.desk-editor h2')?.textContent;
    const go = fn => () => {
      lab.close();
      if (desk.open) desk.close();
      requestAnimationFrame(fn);
    };
    const actions = [
      ['SQL playground', 'Lab', playground],
      ['Interactive data globe', '3D', go(globe)],
      ['Project architecture', 'Diagram', () => architecture(desk.open && cards.has(current) ? current : activeCard.querySelector('.project-title').textContent.trim())],
      ['Matrix mode','FX', () => { lab.close(); matrix(); }],
      ['Replay boot sequence','FX',go(()=>{ globe(); boot(); })],
      [desk.open?'Exit Developer Mode':'Developer Mode', 'VS Code', desk.open ? go(()=>{}) : go(()=>$('#dev-launch').click())],
      ['Switch theme','Display',()=>{lab.close();$('.theme-toggle').click();}],
      ['View résumé PDF','Resume',()=>{lab.close();$('.nav-resume').click();}],
      ...[...cards].map(([name,card]) => [name,'Project',go(()=>{
        const group = card.closest('[data-project-carousel]');
        group.querySelectorAll('.project-picker button')[[...group.querySelectorAll('article.project')].indexOf(card)].click();
        group.scrollIntoView({block:'start'});
      })]),
      ...['Projects','Skills','About','Experience','Education','Certificates','Contact'].map(name=>[name,'Go to',go(()=>{location.hash=name.toLowerCase();})])
    ];
    let index, matches;
    function highlight(i) {
      if (!matches.length) return;
      index = (i+matches.length)%matches.length;
      [...options.children].forEach((b,j)=>b.setAttribute('aria-selected',String(j===index)));
      const selected = options.children[index];
      selected.scrollIntoView({block:'nearest',behavior:'instant'});
      input.setAttribute('aria-activedescendant',selected.id);
    }
    input.oninput = () => {
      options.replaceChildren();
      const term = input.value.trim().toLowerCase();
      matches = actions.filter(([name,category])=>(name+' '+category).toLowerCase().includes(term));
      matches.forEach(([name,category,fn],i)=>{
        const b = button(name,fn);
        b.tabIndex = -1;
        b.id = 'action-'+i;
        b.setAttribute('role','option');
        const tag = document.createElement('small');
        tag.textContent = category;
        b.append(tag);
        options.append(b);
      });
      if (!matches.length) {
        input.removeAttribute('aria-activedescendant');
        options.textContent = 'No matches';
      }
      highlight(0);
    };
    input.onkeydown = e=>{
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
