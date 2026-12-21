import { DAY, example, validate } from './scenario.js';
import { simulate } from './simulator.js';
import { configure, escapeHtml as html } from './settings.js';

const states = {
  working: 'Preparando', break: 'En descanso', blocked: 'Bloqueado', off: 'Fuera de horario',
  complete: 'Sin pedidos pendientes', available: 'Disponible', reserved: 'Reservado con espacio', full: 'Lleno',
};
const number = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
const results = document.getElementById('results');
const dialog = document.getElementById('settings');
const scenario = structuredClone(example);
let selectedTime = 600;
let selectedRow = -1;
let projection;
let validScenario;

function clock(time, precise = false) {
  const seconds = Math.min(DAY * 60, Math.round(time * 60));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = value => String(value).padStart(2, '0');
  const extra = precise && seconds % 60 ? `:${pad(seconds % 60)}` : '';
  return `${pad(hours)}:${pad(minutes)}${extra}`;
}

function duration(minutes) {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours} h ${number.format(minutes % 60)} min`;
  }
  return `${number.format(minutes)} min`;
}

function snapshotAt(time) {
  const items = projection.snapshots;
  let first = 0;
  let last = items.length;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    if (items[middle].time <= time) first = middle + 1;
    else last = middle;
  }
  return items[first - 1];
}

function segmentAt(intervals, time) {
  if (time === DAY) return intervals.at(-1);
  return intervals.find(interval => interval.start <= time && time < interval.end);
}

function spanStyle(start, end) {
  return `--left:${(start / DAY) * 100}%;--width:${((end - start) / DAY) * 100}%`;
}

function legend(items) {
  return items.map(state => `<span><i class="dot ${state}" aria-hidden="true"></i>${states[state]}</span>`).join('');
}

function bandsFor(row) {
  const bands = [];
  for (const interval of row.intervals) {
    const last = bands.at(-1);
    if (last?.state === interval.state && last.order === interval.order) last.end = interval.end;
    else bands.push({ ...interval });
  }
  return bands;
}

function band(item, rowIndex) {
  const text = rowIndex < 0
    ? states[item.state]
    : item.order ? `Pedido ${item.order}` : states[item.state];
  const label = `${text}, ${states[item.state]}, ${clock(item.start, true)} a ${clock(item.end, true)}`;
  return `<button type="button" class="band ${item.state}" style="${spanStyle(item.start, item.end)}"
    data-row="${rowIndex}" data-time="${item.start}" data-end="${item.end}" aria-label="${html(label)}">
    <span>${html(text)}</span></button>`;
}

function draw() {
  const { rows, operations, blocked, prepared, blockedMinutes } = projection;
  const firstBlock = blocked[0];
  const total = validScenario.channels.reduce((sum, channel) => sum + channel.capacity, 0);
  if (selectedRow >= rows.length) selectedRow = -1;
  results.innerHTML = `
    <section class="metrics" aria-label="Resumen del día">
      <article class="metric"><p>Capacidad total</p><strong>${total}<small> paletas</small></strong><span>${rows.length} canales configurados</span></article>
      <article class="metric"><p>Preparación prevista</p><strong>${prepared}<small> paletas</small></strong><span>Al cierre de la jornada</span></article>
      <article class="metric alert-metric"><p>Tiempo bloqueado</p><strong>${duration(blockedMinutes)}</strong><span>${firstBlock ? `Primer bloqueo a las ${clock(firstBlock.start, true)}` : 'Sin bloqueos durante el día'}</span></article>
      <article class="metric"><p>Espacio a las <span data-time-label></span></p><strong><span id="usable-count"></span><small> utilizables</small></strong><span id="physical-count"></span></article>
    </section>
    <section class="timeline-card" aria-labelledby="timeline-title">
      <header class="card-header">
        <div><h2 id="timeline-title">Línea de tiempo</h2><p>Estado de preparación y ocupación por canal</p></div>
        <div class="time-control"><label for="time-focus">Hora de consulta <output for="time-focus" data-time-label></output></label>
        <input type="range" id="time-focus" min="0" max="1440" step="any"></div>
      </header>
      <div class="legend" aria-label="Estados de preparación">${legend(['working', 'break', 'blocked', 'off', 'complete'])}</div>
      <div class="timeline-scroll" tabindex="0" aria-label="Desplazar línea de tiempo">
        <div class="timeline">
          <div class="row-label axis-label">Canal</div>
          <div class="axis">${Array.from({ length: 13 }, (_, i) => `<span style="--position:${i / 12 * 100}%">${clock(i * 120)}</span>`).join('')}</div>
          <div class="row-label"><strong>Preparación</strong><span>Estado general</span></div>
          <div class="track">${operations.map(item => band(item, -1)).join('')}</div>
          ${rows.map((row, index) => `
            <div class="row-label"><strong>${html(row.id)}</strong><span id="occupancy-${index}"></span></div>
            <div class="track">${bandsFor(row).map(item => band(item, index)).join('')}</div>`).join('')}
          <div class="cursor-layer"><span class="cursor" aria-hidden="true"></span></div>
        </div>
      </div>
      <div class="legend channel-legend" aria-label="Estados de canal">${legend(['available', 'reserved', 'full'])}</div>
    </section>
    <div class="bottom-grid">
      <section class="card detail-card" aria-labelledby="detail-title">
        <h2 id="detail-title">Detalle del intervalo</h2><div id="detail" aria-live="polite"></div>
      </section>
      <section class="card blocks-card" aria-labelledby="block-title">
        <h2 id="block-title">Bloqueos previstos</h2>
        ${blocked.length ? `<ul>${blocked.map(item => `<li>
          <button class="block-link" type="button" data-row="-1" data-time="${item.start}">
            <span><strong>${clock(item.start, true)} – ${clock(item.end, true)}</strong><small>Pedido ${html(item.order)}</small></span>
            <span class="duration">${duration(item.end - item.start)}</span>
          </button></li>`).join('')}</ul>` : '<p>Todos los pedidos disponen de espacio durante los tramos productivos.</p>'}
      </section>
    </div>`;
  updateSelection();
}

function displayedChannel(index) {
  const row = projection.rows[index];
  const interval = segmentAt(row.intervals, selectedTime);
  if (selectedTime === DAY && (interval.occupied !== row.final.occupied || interval.order !== row.final.order)) {
    return row.final;
  }
  return interval;
}

function updateSelection() {
  const snapshot = snapshotAt(selectedTime);
  const labels = results.querySelectorAll('[data-time-label]');
  labels.forEach(label => { label.textContent = clock(selectedTime, true); });
  const timeInput = results.querySelector('#time-focus');
  timeInput.value = String(selectedTime);
  timeInput.setAttribute('aria-valuetext', clock(selectedTime, true));
  results.querySelector('.cursor').style.left = `${selectedTime / DAY * 100}%`;
  results.querySelector('#usable-count').textContent = snapshot.usable;
  results.querySelector('#physical-count').textContent = `${snapshot.free} posiciones físicas libres`;
  projection.rows.forEach((row, index) => {
    const { occupied } = displayedChannel(index);
    results.querySelector(`#occupancy-${index}`).textContent = `${occupied} / ${row.capacity} paletas`;
  });

  const detail = results.querySelector('#detail');
  if (selectedRow < 0) {
    const item = segmentAt(projection.operations, selectedTime);
    const state = selectedTime === DAY ? snapshot.state : item.state;
    const order = selectedTime === DAY ? snapshot.order : item.order;
    detail.innerHTML = `<p class="detail-status"><i class="dot ${state}" aria-hidden="true"></i>
      <strong>${state === 'blocked' ? 'Bloqueado por falta de espacio' : states[state]}</strong></p>
      <dl><div><dt>Hora</dt><dd>${clock(selectedTime, true)}</dd></div><div><dt>Pedido actual</dt><dd>${html(order || '—')}</dd></div>
      <div><dt>Paletas preparadas</dt><dd>${snapshot.prepared}</dd></div></dl>`;
    return;
  }

  const row = projection.rows[selectedRow];
  const item = displayedChannel(selectedRow);
  const next = validScenario.releases
    .filter(event => event.channel === row.id && event.time > selectedTime)
    .reduce((earliest, event) => Math.min(earliest, event.time), Infinity);
  detail.innerHTML = `<p class="detail-status"><i class="dot ${item.state}" aria-hidden="true"></i>
    <strong>${html(row.id)} · ${states[item.state]}</strong></p>
    <dl><div><dt>Pedido</dt><dd>${html(item.order || '—')}</dd></div>
    <div><dt>Ocupación</dt><dd>${item.occupied} / ${row.capacity} paletas</dd></div>
    <div><dt>Próximo vaciado</dt><dd>${Number.isFinite(next) ? clock(next) : '—'}</dd></div></dl>
    <p class="detail-range">${item.start === item.end ? clock(item.start, true) : `${clock(item.start, true)} – ${clock(item.end, true)}`}</p>`;
}

results.addEventListener('input', event => {
  if (event.target.id !== 'time-focus') return;
  selectedTime = Math.round(Number(event.target.value));
  updateSelection();
});
results.addEventListener('click', event => {
  const button = event.target.closest('[data-time]');
  if (!button) return;
  selectedRow = Number(button.dataset.row);
  selectedTime = Number(button.dataset.time);
  if (event.detail > 0 && button.dataset.end) {
    const bounds = button.getBoundingClientRect();
    if (event.clientX >= bounds.left && event.clientX < bounds.right) {
      selectedTime += (Number(button.dataset.end) - selectedTime) * ((event.clientX - bounds.left) / bounds.width);
    }
  }
  updateSelection();
});

document.getElementById('open-settings').addEventListener('click', () => dialog.showModal());
configure(dialog, scenario, () => {
  const { scenario: valid, errors } = validate(scenario);
  if (Object.keys(errors).length) {
    results.innerHTML = '<p class="card invalid">Corrige los campos indicados en la configuración para ver la proyección.</p>';
  } else {
    validScenario = valid;
    projection = simulate(validScenario);
    draw();
  }
  return errors;
});
