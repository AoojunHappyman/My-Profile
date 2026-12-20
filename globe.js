// Orthographic projection. The animated arcs are illustrative, not live connections.
const globeGeometry = (() => {
  const {sin, cos, PI} = Math;
  const rad = PI / 180;
  const point = (lng, lat) => [sin(lng*rad)*cos(lat*rad), sin(lat*rad), cos(lng*rad)*cos(lat*rad)];
  const land = [];
  landBands.forEach(([count, ...spans], row) => {
    for (let i = 0; i < spans.length; i += 2) {
      for (let j = spans[i]; j < spans[i+1]; j++) {
        land.push(point((j+.5)*360/count-180, row*1.5-89.25));
      }
    }
  });
  const grid = [];
  for (let x=-180; x<180; x+=15) grid.push(Array.from({length:91}, (_,i)=>point(x,i*2-90)));
  for (let y=-75; y<=75; y+=15) grid.push(Array.from({length:181}, (_,i)=>point(i*2,y)));

  return {land, grid, point};
})();

function createGlobe(canvas, ctx, redraw) {
  const {land, grid, point} = globeGeometry;
  const {sin, cos, PI} = Math;
  const rad = PI / 180;
  const bangkok = point(100.5,13.75);
  const paths = [[139.7,35.7],[151.2,-33.9],[55.3,25.2],[28.98,41],[103.8,1.35]].map(coords => {
    const end = point(...coords);
    return Array.from({length:81}, (_,i) => {
      const t = i/80;
      const p = bangkok.map((a,j)=>a*(1-t)+end[j]*t);
      const scale = (1+.14*sin(PI*t))/Math.hypot(...p);
      return p.map(value=>value*scale);
    });
  });
  let yaw, pitch, drag, phase;
  function reset() {
    yaw = 82;
    pitch = 22;
    phase = 0;
    drag = null;
  }
  reset();
  function move(dx,dy) {
    yaw -= dx;
    pitch = Math.max(-76,Math.min(76,pitch+dy));
    redraw();
  }
  canvas.addEventListener('pointerdown', e => {
    if (canvas.tabIndex !== 0 || e.button !== 0 || drag) return;
    drag = e;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.pointerId !== e.pointerId) return;
    const scale = 165 / canvas.clientWidth;
    move((e.clientX-drag.clientX)*scale, (e.clientY-drag.clientY)*scale);
    drag = e;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    const step = {ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
    if (!step || canvas.tabIndex !== 0) return;
    e.preventDefault();
    move(...step);
  });
  function draw(dt) {
    if (!drag) phase += dt*.001;
    const y = (yaw+9*sin(phase*.37))*rad;
    const p = pitch*rad;
    const cy=cos(y), sy=sin(y), cp=cos(p), sp=sin(p);
    const r = Math.min(canvas.width*.404, canvas.height*.436);
    ctx.save();
    ctx.translate(canvas.width/2,canvas.height*.51);
    ctx.scale(r,r);
    function project([x,y,z]) {
      const d=x*sy+z*cy;
      return [x*cy-z*sy, d*sp-y*cp, y*sp+d*cp];
    }
    function dot(x,y,size) {
      ctx.beginPath();
      ctx.arc(x,y,size,0,PI*2);
      ctx.fill();
    }
    function trace(points) {
      let pen = false;
      for (const pt of points) {
        const [x,y,z]=project(pt);
        if (z>0) {
          if (pen) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        }
        pen=z>0;
      }
    }
    ctx.fillStyle='#101a16';
    dot(0,0,1);
    ctx.lineWidth=.004;
    ctx.strokeStyle='#bdfa6a99';
    ctx.stroke();
    ctx.beginPath();
    grid.forEach(trace);
    ctx.strokeStyle='#83cb853b';
    ctx.stroke();
    ctx.fillStyle='#c8ff5a';
    for (const [x,y,z] of land) {
      const d=x*sy+z*cy;
      const depth=y*sp+d*cp;
      if (depth<0) continue;
      ctx.globalAlpha=.33+depth*.58;
      ctx.fillRect(x*cy-z*sy-.007,d*sp-y*cp-.007,.014,.014);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='#efffe88c';
    ctx.lineWidth=.005;
    paths.forEach((path,index)=>{
      ctx.beginPath();
      trace(path);
      ctx.stroke();
      const [x,y,z]=project(path[Math.floor((phase*.35+index*.23)%1*80)]);
      ctx.fillStyle='#fff';
      if(z>0) dot(x,y,.016);
    });
    const [bx,by,bz]=project(bangkok);
    if (bz>0) {
      ctx.fillStyle='#101314';
      dot(bx,by,.044);
      ctx.fillStyle='#fff';
      dot(bx,by,.024);
      ctx.strokeStyle='#fff';
      ctx.beginPath();
      ctx.arc(bx,by,.058+.014*sin(phase*3),0,PI*2);
      ctx.stroke();
      const side = bx>.55 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(bx+.04*side,by-.04);
      ctx.lineTo(bx+.18*side,by-.24);
      ctx.lineTo(bx+.35*side,by-.24);
      ctx.stroke();
      ctx.fillStyle='#c8ff5a';
      const lx=bx+(side>0?.16:-.43);
      ctx.fillRect(lx,by-.32,.27,.145);
      ctx.fillStyle='#101314';
      ctx.font='bold 0.108px monospace';
      ctx.fillText('BKK',lx+.035,by-.21);
    }
    ctx.restore();
  }
  return {draw,reset};
}
