// desisted-participants.test.js — open-run registry + DES recording:
// every registered participant ends up in the records table, even when the
// run never reached an outcome (tab closed, session dropped, superseded).

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getSession,
  setSession,
  clearSession,
  getRanking,
  saveResult,
  submitResult,
  registerOpenRun,
  markTimerStarted,
  recordDesisted,
} from '../session/session.js';
import { setLanguage } from '../i18n/index.js';

const OPEN_RUNS_KEY = 'faro-open-runs';

function openRuns() {
  return JSON.parse(localStorage.getItem(OPEN_RUNS_KEY) || '[]');
}

function localResults() {
  return JSON.parse(localStorage.getItem('faro-results') || '[]');
}

// Emulates a successful login: session with user + registeredAt.
function loginSession(user, experienceId = 'chromatic', registeredAgoMs = 60000) {
  setSession({
    experienceId,
    user,
    registeredAt: Date.now() - registeredAgoMs,
  });
  return getSession();
}

function staleEntry(over = {}) {
  const base = Date.now() - 600000;
  return {
    id: base,
    user: 'Ana',
    experienceId: 'chromatic',
    registeredAt: base,
    startedAt: base + 5000,
    lastSeen: base + 240000,
    ...over,
  };
}

describe('DES — desisted participants', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setLanguage('es');
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    // Empty the registry so the heartbeat interval stops by itself.
    for (const r of openRuns()) recordDesisted(r);
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('registration creates the open-run entry and sweeps stale runs as DES', () => {
    const stale = staleEntry();
    localStorage.setItem(OPEN_RUNS_KEY, JSON.stringify([stale]));

    const session = loginSession('Belén');
    registerOpenRun(session);

    const results = localResults();
    expect(results).toHaveLength(1);
    expect(results[0].result).toBe('desisted');
    expect(results[0].user).toBe('Ana');
    expect(results[0].startedAt).toBe(new Date(stale.startedAt).toISOString());
    expect(results[0].endedAt).toBe(new Date(stale.lastSeen).toISOString());
    expect(results[0].elapsedMs).toBe(stale.lastSeen - stale.startedAt);

    const runs = openRuns();
    expect(runs).toHaveLength(1);
    expect(runs[0].user).toBe('Belén');
    expect(runs[0].startedAt).toBeNull();
  });

  it('a never-timed stale entry is closed with registeredAt as the base', () => {
    const stale = staleEntry({ startedAt: null, lastSeen: staleEntry().registeredAt + 120000 });
    localStorage.setItem(OPEN_RUNS_KEY, JSON.stringify([stale]));

    registerOpenRun(loginSession('Belén'));

    const rec = localResults()[0];
    expect(rec.result).toBe('desisted');
    expect(rec.startedAt).toBe(new Date(stale.registeredAt).toISOString());
    expect(rec.elapsedMs).toBe(stale.lastSeen - stale.registeredAt);
  });

  it('markTimerStarted stamps startedAt on the live entry', () => {
    const session = loginSession('Belén');
    registerOpenRun(session);
    markTimerStarted();

    const entry = openRuns()[0];
    expect(entry.startedAt).toBe(getSession().startedAt);
    expect(entry.startedAt).toBeGreaterThan(entry.registeredAt);
  });

  it('a completed/abandoned submit removes the open run; a desisted one does not', async () => {
    const session = loginSession('Ana');
    registerOpenRun(session);
    markTimerStarted();
    const startedIso = new Date(getSession().startedAt).toISOString();

    await submitResult({
      user: 'Ana',
      experienceId: 'chromatic',
      startedAt: startedIso,
      endedAt: new Date().toISOString(),
      elapsedMs: 1000,
      result: 'completed',
    });
    expect(openRuns()).toHaveLength(0);

    // Same entry shape again — a desisted submit leaves the registry alone
    // (the sweeper/emit path already closed the entry).
    localStorage.setItem(OPEN_RUNS_KEY, JSON.stringify([staleEntry({ user: 'Ana' })]));
    await submitResult({
      user: 'Ana',
      experienceId: 'chromatic',
      startedAt: startedIso,
      endedAt: new Date().toISOString(),
      elapsedMs: 1000,
      result: 'desisted',
    });
    expect(openRuns()).toHaveLength(1);
  });

  it('clearSession emits a DES record for an open session with no outcome', () => {
    const session = loginSession('Ana');
    registerOpenRun(session);
    markTimerStarted();

    clearSession();

    const results = localResults();
    expect(results).toHaveLength(1);
    expect(results[0].result).toBe('desisted');
    expect(results[0].user).toBe('Ana');
    expect(results[0].elapsedMs).toBeGreaterThanOrEqual(0);
    expect(openRuns()).toHaveLength(0);
  });

  it('clearSession also covers a registered-but-never-timed participant', () => {
    const session = loginSession('Ana', 'comprehension', 120000);
    registerOpenRun(session); // never pressed "Continuar"

    clearSession();

    const rec = localResults()[0];
    expect(rec.result).toBe('desisted');
    expect(rec.startedAt).toBe(new Date(session.registeredAt).toISOString());
    expect(rec.elapsedMs).toBeGreaterThanOrEqual(120000);
  });

  it('clearSession emits nothing when an outcome was already recorded', () => {
    const session = loginSession('Ana');
    registerOpenRun(session);
    markTimerStarted();
    setSession({ ...getSession(), completedAt: Date.now() });

    clearSession();
    expect(localResults()).toHaveLength(0);
  });

  it('clearSession emits nothing for anonymous pick-only sessions', () => {
    setSession({ experienceId: 'chromatic' }); // picked, never logged in
    clearSession();
    expect(localResults()).toHaveLength(0);
  });

  it('the heartbeat refreshes lastSeen only on the live entry', () => {
    vi.useFakeTimers();
    const session = loginSession('Belén');
    registerOpenRun(session);

    // Inject a stale entry AFTER registration (the sweep already ran).
    const stale = staleEntry();
    localStorage.setItem(OPEN_RUNS_KEY, JSON.stringify([...openRuns(), stale]));

    const before = Date.now();
    vi.advanceTimersByTime(16000);

    const runs = openRuns();
    const live = runs.find((r) => r.user === 'Belén');
    const dead = runs.find((r) => r.user === 'Ana');
    expect(live.lastSeen).toBeGreaterThanOrEqual(before);
    expect(dead.lastSeen).toBe(stale.lastSeen);
  });

  it('a desisted record never appears in the ranking', () => {
    saveResult({
      user: 'Ana',
      experienceId: 'chromatic',
      startedAt: 'x',
      endedAt: '2026-01-01T00:01:00Z',
      elapsedMs: 60000,
      result: 'desisted',
    });
    saveResult({
      user: 'Belén',
      experienceId: 'chromatic',
      startedAt: 'x',
      endedAt: '2026-01-01T00:02:00Z',
      elapsedMs: 120000,
      result: 'completed',
    });

    const ranking = getRanking('chromatic', { all: true });
    expect(ranking.map((r) => r.user)).toEqual(['Belén']);
  });
});
