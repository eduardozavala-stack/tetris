import { DAY } from './scenario.js';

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

export function simulate({ channels: initial, orders, shifts, breaks, releases }) {
  const channels = initial.map(channel => ({ ...channel }));
  const operations = [];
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

  let orderIndex = 0;
  let remaining = orders[0]?.quantity ?? 0;
  let prepared = 0;
  let progress = 0;
  let boundaryIndex = 0;
  let time = 0;

  while (true) {
    if (time === boundaries[boundaryIndex]) {
      for (const id of events.get(time)) {
        const channel = channels.find(item => item.id === id);
        channel.occupied = 0;
        channel.order = '';
      }
      boundaryIndex++;
    }

    if (progress >= 1 - EPSILON) {
      const currentOrder = orders[orderIndex].id;
      const target = targetFor(channels, currentOrder);
      target.order = currentOrder;
      target.occupied++;
      prepared++;
      remaining--;
      progress = 0;
      if (remaining === 0) remaining = orders[++orderIndex]?.quantity ?? 0;
    }

    const order = orders[orderIndex]?.id;
    const free = channels.reduce((total, channel) => total + channel.capacity - channel.occupied, 0);
    const usable = order === undefined ? 0 : channels.reduce((total, channel) => total + usablePositions(channel, order), 0);
    const rate = shifts.find(shift => shift.start <= time && time < shift.end)?.rate ?? 0;
    const resting = breaks.some(pause => pause.start <= time && time < pause.end);
    let state = 'working';
    if (resting) state = 'break';
    else if (order === undefined) state = 'complete';
    else if (rate === 0) state = 'off';
    else if (usable === 0) state = 'blocked';
    snapshots.push({ time, free, usable, order, prepared, state });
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
    const secondsPerPallet = 3600 / rate;
    const finish = state === 'working' ? time + ((1 - progress) * secondsPerPallet) / 60 : Infinity;
    const end = finish < boundary - EPSILON ? finish : boundary;
    extend(operations, { start: time, end, state, order }, (a, b) => a.state === b.state && a.order === b.order);
    for (const [index, channel] of channels.entries()) {
      extend(rows[index].intervals, {
        start: time, end, order: channel.order, occupied: channel.occupied,
        state: channelState(channel),
      }, (a, b) => a.order === b.order && a.occupied === b.occupied);
    }
    if (state === 'working') {
      progress = finish <= end + EPSILON ? 1 : progress + ((end - time) / 60) * rate;
    }
    time = end;
  }

  const blocked = operations.filter(interval => interval.state === 'blocked');
  const blockedMinutes = blocked.reduce((total, interval) => total + interval.end - interval.start, 0);
  return { operations, rows, snapshots, blocked, blockedMinutes, prepared };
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
