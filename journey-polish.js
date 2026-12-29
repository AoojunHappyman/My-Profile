document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.site-header');
  const nav = header.querySelector('.nav');
  const menu = nav.querySelector('.nav-more');
  const island = document.createElement('button');
  island.type = 'button';
  island.className = 'nav-island';
  island.innerHTML = '<b>P<span>.</span></b><small></small><strong></strong><i aria-hidden="true"></i>';
  header.append(island);
  let expanded = false;
  function refresh() {
    const compact = scrollY > 105 && !expanded && !menu.open && !nav.matches(':focus-within');
    header.classList.toggle('is-mini',compact);
    island.hidden = !compact;
  }
  function expand(focus) {
    expanded = true;
    refresh();
    if (!focus) return;
    if (matchMedia('(max-width:900px)').matches) {
      menu.open = true;
      menu.querySelector('summary').focus({preventScroll:true});
    } else {
      nav.querySelector('[aria-current], .nav-links a').focus({preventScroll:true});
    }
  }
  let hover;
  island.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') hover = setTimeout(()=>expand(false),240);
  });
  island.onpointerleave = island.onpointerdown = () => clearTimeout(hover);
  island.onclick = e => { e.stopPropagation(); expand(true); };
  function fold() { clearTimeout(hover); expanded = false; refresh(); }
  header.addEventListener('pointerleave',fold);
  header.addEventListener('focusout',()=>requestAnimationFrame(fold));
  menu.addEventListener('toggle',refresh);
  document.addEventListener('pointerdown', e=>{ if (!header.contains(e.target)) fold(); });
  window.addEventListener('scroll',refresh,{passive:true});

  // Small, route-specific line drawings behind the existing atmosphere.
  const art = document.createElementNS('http://www.w3.org/2000/svg','svg');
  art.setAttribute('viewBox','0 0 1000 400');
  art.setAttribute('class','route-art');
  document.querySelector('.atmosphere').append(art);
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const path = d => '<path d="'+d+'"/>';
  const ring = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const buildings = repeat(30,i=>{
    const x=10+i*34, h=35+(i*71)%170;
    return '<g transform="translate('+x+' '+(354-h)+')">'+path('M0 '+h+'V0h28v'+h)+
      repeat(Math.floor(h/16),j=>'<path class="windows" d="M5 '+(j*16+7)+'h18"/>')+'</g>';
  });
  const routes = {
    about: buildings+path('M0 354H1000 M410 313H992M623 330L635 60L647 330M635 60L419 313M635 60L852 313')+
      repeat(10,i=>path('M635 70L'+(457+i*39)+' 313'))+
      repeat(7,i=>path('M0 '+(365+i*6)+'h1000')),
    projects: buildings+path('M505 354Q558 283 570 100L576 28L582 100Q594 283 647 354M537 257H615M553 200H599M563 123H589M0 354H1000')+
      '<path class="stream" d="M10 368H990M900 382H0"/>',
    skills: repeat(3,j=>{
      const nodes=Array.from({length:9},(_,i)=>[50+i*112+j*15,60+((i*131+j*89)%270)]);
      return path('M'+nodes.join('L'))+'<path class="stream" d="M'+nodes.join('L')+'"/>'+
        nodes.map(([x,y],i)=>ring(x,y,i%3?4:10)).join('');
    }),
    experience: path('M160 345H958M236 70V380M690 16V387M155 300H945M289 300Q500 98 759 204L690 300Q563 137 236 70Q342 180 386 300L485 300Q544 96 690 16Q636 186 645 300Z')+
      repeat(12,i=>path('M'+(324+i*32)+' 300v45'))+ring(690,300,284)+ring(386,300,230),
    certificates: repeat(12,i=>'<g transform="rotate('+i*5+' 670 200)">'+path('M670 24L822 112V288L670 376L518 288V112Z')+'</g>')+
      path('M518 112L822 288M518 288L822 112M670 24V376')+ring(670,200,193),
    contact: repeat(5,i=>ring(655,265,38+i*58))+
      '<path class="stream" d="M37 296Q300 -135 655 265Q810 47 980 156"/>'+ring(655,265,9)
  };
  function route() {
    const id = document.body.dataset.route;
    const city = document.querySelector('.atlas-map nav a[href="#'+id+'"]');
    const title = city?.querySelector('b').textContent || 'Portfolio';
    island.querySelector('small').textContent = city?.querySelector('small').textContent || '00 / Index';
    island.querySelector('strong').textContent = title;
    island.setAttribute('aria-label',title+' — Open navigation');
    art.innerHTML = routes[id] || '';
    fold();
  }
  new MutationObserver(route).observe(document.body,{attributes:true,attributeFilter:['data-route']});
  route();
});
