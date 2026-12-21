import { DAY, PROCESSES } from './scenario.js';

const EPSILON = 1e-8;

function usablePositions(channel, order) {
  return channel.order && channel.order !== order ? 0 : channel.capacity - channel.occupied;
}

function targetFor(channels, order) {
  return channels.find(channel => channel.order === order && usablePositions(channel, order) > 0)
    ?? channels.find(channel => usablePositions(channel, order) > 0);
}

function channelState(channel) {
  if (!channel.order) return 'available';
  return channel.occupied === channel.capacity ? 'full' : 'reserved';
}

function extend(intervals, next, sameState) {
  const previous = intervals.at(-1);
  if (previous && sameState(previous, next)) previous.end = next.end;
  else intervals.push(next);
}

function startProcess(id, orders) {
  return { id, orders, operations: [], index: 0, remaining: orders[0]?.quantity ?? 0, progress: 0, prepared: 0 };
}

function nextOrder(process) {
  return process.orders[process.index]?.id;
}

function placePallet(process, channels) {
  const order = nextOrder(process);
  const target = targetFor(channels, order);
  if (!target) return;
  target.order = order;
  target.occupied++;
  process.prepared++;
  process.remaining--;
  process.progress = 0;
  if (process.remaining === 0) process.remaining = process.orders[++process.index]?.quantity ?? 0;
}

function operatingState(order, resting, rate, usable) {
  if (resting) return 'break';
  if (order === undefined) return 'complete';
  if (rate === 0) return 'off';
  return usable === 0 ? 'blocked' : 'working';
}

export function simulate({ channels: initial, orders, shifts, breaks, releases, tonnesPerPallet }) {
  const channels = initial.map(channel => ({ ...channel }));
  const parallel = tonnesPerPallet !== undefined;
  const processes = parallel
    ? Object.keys(PROCESSES).map(id => startProcess(id, orders.filter(order => (order.process ?? 'extraction') === id)))
    : [startProcess('preparation', orders)];
  const rows = channels.map(channel => ({ id: channel.id, capacity: channel.capacity, intervals: [] }));
  const snapshots = [];
  const events = new Map([[0, []], [DAY, []]]);
  for (const { start, end } of [...shifts, ...breaks]) {
    if (!events.has(start)) events.set(start, []);
    if (!events.has(end)) events.set(end, []);
  }
  for (const { channel, time } of releases) {
    if (!events.has(time)) events.set(time, []);
    events.get(time).push(channel);
  }
  const boundaries = [...events.keys()].sort((a, b) => a - b);

  let boundaryIndex = 0;
  let time = 0;
  let blockedMinutes = 0;

  while (true) {
    if (time === boundaries[boundaryIndex]) {
      for (const id of events.get(time)) {
        const channel = channels.find(item => item.id === id);
        channel.occupied = 0;
        channel.order = '';
      }
      boundaryIndex++;
    }

    const shift = shifts.find(item => item.start <= time && time < item.end);
    const resting = breaks.some(pause => pause.start <= time && time < pause.end);
    const rates = processes.map(process => {
      if (!shift) return 0;
      return parallel ? shift.tonnesPerHour[process.id] / tonnesPerPallet : shift.rate;
    });

    for (const [index, process] of processes.entries()) {
      if (process.progress === 1 && (process.finishedAt === time || (!resting && rates[index] > 0))) {
        placePallet(process, channels);
      }
    }

    const processSnapshots = Object.fromEntries(processes.map((process, index) => {
      const order = nextOrder(process);
      const usable = order === undefined ? 0 : channels.reduce((total, channel) => total + usablePositions(channel, order), 0);
      const state = operatingState(order, resting, rates[index], usable);
      return [process.id, { order, usable, state, prepared: process.prepared }];
    }));
    const currentOrders = new Set(processes.map(nextOrder).filter(order => order !== undefined));
    const free = channels.reduce((total, channel) => total + channel.capacity - channel.occupied, 0);
    const usable = channels.reduce((total, channel) => (
      currentOrders.size && (!channel.order || currentOrders.has(channel.order))
        ? total + channel.capacity - channel.occupied : total
    ), 0);
    const prepared = processes.reduce((total, process) => total + process.prepared, 0);
    snapshots.push({ time, free, usable, prepared, order: nextOrder(processes[0]), state: processSnapshots[processes[0].id].state, processes: processSnapshots });

    if (time === DAY) {
      channels.forEach((channel, index) => {
        rows[index].final = {
          start: DAY, end: DAY, occupied: channel.occupied, order: channel.order,
          state: channelState(channel),
        };
      });
      break;
    }

    const boundary = boundaries[boundaryIndex];
    const finishes = processes.map((process, index) => (
      processSnapshots[process.id].state === 'working'
        ? time + ((1 - process.progress) * 60) / rates[index] : Infinity
    ));
    const nextFinish = Math.min(...finishes);
    const end = nextFinish < boundary - EPSILON ? nextFinish : boundary;
    if (Object.values(processSnapshots).some(item => item.state === 'blocked')) blockedMinutes += end - time;

    for (const [index, process] of processes.entries()) {
      const { state, order } = processSnapshots[process.id];
      extend(process.operations, { start: time, end, state, order }, (a, b) => a.state === b.state && a.order === b.order);
      if (state !== 'working') continue;
      if (finishes[index] <= end + EPSILON) {
        process.progress = 1;
        process.finishedAt = end;
      } else {
        process.progress += ((end - time) / 60) * rates[index];
      }
    }

    for (const [index, channel] of channels.entries()) {
      extend(rows[index].intervals, {
        start: time, end, order: channel.order, occupied: channel.occupied,
        state: channelState(channel),
      }, (a, b) => a.order === b.order && a.occupied === b.occupied);
    }
    time = end;
  }

  const blocked = processes.flatMap(process => process.operations
    .filter(interval => interval.state === 'blocked')
    .map(interval => parallel ? { ...interval, process: process.id } : interval))
    .sort((a, b) => a.start - b.start);
  return {
    operations: processes[0].operations,
    processes: processes.map(({ id, operations, prepared }) => ({ id, operations, prepared })),
    rows, snapshots, blocked, blockedMinutes, prepared: snapshots.at(-1).prepared,
  };
}

export function snapshotAt(items, time) {
  let first = 0;
  let last = items.length;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    if (items[middle].time <= time) first = middle + 1;
    else last = middle;
  }
  return items[first - 1];
}

export function remainingProduction(projection, time) {
  return projection.prepared - snapshotAt(projection.snapshots, time).prepared;
}

export function remainingProductionByProcess(projection, time) {
  const { processes } = snapshotAt(projection.snapshots, time);
  return Object.fromEntries(projection.processes.map(({ id, prepared }) => [id, prepared - processes[id].prepared]));
}
