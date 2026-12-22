import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import * as K from '../link.js';

const now = new Date(2026, 11, 22, 12, 15); // вторник, 12:15
const key = L.dateKey(now);
const task = (o) => ({ id: o.name, kind: 'goal', from: null, done: 0, ...o });
const tasks = (list, day = key) => ({ version: 1, days: { [day]: list } });
function base() {
  let s = L.emptyState();
  s.goal = { name: 'ЕНТ', totalHours: 100, weekHours: 15, doneBefore: 10 };
  s = L.markHours(s, key, 0, 8, 'sleep');
  s = L.markHours(s, key, 13, 16, 'phone');
  return s;
}

test('часы, которые задевает дело, считаются по целым часам', () => {
  const t = tasks([task({ name: 'a', hours: 1.5, from: 13.5 }), task({ name: 'b', hours: 2 })]);
  assert.deepEqual(K.busyHours(t, key), [13, 14]);
});

test('дело в сосуде вытесняет старые отметки в своё время', () => {
  const s = K.withTasks(base(), tasks([task({ name: 'ЕНТ', hours: 3, from: 13 })]));
  assert.equal(s.days[key][13], null);
  assert.equal(s.days[key][15], null);
  assert.equal(s.days[key][0], 'sleep');
});

test('налитые часы цели двигают самолёт и неделю, пустой сосуд — нет', () => {
  const empty = K.withTasks(base(), tasks([task({ name: 'ЕНТ', hours: 3, from: 13 })]));
  assert.equal(L.goalDone(empty), 10);
  assert.equal(L.weekTotals(empty, now).goal, 0);
  const half = K.withTasks(base(), tasks([task({ name: 'ЕНТ', hours: 3, from: 13, done: 1.5 })]));
  assert.equal(L.goalDone(half), 11.5);
  assert.equal(L.weekTotals(half, now).goal, 1.5);
  assert.ok(L.forecast(half, now).date, 'появилась дата посадки');
});

test('другие виды идут в итог недели, «Другое» — никуда', () => {
  const s = K.withTasks(base(), tasks([task({ name: 'Англ', kind: 'study', hours: 2, done: 2 }), task({ name: 'x', kind: 'other', hours: 1, done: 1 })]));
  const t = L.weekTotals(s, now);
  assert.equal(t.study, 2);
  assert.equal(t.goal, 0);
  assert.equal(L.goalDone(s), 10);
});

test('связка не портит исходные данные', () => {
  const b = base();
  const before = JSON.stringify(b);
  K.withTasks(b, tasks([task({ name: 'ЕНТ', hours: 3, from: 13, done: 3 })]));
  assert.equal(JSON.stringify(b), before);
});

test('сколько часов цели ещё впереди на неделе', () => {
  const t = tasks([task({ name: 'ЕНТ', hours: 3, from: 13, done: 1 }), task({ name: 'Англ', kind: 'study', hours: 2 })]);
  assert.equal(K.goalAhead(t, now), 2);
  assert.equal(K.goalAhead(tasks([task({ name: 'ЕНТ', hours: 3 })], '2026-12-01'), now), 0);
});

test('ближайший сосуд цели: не полный и ещё не закончился', () => {
  const t = tasks([
    task({ name: 'утро', hours: 2, from: 9 }),
    task({ name: 'полный', hours: 1, from: 14, done: 1 }),
    task({ name: 'вечер', hours: 2, from: 18 }),
    task({ name: 'сейчас', hours: 1, from: 11.5 }),
  ]);
  assert.equal(K.nextGoal(t, now).name, 'сейчас');
  assert.equal(K.nextGoal(tasks([]), now), null);
});

test('«Нашлось время» не предлагает часы, где уже стоит дело', () => {
  let s = L.emptyState();
  for (let i = 1; i <= 5; i += 1) s = L.markHours(s, L.dateKey(L.addDays(now, -i)), 18, 20, 'phone');
  assert.deepEqual(L.findTime(s, now), { date: key, from: 18, to: 20 });
  assert.deepEqual(L.findTime(s, now, { busy: [18] }), { date: key, from: 19, to: 20 });
});

test('дела без времени встают в первый свободный промежуток с 8:00', async () => {
  const { placeTasks } = await import('../link.js');
  const list = [
    { id: 'a', name: 'Учёба', kind: 'study', hours: 2, from: 8, done: 0 },
    { id: 'b', name: 'Зал', kind: 'gym', hours: 1, from: null, done: 0 },
    { id: 'c', name: 'ЕНТ', kind: 'goal', hours: 1.5, from: null, done: 1 },
  ];
  const at = Object.fromEntries(placeTasks(list).map((t) => [t.id, t.at]));
  assert.deepEqual(at, { a: 8, b: 10, c: 11 });
});
