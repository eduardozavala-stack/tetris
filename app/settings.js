import { example } from './scenario.js';

const sections = {
  channels: {
    title: 'Canales', single: 'canal',
    fields: [['id', 'Canal'], ['capacity', 'Máximo de paletas', 'number'], ['occupied', 'Ocupación inicial', 'number'], ['order', 'Pedido inicial']],
    newRow: { id: '', capacity: 8, occupied: 0, order: '' },
  },
  orders: {
    title: 'Pedidos en orden de preparación', single: 'pedido',
    fields: [['id', 'Pedido'], ['quantity', 'Paletas pendientes', 'number']], newRow: { id: '', quantity: 1 },
  },
  shifts: {
    title: 'Tramos productivos', single: 'tramo productivo',
    fields: [['start', 'Inicio', 'clock'], ['end', 'Fin', 'clock'], ['rate', 'Paletas por hora', 'decimal']], newRow: { start: '', end: '', rate: 6 },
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

export function configure(dialog, scenario, onUpdate) {
  dialog.innerHTML = `
    <header class="dialog-header"><div><p class="eyebrow">Simulación operativa</p><h2 id="settings-title">Configurar escenario</h2></div>
    <button class="button plain" data-action="close" type="button">Cerrar</button></header>
    <form id="scenario-form" novalidate>
      <p class="form-note">Los cambios válidos se proyectan al instante. Usa el formato HH:MM para los horarios.</p>
      <div class="form-sections"></div>
      <footer class="dialog-footer"><button class="button secondary" data-action="reset" type="button">Restablecer ejemplo</button>
      <button class="button primary" data-action="review" type="button">Ver proyección</button></footer>
    </form>`;
  const form = dialog.querySelector('form');
  const content = form.querySelector('.form-sections');
  const inputFor = key => form.querySelector(`[data-key="${key}"]`);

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
    content.innerHTML = Object.entries(sections).map(([group, section]) => `
      <fieldset><legend>${section.title}</legend>
        ${scenario[group].map((row, index) => `
          <div class="form-row">
            ${section.fields.map(([field, label, type]) => {
              const key = `${group}.${index}.${field}`;
              const id = key.replaceAll('.', '-');
              const attributes = type === 'number' || type === 'decimal'
                ? `type="number" step="${type === 'decimal' ? 'any' : '1'}"`
                : type === 'clock' ? 'placeholder="HH:MM"' : type === 'channel' ? 'list="channel-options"' : '';
              return `<label for="${id}">${label}<input id="${id}" data-key="${key}" value="${escapeHtml(row[field])}"
                aria-describedby="${id}-error" ${attributes}><span class="field-error" id="${id}-error"></span></label>`;
            }).join('')}
            <button class="button remove" type="button" data-action="remove" data-group="${group}" data-index="${index}"
              aria-label="Quitar ${section.single} ${index + 1}">×</button>
          </div>`).join('')}
        <button class="button add" type="button" data-action="add" data-group="${group}">+ Añadir ${section.single}</button>
      </fieldset>`).join('') + '<datalist id="channel-options"></datalist>';
    options();
    refresh();
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const key = event.target.dataset.key;
    if (!key) return;
    const [group, index, field] = key.split('.');
    scenario[group][index][field] = event.target.value;
    if (group === 'channels' && field === 'id') options();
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
      Object.assign(scenario, structuredClone(example));
      draw();
    }
    if (action === 'add') {
      scenario[group].push({ ...sections[group].newRow });
      draw();
      inputFor(`${group}.${scenario[group].length - 1}.${sections[group].fields[0][0]}`)?.focus();
    }
    if (action === 'remove') {
      scenario[group].splice(Number(index), 1);
      draw();
      form.querySelector(`[data-action="add"][data-group="${group}"]`)?.focus();
    }
  });

  draw();
}
