import { t, t as tr, locale, applyStatic, dateFmt } from './i18n.js?v=10';
import * as L from './logic.js?v=8';
import { drawDay, currentTasks, addTask, toast } from './day.js?v=9';
import * as K from './link.js?v=8';
import { clock, listTasks } from './tasks.js?v=8';
import { applyProfile } from './profile.js?v=8';
import { loadProfile, drawProfile, initProfile, drawDots, drawGrid, initMenu } from './more.js?v=8';

const $ = (id) => document.getElementById(id);
applyStatic();
const WEEK_KEY = 'howr.week'; // настоящая неделя; старый пример лежал в howr.demo и больше не читается
const SVG = 'http://www.w3.org/2000/svg';
const DAYS = t('days');
const longDate = dateFmt({ day: 'numeric', month: 'long' });
const fullDate = dateFmt({ day: 'numeric', month: 'long', year: 'numeric' });
const weekday = dateFmt({ weekday: 'long' });
const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
const rounded = (n) => Math.round(n * 10) / 10;
const LINE = { goal: '#F2551F', study: '#9468BE', work: '#E57A93', sleep: '#4D4A9C', gym: '#C24A62', food: '#E09A2E', rest: '#7F8CD6', other: '#A9A3B8' };
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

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

// Пустая неделя человека. Пока профиль не заполнен, цель по умолчанию — «Экзамен».
function baseState() {
  const s = L.emptyState();
  s.goal = { name: t('default_goal'), totalHours: 100, weekHours: 15, doneBefore: 0 };
  return s;
}

// «Твоя идеальная таблица»: пример полностью расписанного дня, все 24 часа.
const IDEAL = [[0, 8, 'sleep'], [8, 13, 'study'], [13, 14, 'food'], [14, 18, 'work'], [18, 20, 'gym'], [20, 24, 'rest']];
function load(now) {
  try {
    const saved = JSON.parse(localStorage.getItem(WEEK_KEY));
    const state = saved?.day === L.dateKey(now) ? L.parse(JSON.stringify(saved.state)) : null;
    if (state) return applyProfile(state, loadProfile());
  } catch { /* хранилище недоступно или испорчено: берём свежий пример */ }
  return applyProfile(baseState(), loadProfile());
}

function save(now) {
  try {
    localStorage.setItem(WEEK_KEY, JSON.stringify({ day: L.dateKey(now), state }));
  } catch { /* в приватном режиме хранилище может быть закрыто, экран продолжает работать */ }
}

let state = load(new Date());
const kindName = (kind) => (kind === 'goal' ? state.goal.name : L.KINDS[kind]);

function block({ from, to }, kind, planned = false) {
  const node = el('div', { className: `block ${planned ? 'plan' : kind}` });
  node.style.setProperty('--from', from);
  node.style.setProperty('--to', to);
  node.title = `${planned ? t('plan_prefix') : ''}${kindName(kind)}, ${from}:00–${to}:00`;
  if (to - from > 1) node.append(icon(kind));
  return node;
}

// Дело из сосуда в полосе недели: налитое закрашено, остальное пунктиром.
function piece(t, from, to, planned) {
  const node = el('div', { className: planned ? 'block plan' : `block ${t.kind}` });
  node.style.setProperty('--from', from);
  node.style.setProperty('--to', to);
  if (planned) node.style.setProperty('--line', LINE[t.kind]);
  node.title = `${planned ? tr('plan_prefix') : ''}${t.name}, ${clock(from)}–${clock(to)}`;
  if (to - from > 1) node.append(icon(t.kind));
  return node;
}
const taskBlocks = (key) => K.placeTasks(listTasks(currentTasks(), key)).flatMap((t) => [
  ...(t.done ? [piece(t, t.at, t.at + t.done, false)] : []),
  ...(t.done < t.hours ? [piece(t, t.at + t.done, t.at + t.hours, true)] : []),
]);

function drawWeek(now, s) {
  $('ideal').replaceChildren(...IDEAL.map(([from, to, kind]) => {
    const b = el('div', { className: `block ${kind} soft-b`, title: kindName(kind) });
    b.style.setProperty('--from', from);
    b.style.setProperty('--to', to);
    return b;
  }));
  const today = L.dateKey(now);
  $('week').replaceChildren(...L.weekDays(now).map((d, i) => {
    const key = L.dateKey(d);
    const day = el('div', { className: 'day' },
      ...L.toBlocks(s.days[key]).map((b) => block(b, b.kind)),
      ...L.groupHours(s.plans[key] ?? []).map((b) => block(b, 'goal', true)),
      ...taskBlocks(key));
    const col = el('div', { className: `col${key === today ? ' today' : ''}`, tabIndex: 0, role: 'button',
      ariaLabel: t('open_day', { day: `${weekday.format(d)}, ${longDate.format(d)}` }) }, el('span', { textContent: DAYS[i] }), day);
    col.dataset.key = key;
    return col;
  }));
  const totals = L.weekTotals(s, now);
  $('legend').replaceChildren(...Object.keys(L.KINDS).map((k) => el('li', {}, el('span', { className: k }), totals[k] ? `${kindName(k)} ${number.format(totals[k])}` : kindName(k))));
}

function drawCard(now, s) {
  const p = (className, textContent) => el('p', { className, textContent });
  const button = (textContent, quiet, change) => el('button', {
    type: 'button', textContent, className: quiet ? 'btn quiet' : 'btn',
    onclick: () => { state = change(state); save(new Date()); draw(); $('card').querySelector('button')?.focus({ preventScroll: true }); },
  });
  const key = L.dateKey(now);
  const task = K.nextGoal(currentTasks(), now);
  const next = L.groupHours((s.plans[key] ?? []).filter((h) => h >= now.getHours()))[0];
  const found = L.findTime(s, now, { busy: K.busyHours(currentTasks(), key) });
  const amount = (n) => `${number.format(n)} ${L.hoursWord(n)}`;
  const hours = (r) => amount(r.to - r.from);
  let content;
  if (task) {
    const left = task.hours - task.done;
    content = [p('soft', task.done ? t('vessel_filling') : t('today_at', { time: clock(task.from) })),
      p('mid', `${task.name}, ${task.done ? t('left', { n: amount(left) }) : amount(left)}`), p('soft', t('fill_vessel')),
      el('button', { type: 'button', className: 'btn quiet', textContent: t('open_vessel'), onclick: () => { location.hash = '#day'; } })];
  } else if (next) {
    content = [p('soft', t('today_at', { time: `${next.from}:00` })), p('mid', `${state.goal.name}, ${hours(next)}`), p('soft', t('do_it')),
      button(t('cancel'), true, (s) => L.cancelPlan(s, { date: key, ...next }))];
  } else if (found) {
    content = [p('soft', t('found')), p('big', hours(found)), p('soft', t('found_when', { from: found.from, to: found.to })),
      el('button', { type: 'button', className: 'btn', textContent: t('give', { goal: state.goal.name }), onclick: () => {
        const error = addTask(key, { id: newId(), name: state.goal.name, kind: 'goal', hours: found.to - found.from, from: found.from, done: 0 });
        if (error) toast(error);
        draw();
        $('card').querySelector('button')?.focus({ preventScroll: true });
      } })];
  } else {
    const today = listTasks(currentTasks(), key);
    const used = today.reduce((n, t) => n + t.hours, 0);
    const done = today.reduce((n, t) => n + t.done, 0);
    const open = (primary) => el('button', { type: 'button', className: primary ? 'btn' : 'btn quiet', textContent: t('open_today'), onclick: () => openDay(key) });
    if (!today.length) content = [p('soft', t('empty_soft')), p('mid', t('empty_mid')), p('soft', t('empty_hint')), open(true)];
    else if (done >= used) content = [p('soft', t('all_full')), p('mid', t('all_done')), p('soft', t('tomorrow'))];
    else content = [p('soft', t('done_today')), p('mid', t('of', { a: number.format(done), b: amount(used) })), p('soft', t('pour')), open(false)];
  }
  $('card').replaceChildren(...content);
}

function drawTrack(now, s) {
  const done = L.weekTotals(s, now).goal;
  const plan = L.plannedThisWeek(s, now) + K.goalAhead(currentTasks(), now);
  const all = Math.max(1, state.goal.weekHours);
  const pct = (n) => Math.min(100, (n / all) * 100);
  const bar = el('div', { className: 'bar' });
  const fill = el('i');
  fill.style.cssText = `left:0;width:${pct(done)}%`;
  const ahead = el('i', { className: 'ahead' });
  ahead.style.cssText = `left:${pct(done)}%;width:${pct(done + plan) - pct(done)}%`;
  const plane = document.createElementNS(SVG, 'svg');
  plane.setAttribute('viewBox', '0 0 16 16');
  plane.setAttribute('aria-hidden', 'true');
  plane.style.left = `clamp(8px, ${pct(done)}%, calc(100% - 8px))`;
  const shape = document.createElementNS(SVG, 'path');
  shape.setAttribute('d', 'M15 8L1 1.5L4 8L1 14.5Z');
  plane.append(shape);
  bar.append(fill, ahead, plane);
  const text = t('track_text', { done: number.format(done), plan: plan ? ` + ${number.format(plan)}` : '', week: state.goal.weekHours });
  $('track').replaceChildren(el('b', { textContent: state.goal.name }), bar, el('span', { className: 'soft', textContent: text }));
  $('track').setAttribute('aria-label', t('track_aria', { goal: state.goal.name, text }));
}

function drawFlight(now, s) {
  const f = L.forecast(s, now);
  const faster = L.forecast(s, now, 1);
  const show = (d) => (d.getFullYear() === now.getFullYear() || d - now < 300 * 864e5 ? longDate : fullDate).format(d);
  $('f-name').textContent = state.goal.name;
  $('f-total').textContent = t('f_goal', { n: state.goal.totalHours, word: L.hoursWord(state.goal.totalHours) });
  $('f-done').textContent = `${number.format(f.done)} ${t('h')}`;
  $('f-left').textContent = `${number.format(f.left)} ${t('h')}`;
  $('f-label').textContent = f.left === 0 ? t('f_target') : t('f_landing');
  $('f-date').textContent = f.left === 0 ? t('f_arrived') : f.date ? show(f.date) : t('f_unknown');
  const pace = rounded(f.perWeek);
  if (f.left === 0) $('f-tip').textContent = t('f_all');
  else if (!f.date) $('f-tip').textContent = t('f_first', { date: show(faster.date) });
  else $('f-tip').textContent = t('f_pace', { n: number.format(pace), word: L.hoursWord(pace), date: show(faster.date) });

  $('f-goal').textContent = loadProfile() ? t('f_change') : t('f_create');

  const share = state.goal.totalHours ? Math.min(1, f.done / state.goal.totalHours) : 1;
  $('route').setAttribute('aria-label', t('route_aria', { n: Math.round(share * 100) }));
  flyIntro(share);
}

$('f-goal').addEventListener('click', () => setTimeout(() => $('p-goal').focus(), 400));

// Самолёт на пути к цели. Положение — доля пути (0…1), после 1 — улетает за экран по касательной.
function placePlane(u, { trail = u, alpha = 1 } = {}) {
  const path = $('r-all');
  const length = path.getTotalLength();
  let a; let b;
  if (u <= 1) {
    const at = Math.min(length - 1, Math.max(0, length * u));
    a = path.getPointAtLength(at);
    b = path.getPointAtLength(at + 1);
  } else {
    const end = path.getPointAtLength(length);
    const pre = path.getPointAtLength(length - 1);
    const dx = end.x - pre.x; const dy = end.y - pre.y;
    const extra = (u - 1) * length;
    a = { x: end.x + dx * extra, y: end.y + dy * extra };
    b = { x: a.x + dx, y: a.y + dy };
  }
  const done = Math.min(length, Math.max(0, length * Math.min(1, trail)));
  $('r-done').setAttribute('stroke-dasharray', `${done} ${length}`);
  $('r-done').style.visibility = done > 0 ? 'visible' : 'hidden';
  $('r-plane').setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`);
  $('r-plane').style.opacity = alpha;
}

// При входе: самолёт долетает до цели, уходит за экран, появляется в начале и плавно встаёт на своё место.
let flyRun = 0;
function flyIntro(share) {
  const run = ++flyRun;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { placePlane(share); return; }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const easeOut = (x) => 1 - (1 - x) ** 3;
  const easeIn = (x) => x * x;
  const A = 1500; const B = 450; const C = 250; const D = 1100;
  let start = null;
  const frame = (now) => {
    if (run !== flyRun || $('flight').hidden) return;
    start ??= now;
    const ms = now - start;
    if (ms < A) placePlane(ease(ms / A), { trail: 0 });
    else if (ms < A + B) placePlane(1 + easeIn((ms - A) / B) * 0.6, { trail: 0 });
    else if (ms < A + B + C) placePlane(0, { trail: 0, alpha: 0 });
    else if (ms < A + B + C + D) {
      const k = easeOut((ms - A - B - C) / D);
      placePlane(share * k, { trail: share * k, alpha: Math.min(1, k * 3) });
    } else { placePlane(share); return; }
    requestAnimationFrame(frame);
  };
  placePlane(0, { trail: 0 });
  requestAnimationFrame(frame);
}

function draw() {
  const now = new Date();
  const name = weekday.format(now);
  $('weekday').textContent = name[0].toUpperCase() + name.slice(1);
  $('date').textContent = longDate.format(now);
  const view = location.hash.startsWith('#day') ? 'day' : { '#flight': 'flight', '#168': 'h168', '#profile': 'profile' }[location.hash] ?? 'home';
  for (const id of ['home', 'flight', 'day', 'h168', 'profile']) $(id).hidden = id !== view;
  const color = { flight: '#2F3270', day: '#15162F', h168: '#15162F' }[view];
  document.documentElement.style.background = color ?? '';
  document.querySelector('meta[name=theme-color]').content = color ?? (document.documentElement.dataset.theme === 'dark' ? '#12132A' : '#FAF6FB');
  const s = K.withTasks(state, currentTasks());
  if (view === 'flight') drawFlight(now, s);
  else if (view === 'day') drawDay(dayFromHash() ?? now);
  else if (view === 'h168') { drawGrid(now, { wave: !arriving }); arriving = false; }
  else if (view === 'profile') drawProfile(state.goal);
  else { drawWeek(now, s); drawCard(now, s); drawTrack(now, s); drawDots($('ghost-dots'), now); }
}

function toggleWeek() {
  const open = $('home').classList.toggle('full');
  $('expand').setAttribute('aria-pressed', open);
  $('expand').setAttribute('aria-label', open ? t('collapse') : t('expand'));
}

// #day/2026-12-24 — день недели; просто #day — сегодня.
function dayFromHash() {
  const m = /^#day\/(\d{4})-(\d{2})-(\d{2})$/.exec(location.hash);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return L.dateKey(d) === `${m[1]}-${m[2]}-${m[3]}` ? d : null;
}

// «Заходим внутрь»: колонка дня раскрывается в окно с сосудами, назад — сжимается обратно.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let running = null;
function morph(target, change) {
  running?.skipTransition();
  const col = target && document.querySelector(`.col[data-key="${target}"] .day`);
  if (!document.startViewTransition || calm()) {
    change();
    if (location.hash.startsWith('#day') && !calm()) {
      $('day').classList.remove('enter-fallback');
      void $('day').offsetWidth;
      $('day').classList.add('enter-fallback');
    }
    return;
  }
  const into = location.hash.startsWith('#day') ? null : col;
  if (into) into.style.viewTransitionName = 'enter';
  else $('day').style.viewTransitionName = 'enter';
  const t = document.startViewTransition(() => {
    change();
    if (into) { into.style.viewTransitionName = ''; $('day').style.viewTransitionName = 'enter'; }
    else {
      $('day').style.viewTransitionName = '';
      const back = document.querySelector(`.col[data-key="${target}"] .day`);
      if (back) back.style.viewTransitionName = 'enter';
    }
  });
  running = t;
  t.ready.catch(() => {}); // прерванный переход — не ошибка
  t.finished.finally(() => {
    if (running === t) running = null;
    $('day').style.viewTransitionName = '';
    document.querySelectorAll('.col .day').forEach((n) => { n.style.viewTransitionName = ''; });
  });
}
const go = (hash) => { history.pushState(null, '', hash || location.pathname); $('toast').hidden = true; draw(); window.scrollTo(0, 0); };

// Сетка 168 часов: из «дали» за карточкой вылетает вперёд и раскрывается в окно.
let arriving = false;
let origin = null;
function fly(mode, fromEl, getTo, change, after) {
  if (!document.startViewTransition || calm()) { change(); return; }
  running?.skipTransition();
  const root = document.documentElement;
  if (origin) { root.style.setProperty('--vx', `${origin.x}px`); root.style.setProperty('--vy', `${origin.y}px`); }
  root.classList.add(mode);
  fromEl.style.viewTransitionName = 'grid168';
  const t = document.startViewTransition(() => {
    change();
    fromEl.style.viewTransitionName = '';
    getTo().style.viewTransitionName = 'grid168';
  });
  running = t;
  t.ready.catch(() => {}); // прерванный переход — не ошибка
  t.finished.finally(() => {
    if (running === t) running = null;
    root.classList.remove(mode);
    getTo().style.viewTransitionName = '';
    after?.();
  });
}
const TAPPED = 'howr.tapped168';
try { if (localStorage.getItem(TAPPED)) $('tap-hint').hidden = true; } catch { /* подсказка просто останется */ }
$('ghost').addEventListener('click', (e) => {
  const r = $('ghost').getBoundingClientRect();
  origin = { x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2 };
  $('tap-hint').hidden = true;
  try { localStorage.setItem(TAPPED, '1'); } catch { /* не страшно */ }
  fly('vt-open', $('ghost-dots'), () => $('g-dots'), () => { arriving = !calm() && !!document.startViewTransition; go('#168'); }, () => {
    $('g-dots').classList.remove('shine');
    void $('g-dots').offsetWidth;
    $('g-dots').classList.add('shine');
  });
});
$('g-back').addEventListener('click', (e) => {
  e.preventDefault();
  fly('vt-close', $('g-dots'), () => $('ghost-dots'), () => go(''));
});

function openDay(key) { morph(key, () => go(`#day/${key}`)); }
$('week').addEventListener('click', (e) => {
  const col = e.target.closest('.col');
  if (col) openDay(col.dataset.key);
});
$('week').addEventListener('keydown', (e) => {
  const col = e.target.closest('.col');
  if (col && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDay(col.dataset.key); }
});
$('d-back').addEventListener('click', (e) => {
  e.preventDefault();
  const key = L.dateKey(dayFromHash() ?? new Date());
  morph(key, () => go(''));
});
$('expand').addEventListener('click', toggleWeek);
initMenu(go, draw);
initProfile((profile) => { state = applyProfile(state, profile); save(new Date()); });
window.addEventListener('hashchange', () => { $('toast').hidden = true; draw(); window.scrollTo(0, 0); });
window.addEventListener('popstate', () => { $('toast').hidden = true; draw(); });

// Вернулся в приложение на следующий день: показываем новый день, а не вчерашний.
let shown = L.dateKey(new Date());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const now = new Date();
  if (L.dateKey(now) !== shown) { shown = L.dateKey(now); state = load(now); }
  draw();
});

draw();
window.__howrReady = true;
