(() => {
  const terminal = document.querySelector('#terminal');
  const input = terminal.querySelector('input');
  const log = terminal.querySelector('.terminal-log');
  const shortcuts = terminal.querySelector('.terminal-shortcuts');
  const read = selector => document.querySelector(selector).innerText;
  const commands = {
    about: () => read('.about-copy .large-copy'),
    projects: () => Array.from(document.querySelectorAll('.project-title'), title => title.textContent).join(' / '),
    skills: () => {
      const list = selector => Array.from(document.querySelectorAll(selector), tag => tag.textContent).join(', ');
      return list('.skill-group .tags li') + '\n\nCurrently learning — ' + list('.learning-strip li');
    },
    contact: () => read('.contact-availability') + '\n' + read('.email-link'),
    resume: () => 'Pattanachai Sawetbunchoed · PDF',
    sql: () => launch('sql'),
    matrix: () => launch('matrix'),
    coffee: () => '    ( (\n     ) )\n   ┌────┐o\n   └────┘\n   SELECT espresso FROM coffee LIMIT 2;',
    sudo: () => 'Permission denied. Try coffee instead.',
    help: () => 'Commands: ' + Object.keys(commands).join(', '),
    clear: () => log.replaceChildren()
  };
  function launch(view) {
    document.dispatchEvent(new CustomEvent('portfolio-tool', {detail:view}));
  }
  const history = [];
  let cursor = 0;
  function run(value) {
    const key = value.trim().toLowerCase();
    if (!key) return;
    history.push(key);
    cursor = history.length;
    input.value = '';
    const line = document.createElement('p');
    line.textContent = '$ ' + key;
    line.className = 'command-line';
    log.append(line);
    const response = Object.hasOwn(commands, key) ? commands[key]() : 'Unknown command. Type help to see available commands.';
    if (response) {
      const output = document.createElement('p');
      output.textContent = response;
      log.append(output);
      if (['about','projects','skills','contact','resume'].includes(key)) {
        const link = document.createElement('a');
        link.textContent = 'Open ' + key + ' ↗';
        link.href = '#' + key;
        if (key === 'resume') {
          link.href = document.querySelector('.nav-resume').href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        log.append(link);
      }
    }
    log.scrollTop = log.scrollHeight;
  }
  terminal.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    run(input.value);
    if (!document.querySelector('#lab[open], #rain[open]')) input.focus({preventScroll:true});
  });
  input.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] || '';
  });
  for (const name of Object.keys(commands)) {
    if (name === 'coffee' || name === 'sudo') continue;
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => run(name);
    shortcuts.append(button);
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ticker = document.querySelector('.ticker');
  const toggle = document.querySelector('.ticker-toggle');
  const copy = ticker.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  ticker.append(copy);
  function setPlaying(playing) {
    ticker.classList.toggle('playing', playing);
    toggle.textContent = playing ? 'Ⅱ' : '▶';
    toggle.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' technology strip');
  }
  toggle.hidden = false;
  toggle.onclick = () => setPlaying(!ticker.classList.contains('playing'));
  // Suspend the marquee while it is off screen or covered by a dialog.
  let stripVisible = false;
  function syncTicker() {
    ticker.classList.toggle('offstage', !stripVisible || document.hidden || !!document.querySelector('dialog[open]'));
  }
  new IntersectionObserver(([entry]) => {
    stripVisible = entry.isIntersecting;
    syncTicker();
  }).observe(ticker);
  const layers = new MutationObserver(syncTicker);
  document.querySelectorAll('dialog').forEach(dialog => layers.observe(dialog, {attributes:true, attributeFilter:['open']}));
  document.addEventListener('visibilitychange',syncTicker);
  setPlaying(!reduced.matches);
  reduced.addEventListener('change', () => setPlaying(!reduced.matches));

  // Animate only the English label, keeping the accessible name and Thai text stable.
  const symbols = '01%#/+=<>[]';
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.dispatchEvent(new Event('scramble'));
    }
  });
  for (const label of document.querySelectorAll('.section .eyebrow:has(.section-number), .hero-top .eyebrow')) {
    const text = Array.from(label.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (!text) continue;
    const original = text.textContent.trim();
    const overlay = document.createElement('span');
    overlay.className = 'scramble';
    overlay.setAttribute('aria-hidden', 'true');
    text.after(overlay);
    const wrapper = document.createElement('span');
    text.before(wrapper);
    wrapper.className = 'scramble-source';
    wrapper.append(text, overlay);
    let timer;
    function play() {
      if (reduced.matches || timer) return;
      let step = 0;
      wrapper.classList.add('decoding');
      timer = setInterval(() => {
        overlay.textContent = Array.from(original, (char, index) => {
          if (char === ' ' || index < step) return char;
          return symbols[Math.floor(Math.random()*symbols.length)];
        }).join('');
        step += 5;
        if (step > original.length || reduced.matches) {
          clearInterval(timer);
          timer = null;
          wrapper.classList.remove('decoding');
          overlay.textContent = '';
        }
      }, 48);
    }
    label.addEventListener('scramble', play);
    label.addEventListener('pointerenter', play);
    if (!label.closest('.hero')) observer.observe(label);
  }
})();
