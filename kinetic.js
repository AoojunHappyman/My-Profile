(() => {
  const titles = document.querySelectorAll('.hero-grid h1, .about-heading h2, .section-heading h2, #contact-title');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  const playing = new Map();
  const ease = 'cubic-bezier(.17,.82,.22,1)';

  function prepare(title) {
    // Keep the original line breaks, emphasis and spaces. Group by actual
    // rendered line so narrow displays get the same rhythm as desktop.
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const parts = node.data.split(/(\s+)/).map(text => {
        if (!text.trim()) return text;
        const word = document.createElement('span');
        word.className = 'kinetic-word';
        word.style.display = 'inline-block';
        word.textContent = text;
        if (text.endsWith('.')) {
          word.textContent = text.slice(0,-1);
          const dot = document.createElement('span');
          dot.className = 'kinetic-dot';
          dot.textContent = '.';
          dot.style.display = 'inline-block';
          dot.style.color = title.matches('h1') && node.parentElement.matches('em')
            ? 'var(--on-highlight)' : 'var(--accent)';
          word.append(dot);
        }
        return word;
      });
      node.replaceWith(...parts);
    }
  }

  function reveal(title) {
    if (reduced.matches || !title.animate) return;
    const curtain = document.querySelector('.page-curtain')?.getAnimations()[0];
    const delay = curtain ? Math.max(0, curtain.effect.getTiming().duration * .73 - curtain.currentTime) : 0;
    const animations = [];
    playing.set(title, animations);
    const words = [...title.querySelectorAll('.kinetic-word')];
    const tops = words.map(word => word.getBoundingClientRect().top);
    let row = 0;
    words.forEach((word,i) => {
      if (i && tops[i]-tops[i-1] > 6) row++;
      const start = delay + row*85 + (title.closest('#about') ? 400 : 0);
      const line = word.closest('h1 em') || word;
      animations.push(line.animate([
        {translate:'0 75%',clipPath:'inset(-15% -20% 92%)',opacity:0},
        {translate:'0 0',clipPath:'inset(-15% -20% -20%)',opacity:1}
      ],{duration:490,delay:start,easing:ease,fill:'backwards'}));
      const dot = word.querySelector('.kinetic-dot');
      if (dot) animations.push(dot.animate([
        {transform:'translateY(-.2em) scale(.45)',opacity:0},
        {transform:'translateY(0) scale(1)',opacity:1}
      ],{duration:265,delay:start+295,easing:ease,fill:'backwards'}));
    });
  }
  function stop(title) {
    playing.get(title)?.forEach(animation => animation.cancel());
    playing.delete(title);
    title.style.removeProperty('translate');
  }
  let frame;
  function drift() {
    frame = null;
    if (reduced.matches) return;
    const y = -Math.min(7, Math.max(0,scrollY)*.032);
    for (const title of active) title.style.translate = '0 '+y+'px';
  }
  const observer = new ResizeObserver(entries => {
    for (const {target,contentRect} of entries) {
      if (!contentRect.width) {
        active.delete(target);
        stop(target);
      } else if (!active.has(target)) {
        active.add(target);
        reveal(target);
      }
    }
    drift();
  });
  for (const title of titles) {
    prepare(title);
    observer.observe(title);
  }
  window.addEventListener('scroll',()=>{
    if (!reduced.matches && !frame) frame=requestAnimationFrame(drift);
  },{passive:true});
  reduced.addEventListener('change',()=>active.forEach(stop));
})();
