// Screen-space effects share the globe's projection and clock. No extra render loop.
function createOrbitEffects(ctx) {
  const {cos,sin,PI}=Math;
  const tau=PI*2;
  const clamp=n=>Math.max(0,Math.min(1,n));

  // A single light at the limb, with a broad corona and a narrow diffraction spike.
  function sunrise(radius,angle,strength,light) {
    if(strength<=0) return;
    const x=radius*cos(angle), y=radius*sin(angle);
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=strength*(light ? .7 : 1);
    const width=Math.min(radius*.48,220);
    const glow=ctx.createRadialGradient(0,0,0,0,0,width);
    for(const [p,c] of [[0,'#fff'],[.025,'#ffffec'],[.07,'#edffbded'],[.15,'#d8ff7a96'],[.4,'#bdff493d'],[1,'#bfff4500']]) glow.addColorStop(p,c);
    ctx.fillStyle=glow;
    ctx.fillRect(-width,-width,width*2,width*2);
    const ray=ctx.createLinearGradient(-width,0,width,0);
    ray.addColorStop(0,'#cdff8000');
    ray.addColorStop(.5,'#ffffff');
    ray.addColorStop(1,'#cdff8000');
    ctx.fillStyle=ray;
    for(const [turn,length] of [[0,1.12],[.95,.24],[-.94,.24],[1.57,.36]]) {
      ctx.save();
      ctx.rotate(turn);
      ctx.scale(length,length);
      ctx.beginPath();
      ctx.moveTo(-width,0);ctx.lineTo(0,-1.7);ctx.lineTo(width,0);ctx.lineTo(0,1.7);
      ctx.fill();
      ctx.restore();
    }
    ctx.rotate(angle);
    for(const [d,s,alpha] of [[.22,.024,.21],[.31,.01,.23],[.59,.044,.09],[1.54,.064,.045]]) {
      ctx.fillStyle='rgba(209,255,126,'+alpha+')';
      ctx.beginPath();
      ctx.arc(-radius*d,0,radius*s,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }

  // Project ribbons rising above the night side of the northern polar cap.
  function aurora(project,clock,sx,sy,daylight,radius,opacity) {
    if(opacity<=0) return;
    ctx.save();
    const time=clock*.32;
    ctx.lineWidth=Math.max(1.15,radius*.007);
    ctx.lineCap='round';
    for(let i=0;i<540;i++){
      const lon=i*tau/540;
      const fold=sin(6*lon+time)+.52*sin(13*lon-time)+.22*sin(25*lon+time*2);
      const lat=1.06+.077*fold+.03*sin(3*lon+time);
      const [x,y,z]=project([sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat)]);
      if(z<.015) continue;
      const night=clamp((-(x*sx+y*sy)/radius-daylight*z)*3.4);
      if(!night) continue;
      const strength=night*clamp(z*5)*opacity*(.83+.17*cos(16*lon-time));
      const height=.046+.044*(1+sin(lon*5+time))+.015*sin(i*2.31+time);
      const dx=x*height,dy=y*height;
      const veil=ctx.createLinearGradient(x,y,x+dx,y+dy);
      veil.addColorStop(0,'#a3ff88aa');
      veil.addColorStop(.22,'#56ff9980');
      veil.addColorStop(.63,'#33de9b36');
      veil.addColorStop(1,'#32dcc200');
      ctx.globalAlpha=strength*.66;
      ctx.strokeStyle=veil;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
    }
    ctx.restore();
  }

  function dial(radius,yaw,accent,muted,expanded,opacity) {
    if(opacity<=0) return;
    ctx.save();
    ctx.lineWidth=.8;
    const tilt=yaw*PI/180;
    const ring=radius*1.044;
    ctx.globalAlpha=.3*opacity;
    ctx.strokeStyle=muted;
    ctx.beginPath();
    ctx.arc(0,0,ring,0,tau);
    for(let i=0;i<180;i++){
      const a=i*tau/180-tilt;
      const size=i%15===0?9:i%5===0?5:2;
      ctx.moveTo((ring+2)*cos(a),(ring+2)*sin(a));
      ctx.lineTo((ring+size+2)*cos(a),(ring+size+2)*sin(a));
    }
    ctx.stroke();
    ctx.strokeStyle=accent;
    ctx.fillStyle=accent;
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.font=radius<200?'9px Consolas,monospace':'11px Consolas,monospace';
    for(let i=0;i<4;i++) {
      const a=(i-1)*PI/2;
      const reach=ring+Math.min(14,radius*.047);
      ctx.globalAlpha=opacity*(expanded ? .83 : .32);
      ctx.beginPath();
      ctx.arc(0,0,reach,a-.35,a-.055);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,0,reach,a+.055,a+.35);
      ctx.stroke();
      if(expanded && radius>=150){
        ctx.fillText(String(i*90).padStart(3,'0')+'°',cos(a)*reach,sin(a)*reach);
      }
    }
    ctx.restore();
  }

  function surface(radius,cursor,ripple,clock,grid,trace) {
    if(!cursor && !ripple) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,radius,0,tau);
    ctx.clip();
    if(cursor) {
      const {x,y}=cursor;
      const reach=Math.min(radius*.32,128);
      const beam=ctx.createRadialGradient(x,y,0,x,y,reach);
      beam.addColorStop(0,'#d6ff96a8');beam.addColorStop(1,'#d6ff9600');
      ctx.beginPath();
      grid.forEach(trace);
      ctx.strokeStyle=beam;ctx.lineWidth=1.15;
      ctx.stroke();
      ctx.globalAlpha=.18;
      ctx.fillStyle=beam;
      ctx.fillRect(x-reach,y-reach,2*reach,2*reach);
    }
    if(ripple){
      const t=clamp((clock-ripple.start)/.82);
      ctx.strokeStyle='#dfff9c';
      for(const delay of [0,.16]){
        if(t<delay) continue;
        ctx.globalAlpha=(1-t)**2;
        ctx.lineWidth=1.6-t;
        ctx.beginPath();ctx.arc(ripple.x,ripple.y,(t-delay)*radius*.42,0,tau);ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {sunrise,aurora,dial,surface};
}
