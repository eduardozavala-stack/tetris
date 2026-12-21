import assert from 'node:assert/strict';
import { test } from 'node:test';
import { example, validate } from '../app/scenario.js';
import { simulate } from '../app/simulator.js';

function project(raw) {
  const { scenario, errors } = validate(raw);
  assert.deepEqual(errors, {});
  return simulate(scenario);
}

test('bloquea el pedido C entre las 10:00 y 10:30 aunque queden posiciones físicas', () => {
  const result = project(example);
  assert.deepEqual(result.blocked[0], { start: 600, end: 630, state: 'blocked', order: 'C' });
  assert.equal(result.blockedMinutes, 30);
  const start = result.snapshots.find(snapshot => snapshot.time === 600);
  assert.ok(start.free > 0);
  assert.equal(start.usable, 0);
  assert.equal(result.snapshots.find(snapshot => snapshot.time === 630).state, 'working');
});

test('vacía a las 09:15 durante el descanso y prepara de nuevo a las 09:30', () => {
  const raw = structuredClone(example);
  raw.releases[0].time = '09:15';
  const result = project(raw);
  assert.equal(result.rows[0].intervals.find(interval => interval.start === 555).state, 'available');
  assert.equal(result.snapshots.find(snapshot => snapshot.time === 555).state, 'break');
  assert.equal(result.snapshots.find(snapshot => snapshot.time === 570).state, 'working');
  assert.ok(result.blocked.every(interval => interval.end <= 540 || interval.start >= 570));
});

test('un pedido puede continuar en otro canal y los vaciados siguen con la cola agotada', () => {
  const result = project({
    channels: [
      { id: 'uno', capacity: 1, occupied: 1, order: 'A' },
      { id: 'dos', capacity: 2, occupied: 0, order: '' },
    ],
    orders: [{ id: 'A', quantity: 1 }],
    shifts: [{ start: '08:00', end: '12:00', rate: 7 }],
    breaks: [],
    releases: [{ channel: 'dos', time: '11:00' }],
  });
  const second = result.rows[1].intervals;
  assert.ok(Math.abs(second[1].start - (480 + 60 / 7)) < 1e-7);
  assert.equal(second[1].order, 'A');
  assert.equal(second.at(-1).start, 660);
  assert.equal(second.at(-1).state, 'available');
  assert.equal(result.operations.at(-1).state, 'complete');
  assert.equal(result.prepared, 1);
});

test('conserva avance de una paleta al pasar de trabajo a descanso', () => {
  const result = project({
    channels: [{ id: 'uno', capacity: 1, occupied: 0, order: '' }],
    orders: [{ id: 'A', quantity: 1 }],
    shifts: [{ start: '08:00', end: '12:00', rate: 6 }],
    breaks: [{ start: '08:04', end: '08:30' }],
    releases: [],
  });
  assert.equal(result.rows[0].intervals.at(-1).start, 516);
  assert.equal(result.prepared, 1);
});
