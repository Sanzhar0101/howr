import { t, lang } from './i18n.js?v=10';
// Дела дня и сосуды: только расчёты. День: 24 часа, каждое дело забирает из него свои.
export const DAY_HOURS = 24;
export const STEP = 0.5;
export const TASK_KINDS = Object.fromEntries(['goal', 'study', 'work', 'sleep', 'gym', 'food', 'rest', 'other'].map((k) => [k, t(`kind_${k}`)]));

const VERSION = 1;
const isStep = (n) => Number.isFinite(n) && Number.isInteger(n / STEP);

export const emptyTasks = () => ({ version: VERSION, days: {} });
export const listTasks = (s, day) => [...(s.days[day] ?? [])].sort((a, b) => (a.from ?? 99) - (b.from ?? 99));
export const usedHours = (s, day) => listTasks(s, day).reduce((n, t) => n + t.hours, 0);
export const doneHours = (s, day) => listTasks(s, day).reduce((n, t) => n + t.done, 0);
export const freeHours = (s, day) => DAY_HOURS - usedHours(s, day);
export const isFull = (t) => t.done >= t.hours;

// Вернёт текст ошибки или null. При правке дело не спорит само с собой.
export function checkTask(s, day, task) {
  if (!task.name?.trim()) return t('e_name');
  if (!Object.hasOwn(TASK_KINDS, task.kind)) return t('e_kind');
  if (!isStep(task.hours) || task.hours < STEP) return t('e_half');
  const others = listTasks(s, day).filter((t) => t.id !== task.id);
  const free = DAY_HOURS - others.reduce((n, t) => n + t.hours, 0);
  if (task.hours > free) return free ? t('e_free', { n: String(free).replace('.', lang === 'en' ? '.' : ',') }) : t('all_busy');
  if (task.from !== null) {
    if (!isStep(task.from) || task.from < 0 || task.from >= DAY_HOURS) return t('e_start');
    const to = task.from + task.hours;
    if (to > DAY_HOURS) return t('e_midnight');
    const busy = others.find((t) => t.from !== null && task.from < t.from + t.hours && t.from < to);
    if (busy) return t('e_busy', { name: busy.name });
  }
  return null;
}

export function putTask(s, day, task) {
  const error = checkTask(s, day, task);
  if (error) throw new RangeError(error);
  const clean = { id: task.id, name: task.name.trim(), kind: task.kind, hours: task.hours, from: task.from, done: Math.min(task.done ?? 0, task.hours) };
  const old = s.days[day] ?? [];
  const next = old.some((t) => t.id === clean.id) ? old.map((t) => (t.id === clean.id ? clean : t)) : [...old, clean];
  return { ...s, days: { ...s.days, [day]: next } };
}

export function snap(value, hours) {
  return Math.min(hours, Math.max(0, Math.round(value / STEP) * STEP));
}

export function setDone(s, day, id, value) {
  return { ...s, days: { ...s.days, [day]: (s.days[day] ?? []).map((t) => (t.id === id ? { ...t, done: snap(value, t.hours) } : t)) } };
}

export function removeTask(s, day, id) {
  return { ...s, days: { ...s.days, [day]: (s.days[day] ?? []).filter((t) => t.id !== id) } };
}

export function clock(h) {
  const whole = Math.floor(h);
  return `${String(whole).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
}

export function parseTasks(text) {
  try {
    const s = JSON.parse(text);
    if (s?.version !== VERSION || !s.days || typeof s.days !== 'object') return null;
    for (const [day, list] of Object.entries(s.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(list)) return null;
      if (new Set(list.map((t) => t.id)).size !== list.length) return null;
      for (const t of list) {
        if (typeof t.id !== 'string' || typeof t.name !== 'string') return null;
        if (!isStep(t.done) || t.done < 0 || t.done > t.hours || checkTask(s, day, t)) return null;
      }
    }
    return s;
  } catch {
    return null;
  }
}
