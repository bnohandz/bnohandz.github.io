const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = matchMedia('(hover: hover) and (pointer: fine)');

function observeCards(onChange) {
  const cards = document.querySelectorAll('.card');
  if (!('IntersectionObserver' in window)) {
    root.classList.remove('preparing');
    return;
  }

  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle('out-of-view', !isIntersecting);
      if (isIntersecting && !target.classList.contains('in-view')) {
        target.style.setProperty('--delay', `${Math.min(order++, 5) * 65}ms`);
        target.classList.add('in-view');
      }
    }
    root.classList.remove('preparing');
    onChange();
  });
  cards.forEach(card => {
    card.classList.add('out-of-view');
    observer.observe(card);
  });
}

function setupParallax() {
  const portrait = document.querySelector('.portrait');
  let frame = 0;

  function update() {
    frame = 0;
    if (root.classList.contains('paused')) {
      portrait.style.removeProperty('--parallax');
    } else if (!portrait.classList.contains('out-of-view')) {
      const { top, height } = portrait.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / height));
      portrait.style.setProperty('--parallax', `${progress * 8}%`);
    }
  }
  function schedule() {
    if (!frame && !document.hidden && !root.classList.contains('paused') && !portrait.classList.contains('out-of-view')) {
      frame = requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  return update;
}

function setupMagnets() {
  document.querySelectorAll('[data-magnet]').forEach(button => {
    button.addEventListener('pointermove', event => {
      if (!pointer.matches || root.classList.contains('paused')) return;
      const { left, top, width, height } = button.getBoundingClientRect();
      const x = event.clientX - left - width / 2;
      const y = event.clientY - top - height / 2;
      button.style.translate = `${x * .15}px ${y * .2}px`;
    });
    button.addEventListener('pointerleave', () => button.style.removeProperty('translate'));
  });
}

function setupArt() {
  const card = document.querySelector('.art');
  const poster = card.querySelector('img');
  const canvas = card.querySelector('canvas');
  let draw, loading = false, frame = 0, last = 0, elapsed = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  card.addEventListener('pointermove', event => {
    if (!pointer.matches || root.classList.contains('paused')) return;
    const rect = card.getBoundingClientRect();
    targetX = (event.clientX - rect.left) / rect.width - .5;
    targetY = (event.clientY - rect.top) / rect.height - .5;
  });
  card.addEventListener('pointerleave', () => { targetX = targetY = 0; });

  function render(now) {
    frame = requestAnimationFrame(render);
    if (now - last < 1000 / 30 - 1) return;
    elapsed += Math.min(now - last, 50) / 1000;
    last = now;
    x += (targetX - x) * .1;
    y += (targetY - y) * .1;
    draw(elapsed, x, y);
  }

  // O pôster continua visível se a GPU ou o módulo não estiverem disponíveis.
  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden || card.classList.contains('out-of-view') || root.classList.contains('paused')) return;
    if (draw) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    } else if (!loading) {
      loading = true;
      import('./escultura.js').then(({ createSculpture }) => {
        draw = createSculpture(canvas);
        if (!draw) return;
        draw(0, 0, 0);
        canvas.hidden = false;
        poster.hidden = true;
        sync();
      }).catch(() => { canvas.hidden = true; });
    }
  }

  canvas.addEventListener('webglcontextlost', () => {
    draw = null;
    canvas.hidden = true;
    poster.hidden = false;
    cancelAnimationFrame(frame);
  });
  return sync;
}

export function setupMotion(updateClock) {
  const button = document.querySelector('.motion-toggle');
  const updateArt = setupArt();
  const updatePortrait = setupParallax();
  let paused = false;

  function sync() {
    updateArt();
    updatePortrait();
    updateClock();
  }
  function setMotion() {
    root.classList.toggle('paused', paused || reduced.matches);
    root.classList.toggle('background-tab', document.hidden);
    button.hidden = reduced.matches;
    button.title = paused ? 'Retomar animações' : 'Pausar animações';
    button.setAttribute('aria-label', button.title);
    sync();
  }

  button.addEventListener('click', () => {
    paused = !paused;
    setMotion();
  });
  document.addEventListener('visibilitychange', setMotion);
  reduced.addEventListener('change', setMotion);
  setupMagnets();
  observeCards(sync);
  setMotion();
}
