(() => {
  const controls = document.querySelector('.cert-controls');
  const cards = [...document.querySelectorAll('.certificate-card')];
  const matches = (card, key) => key === 'All' || card.dataset.filter?.split(' ').includes(key);
  const group = controls.querySelector('div');
  for (const key of ['All','Data','AI','Networking','Cisco','IBM','Databricks']) {
    const button = document.createElement('button');
    const count = cards.filter(card => matches(card,key)).length;
    button.type = 'button';
    button.textContent = key;
    button.dataset.count = String(count).padStart(2,'0');
    button.setAttribute('aria-pressed', key === 'All');
    button.onclick = () => {
      for (const other of group.children) other.setAttribute('aria-pressed',other === button);
      controls.querySelector('[role=status]').textContent = count + ' / ' + cards.length;
      cards.forEach(card => {
        card.hidden = !matches(card,key);
        if (!card.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          card.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220});
      });
    };
    group.append(button);
  }
  controls.querySelector('[role=status]').textContent = cards.length + ' / ' + cards.length;
  controls.hidden = false;

  const user = 'AoojunHappyman';
  const panel = document.querySelector('#git-activity');
  const byId = id => document.getElementById(id);
  const day = 86400000;
  const dateKey = stamp => new Date(stamp).toISOString().slice(0,10);
  const format = key => new Date(key).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const startOfGrid = date => Date.parse(date) - (175 + new Date(date).getUTCDay()) * day;

  async function github(path) {
    const response = await fetch('https://api.github.com/' + path, {signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw Error('GitHub unavailable');
    return response.json();
  }

  async function snapshot() {
    const date = dateKey(Date.now());
    const from = dateKey(startOfGrid(date));
    const repos = [];
    for (let page=1;;page++) {
      const batch = await github('users/'+user+'/repos?per_page=100&type=owner&page='+page);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const languages = {};
    for (const repo of repos) {
      if (repo.language && !repo.fork) languages[repo.language] = (languages[repo.language] || 0)+1;
    }
    const days = {}, seen = new Set();
    let latest;
    for (let page=1;page<=10;page++) {
      const query = encodeURIComponent('author:'+user+' author-date:'+from+'..'+date);
      const result = await github('search/commits?q='+query+'&sort=author-date&order=desc&per_page=100&page='+page);
      if (result.incomplete_results || result.total_count > 1000) throw Error('Incomplete history');
      for (const item of result.items) {
        if (seen.has(item.sha)) continue;
        seen.add(item.sha);
        const key = dateKey(item.commit.author.date);
        days[key] = (days[key] || 0)+1;
        latest ??= {repo:item.repository.full_name,sha:item.sha,date:key};
      }
      if (page*100 >= result.total_count) break;
    }
    return {date,days,latest,repos:repos.length,languages};
  }

  function render({date,days,latest,repos,languages}) {
    const map = byId('commit-map');
    const start = startOfGrid(date);
    const total = Object.values(days).reduce((a,b)=>a+b,0);
    const period = format(start)+' – '+format(date);
    const label = byId('commit-date');
    label.textContent = period;
    byId('commit-count').textContent = total+' public commits';
    byId('activity-date').textContent = 'UTC · Updated '+format(date);
    map.setAttribute('aria-label',total+' public commits, '+period);
    map.replaceChildren();
    for (let i=0;i<182;i++) {
      const key = dateKey(start+i*day);
      if (key>date) break;
      const n = days[key] || 0;
      const tile = document.createElement('i');
      tile.dataset.level = n>=10?4:n>=5?3:n>=2?2:n;
      tile.title = format(key)+' · '+n+(n===1?' commit':' commits');
      tile.onpointerenter = () => label.textContent = tile.title;
      map.append(tile);
    }
    map.onpointerleave = () => label.textContent = period;
    byId('repo-count').textContent = repos;
    byId('repo-languages').textContent = 'Top languages · '+Object.keys(languages)
      .sort((a,b)=>languages[b]-languages[a]).slice(0,4).join(' / ');
    const link = byId('latest-commit');
    link.hidden = !latest;
    if (latest) {
      link.href = 'https://github.com/'+latest.repo+'/commit/'+latest.sha;
      link.textContent = 'Latest commit · '+latest.repo.split('/')[1]+' · '+latest.sha.slice(0,7)+' ↗';
      link.title = format(latest.date);
    }
    panel.querySelector('.activity-body').hidden = false;
  }

  async function loadActivity() {
    const key = 'ps-public-github-v1';
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (saved && Date.now()-saved.at < 3600000) return render(saved.data);
    try {
      const fallback = saved?.data || await fetch('github-activity.json').then(r=>r.json());
      render(fallback);
    } catch {}
    try {
      const data = await snapshot();
      render(data);
      localStorage.setItem(key,JSON.stringify({at:Date.now(),data}));
    } catch { /* Keep the dated snapshot and the public profile link. */ }
  }

  const observer = new IntersectionObserver(entries=>{
    if (!entries.some(e=>e.isIntersecting)) return;
    observer.disconnect();
    loadActivity();
  },{rootMargin:'600px'});
  observer.observe(panel);
})();
