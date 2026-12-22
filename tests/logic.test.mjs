import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';

const thu = new Date(2026, 11, 24, 13, 20); // четверг, 24 декабря 2026, 13:20
const fill = (state, now, back, from, to, kind) => L.markHours(state, L.dateKey(L.addDays(now, -back)), from, to, kind);

test('неделя начинается с понедельника, в том числе для воскресенья', () => {
  assert.equal(L.dateKey(L.weekDays(thu)[0]), '2026-12-21');
  assert.equal(L.dateKey(L.weekDays(new Date(2026, 11, 27, 23, 59))[0]), '2026-12-21');
  assert.equal(L.dateKey(L.weekDays(new Date(2026, 11, 28, 0, 0))[0]), '2026-12-28');
});

test('в неделе 168 часов, даже если она переходит через Новый год', () => {
  let s = L.emptyState();
  const now = new Date(2026, 11, 31, 12);
  for (const d of L.weekDays(now)) s = L.markHours(s, L.dateKey(d), 0, 24, 'sleep');
  assert.equal(L.weekTotals(s, now).sleep, 168);
  assert.equal(L.dateKey(L.weekDays(now)[6]), '2027-01-03');
});

test('отметка не меняет старое состояние и умеет стирать', () => {
  const a = L.emptyState();
  const b = L.markHours(a, '2026-12-24', 8, 13, 'study');
  assert.deepEqual(a.days, {});
  assert.deepEqual(L.toBlocks(b.days['2026-12-24']), [{ from: 8, to: 13, kind: 'study' }]);
  const c = L.markHours(b, '2026-12-24', 10, 11, null);
  assert.equal(L.toBlocks(c.days['2026-12-24']).length, 2);
});

test('неверные часы и дела не принимаются', () => {
  const s = L.emptyState();
  assert.throws(() => L.markHours(s, '2026-12-24', 5, 5, 'study'));
  assert.throws(() => L.markHours(s, '2026-12-24', 23, 25, 'study'));
  assert.throws(() => L.markHours(s, '2026-12-24', 1, 2, 'toString'));
});

test('план не двигает самолёт, а сделанное дело двигает', () => {
  const slot = { date: '2026-12-24', from: 19, to: 21 };
  const planned = L.addPlan(L.emptyState(), slot);
  assert.equal(L.plannedThisWeek(planned, thu), 2);
  assert.equal(L.goalDone(planned), 0);
  const done = L.confirmPlan(planned, slot);
  assert.equal(L.goalDone(done), 2);
  assert.equal(L.plannedThisWeek(done, thu), 0);
  assert.deepEqual(L.cancelPlan(planned, slot).plans, {});
});

test('двойное нажатие не удваивает план', () => {
  const slot = { date: '2026-12-24', from: 19, to: 21 };
  assert.deepEqual(L.addPlan(L.addPlan(L.emptyState(), slot), slot).plans['2026-12-24'], [19, 20]);
});

test('прогноз: 12 часов за две недели, осталось 62', () => {
  let s = { ...L.emptyState(), goal: { name: 'ЕНТ', totalHours: 100, weekHours: 15, doneBefore: 26 } };
  s = fill(s, thu, 13, 0, 1, 'sleep');
  for (const i of [1, 2, 3, 8, 9, 10]) s = fill(s, thu, i, 19, 21, 'goal');
  const f = L.forecast(s, thu);
  assert.equal(f.done, 38);
  assert.equal(f.left, 62);
  assert.equal(f.perWeek, 6);
  assert.equal(L.dateKey(f.date), L.dateKey(L.addDays(thu, 73)));
  assert.ok(L.forecast(s, thu, 1).date < f.date);
});

test('прогноз без данных не выдумывает дату, а готовая цель уже «села»', () => {
  assert.equal(L.forecast(L.emptyState(), thu).date, null);
  const s = { ...L.emptyState(), goal: { name: 'x', totalHours: 10, weekHours: 5, doneBefore: 12 } };
  assert.equal(L.forecast(s, thu).left, 0);
  assert.equal(L.dateKey(L.forecast(s, thu).date), '2026-12-24');
});

test('один удачный день не завышает темп', () => {
  const s = L.markHours(L.emptyState(), '2026-12-24', 8, 12, 'goal');
  assert.equal(L.forecast(s, thu).perWeek, 4);
});

test('свободное время: берёт привычные часы телефона', () => {
  let s = L.emptyState();
  for (let i = 1; i <= 5; i += 1) s = fill(s, thu, i, 19, 23, 'phone');
  assert.deepEqual(L.findTime(s, thu), { date: '2026-12-24', from: 19, to: 21 });
  assert.deepEqual(L.findTime(s, thu, { maxHours: 4 }), { date: '2026-12-24', from: 19, to: 23 });
});

test('свободное время: мало данных, час прошёл или уже занят', () => {
  let s = fill(fill(L.emptyState(), thu, 1, 19, 21, 'phone'), thu, 2, 19, 21, 'phone');
  assert.equal(L.findTime(s, thu), null);
  s = fill(s, thu, 3, 19, 21, 'phone');
  assert.ok(L.findTime(s, thu));
  assert.equal(L.findTime(s, new Date(2026, 11, 24, 20, 30)), null);
  assert.equal(L.findTime(L.markHours(s, '2026-12-24', 19, 21, 'study'), thu), null);
  assert.equal(L.findTime(L.addPlan(s, { date: '2026-12-24', from: 19, to: 21 }), thu), null);
});

test('данные переживают сохранение, а испорченные не принимаются', () => {
  const s = L.addPlan(L.markHours(L.emptyState(), '2026-12-24', 0, 8, 'sleep'), { date: '2026-12-24', from: 19, to: 21 });
  assert.deepEqual(L.parse(L.serialize(s)), s);
  for (const bad of ['', 'null', '{}', '[1]', L.serialize({ ...s, days: { '2026-12-24': ['sleep'] } }), L.serialize({ ...s, version: 99 })]) {
    assert.equal(L.parse(bad), null);
  }
});

test('час, часа, часов', () => {
  assert.deepEqual([1, 2, 5, 11, 12, 21, 22, 25, 111, 5.5].map(L.hoursWord),
    ['час', 'часа', 'часов', 'часов', 'часов', 'час', 'часа', 'часов', 'часов', 'часа']);
});
