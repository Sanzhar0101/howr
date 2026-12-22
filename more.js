// Меню ☰, окно «168 часов» и профиль.
import * as L from './logic.js?v=3';
import * as P from './profile.js?v=3';
import { toast } from './day.js?v=3';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const number = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });
const short = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' });

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  const use = document.createElementNS(SVG, 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}
const hours = (n) => `${number.format(n)} ч`;

// ── Профиль ──
export function loadProfile() {
  try { return P.parseProfile(localStorage.getItem(P.PROFILE_KEY)); } catch { return null; }
}

export function drawProfile(goal) {
  const p = loadProfile();
  $('p-name').value = p?.name ?? '';
  $('p-goal').value = p?.goal.name ?? '';
  $('p-total').value = p?.goal.totalHours ?? '';
  $('p-week').value = p?.goal.weekHours ?? '';
  $('p-before').value = p?.goal.doneBefore ?? 0;
  $('p-hint').textContent = p ? '' : `Пока стоит цель по умолчанию: ${goal.name}, ${goal.totalHours} ч, ${goal.weekHours} в неделю. Впиши свою.`;
  $('p-error').textContent = '';
}

export function initProfile(onSaved) {
  const read = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
  $('p-form').addEventListener('input', () => { $('p-error').textContent = ''; });
  $('p-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const draft = { version: 1, name: $('p-name').value, goal: { name: $('p-goal').value, totalHours: read('p-total'), weekHours: read('p-week'), doneBefore: read('p-before') || 0 } };
    const error = P.checkProfile(draft);
    if (error) { $('p-error').textContent = error; return; }
    const profile = P.makeProfile(draft);
    try { localStorage.setItem(P.PROFILE_KEY, JSON.stringify(profile)); } catch { toast('Не удалось сохранить. Проверь, не включён ли приватный режим.'); return; }
    $('p-hint').textContent = '';
    $('p-error').textContent = '';
    toast(profile.name ? `Готово, ${profile.name}. Летим к «${profile.goal.name}»` : `Готово. Летим к «${profile.goal.name}»`);
    onSaved(profile);
  });
}

// ── 168 часов: 7 строк по 24 точки, 8 часов сна серые ──
const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const SLEEP = 8;

// Рисует сетку в box. wave: точки появляются волной; labels: подписи дней и часов.
export function drawDots(box, now, { wave = false, labels = false } = {}) {
  const today = (now.getDay() + 6) % 7;
  const hour = now.getHours();
  const kids = [];
  if (labels) {
    kids.push(el('span', { className: 'g-corner' }));
    for (let h = 0; h < 24; h += 1) kids.push(el('span', { className: 'g-hour', textContent: h % 6 === 0 ? String(h) : '' }));
  }
  DAY_NAMES.forEach((name, d) => {
    if (labels) kids.push(el('span', { className: d === today ? 'g-day now' : 'g-day', textContent: name }));
    for (let h = 0; h < 24; h += 1) {
      const dot = el('i', { className: `d${h < SLEEP ? ' sleep-d' : ''}${d === today && h === hour ? ' now-d' : ''}` });
      if (wave) dot.style.animationDelay = `${(d * 24 + h) * 6 + d * 30}ms`;
      kids.push(dot);
    }
  });
  box.classList.toggle('labels', labels);
  box.classList.toggle('wave', wave);
  box.replaceChildren(...kids);
}

export function drawGrid(now, { wave = true } = {}) {
  const days = L.weekDays(now);
  $('g-week').textContent = `Неделя ${short.format(days[0]).split(' ')[0]}–${short.format(days[6])}`;
  drawDots($('g-dots'), now, { wave: wave && !matchMedia('(prefers-reduced-motion: reduce)').matches, labels: true });
}

// ── Меню ──
const ITEMS = [
  ['', 'week', 'Неделя'], ['#day', 'vessel', 'Сегодня'], ['#168', 'ring', '168 часов'], ['#flight', 'plane', 'Полёт к цели'], ['#profile', 'user', 'Профиль'],
];
export function initMenu(go) {
  const menu = $('menu');
  const close = () => {
    if (!menu.open) return;
    menu.classList.add('closing');
    setTimeout(() => { menu.classList.remove('closing'); menu.close(); }, 220);
  };
  document.querySelectorAll('.menu-open').forEach((b) => b.addEventListener('click', () => {
    const here = location.hash.startsWith('#day') ? '#day' : location.hash;
    $('menu-list').replaceChildren(...ITEMS.map(([hash, ic, label]) => {
      const a = el('a', { href: hash || '#', className: here === hash ? 'now' : '' }, icon(ic), label);
      if (here === hash) a.setAttribute('aria-current', 'page');
      a.addEventListener('click', (e) => { e.preventDefault(); close(); if (here !== hash) go(hash); });
      return el('li', {}, a);
    }));
    menu.showModal();
  }));
  $('menu-close').addEventListener('click', close);
  menu.addEventListener('click', (e) => {
    const r = menu.getBoundingClientRect();
    if (e.target === menu && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close();
  });
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
}
