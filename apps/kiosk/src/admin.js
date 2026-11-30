// admin.js — kiosk administration mode (PIN-gated): list, add, edit,
// delete results and reset rankings per experience or globally.

import {
  api, getAdminPin, setAdminPin, clearAdminPin, formatElapsed,
  getKioskTheme, setKioskTheme, KIOSK_THEMES,
  getVideoConfig, setVideoConfig, VIDEO_MODES, DEFAULT_VIDEO_URL,
} from './api.js';
import { showVideoOverlay } from './video.js';

const THEME_LABELS = { arcade: 'Arcade retro', 'arcade-clean': 'Arcade', classic: 'Original', glass: 'Glassmorphism' };
const VIDEO_MODE_LABELS = { ranking: 'Solo ranking', video: 'Solo vídeo', 'ranking+video': 'Ranking + vídeo' };

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

const msToInput = (ms) => {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

const inputToMs = (v) => {
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(v.trim());
  return m ? (Number(m[1]) * 60 + Number(m[2])) * 1000 : null;
};

// Only the chromatic metro experience produces journey durations.
const ROUTE_EXPERIENCE = 'chromatic';

// Fixed experience list for the "add record" form — the event only runs
// these three. Extend here if a new experience ships.
const EXPERIENCE_IDS = ['screen-reader', 'chromatic', 'comprehension'];

// Active records-table filters — '' means all. Module-level so they survive
// the wholesale re-renders after each admin action.
let recordsFilter = '';
let resultFilter = '';

// Sortable records columns: `type` picks the comparator, `dir` is the
// direction applied on the first click (newest first for Fin).
const SORT_COLUMNS = {
  user: { type: 'str', dir: 'asc' },
  experienceId: { type: 'str', dir: 'asc' },
  routeMinutes: { type: 'num', dir: 'asc' },
  elapsedMs: { type: 'num', dir: 'asc' },
  endedAt: { type: 'date', dir: 'desc' },
};

// Module-level like the filters: the sort survives every re-render.
let recordsSort = { key: 'endedAt', dir: 'desc' };

// Admin sub-screens — only the active one renders. Module-level so it
// survives the wholesale re-renders after each action.
const ADMIN_SECTIONS = [
  ['general', 'General'],
  ['kiosko', 'Kiosko'],
  ['experiencias', 'Experiencias'],
];
let adminSection = 'general';

// Missing values (no routeMinutes, empty endedAt) always sort last.
function sortRecords(list, { key, dir }) {
  const col = SORT_COLUMNS[key];
  if (!col) return list;
  const sign = dir === 'desc' ? -1 : 1;
  const val = (r) => {
    const v = r[key];
    if (v == null || v === '') return null;
    return col.type === 'date' ? Date.parse(v) : v;
  };
  return [...list].sort((a, b) => {
    const va = val(a);
    const vb = val(b);
    const na = va == null || Number.isNaN(va);
    const nb = vb == null || Number.isNaN(vb);
    if (na || nb) return na === nb ? 0 : na ? 1 : -1;
    const cmp =
      col.type === 'str' ? String(va).localeCompare(String(vb)) : va - vb;
    return cmp * sign;
  });
}

function renderPinGate(app, error = '') {
  app.innerHTML = `
    <div class="kiosk admin">
      <main class="admin-card">
        <h1>Administración A11y Experience Center</h1>
        <form id="pin-form">
          <label for="pin-input">PIN de administrador</label>
          <input type="password" id="pin-input" autocomplete="off" ${error ? 'aria-invalid="true"' : ''} aria-describedby="pin-error" />
          <p class="admin-error" id="pin-error" role="alert">${error}</p>
          <button type="submit" class="btn-primary">Entrar</button>
        </form>
        <a href="#/" class="admin-back">← Volver al ranking</a>
      </main>
    </div>
  `;
  document.getElementById('pin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = document.getElementById('pin-input').value;
    setAdminPin(pin);
    const { status } = await api.adminResults();
    if (status === 403 || status === 503) {
      clearAdminPin();
      renderPinGate(app, 'PIN incorrecto');
    } else {
      renderAdmin(app);
    }
  });
  document.getElementById('pin-input').focus();
}

async function renderAdmin(app, notice = '') {
  const { status, data } = await api.adminResults();
  if (status === 403 || status === 503) {
    clearAdminPin();
    renderPinGate(app, 'Sesión expirada. Introduce el PIN de nuevo.');
    return;
  }
  // Feature flags — the public config endpoint; default to the event mode
  // (blind on) when it cannot be read.
  const { data: cfg } = await api.config().catch(() => ({ data: {} }));
  const blindOverlay = cfg.blindOverlay !== false;
  const results = data.results || [];
  const experienceIds = [...new Set(results.map((r) => r.experienceId))];
  const shown = sortRecords(
    results
      .filter((r) => !recordsFilter || r.experienceId === recordsFilter)
      .filter((r) => !resultFilter || (r.result ?? 'completed') === resultFilter),
    recordsSort
  );

  // Sortable column header: button + direction arrow; the active column
  // carries aria-sort so assistive tech announces the order.
  const sortTh = (key, label) => {
    const active = recordsSort.key === key;
    const arrow = active ? (recordsSort.dir === 'desc' ? '▼' : '▲') : '↕';
    const sort = active
      ? ` aria-sort="${recordsSort.dir === 'desc' ? 'descending' : 'ascending'}"`
      : '';
    return `<th scope="col"${sort}><button class="admin-sort${active ? ' active' : ''}" type="button" data-key="${key}">${label} <span class="sort-arrow" aria-hidden="true">${arrow}</span></button></th>`;
  };

  // The route-duration column only appears when at least one record has
  // the data (chromatic results); others stay a plain time listing.
  const showRoute = shown.some((r) => r.routeMinutes != null);
  const videoCfg = getVideoConfig();
  const rows = shown
    .map(
      (r) => `<tr data-pk="${esc(r.partitionKey)}" data-rk="${esc(r.rowKey)}">
        <td>${esc(r.user)}${r.result === 'abandoned' ? ' <span class="admin-dnf">DNF</span>' : ''}${r.result === 'desisted' ? ' <span class="admin-des">DES</span>' : ''}</td>
        <td>${esc(r.experienceId)}</td>
        ${showRoute ? `<td>${r.routeMinutes != null ? `${r.routeMinutes} min` : '—'}</td>` : ''}
        <td>${formatElapsed(r.elapsedMs)}</td>
        <td>${esc((r.endedAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="admin-actions">
          <button class="admin-edit" type="button" aria-label="Editar registro de ${esc(r.user)}">Editar</button>
          <button class="admin-del" type="button" aria-label="Eliminar registro de ${esc(r.user)}">Eliminar</button>
        </td>
      </tr>`
    )
    .join('');

  const sections = {
    general: `
      <section class="admin-add">
        <h2>Añadir registro</h2>
        <form id="add-form" class="admin-form">
          <label class="sr-only" for="add-user">Participante</label>
          <input id="add-user" placeholder="Participante" required />
          <label class="sr-only" for="add-exp">Experiencia</label>
          <select id="add-exp">
            ${EXPERIENCE_IDS.map((id) => `<option value="${esc(id)}">${esc(id)}</option>`).join('')}
          </select>
          <label class="sr-only" for="add-result">Resultado (vacío para completado)</label>
          <select id="add-result">
            <option value="">—</option>
            <option value="abandoned">DNF</option>
          </select>
          <label class="sr-only" for="add-route">Duración del trayecto en minutos (opcional)</label>
          <input id="add-route" type="number" min="1" step="1" placeholder="Ruta (min)" />
          <label class="sr-only" for="add-time">Tiempo en formato minutos dos puntos segundos</label>
          <input id="add-time" placeholder="MM:SS" required pattern="\\d{1,3}:[0-5]\\d" />
          <button type="submit" class="btn-primary">Añadir</button>
        </form>
      </section>

      <section>
        <h2>Registros (${shown.length})</h2>
        <div class="admin-filters">
          <label>Experiencia
            <select id="filter-exp">
              <option value="">Todas</option>
              ${EXPERIENCE_IDS.map((id) => `<option value="${esc(id)}"${id === recordsFilter ? ' selected' : ''}>${esc(id)}</option>`).join('')}
            </select>
          </label>
          <label>Resultado
            <select id="filter-result">
              <option value="">Todos</option>
              <option value="completed"${resultFilter === 'completed' ? ' selected' : ''}>Éxito</option>
              <option value="abandoned"${resultFilter === 'abandoned' ? ' selected' : ''}>DNF</option>
              <option value="desisted"${resultFilter === 'desisted' ? ' selected' : ''}>DES</option>
            </select>
          </label>
          <button id="admin-refresh" class="admin-refresh" type="button">Actualizar</button>
        </div>
        <table class="admin-table">
          <thead><tr>${sortTh('user', 'Participante')}${sortTh('experienceId', 'Experiencia')}${showRoute ? sortTh('routeMinutes', 'Ruta') : ''}${sortTh('elapsedMs', 'Tiempo')}${sortTh('endedAt', 'Fin')}<th scope="col">Acciones</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="${showRoute ? 6 : 5}">Sin registros</td></tr>`}</tbody>
        </table>
      </section>`,

    kiosko: `
      <section class="admin-theme">
        <h2>Tema de pantalla</h2>
        <div class="admin-form" role="group" aria-label="Tema de pantalla">
          ${KIOSK_THEMES.map((t) => `<button class="theme-btn${t === getKioskTheme() ? ' active' : ''}" data-theme="${t}" type="button" aria-pressed="${t === getKioskTheme()}">${THEME_LABELS[t]}</button>`).join('')}
        </div>
        <p class="admin-theme-note">El tema elegido se aplica al volver al ranking y vuelve a Arcade tras cada despliegue.</p>
      </section>

      <section class="admin-video">
        <h2>Visualización</h2>
        <form id="video-form" class="admin-form">
          <div class="video-modes" role="radiogroup" aria-label="Modo de funcionamiento">
            ${VIDEO_MODES.map((m) => `<label><input type="radio" name="video-mode" value="${m}"${videoCfg.mode === m ? ' checked' : ''} /> ${VIDEO_MODE_LABELS[m]}</label>`).join('')}
          </div>
          <label class="sr-only" for="video-cycles">Vueltas del carrusel por cada reproducción del vídeo</label>
          <input id="video-cycles" type="number" min="1" step="1" value="${videoCfg.cycles}" aria-label="Vueltas del carrusel por vídeo" />
          <label class="sr-only" for="video-url">URL del vídeo</label>
          <input id="video-url" type="url" value="${esc(videoCfg.url)}" placeholder="${DEFAULT_VIDEO_URL}" />
          <button type="button" id="video-test">Probar vídeo</button>
        </form>
        <p class="admin-theme-note" id="video-test-status" role="status">El vídeo se sirve desde el PC del stand con <code>npm run dev:kiosk-video</code> (carpeta <code>media/</code>, puerto 8090).</p>
      </section>

      <section class="admin-reset">
        <h2>Resetear</h2>
        ${experienceIds
          .map((id) => `<button class="reset-exp" data-exp="${esc(id)}" type="button">Resetear ${esc(id)}</button>`)
          .join('')}
        <button id="reset-all" class="danger" type="button">Resetear TODO el ranking</button>
      </section>`,

    experiencias: `
      <section class="admin-blind">
        <h2>Blind Buy</h2>
        <button id="blind-toggle" class="admin-toggle${blindOverlay ? ' on' : ''}" type="button" role="switch" aria-checked="${blindOverlay}">
          <span class="admin-toggle-state">Modo no visual: ${blindOverlay ? 'Activado' : 'Desactivado'}</span>
        </button>
        <p class="admin-theme-note">Cuando está activado, la experiencia Blind Buy muestra una pantalla completamente negra desde Continuar hasta el mensaje de enhorabuena. Se aplica a los nuevos participantes.</p>
      </section>`,
  };

  app.innerHTML = `
    <div class="kiosk admin">
      <header class="admin-header">
        <h1>Administración A11y Experience Center</h1>
        <div>
          <a href="#/" class="admin-back">← Ranking</a>
          <button id="admin-logout" type="button">Cerrar sesión</button>
        </div>
      </header>
      <nav class="admin-nav" aria-label="Secciones de administración">
        ${ADMIN_SECTIONS.map(
          ([key, label]) =>
            `<button type="button" class="admin-nav-btn${key === adminSection ? ' active' : ''}" data-section="${key}"${key === adminSection ? ' aria-current="page"' : ''}>${label}</button>`
        ).join('')}
      </nav>
      <main class="admin-main">
        ${notice ? `<p class="admin-notice" role="status">${esc(notice)}</p>` : ''}
        ${sections[adminSection] ?? sections.general}
      </main>
    </div>
  `;

  bindAdmin(app, results);

  // The view re-renders wholesale after each action — return keyboard focus
  // to the screen title so the position is predictable.
  const h1 = app.querySelector('h1');
  h1.setAttribute('tabindex', '-1');
  h1.focus({ preventScroll: true });
}

function bindAdmin(app, results) {
  const showRoute = results.some((r) => r.routeMinutes != null);
  const on = (id, event, handler) =>
    document.getElementById(id)?.addEventListener(event, handler);

  // Screen navigation — always present.
  app.querySelectorAll('.admin-nav-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      adminSection = btn.dataset.section;
      renderAdmin(app);
    })
  );
  on('admin-logout', 'click', () => {
    clearAdminPin();
    location.hash = '#/';
  });

  // --- General screen ---
  on('admin-refresh', 'click', () => renderAdmin(app));
  on('filter-exp', 'change', (e) => {
    recordsFilter = e.target.value;
    renderAdmin(app);
  });
  on('filter-result', 'change', (e) => {
    resultFilter = e.target.value;
    renderAdmin(app);
  });

  // Header sort controls: same column toggles direction, a new column uses
  // its default direction.
  app.querySelectorAll('.admin-sort').forEach((btn) =>
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      recordsSort =
        recordsSort.key === key
          ? { key, dir: recordsSort.dir === 'asc' ? 'desc' : 'asc' }
          : { key, dir: SORT_COLUMNS[key].dir };
      renderAdmin(app);
    })
  );

  const expSelect = document.getElementById('add-exp');
  const addRoute = document.getElementById('add-route');
  if (expSelect && addRoute) {
    // The route field only applies to the chromatic experience.
    const syncRouteField = () => {
      const enabled = expSelect.value === ROUTE_EXPERIENCE;
      addRoute.disabled = !enabled;
      if (!enabled) addRoute.value = '';
    };
    expSelect.addEventListener('change', syncRouteField);
    syncRouteField();
  }

  on('add-form', 'submit', async (e) => {
    e.preventDefault();
    const user = document.getElementById('add-user').value.trim();
    const experienceId = expSelect.value;
    const elapsedMs = inputToMs(document.getElementById('add-time').value);
    const routeRaw = addRoute.value.trim();
    const routeMinutes = addRoute.disabled || routeRaw === '' ? undefined : Number(routeRaw);
    if (
      !user || !experienceId || elapsedMs === null ||
      (routeMinutes !== undefined && (!Number.isFinite(routeMinutes) || routeMinutes <= 0))
    ) return;
    const endedAt = new Date().toISOString();
    const result = document.getElementById('add-result').value;
    const { status } = await api.adminAdd({
      user, experienceId, startedAt: endedAt, endedAt, elapsedMs, routeMinutes,
      ...(result ? { result } : {}),
    });
    renderAdmin(app, status === 201 ? 'Registro añadido' : 'Error al añadir');
  });

  // --- Experiencias screen ---
  on('blind-toggle', 'click', async (e) => {
    const next = e.currentTarget.getAttribute('aria-checked') !== 'true';
    const { status } = await api.adminSetConfig({ blindOverlay: next });
    renderAdmin(
      app,
      status === 200
        ? `Modo no visual ${next ? 'activado' : 'desactivado'}`
        : 'Error al guardar el modo no visual'
    );
  });

  app.querySelectorAll('.admin-del').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const tr = btn.closest('tr');
      if (!confirm('¿Eliminar este registro?')) return;
      await api.adminDelete(tr.dataset.pk, tr.dataset.rk);
      renderAdmin(app, 'Registro eliminado');
    })
  );

  app.querySelectorAll('.admin-edit').forEach((btn) =>
    btn.addEventListener('click', () => {
      const tr = btn.closest('tr');
      const rec = results.find(
        (r) => r.partitionKey === tr.dataset.pk && r.rowKey === tr.dataset.rk
      );
      if (!rec || tr.querySelector('.edit-form')) return;
      tr.innerHTML = `<td colspan="${showRoute ? 6 : 5}">
        <form class="edit-form admin-form">
          <label class="sr-only" for="edit-user">Participante</label>
          <input id="edit-user" value="${esc(rec.user)}" required />
          <label class="sr-only" for="edit-route">Duración del trayecto en minutos (vacío para quitar)</label>
          <input id="edit-route" type="number" min="1" step="1" placeholder="Ruta (min)" value="${rec.routeMinutes ?? ''}"${rec.experienceId === ROUTE_EXPERIENCE ? '' : ' disabled'} />
          <label class="sr-only" for="edit-time">Tiempo en formato minutos dos puntos segundos</label>
          <input id="edit-time" value="${msToInput(rec.elapsedMs)}" required pattern="\\d{1,3}:[0-5]\\d" />
          <button type="submit" class="btn-primary">Guardar</button>
          <button type="button" class="edit-cancel">Cancelar</button>
        </form>
      </td>`;
      tr.querySelector('#edit-user').focus();
      tr.querySelector('.edit-cancel').addEventListener('click', () => renderAdmin(app));
      tr.querySelector('.edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const elapsedMs = inputToMs(tr.querySelector('#edit-time').value);
        // Empty route input clears the duration; a filled one must be >0.
        // Disabled (non-chromatic record) means the field is not sent.
        const routeInput = tr.querySelector('#edit-route');
        const routeRaw = routeInput.value.trim();
        const routeMinutes = routeInput.disabled
          ? undefined
          : routeRaw === '' ? null : Number(routeRaw);
        if (
          elapsedMs === null ||
          (routeMinutes != null && (!Number.isFinite(routeMinutes) || routeMinutes <= 0))
        ) return;
        await api.adminUpdate(rec.partitionKey, rec.rowKey, {
          user: tr.querySelector('#edit-user').value.trim(),
          elapsedMs,
          routeMinutes,
        });
        renderAdmin(app, 'Registro actualizado');
      });
    })
  );

  app.querySelectorAll('.reset-exp').forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!confirm(`¿Resetear el ranking de "${btn.dataset.exp}"?`)) return;
      await api.adminReset(btn.dataset.exp);
      renderAdmin(app, `Ranking de ${btn.dataset.exp} reseteado`);
    })
  );

  app.querySelectorAll('.theme-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      setKioskTheme(btn.dataset.theme);
      renderAdmin(app, `Tema "${THEME_LABELS[btn.dataset.theme]}" guardado`);
    })
  );

  // --- Kiosko screen: video form ---
  const cyclesInput = document.getElementById('video-cycles');
  const urlInput = document.getElementById('video-url');
  if (cyclesInput && urlInput) {
    const selectedVideoMode = () =>
      app.querySelector('input[name="video-mode"]:checked')?.value ?? 'ranking';
    const syncVideoFields = () => {
      cyclesInput.disabled = selectedVideoMode() !== 'ranking+video';
    };
    syncVideoFields();

    // Saves apply on change, like the theme buttons — no submit button to miss.
    const testStatus = document.getElementById('video-test-status');
    const testNote = testStatus.textContent;
    const saveVideo = () => {
      setVideoConfig({
        mode: selectedVideoMode(),
        cycles: Math.trunc(Number(cyclesInput.value)),
        url: urlInput.value,
      });
      testStatus.textContent = 'Configuración de vídeo guardada.';
    };
    document.getElementById('video-form').addEventListener('submit', (e) => e.preventDefault());
    app.querySelectorAll('input[name="video-mode"]').forEach((r) =>
      r.addEventListener('change', () => {
        syncVideoFields();
        saveVideo();
      })
    );
    cyclesInput.addEventListener('change', saveVideo);
    urlInput.addEventListener('change', saveVideo);
    document.getElementById('video-test').addEventListener('click', () => {
      const src = urlInput.value.trim();
      if (!src) return;
      const attempted = showVideoOverlay({
        src,
        onClose: (reason) => {
          testStatus.textContent =
            reason === 'unavailable'
              ? 'No se pudo cargar el vídeo — revisa la URL y que el servidor local esté corriendo.'
              : testNote;
        },
      });
      if (!attempted) {
        testStatus.textContent =
          'No se pudo cargar el vídeo — revisa la URL y que el servidor local esté corriendo.';
      }
    });
  }

  on('reset-all', 'click', async () => {
    if (!confirm('¿Resetear TODOS los rankings? Esta acción no se puede deshacer.')) return;
    await api.adminReset();
    renderAdmin(app, 'Ranking global reseteado');
  });
}

export function renderAdminMode(app) {
  if (!getAdminPin()) {
    renderPinGate(app);
  } else {
    renderAdmin(app);
  }
}
