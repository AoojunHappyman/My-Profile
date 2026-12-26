(() => {
  const layer = document.querySelector('.atmosphere');
  const glow = layer.firstElementChild;
  const canvas = layer.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Reuse one small grain tile, independent of viewport resolution.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const grain = tile.getContext('2d');
  const pixels = grain.createImageData(128,128);
  for (let i=0; i<pixels.data.length; i+=4) {
    pixels.data.fill(Math.random()*255,i,i+3);
    pixels.data[i+3] = 255;
  }
  grain.putImageData(pixels,0,0);
  layer.style.setProperty('--grain','url('+tile.toDataURL()+')');

  const interactive = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  const stars = Array.from({length:135},()=>[Math.random(),Math.random(),Math.random()]);
  let x,y,tx,ty,frame;
  function draw() {
    frame = 0;
    x += (tx-x)*.095;
    y += (ty-y)*.095;
    glow.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = document.body.classList.contains('light') ? '#365900' : '#d6fda1';
    for (const [u,v,size] of stars) {
      const px=u*canvas.width, py=v*canvas.height;
      const influence=Math.max(0,1-Math.hypot(x-px,y-py)/220);
      ctx.globalAlpha=.09+size*.2+influence*.32;
      ctx.fillRect(px+(px-x)*influence*.08,py+(py-y)*influence*.08,1+size,1+size);
    }
    if (Math.abs(tx-x)+Math.abs(ty-y)>.6) frame=requestAnimationFrame(draw);
  }
  function reset() {
    cancelAnimationFrame(frame);
    canvas.width=innerWidth;
    canvas.height=innerHeight;
    x=tx=innerWidth*.7;
    y=ty=innerHeight*.3;
    draw();
  }
  function follow(event) {
    if (!interactive.matches || event.pointerType!=='mouse') return;
    tx=event.clientX;
    ty=event.clientY;
    if (!frame) frame=requestAnimationFrame(draw);
  }
  window.addEventListener('pointermove',follow,{passive:true});
  window.addEventListener('resize',reset);
  interactive.addEventListener('change',reset);
  new MutationObserver(reset).observe(document.body,{attributes:true,attributeFilter:['class']});
  reset();
})();
