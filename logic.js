// «Мозги» Howr: только расчёты, без экрана. Работает и в браузере, и в тестах Node.
// Даты хранятся ключами 'ГГГГ-ММ-ДД' по местному времени, час: число 0–23.

export const KINDS = {
  sleep: 'Сон',
  study: 'Учёба',
  work: 'Работа',
  goal: 'Цель',
  gym: 'Зал',
  food: 'Питание',
  rest: 'Отдых',
  phone: 'Телефон',
};

export const HOURS_IN_DAY = 24;
const STORE_VERSION = 1;

export function dateKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

// Неделя начинается с понедельника.
export function weekDays(now) {
  const shift = (now.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(now, i - shift));
}

export function emptyState() {
  return {
    version: STORE_VERSION,
    goal: { name: 'Цель', totalHours: 100, weekHours: 15, doneBefore: 0 },
    days: {}, // { дата: [24 значения: ключ из KINDS или null] }
    plans: {}, // { дата: [часы, обещанные цели] }
  };
}

const validHour = (h) => Number.isInteger(h) && h >= 0 && h < HOURS_IN_DAY;
const dayOf = (state, key) => state.days[key] ?? Array(HOURS_IN_DAY).fill(null);
// state.extra: { дата: { вид: часы } } — часы из сосудов, их бывает и по полчаса.
const extraOf = (state, key, kind) => state.extra?.[key]?.[kind] ?? 0;

// Отметить часы [from, to). kind = null стирает отметку.
export function markHours(state, key, from, to, kind) {
  if (!validHour(from) || !Number.isInteger(to) || to <= from || to > HOURS_IN_DAY) {
    throw new RangeError('Неверный промежуток часов');
  }
  if (kind !== null && !Object.hasOwn(KINDS, kind)) throw new RangeError('Неизвестное дело');
  const day = [...dayOf(state, key)];
  day.fill(kind, from, to);
  const plans = { ...state.plans };
  const left = (plans[key] ?? []).filter((h) => h < from || h >= to);
  if (left.length) plans[key] = left;
  else delete plans[key];
  return { ...state, days: { ...state.days, [key]: day }, plans };
}

// Соседние часы с одним делом склеиваются в одну полосу.
export function toBlocks(day) {
  const blocks = [];
  (day ?? []).forEach((kind, h) => {
    if (!kind) return;
    const last = blocks.at(-1);
    if (last && last.kind === kind && last.to === h) last.to = h + 1;
    else blocks.push({ from: h, to: h + 1, kind });
  });
  return blocks;
}

export function groupHours(hours) {
  const blocks = [];
  [...new Set(hours)].sort((a, b) => a - b).forEach((h) => {
    const last = blocks.at(-1);
    if (last && last.to === h) last.to = h + 1;
    else blocks.push({ from: h, to: h + 1 });
  });
  return blocks;
}

export function weekTotals(state, now) {
  const totals = Object.fromEntries(Object.keys(KINDS).map((k) => [k, 0]));
  for (const d of weekDays(now)) {
    const key = dateKey(d);
    for (const kind of dayOf(state, key)) if (kind) totals[kind] += 1;
    for (const kind of Object.keys(totals)) totals[kind] += extraOf(state, key, kind);
  }
  return totals;
}

export function plannedThisWeek(state, now) {
  return weekDays(now).reduce((n, d) => n + (state.plans[dateKey(d)]?.length ?? 0), 0);
}

export function goalDone(state) {
  const marked = Object.values(state.days).flat().filter((k) => k === 'goal').length;
  const extra = Object.keys(state.extra ?? {}).reduce((n, key) => n + extraOf(state, key, 'goal'), 0);
  return state.goal.doneBefore + marked + extra;
}

// Прогноз «посадки». Темп считается по последним 14 дням вместе с сегодняшним.
// Если отметок меньше недели, делим на прошедшие дни, но не меньше чем на 7.
export function forecast(state, now, extraPerDay = 0) {
  const done = goalDone(state);
  const left = Math.max(0, state.goal.totalHours - done);
  const today = dateKey(now);
  const recent = [...new Set([...Object.keys(state.days), ...Object.keys(state.extra ?? {})])]
    .filter((k) => k <= today && k >= dateKey(addDays(now, -13)));
  const goalHours = recent.reduce((n, k) => n + dayOf(state, k).filter((x) => x === 'goal').length + extraOf(state, k, 'goal'), 0);
  let span = 7;
  if (recent.length) {
    const first = recent.sort()[0];
    for (let i = 13; i >= 7; i -= 1) {
      if (dateKey(addDays(now, -i)) >= first) { span = i + 1; break; }
    }
  }
  const perDay = goalHours / span + extraPerDay;
  const base = { done, left, perWeek: (goalHours / span) * 7 };
  if (left === 0) return { ...base, date: addDays(now, 0) };
  if (perDay <= 0) return { ...base, date: null };
  return { ...base, date: addDays(now, Math.ceil(left / perDay - 1e-9)) };
}

// «Нашлось время»: самый длинный кусок сегодняшнего вечера, который обычно съедает телефон.
// Час подходит, если за последние 14 дней он отмечен хотя бы 3 раза и минимум в половине случаев был телефон.
export function findTime(state, now, { maxHours = 2, minDays = 3, busy = [] } = {}) {
  const key = dateKey(now);
  const today = dayOf(state, key);
  const planned = state.plans[key] ?? [];
  const free = [];
  for (let h = now.getHours() + 1; h < HOURS_IN_DAY; h += 1) {
    if (today[h] || planned.includes(h) || busy.includes(h)) continue;
    let seen = 0;
    let phone = 0;
    for (let i = 1; i <= 14; i += 1) {
      const kind = state.days[dateKey(addDays(now, -i))]?.[h];
      if (!kind) continue;
      seen += 1;
      if (kind === 'phone') phone += 1;
    }
    if (seen >= minDays && phone / seen >= 0.5) free.push(h);
  }
  const best = groupHours(free).sort((a, b) => b.to - b.from - (a.to - a.from) || a.from - b.from)[0];
  return best ? { date: key, from: best.from, to: Math.min(best.to, best.from + maxHours) } : null;
}

export function addPlan(state, { date, from, to }) {
  const hours = new Set(state.plans[date] ?? []);
  for (let h = from; h < to; h += 1) if (validHour(h)) hours.add(h);
  return { ...state, plans: { ...state.plans, [date]: [...hours].sort((a, b) => a - b) } };
}

export function cancelPlan(state, { date, from, to }) {
  const plans = { ...state.plans };
  const left = (plans[date] ?? []).filter((h) => h < from || h >= to);
  if (left.length) plans[date] = left;
  else delete plans[date];
  return { ...state, plans };
}

// План становится сделанным только здесь: до этого самолёт стоит на месте.
export function confirmPlan(state, { date, from, to }) {
  return markHours(state, date, from, to, 'goal');
}

export function serialize(state) {
  return JSON.stringify(state);
}

// Испорченные данные не роняют приложение: вернётся null, а решать, что делать, будет экран.
export function parse(text) {
  try {
    const s = JSON.parse(text);
    const goalOk = s?.goal && typeof s.goal.name === 'string'
      && ['totalHours', 'weekHours', 'doneBefore'].every((k) => Number.isFinite(s.goal[k]) && s.goal[k] >= 0);
    const isDate = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
    const daysOk = s?.days && typeof s.days === 'object' && Object.entries(s.days).every(([k, d]) => isDate(k)
      && Array.isArray(d) && d.length === HOURS_IN_DAY && d.every((x) => x === null || Object.hasOwn(KINDS, x)));
    const plansOk = s?.plans && typeof s.plans === 'object' && Object.entries(s.plans).every(([k, p]) => isDate(k)
      && Array.isArray(p) && p.every(validHour));
    return s?.version === STORE_VERSION && goalOk && daysOk && plansOk ? s : null;
  } catch {
    return null;
  }
}

// 1 час, 2 часа, 5 часов, 5,5 часа
export function hoursWord(n) {
  if (!Number.isInteger(n)) return 'часа';
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return 'час';
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'часа';
  return 'часов';
}
