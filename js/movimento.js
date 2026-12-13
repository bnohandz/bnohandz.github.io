import { setupArt } from './escultura.js';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = matchMedia('(hover: hover) and (pointer: fine)');

function observeCards(onChange) {
  const cards = document.querySelectorAll('.card, .art');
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
  const print = document.querySelector('.print');
  const portrait = document.querySelector('.portrait');
  let frame = 0;

  function update() {
    frame = 0;
    if (root.classList.contains('paused')) {
      print.style.removeProperty('--drift');
      portrait.style.removeProperty('--parallax');
      return;
    }
    if (!print.classList.contains('out-of-view')) {
      const y = Math.min(16, window.scrollY * .035);
      print.style.setProperty('--drift', `${y}px`);
    }
    if (!portrait.classList.contains('out-of-view')) {
      const { top, height } = portrait.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height)));
      portrait.style.setProperty('--parallax', `${(progress - .5) * 3}%`);
    }
  }
  function schedule() {
    if (frame || document.hidden || root.classList.contains('paused')) return;
    if (print.classList.contains('out-of-view') && portrait.classList.contains('out-of-view')) return;
    frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  return update;
}

// As coordenadas pertencem ao viewBox sobre o avatar, inclusive em telas de toque.
function setupRipples() {
  const portrait = document.querySelector('.portrait');
  const water = portrait.querySelector('.foam');
  let last = -Infinity;

  function ripple(event) {
    if (root.classList.contains('paused') || event.timeStamp - last < 440) return;
    if (event.type === 'pointermove' && event.pointerType === 'touch') return;
    last = event.timeStamp;
    const { left, top, width, height } = water.getBoundingClientRect();
    const ring = document.createElementNS(water.namespaceURI, 'g');
    ring.classList.add('ripple');
    const shape = document.createElementNS(water.namespaceURI, 'use');
    shape.setAttribute('href', '#ripple');
    ring.append(shape);
    const x = (event.clientX - left) / width * water.viewBox.baseVal.width;
    const y = (event.clientY - top) / height * water.viewBox.baseVal.height;
    ring.setAttribute('transform', `translate(${x} ${y})`);
    ring.addEventListener('animationend', () => ring.remove());
    ring.addEventListener('animationcancel', () => ring.remove());
    water.append(ring);
  }
  portrait.addEventListener('pointermove', ripple, { passive: true });
  portrait.addEventListener('pointerdown', ripple, { passive: true });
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

export function setupMotion(updateClock) {
  const button = document.querySelector('.motion-toggle');
  const updateArt = setupArt(pointer);
  const updateParallax = setupParallax();
  let paused = false;

  function sync() {
    updateArt(paused, reduced.matches);
    updateParallax();
    updateClock();
  }
  function setMotion() {
    root.classList.toggle('paused', paused || reduced.matches);
    if (paused || reduced.matches) {
      document.querySelectorAll('.ripple').forEach(ring => ring.remove());
    }
    root.classList.toggle('background-tab', document.hidden);
    button.hidden = reduced.matches;
    button.title = paused ? 'Retomar animações' : 'Pausar animações';
    button.setAttribute('aria-label', button.title);
    button.querySelector('span').textContent = button.title;
    sync();
  }

  button.addEventListener('click', () => {
    paused = !paused;
    setMotion();
  });
  document.addEventListener('visibilitychange', setMotion);
  reduced.addEventListener('change', setMotion);
  setupRipples();
  setupMagnets();
  observeCards(sync);
  setMotion();
}
