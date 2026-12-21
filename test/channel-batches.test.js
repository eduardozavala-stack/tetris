import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channelRange, planChannelAssignment, planChannelCreation } from '../app/channel-batches.js';

test('crea 30 canales consecutivos vacíos con capacidad común sin modificar la entrada', () => {
  const initial = [];
  const { rows } = planChannelCreation(initial, '1', '30', '8');
  assert.equal(rows.length, 30);
  assert.deepEqual(rows[0], { id: 'Canal 01', capacity: 8, occupied: 0, order: '' });
  assert.equal(rows.at(-1).id, 'Canal 30');
  assert.equal(rows.reduce((sum, row) => sum + row.capacity, 0), 240);
  assert.deepEqual(initial, []);
});

test('identifica duplicados equivalentes y rangos inválidos', () => {
  const channel = { id: 'Canal 1', capacity: 5, occupied: 0, order: '' };
  assert.match(planChannelCreation([channel], '1', '30', '8').error, /Ya existen: Canal 1/);
  assert.match(planChannelCreation([], '3', '2', '8').error, /rango/);
  assert.match(planChannelCreation([], '1', '1', '0').error, /máximo/);
  assert.match(channelRange([channel], 1, 5).error, /Faltan canales: 2–5/);
  assert.match(channelRange([channel, { ...channel, id: 'Canal 01' }], 1, 1).error, /más de un canal/);
  assert.deepEqual(channelRange([channel], 1, 1).rows, [channel]);
});

test('la previsualización de una asignación conserva ocupaciones y detecta conflictos', () => {
  const selected = [{ id: 'Canal 07', occupied: 0, order: '' }, { id: 'Canal 08', occupied: 2, order: 'A' }];
  const previous = structuredClone(selected);
  const orders = [{ id: 'A' }, { id: 'B' }];
  assert.equal(planChannelAssignment(selected, orders, 'A').rows.length, 2);
  assert.match(planChannelAssignment(selected, orders, 'B').error, /Canal 08 \(A\)/);
  assert.match(planChannelAssignment(selected, orders, 'C').error, /pedido de la cola/);
  assert.deepEqual(selected, previous);
});
