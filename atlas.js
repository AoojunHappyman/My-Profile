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
  attachTravel(document.querySelector('.page-curtain'),cities,coords);
  const count = selector => document.querySelectorAll(selector).length;
  const previews = {
    about: 'Mahidol University · ICT',
    projects: count('#personal-projects article.project')+' personal · '+count('#team-projects article.project')+' team projects',
    skills: 'Python · SQL · Web development',
    experience: count('#activities .timeline-row')+' activities · '+count('#education .timeline-row')+' schools',
    certificates: 'Databricks · IBM · Cisco',
    contact: 'Email · LinkedIn · GitHub'
  };
  const countries={BKK:'Thailand',TYO:'Japan',SIN:'Singapore',SYD:'Australia',LON:'UK',NYC:'USA'};
  const hud=document.createElement('div');
  hud.className='city-hud';
  hud.setAttribute('aria-hidden','true');
  hud.hidden=true;
  hud.innerHTML=`
    <div><small></small><time></time></div>
    <svg viewBox="0 0 240 56" fill="none" stroke="currentColor" stroke-linejoin="round">
      <path opacity=".45" d="M0 50h240M18 54h50m10 0h20m35 0h47m7 0h38M6 50V38h9v-6h10v18m4 0V24h9v26m4 0V12h7v38m3 0V33h9v17M180 50V31h11v19m6 0V18h9v32m4 0V28h9v22m5 0V38h10v12M31 28v16m4-16v16m10-28v22m155-16v19m3-19v19m10-9v12"/>
      <path class="landmark" pathLength="1"/>
    </svg>
    <strong></strong><p></p><span></span>`;
  map.append(hud);
  const time = hud.querySelector('time');
  const position = hud.querySelector('span');
  const landmark = hud.querySelector('.landmark');
  let timer, coordsReady;
  function preview(city) {
    clearInterval(timer);
    hud.hidden=!city;
    map.classList.toggle('previewing',!!city);
    if(!city) return;
    const [timeZone, drawing]=atlasLandmarks[city.code];
    const format = new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
    const updateTime=()=>{ time.dateTime=time.textContent=format.format(new Date()); };
    updateTime();
    timer=setInterval(updateTime,1000);
    hud.querySelector('small').textContent=city.name;
    landmark.setAttribute('d',drawing);
    if(!reduced.matches && !paused) {
      landmark.getAnimations().forEach(animation=>animation.cancel());
      landmark.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:680,easing:'ease-out'});
    }
    hud.querySelector('strong').textContent=city.target.dataset.title;
    hud.querySelector('p').textContent=previews[city.id];
    hud.dataset.side=city.side;
    hud.style.setProperty('--row',city.row+'%');
    coordsReady=false;
    position.textContent=coords(city.lng,city.lat);
  }
  new ResizeObserver(() => {
    if (hover && !hud.hidden) hover.link.style.setProperty('--hud-height',hud.offsetHeight+'px');
  }).observe(hud);

  function connectCity(radius,project) {
    const [pinX,pinY,depth]=project(hover.vector);
    if(compact.matches) {
      // Dock on the opposite side of the globe from the selected pin.
      hud.classList.toggle('above',pinY>0);
      return;
    }
    const progress=paused || reduced.matches ? 1 : clamp((clock-routeStart)/.46,0,1);
    if(!coordsReady) {
      const t=1-(1-progress)**3;
      position.textContent=coords(hover.lng*t,hover.lat*t);
      coordsReady=progress===1;
    }
    ctx.save();
    ctx.globalAlpha=.78;
    ctx.lineWidth=1;
    const sign=hover.side==='west'?-1:1;
    const ex=sign*w*.25, ey=(hover.row/100-.5)*h;
    const elbow=sign*radius*1.06;
    const onGlobe=depth>.025;
    const x=onGlobe?pinX:sign*radius*.866;
    const y=onGlobe?pinY:Math.sign(ey)*radius*.5;
    // Keep the line legible on both the light page and the dark planet.
    const ink=ctx.createLinearGradient(ex,ey,x,y);
    ink.addColorStop(0,accent);
    ink.addColorStop(.45,'#c8ff5a');
    ctx.strokeStyle=ink;
    if(!onGlobe) ctx.setLineDash([4,5]);
    ctx.beginPath();
    ctx.moveTo(ex,ey);
    ctx.lineTo(elbow,ey);
    ctx.lineTo(elbow+(x-elbow)*progress,ey+(y-ey)*progress);
    ctx.stroke();
    circle(ex,ey,3,accent);
    ctx.restore();
  }

  // The flight strip is transient. Bangkok is the home destination, not a BKK-to-BKK flight.
  const strip=document.createElement('div');
  strip.className='flight-strip';
  strip.setAttribute('aria-hidden','true');
  strip.innerHTML=`
    <div><b></b><small></small></div>
    <div class="flight-path"><svg viewBox="0 0 24 24"><path d="M2 5l2-1 5 6h5L9 1h3l7 9h2q4 2 0 4h-2l-7 9H9l5-9H9l-5 6-2-1 3-7z"/></svg></div>
    <div><b></b><small></small></div>
    <strong></strong>`;
  map.append(strip);
  function departure(city) {
    const source=city===cities[0]?{code:'PS.',name:'Portfolio'}:cities[0];
    [source,city].forEach((stop,i)=>{
      strip.querySelectorAll('b')[i].textContent=stop.code;
      strip.querySelectorAll('small')[i].textContent=stop.name;
    });
    strip.querySelector('strong').textContent=city.target.dataset.title+' · '+coords(city.lng,city.lat);
  }

  // Illustrative great-circle routes with a raised midpoint.
  const arcBetween = (from,city) => Array.from({length:101},(_,i) => {
    const t = i/100;
    const v = from.vector.map((a,j) => a*(1-t) + city.vector[j]*t);
    const k = (1+.105*sin(PI*t))/hypot(...v);
    return v.map(n=>n*k);
  });
  const arcs = cities.slice(1).map(city=>arcBetween(cities[0],city));
  const progressLabel = document.createElement('span');
  progressLabel.className='atlas-progress';
  readout.before(progressLabel);
  progressLabel.append(readout,document.createElement('small'));
  const legs = new Map();
  function updateJourney() {
    const path = portfolioVisit.path.map(id=>cities.find(c=>c.id===id)).filter(Boolean);
    legs.clear();
    for(let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i];
      if (a===b) continue;
      const key=[a.code,b.code].sort().join('-');
      legs.delete(key);
      legs.set(key,arcBetween(a,b));
    }
    const visited = cities.filter(city=>portfolioVisit.visited.has(city.id));
    for (const city of cities) city.link.classList.toggle('visited',visited.includes(city));
    const pad = n=>String(n).padStart(2,'0');
    progressLabel.lastChild.textContent=pad(visited.length)+' / '+pad(cities.length)+' explored';
    progressLabel.style.setProperty('--visited',100*visited.length/cities.length+'%');
  }
  updateJourney();
  new MutationObserver(updateJourney).observe(document.body,{attributeFilter:['data-route']});
  const clamp = (n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const angle = n => ((n+540)%360+360)%360-180;
  let w=0,h=0,r=0, yaw=100.5, pitch=13.75, zoom=1, clock=0;
  let hover=null, drag=null, flight=null, idleUntil=0, last=0, frame=0;
  let visible=false, paused=reduced.matches, light=false;
  let accent, muted, routeStart=0, framing=null;
  const effects=createOrbitEffects(ctx);
  const smooth=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
  let space=false, magnification=1;
  let cursor=null, ripple=null, velocity=null;
  let introStart=0, intro=1;
  let entering=!reduced.matches && !home.hidden && (!location.hash || location.hash==='#home');
  try {
    if (sessionStorage.getItem('ps-atlas-intro')) entering=false;
    if (entering) sessionStorage.setItem('ps-atlas-intro','1');
  } catch { /* Session storage can be disabled. The animation still runs once per page. */ }
  function finishIntro(){
    if(!entering) return;
    entering=false;
    intro=1;
    yaw=100.5; pitch=13.75; zoom=1;
    map.classList.remove('introducing');
  }
  if(entering) {
    yaw=72; pitch=22; zoom=1.54; intro=0;
    map.classList.add('introducing');
  }
  document.getElementById('skip-arrival').onclick=()=>{
    finishIntro();
    canvas.focus({preventScroll:true});
    draw();
  };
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
    r=Math.min(h*.446,w*(space ? .43 : compact.matches ? .427 : .224));
    cursor=null;
    draw();
  }
  function circle(x,y,size,fill,stroke) {
    ctx.beginPath();
    ctx.arc(x,y,size,0,2*PI);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
  }
  // Draw the fine dust once. The three star depths follow the pointer at different speeds.
  const noise = n => Math.abs(sin(n*12.9898)*43758.5453)%1;
  const stars=Array.from({length:360},(_,i)=>[noise(i+1)-.5,noise(i+815)-.5,noise(i+666)]);
  const pointer = {x:0,y:0,tx:0,ty:0};
  const dust=document.createElement('canvas');
  dust.width=1080;
  dust.height=560;
  const dustCtx=dust.getContext('2d');
  dustCtx.fillStyle='#cef0c5';
  for(let i=0;i<5400;i++){
    const x=noise(i+73)*dust.width;
    const spread=noise(i+3)+noise(i+1)+noise(i+13)-1.5;
    const y=490-x*.4+48*sin(x*.009)+spread*118;
    dustCtx.globalAlpha=.03+noise(i+339)*.17;
    dustCtx.fillRect(x,y,.8,.8);
  }
  function sky(radius) {
    ctx.save();
    if(!light) {
      ctx.globalAlpha=hover ? .28 : .73;
      ctx.drawImage(dust,-w*.52+pointer.x*6,-h*.52+pointer.y*5,w*1.04,h*1.04);
    }
    ctx.fillStyle=light?'#345623':'#e3fceb';
    const count=Math.min(stars.length,Math.ceil(w*h/3050));
    for(let i=0;i<count;i++) {
      const [u,v,depth]=stars[i];
      const parallax=depth>.92?22:depth>.54?10:3;
      const x=u*w+pointer.x*parallax, y=v*h+pointer.y*parallax*.7;
      if(x*x+y*y<radius*radius) continue;
      const size=.7+depth**3*1.3;
      ctx.globalAlpha=(.24+.44*depth)*(light ? .62 : 1)*(hover ? .58 : 1);
      if(!compact.matches && Math.abs(u)>.25) ctx.globalAlpha*=.45;
      ctx.fillRect(x,y,size,size);
      if(depth>.963) {
        ctx.globalAlpha*=.55;
        ctx.fillRect(x-2,y+.5,6,1);
        ctx.fillRect(x+.5,y-2,1,6);
      }
    }
    // One short crossing every 14 seconds, away from the destination text.
    const t=(clock+9)%14;
    if(t<1 && !paused && !hover && !reduced.matches) {
      const side=Math.floor((clock+9)/14)%2?1:-1;
      ctx.translate(side*(radius*.81+t*radius*.72),-h*.49+t*radius*.57);
      ctx.rotate(side===1 ? .67 : PI-.67);
      ctx.globalAlpha=sin(t*PI)*.86;
      const tail=ctx.createLinearGradient(-85,0,0,0);
      tail.addColorStop(0,'transparent'); tail.addColorStop(1,light?accent:'#e6ffdb');
      ctx.fillStyle=tail;
      ctx.fillRect(-85,0,85,1);
      circle(0,0,1.5,light?accent:'#fff');
    }
    const glow=ctx.createRadialGradient(0,0,radius*.99,0,0,radius*1.18);
    glow.addColorStop(0,light?'#49731250':'#baff545c');
    glow.addColorStop(.26,light?'#49731215':'#a2f84c16');
    glow.addColorStop(1,'transparent');
    ctx.globalAlpha=1;
    circle(0,0,radius*1.18,glow);
    ctx.restore();
  }

  // Build illustrative clusters around real city centers. Lights move with the land
  // through rotation, zoom and the transition from daylight to night.
  const neighborhoods = (typeof cityLights === 'undefined' ? [] : cityLights).map(([lng,lat,tier],i)=>{
    const center=point(lng,lat);
    const bearing=2*PI*noise(i+187);
    const streets=Array.from({length:[1,4,9,17,28][tier]},(_,j)=>{
      const seed=i*31+j;
      const direction=bearing+(j%3)*PI/3+(noise(seed+281)-.5)*.62;
      const distance=(noise(seed+523)*2-1)*(.51+.39*tier);
      const x=distance*cos(direction), y=distance*sin(direction);
      return point(lng+x/cos(lat*rad),lat+y);
    });
    return {center,streets,tier,phase:noise(i+314)*2*PI};
  });

  // Reuse the same soft halo for every city instead of blurring individual lights.
  const halo=document.createElement('canvas');
  halo.width=halo.height=64;
  const glowCtx=halo.getContext('2d');
  const falloff=glowCtx.createRadialGradient(32,32,0,32,32,32);
  falloff.addColorStop(0,'#feffd4');
  falloff.addColorStop(.12,'#e7ff91cf');
  falloff.addColorStop(.35,'#c1ff4c54');
  falloff.addColorStop(.68,'#a4fa4622');
  falloff.addColorStop(1,'#9aff4400');
  glowCtx.fillStyle=falloff;
  glowCtx.fillRect(0,0,64,64);

  function nightSide(radius,project,sx,syView,daylight) {
    const scale=clamp(radius/305,.5,2.4);
    const lamp=Math.max(.48,scale*.92);
    const brightness=hover ? .62 : 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,radius,0,2*PI);
    ctx.clip();
    ctx.globalCompositeOperation='screen';
    for(const city of neighborhoods) {
      const [x,y,z]=project(city.center);
      if(z<=0 || Math.abs(x)>w/2+40 || Math.abs(y)>h/2+40) continue;
      const darkness=-(x*sx+y*syView)/radius-daylight*z;
      if(darkness<=-.05) continue;
      const {tier,phase,streets}=city;
      const night=clamp((darkness+.05)/.37,0,1);
      const fade=night*night*(3-2*night)*Math.min(1,z*2.5);
      const intensity=brightness*fade*(.92+.08*sin(clock*.85+phase));
      const spread=(3.2+tier*2.85)*scale;
      ctx.globalAlpha=intensity*(.14+.072*tier);
      ctx.drawImage(halo,x-spread,y-spread,spread*2,spread*2);
      ctx.globalAlpha=intensity*(.63+tier*.087);
      ctx.fillStyle='#f6ffb7';
      const core=Math.max(.85,(.98+tier*.24)*scale);
      ctx.fillRect(x-core/2,y-core/2,core,core);
      ctx.fillStyle='#d3ff72';
      ctx.globalAlpha=intensity*.63;
      for(const street of streets) {
        const [u,v]=project(street);
        ctx.fillRect(u-lamp/2,v-lamp/2,lamp,lamp);
      }
    }
    ctx.restore();
  }

  function earth(radius,cy,sy,cp,sp,project,trace,dawn) {
    // A moving light direction with a soft terminator across the dot map.
    const sunAngle=.34+.12*cy+.16*sp;
    const sx=-cos(sunAngle), syView=-sin(sunAngle);
    const daylight=-.31+.08*cy;
    const ocean=ctx.createRadialGradient(radius*sx*.67,radius*syView*.67,0,0,0,radius*1.15);
    ocean.addColorStop(0,'#244433');
    ocean.addColorStop(.66,'#10251e');
    ocean.addColorStop(1,'#091411');
    circle(0,0,radius,ocean);
    if(dawn<1) {
      ctx.globalAlpha=1-dawn;
      circle(0,0,radius,'#040a0c');
    }
    ctx.globalAlpha=.12+.88*dawn;
    ctx.beginPath();
    grid.forEach(trace);
    ctx.strokeStyle='#9cd99b38';ctx.stroke();
    ctx.fillStyle='#c8ff5a';
    const size=clamp(radius*.007,1.3,4.5);
    const reach=Math.min(radius*.32,128);
    for(const [x,y,z] of land) {
      const depth=x*sy+z*cy;
      const facing=y*sp+depth*cp;
      if(facing<=0) continue;
      const u=x*cy-z*sy, v=depth*sp-y*cp;
      const incidence=u*sx+v*syView+daylight*facing;
      const sunlit=clamp((incidence+.18)/.42,0,1);
      const dx=u*radius,dy=v*radius;
      const boost=cursor ? Math.max(0,1-((dx-cursor.x)**2+(dy-cursor.y)**2)/(reach*reach)) : 0;
      ctx.globalAlpha=Math.min(1,(.06+.94*dawn)*(.33+.57*facing+.16*incidence)*(.48+.52*sunlit)+boost*.58);
      const side=size+boost*.85;
      ctx.fillRect(dx-side/2,dy-side/2,side,side);
    }
    ctx.globalAlpha=1;
    // Approximate the terminator with a circular arc through both poles of
    // the light axis and the projected twilight point on the middle parallel.
    const inset=-daylight/hypot(1,daylight);
    const offset=(1-inset*inset)/(2*inset);
    const cx=-sx*offset*radius, cyShadow=-syView*offset*radius;
    const distance=(offset+inset)*radius;
    const shadow=ctx.createRadialGradient(cx,cyShadow,distance-radius*.46,cx,cyShadow,distance+radius*.24);
    shadow.addColorStop(0,'#0208119c');
    shadow.addColorStop(.44,'#020b1196');
    shadow.addColorStop(.68,'#06131760');
    shadow.addColorStop(1,'#08170e00');
    circle(0,0,radius,shadow);
    nightSide(radius,project,sx,syView,daylight-1.65*(1-dawn));
    effects.aurora(project,clock,sx,syView,daylight,radius,dawn*(hover ? .5 : 1));
    ctx.globalAlpha=.12+.88*dawn;
    const rim=ctx.createRadialGradient(0,0,radius*.85,0,0,radius);
    rim.addColorStop(0,'#88ef9000');rim.addColorStop(.85,'#88ef9015');rim.addColorStop(1,'#afff754d');
    const edge=ctx.createLinearGradient(sx*radius,syView*radius,-sx*radius,-syView*radius);
    edge.addColorStop(0,'#efffc2');edge.addColorStop(.5,'#b5f67ecc');edge.addColorStop(1,'#8cef9f9c');
    ctx.lineWidth=1.25;
    circle(0,0,radius,rim,edge);
    ctx.globalAlpha=1;
  }

  function scan(radius,x,y,project,phase) {
    // Aim at the closest visible destination as the satellite crosses it.
    let target=null, distance=radius*.58;
    for(const city of cities) {
      const [cx,cy,z]=project(city.vector);
      if(z<.12) continue;
      const d=hypot(x-cx,y-cy);
      if(d<distance){ distance=d; target=[cx,cy]; }
    }
    const cycle=clock%5.6;
    const power=target ? 1-distance/(radius*.58) : cycle<2.8?sin(PI*cycle/2.8):0;
    if(power<.03) return;
    const [tx,ty]=target || [radius*.75*cos(phase),radius*.35*sin(phase+cycle)];
    const length=hypot(tx-x,ty-y);
    if(length<14) return;
    ctx.save();
    ctx.translate(tx,ty);
    ctx.globalAlpha=power;
    const spread=clamp(length*.22,10,42);
    ctx.rotate(Math.atan2(y-ty,x-tx));
    const beam=ctx.createLinearGradient(0,0,length,0);
    beam.addColorStop(0,'#c8ff5a18'); beam.addColorStop(1,'#dcff9688');
    ctx.beginPath();ctx.moveTo(length,0);ctx.lineTo(0,spread);ctx.lineTo(0,-spread);ctx.closePath();
    ctx.fillStyle=beam;ctx.fill();
    ctx.scale(.44,1);
    ctx.lineWidth=1;
    circle(0,0,spread,'#baff5412','#c8ff5ab5');
    if(target) {
      const wave=clock%1.4/1.4;
      ctx.globalAlpha=power*(1-wave);
      circle(0,0,spread+wave*40,null,'#e0ff94');
    }
    ctx.restore();
  }

  // Project a tilted orbit in two passes so Earth obscures its far side.
  function orbit(radius,front,project) {
    const a=radius*(compact.matches?1.19:1.27), b=a*.28;
    const phase=(clock*.18+2.61)%(2*PI);
    const incline=compact.matches?-.61:-.39;
    const u=a*cos(phase),v=b*sin(phase);
    const x=u*cos(incline)-v*sin(incline), y=v*cos(incline)+u*sin(incline);
    const inFront=phase<PI;
    ctx.save();
    ctx.globalAlpha*=hover ? .32 : 1;
    ctx.beginPath();
    ctx.ellipse(0,0,a,b,incline,front?0:PI,front?PI:2*PI);
    ctx.strokeStyle=light?'#54841a88':front?'#dafaa456':'#c8ff5a45';
    ctx.lineWidth=1;
    ctx.stroke();
    if(front===inFront){
      if(!hover && !paused && !reduced.matches && (front || hypot(x,y)>radius*1.04)) {
        scan(radius,x,y,project,phase);
      }
      ctx.translate(x,y);
      ctx.rotate(incline+Math.atan2(b*cos(phase),-a*sin(phase)));
      const scale=clamp(r/245,.63,1.12)*(1+.13*sin(phase));
      ctx.scale(scale,scale);
      ctx.fillStyle='#0c1610';
      ctx.strokeStyle=light?'#537f27':'#c7f987';
      ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(9,0);ctx.stroke();
      // Solar arrays roll about the satellite's long axis.
      ctx.save();
      ctx.transform(1,0,.3*cos(phase),.8+.2*cos(phase*2),0,0);
      for(const start of [-23,8]){
        ctx.fillStyle='#183229';
        ctx.fillRect(start,-5,15,10);ctx.strokeRect(start,-5,15,10);
        ctx.fillStyle='#c8ff5a94';
        ctx.fillRect(start,0,15,.8);
        for(let col=1;col<4;col++)ctx.fillRect(start+col*3.75,-5,.8,10);
      }
      ctx.restore();
      ctx.fillStyle='#223629';
      ctx.fillRect(-4,-6,8,12);
      ctx.strokeStyle='#f5ffe7';ctx.strokeRect(-4,-6,8,12);
      ctx.fillStyle='#edffca';ctx.fillRect(-4,-6,8,3);
      ctx.beginPath();ctx.arc(0,7,4,0,PI);ctx.stroke();
      circle(0,1,2,'#c8ff5a');
    }
    ctx.restore();
  }

  function packet(project,arc,t,active=false,reverse=false) {
    const tail=active?15:7;
    for(let j=tail;j>=0;j--){
      const index=t*100-j;
      if(index<0) continue;
      const k=reverse?100-index:index;
      const a=Math.floor(k),b=Math.min(100,a+1);
      const [x,y,z]=project(arc[a].map((v,n)=>v+(arc[b][n]-v)*(k-a)));
      if(z<=0) continue;
      ctx.globalAlpha=(1-j/(tail+1))*(active?1:.86);
      if(!j) {
        const size=active?13:7;
        ctx.drawImage(halo,x-size,y-size,size*2,size*2);
      }
      circle(x,y,j?(active?1.8:.94):(active?3.1:1.75),j?'#c8ff5a':'#fff');
    }
  }

  // Stagger illustrative packets out of Bangkok. The selected route gets priority.
  function routes(project,trace,reveal) {
    if (legs.size && !flight) {
      ctx.save();
      ctx.strokeStyle='#ccff78';
      ctx.lineWidth=1.35;
      ctx.shadowBlur=6;
      ctx.shadowColor='#baff5666';
      let n=0;
      for (const leg of legs.values()) {
        const latest=++n===legs.size;
        ctx.globalAlpha=reveal*(hover ? .18 : latest ? .92 : .48);
        ctx.beginPath();
        trace(leg);
        ctx.stroke();
        if (latest && !hover && !paused && !reduced.matches && reveal===1) {
          packet(project,leg,(clock/3.8)%1);
        }
      }
      ctx.restore();
    }
    arcs.forEach((arc,i)=>{
      const reverse=hover===cities[0] && !flight;
      const active=hover===cities[i+1] || reverse;
      const progress=clamp(reveal*1.4-i*.1,0,1);
      if(!progress) return;
      if(legs.size && !active) return;
      ctx.save();
      ctx.lineWidth=active?1.55:.95;
      ctx.strokeStyle=active?'#c8ff5a':hover?'#edffdd30':'#e3ffd277';
      ctx.beginPath();
      trace(progress<1?arc.slice(0,1+Math.floor(progress*100)):arc);
      ctx.stroke();
      if(progress===1 && (!hover || active) && (!paused || flight) && !reduced.matches){
        const t=flight ? flight.progress : active
          ? Math.min(1,(clock-routeStart)%1.9/1.48)
          : (clock/(2.9+i*.41)+i*.37)%1;
        packet(project,arc,t,active,reverse);
      }
      ctx.restore();
    });
  }

  function draw() {
    if (!w || !h || home.hidden || atlas.hidden) return;
    const radius=r*zoom*magnification;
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
    const daylight=smooth((intro-.12)/.56);
    const instruments=smooth((intro-.46)/.36);
    const reveal=smooth((intro-.51)/.4);
    const expanded=space || !!cursor || hover || drag;
    sky(radius);
    if(instruments>0) {
      ctx.save();
      ctx.globalAlpha=instruments;
      orbit(radius,false,project);
      effects.dial(radius,yaw,accent,muted,expanded,instruments*(flight ? .28 : 1));
      ctx.restore();
    }
    earth(radius,cy,sy,cp,sp,project,trace,daylight);
    const sunAngle=3.76+.19*pointer.y+.09*pointer.x+.075*cy;
    const sunrise=smooth((intro-.11)/.34);
    const strength=sunrise*(.84+.6*(1-smooth((intro-.54)/.36)));
    effects.sunrise(radius,sunAngle,strength*(hover ? .5 : 1),light);
    if (instruments>0) {
      ctx.globalAlpha=instruments;
      orbit(radius,true,project);
      ctx.globalAlpha=1;
    }
    if(!entering) effects.surface(radius,cursor,ripple,clock,grid,trace);
    routes(project,trace,reveal);
    ctx.globalAlpha=instruments;
    ctx.lineWidth=1;
    if(hover && !flight && !space) connectCity(radius,project);
    const labels=[];
    for(const city of cities){
      const [x,y,z]=project(city.vector);
      city.x=x+w/2;city.y=y+h/2;city.visible=z>.025;
      city.label=null;
      if(!city.visible) continue;
      const active=city===hover;
      if(active && !flight) {
        ctx.lineWidth=1.45;
        ctx.strokeStyle='#c8ff5a';
        for(let i=0;i<4;i++) {
          const start=i*PI/2+clock*.32;
          ctx.beginPath();ctx.arc(x,y,20,start,start+.63);ctx.stroke();
        }
        ctx.lineWidth=1;
      }
      const visited=portfolioVisit.visited.has(city.id);
      if(visited && !active) {
        ctx.save();
        ctx.shadowBlur=9; ctx.shadowColor='#c8ff5a';
        ctx.strokeStyle='#c8ff5aa6';
        ctx.beginPath(); ctx.arc(x,y,13,0,PI*2); ctx.stroke();
        ctx.restore();
      }
      const color=active || visited?'#c8ff5a':'#fff';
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
      const approach=smooth((flight.progress-.65)/.35);
      ctx.save();
      ctx.globalAlpha=approach*.52;
      ctx.strokeStyle='#cdff91';
      ctx.beginPath();
      for(let i=0;i<64;i++) {
        const a=i*2.4, d=(.12+((i*.618+approach*.75)%1)*.68)*Math.min(w,h);
        ctx.moveTo(d*cos(a),d*sin(a));
        ctx.lineTo(d*(1+.2*approach)*cos(a),d*(1+.2*approach)*sin(a));
      }
      ctx.stroke();
      ctx.restore();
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
    ctx.restore();
    const info = hover ? hover.name+' / '+coords(hover.lng,hover.lat) : coords(angle(yaw),pitch);
    if(readout.textContent!==info) readout.textContent=info;
  }
  function highlight(city,fromMenu=false) {
    if(flight || hover===city) return;
    hover?.link.classList.remove('active');
    hover=city;
    if(city) { velocity=null; cursor=null; }
    routeStart=clock;
    preview(city);
    framing=null;
    // Frame the midpoint when an endpoint is hidden behind the horizon.
    // Only move for menu previews, never move a pin out from under the pointer.
    if(city && fromMenu && entering) finishIntro();
    if(city && fromMenu && !paused && !reduced.matches && (!city.visible || !cities[0].visible)){
      const [x,y,z]=city.vector.map((v,i)=>v+cities[0].vector[i]);
      framing={from:yaw,lat:pitch,turn:angle(Math.atan2(x,z)/rad-yaw),to:Math.atan2(y,hypot(x,z))/rad};
    }
    city?.link.classList.add('active');
    draw();
  }
  function cancelFlight() {
    if(!flight) return;
    ripple=null;
    zoom=1;
    flight=null;
    map.classList.remove('flying');
    highlight(null);
  }
  function arrive(city) {
    city.target.click();
    if(space) spaceMode(false,false);
    cancelFlight();
  }
  function fly(city) {
    if(flight) return;
    finishIntro();
    if(reduced.matches) { arrive(city); return; }
    const bounds=canvas.getBoundingClientRect();
    if (!space && (bounds.top < 65 || bounds.bottom > innerHeight)) canvas.scrollIntoView({block:'center',behavior:'instant'});
    highlight(city);
    departure(city);
    flight={city,start:performance.now(),from:yaw,lat:pitch,turn:angle(city.lng-yaw),progress:0};
    strip.style.setProperty('--distance','0%');
    map.classList.add('flying');
    sync();
  }
  function tick(now) {
    if(now-last >= (flight?14:32)) {
      const dt=Math.min(60,now-last)/1000;
      last=now;
      if(flight) {
        const {city,start,from,lat,turn}=flight;
        const progress=clamp((now-start)/1010,0,1);
        flight.progress=progress;
        strip.style.setProperty('--distance',progress*100+'%');
        const t=Math.min(1,progress*1.32);
        const ease=t*t*(3-2*t);
        yaw=from+turn*ease;
        pitch=lat+(city.lat-lat)*ease;
        zoom=1+3.35*progress**5;
        if(progress===1) {
          arrive(city);
          return;
        }
      } else {
        pointer.x+=(pointer.tx-pointer.x)*.12;
        pointer.y+=(pointer.ty-pointer.y)*.12;
        if(entering) {
          if(!introStart) introStart=now;
          intro=clamp((now-introStart)/1800,0,1);
          const turn=smooth(intro/.8);
          yaw=72+28.5*turn;
          pitch=22-8.25*turn;
          zoom=1+.54*(1-smooth((intro-.09)/.69));
          if(intro===1) finishIntro();
        } else if(velocity && !drag && !hover) {
          yaw=angle(yaw+velocity.x*dt);
          pitch=clamp(pitch+velocity.y*dt,-78,78);
          const friction=Math.exp(-5.4*dt);
          velocity.x*=friction; velocity.y*=friction;
          if(hypot(velocity.x,velocity.y)<.45) velocity=null;
        } else if(framing && !drag) {
          const t=clamp((clock-routeStart-.2)/.94,0,1);
          const ease=t*t*(3-2*t);
          yaw=framing.from+framing.turn*ease;
          pitch=framing.lat+(framing.to-framing.lat)*ease;
          if(t===1) framing=null;
        } else if(!drag && !hover && now>idleUntil) yaw=angle(yaw+dt*1.65);
        clock+=dt;
        if(ripple && clock-ripple.start>.82) ripple=null;
      }
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const shown=!home.hidden&&!atlas.hidden&&!document.hidden&&!document.querySelector('dialog[open]');
    if(home.hidden && space) spaceMode(false,false);
    if(!shown || paused) { finishIntro(); framing=null; velocity=null; ripple=null; cursor=null; }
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
  // Use the native fullscreen API where available, with an in-page fallback.
  const toggle=document.getElementById('space-toggle');
  const plus=document.getElementById('atlas-plus');
  const minus=document.getElementById('atlas-minus');
  const contacts=new Map();
  let pinch=null;
  function zoomTo(value) {
    magnification=clamp(value,.75,3.5);
    minus.disabled=magnification<=.75;
    plus.disabled=magnification>=3.5;
    cursor=null;
    ripple=null;
    draw();
  }
  function spaceMode(open,restoreFocus=true) {
    if(space===open || (open && flight)) return;
    finishIntro();
    cancelFlight();
    highlight(null);
    space=open;
    velocity=drag=pinch=null;
    contacts.clear();
    atlas.classList.toggle('space',open);
    toggle.setAttribute('aria-pressed',String(open));
    toggle.setAttribute('aria-label',open?'Exit Space Mode':'Enter Space Mode');
    toggle.title=open?'Exit Space Mode (Esc)':'Space Mode (G)';
    if(open) {
      if(document.fullscreenEnabled && !document.fullscreenElement) {
        atlas.requestFullscreen().then(()=>{
          if(!space && document.fullscreenElement===atlas) document.exitFullscreen();
        }).catch(()=>{}); // The same controls work in the viewport fallback.
      }
      canvas.focus({preventScroll:true});
    } else {
      if(document.fullscreenElement===atlas) document.exitFullscreen().catch(()=>{});
      if(restoreFocus && !home.hidden) toggle.focus({preventScroll:true});
    }
    resize();
    zoomTo(1);
    sync();
  }
  toggle.onclick=()=>spaceMode(!space);
  document.addEventListener('fullscreenchange',()=>{
    if(space && document.fullscreenElement!==atlas) spaceMode(false);
  });
  plus.onclick=()=>zoomTo(magnification*1.25);
  minus.onclick=()=>zoomTo(magnification/1.25);
  canvas.addEventListener('wheel',e=>{
    if(!space || flight || e.ctrlKey) return;
    e.preventDefault();
    zoomTo(magnification*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-180,180)*.002));
  },{passive:false});
  function distance() {
    const [a,b]=contacts.values();
    return hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  function localPosition(event) {
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left-w/2,y=event.clientY-rect.top-h/2;
    return hypot(x,y)<=r*magnification ? {x,y} : null;
  }
  canvas.onpointerdown=e=>{
    if(flight || e.button!==0) return;
    finishIntro();
    velocity=null;
    canvas.setPointerCapture(e.pointerId);
    if(space && e.pointerType==='touch') {
      contacts.set(e.pointerId,e);
      if(contacts.size>=2) {
        highlight(null);
        drag=null;
        pinch={start:Math.max(1,distance()),zoom:magnification};
        return;
      }
    }
    if(drag) return;
    if(e.pointerType==='touch') highlight(hit(e.clientX,e.clientY));
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,moved:false};
  };
  canvas.onpointermove=e=>{
    if(flight) return;
    if(contacts.has(e.pointerId)) contacts.set(e.pointerId,e);
    if(pinch) {
      if(contacts.size>=2) zoomTo(pinch.zoom*distance()/pinch.start);
      return;
    }
    if(!drag){
      const city=hit(e.clientX,e.clientY);
      canvas.style.cursor=city?'pointer':'';
      cursor=!paused && !reduced.matches && !city && e.pointerType==='mouse' ? localPosition(e) : null;
      highlight(city);
      return;
    }
    if(drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && hypot(dx,dy)<5) return;
    drag.moved=true;
    cursor=null;
    highlight(null);
    const sensitivity=65/(r*magnification);
    const dt=Math.max(12,e.timeStamp-drag.time)/1000;
    yaw=angle(yaw-dx*sensitivity);
    pitch=clamp(pitch+dy*sensitivity,-78,78);
    drag.vx=clamp(-dx*sensitivity/dt,-175,175);
    drag.vy=clamp(dy*sensitivity/dt,-110,110);
    drag.time=e.timeStamp;
    drag.x=e.clientX; drag.y=e.clientY;
    idleUntil=performance.now()+2500;
    if(paused) draw();
  };
  function release(e) {
    contacts.delete(e.pointerId);
    if(!contacts.size) pinch=null;
    if(drag?.id===e.pointerId) drag=null;
  }
  canvas.onpointerup=e=>{
    if(drag?.id===e.pointerId){
      const moving=drag.moved;
      if(moving && !paused && !reduced.matches && e.timeStamp-drag.time<90) {
        velocity={x:drag.vx,y:drag.vy};
      }
      if(!moving) {
        const city=hit(e.clientX,e.clientY);
        const pos=localPosition(e);
        if(pos && !paused && !reduced.matches) ripple={...pos,start:clock};
        if(city) fly(city);
      }
    }
    release(e);
  };
  canvas.onpointercancel=e=>{ release(e); highlight(null); };
  canvas.onlostpointercapture=release;
  canvas.onpointerleave=()=>{cursor=null;highlight(null);};
  canvas.onkeydown=e=>{
    const step={ArrowRight:12,ArrowLeft:-12,ArrowUp:10,ArrowDown:-10}[e.key];
    if(!step || flight) return;
    finishIntro();
    velocity=null;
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
    velocity=null;
    highlight(null);
    zoomTo(1);
    sync();
  }
  document.getElementById('atlas-reset').onclick=reset;
  pause.onclick=()=>{paused=!paused;sync();};
  reduced.addEventListener('change',()=>{paused=reduced.matches;cancelFlight();sync();});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        home.hidden || atlas.hidden || document.querySelector('dialog[open]') ||
        e.target.isContentEditable || e.target.matches('textarea,input,select')) return;
    if(e.key.toLowerCase()==='g' && !e.repeat) {
      e.preventDefault();
      spaceMode(!space);
    } else if(e.key==='Escape'){
      if(flight){cancelFlight();sync();}
      else if(space) spaceMode(false);
      else if(entering){finishIntro();draw();}
      else if(hover) highlight(null);
    } else if(space && !flight) {
      if(/^[1-6]$/.test(e.key)) fly(cities[Number(e.key)-1]);
      else if(e.key==='+' || e.key==='=') plus.click();
      else if(e.key==='-') minus.click();
      else if(e.key==='0') reset();
      else if(e.key==='Tab' && document.fullscreenElement!==atlas) {
        if(e.shiftKey && document.activeElement===canvas) {e.preventDefault();toggle.focus();}
        else if(!e.shiftKey && document.activeElement===toggle) {e.preventDefault();canvas.focus();}
      }
    }
  });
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
