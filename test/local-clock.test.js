import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { followLocalClock, localMinute } from '../app/local-clock.js';

test('convierte la hora civil con precisión inferior al minuto', () => {
  assert.equal(localMinute(new Date(2026, 11, 20, 12, 40, 30, 500)), 760 + 30 / 60 + 500 / 60000);
});

test('lee el reloj de nuevo al recuperar el foco y tras medianoche', () => {
  const initial = new Date(2026, 11, 20, 23, 59, 59);
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: initial });
  try {
    const page = new EventTarget();
    page.hidden = false;
    const view = new EventTarget();
    view.setInterval = setInterval;
    const samples = [];
    followLocalClock(time => samples.push(time), page, view);
    assert.deepEqual(samples, [localMinute(initial)]);
    mock.timers.tick(1000);
    assert.equal(samples.at(-1), 0);
    page.hidden = true;
    mock.timers.tick(1000);
    assert.equal(samples.length, 2);
    mock.timers.setTime(new Date(2026, 11, 21, 0, 15).getTime());
    page.hidden = false;
    page.dispatchEvent(new Event('visibilitychange'));
    assert.equal(samples.at(-1), 15);
    mock.timers.setTime(new Date(2026, 11, 21, 12, 40).getTime());
    view.dispatchEvent(new Event('focus'));
    assert.equal(samples.at(-1), 760);
  } finally {
    mock.timers.reset();
  }
});
