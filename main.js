import { DAY, dashboardExample, PROCESSES, validate } from './scenario.js';
import { remainingProduction, simulate, snapshotAt } from './simulator.js';
import { followLocalClock, localMinute } from './local-clock.js';
import { configure, escapeHtml as html } from './settings.js';

const states = {
  working: 'Preparando', break: 'En descanso', blocked: 'Bloqueado', off: 'Fuera de horario',
  complete: 'Sin pedidos pendientes', available: 'Disponible', reserved: 'Reservado con espacio', full: 'Lleno',
};
const number = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
const tonnes = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
const results = document.getElementById('results');
const dialog = document.getElementById('settings');
const scenario = structuredClone(dashboardExample);
let nowTime = localMinute();
let selectedTime = nowTime;
let followingNow = true;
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
  const { rows, processes, blocked, prepared, blockedMinutes } = projection;
  const firstBlock = blocked[0];
  const total = validScenario.channels.reduce((sum, channel) => sum + channel.capacity, 0);
  if (selectedRow >= rows.length) selectedRow = -1;
  results.innerHTML = `
    <section class="metrics" aria-label="Resumen del día">
      <article class="metric"><p>Capacidad total</p><strong>${total}<small> paletas</small></strong><span>${rows.length} canales configurados</span></article>
      <article class="metric"><p>Preparación prevista</p><strong>${prepared}<small> paletas</small></strong><span>${tonnes.format(prepared * validScenario.tonnesPerPallet)} t al cierre</span></article>
      <article class="metric now-metric"><p>Producción restante estimada</p><strong><span id="remaining-production"></span><small> paletas</small></strong><span id="remaining-period"></span></article>
      <article class="metric alert-metric"><p>Tiempo con bloqueo</p><strong>${duration(blockedMinutes)}</strong><span>${firstBlock ? `Primer bloqueo a las ${clock(firstBlock.start, true)}` : 'Sin bloqueos durante el día'}</span></article>
      <article class="metric"><p>Espacio a las <span data-time-label></span></p><strong><span id="usable-count"></span><small> utilizables</small></strong><span id="physical-count"></span></article>
    </section>
    <section class="timeline-card" aria-labelledby="timeline-title">
      <header class="card-header">
        <div><h2 id="timeline-title">Línea de tiempo</h2><p>Estado de preparación y ocupación por canal</p></div>
        <div class="time-controls">
          <div class="time-actions"><span id="time-mode" class="time-mode"></span><button id="follow-now" type="button" class="button secondary" hidden>Volver a ahora</button></div>
          <div class="time-control"><label for="time-focus">Hora de consulta <output for="time-focus" data-time-label></output></label>
          <input type="range" id="time-focus" min="0" max="1440" step="1"></div>
        </div>
      </header>
      <div class="legend" aria-label="Estados de preparación">${legend(['working', 'break', 'blocked', 'off', 'complete'])}</div>
      <div class="timeline-scroll" tabindex="0" aria-label="Desplazar línea de tiempo">
        <div class="timeline">
          <div class="row-label axis-label">Canal</div>
          <div class="axis">${Array.from({ length: 13 }, (_, i) => `<span style="--position:${i / 12 * 100}%">${clock(i * 120)}</span>`).join('')}</div>
          ${processes.map(({ id, operations }, index) => `
            <div class="row-label"><strong>${PROCESSES[id]}</strong><span>Preparación</span></div>
            <div class="track">${operations.map(item => band(item, -1 - index)).join('')}</div>`).join('')}
          ${rows.map((row, index) => `
            <div class="row-label"><strong>${html(row.id)}</strong><span id="occupancy-${index}"></span></div>
            <div class="track">${bandsFor(row).map(item => band(item, index)).join('')}</div>`).join('')}
          <div class="cursor-layer">
            <div class="now-cursor"><time id="now-marker"></time></div>
            <div class="cursor" id="manual-marker" hidden><span>Consulta</span></div>
          </div>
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
          <button class="block-link" type="button" data-row="${-1 - processes.findIndex(process => process.id === item.process)}" data-time="${item.start}">
            <span><strong>${clock(item.start, true)} – ${clock(item.end, true)}</strong><small>${PROCESSES[item.process]} · Pedido ${html(item.order)}</small></span>
            <span class="duration">${duration(item.end - item.start)}</span>
          </button></li>`).join('')}</ul>` : '<p>Todos los pedidos disponen de espacio durante los tramos productivos.</p>'}
      </section>
    </div>`;
  refreshLiveTime(localMinute());
  if (!followingNow) updateSelection();
}

function setText(element, value) {
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

function refreshLiveTime(time) {
  nowTime = time;
  const marker = results.querySelector('#now-marker');
  if (!marker) return;
  const label = clock(Math.floor(nowTime));
  marker.dateTime = label;
  setText(marker, `Ahora ${label}`);
  marker.parentElement.style.left = `${nowTime / DAY * 100}%`;
  marker.parentElement.dataset.edge = nowTime > DAY - 120 ? 'end' : 'start';
  const remaining = remainingProduction(projection, nowTime);
  setText(results.querySelector('#remaining-production'), remaining);
  setText(results.querySelector('#remaining-period'), `${tonnes.format(remaining * validScenario.tonnesPerPallet)} t estimadas hasta las 24:00 · Hora local`);
  if (followingNow) {
    selectedTime = nowTime;
    updateSelection();
  }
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
  const snapshot = snapshotAt(projection.snapshots, selectedTime);
  const label = followingNow ? clock(Math.floor(selectedTime)) : clock(selectedTime, true);
  const labels = results.querySelectorAll('[data-time-label]');
  labels.forEach(element => setText(element, label));
  const timeInput = results.querySelector('#time-focus');
  timeInput.value = String(Math.floor(selectedTime));
  timeInput.setAttribute('aria-valuetext', label);
  const marker = results.querySelector('#manual-marker');
  marker.hidden = followingNow;
  marker.style.left = `${selectedTime / DAY * 100}%`;
  marker.dataset.edge = selectedTime > DAY - 120 ? 'end' : 'start';
  results.querySelector('#follow-now').hidden = followingNow;
  setText(results.querySelector('#time-mode'), followingNow ? 'En vivo' : 'Consulta manual');
  setText(results.querySelector('#usable-count'), snapshot.usable);
  setText(results.querySelector('#physical-count'), `${snapshot.free} posiciones físicas libres`);
  projection.rows.forEach((row, index) => {
    const { occupied } = displayedChannel(index);
    setText(results.querySelector(`#occupancy-${index}`), `${occupied} / ${row.capacity} paletas`);
  });

  const detail = results.querySelector('#detail');
  detail.setAttribute('aria-live', followingNow ? 'off' : 'polite');
  if (selectedRow < 0) {
    const process = projection.processes[-selectedRow - 1];
    const { state, order, prepared, usable } = snapshot.processes[process.id];
    detail.innerHTML = `<p class="detail-status"><i class="dot ${state}" aria-hidden="true"></i>
      <strong>${PROCESSES[process.id]} · ${state === 'blocked' ? 'Bloqueado por falta de espacio' : states[state]}</strong></p>
      <dl><div><dt>Hora</dt><dd>${label}</dd></div><div><dt>Pedido actual</dt><dd>${html(order || '—')}</dd></div>
      <div><dt>Paletas preparadas</dt><dd>${prepared}</dd></div><div><dt>Posiciones utilizables</dt><dd>${usable}</dd></div></dl>`;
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
  followingNow = false;
  selectedTime = Number(event.target.value);
  updateSelection();
});
results.addEventListener('click', event => {
  if (event.target.closest('#follow-now')) {
    followingNow = true;
    selectedRow = -1;
    refreshLiveTime(localMinute());
    results.querySelector('#time-focus').focus();
    return;
  }

  const button = event.target.closest('[data-time]');
  if (!button) return;
  followingNow = false;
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

const productivityForm = document.getElementById('productivity-form');
const shiftSelect = document.getElementById('productivity-shift');
const extractionRate = document.getElementById('extraction-rate');
const pickingRate = document.getElementById('picking-rate');
const palletWeight = document.getElementById('pallet-weight');
const productivityMessage = document.getElementById('productivity-message');

function selectedShift() {
  return shiftSelect.value ? scenario.shifts[Number(shiftSelect.value)] : undefined;
}

function loadProductivityRates() {
  const rates = selectedShift()?.tonnesPerHour;
  extractionRate.value = rates?.extraction ?? '';
  pickingRate.value = rates?.picking ?? '';
  for (const input of [extractionRate, pickingRate, productivityForm.querySelector('button')]) input.disabled = !rates;
}

function syncProductivityForm() {
  const previous = shiftSelect.value;
  shiftSelect.replaceChildren(...scenario.shifts.map(({ start, end }, index) => (
    new Option(`${start || '—'} – ${end || '—'}`, String(index))
  )));
  if (previous && Number(previous) < scenario.shifts.length) shiftSelect.value = previous;
  if (!scenario.shifts.length) shiftSelect.append(new Option('Sin tramos', ''));
  shiftSelect.disabled = !scenario.shifts.length;
  palletWeight.value = scenario.tonnesPerPallet;
  palletWeight.disabled = !scenario.shifts.length;
  productivityMessage.textContent = scenario.shifts.length ? '' : 'Añade un tramo en Configurar escenario para definir su productividad.';
  loadProductivityRates();
}

function renderProjection() {
  const { scenario: valid, errors } = validate(scenario);
  if (Object.keys(errors).length) {
    results.innerHTML = '<p class="card invalid">Corrige los campos indicados en la configuración para ver la proyección.</p>';
  } else {
    validScenario = valid;
    projection = simulate(validScenario);
    draw();
  }
  return errors;
}

shiftSelect.addEventListener('change', () => {
  productivityMessage.textContent = '';
  loadProductivityRates();
});
productivityForm.addEventListener('input', () => { productivityMessage.textContent = ''; });
productivityForm.addEventListener('submit', event => {
  event.preventDefault();
  const shift = selectedShift();
  if (!shift) return;
  const weight = palletWeight.valueAsNumber;
  const extraction = extractionRate.valueAsNumber;
  const picking = pickingRate.valueAsNumber;
  if (weight <= 0 || !Number.isFinite(extraction / weight) || !Number.isFinite(picking / weight)) {
    productivityMessage.textContent = 'Introduce un peso positivo y productividades válidas en toneladas por hora.';
    return;
  }
  scenario.tonnesPerPallet = weight;
  shift.tonnesPerHour = { extraction, picking };
  renderProjection();
  productivityMessage.textContent = 'Productividad actualizada.';
});

document.getElementById('open-settings').addEventListener('click', () => dialog.showModal());
configure(dialog, scenario, () => {
  syncProductivityForm();
  return renderProjection();
});

followLocalClock(refreshLiveTime);
