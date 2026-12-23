import { t } from './i18n.js?v=10';
// Профиль: имя и цель человека. Только расчёты и проверки, без экрана.
import { weekTotals, KINDS } from './logic.js?v=8';

export const PROFILE_KEY = 'howr.profile';
const VERSION = 1;
const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

// Вернёт текст ошибки или null.
export function checkProfile(p) {
  if (typeof p?.name !== 'string' || p.name.trim().length > 30) return t('pe_name');
  const g = p.goal;
  if (typeof g?.name !== 'string' || !g.name.trim()) return t('pe_goal');
  if (g.name.trim().length > 20) return t('pe_goal_len');
  if (!whole(g.totalHours, 1, 10000)) return t('pe_total');
  if (!whole(g.weekHours, 1, 112)) return t('pe_week');
  if (!whole(g.doneBefore, 0, g.totalHours)) return t('pe_before');
  return null;
}

export function makeProfile({ name, goal }) {
  const p = { version: VERSION, name: name.trim(), goal: { ...goal, name: goal.name.trim() } };
  const error = checkProfile(p);
  if (error) throw new RangeError(error);
  return p;
}

export function parseProfile(text) {
  try {
    const p = JSON.parse(text);
    return p?.version === VERSION && !checkProfile(p) ? p : null;
  } catch {
    return null;
  }
}

export const applyProfile = (state, profile) => (profile ? { ...state, goal: { ...state.goal, ...profile.goal } } : state);

// 168 часов недели: куда ушли прошедшие часы и сколько осталось впереди.
export const WEEK_HOURS = 168;
export function weekSplit(state, now) {
  const totals = weekTotals(state, now);
  const marked = Object.keys(KINDS).reduce((n, k) => n + totals[k], 0);
  const passed = Math.min(WEEK_HOURS, ((now.getDay() + 6) % 7) * 24 + now.getHours());
  const free = Math.max(0, passed - marked);
  const ahead = Math.max(0, WEEK_HOURS - Math.max(passed, marked));
  return { totals, marked, passed, free, ahead };
}
