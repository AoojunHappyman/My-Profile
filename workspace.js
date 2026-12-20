(() => {
  const desk = document.querySelector('#workspace');
  const find = selector => desk.querySelector(selector);
  const launch = document.querySelector('#dev-launch');
  if (!desk.showModal) return;
  const tree = find('.desk-tree');
  const tabs = find('.desk-tabs');
  const shortcuts = desk.querySelectorAll('[data-file]');
  const editor = find('.desk-editor');
  const filter = find('input');
  const shell = find('#desk-shell');
  const terminal = document.querySelector('#terminal');
  const marker = document.createComment('terminal position');
  const mobile = matchMedia('(max-width: 760px)');
  const files = new Map();
  const openTabs = new Map();
  let current;
  let wasHidden;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(text, action) {
    const node = element('button', text);
    node.onclick = action;
    return node;
  }
  function links(selector, parent = document) {
    const row = element('div', '', 'desk-links');
    for (const source of parent.querySelectorAll(selector)) {
      const link = element('a', source.textContent.trim());
      link.href = source.href;
      link.target = source.target;
      link.rel = 'noopener noreferrer';
      row.append(link);
    }
    return row;
  }
  function file(id, name, folder, render) {
    const item = button(name, () => select(id));
    item.dataset.kind = name.split('.').pop();
    files.set(id, {name, folder, render, item});
  }
  function projectIndex() {
    const list = element('div', '', 'desk-index');
    for (const [id, entry] of files) {
      if (entry.project) list.append(button(entry.project + ' ↗', () => select(id)));
    }
    return list;
  }
  file('about', 'README.md', 'Portfolio', () => {
    const intro = element('div', '', 'desk-intro');
    const photo = document.querySelector('.portrait-frame img').cloneNode();
    photo.loading = 'eager';
    const bio = element('div');
    bio.append(element('h2', 'Pattanachai Sawetbunchoed'),
      element('p', document.querySelector('.about-copy .large-copy').textContent),
      element('strong', document.querySelector('.contact-availability').textContent));
    intro.append(photo, bio);
    editor.append(intro, links('.nav-resume, #contact .socials a'), element('h3', 'Selected projects'), projectIndex());
  });
  file('skills', 'skills.json', 'Portfolio', () => {
    const skills = {};
    for (const group of document.querySelectorAll('.skill-group, .learning-strip')) {
      skills[group.querySelector('h3').textContent] = Array.from(group.querySelectorAll('li'), li => li.textContent);
    }
    const pre = element('pre', '', 'desk-source');
    for (const line of JSON.stringify(skills, null, 2).split('\n')) {
      pre.append(element('span', line, line.includes('":') ? 'desk-key' : ''));
    }
    editor.append(pre);
  });
  file('contact', 'contact.md', 'Portfolio', () => {
    editor.append(element('h2', 'Get in touch'), element('p', document.querySelector('.contact-availability').textContent),
      links('#contact .email-link, #contact .socials a, .nav-resume'));
  });
  file('projects', 'index.md', 'Portfolio', () => editor.append(element('h2', 'Projects'), projectIndex()));
  for (const card of document.querySelectorAll('article.project')) {
    const title = card.querySelector('.project-title').textContent;
    const id = title.toLowerCase().replaceAll(' ', '-');
    const folder = card.closest('#team-projects') ? 'Team projects' : 'Personal projects';
    file(id, id + '.md', folder, () => {
      const preview = card.querySelector('.browser-screen img').cloneNode();
      preview.loading = 'eager';
      preview.className = 'desk-preview';
      const actions = links('.project-links a', card);
      const diagram = card.querySelector('.architecture-link');
      if (diagram) {
        const openDiagram = button(diagram.textContent, () => diagram.click());
        openDiagram.setAttribute('aria-haspopup', 'dialog');
        actions.append(openDiagram);
      }
      editor.append(element('h2', title), actions, preview);
      for (const node of card.querySelectorAll('.project-content > p:not(.eyebrow,.demo-note,.project-demo-guide), .tags, .project-highlights, .project-contribution, .project-role-summary')) {
        const copy = node.cloneNode(true);
        copy.hidden = false;
        copy.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'));
        copy.querySelectorAll('[aria-labelledby]').forEach(child => child.removeAttribute('aria-labelledby'));
        editor.append(copy);
      }
    });
    files.get(id).project = title;
  }
  file('education', 'education.md', 'Background', () => {
    for (const group of ['education','experience']) {
      editor.append(element('h2', group === 'education' ? 'Education' : 'Activities'));
      for (const row of document.querySelectorAll('#' + group + ' .timeline-row')) {
        editor.append(element('h3', row.querySelector('h3').textContent), element('p',
          [row.querySelector('.date'), ...row.querySelectorAll('p')].map(el => el.textContent).join(' · ')));
      }
    }
  });
  file('certificates', 'certificates.md', 'Background', () => {
    for (const card of document.querySelectorAll('.certificate-card')) {
      editor.append(element('h2', card.querySelector('h3').textContent), card.querySelector('img').cloneNode(),
        element('p', card.querySelector('.eyebrow').textContent), links('a', card));
    }
  });

  function filterTree() {
    const query = filter.value.trim().toLowerCase();
    tree.replaceChildren();
    const groups = new Map();
    for (const entry of files.values()) {
      if (![entry.name, entry.folder, entry.project || ''].join(' ').toLowerCase().includes(query)) continue;
      if (!groups.has(entry.folder)) {
        const folder = element('details');
        folder.open = true;
        folder.append(element('summary', entry.folder));
        tree.append(folder);
        groups.set(entry.folder, folder);
      }
      groups.get(entry.folder).append(entry.item);
    }
    if (!groups.size) tree.append(element('p','No matching files'));
  }
  function showFiles(open) {
    find('#desk-files').hidden = !open;
    find('.desk-explorer').setAttribute('aria-expanded', String(open));
    find('.desk-main').inert = open && mobile.matches;
  }
  function quickOpen() {
    showFiles(true);
    filter.focus();
    filter.select();
  }
  function select(id) {
    const entry = files.get(id);
    if (!entry) return;
    if (!openTabs.has(id)) {
      const tab = element('div');
      const name = button(entry.name, () => select(id));
      const close = button('×', () => {
        if (openTabs.size === 1) return;
        openTabs.delete(id);
        tab.remove();
        if (current === id) select([...openTabs.keys()].pop());
        if (openTabs.size === 1) openTabs.get(current).lastChild.hidden = true;
        openTabs.get(current).firstChild.focus();
      });
      close.setAttribute('aria-label', 'Close ' + entry.name);
      tab.append(name, close);
      tabs.append(tab);
      openTabs.set(id, tab);
    }
    current = id;
    if (filter.value) {
      filter.value = '';
      filterTree();
    }
    for (const shortcut of shortcuts) {
      shortcut.setAttribute('aria-current', String(shortcut.dataset.file === (entry.project ? 'projects' : id)));
    }
    for (const [key, file] of files) file.item.setAttribute('aria-current', String(key === id));
    for (const [key, tab] of openTabs) {
      tab.firstChild.setAttribute('aria-current', String(key === id));
      tab.lastChild.hidden = openTabs.size === 1;
    }
    if (mobile.matches) showFiles(false);
    else if (!find('#desk-files').hidden) {
      entry.item.parentElement.open = true;
      entry.item.scrollIntoView({block: 'nearest', behavior: 'instant'});
    }
    const active = openTabs.get(id);
    const left = active.offsetLeft;
    if (left < tabs.scrollLeft) tabs.scrollLeft = left;
    else if (left + active.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = left + active.offsetWidth - tabs.clientWidth;
    const folder = entry.folder === 'Portfolio' ? '' : entry.folder.toLowerCase() + ' / ';
    find('.desk-path').textContent = 'portfolio / ' + folder + entry.name;
    find('.desk-type').textContent = entry.name.endsWith('.json') ? 'JSON' : 'Markdown';
    editor.replaceChildren();
    entry.render();
    editor.scrollTop = 0;
    editor.focus({preventScroll:true});
  }
  function showShell(open) {
    shell.hidden = !open;
    find('.desk-console').setAttribute('aria-expanded', String(open));
    if (open && mobile.matches) showFiles(false);
  }
  filter.oninput = filterTree;
  find('.desk-title').onclick = quickOpen;
  if (/Mac/.test(navigator.platform)) find('.desk-title kbd').textContent = '⌘ P';
  for (const shortcut of shortcuts) shortcut.onclick = () => select(shortcut.dataset.file);
  find('.desk-explorer').onclick = () => {
    showFiles(find('#desk-files').hidden);
    if (!find('#desk-files').hidden) filter.focus();
  };
  find('.desk-console').onclick = () => {
    showShell(shell.hidden);
    if (!shell.hidden) terminal.querySelector('input').focus();
  };
  shell.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    select(link.hash.slice(1));
    if (mobile.matches) showShell(false);
  });
  desk.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
      event.preventDefault();
      quickOpen();
    }
    if (event.target === filter && event.key === 'Enter') tree.querySelector('button')?.click();
  });
  find('.desk-close').onclick = () => desk.close();
  mobile.onchange = () => {
    showFiles(!mobile.matches);
    if (mobile.matches) showShell(false);
  };
  launch.onclick = () => {
    wasHidden = terminal.hidden;
    terminal.before(marker);
    shell.append(terminal);
    terminal.hidden = false;
    filter.value = '';
    filterTree();
    showFiles(!mobile.matches);
    showShell(!mobile.matches && innerHeight > 600);
    desk.showModal();
    select(current || 'about');
  };
  desk.onclose = () => {
    terminal.hidden = wasHidden;
    marker.replaceWith(terminal);
    launch.focus({preventScroll:true});
  };
  launch.hidden = false;
})();
