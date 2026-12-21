import { dashboardExample, PROCESSES } from './scenario.js';
import { channelRange, planChannelAssignment, planChannelCreation } from './channel-batches.js';

const sections = {
  channels: {
    title: 'Canales', single: 'canal',
    fields: [['id', 'Canal'], ['capacity', 'Máximo de paletas', 'number'], ['occupied', 'Ocupación inicial', 'number'], ['order', 'Pedido asignado']],
    newRow: { id: '', capacity: 8, occupied: 0, order: '' },
  },
  orders: {
    title: 'Pedidos en orden de preparación', single: 'pedido',
    fields: [['id', 'Pedido'], ['quantity', 'Paletas pendientes', 'number'], ['process', 'Proceso', 'process']], newRow: { id: '', quantity: 1, process: 'extraction' },
  },
  shifts: {
    title: 'Tramos productivos', single: 'tramo productivo',
    fields: [['start', 'Inicio', 'clock'], ['end', 'Fin', 'clock']], newRow: { start: '', end: '', tonnesPerHour: { extraction: 2.7, picking: 2.7 } },
  },
  breaks: {
    title: 'Descansos', single: 'descanso',
    fields: [['start', 'Inicio', 'clock'], ['end', 'Fin', 'clock']], newRow: { start: '', end: '' },
  },
  releases: {
    title: 'Vaciados programados', single: 'vaciado',
    fields: [['channel', 'Canal', 'channel'], ['time', 'Hora de vaciado', 'clock']], newRow: { channel: '', time: '' },
  },
};

export function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function inputMarkup(group, field, type, value, index, accessibleName = '') {
  const key = `${group}.${index}.${field}`;
  const id = key.replaceAll('.', '-');
  if (type === 'process') {
    const options = Object.entries(PROCESSES).map(([process, label]) => (
      `<option value="${process}"${process === (value ?? 'extraction') ? ' selected' : ''}>${label}</option>`
    )).join('');
    return `<select id="${id}" data-key="${key}" aria-describedby="${id}-error">${options}</select>
      <span class="field-error" id="${id}-error"></span>`;
  }
  const attributes = type === 'number' || type === 'decimal'
    ? `type="number" step="${type === 'decimal' ? 'any' : '1'}"`
    : type === 'clock' ? 'placeholder="HH:MM"' : type === 'channel' ? 'list="channel-options"' : '';
  return `<input id="${id}" data-key="${key}" value="${escapeHtml(value)}" ${attributes}
    ${accessibleName ? `aria-label="${escapeHtml(accessibleName)}"` : ''} aria-describedby="${id}-error">
    <span class="field-error" id="${id}-error"></span>`;
}

function removeButton(group, single, index) {
  return `<button class="button remove" type="button" data-action="remove" data-group="${group}" data-index="${index}"
    aria-label="Quitar ${single} ${index + 1}">×</button>`;
}

function rangeFields(prefix) {
  return `<label for="${prefix}-from">Desde<input id="${prefix}-from" type="number" min="1" step="1" data-batch-field></label>
    <label for="${prefix}-to">Hasta<input id="${prefix}-to" type="number" min="1" step="1" data-batch-field></label>`;
}

export function configure(dialog, scenario, onUpdate) {
  dialog.innerHTML = `
    <header class="dialog-header"><div><p class="eyebrow">Simulación operativa</p><h2 id="settings-title">Configurar escenario</h2></div>
    <button class="button plain" data-action="close" type="button">Cerrar</button></header>
    <form id="scenario-form" novalidate>
      <p class="form-note">Los cambios válidos se proyectan al instante. Usa el formato HH:MM para los horarios.</p>
      <div class="form-sections">
        <fieldset class="channel-fieldset"><legend>Canales</legend>
          <div class="channel-tools">
            <div class="channel-actions">
              <button class="button secondary" type="button" data-batch-action="create" aria-controls="channel-create" aria-expanded="false">Crear por rango</button>
              <button class="button secondary" type="button" data-batch-action="select" aria-controls="channel-select" aria-expanded="false">Seleccionar rango</button>
              <button class="button secondary" type="button" data-batch-action="assign" aria-controls="channel-assign" aria-expanded="false">Asignar pedido</button>
            </div>
            <output id="channel-count" aria-live="polite"></output>
          </div>
          <div class="channel-batch" id="channel-create" hidden>
            ${rangeFields('create')}
            <label for="create-capacity">Máximo de paletas<input id="create-capacity" type="number" min="1" step="1" value="8" data-batch-field></label>
            <button class="button primary" type="button" data-batch-action="preview-create">Revisar creación</button>
          </div>
          <div class="channel-batch" id="channel-select" hidden>
            ${rangeFields('select')}
            <button class="button primary" type="button" data-batch-action="select-range">Seleccionar canales</button>
          </div>
          <div class="channel-batch" id="channel-assign" hidden>
            <label for="assign-order">Pedido<select id="assign-order" data-batch-field></select></label>
            <button class="button primary" type="button" data-batch-action="preview-assign">Revisar asignación</button>
          </div>
          <p id="channel-batch-message" class="batch-message" role="status"></p>
          <div id="channel-preview" hidden></div>
          <div id="channel-editor"></div>
          <button class="button add" type="button" data-action="add" data-group="channels">+ Añadir canal</button>
        </fieldset>
        <div class="other-sections"></div>
        <datalist id="channel-options"></datalist>
      </div>
      <footer class="dialog-footer"><button class="button secondary" data-action="reset" type="button">Restablecer ejemplo</button>
      <button class="button primary" data-action="review" type="button">Ver proyección</button></footer>
    </form>`;
  const form = dialog.querySelector('form');
  const content = form.querySelector('.form-sections');
  const inputFor = key => form.querySelector(`[data-key="${key}"]`);
  const selected = new Set();
  const editor = content.querySelector('#channel-editor');
  const preview = content.querySelector('#channel-preview');
  const message = content.querySelector('#channel-batch-message');
  const orderList = content.querySelector('#assign-order');

  function resetPreview() {
    preview.hidden = true;
    preview.replaceChildren();
    message.textContent = '';
  }

  function setMessage(text, error = false) {
    message.textContent = text;
    message.classList.toggle('field-error', error);
  }

  function showTool(tool) {
    resetPreview();
    for (const name of ['create', 'select', 'assign']) {
      const visible = name === tool;
      content.querySelector(`#channel-${name}`).hidden = !visible;
      content.querySelector(`[data-batch-action="${name}"]`).setAttribute('aria-expanded', String(visible));
    }
    if (tool) content.querySelector(`#channel-${tool} [data-batch-field]`).focus();
  }

  function updateSelection() {
    content.querySelector('#channel-count').textContent = `${selected.size} de ${scenario.channels.length} seleccionados`;
    const all = editor.querySelector('#select-all-channels');
    if (!all) return;
    all.checked = selected.size === scenario.channels.length;
    all.indeterminate = selected.size > 0 && !all.checked;
    for (const checkbox of editor.querySelectorAll('[data-channel-index]')) {
      checkbox.checked = selected.has(scenario.channels[Number(checkbox.dataset.channelIndex)]);
    }
  }

  function drawChannels() {
    if (!scenario.channels.length) {
      editor.innerHTML = '<p class="empty-channels">Aún no hay canales configurados.</p>';
      updateSelection();
      return;
    }
    editor.innerHTML = `<div class="channel-table-scroll" tabindex="0" aria-label="Tabla de canales">
      <table class="channel-table">
        <thead><tr><th scope="col"><input type="checkbox" id="select-all-channels" aria-label="Seleccionar todos los canales"></th>
          ${sections.channels.fields.map(([, label]) => `<th scope="col">${label}</th>`).join('')}
          <th scope="col">Quitar</th></tr></thead>
        <tbody>${scenario.channels.map((row, index) => `<tr>
          <td><input type="checkbox" data-channel-index="${index}" aria-label="Seleccionar ${escapeHtml(row.id.trim() || `canal ${index + 1}`)}"></td>
          ${sections.channels.fields.map(([field, label, type]) => `<td>${inputMarkup('channels', field, type, row[field], index, `${label}, fila ${index + 1}`)}</td>`).join('')}
          <td>${removeButton('channels', 'canal', index)}</td></tr>`).join('')}</tbody>
      </table></div>`;
    updateSelection();
  }

  function updateOrders() {
    const chosen = orderList.value;
    const ids = [...new Set(scenario.orders.map(row => row.id.trim()).filter(Boolean))];
    orderList.innerHTML = '<option value="">Elegir pedido</option>' + ids.map(id => (
      `<option value="${escapeHtml(id)}">${escapeHtml(id)}</option>`
    )).join('');
    orderList.value = ids.includes(chosen) ? chosen : '';
  }

  function batchValue(id) {
    return content.querySelector(`#${id}`).value;
  }

  function batchPlan(kind) {
    if (kind === 'create') {
      return planChannelCreation(scenario.channels, batchValue('create-from'), batchValue('create-to'), batchValue('create-capacity'));
    }
    return planChannelAssignment([...selected], scenario.orders, orderList.value);
  }

  function showPreview(kind) {
    resetPreview();
    const plan = batchPlan(kind);
    if (plan.error) {
      setMessage(plan.error, true);
      return;
    }
    const { rows, order } = plan;
    preview.hidden = false;
    const names = rows.map(row => row.id);
    const label = kind === 'create'
      ? `Crear ${rows.length} canales · ${rows[0].capacity} paletas por canal`
      : `Asignar ${rows.length} canales al pedido ${order}`;
    preview.innerHTML = `<p><strong>${escapeHtml(label)}</strong></p>
      <p class="preview-names">${escapeHtml(kind === 'create' && names.length > 2 ? `${names[0]} a ${names.at(-1)}` : names.join(', '))}</p>
      <div class="preview-actions"><button class="button primary" type="button" data-batch-action="confirm-${kind}">${kind === 'create' ? 'Confirmar creación' : 'Confirmar asignación'}</button>
      <button class="button secondary" type="button" data-batch-action="cancel-preview">Cancelar</button></div>`;
    preview.querySelector('button').focus();
  }

  function applyBatch(kind) {
    const plan = batchPlan(kind);
    if (plan.error) {
      resetPreview();
      setMessage(plan.error, true);
      return;
    }
    if (kind === 'create') {
      scenario.channels.push(...plan.rows);
      options();
    } else {
      for (const channel of plan.rows) channel.order = plan.order;
    }
    showTool();
    drawChannels();
    refresh();
    setMessage(kind === 'create' ? `${plan.rows.length} canales creados.` : `${plan.rows.length} canales asignados a ${plan.order}.`);
    content.querySelector(`[data-batch-action="${kind}"]`).focus();
  }

  function refresh() {
    const errors = onUpdate();
    for (const input of content.querySelectorAll('[data-key]')) {
      const error = errors[input.dataset.key];
      if (error) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      document.getElementById(`${input.id}-error`).textContent = error ?? '';
    }
    return errors;
  }

  function options() {
    content.querySelector('#channel-options').innerHTML = scenario.channels
      .filter(channel => channel.id.trim()).map(channel => `<option value="${escapeHtml(channel.id.trim())}"></option>`).join('');
  }

  function draw() {
    content.querySelector('.other-sections').innerHTML = Object.entries(sections).filter(([group]) => group !== 'channels').map(([group, section]) => `
      <fieldset><legend>${section.title}</legend>
        ${scenario[group].map((row, index) => `
          <div class="form-row">
            ${section.fields.map(([field, label, type]) => `<label>${label}${inputMarkup(group, field, type, row[field], index)}</label>`).join('')}
            ${removeButton(group, section.single, index)}
          </div>`).join('')}
        <button class="button add" type="button" data-action="add" data-group="${group}">+ Añadir ${section.single}</button>
      </fieldset>`).join('');
    drawChannels();
    options();
    updateOrders();
    resetPreview();
    refresh();
  }

  editor.addEventListener('change', event => {
    const checkbox = event.target;
    if (checkbox.id === 'select-all-channels') {
      selected.clear();
      if (checkbox.checked) scenario.channels.forEach(channel => selected.add(channel));
    } else if (checkbox.matches('[data-channel-index]')) {
      const channel = scenario.channels[Number(checkbox.dataset.channelIndex)];
      if (checkbox.checked) selected.add(channel);
      else selected.delete(channel);
    } else {
      return;
    }
    resetPreview();
    updateSelection();
  });

  content.addEventListener('click', event => {
    const button = event.target.closest('[data-batch-action]');
    if (!button) return;
    const { batchAction } = button.dataset;
    switch (batchAction) {
      case 'create':
      case 'select':
      case 'assign':
        showTool(button.getAttribute('aria-expanded') === 'true' ? '' : batchAction);
        break;
      case 'select-range': {
        resetPreview();
        const result = channelRange(scenario.channels, batchValue('select-from'), batchValue('select-to'));
        if (result.error) {
          setMessage(result.error, true);
          break;
        }
        selected.clear();
        for (const channel of result.rows) selected.add(channel);
        updateSelection();
        setMessage(`${selected.size} canales seleccionados por rango.`);
        break;
      }
      case 'preview-create':
      case 'preview-assign':
        showPreview(batchAction.slice('preview-'.length));
        break;
      case 'confirm-create':
      case 'confirm-assign':
        applyBatch(batchAction.slice('confirm-'.length));
        break;
      case 'cancel-preview':
        resetPreview();
        content.querySelector('.channel-batch:not([hidden]) button')?.focus();
        break;
    }
  });

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const key = event.target.dataset.key;
    if (event.target.matches('[data-batch-field]')) resetPreview();
    if (!key) return;
    const [group, index, field] = key.split('.');
    scenario[group][index][field] = event.target.value;
    if (group === 'channels' && field === 'id') {
      options();
      editor.querySelector(`[data-channel-index="${index}"]`).setAttribute('aria-label', `Seleccionar ${event.target.value.trim() || `canal ${Number(index) + 1}`}`);
    }
    if (group === 'orders' && field === 'id') updateOrders();
    if (group === 'channels' || group === 'orders') resetPreview();
    refresh();
  });

  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const { action, group, index } = button.dataset;
    if (action === 'close') dialog.close();
    if (action === 'review') {
      const [firstError] = Object.keys(refresh());
      if (firstError) inputFor(firstError)?.focus();
      else dialog.close();
    }
    if (action === 'reset') {
      Object.assign(scenario, structuredClone(dashboardExample));
      selected.clear();
      showTool();
      draw();
    }
    if (action === 'add') {
      scenario[group].push(structuredClone(sections[group].newRow));
      draw();
      inputFor(`${group}.${scenario[group].length - 1}.${sections[group].fields[0][0]}`)?.focus();
    }
    if (action === 'remove') {
      const [removed] = scenario[group].splice(Number(index), 1);
      if (group === 'channels') selected.delete(removed);
      draw();
      form.querySelector(`[data-action="add"][data-group="${group}"]`)?.focus();
    }
  });

  draw();
}
