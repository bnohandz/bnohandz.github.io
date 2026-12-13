const svgNS = 'http://www.w3.org/2000/svg';
const cycle = 9600;
const rewindSpeed = .35; // A tinta recua na ordem inversa em 35% do tempo da escrita.

// As máscaras seguem o percurso da pena, preservando a espessura variável das curvas.
function makeStroke(path, index) {
  const mask = document.createElementNS(svgNS, 'mask');
  const pen = document.createElementNS(svgNS, 'path');
  mask.id = `pen-${index}`;
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  mask.setAttribute('width', '480');
  mask.setAttribute('height', '480');
  mask.setAttribute('x', '0');
  mask.setAttribute('y', '0');
  pen.setAttribute('d', path.dataset.pen);
  pen.setAttribute('pathLength', '1');
  pen.setAttribute('fill', 'none');
  pen.setAttribute('stroke', 'white');
  pen.setAttribute('stroke-width', path.dataset.width);
  pen.setAttribute('stroke-linejoin', 'round');
  pen.setAttribute('stroke-dasharray', '1 1');
  mask.append(pen);
  path.closest('defs').append(mask);

  const [start, end] = path.dataset.time.split(' ').map(ms => Number(ms) / cycle);
  const frames = [
    { strokeDashoffset: 1, offset: 0 },
    { strokeDashoffset: 1, offset: start, easing: 'ease-in-out' },
    { strokeDashoffset: 0, offset: end },
    { strokeDashoffset: 0, offset: 1 - end * rewindSpeed, easing: 'ease-in-out' },
    { strokeDashoffset: 1, offset: 1 - start * rewindSpeed },
    { strokeDashoffset: 1, offset: 1 },
  ];
  return { mask, path, pen, frames };
}

export function setupArt(pointer) {
  const card = document.querySelector('.art');
  const letter = card.querySelector('.sculpture');
  if (!letter.animate) return () => {};

  let strokes;
  const timing = { duration: cycle, iterations: Infinity };
  const animations = [];
  let active = false;

  function start() {
    strokes ??= Array.from(letter.querySelectorAll('[data-pen]'), makeStroke);
    for (const { mask, path, pen, frames } of strokes) {
      animations.push(pen.animate(frames, timing));
      path.setAttribute('mask', `url(#${mask.id})`);
    }
    animations.push(letter.querySelector('.gleam').animate([
      { transform: 'translateX(0px) skewX(-24deg)', offset: .23, easing: 'ease-in-out' },
      { transform: 'translateX(1060px) skewX(-24deg)', offset: .41 },
      { transform: 'translateX(1060px) skewX(-24deg)', offset: 1 },
    ], timing));
    animations.push(letter.querySelector('.monogram').animate([
      { transform: 'translateY(4px) rotate(-2deg)' },
      { transform: 'translateY(-7px) rotate(2deg)' },
    ], { duration: cycle / 2, direction: 'alternate', easing: 'ease-in-out', iterations: Infinity }));
  }

  function resetTilt() {
    letter.style.removeProperty('--pitch');
    letter.style.removeProperty('--yaw');
  }
  card.addEventListener('pointermove', event => {
    if (!active || !pointer.matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    letter.style.setProperty('--pitch', `${-y * 26}deg`);
    letter.style.setProperty('--yaw', `${x * 32}deg`);
  });
  card.addEventListener('pointerleave', resetTilt);

  return (paused, reduced) => {
    active = !paused && !reduced && !document.hidden && !card.classList.contains('out-of-view');
    if (reduced) {
      for (const animation of animations) animation.cancel();
      animations.length = 0;
      for (const { path } of strokes ?? []) path.removeAttribute('mask');
      resetTilt();
    } else if (!active) {
      for (const animation of animations) animation.pause();
    } else if (!animations.length) {
      start();
    } else {
      for (const animation of animations) animation.play();
    }
  };
}
