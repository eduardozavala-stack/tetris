import assert from 'node:assert/strict';
import { test } from 'node:test';
import { example, minutes, validate } from '../app/scenario.js';

test('acepta el ejemplo y normaliza horarios y capacidades', () => {
  const { scenario, errors } = validate(example);
  assert.deepEqual(errors, {});
  assert.deepEqual(scenario.channels.map(row => row.capacity), [8, 16, 10, 12, 16]);
  assert.equal(scenario.releases[0].time, 630);
  assert.equal(minutes('24:00'), 1440);
  assert.ok(Number.isNaN(minutes('24:01')));
});

test('identifica el campo de ocupación, pedido, solapamiento y retiro inválidos', () => {
  const raw = structuredClone(example);
  raw.channels[0].occupied = 9;
  raw.channels[1].order = '';
  raw.shifts[1].start = '11:59';
  raw.releases[0].channel = 'otro';
  const { errors } = validate(raw);
  assert.deepEqual(Object.keys(errors), ['channels.0.occupied', 'channels.1.order', 'shifts.1.start', 'releases.0.channel']);
});

test('acepta un canal vacío reservado sin confundirlo con ocupación inicial', () => {
  const raw = structuredClone(example);
  raw.channels[0].occupied = 0;
  const { scenario, errors } = validate(raw);
  assert.deepEqual(errors, {});
  assert.deepEqual(scenario.channels[0], { id: 'Canal 01', capacity: 8, occupied: 0, order: 'A' });
});
