// City links use the same section routes as the ordinary portfolio index.
document.addEventListener('DOMContentLoaded', () => {
  const home = document.getElementById('home');
  const atlas = document.getElementById('atlas');
  const list = document.getElementById('portfolio-list');
  const map = atlas.querySelector('.atlas-map');
  const canvas = map.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof globeGeometry === 'undefined' || !list.querySelector('.page-index')) return;
  const {point,land,grid} = globeGeometry;
  const {sin,cos,PI,hypot} = Math;
  const rad = PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const compact = matchMedia('(max-width:860px)');
  const switches = home.querySelectorAll('.view-switch button');
  const pause = document.getElementById('atlas-pause');
  const readout = atlas.querySelector('.atlas-coordinates');
  const places = [
    ['about','Bangkok','BKK',100.50,13.75],
    ['projects','Tokyo','TYO',139.69,35.69],
    ['skills','Singapore','SIN',103.82,1.35],
    ['experience','Sydney','SYD',151.21,-33.87],
    ['certificates','London','LON',-.13,51.51],
    ['contact','New York','NYC',-74.01,40.71]
  ];
  const coords = (lng,lat) => Math.abs(lat).toFixed(2)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lng).toFixed(2)+'°'+(lng<0?'W':'E');
  // Read down the left column first, then down the right, in portfolio order.
  const rows = [18, 50, 82];
  map.style.setProperty('--city-rows', rows.length);
  const cities = places.map(([id,name,code,lng,lat],i) => {
    const side = i < rows.length ? 'west' : 'east';
    const row = rows[i % rows.length];
    const link = document.createElement('a');
    const target = list.querySelector('.page-index a[href="#'+id+'"]');
    link.href = target.hash;
    link.className = side;
    link.style.setProperty('--y',row+'%');
    link.style.setProperty('--order',i);
    link.innerHTML = '<small>0'+(i+1)+' / '+name+'</small><b>'+target.dataset.title+'</b><span>'+coords(lng,lat)+'</span>';
    map.querySelector('nav').append(link);
    const city = {id,name,code,lng,lat,side,row,link,target,vector:point(lng,lat)};
    link.onpointerenter = link.onfocus = () => highlight(city,true);
    link.onpointerleave = link.onblur = () => highlight(null);
    link.onclick = e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      fly(city);
    };
    return city;
  });
  const count = selector => document.querySelectorAll(selector).length;
  const previews = {
    about: 'Mahidol University · ICT',
    projects: count('#personal-projects article.project')+' personal · '+count('#team-projects article.project')+' team projects',
    skills: 'Python · SQL · Web development',
    experience: count('#activities .timeline-row')+' activities · '+count('#education .timeline-row')+' schools',
    certificates: 'Cisco Networking Academy · CCNA',
    contact: 'Email · LinkedIn · GitHub'
  };
  const countries={BKK:'Thailand',TYO:'Japan',SIN:'Singapore',SYD:'Australia',LON:'UK',NYC:'USA'};
  const hud=document.createElement('div');
  hud.className='city-hud';
  hud.setAttribute('aria-hidden','true');
  hud.hidden=true;
  hud.innerHTML='<small></small><strong></strong><p></p><span>Enter destination ↗</span>';
  map.append(hud);
  function preview(city){
    hud.hidden=!city;
    if(!city) return;
    const country=countries[city.code];
    hud.querySelector('small').textContent=city.name+(country===city.name?'':' / '+country);
    hud.querySelector('strong').textContent=city.target.dataset.title;
    hud.querySelector('p').textContent=previews[city.id];
    hud.dataset.side=city.side;
    hud.style.setProperty('--row',city.row+'%');
    city.link.style.setProperty('--hud-height',hud.offsetHeight+'px');
  }
  // Illustrative great-circle routes with a raised midpoint.
  const arcs = cities.slice(1).map(city => Array.from({length:101},(_,i) => {
    const t = i/100;
    const v = cities[0].vector.map((a,j) => a*(1-t) + city.vector[j]*t);
    const k = (1+.105*sin(PI*t))/hypot(...v);
    return v.map(n=>n*k);
  }));
  const clamp = (n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const angle = n => ((n+540)%360+360)%360-180;
  let w=0,h=0,r=0, yaw=91, pitch=23, zoom=1, clock=0;
  let hover=null, drag=null, flight=null, idleUntil=0, last=0, frame=0;
  let visible=false, paused=reduced.matches, light=false;
  let accent, muted, routeStart=0, framing=null;
  let entering=!reduced.matches && !home.hidden;
  function finishIntro(){
    if(!entering) return;
    entering=false;
    yaw=100.50;pitch=13.75;zoom=1;
    map.classList.remove('introducing');
  }
  if(entering) {
    yaw=38; pitch=32; zoom=.78;
    map.classList.add('introducing');
  }
  map.addEventListener('pointermove',e=>{
    if(paused || reduced.matches || e.pointerType!=='mouse' || !w || !h) return;
    const box=canvas.getBoundingClientRect();
    pointer.tx=(e.clientX-box.left)/w*2-1;
    pointer.ty=(e.clientY-box.top)/h*2-1;
  });
  map.addEventListener('pointerleave',()=>{pointer.tx=pointer.ty=0;});
  function colors() {
    light = document.body.classList.contains('light');
    const css = getComputedStyle(home);
    accent = css.getPropertyValue('--accent').trim();
    muted = css.getPropertyValue('--muted').trim();
    draw();
  }
  function resize() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio,2);
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    map.style.setProperty('--screen',h+'px');
    r=Math.min(h*.45,w*(compact.matches ? .445 : .233));
    draw();
  }
  function circle(x,y,size,fill,stroke) {
    ctx.beginPath();
    ctx.arc(x,y,size,0,2*PI);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
  }
  // Fixed star positions keep the field stable across resizes and theme switches.
  const stars = Array.from({length:220}, (_,i) => {
    const noise = n => Math.abs(sin((i+1)*n)*43758.5453)%1;
    return [noise(12.9898)-.5,noise(78.233)-.5,noise(23.17)];
  });
  const pointer = {x:0,y:0,tx:0,ty:0};
  function sky(radius) {
    ctx.save();
    ctx.fillStyle=light?'#345623':'#e3fceb';
    const count=Math.min(stars.length, Math.ceil(w*h/4200));
    for(let i=0;i<count;i++) {
      const [u,v,depth]=stars[i];
      const x=u*w+pointer.x*depth*15, y=v*h+pointer.y*depth*10;
      if(x*x+y*y<radius*radius) continue;
      const size=.7+depth**3*1.3;
      ctx.globalAlpha=(.22+.48*depth)*(light ? .62:1);
      if(!compact.matches && Math.abs(u)>.25) ctx.globalAlpha*=.45;
      ctx.fillRect(x,y,size,size);
      if(depth>.96) {
        ctx.globalAlpha*=.55;
        ctx.fillRect(x-2,y+.5,6,1);
        ctx.fillRect(x+.5,y-2,1,6);
      }
    }
    const glow=ctx.createRadialGradient(0,0,radius*.98,0,0,radius*1.2);
    glow.addColorStop(0,light?'#49731242':'#baff544d');
    glow.addColorStop(.29,light?'#49731215':'#a2f84c16');
    glow.addColorStop(1,'transparent');
    ctx.globalAlpha=1;
    circle(0,0,radius*1.2,glow);
    ctx.restore();
  }

  // Split one inclined circular orbit into two passes so Earth occludes its far side.
  function orbit(radius,front) {
    const a=radius*(compact.matches ? 1.23 : 1.29), b=a*.28;
    const phase=(clock*.18+2.83)%(2*PI);
    ctx.save();
    ctx.rotate(compact.matches ? -.61 : -.39);
    ctx.globalAlpha=hover ? .42 : 1;
    ctx.beginPath();
    ctx.ellipse(0,0,a,b,0,front?0:PI,front?PI:2*PI);
    ctx.strokeStyle=front?'#dafaa450':(light?'#395f005c':'#c8ff5a45');
    ctx.lineWidth=1;
    ctx.stroke();
    if((phase<PI)===front){
      ctx.translate(a*cos(phase),b*sin(phase));
      ctx.rotate(Math.atan2(b*cos(phase),-a*sin(phase)));
      const scale=clamp(r/235,.66,1.16);
      ctx.scale(scale,scale);
      ctx.fillStyle='#0c1610';
      ctx.strokeStyle='#d2fa81';
      ctx.beginPath();
      ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.stroke();
      for (const x of [-14,5]) {
        ctx.fillRect(x,-3,9,6);ctx.strokeRect(x,-3,9,6);
        ctx.fillStyle='#86b846';
        ctx.fillRect(x+4,-3,1,6);
        ctx.fillStyle='#0c1610';
      }
      ctx.fillRect(-3,-5,6,10);
      ctx.strokeStyle='#fff';
      ctx.strokeRect(-3,-5,6,10);
      circle(0,0,1.7,'#c8ff5a');
    }
    ctx.restore();
  }

  function routes(project,trace) {
    arcs.forEach((arc,i)=>{
      const reverse=hover===cities[0] && i===0;
      const active=hover===cities[i+1] || reverse;
      ctx.beginPath();
      trace(arc);
      ctx.lineWidth=active?1.6:1;
      ctx.strokeStyle=active?'#c8ff5a':hover?'#edffdd38':'#edffdd88';
      ctx.stroke();
      if(!active) return;
      const t=paused || reduced.matches ? .55 : Math.min(1,(clock-routeStart)%1.9/1.48);
      ctx.save();
      ctx.shadowColor='#c8ff5a';
      ctx.shadowBlur=8;
      for(let j=18;j>=0;j--){
        const k=Math.round(t*100)-j;
        if(k<0) continue;
        const [x,y,z]=project(arc[reverse?100-k:k]);
        if(z<=0) continue;
        ctx.globalAlpha=1-j/19;
        circle(x,y,j?2:3.4,j?'#c8ff5a':'#fff');
      }
      ctx.restore();
    });
  }

  function draw() {
    if (!w || !h || home.hidden || atlas.hidden) return;
    const radius=r*zoom;
    const cy=cos(yaw*rad), sy=sin(yaw*rad), cp=cos(pitch*rad), sp=sin(pitch*rad);
    const project = ([x,y,z])=>{
      const depth=x*sy+z*cy;
      return [(x*cy-z*sy)*radius,(depth*sp-y*cp)*radius,y*sp+depth*cp];
    };
    function trace(line) {
      let pen=false;
      for(const p of line){
        const [x,y,z]=project(p);
        if(z>0) {
          if(pen) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        }
        pen=z>0;
      }
    }
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2);
    sky(radius);
    orbit(radius,false);
    // Fine azimuth ticks outside the limb.
    ctx.globalAlpha=.4;
    ctx.strokeStyle=muted;
    ctx.lineWidth=.8;
    ctx.beginPath();
    for(let i=0;i<180;i++){
      const a=i*PI/90, length=i%15===0?10:i%5===0?5:2;
      ctx.moveTo(radius*1.046*cos(a),radius*1.046*sin(a));
      ctx.lineTo((radius*1.046+length)*cos(a),(radius*1.046+length)*sin(a));
    }
    ctx.stroke();
    ctx.globalAlpha=1;
    const ocean=ctx.createRadialGradient(-radius*.28,-radius*.38,0,0,0,radius);
    ocean.addColorStop(0,'#1c332a');
    ocean.addColorStop(.78,'#0c1714');
    ocean.addColorStop(1,'#192c20');
    circle(0,0,radius,ocean,'#b7f679bb');
    ctx.beginPath();
    grid.forEach(trace);
    ctx.strokeStyle='#9cd99b36';
    ctx.stroke();
    // Depth shading keeps the globe spherical while preserving the dot grid.
    ctx.fillStyle='#c8ff5a';
    const size=clamp(radius*.007,1.3,4.5);
    for (let i=0;i<land.length;i++) {
      const [x,y,z]=land[i];
      const depth=x*sy+z*cy;
      const facing=y*sp+depth*cp;
      if(facing<=0) continue;
      const u=(x*cy-z*sy)*radius, v=(depth*sp-y*cp)*radius;
      ctx.globalAlpha=clamp(.25+.65*facing-.2*v/radius,.16,1);
      ctx.fillRect(u-size/2,v-size/2,size,size);
    }
    ctx.globalAlpha=1;
    orbit(radius,true);
    routes(project,trace);
    ctx.lineWidth=1;
    const labels=[];
    for(const city of cities){
      const [x,y,z]=project(city.vector);
      city.x=x+w/2;city.y=y+h/2;city.visible=z>.025;
      city.label=null;
      if(!city.visible) continue;
      const active=city===hover;
      const color=active?'#c8ff5a':'#fff';
      circle(x,y,(active?14:9)+1.6*sin(clock*3),'#101710a6',color);
      circle(x,y,active?6:4,color,'#101710');
      const dx=x>radius*.6?-42:12;
      const dy=city.code==='SIN'?5:-23;
      if(labels.some(([a,b])=>Math.abs(a-x-dx)<32&&Math.abs(b-y-dy)<17)) continue;
      labels.push([x+dx,y+dy]);
      city.label=[city.x+dx,city.y+dy];
      ctx.fillStyle=active?'#c8ff5a':'#0b120ef0';
      ctx.fillRect(x+dx,y+dy,30,17);
      ctx.font='bold 11px Consolas,monospace';
      ctx.fillStyle=active?'#101710':'#f5ffef';
      ctx.fillText(city.code,x+dx+5,y+dy+12);
    }
    if (flight) {
      const {x,y}=flight.city;
      if (flight.city.visible) {
        // Tighten a targeting ring around the selected point as the camera arrives.
        const progress=clamp((zoom-1)/2.5,0,1);
        const span=(1-progress)*r*.42+24;
        ctx.strokeStyle='#c8ff5a';
        ctx.lineWidth=2;
        for(let i=0;i<4;i++) {
          const start=i*PI/2+progress*.5;
          ctx.beginPath();
          ctx.arc(x-w/2,y-h/2,span,start,start+.58);
          ctx.stroke();
        }
      }
    }
    if(hover && !compact.matches && !flight) {
      const sign=hover.side==='west'?-1:1;
      const ex=sign*w*.25, ey=(hover.row/100-.5)*h;
      ctx.strokeStyle=accent;
      ctx.beginPath();
      ctx.moveTo(ex,ey);
      ctx.lineTo(sign*radius*1.06,ey);
      if(hover.visible) ctx.lineTo(hover.x-w/2,hover.y-h/2);
      else {
        ctx.setLineDash([4,5]);
        ctx.lineTo(sign*radius*.866,Math.sign(ey)*radius*.5);
      }
      ctx.stroke();
      circle(ex,ey,3,accent);
    }
    ctx.restore();
    const info = hover ? hover.name+' / '+coords(hover.lng,hover.lat) : coords(angle(yaw),pitch);
    if(readout.textContent!==info) readout.textContent=info;
  }
  function highlight(city,fromMenu=false) {
    if(flight || hover===city) return;
    hover?.link.classList.remove('active');
    hover=city;
    routeStart=clock;
    preview(city);
    framing=null;
    // Frame the midpoint when an endpoint is hidden behind the horizon.
    // Only move for menu previews, never move a pin out from under the pointer.
    if(city && fromMenu && !paused && !reduced.matches && !entering && (!city.visible || !cities[0].visible)){
      const [x,y,z]=city.vector.map((v,i)=>v+cities[0].vector[i]);
      framing={from:yaw,lat:pitch,turn:angle(Math.atan2(x,z)/rad-yaw),to:Math.atan2(y,hypot(x,z))/rad};
    }
    city?.link.classList.add('active');
    draw();
  }
  function cancelFlight() {
    if(!flight) return;
    zoom=1;
    flight=null;
    map.classList.remove('flying');
    highlight(null);
  }
  function fly(city) {
    if(flight) return;
    entering=false;
    map.classList.remove('introducing');
    if(reduced.matches) { city.target.click(); return; }
    const bounds=canvas.getBoundingClientRect();
    if (bounds.top < 65 || bounds.bottom > innerHeight) canvas.scrollIntoView({block:'center',behavior:'instant'});
    highlight(city);
    flight={city,start:performance.now(),from:yaw,lat:pitch,turn:angle(city.lng-yaw)};
    map.classList.add('flying');
    sync();
  }
  function tick(now) {
    if(now-last >= (flight?14:32)) {
      const dt=Math.min(60,now-last)/1000;
      last=now;
      if(flight) {
        const {city,start,from,lat,turn}=flight;
        const progress=clamp((now-start)/900,0,1);
        const t=Math.min(1,progress*1.32);
        const ease=t*t*(3-2*t);
        yaw=from+turn*ease;
        pitch=lat+(city.lat-lat)*ease;
        zoom=1+2.5*progress**4;
        if(progress===1) {
          city.target.click();
          cancelFlight();
          return;
        }
      } else {
        pointer.x+=(pointer.tx-pointer.x)*.12;
        pointer.y+=(pointer.ty-pointer.y)*.12;
        if(entering) {
          const t=Math.min(clock/1.55,1);
          const ease=1-(1-t)**3;
          yaw=38+62.5*ease;
          pitch=32-18.25*ease;
          zoom=.78+.22*ease;
          if(t===1) finishIntro();
        } else if(framing && !drag) {
          const t=clamp((clock-routeStart-.2)/.94,0,1);
          const ease=t*t*(3-2*t);
          yaw=framing.from+framing.turn*ease;
          pitch=framing.lat+(framing.to-framing.lat)*ease;
          if(t===1) { framing=null; routeStart=clock; }
        } else if(!drag && !hover && now>idleUntil) yaw=angle(yaw+dt*1.65);
        clock+=dt;
      }
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const shown=!home.hidden&&!atlas.hidden&&!document.hidden&&!document.querySelector('dialog[open]');
    if(!shown || paused) { finishIntro(); framing=null; }
    if(!shown) {cancelFlight(); drag=null; highlight(null);}
    if (shown && visible && paused) draw();
    pause.textContent=paused?'▶':'Ⅱ';
    pause.setAttribute('aria-label',paused?'Play rotation':'Pause rotation');
    pause.title=pause.getAttribute('aria-label');
    if(shown && ((visible && !paused) || flight)) frame=requestAnimationFrame(tick);
  }
  function hit(x,y) {
    const box=canvas.getBoundingClientRect();
    x-=box.left;y-=box.top;
    let nearest=null, limit=compact.matches?21:15;
    for(const city of cities){
      if(!city.visible) continue;
      const d=hypot(x-city.x,y-city.y);
      if(d<limit) {limit=d; nearest=city;}
      const l=city.label;
      if(l && x>=l[0] && x<=l[0]+30 && y>=l[1] && y<=l[1]+17) return city;
    }
    return nearest;
  }
  canvas.onpointerdown=e=>{
    if(flight || e.button!==0 || drag) return;
    entering=false;
    map.classList.remove('introducing');
    zoom=1;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
  };
  canvas.onpointermove=e=>{
    if(flight) return;
    if(!drag){
      const city=hit(e.clientX,e.clientY);
      canvas.style.cursor=city?'pointer':'';
      highlight(city);
      return;
    }
    if(drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && hypot(dx,dy)<5) return;
    drag.moved=true;
    highlight(null);
    yaw=angle(drag.yaw-dx*65/r);
    pitch=clamp(drag.pitch+dy*65/r,-78,78);
    idleUntil=performance.now()+2500;
    draw();
  };
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId) return;
    const city=!drag.moved&&hit(e.clientX,e.clientY);
    drag=null;
    if(city) fly(city);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onpointerleave=()=>highlight(null);
  canvas.onkeydown=e=>{
    const step={ArrowRight:12,ArrowLeft:-12,ArrowUp:10,ArrowDown:-10}[e.key];
    if(!step || flight) return;
    finishIntro();
    e.preventDefault();
    if(Math.abs(step)===12) yaw=angle(yaw+step);
    else pitch=clamp(pitch+step,-78,78);
    idleUntil=performance.now()+2500;
    draw();
  };
  function reset() {
    cancelFlight();
    finishIntro();
    yaw=100.50;pitch=13.75;zoom=1;
    highlight(null);
    draw();
    sync();
  }
  document.getElementById('atlas-reset').onclick=reset;
  pause.onclick=()=>{paused=!paused;sync();};
  reduced.addEventListener('change',()=>{paused=reduced.matches;cancelFlight();sync();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && flight){cancelFlight();sync();}});
  function setView(globe) {
    atlas.hidden=!globe;
    list.hidden=globe;
    switches[0].setAttribute('aria-pressed',String(globe));
    switches[1].setAttribute('aria-pressed',String(!globe));
    if(globe) resize();
    sync();
  }
  switches[0].onclick=()=>setView(true);
  switches[1].onclick=()=>setView(false);
  home.querySelector('.atlas-header').hidden=false;
  colors();
  setView(true);
  mountLocationHeader(document.querySelector('.page-bar'),cities,countries,coords,()=>setView(true));
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible && !flight) highlight(null);
    sync();
  }).observe(canvas);
  const observer=new MutationObserver(sync);
  observer.observe(home,{attributes:true,attributeFilter:['hidden']});
  document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
  new MutationObserver(colors).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
});


// Independent camera for the route header. No recurring animation while idle.
function mountLocationHeader(bar,cities,countries,coords,showGlobe) {
  const badge=document.createElement('a');
  badge.className='location-badge';
  badge.href='#home';
  badge.title='Return to Globe View';
  badge.innerHTML='<canvas width="144" height="144" aria-hidden="true"></canvas><span><strong></strong><small></small></span>';
  const ctx=badge.querySelector('canvas').getContext('2d');
  if(!ctx) return;
  badge.addEventListener('click',showGlobe);
  bar.prepend(badge);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI}=Math;
  const rad=PI/180;
  let lon=100.5, lat=13.75, frame=0;
  function paint(progress) {
    const c=cos(lon*rad),s=sin(lon*rad),cp=cos(lat*rad),sp=sin(lat*rad);
    ctx.setTransform(1,0,0,1,72,72);
    ctx.clearRect(-72,-72,144,144);
    ctx.beginPath();
    ctx.arc(0,0,65,0,2*PI);
    ctx.fillStyle='#102119';
    ctx.fill();
    ctx.strokeStyle='#88ad57';
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.fillStyle='#c8ff5a';
    for (const [x,y,z] of globeGeometry.land) {
      const d=x*s+z*c;
      if(y*sp+d*cp>0) ctx.fillRect((x*c-z*s)*64-.7,(d*sp-y*cp)*64-.7,1.45,1.45);
    }
    ctx.beginPath();
    ctx.arc(0,0,10+12*(1-progress),0,2*PI);
    ctx.fillStyle='#101810';
    ctx.fill();
    ctx.strokeStyle='#fff';
    ctx.stroke();
    ctx.fillStyle='#fff';
    ctx.beginPath();
    ctx.arc(0,0,5,0,2*PI);
    ctx.fill();
  }
  function update(){
    cancelAnimationFrame(frame);
    const city=cities.find(item=>item.id===bar.dataset.page);
    if(!city) return;
    const country=countries[city.code];
    const title=city.name+(country===city.name?'':', '+country);
    badge.querySelector('strong').textContent=title;
    badge.querySelector('small').textContent=coords(city.lng,city.lat);
    badge.setAttribute('aria-label',title+' · Return to Globe View');
    const start=performance.now(),from=lon,tilt=lat;
    const turn=((city.lng-from)%360+540)%360-180;
    function rotate(now){
      const progress=reduced.matches?1:Math.min(1,(now-start)/1050);
      const t=progress*progress*(3-2*progress);
      lon=from+turn*t;
      lat=tilt+(city.lat-tilt)*t;
      paint(t);
      if(progress<1) frame=requestAnimationFrame(rotate);
    }
    rotate(start);
  }
  new MutationObserver(update).observe(bar,{attributes:true,attributeFilter:['data-page']});
  update();
}
