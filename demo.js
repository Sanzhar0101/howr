// Придуманная неделя для показа экранов. Уйдёт, когда появится экран отметки часов.
import { addDays, dateKey, emptyState, markHours } from './logic.js?v=8';

const DAY = [[0, 8, 'sleep'], [8, 14, 'study'], [14, 16, 'work'], [16, 18, 'goal'], [19, 22, 'phone']];
const DAY_NO_GOAL = [[0, 7, 'sleep'], [8, 14, 'study'], [14, 16, 'work'], [17, 19, 'phone'], [19, 23, 'phone']];

export function demoState(now) {
  let s = emptyState();
  s.goal = { name: 'ЕНТ', totalHours: 100, weekHours: 15, doneBefore: 26 };
  for (let i = 13; i >= 0; i -= 1) {
    const d = addDays(now, -i);
    const limit = i === 0 ? now.getHours() : 24;
    for (const [from, to, kind] of i % 2 ? DAY : DAY_NO_GOAL) {
      if (from < limit) s = markHours(s, dateKey(d), from, Math.min(to, limit), kind);
    }
  }
  return s;
}
