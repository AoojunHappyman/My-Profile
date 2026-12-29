// Conceptual layers, ordered from the visible product down to its foundation.
function createProjectBlueprint() {
  const systems = {
    evolvia: [
      ['Interface', 'React UI', 'Set the temperature and food supply, then follow individual cells alongside live population charts.'],
      ['Simulation', 'Evolution engine', 'TypeScript runs the simulation in Web Workers so that updating the population does not block the controls.'],
      ['Persistence', 'Storage & replay', 'IndexedDB keeps checkpoints in the browser. Self-hosted installations can also back up worlds through FastAPI and PostgreSQL.']
    ],
    traffic: [
      ['Dashboard', 'Chart.js', 'Compare survey counts across locations and time periods. The charts show recorded observations, not live traffic.'],
      ['Application', 'Flask', 'Apply date and location filters to retrieve the survey records behind each chart.'],
      ['Data', 'Pandas & MySQL', 'Pandas cleans and validates the survey spreadsheets before loading the records into MySQL.']
    ],
    geo: [
      ['Map', 'React & MapLibre', 'Switch between 2D and 3D maps, filter all 50 districts by rail access or density, and compare 2–4 matches.'],
      ['API', 'FastAPI', 'Serve 8 indicators for district maps, profiles, rankings and side-by-side comparisons.'],
      ['Spatial data', 'PostGIS', 'GeoPandas aligns source data with district boundaries. PostgreSQL and PostGIS store the results and match locations to districts.']
    ],
    wellness: [
      ['Interface', 'Next.js & React', 'Students check in with their mood and choose a breathing exercise, a study timer or a short break.'],
      ['API', 'FastAPI', 'Handle account check-ins and focus sessions, and suggest activities using the check-in rules.'],
      ['Storage', 'PostgreSQL', 'Save activity for signed-in students. A guest’s check-in history stays in their browser.']
    ],
    expense: [
      ['Dashboard', 'Chart.js', 'Compare monthly income and expenses and see how spending breaks down by category.'],
      ['Application', 'Python & Flask', 'Process income and expense entries and apply month, category and transaction filters.'],
      ['Storage', 'MySQL', 'Store transactions and retrieve the records that make up the financial overview.']
    ],
    fashion: [
      ['Storefront', 'JavaScript', 'Browse second-hand clothing and inspect product details. Admins can add, edit and remove listings.'],
      ['Service', 'Node.js & Express', 'Route catalog requests to the product service and check admin access before accepting changes.'],
      ['Storage', 'MySQL', 'Update product details and photos in one transaction so a failed change can be rolled back.']
    ],
    condo: [
      ['Interface', 'React & TypeScript', 'Switch between admin, owner, tenant and visitor views in a property management prototype.'],
      ['Dashboard', 'Recharts', 'Explore monthly billing and payment summaries using the prototype’s sample records.'],
      ['Local data', 'Browser storage', 'Keep demo records on this device so a walkthrough can continue between sessions.']
    ],
    schema: [
      ['Concept', 'Chen ER/EER', 'Map orders, inventory and loyalty rewards to entities, relationships and cardinalities.'],
      ['Structure', 'Relational schema', 'Translate the diagram into tables and keys, then organize dependencies in third normal form.'],
      ['Reference', 'Data dictionary', 'Document the meaning of each attribute so the team can read the schema consistently.']
    ]
  };
  const panel = document.createElement('div');
  panel.className = 'orbit-xray';
  panel.innerHTML = `
    <div class="blueprint-stack" role="group" aria-label="Project layers">
      <div class="blueprint-bus" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="blueprint-inspector" aria-live="polite" aria-atomic="true">
      <span></span><strong></strong><p></p>
    </div>`;
  const stack = panel.querySelector('.blueprint-stack');
  const inspector = panel.querySelector('.blueprint-inspector');
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  stack.onpointermove = event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    const rect = stack.getBoundingClientRect();
    stack.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - .5) * 14 + 'deg');
    stack.style.setProperty('--pitch', ((event.clientY - rect.top) / rect.height - .5) * 6 + 'deg');
  };
  stack.onpointerleave = () => {
    stack.style.removeProperty('--yaw');
    stack.style.removeProperty('--pitch');
  };
  const diagrams = [
    '<img alt="" draggable="false">',
    `<svg viewBox="0 0 300 150" aria-hidden="true">
      <path d="M12 35h53l25 25h24M12 75h102M12 115h53l25-25h24M186 60h27l25-25h50M186 75h102M186 90h27l25 25h50M150 6v32m0 74v32"/>
      <rect x="114" y="39" width="72" height="72" rx="9"/><rect x="128" y="53" width="44" height="44" rx="4"/>
      <path class="board-trace" d="M12 115h53l25-25h24M186 60h27l25-25h50M12 75h102M186 75h102"/>
    </svg>`,
    `<svg viewBox="0 0 300 150" aria-hidden="true">
      <path d="M16 75h268M150 10v130"/>
      ${[68,150,232].map(x => `<g transform="translate(${x} 76)">
        <rect x="-32" y="-43" width="64" height="86" rx="7"/>
        <path d="M-32 -22h64M-20 -7h40m-40 15h40m-40 15h25"/>
        <circle cx="-20" cy="-33" r="3" fill="currentColor"/>
      </g>`).join('')}
    </svg>`
  ];
  let current, rows;
  const buttons = diagrams.map((diagram, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'blueprint-layer';
    button.innerHTML = `<span class="blueprint-plane" aria-hidden="true"><span>${diagram}</span></span>
      <span class="blueprint-pin" aria-hidden="true"></span>
      <span class="blueprint-label"><small>0${i+1}</small><b></b></span>`;
    button.onclick = () => inspect(i);
    button.onkeydown = e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const next = (i + rows.length + (e.key === 'ArrowUp' ? -1 : 1)) % rows.length;
      buttons[next].focus({preventScroll:true});
      inspect(next);
    };
    stack.append(button);
    return button;
  });
  function inspect(index) {
    const [name, tech, description] = rows[index];
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
    inspector.querySelector('span').textContent = '0'+(index+1)+' / '+name;
    inspector.querySelector('strong').textContent = tech;
    inspector.querySelector('p').textContent = description;
    if (panel.isConnected && motion.matches) {
      inspector.animate([{opacity:.3,translate:'0 5px'},{opacity:1,translate:'0 0'}],
        {duration:240,easing:'ease-out'});
    }
  }
  function show(card, target) {
    if (card !== current) {
      current = card;
      rows = systems[card.dataset.art] || [...card.querySelectorAll('.tags li[data-use]')]
        .slice(0,3).map(tag => ['Technology',tag.textContent,tag.dataset.use]);
      if (!rows.length) rows.push(['Overview',card.querySelector('.project-title').textContent,card.querySelector('.project-content > p:not(.eyebrow)').textContent]);
      stack.querySelector('img').src = card.querySelector('.browser-screen img').src;
      buttons.forEach((button,i) => {
        button.hidden = !rows[i];
        if (rows[i]) button.querySelector('b').textContent = rows[i][0];
      });
      inspect(0);
    }
    if (panel.parentElement !== target) target.append(panel);
  }
  return { show, hide: () => panel.remove() };
}
