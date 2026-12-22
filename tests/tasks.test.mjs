import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../tasks.js';

const D = '2026-12-22';
const ent = { id: 'a', name: 'ЕНТ', kind: 'goal', hours: 3, from: 13, done: 0 };
const withEnt = () => T.putTask(T.emptyTasks(), D, ent);

test('пустой день: 24 часа, после дела на 3 часа остаётся 21', () => {
  assert.equal(T.freeHours(T.emptyTasks(), D), 24);
  assert.equal(T.freeHours(withEnt(), D), 21);
  assert.equal(T.freeHours(withEnt(), '2026-12-23'), 24);
});

test('заполнение сосуда: полчаса за шаг, не больше полного и не меньше пустого', () => {
  const at = (v) => T.listTasks(T.setDone(withEnt(), D, 'a', v), D)[0];
  assert.equal(at(1.3).done, 1.5);
  assert.equal(at(99).done, 3);
  assert.equal(at(-5).done, 0);
  assert.ok(T.isFull(at(3)));
  assert.ok(!T.isFull(at(2.5)));
});

test('нельзя занять больше 24 часов', () => {
  const s = T.putTask(withEnt(), D, { ...ent, id: 'b', hours: 21, from: null });
  assert.equal(T.freeHours(s, D), 0);
  assert.match(T.checkTask(s, D, { ...ent, id: 'c', hours: 1, from: null }), /24 часа/);
  assert.throws(() => T.putTask(withEnt(), D, { ...ent, id: 'b', hours: 22, from: null }), /21/);
});

test('дела не накладываются, но могут идти подряд', () => {
  const at = (from, hours) => T.checkTask(withEnt(), D, { ...ent, id: 'b', from, hours });
  assert.match(at(15, 1), /ЕНТ/);
  assert.match(at(12, 5), /ЕНТ/);
  assert.equal(at(16, 1), null);
  assert.equal(at(12, 1), null);
  assert.match(at(23, 2), /полуночи/);
  assert.equal(at(22, 2), null);
});

test('правка не спорит сама с собой и не оставляет сделанного больше, чем есть', () => {
  const full = T.setDone(withEnt(), D, 'a', 3);
  const s = T.putTask(full, D, { ...T.listTasks(full, D)[0], hours: 2 });
  assert.equal(T.listTasks(s, D).length, 1);
  assert.equal(T.listTasks(s, D)[0].done, 2);
  assert.equal(T.freeHours(s, D), 22);
});

test('пустое имя, чужой вид и ноль часов не принимаются', () => {
  for (const bad of [{ name: '  ' }, { kind: 'toString' }, { hours: 0 }, { hours: 0.3 }, { hours: NaN }]) {
    assert.ok(T.checkTask(T.emptyTasks(), D, { ...ent, ...bad }));
  }
});

test('удаление возвращает часы, порядок идёт по времени', () => {
  const s = T.putTask(withEnt(), D, { ...ent, id: 'b', name: 'Спорт', from: 8, hours: 1 });
  assert.deepEqual(T.listTasks(s, D).map((t) => t.id), ['b', 'a']);
  assert.equal(T.freeHours(T.removeTask(s, D, 'a'), D), 23);
});

test('сохранение: целые данные читаются, испорченные нет', () => {
  const s = T.setDone(withEnt(), D, 'a', 1.5);
  assert.deepEqual(T.parseTasks(JSON.stringify(s)), s);
  const list = s.days[D];
  for (const bad of ['', '{}', 'null', JSON.stringify({ ...s, days: { [D]: [...list, ...list] } }), JSON.stringify({ ...s, days: { [D]: [{ ...ent, done: 9 }] } }), JSON.stringify({ ...s, days: { [D]: [null] } })]) {
    assert.equal(T.parseTasks(bad), null);
  }
});

test('время пишется привычно', () => {
  assert.deepEqual([0, 9.5, 13, 24].map(T.clock), ['00:00', '09:30', '13:00', '24:00']);
});
