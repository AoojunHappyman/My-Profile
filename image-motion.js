// A temporary copy travels across the dialog boundary. Keep the real image
// and its zoom controls independent of the animation.
function linkImageMotion(dialog, image, source, animateOpen = true) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let ghost, departure, pending, onLoad;
  function stop() {
    cancelAnimationFrame(pending);
    if (onLoad) image.removeEventListener('load',onLoad);
    ghost?.remove();
    ghost=null;
  }
  function move(element, host, from, to) {
    if (reduced.matches || !from?.width || !from.height || !to?.width || !to.height ||
        from.bottom < 0 || from.top > innerHeight || to.bottom < 0 || to.top > innerHeight) return;
    const copy = element.cloneNode();
    copy.removeAttribute('id');
    copy.className='image-flight';
    copy.alt='';
    copy.loading='eager';
    Object.assign(copy.style,{
      position:'fixed', left:from.x+'px', top:from.y+'px', width:from.width+'px',height:from.height+'px',
      margin:0,maxWidth:'none',maxHeight:'none',transformOrigin:'top left',pointerEvents:'none',
      objectFit:'contain',zIndex:1200
    });
    host.append(copy);
    ghost=copy;
    const end='translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px) scale('+(to.width/from.width)+','+(to.height/from.height)+')';
    const trip=copy.animate([
      {transform:'none',opacity:1},
      {transform:end,opacity:0}
    ],{duration:410,easing:'cubic-bezier(.25,.65,.23,1)'});
    trip.onfinish=()=>copy.remove();
  }
  dialog.addEventListener('beforetoggle', event=>{
    stop();
    if (reduced.matches) return;
    if (event.newState==='closed') {
      departure=image.getBoundingClientRect();
    } else if (animateOpen) {
      const origin=source();
      const from=origin?.getBoundingClientRect();
      onLoad=()=>{ pending=requestAnimationFrame(()=>{
        if (!dialog.open || !from?.width) return;
        const to=image.getBoundingClientRect();
        if (!to.width || !to.height) return;
        move(origin,dialog,from,to);
        image.animate([{opacity:0,transform:'scale(.93)'},{opacity:1,transform:'none'}],
          {delay:90,duration:310,easing:'ease-out',fill:'backwards'});
      }); };
      if (image.complete) onLoad();
      else image.addEventListener('load',onLoad,{once:true});
    }
  });
  dialog.addEventListener('close',()=>{
    if (!departure || dialog.open) return;
    const from=departure;
    departure=null;
    pending=requestAnimationFrame(()=>{
      const origin=source();
      if (origin && !dialog.open) move(image,document.body,from,origin.getBoundingClientRect());
    });
  });
}
