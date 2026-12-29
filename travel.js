// Share the same coordinates and coastline samples as the landing globe.
function attachTravel(curtain,cities,coords) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {land,grid} = globeGeometry;
  const {sin,cos,PI,hypot,atan2} = Math;
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => clamp(x)**2*(3-2*clamp(x));
  const byId = id => cities.find(c => c.id === id);
  let frame;
  curtain.prepend(canvas);
  curtain.stopTrip = () => {
    cancelAnimationFrame(frame);
    curtain.classList.remove('travelling');
  };
  curtain.trip = (start,end) => {
    const from = byId(start), to = byId(end);
    if (!from || !to || from === to) return;
    return sweep => {
      curtain.classList.add('travelling');
      curtain.querySelector('small').textContent = from.code+'   →   '+to.code+'  /  '+to.name;
      curtain.querySelector('span').textContent = coords(to.lng,to.lat);
      const w=innerWidth,h=innerHeight, dpr=Math.min(devicePixelRatio,1.6);
      canvas.width=w*dpr;
      canvas.height=h*dpr;
      const compact=w<780;
      const cx=compact?w*.5:w*.71, cy=compact?h*.32:h*.5;
      const size=Math.min(w*(compact?.37:.237),h*(compact?.255:.39));
      // Spherical interpolation keeps the flight on the short arc across the date line.
      const a=from.vector,b=to.vector;
      const distance=Math.acos(Math.max(-1,Math.min(1,a.reduce((n,v,i)=>n+v*b[i],0))));
      function along(t,lift=0) {
        const k=(1+lift*sin(PI*t))/sin(distance);
        return a.map((v,i)=>(v*sin((1-t)*distance)+b[i]*sin(t*distance))*k);
      }
      const path=Array.from({length:101},(_,i)=>along(i/100,.095));
      function draw() {
        const time=clamp(sweep.currentTime/sweep.effect.getTiming().duration);
        const t=smooth((time-.10)/.68);
        const view=along(.72*smooth(time/.81)+.28*t);
        const lon=atan2(view[0],view[2]),lat=atan2(view[1],hypot(view[0],view[2]));
        const cl=cos(lon),sl=sin(lon),cp=cos(lat),sp=sin(lat);
        const zoom=smooth((time-.62)/.38);
        const r=size*(1+zoom**2*3.4-.13*sin(t*PI));
        const project=([x,y,z])=>{
          const depth=x*sl+z*cl;
          return [(x*cl-z*sl)*r,(depth*sp-y*cp)*r,y*sp+depth*cp];
        };
        ctx.setTransform(dpr,0,0,dpr,0,0);
        ctx.clearRect(0,0,w,h);
        ctx.translate(cx,cy);
        const halo=ctx.createRadialGradient(0,0,0,0,0,r*1.32);
        halo.addColorStop(0,'#19271e'); halo.addColorStop(.72,'#0c1813');
        halo.addColorStop(.758,'#648b46'); halo.addColorStop(.768,'#264621');
        halo.addColorStop(1,'#0a180900');
        ctx.fillStyle=halo;
        ctx.fillRect(-cx,-cy,w,h);
        function line(points) {
          let pen=false;
          for(const p of points) {
            const [x,y,z]=project(p);
            if(z>0) pen ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
            pen=z>0;
          }
        }
        ctx.strokeStyle='#b7e98c30';ctx.lineWidth=.8;
        ctx.beginPath();grid.forEach(line);ctx.stroke();
        ctx.fillStyle='#bded80';
        const dot=Math.max(1.15,r*.007);
        for(const item of land) {
          const [x,y,z]=project(item);
          if(z<=0) continue;
          ctx.globalAlpha=.2+z*.5;
          ctx.fillRect(x-dot/2,y-dot/2,dot,dot);
        }
        ctx.globalAlpha=1;
        ctx.strokeStyle='#eaffcc70';ctx.setLineDash([3,5]);
        ctx.beginPath();line(path);ctx.stroke();ctx.setLineDash([]);
        ctx.strokeStyle='#c8ff5a';ctx.lineWidth=2;
        ctx.shadowBlur=11;ctx.shadowColor='#c8ff5a';
        ctx.beginPath();line(path.slice(0,1+Math.round(100*t)));ctx.stroke();
        for(const point of [a,b,along(t,.095)]) {
          const [x,y,z]=project(point);
          if(z<=0) continue;
          ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,3.5,0,2*PI);ctx.fill();
          ctx.beginPath();ctx.arc(x,y,point===b?11+10*(1-t):7,0,2*PI);ctx.stroke();
        }
        ctx.shadowBlur=0;
        if(time<1) frame=requestAnimationFrame(draw);
      }
      draw();
      sweep.onfinish=curtain.stopTrip;
    };
  };
}
