// tests/kiosk.test.js — presentation rendering and admin helpers

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { formatElapsed, setAdminPin, clearAdminPin, getVideoConfig, setVideoConfig, DEFAULT_VIDEO_URL } from '../api.js';
import { startPresentation, stopPresentation } from '../presentation.js';
import { renderAdminMode } from '../admin.js';

vi.mock('../api.js', async (importOriginal) => {
  const orig = await importOriginal();
  return {
    ...orig,
    api: {
      experiences: vi.fn(async () => ({ status: 200, data: { experiences: ['screen-reader'] } })),
      ranking: vi.fn(async () => ({
        status: 200,
        data: {
          ranking: [
            { user: 'Ana', elapsedMs: 222000, endedAt: '2026-01-01T00:00:00Z' },
            { user: 'Belén', elapsedMs: 240000, endedAt: '2026-01-01T00:01:00Z' },
          ],
        },
      })),
      config: vi.fn(async () => ({ status: 200, data: { blindOverlay: true } })),
      adminSetConfig: vi.fn(async () => ({ status: 200, data: { ok: true } })),
      adminResults: vi.fn(async () => ({ status: 200, data: { results: [] } })),
      adminAdd: vi.fn(async () => ({ status: 201, data: {} })),
      adminUpdate: vi.fn(async () => ({ status: 200, data: { ok: true } })),
      adminDelete: vi.fn(async () => ({ status: 200, data: { ok: true } })),
      adminReset: vi.fn(async () => ({ status: 200, data: { ok: true } })),
    },
  };
});

// jsdom runs on an opaque origin here and Node 22's experimental localStorage
// stub shadows the global — provide a minimal in-memory window.localStorage.
if (!window.localStorage) {
  const store = new Map();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => void store.set(k, String(v)),
      removeItem: (k) => void store.delete(k),
      clear: () => store.clear(),
    },
  });
}

beforeEach(() => {
  stopPresentation();
  clearAdminPin();
  window.localStorage.clear();
  document.body.innerHTML = '<div id="app"></div>';
  vi.useRealTimers();
});

describe('formatElapsed', () => {
  it('formats MM:SS', () => {
    expect(formatElapsed(222000)).toBe('03:42');
    expect(formatElapsed(0)).toBe('00:00');
  });
});

describe('presentation mode', () => {
  it('renders the ranking table from the API', async () => {
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.k-row')).toHaveLength(2);
    });
    const rows = document.querySelectorAll('.k-row');
    expect(rows[0].textContent).toContain('Ana');
    expect(rows[0].textContent).toContain('03:42');
  });

  it('renders the route duration with an emphasized number', async () => {
    const { api } = await import('../api.js');
    api.ranking.mockResolvedValueOnce({
      status: 200,
      data: {
        ranking: [
          { user: 'Ana', elapsedMs: 222000, routeMinutes: 50, endedAt: '2026-01-01T00:00:00Z' },
        ],
      },
    });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.k-row')).toHaveLength(1);
    });
    const route = document.querySelector('.k-route');
    expect(route.textContent).toContain('RUTA');
    expect(route.querySelector('.k-route-num').textContent).toBe('50');
    expect(route.textContent).toContain('MINS.');
  });

  it('marks abandoned runs with a dimmed DNF badge', async () => {
    const { api } = await import('../api.js');
    api.ranking.mockResolvedValueOnce({
      status: 200,
      data: {
        ranking: [
          { user: 'Ana', elapsedMs: 222000, endedAt: '2026-01-01T00:00:00Z', result: 'completed' },
          { user: 'Belén', elapsedMs: 240000, endedAt: '2026-01-01T00:01:00Z', result: 'abandoned' },
        ],
      },
    });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.k-row')).toHaveLength(2);
    });
    const rows = document.querySelectorAll('.k-row');
    expect(rows[1].classList.contains('dnf')).toBe(true);
    expect(rows[1].querySelector('.k-dnf').textContent).toBe('DNF');
    expect(rows[0].querySelector('.k-dnf')).toBeNull();
  });

  it('shows an empty state when there are no results', async () => {
    const { api } = await import('../api.js');
    api.ranking.mockResolvedValueOnce({ status: 200, data: { ranking: [] } });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelector('.k-empty')).not.toBeNull();
    });
  });

  it('clears the offline message when the API recovers', async () => {
    const { api } = await import('../api.js');
    api.experiences.mockRejectedValueOnce(new Error('cold start'));
    vi.useFakeTimers();
    startPresentation();
    await vi.advanceTimersByTimeAsync(0); // settle the failed poll + paint
    expect(document.querySelector('.k-empty')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(5000); // offline fast-retry
    expect(document.querySelectorAll('.k-row')).toHaveLength(2);
    expect(document.querySelector('.k-empty')).toBeNull();
    vi.useRealTimers();
  });
});

describe('manual board navigation', () => {
  it('steps circularly and pauses auto-rotation', async () => {
    const { api } = await import('../api.js');
    api.experiences.mockResolvedValueOnce({
      status: 200,
      data: { experiences: ['screen-reader', 'chromatic'] },
    });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.k-row')).toHaveLength(2);
    });
    const next = document.getElementById('k-next');
    const prev = document.getElementById('k-prev');
    next.click();
    expect(document.querySelector('.k-index').textContent).toBe('2/2');
    next.click(); // wraps around to the first board
    expect(document.querySelector('.k-index').textContent).toBe('1/2');
    prev.click();
    expect(document.querySelector('.k-index').textContent).toBe('2/2');
    expect(document.getElementById('k-rotate-toggle').textContent).toBe('Reanudar rotación');
  });
});

describe('new record arrival', () => {
  it('jumps to the board that received the new record', async () => {
    const { api } = await import('../api.js');
    api.experiences.mockResolvedValue({
      status: 200,
      data: { experiences: ['screen-reader', 'chromatic'] },
    });
    const base = [{ user: 'Ana', elapsedMs: 222000, endedAt: '2026-01-01T00:00:00Z' }];
    api.ranking.mockImplementation(async (id) => ({ status: 200, data: { ranking: base } }));
    vi.useFakeTimers();
    startPresentation();
    await vi.advanceTimersByTimeAsync(0);
    const boardEl = document.querySelector('.kiosk-board');
    const before = boardEl.textContent;
    // The new record lands on the board that is NOT being displayed.
    const target = before.includes('BLIND') ? 'chromatic' : 'screen-reader';
    api.ranking.mockImplementation(async (id) => ({
      status: 200,
      data: {
        ranking:
          id === target
            ? [...base, { user: 'Belén', elapsedMs: 240000, endedAt: '2026-01-01T00:05:00Z' }]
            : base,
      },
    }));
    await vi.advanceTimersByTimeAsync(15000);
    expect(boardEl.textContent).not.toBe(before);
    expect(boardEl.textContent).toContain(target === 'chromatic' ? 'COLOR TRAP' : 'BLIND BUY');
    vi.useRealTimers();
  });
});

describe('video config', () => {
  it('defaults to ranking mode, 1 cycle and the local server URL', () => {
    expect(getVideoConfig()).toEqual({ mode: 'ranking', cycles: 1, url: DEFAULT_VIDEO_URL });
  });

  it('persists mode, cycles and url; sanitizes invalid cycles', () => {
    setVideoConfig({ mode: 'ranking+video', cycles: 3, url: 'http://localhost:8090/x.mp4' });
    expect(getVideoConfig()).toEqual({ mode: 'ranking+video', cycles: 3, url: 'http://localhost:8090/x.mp4' });
    setVideoConfig({ mode: 'video', cycles: 0, url: '' });
    expect(getVideoConfig().cycles).toBe(1);
  });
});

describe('video overlay', () => {
  it('stays hidden when the source never becomes playable', async () => {
    setVideoConfig({ mode: 'video', cycles: 1, url: 'http://localhost:8090/v.mp4' });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelector('.video-overlay')).not.toBeNull();
    });
    // jsdom never fires 'canplay' — after the timeout the overlay gives up.
    vi.useFakeTimers();
    await vi.advanceTimersByTimeAsync(4500);
    expect(document.querySelector('.video-overlay').hidden).toBe(true);
    vi.useRealTimers();
  });

  it('survives an aborted play (our own pause) but breaks on real errors', async () => {
    const { showVideoOverlay } = await import('../video.js');
    setVideoConfig({ mode: 'video', cycles: 1, url: 'http://localhost:8090/v.mp4' });
    startPresentation();
    await vi.waitFor(() => {
      expect(document.querySelector('.video-overlay video')).not.toBeNull();
    });
    const v = document.querySelector('.video-overlay video');
    Object.defineProperty(v, 'readyState', { value: 4, configurable: true });
    const reject = (name) => () => Promise.reject(Object.assign(new Error(name), { name }));
    const flush = () => new Promise((r) => setTimeout(r, 0));

    // pause() racing a pending play() rejects with AbortError — not a real
    // failure, the overlay must stay usable for the next trigger.
    v.play = reject('AbortError');
    expect(showVideoOverlay({})).toBe(true);
    await flush();
    expect(showVideoOverlay({})).toBe(true);
    await flush();

    v.play = reject('NotSupportedError');
    expect(showVideoOverlay({})).toBe(true);
    await flush();
    expect(showVideoOverlay({})).toBe(false);
  });
});

describe('admin mode', () => {
  const rec = (over = {}) => ({
    partitionKey: 'chromatic',
    rowKey: 'rk1',
    user: 'Ana',
    experienceId: 'chromatic',
    elapsedMs: 222000,
    routeMinutes: 50,
    endedAt: '2026-01-01T00:00:00Z',
    ...over,
  });

  async function openAdmin(results) {
    const { api } = await import('../api.js');
    api.adminResults.mockResolvedValueOnce({ status: 200, data: { results } });
    setAdminPin('1234');
    renderAdminMode(document.getElementById('app'));
    await vi.waitFor(() => {
      expect(document.querySelector('.admin-table')).not.toBeNull();
    });
  }

  it('opens the edit form for an existing record', async () => {
    await openAdmin([rec()]);
    document.querySelector('.admin-edit').click();
    expect(document.querySelector('.edit-form')).not.toBeNull();
    expect(document.querySelector('#edit-route').value).toBe('50');
  });

  it('enables the route field only for the chromatic experience', async () => {
    await openAdmin([
      rec(),
      rec({ partitionKey: 'screen-reader', rowKey: 'rk2', experienceId: 'screen-reader', routeMinutes: undefined }),
    ]);
    const addRoute = document.getElementById('add-route');
    const expSelect = document.getElementById('add-exp');
    // Fixed list: first option is screen-reader → route field disabled
    expect(addRoute.disabled).toBe(true);
    expSelect.value = 'chromatic';
    expSelect.dispatchEvent(new Event('change'));
    expect(addRoute.disabled).toBe(false);

    const edits = [...document.querySelectorAll('.admin-edit')];
    edits[1].click();
    expect(document.querySelector('#edit-route').disabled).toBe(true);
  });

  it('shows a DNF chip on abandoned records', async () => {
    await openAdmin([rec({ result: 'abandoned' })]);
    expect(document.querySelector('.admin-dnf').textContent).toBe('DNF');
  });

  it('shows a DES chip on desisted records', async () => {
    await openAdmin([rec({ result: 'desisted' })]);
    expect(document.querySelector('.admin-des').textContent).toBe('DES');
  });

  it('offers a result select with empty default and DNF', async () => {
    await openAdmin([]);
    const select = document.getElementById('add-result');
    expect(select).not.toBeNull();
    expect([...select.options].map((o) => o.value)).toEqual(['', 'abandoned']);
    expect(select.value).toBe('');
  });

  it('sends result abandoned when DNF is selected', async () => {
    const { api } = await import('../api.js');
    await openAdmin([]);
    document.getElementById('add-user').value = 'Ana';
    document.getElementById('add-exp').value = 'chromatic';
    document.getElementById('add-time').value = '02:30';
    document.getElementById('add-result').value = 'abandoned';
    document.getElementById('add-form').dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(api.adminAdd).toHaveBeenCalled());
    const payload = api.adminAdd.mock.calls.at(-1)[0];
    expect(payload.result).toBe('abandoned');
    expect(payload.user).toBe('Ana');
  });

  it('sends no result field with the default option', async () => {
    const { api } = await import('../api.js');
    await openAdmin([]);
    document.getElementById('add-user').value = 'Ana';
    document.getElementById('add-exp').value = 'chromatic';
    document.getElementById('add-time').value = '02:30';
    document.getElementById('add-form').dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(api.adminAdd).toHaveBeenCalled());
    const payload = api.adminAdd.mock.calls.at(-1)[0];
    expect('result' in payload).toBe(false);
  });

  it('offers an experience filter defaulting to Todas', async () => {
    await openAdmin([rec()]);
    const select = document.getElementById('filter-exp');
    expect(select).not.toBeNull();
    expect([...select.options].map((o) => o.value)).toEqual([
      '', 'screen-reader', 'chromatic', 'comprehension',
    ]);
    expect(select.value).toBe('');
  });

  it('filters the records table by experience and updates the count', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec(),
      rec({ partitionKey: 'screen-reader', rowKey: 'rk2', experienceId: 'screen-reader', routeMinutes: undefined }),
      rec({ partitionKey: 'screen-reader', rowKey: 'rk3', user: 'Belén', experienceId: 'screen-reader', routeMinutes: undefined }),
    ];
    await openAdmin(results);
    // Every renderAdmin re-fetches — keep serving the same list after the
    // one-time openAdmin mock is consumed.
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });
    const select = document.getElementById('filter-exp');
    select.value = 'chromatic';
    select.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.admin-table tbody tr')).toHaveLength(1);
    });
    const rows = [...document.querySelectorAll('.admin-table tbody tr')];
    expect(rows[0].textContent).toContain('chromatic');
    const heading = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('Registros'));
    expect(heading.textContent).toContain('Registros (1)');
  });

  it('keeps the filter active after a record action re-renders', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec(),
      rec({ partitionKey: 'screen-reader', rowKey: 'rk2', experienceId: 'screen-reader', routeMinutes: undefined }),
    ];
    await openAdmin(results);
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });
    const select = document.getElementById('filter-exp');
    select.value = 'chromatic';
    select.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.admin-table tbody tr')).toHaveLength(1);
    });

    // Delete → renderAdmin again; the filter must still be applied.
    api.adminResults.mockResolvedValueOnce({ status: 200, data: { results: [rec({ partitionKey: 'screen-reader', rowKey: 'rk2', experienceId: 'screen-reader', routeMinutes: undefined })] } });
    window.confirm = vi.fn(() => true); // jsdom lacks confirm()
    document.querySelector('.admin-del').click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.admin-table tbody tr')[0].textContent).toContain('Sin registros');
    });
    expect(document.getElementById('filter-exp').value).toBe('chromatic');
  });

  it('offers a result filter with Todos, Éxito, DNF and DES', async () => {
    await openAdmin([]);
    const select = document.getElementById('filter-result');
    expect(select).not.toBeNull();
    expect([...select.options].map((o) => o.value)).toEqual([
      '', 'completed', 'abandoned', 'desisted',
    ]);
    expect(select.value).toBe('');
  });

  it('filters by result and combines with the experience filter', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec({ result: 'completed' }),
      rec({ partitionKey: 'chromatic', rowKey: 'rk2', user: 'Belén', result: 'desisted' }),
      rec({ partitionKey: 'chromatic', rowKey: 'rk3', user: 'Cid', result: 'abandoned' }),
      rec({ partitionKey: 'screen-reader', rowKey: 'rk4', user: 'Dani', experienceId: 'screen-reader', result: 'desisted', routeMinutes: undefined }),
    ];
    await openAdmin(results);
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });

    const setFilter = async (id, value, rows) => {
      const select = document.getElementById(id);
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await vi.waitFor(() => {
        expect(document.querySelectorAll('.admin-table tbody tr')).toHaveLength(rows);
      });
    };

    // Module state persists across tests — reset the experience filter first.
    await setFilter('filter-exp', '', 4);
    // Resultado = DES → only the two desisted rows.
    await setFilter('filter-result', 'desisted', 2);
    // + Experiencia = chromatic → only Belén's chromatic DES row.
    await setFilter('filter-exp', 'chromatic', 1);

    const row = document.querySelector('.admin-table tbody tr');
    expect(row.textContent).toContain('Belén');
    expect(row.textContent).toContain('DES');
    expect(document.getElementById('filter-result').value).toBe('desisted');
    expect(document.getElementById('filter-exp').value).toBe('chromatic');

    // Reset module state for later tests.
    await setFilter('filter-exp', '', 2);
    await setFilter('filter-result', '', 4);
  });

  it('sorts by end date descending by default', async () => {
    await openAdmin([
      rec({ rowKey: 'rk1', endedAt: '2026-01-01T08:00:00Z' }),
      rec({ rowKey: 'rk2', endedAt: '2026-01-01T12:00:00Z' }),
      rec({ rowKey: 'rk3', endedAt: '2026-01-01T10:00:00Z' }),
    ]);
    const order = [...document.querySelectorAll('.admin-table tbody tr')].map(
      (tr) => tr.dataset.rk
    );
    expect(order).toEqual(['rk2', 'rk3', 'rk1']);
    const active = document.querySelector('th[aria-sort]');
    expect(active.getAttribute('aria-sort')).toBe('descending');
    expect(active.textContent).toContain('Fin');
  });

  it('sorts by the clicked column and toggles direction on repeat click', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec({ rowKey: 'rk1', elapsedMs: 300000 }),
      rec({ rowKey: 'rk2', elapsedMs: 60000 }),
      rec({ rowKey: 'rk3', elapsedMs: 150000 }),
    ];
    await openAdmin(results);
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });

    const tiempoBtn = () =>
      [...document.querySelectorAll('.admin-sort')].find(
        (b) => b.dataset.key === 'elapsedMs'
      );
    const order = () =>
      [...document.querySelectorAll('.admin-table tbody tr')].map(
        (tr) => tr.dataset.rk
      );

    tiempoBtn().click(); // Tiempo asc
    await vi.waitFor(() => expect(order()).toEqual(['rk2', 'rk3', 'rk1']));
    tiempoBtn().click(); // same column toggles → desc
    await vi.waitFor(() => expect(order()).toEqual(['rk1', 'rk3', 'rk2']));
  });

  it('sorts alphabetically by Participante and marks the column aria-sort', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec({ rowKey: 'rk1', user: 'Cid' }),
      rec({ rowKey: 'rk2', user: 'Ana' }),
      rec({ rowKey: 'rk3', user: 'Belén' }),
    ];
    await openAdmin(results);
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });

    [...document.querySelectorAll('.admin-sort')]
      .find((b) => b.dataset.key === 'user')
      .click();
    await vi.waitFor(() => {
      const order = [...document.querySelectorAll('.admin-table tbody tr')].map(
        (tr) => tr.dataset.rk
      );
      expect(order).toEqual(['rk2', 'rk3', 'rk1']);
    });
    const active = document.querySelector('th[aria-sort="ascending"]');
    expect(active.textContent).toContain('Participante');
  });

  it('keeps rows missing the sorted value last in either direction', async () => {
    const { api } = await import('../api.js');
    const results = [
      rec({ rowKey: 'rk1', routeMinutes: 50 }),
      rec({ rowKey: 'rk2', routeMinutes: undefined }),
      rec({ rowKey: 'rk3', routeMinutes: 30 }),
    ];
    await openAdmin(results);
    api.adminResults.mockResolvedValue({ status: 200, data: { results } });

    const rutaBtn = () =>
      [...document.querySelectorAll('.admin-sort')].find(
        (b) => b.dataset.key === 'routeMinutes'
      );
    const order = () =>
      [...document.querySelectorAll('.admin-table tbody tr')].map(
        (tr) => tr.dataset.rk
      );

    rutaBtn().click(); // asc — null route last
    await vi.waitFor(() => expect(order()).toEqual(['rk3', 'rk1', 'rk2']));
    rutaBtn().click(); // desc — still last
    await vi.waitFor(() => expect(order()).toEqual(['rk1', 'rk3', 'rk2']));

    // Restore the default sort (endedAt desc) for later tests — module state
    // persists across the file like the filters.
    const finBtn = () =>
      [...document.querySelectorAll('.admin-sort')].find(
        (b) => b.dataset.key === 'endedAt'
      );
    finBtn().click(); // switch to Fin → default desc
    await vi.waitFor(() =>
      expect(
        document.querySelector('th[aria-sort]')?.getAttribute('aria-sort')
      ).toBe('descending')
    );
  });

  it('shows a nav bar defaulting to the General screen', async () => {
    await openAdmin([]);
    const btns = [...document.querySelectorAll('.admin-nav-btn')];
    expect(btns.map((b) => b.dataset.section)).toEqual([
      'general', 'kiosko', 'experiencias',
    ]);
    expect(btns[0].getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('.admin-table')).not.toBeNull();
    // Other screens are not rendered at all.
    expect(document.getElementById('blind-toggle')).toBeNull();
    expect(document.querySelector('.theme-btn')).toBeNull();
    expect(document.querySelector('h1').textContent).toContain('A11y Experience Center');
  });

  async function goSection(key, selector) {
    document.querySelector(`.admin-nav-btn[data-section="${key}"]`).click();
    await vi.waitFor(() => {
      expect(document.querySelector(selector)).not.toBeNull();
    });
  }

  it('switches screens: Kiosko shows theme/video/reset, Experiencias shows Blind Buy', async () => {
    await openAdmin([]);
    await goSection('kiosko', '.theme-btn');
    expect(document.querySelector('.admin-table')).toBeNull();
    expect(document.getElementById('video-form')).not.toBeNull();
    expect(document.getElementById('reset-all')).not.toBeNull();
    expect(
      document.querySelector('.admin-nav-btn[data-section="kiosko"]').getAttribute('aria-current')
    ).toBe('page');

    await goSection('experiencias', '#blind-toggle');
    expect(document.querySelector('.admin-blind h2').textContent).toBe('Blind Buy');
    expect(document.getElementById('blind-toggle').textContent).toContain('Modo no visual');

    // Back to General — the records screen is intact.
    await goSection('general', '.admin-table');
    expect(document.getElementById('add-form')).not.toBeNull();
  });

  it('shows the blind-mode toggle with the current state', async () => {
    await openAdmin([]);
    await goSection('experiencias', '#blind-toggle');
    const toggle = document.getElementById('blind-toggle');
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggle.textContent).toContain('Activado');
    await goSection('general', '.admin-table');
  });

  it('posts the flipped flag when the blind-mode toggle is clicked', async () => {
    const { api } = await import('../api.js');
    await openAdmin([]);
    api.adminResults.mockResolvedValue({ status: 200, data: { results: [] } });

    await goSection('experiencias', '#blind-toggle');
    document.getElementById('blind-toggle').click();
    await vi.waitFor(() => expect(api.adminSetConfig).toHaveBeenCalled());
    expect(api.adminSetConfig.mock.calls.at(-1)[0]).toEqual({ blindOverlay: false });
    // The action re-rendered but the active screen stays.
    await vi.waitFor(() =>
      expect(document.getElementById('blind-toggle')).not.toBeNull()
    );
    await goSection('general', '.admin-table');
  });

  it('enables the cycles input only in ranking+video mode', async () => {
    await openAdmin([]);
    await goSection('kiosko', '#video-cycles');
    const cycles = document.getElementById('video-cycles');
    expect(cycles.disabled).toBe(true); // default mode is 'ranking'
    const radio = document.querySelector('input[name="video-mode"][value="ranking+video"]');
    radio.checked = true;
    radio.dispatchEvent(new Event('change'));
    expect(cycles.disabled).toBe(false);
  });
});
