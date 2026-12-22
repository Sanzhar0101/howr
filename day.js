// Окно «День»: общий сосуд на 24 часа и сосуды дел, которые заполняются пальцем.
import * as T from './tasks.js?v=3';
import { dateKey } from './logic.js?v=3';

const $ = (id) => document.getElementById(id);
const KEY = 'howr.tasks';
const SVG = 'http://www.w3.org/2000/svg';
const num = (n) => String(n).replace('.', ',');
const range = (t) => (t.from === null ? 'без времени' : `${T.clock(t.from)}–${T.clock(t.from + t.hours)}`);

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
  setTimeout(() => toast('Не удалось прочитать дела. Копия сохранена, начинаем с чистого дня.'), 0);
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
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Не удалось сохранить. Проверь, не включён ли приватный режим.'); }
}

function drawTotal() {
  const free = T.freeHours(state, day);
  const tasks = T.listTasks(state, day);
  $('d-free').textContent = num(free);
  $('d-layers').replaceChildren(...tasks.map((t) => {
    const layer = el('div', { className: `layer k-${t.kind}` }, el('i'));
    layer.style.height = `${(t.hours / T.DAY_HOURS) * 100}%`;
    layer.firstChild.style.height = `${(t.done / t.hours) * 100}%`;
    return layer;
  }));
  const used = T.usedHours(state, day);
  const done = T.doneHours(state, day);
  $('d-total').setAttribute('aria-label', `Свободно ${num(free)} из 24 часов, сделано ${num(done)} из ${num(used)}`);
  $('d-help').hidden = !tasks.length;
  $('d-sum').textContent = !tasks.length ? 'День пока пустой' : done >= used ? 'Всё сделано' : `Сделано ${num(done)} из ${num(used)} ч`;
}

function face(t, over) {
  return el('div', { className: over ? 'face over' : 'face', ariaHidden: over ? 'true' : null },
    el('p', { className: 'count' }, el('b', { textContent: num(t.done) }), el('span', { textContent: `/${num(t.hours)} ч` })),
    el('div', {}, el('p', { className: t.name.split(/\s+/).some((w) => w.length > 10) ? 'name long' : 'name', textContent: t.name }), el('p', { className: 'when', textContent: range(t) })),
    el('div', { className: 'mark' }, icon(t.kind), icon('check')));
}

// Сосуд дела, вариант Б: светлый слой с ручкой — сколько надо, заливка — сколько сделал.
// Шкала сосуда: 12 часов (или больше, если дело длиннее).
const GRIP = 26;
function vessel(task) {
  let t = task;
  const cap = () => Math.max(12, t.hours);
  const node = el('div', { className: `vessel task k-${t.kind}`, tabIndex: 0 },
    el('div', { className: 'need' }), el('div', { className: 'fill' }), el('div', { className: 'grip' }), face(t), face(t, true));
  node.dataset.id = t.id;
  node.setAttribute('role', 'slider');
  node.setAttribute('aria-orientation', 'vertical');
  node.setAttribute('aria-valuemin', 0);

  const paint = (level = t.done) => {
    node.style.setProperty('--level', level / cap());
    node.style.setProperty('--need', t.hours / cap());
    node.classList.toggle('done', T.isFull(t));
    node.querySelectorAll('.count b').forEach((b) => { b.textContent = num(t.done); });
    node.querySelectorAll('.count span').forEach((b) => { b.textContent = `/${num(t.hours)} ч`; });
    node.querySelectorAll('.when').forEach((b) => { b.textContent = range(t); });
    node.setAttribute('aria-valuemax', t.hours);
    node.setAttribute('aria-valuenow', t.done);
    node.setAttribute('aria-valuetext', T.isFull(t) ? `Сделано, ${num(t.hours)} ч` : `Сделано ${num(t.done)} из ${num(t.hours)} часов`);
    node.setAttribute('aria-label', `${t.name}, ${range(t)}. Стрелки: сделано, Page Up и Page Down: сколько надо, Enter: настройки`);
  };
  const cheer = () => {
    node.classList.remove('cheer');
    void node.offsetWidth;
    node.classList.add('cheer');
    navigator.vibrate?.([12, 40, 24]);
    if (t.kind === 'goal') toast(`Самолёт пролетел ещё ${num(t.hours)} ч к цели`);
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
  // Сколько надо: не меньше получаса, и только пока есть свободные часы и время не налезает на другое дело.
  const plan = (value) => {
    let h = Math.min(cap(), Math.max(T.STEP, Math.round(value / T.STEP) * T.STEP));
    const blocked = h > t.hours && T.checkTask(state, day, { ...t, hours: h });
    while (h > t.hours && T.checkTask(state, day, { ...t, hours: h })) h -= T.STEP;
    if (blocked && !node.dataset.warned) { node.dataset.warned = '1'; toast(blocked); }
    if (h === t.hours) return false;
    t = { ...t, hours: h, done: Math.min(t.done, h) };
    state = T.putTask(state, day, t);
    drawTotal();
    navigator.vibrate?.(4);
    return true;
  };

  let drag = null;
  node.addEventListener('pointerdown', (e) => {
    if (e.button || drag) return;
    const box = node.getBoundingClientRect();
    const line = box.bottom - (t.hours / cap()) * box.height;
    const mode = Math.abs(e.clientY - line) <= GRIP ? 'need' : 'done';
    drag = { id: e.pointerId, y: e.clientY, mode, start: mode === 'need' ? t.hours : t.done, height: box.height, moved: false, scale: cap() };
    node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = drag.y - e.clientY;
    if (!drag.moved && Math.abs(dy) < 5) return;
    if (!drag.moved) { drag.moved = true; node.classList.add('held', drag.mode === 'need' ? 'planning' : 'filling'); }
    const raw = drag.start + (dy / drag.height) * drag.scale;
    if (drag.mode === 'need') { plan(raw); paint(); return; }
    const over = raw > t.hours ? raw - t.hours : Math.min(0, raw);
    node.style.setProperty('--pull', Math.max(-1, Math.min(1, over / t.hours)));
    change(raw);
    paint(Math.min(t.hours, Math.max(0, raw)));
  });
  const end = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    node.classList.remove('held', 'planning', 'filling');
    delete node.dataset.warned;
    node.style.setProperty('--pull', 0);
    paint();
    if (moved) save();
    else if (!cancelled) openSheet(t);
  };
  node.addEventListener('pointerup', (e) => end(e, false));
  node.addEventListener('pointercancel', (e) => end(e, true));
  node.addEventListener('keydown', (e) => {
    const to = { ArrowUp: t.done + T.STEP, ArrowRight: t.done + T.STEP, ArrowDown: t.done - T.STEP, ArrowLeft: t.done - T.STEP, Home: 0, End: t.hours }[e.key];
    const need = { PageUp: t.hours + T.STEP, PageDown: t.hours - T.STEP }[e.key];
    if (to !== undefined) { e.preventDefault(); change(to); paint(); save(); }
    else if (need !== undefined) { e.preventDefault(); if (plan(need)) save(); paint(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(t); }
  });
  paint();
  return node;
}

const weekday = new Intl.DateTimeFormat('ru', { weekday: 'long' });
let shownDate = new Date();
export function drawDay(date) {
  shownDate = date;
  day = dateKey(date);
  const isToday = day === dateKey(new Date());
  const name = weekday.format(date);
  $('d-title').textContent = isToday ? 'Сегодня' : name[0].toUpperCase() + name.slice(1);
  $('d-date').textContent = new Intl.DateTimeFormat('ru', isToday ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' }).format(date);
  drawTotal();
  document.querySelectorAll('#d-grid .task').forEach((n) => n.remove());
  $('d-add').before(...T.listTasks(state, day).map(vessel));
}
const redraw = () => drawDay(shownDate);

// Шторка: новое дело или правка старого
let draft = null;

function showDraft() {
  $('s-hours').textContent = `${num(draft.hours)} ч`;
  $('s-less').disabled = draft.hours <= T.STEP;
  $('s-more').disabled = draft.hours >= T.DAY_HOURS;
  $('s-end').textContent = draft.from === null ? '' : draft.from + draft.hours > 24 ? 'не помещается до полуночи' : `до ${T.clock(draft.from + draft.hours)}`;
  const free = T.DAY_HOURS - T.listTasks(state, day).filter((t) => t.id !== draft.id).reduce((n, t) => n + t.hours, 0) - draft.hours;
  $('s-left').textContent = free >= 0 ? `В сутках останется ${num(free)} ч` : 'Столько часов в сутках уже нет';
  $('s-error').textContent = '';
}

function openSheet(task) {
  const isNew = !task;
  draft = task ? { ...task } : { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name: '', kind: 'goal', hours: 1, from: null, done: 0 };
  $('s-title').textContent = isNew ? 'Новое дело' : 'Дело';
  $('s-name').value = draft.name;
  $('s-from').value = draft.from === null ? '' : String(draft.from);
  $('sheet').querySelectorAll('[name=kind]').forEach((r) => { r.checked = r.value === draft.kind; });
  $('s-save').textContent = isNew ? 'Добавить' : 'Сохранить';
  $('s-more-actions').hidden = isNew;
  $('s-full').textContent = T.isFull(draft) ? 'Ещё не сделано' : 'Сделано полностью';
  showDraft();
  $('sheet').showModal();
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
  el('input', { type: 'radio', name: 'kind', value: kind, onchange: () => { draft.kind = kind; $('s-error').textContent = ''; } }), el('span', {}, icon(kind), name))));
$('s-from').append(el('option', { value: '', textContent: 'Без времени' }), ...Array.from({ length: 48 }, (_, i) => el('option', { value: String(i / 2), textContent: T.clock(i / 2) })));
$('d-add').addEventListener('click', () => {
  if (T.freeHours(state, day) < T.STEP) toast('Все 24 часа уже заняты.');
  else openSheet(null);
});
$('s-name').addEventListener('input', (e) => { draft.name = e.target.value; $('s-error').textContent = ''; });
$('s-from').addEventListener('change', (e) => { draft.from = e.target.value === '' ? null : Number(e.target.value); showDraft(); });
$('s-less').addEventListener('click', () => { draft.hours -= T.STEP; showDraft(); });
$('s-more').addEventListener('click', () => { draft.hours += T.STEP; showDraft(); });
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
  toast(`«${removed.name}» удалено`, 'Вернуть', () => {
    if (T.checkTask(state, removedDay, removed)) { toast('Вернуть не получилось: это время уже занято.'); return; }
    state = T.putTask(state, removedDay, removed);
    save();
    redraw();
  });
});
