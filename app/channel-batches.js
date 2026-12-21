function positiveInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : 0;
}

function bounds(from, to) {
  const first = positiveInteger(from);
  const last = positiveInteger(to);
  if (!first || last < first) return { error: 'Indica un rango ascendente con números enteros positivos.' };
  return { first, last };
}

function channelNumber(id) {
  return positiveInteger(/^canal\s+(\d+)$/i.exec(id.trim())?.[1]);
}

export function numberedChannel(number) {
  return `Canal ${String(number).padStart(2, '0')}`;
}

export function planChannelCreation(channels, from, to, capacityValue) {
  const { first, last, error } = bounds(from, to);
  if (error) return { error };
  const capacity = positiveInteger(capacityValue);
  if (!capacity) return { error: 'Introduce un máximo de paletas entero mayor que cero.' };
  const count = last - first + 1;
  if (count > 1000) return { error: 'Crea hasta 1.000 canales por lote. Divide el rango para continuar.' };
  const duplicates = channels.filter(({ id }) => {
    const number = channelNumber(id);
    return first <= number && number <= last;
  });
  if (duplicates.length) return { error: `Ya existen: ${duplicates.map(({ id }) => id).join(', ')}.` };
  const rows = Array.from({ length: count }, (_, offset) => ({
    id: numberedChannel(first + offset), capacity, occupied: 0, order: '',
  }));
  return { rows };
}

export function channelRange(channels, from, to) {
  const { first, last, error } = bounds(from, to);
  if (error) return { error };
  const matches = new Map();
  for (const channel of channels) {
    const number = channelNumber(channel.id);
    if (number < first || number > last) continue;
    if (matches.has(number)) return { error: `El número ${number} corresponde a más de un canal. Selecciónalos por casilla.` };
    matches.set(number, channel);
  }

  const missing = [];
  let next = first;
  for (const number of [...matches.keys()].sort((a, b) => a - b)) {
    if (next < number) missing.push(next === number - 1 ? next : `${next}–${number - 1}`);
    next = number + 1;
  }
  if (next <= last) missing.push(next === last ? next : `${next}–${last}`);
  if (missing.length) return { error: `Faltan canales: ${missing.join(', ')}.` };
  return { rows: [...matches.values()] };
}

export function planChannelAssignment(selection, orders, order) {
  if (!selection.length) return { error: 'Selecciona al menos un canal.' };
  if (!order || !orders.some(row => row.id.trim() === order)) return { error: 'Elige un pedido de la cola.' };
  const conflicting = selection.filter(channel => channel.order.trim() && channel.order.trim() !== order);
  if (conflicting.length) {
    return { error: `Reservas incompatibles: ${conflicting.map(channel => `${channel.id} (${channel.order.trim()})`).join(', ')}.` };
  }
  const withoutOrder = selection.filter(channel => Number(channel.occupied) > 0 && !channel.order.trim());
  if (withoutOrder.length) {
    return { error: `Identifica el pedido que ya ocupa estos canales: ${withoutOrder.map(({ id }) => id).join(', ')}.` };
  }
  return { rows: selection, order };
}
