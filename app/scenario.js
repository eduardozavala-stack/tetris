export const DAY = 1440;
export const PROCESSES = { extraction: 'Extracción', picking: 'Picking' };
export const DEFAULT_PALLET_WEIGHT = 0.45;

export const example = {
  channels: [
    { id: 'Canal 01', capacity: 8, occupied: 5, order: 'A' },
    { id: 'Canal 02', capacity: 16, occupied: 4, order: 'B' },
    { id: 'Canal 03', capacity: 10, occupied: 5, order: 'D' },
    { id: 'Canal 04', capacity: 12, occupied: 12, order: 'E' },
    { id: 'Canal 05', capacity: 16, occupied: 6, order: 'F' },
  ],
  orders: [
    { id: 'B', quantity: 9 }, { id: 'C', quantity: 7 }, { id: 'D', quantity: 3 },
    { id: 'G', quantity: 16 }, { id: 'H', quantity: 7 },
  ],
  shifts: [
    { start: '08:00', end: '12:00', rate: 6 },
    { start: '12:00', end: '18:00', rate: 8 },
    { start: '18:00', end: '21:00', rate: 5 },
  ],
  breaks: [{ start: '09:00', end: '09:30' }, { start: '13:00', end: '13:30' }],
  releases: [
    { channel: 'Canal 01', time: '10:30' }, { channel: 'Canal 02', time: '12:00' },
    { channel: 'Canal 04', time: '13:15' }, { channel: 'Canal 01', time: '16:00' },
    { channel: 'Canal 03', time: '16:30' }, { channel: 'Canal 05', time: '17:00' },
    { channel: 'Canal 02', time: '19:30' },
  ],
};

export const dashboardExample = {
  channels: example.channels,
  breaks: example.breaks,
  releases: example.releases,
  tonnesPerPallet: DEFAULT_PALLET_WEIGHT,
  orders: example.orders.map(order => ({ ...order, process: ['G', 'H'].includes(order.id) ? 'picking' : 'extraction' })),
  tonnesPerHour: { extraction: 2.7, picking: 2.7 },
};

export function minutes(value) {
  if (value === '24:00') return DAY;
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  const [hours, mins] = value.split(':').map(Number);
  return hours * 60 + mins;
}

function number(value) {
  return String(value).trim() === '' ? NaN : Number(value);
}

export function validate(raw) {
  const errors = {};
  const scenario = {};
  const parallel = raw.tonnesPerPallet !== undefined || raw.tonnesPerHour !== undefined;
  if (parallel) {
    scenario.tonnesPerPallet = number(raw.tonnesPerPallet);
    if (!Number.isFinite(scenario.tonnesPerPallet) || scenario.tonnesPerPallet <= 0) {
      errors.tonnesPerPallet = 'Introduce un peso mayor que cero.';
    }
  }
  const fail = (group, index, field, message) => {
    errors[[group, index, field].join('.')] ??= message;
  };
  const ids = new Set();
  scenario.channels = raw.channels.map((row, index) => {
    const id = row.id.trim();
    const order = row.order.trim();
    const capacity = number(row.capacity);
    const occupied = number(row.occupied);
    if (!id || ids.has(id)) fail('channels', index, 'id', 'Introduce un nombre de canal único.');
    ids.add(id);
    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      fail('channels', index, 'capacity', 'Introduce un máximo entero mayor que cero.');
    }
    if (!Number.isSafeInteger(occupied) || occupied < 0 || occupied > capacity) {
      fail('channels', index, 'occupied', 'Introduce una ocupación entre cero y el máximo del canal.');
    }
    if (occupied > 0 && !order) fail('channels', index, 'order', 'Indica el pedido del canal ocupado.');
    return { id, capacity, occupied, order };
  });

  const orderIds = new Set();
  scenario.orders = raw.orders.map((row, index) => {
    const id = row.id.trim();
    const quantity = number(row.quantity);
    if (!id || orderIds.has(id)) fail('orders', index, 'id', 'Introduce un pedido único.');
    orderIds.add(id);
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      fail('orders', index, 'quantity', 'Introduce una cantidad entera mayor que cero.');
    }
    if (!parallel) return { id, quantity };
    const process = row.process ?? 'extraction';
    if (!Object.hasOwn(PROCESSES, process)) fail('orders', index, 'process', 'Selecciona un proceso.');
    return { id, quantity, process };
  });

  function ratesFor(values, errorAt) {
    return Object.fromEntries(Object.keys(PROCESSES).map(process => {
      const rate = number(values?.[process]);
      if (!Number.isFinite(rate) || rate < 0 || !Number.isFinite(rate / scenario.tonnesPerPallet)) {
        errorAt(process, 'Introduce una productividad válida, mayor o igual a cero.');
      }
      return [process, rate];
    }));
  }

  for (const group of ['shifts', 'breaks']) {
    if (group === 'shifts' && raw.tonnesPerHour !== undefined) {
      const tonnesPerHour = ratesFor(raw.tonnesPerHour, (process, message) => {
        errors[`tonnesPerHour.${process}`] = message;
      });
      scenario.shifts = [{ start: 0, end: DAY, tonnesPerHour }];
      continue;
    }
    scenario[group] = raw[group].map((row, index) => {
      const start = minutes(row.start.trim());
      const end = minutes(row.end.trim());
      if (!Number.isFinite(start) || start >= DAY) fail(group, index, 'start', 'Usa una hora entre 00:00 y 23:59.');
      if (!Number.isFinite(end) || end <= start) fail(group, index, 'end', 'Indica una hora posterior al inicio, hasta las 24:00.');
      if (group === 'shifts') {
        if (raw.shifts.slice(0, index).some(previous => minutes(previous.start.trim()) < end && start < minutes(previous.end.trim()))) {
          fail(group, index, 'start', 'Este tramo se solapa con otro tramo productivo.');
        }
      }
      if (group === 'breaks') return { start, end };
      if (!parallel) {
        const rate = number(row.rate);
        if (!Number.isFinite(rate) || rate <= 0) fail(group, index, 'rate', 'Introduce una productividad mayor que cero.');
        return { start, end, rate };
      }
      const tonnesPerHour = ratesFor(row.tonnesPerHour, (process, message) => fail(group, index, process, message));
      return { start, end, tonnesPerHour };
    });
  }

  scenario.releases = raw.releases.map((row, index) => {
    const channel = row.channel.trim();
    const time = minutes(row.time.trim());
    if (!channel || !ids.has(channel)) fail('releases', index, 'channel', 'Selecciona un canal existente.');
    if (!Number.isFinite(time)) fail('releases', index, 'time', 'Usa el formato HH:MM, hasta las 24:00.');
    return { channel, time };
  });
  return { scenario, errors };
}
