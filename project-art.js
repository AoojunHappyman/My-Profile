// Decorative linework only. No measurements, axes or live traffic data.
(() => {
  const series = (count, draw) => Array.from({length:count}, (_, i) => draw(i)).join('');
  const repeatLine = d => '<path d="' + d + '"/><path class="art-trace" d="' + d + '"/>';
  const art = {
    evolvia() {
      const strand = sign => 'M0 0' + series(6, i => {
        const y = sign * (i % 2 ? -24 : 24);
        return ` q50 ${2*y} 100 0`;
      });
      const rungs = series(60, i => {
        const x = i * 10 + 5;
        const t = (x % 100) / 100;
        const y = 96 * t * (1 - t);
        return `<path d="M${x} ${-y} V${y}"/>`;
      });
      const helix = '<g opacity=".45">' + rungs + '</g>' + repeatLine(strand(1)) +
        '<path d="' + strand(-1) + '"/>' +
        series(6, i => `<circle cx="${50+i*100}" cy="${i%2 ? -24 : 24}" r="2.7" fill="currentColor"/>`);
      return '<g transform="translate(0 31) scale(1 .72)">' + helix + '</g>' +
        '<g transform="translate(600 472) rotate(180) scale(1 .72)">' + helix + '</g>';
    },
    traffic() {
      const line = 'M-5 59 45 27 82 44 147 17 180 36 246 24 282 51 340 33 381 47 438 16 495 39 552 25 610 48';
      return repeatLine(line) +
        '<g transform="rotate(180 300 250)">' + repeatLine(line) + '</g>' +
        series(4,i=>'<circle cx="' + [147,282,438,552][i] + '" cy="' + [17,51,16,25][i] + '" r="3" fill="currentColor"/>');
    },
    geo() {
      // Nested contours around the two exposed corners.
      const contours = series(11,i => `<path d="M-18 ${16+i*14} C48 ${60+i*16} 86 ${-106+i*13} 185 ${-44+i*11} S316 ${67+i*9} 395 ${-6+i*12} S524 ${-18+i*13} 630 ${36+i*15}"/>`);
      return '<g class="art-contour">' + contours + '</g><g transform="rotate(180 300 250)">' + contours + '</g>';
    },
    expense() {
      return series(48,i=>{
        const height = Math.round(10 + 28 * Math.sin(i * .31) ** 2 + 20 * Math.cos(i * 1.68) ** 2);
        const x = 7 + i*12.3;
        return `<path class="art-column" style="--delay:-${(i%11)*.31}s" d="M${x} 0v${height} M${600-x} 500v-${height}"/>`;
      });
    },
    wellness() {
      const waves = series(6,i=>`<path d="M-55 ${28+i*4} Q40 ${-30+i*12} 126 ${32+i*4} T305 ${32+i*4} T484 ${32+i*4} T663 ${32+i*4}"/>`);
      return '<g class="art-breathe">' + waves + '</g><g transform="rotate(180 300 250)"><g class="art-breathe">' + waves + '</g></g>';
    },
    fashion() {
      const code = series(77,i=>`<path stroke-width="${[2,4,1,2,5,2,1][i%7]}" d="M${i*7.8+4} 12v${i%8 ? 33 : 42}"/>`);
      return code + '<g transform="rotate(180 300 250)">' + code + '</g><path class="art-scan" stroke-width="2" d="M0 4V496"/>';
    },
    condo() {
      const towers = series(14,i=>{
        const y = [448,466,431,454,441,469,427][i%7];
        return `<path d="M${i*44} 500V${y}h29v${500-y}m-23 0v-${493-y}h10v${493-y}"/>`;
      });
      return '<path d="M0 40H110V16H272V51H465V20H570V40H600 M80 12V65M300 0V60M507 10V70"/>' +
        towers + repeatLine('M0 479H98V444H205V467H355V448H438V470H610');
    },
    schema() {
      const entities = '<path d="M0 34H48m64 0h68l16-13 16 13-16 13-16-13m32 0h56m64 0h80v-16h70m64 0h64M80 48V95M300 48V84M514 32V90"/>' +
        '<path d="M48 20h64v28H48zM268 20h64v28h-64zM482 4h64v28h-64z"/>' +
        '<path class="art-trace" d="M112 34H180M212 34H268M332 34H412V18H482"/>';
      return entities + '<g transform="rotate(180 300 250)">' + entities + '</g>';
    }
  };

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('art-visible',entry.isIntersecting);
  });
  for (const card of document.querySelectorAll('#projects article[data-art]')) {
    const stage = card.querySelector('.project-browser-visual');
    const draw = art[card.dataset.art];
    if (!stage || !draw) continue;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 600 500');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('project-art');
    svg.innerHTML = draw();
    stage.prepend(svg);
    observer.observe(stage);
  }

  // A shared fixed bubble avoids clipping inside the scroll-snap track.
  // Delegation also covers copied tags in the fullscreen and developer views.
  for (const tag of document.querySelectorAll('#projects .tags li[data-use]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tech-hint';
    button.textContent = tag.textContent;
    button.setAttribute('aria-description', tag.dataset.use);
    tag.replaceChildren(button);
  }
  const bubble = document.createElement('div');
  bubble.className = 'tech-bubble';
  bubble.setAttribute('aria-hidden', 'true');
  let active;
  function hide() {
    if (!active) return;
    active.classList.remove('hint-open');
    active = null;
    bubble.remove();
  }
  function reveal(button) {
    if (active === button) return;
    hide();
    active = button;
    active.classList.add('hint-open');
    bubble.textContent = button.getAttribute('aria-description');
    (button.closest('dialog') || document.body).append(bubble);
    const rect = button.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const x = Math.max(12, Math.min(center - bubble.offsetWidth/2, document.documentElement.clientWidth - bubble.offsetWidth - 12));
    const above = rect.top > bubble.offsetHeight + 18;
    bubble.classList.toggle('below', !above);
    bubble.style.setProperty('--point', (center - x) + 'px');
    bubble.style.left = x + 'px';
    bubble.style.top = (above ? rect.top - bubble.offsetHeight - 10 : rect.bottom + 10) + 'px';
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch' && event.target.matches('.tech-hint')) reveal(event.target);
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType !== 'touch' && event.target === active) hide();
  });
  document.addEventListener('pointerdown', event => {
    if (event.target !== active) hide();
  });
  document.addEventListener('click', event => {
    if (!event.target.matches('.tech-hint')) return;
    if (event.pointerType === 'touch' && event.target === active) hide();
    else reveal(event.target);
  });
  document.addEventListener('focusin', event => {
    if (event.target.matches('.tech-hint:focus-visible')) reveal(event.target);
  });
  document.addEventListener('focusout', event => { if (event.target === active) hide(); });
  document.addEventListener('keydown', event => {
    if (!active || !['Escape','ArrowLeft','ArrowRight','Tab'].includes(event.key)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
    }
    hide();
  },true);
  document.addEventListener('scroll', hide, true);
  document.addEventListener('close', hide, true);
  window.addEventListener('resize', hide);
  window.addEventListener('blur', hide);
})();
