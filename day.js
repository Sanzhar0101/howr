import { t as tr, locale, dateFmt } from './i18n.js?v=10';
// Окно «День»: общий сосуд на 24 часа и сосуды дел, которые заполняются пальцем.
import * as T from './tasks.js?v=8';
import { dateKey } from './logic.js?v=8';

const $ = (id) => document.getElementById(id);
const KEY = 'howr.tasks';
const SVG = 'http://www.w3.org/2000/svg';
const num = (n) => String(n).replace('.', ',');
const range = (t) => (t.from === null ? tr('no_time') : `${T.clock(t.from)}–${T.clock(t.from + t.hours)}`);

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

let toastTimer;
export function toast(text, action, run) {
  const box = $('toast');
  box.replaceChildren(el('span', { textContent: text }));
  if (action) box.append(el('button', { type: 'button', textContent: action, onclick: () => { box.hidden = true; run(); } }));
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 6000);
}

// Это уже настоящие данные человека: испорченную запись откладываем в сторону, а не стираем.
function load() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { return T.emptyTasks(); }
  if (text === null) return T.emptyTasks();
  const state = T.parseTasks(text);
  if (state) return state;
  try { localStorage.setItem(`${KEY}.broken.${Date.now()}`, text); } catch { /* места нет: старая запись останется до первого сохранения */ }
  setTimeout(() => toast(tr('read_fail')), 0);
  return T.emptyTasks();
}

let state = load();
let day = dateKey(new Date());

// Для главного экрана: он рисует сосуды в неделе и может сам поставить дело цели.
export const currentTasks = () => state;
export function addTask(key, task) {
  const error = T.checkTask(state, key, task);
  if (error) return error;
  state = T.putTask(state, key, task);
  save();
  return null;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast(tr('save_fail')); }
}

function drawTotal() {
  const free = T.freeHours(state, day);
  const tasks = T.listTasks(state, day);
  $('d-free').textContent = num(free);
  $('d-layers').replaceChildren(...tasks.map((t) => {
    const layer = el('div', { className: `layer k-${t.kind}${T.isFull(t) ? ' full' : ''}`, title: t.name }, el('i'));
    layer.style.height = `${(t.hours / T.DAY_HOURS) * 100}%`;
    layer.firstChild.style.height = `${(t.done / t.hours) * 100}%`;
    return layer;
  }));
  const used = T.usedHours(state, day);
  const done = T.doneHours(state, day);
  $('d-total').setAttribute('aria-label', tr('d_total_aria', { free: num(free), done: num(done), used: num(used) }));
  $('d-help').hidden = !tasks.length;
  $('d-sum').textContent = !tasks.length ? tr('d_empty') : done >= used ? tr('d_all') : tr('d_sum', { done: num(done), used: num(used) });
}

function face(t, over) {
  return el('div', { className: over ? 'face over' : 'face', ariaHidden: over ? 'true' : null },
    el('p', { className: 'count' }, el('b', { textContent: num(t.done) }), el('span', { textContent: `/${num(t.hours)} ${tr('h')}` })),
    el('div', {}, el('p', { className: t.name.split(/\s+/).some((w) => w.length > 10) ? 'name long' : 'name', textContent: t.name }), el('p', { className: 'when', textContent: range(t) })),
    el('div', { className: 'mark' }, icon(t.kind), icon('check')));
}

// Сосуд дела: пустой, наливается снизу вверх. Высота сосуда = сколько часов надо (потолок).
// Половина сосуда — полпути, доверху — дело сделано. Выше потолка не налить.
function vessel(task) {
  let t = task;
  const node = el('div', { className: `vessel task k-${t.kind}`, tabIndex: 0 },
    el('div', { className: 'fill' }), face(t), face(t, true));
  node.dataset.id = t.id;
  node.setAttribute('role', 'slider');
  node.setAttribute('aria-orientation', 'vertical');
  node.setAttribute('aria-valuemin', 0);

  const paint = (level = t.done) => {
    node.style.setProperty('--level', Math.min(1, Math.max(0, level / t.hours)));
    node.classList.toggle('done', T.isFull(t));
    node.querySelectorAll('.count b').forEach((b) => { b.textContent = num(t.done); });
    node.querySelectorAll('.count span').forEach((b) => { b.textContent = `/${num(t.hours)} ${tr('h')}`; });
    node.querySelectorAll('.when').forEach((b) => { b.textContent = range(t); });
    node.setAttribute('aria-valuemax', t.hours);
    node.setAttribute('aria-valuenow', t.done);
    node.setAttribute('aria-valuetext', T.isFull(t) ? tr('v_full', { n: num(t.hours) }) : tr('v_part', { done: num(t.done), all: num(t.hours) }));
    node.setAttribute('aria-label', tr('v_aria', { name: t.name, range: range(t) }));
  };
  const cheer = () => {
    node.classList.remove('cheer');
    void node.offsetWidth;
    node.classList.add('cheer');
    navigator.vibrate?.([12, 40, 24]);
    if (t.kind === 'goal') toast(tr('plane_flew', { n: num(t.hours) }));
  };
  const change = (value) => {
    const next = T.snap(value, t.hours);
    if (next === t.done) return;
    const wasFull = T.isFull(t);
    state = T.setDone(state, day, t.id, next);
    t = { ...t, done: next };
    drawTotal();
    if (T.isFull(t) && !wasFull) cheer();
    else navigator.vibrate?.(4);
  };

  let drag = null;
  node.addEventListener('pointerdown', (e) => {
    if (e.button || drag) return;
    const box = node.getBoundingClientRect();
    drag = { id: e.pointerId, y: e.clientY, start: t.done, height: box.height, moved: false };
    node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = drag.y - e.clientY;
    if (!drag.moved && Math.abs(dy) < 5) return;
    if (!drag.moved) { drag.moved = true; node.classList.add('held'); }
    const raw = drag.start + (dy / drag.height) * t.hours;
    // Упёрся в потолок или в дно — сосуд чуть тянется, как резиновый
    const over = raw > t.hours ? raw - t.hours : Math.min(0, raw);
    node.style.setProperty('--pull', Math.max(-1, Math.min(1, over / t.hours)));
    change(raw);
    paint(Math.min(t.hours, Math.max(0, raw)));
  });
  const end = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    node.classList.remove('held');
    node.style.setProperty('--pull', 0);
    paint();
    if (moved) save();
    else if (!cancelled) openSheet(t);
  };
  node.addEventListener('pointerup', (e) => end(e, false));
  node.addEventListener('pointercancel', (e) => end(e, true));
  node.addEventListener('keydown', (e) => {
    const to = { ArrowUp: t.done + T.STEP, ArrowRight: t.done + T.STEP, ArrowDown: t.done - T.STEP, ArrowLeft: t.done - T.STEP, Home: 0, End: t.hours }[e.key];
    if (to !== undefined) { e.preventDefault(); change(to); paint(); save(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(t); }
  });
  paint();
  return node;
}

const weekday = dateFmt({ weekday: 'long' });
let shownDate = new Date();
export function drawDay(date) {
  shownDate = date;
  day = dateKey(date);
  const isToday = day === dateKey(new Date());
  const name = weekday.format(date);
  $('d-title').textContent = isToday ? tr('today') : name[0].toUpperCase() + name.slice(1);
  $('d-date').textContent = dateFmt(isToday ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' }).format(date);
  drawTotal();
  document.querySelectorAll('#d-grid .task').forEach((n) => n.remove());
  $('d-add').before(...T.listTasks(state, day).map(vessel));
}
const redraw = () => drawDay(shownDate);

// Шторка: новое дело или правка старого
let draft = null;

function showDraft() {
  $('s-hours').textContent = `${num(draft.hours)} ${tr('h')}`;
  const sl = $('s-slider');
  for (const c of [...sl.classList]) if (c.startsWith('k-')) sl.classList.remove(c);
  sl.classList.add(`k-${draft.kind}`);
  sl.style.setProperty('--v', draft.hours / T.DAY_HOURS);
  sl.style.setProperty('--max', maxHours() / T.DAY_HOURS);
  sl.setAttribute('aria-valuenow', draft.hours);
  sl.setAttribute('aria-valuetext', $('s-hours').textContent);
  $('s-end').textContent = draft.from === null ? '' : draft.from + draft.hours > 24 ? tr('s_end_over') : tr('s_until', { t: T.clock(draft.from + draft.hours) });
  const free = T.DAY_HOURS - T.listTasks(state, day).filter((t) => t.id !== draft.id).reduce((n, t) => n + t.hours, 0) - draft.hours;
  $('s-left').textContent = free >= 0 ? tr('s_left', { n: num(free) }) : tr('s_none');
  $('s-error').textContent = '';
}

// Сколько часов ещё можно отдать этому делу: сутки минус остальные дела дня.
function maxHours() {
  const others = T.listTasks(state, day).filter((t) => t.id !== draft.id).reduce((n, t) => n + t.hours, 0);
  return Math.max(T.STEP, T.DAY_HOURS - others);
}

function setHours(h, { bump = true } = {}) {
  const max = maxHours();
  const next = Math.min(max, Math.max(T.STEP, Math.round(h / T.STEP) * T.STEP));
  const hitWall = h > max + T.STEP / 2;
  if (next !== draft.hours) { draft.hours = next; navigator.vibrate?.(4); }
  showDraft();
  if (bump && hitWall && !$('s-slider').classList.contains('wall')) $('s-slider').classList.add('wall');
}

function openSheet(task) {
  const isNew = !task;
  draft = task ? { ...task } : { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name: '', kind: 'goal', hours: 1, from: null, done: 0 };
  $('s-title').textContent = isNew ? tr('s_new') : tr('s_task');
  $('s-name').value = draft.name;
  $('s-from').value = draft.from === null ? '' : String(draft.from);
  $('sheet').querySelectorAll('[name=kind]').forEach((r) => { r.checked = r.value === draft.kind; });
  $('s-save').textContent = isNew ? tr('s_add') : tr('s_save');
  $('s-more-actions').hidden = isNew;
  $('s-full').textContent = T.isFull(draft) ? tr('s_undone') : tr('s_full');
  showDraft();
  // Линия «выезжает» слева до нужного значения
  const sl = $('s-slider');
  sl.classList.add('intro');
  $('sheet').showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => sl.classList.remove('intro')));
}

function commit(next) {
  const error = T.checkTask(state, day, next);
  if (error) { $('s-error').textContent = error; return false; }
  state = T.putTask(state, day, next);
  save();
  $('sheet').close();
  redraw();
  return true;
}

$('s-kinds').append(...Object.entries(T.TASK_KINDS).map(([kind, name]) => el('label', { className: `kind k-${kind}` },
  el('input', { type: 'radio', name: 'kind', value: kind, onchange: () => { draft.kind = kind; showDraft(); } }), el('span', {}, icon(kind), name))));
$('s-from').append(el('option', { value: '', textContent: tr('s_no_time') }), ...Array.from({ length: 48 }, (_, i) => el('option', { value: String(i / 2), textContent: T.clock(i / 2) })));
$('d-add').addEventListener('click', () => {
  if (T.freeHours(state, day) < T.STEP) toast(tr('all_busy'));
  else openSheet(null);
});
$('s-name').addEventListener('input', (e) => { draft.name = e.target.value; $('s-error').textContent = ''; });
$('s-from').addEventListener('change', (e) => { draft.from = e.target.value === '' ? null : Number(e.target.value); showDraft(); });
// Ползунок «Сколько»: тянешь пальцем слева направо, шаг полчаса, до 24 ч.
{
  const sl = $('s-slider');
  const at = (e) => { const r = sl.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * T.DAY_HOURS; };
  sl.addEventListener('pointerdown', (e) => {
    sl.setPointerCapture(e.pointerId);
    sl.classList.add('drag');
    setHours(at(e));
  });
  sl.addEventListener('pointermove', (e) => { if (sl.hasPointerCapture(e.pointerId)) setHours(at(e)); });
  const up = () => { sl.classList.remove('drag', 'wall'); };
  sl.addEventListener('pointerup', up);
  sl.addEventListener('pointercancel', up);
  sl.addEventListener('keydown', (e) => {
    const d = { ArrowRight: T.STEP, ArrowUp: T.STEP, ArrowLeft: -T.STEP, ArrowDown: -T.STEP, PageUp: 1, PageDown: -1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    setHours(draft.hours + d, { bump: false });
  });
}
$('s-close').addEventListener('click', () => $('sheet').close());
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) $('sheet').close(); });
$('s-form').addEventListener('submit', (e) => { e.preventDefault(); commit(draft); });
$('s-full').addEventListener('click', () => {
  const full = !T.isFull(draft);
  if (commit({ ...draft, done: full ? draft.hours : 0 }) && full) document.querySelector(`#d-grid [data-id="${CSS.escape(draft.id)}"]`)?.classList.add('cheer');
});
$('s-delete').addEventListener('click', () => {
  const removed = T.listTasks(state, day).find((t) => t.id === draft.id);
  const removedDay = day;
  state = T.removeTask(state, day, draft.id);
  save();
  $('sheet').close();
  redraw();
  toast(tr('removed', { name: removed.name }), tr('undo'), () => {
    if (T.checkTask(state, removedDay, removed)) { toast(tr('undo_fail')); return; }
    state = T.putTask(state, removedDay, removed);
    save();
    redraw();
  });
});
