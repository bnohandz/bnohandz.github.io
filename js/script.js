import { setupMotion } from './movimento.js';

function setupNavigation() {
  const header = document.querySelector('.header');
  const button = header.querySelector('.menu-toggle');
  const menu = header.querySelector('nav');

  function updateLocation() {
    const current = location.hash || '#inicio';
    for (const link of menu.querySelectorAll('a')) {
      if (link.hash === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function toggle(open) {
    header.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  }

  header.classList.add('interactive');
  updateLocation();
  window.addEventListener('hashchange', updateLocation);
  button.hidden = false;
  button.addEventListener('click', () => {
    const open = !header.classList.contains('open');
    toggle(open);
    if (open) menu.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (!button.contains(event.target)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      toggle(false);
      button.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) toggle(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => toggle(false));
}

// O mês de início e o mês atual contam no período exibido pelo currículo.
function currentTenure(start) {
  const [year, month] = start.split('-').map(Number);
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const months = (today.getFullYear() - year) * 12 + currentMonth - month + 1;
  if (months < 1) return '';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [
    years && `${years} ${years === 1 ? 'ano' : 'anos'}`,
    rest && `${rest} ${rest === 1 ? 'mês' : 'meses'}`,
  ].filter(Boolean).join(' e ');
}

// Sem suporte a dialog, as experiências continuam expansíveis no HTML.
function setupExperience() {
  for (const tenure of document.querySelectorAll('.tenure')) {
    const start = tenure.closest('.job').querySelector('.period time').dateTime;
    const duration = currentTenure(start);
    if (duration) tenure.textContent = ` · ${duration}`;
  }
  const dialog = document.querySelector('.job-dialog');
  if (!dialog.showModal) return;

  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });

  for (const job of document.querySelectorAll('.job')) {
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'job job-link';
    link.setAttribute('aria-haspopup', 'dialog');
    link.append(...job.querySelector('summary').children);
    link.addEventListener('click', () => {
      dialog.querySelector('p').textContent = link.querySelector('.period').textContent;
      dialog.querySelector('h2').textContent = link.querySelector('.job-title').textContent;
      dialog.querySelector('.job-body').replaceWith(job.querySelector('.job-body').cloneNode(true));
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--scrollbar', `${scrollbar}px`);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    job.replaceWith(link);
  }
}

function setupSkills() {
  const card = document.querySelector('.skills');
  const groups = [...card.querySelectorAll('.group')];
  const controls = card.querySelector('.controls');
  let index = 0;

  function select(step) {
    index = (index + step + groups.length) % groups.length;
    groups.forEach((group, i) => group.classList.toggle('inactive', i !== index));
    controls.querySelector('span').textContent = `0${index + 1} / 0${groups.length}`;
  }

  card.classList.add('interactive');
  select(0);
  controls.hidden = false;
  controls.querySelector('button:first-child').addEventListener('click', () => select(-1));
  controls.querySelector('button:last-child').addEventListener('click', () => select(1));
}

function setupClock() {
  const time = document.querySelector('.location time');
  const formatter = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  let timer;

  function update() {
    clearTimeout(timer);
    if (document.hidden || time.closest('.out-of-view')) return;
    const quiet = document.documentElement.classList.contains('paused');
    const interval = quiet ? 60000 : 1000;
    time.textContent = formatter.format(new Date()).slice(0, quiet ? 5 : 8);
    timer = setTimeout(update, interval - Date.now() % interval);
  }

  time.hidden = false;
  return update;
}

setupNavigation();
setupExperience();
setupSkills();
setupMotion(setupClock());
