import assert from 'node:assert/strict';
import { test } from 'node:test';
import { example, validate } from '../app/scenario.js';
import { remainingProduction, remainingProductionByProcess, simulate } from '../app/simulator.js';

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

test('la proyección restante descuenta una paleta justo al terminarse', () => {
  const result = project(example);
  assert.equal(remainingProduction(result, 489.99), 42);
  assert.equal(remainingProduction(result, 490), 41);
  assert.equal(remainingProduction(result, 1440), 0);
});

test('un bloqueo actual deja producción prevista después de un vaciado', () => {
  const result = project({
    channels: [{ id: 'único', capacity: 8, occupied: 5, order: 'A' }],
    orders: [{ id: 'B', quantity: 6 }],
    shifts: [{ start: '10:00', end: '12:00', rate: 6 }],
    breaks: [],
    releases: [{ channel: 'único', time: '10:30' }],
  });
  assert.equal(result.blockedMinutes, 30);
  assert.equal(remainingProduction(result, 615), 6);
  assert.equal(remainingProduction(result, 690), 0);
});

test('reserva aunque esté vacío y libera solo el canal vaciado a las 11:00', () => {
  const result = project({
    channels: [
      { id: 'Canal 07', capacity: 8, occupied: 0, order: 'A' },
      { id: 'Canal 08', capacity: 8, occupied: 0, order: 'A' },
    ],
    orders: [{ id: 'B', quantity: 2 }],
    shifts: [{ start: '10:00', end: '13:00', rate: 6 }],
    breaks: [],
    releases: [{ channel: 'Canal 07', time: '11:00' }],
  });
  assert.equal(result.snapshots.find(snapshot => snapshot.time === 600).free, 16);
  assert.equal(result.snapshots.find(snapshot => snapshot.time === 600).usable, 0);
  assert.equal(result.blockedMinutes, 60);
  assert.deepEqual(result.rows[0].intervals.slice(0, 2).map(({ start, order, occupied, state }) => (
    { start, order, occupied, state }
  )), [
    { start: 0, order: 'A', occupied: 0, state: 'reserved' },
    { start: 660, order: '', occupied: 0, state: 'available' },
  ]);
  assert.equal(result.rows[0].intervals.at(-1).order, 'B');
  assert.equal(result.rows[1].intervals.at(-1).order, 'A');
  assert.equal(remainingProduction(result, 660), 2);
});

test('la asignación salta un canal vacío ajeno cuando sí hay un canal libre', () => {
  const result = project({
    channels: [
      { id: 'Canal 01', capacity: 8, occupied: 0, order: 'A' },
      { id: 'Canal 02', capacity: 8, occupied: 0, order: '' },
    ],
    orders: [{ id: 'B', quantity: 1 }],
    shifts: [{ start: '10:00', end: '12:00', rate: 6 }],
    breaks: [],
    releases: [],
  });
  assert.equal(result.rows[0].final.order, 'A');
  assert.equal(result.rows[0].final.occupied, 0);
  assert.equal(result.rows[1].final.order, 'B');
});

test('extracción y picking usan sus propias tasas por tramo y avanzan en paralelo', () => {
  const result = project({
    tonnesPerPallet: 0.45,
    channels: [
      { id: 'uno', capacity: 30, occupied: 0, order: 'A' },
      { id: 'dos', capacity: 30, occupied: 0, order: 'B' },
    ],
    orders: [{ id: 'A', process: 'extraction', quantity: 30 }, { id: 'B', process: 'picking', quantity: 30 }],
    shifts: [
      { start: '10:00', end: '11:00', tonnesPerHour: { extraction: 4.5, picking: 9 } },
      { start: '11:00', end: '12:00', tonnesPerHour: { extraction: 9, picking: 0 } },
    ],
    breaks: [],
    releases: [],
  });
  const hour = result.snapshots.find(snapshot => snapshot.time === 660);
  assert.equal(hour.processes.extraction.prepared, 10);
  assert.equal(hour.processes.picking.prepared, 20);
  assert.equal(hour.processes.picking.state, 'off');
  assert.equal(remainingProduction(result, 660), 20);
  assert.deepEqual(result.processes.map(process => process.prepared), [30, 20]);
});

test('resuelve la competencia simultánea por el último canal sin mezclar pedidos', () => {
  const result = project({
    tonnesPerPallet: 0.45,
    channels: [{ id: 'uno', capacity: 1, occupied: 0, order: '' }],
    orders: [{ id: 'A', process: 'extraction', quantity: 1 }, { id: 'B', process: 'picking', quantity: 1 }],
    shifts: [{ start: '10:00', end: '12:00', tonnesPerHour: { extraction: 4.5, picking: 4.5 } }],
    breaks: [{ start: '10:30', end: '11:00' }],
    releases: [{ channel: 'uno', time: '10:45' }],
  });
  const start = result.snapshots.find(snapshot => snapshot.time === 600);
  assert.equal(start.usable, 1);
  assert.equal(result.rows[0].intervals.find(item => item.start === 606).order, 'A');
  assert.equal(result.rows[0].intervals.find(item => item.start === 645).order, '');
  assert.equal(result.rows[0].intervals.find(item => item.start === 660).order, 'B');
  assert.equal(result.blockedMinutes, 24);
  assert.equal(result.prepared, 2);
});

test('la tasa diaria funciona sin tramos y el pronóstico separa los dos procesos', () => {
  const result = project({
    tonnesPerPallet: 0.45,
    tonnesPerHour: { extraction: 4.5, picking: 9 },
    channels: [
      { id: 'uno', capacity: 20, occupied: 0, order: 'A' },
      { id: 'dos', capacity: 20, occupied: 0, order: 'B' },
    ],
    orders: [{ id: 'A', process: 'extraction', quantity: 20 }, { id: 'B', process: 'picking', quantity: 20 }],
    breaks: [{ start: '00:00', end: '10:00' }, { start: '11:00', end: '24:00' }],
    releases: [],
  });
  assert.deepEqual(remainingProductionByProcess(result, 630), { extraction: 5, picking: 10 });
  assert.equal(remainingProduction(result, 630), 15);
  assert.deepEqual(remainingProductionByProcess(result, 660), { extraction: 0, picking: 0 });
});
