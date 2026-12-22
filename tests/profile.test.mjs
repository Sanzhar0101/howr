import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js?v=3';
import * as P from '../profile.js';

const good = { name: 'Алекс', goal: { name: 'ЕНТ', totalHours: 100, weekHours: 15, doneBefore: 0 } };

test('хороший профиль проходит, лишние пробелы убираются', () => {
  const p = P.makeProfile({ ...good, name: '  Алекс ', goal: { ...good.goal, name: ' ЕНТ ' } });
  assert.equal(p.name, 'Алекс');
  assert.equal(p.goal.name, 'ЕНТ');
  assert.deepEqual(P.parseProfile(JSON.stringify(p)), p);
});

test('ошибки профиля объясняются словами', () => {
  assert.match(P.checkProfile({ ...good, goal: { ...good.goal, name: ' ' } }), /цели/);
  assert.match(P.checkProfile({ ...good, goal: { ...good.goal, totalHours: 0 } }), /всего/);
  assert.match(P.checkProfile({ ...good, goal: { ...good.goal, weekHours: 1.5 } }), /в неделю/);
  assert.match(P.checkProfile({ ...good, goal: { ...good.goal, doneBefore: 101 } }), /сделано/);
  assert.throws(() => P.makeProfile({ ...good, goal: { ...good.goal, totalHours: -1 } }), RangeError);
});

test('испорченный профиль не роняет приложение', () => {
  assert.equal(P.parseProfile('{oops'), null);
  assert.equal(P.parseProfile(JSON.stringify({ version: 9, ...good })), null);
});

test('цель из профиля подставляется в состояние', () => {
  const s = P.applyProfile(L.emptyState(), P.makeProfile({ ...good, goal: { ...good.goal, name: 'IELTS', doneBefore: 5 } }));
  assert.equal(s.goal.name, 'IELTS');
  assert.equal(L.goalDone(s), 5);
  assert.equal(P.applyProfile(L.emptyState(), null).goal.name, 'Цель');
});

test('168 часов: прошло, отмечено, свободно и впереди', () => {
  const now = new Date(2026, 11, 22, 12, 0); // вторник 12:00 → прошло 36 ч
  let s = L.emptyState();
  s = L.markHours(s, '2026-12-21', 0, 8, 'sleep');
  s = L.markHours(s, '2026-12-21', 20, 23, 'phone');
  const w = P.weekSplit(s, now);
  assert.equal(w.passed, 36);
  assert.equal(w.marked, 11);
  assert.equal(w.free, 25);
  assert.equal(w.ahead, 132);
  assert.equal(w.marked + w.free + w.ahead, P.WEEK_HOURS);
});
