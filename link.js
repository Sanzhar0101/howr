// Связка сосудов с неделей и полётом: только расчёты.
import { dateKey, weekDays, KINDS } from './logic.js?v=5';

const listOf = (tasks, key) => tasks.days[key] ?? [];

// Целые часы, которые задевают дела со временем: 13:30–15:00 задевает 13 и 14.
export function busyHours(tasks, key) {
  const hours = new Set();
  for (const t of listOf(tasks, key)) {
    if (t.from === null) continue;
    for (let h = Math.floor(t.from); h < Math.ceil(t.from + t.hours); h += 1) hours.add(h);
  }
  return [...hours].sort((a, b) => a - b);
}

// Неделя поверх сосудов: где стоит дело, старые отметки часов уступают ему место,
// а сделанные в сосудах часы идут в счёт (state.extra).
export function withTasks(state, tasks) {
  const days = { ...state.days };
  const plans = { ...state.plans };
  const extra = {};
  for (const key of Object.keys(tasks.days)) {
    const busy = new Set(busyHours(tasks, key));
    if (busy.size && days[key]) days[key] = days[key].map((k, h) => (busy.has(h) ? null : k));
    if (busy.size && plans[key]) {
      const left = plans[key].filter((h) => !busy.has(h));
      if (left.length) plans[key] = left;
      else delete plans[key];
    }
    for (const t of listOf(tasks, key)) {
      if (!t.done || !Object.hasOwn(KINDS, t.kind)) continue;
      extra[key] ??= {};
      extra[key][t.kind] = (extra[key][t.kind] ?? 0) + t.done;
    }
  }
  return { ...state, days, plans, extra };
}

// Сколько часов цели уже поставлено в сосуды на эту неделю, но ещё не налито.
export function goalAhead(tasks, now) {
  return weekDays(now).reduce((n, d) => n + listOf(tasks, dateKey(d))
    .filter((t) => t.kind === 'goal').reduce((m, t) => m + t.hours - t.done, 0), 0);
}

// Ближайший сегодняшний сосуд цели со временем, который ещё не полный и не закончился.
export function nextGoal(tasks, now) {
  const hour = now.getHours() + now.getMinutes() / 60;
  return listOf(tasks, dateKey(now))
    .filter((t) => t.kind === 'goal' && t.from !== null && t.done < t.hours && t.from + t.hours > hour)
    .sort((a, b) => a.from - b.from)[0] ?? null;
}

// Где показать дела на полосе дня. Дела со временем стоят на своём месте,
// дела без времени встают в первый свободный промежуток с 8:00 (если нет — с полуночи).
export function placeTasks(list) {
  const slots = new Array(48).fill(false);
  const take = (from, hours) => { for (let i = from * 2; i < (from + hours) * 2; i += 1) slots[i] = true; };
  const fits = (s, n) => s + n <= 48 && slots.slice(s, s + n).every((x) => !x);
  const out = [];
  list.filter((t) => t.from !== null).forEach((t) => { take(t.from, t.hours); out.push({ ...t, at: t.from }); });
  list.filter((t) => t.from === null).forEach((t) => {
    const n = Math.round(t.hours * 2);
    const order = [...Array(48).keys()].map((i) => (i + 16) % 48);
    const s = order.find((i) => fits(i, n));
    if (s === undefined) return;
    take(s / 2, t.hours);
    out.push({ ...t, at: s / 2 });
  });
  return out;
}
