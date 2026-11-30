// session.js — workshop session state and persistence
// localStorage['faro-users']:           registered usernames (local fallback)
// localStorage['faro-results']:         completed runs (local fallback)
// localStorage['faro-results-pending']: runs not yet confirmed by the API
// sessionStorage['faro-session']:       active session per tab (survives reload)

import { apiEnabled, apiRegisterUser, apiSubmitResult, apiFetchRanking } from '../api/client.js';

const USERS_KEY = 'faro-users';
const RESULTS_KEY = 'faro-results';
const PENDING_KEY = 'faro-results-pending';
const SESSION_KEY = 'faro-session';
const OPEN_RUNS_KEY = 'faro-open-runs';
const HEARTBEAT_MS = 15000;
// An entry whose lastSeen is this old belongs to a dead tab — a live one
// heartbeats every HEARTBEAT_MS.
const STALE_MS = HEARTBEAT_MS * 2;

function normalize(name) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function loadJson(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

// --- Users ---

// Uniqueness is scoped to the experience: the same name may participate
// once per experience, so duplicates are checked per experienceId.
export function registerUser(rawName, experienceId) {
  const name = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!name) return { ok: false, reason: 'empty' };

  const users = loadJson(localStorage, USERS_KEY, []);
  const normalized = normalize(name);
  if (users.some((u) => u.normalized === normalized && u.experienceId === experienceId)) {
    return { ok: false, reason: 'duplicate' };
  }

  users.push({ name, normalized, experienceId });
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return { ok: true, name };
}

// API-backed registration with local fallback: a network failure must not
// block the workshop, so if the API is unreachable we register locally.
export async function registerUserAsync(rawName, experienceId) {
  if (!apiEnabled()) return registerUser(rawName, experienceId);

  const name = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!name) return { ok: false, reason: 'empty' };

  try {
    const { data } = await apiRegisterUser(name, experienceId);
    return data;
  } catch {
    return registerUser(rawName, experienceId);
  }
}

// --- Active session ---

export function getSession() {
  return loadJson(sessionStorage, SESSION_KEY, null);
}

export function setSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  desistOpenSession(getSession());
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem('faro-pending-congrats');
  sessionStorage.removeItem('faro-pending-baseline');
  sessionStorage.removeItem('faro-pending-failed');
}

export function markTimerStarted() {
  const session = getSession();
  if (session && !session.startedAt) {
    session.startedAt = Date.now();
    setSession(session);
    const runs = getOpenRuns();
    const idx = runs.findIndex((r) => r.id === session.registeredAt);
    if (idx !== -1) {
      // The run was provably alive at timer start — lastSeen may still hold
      // the registration time if no heartbeat has ticked yet.
      runs[idx] = { ...runs[idx], startedAt: session.startedAt, lastSeen: Math.max(runs[idx].lastSeen, session.startedAt) };
      setOpenRuns(runs);
    }
  }
  return session;
}

// A replay is a run after the first outcome was already recorded —
// a completed run leaves baselineMs, an abandoned one sets abandoned.
export function isReplaySession(session) {
  return (
    session != null && (session.baselineMs != null || session.abandoned === true)
  );
}

// --- Open runs (participants without a recorded outcome) ---
//
// Every registered session owns an entry here so it can be closed later as
// `desisted` — either by clearSession (session drop: picker navigation,
// "Iniciar otra experiencia") or by the sweep in registerOpenRun (next registrant
// closes runs whose tabs died). The heartbeat refreshes lastSeen only on the
// live entry, so a stale entry keeps its real end time.

let heartbeatId = null;

function getOpenRuns() {
  return loadJson(localStorage, OPEN_RUNS_KEY, []);
}

function setOpenRuns(list) {
  localStorage.setItem(OPEN_RUNS_KEY, JSON.stringify(list));
}

function startHeartbeat() {
  if (heartbeatId) return;
  heartbeatId = setInterval(() => {
    const session = getSession();
    if (session?.registeredAt == null) return;
    const runs = getOpenRuns();
    const idx = runs.findIndex((r) => r.id === session.registeredAt);
    if (idx === -1) return;
    runs[idx] = { ...runs[idx], lastSeen: Date.now() };
    setOpenRuns(runs);
  }, HEARTBEAT_MS);
}

function stopHeartbeat() {
  if (!heartbeatId) return;
  clearInterval(heartbeatId);
  heartbeatId = null;
}

export function closeOpenRun(id) {
  const remaining = getOpenRuns().filter((r) => r.id !== id);
  setOpenRuns(remaining);
  if (remaining.length === 0) stopHeartbeat();
}

// Emit a `desisted` record for an open run and close its entry. `startedAt`
// is the timer start when the run got that far, else the registration time.
export function recordDesisted(entry, fallbackEnd = Date.now()) {
  const base = entry.startedAt ?? entry.registeredAt;
  const end = Math.max(entry.lastSeen ?? fallbackEnd, base);
  closeOpenRun(entry.id);
  return submitResult({
    user: entry.user,
    experienceId: entry.experienceId,
    startedAt: new Date(base).toISOString(),
    endedAt: new Date(end).toISOString(),
    elapsedMs: Math.max(1, end - base),
    result: 'desisted',
    // The eager DES row is keyed by registeredAt — target it even when the
    // posted startedAt is the timer start, so the update lands in place.
    supersedesStartedAt: new Date(entry.registeredAt).toISOString(),
  });
}

// Single choke point for session drops: emits DES when the live session has
// a registered user and no recorded outcome.
export function desistOpenSession(session) {
  if (!session?.user || session.registeredAt == null) return;
  if (session.completedAt || session.abandoned) return;
  const entry = getOpenRuns().find((r) => r.id === session.registeredAt);
  if (entry) recordDesisted(entry);
}

// Called at login after successful registration: upserts the session's open
// run and sweeps every other entry — leftovers belong to runs that died
// without an outcome (closed tab, dropped session).
export function registerOpenRun(session) {
  if (!session?.user || session.registeredAt == null) return;
  const entry = {
    id: session.registeredAt,
    user: session.user,
    experienceId: session.experienceId,
    registeredAt: session.registeredAt,
    startedAt: session.startedAt ?? null,
    lastSeen: Date.now(),
  };
  for (const stale of getOpenRuns().filter((r) => r.id !== entry.id)) {
    recordDesisted(stale);
  }
  setOpenRuns([...getOpenRuns(), entry]);
  startHeartbeat();
  // Eager DES: the participant lands in the records table at registration
  // time 00:00. The row is updated in place on close (sweep) or converted to
  // the real outcome (submitResult + supersedesStartedAt).
  submitResult({
    user: session.user,
    experienceId: session.experienceId,
    startedAt: new Date(session.registeredAt).toISOString(),
    endedAt: new Date(session.registeredAt).toISOString(),
    elapsedMs: 1,
    result: 'desisted',
  });
}

// Boot-time sweep: entries whose heartbeat stopped belong to tabs that died
// without an outcome — close them as DES without waiting for a login. The
// live session's own entry is never touched (a reload keeps sessionStorage,
// so its run is still alive and heartbeating); recently-closed runs stay for
// the delayed re-sweep or the next registration.
export function sweepDeadOpenRuns(now = Date.now()) {
  const liveId = getSession()?.registeredAt;
  for (const entry of getOpenRuns()) {
    if (entry.id === liveId) continue;
    if (now - (entry.lastSeen ?? 0) < STALE_MS) continue;
    recordDesisted(entry);
  }
}

// Locate the open-run entry a record belongs to: outcome records carry the
// timer start, which markTimerStarted stamps on the entry; never-timed
// records match on registeredAt.
function findOpenRunByRecord(record) {
  const startedMs = Date.parse(record.startedAt);
  return getOpenRuns().find(
    (r) =>
      r.user === record.user &&
      r.experienceId === record.experienceId &&
      (r.startedAt ?? r.registeredAt) === startedMs
  );
}

// A recorded outcome closes its open run — no DES can follow for it.
function closeOpenRunByRecord(record) {
  const entry = findOpenRunByRecord(record);
  if (!entry) return;
  const remaining = getOpenRuns().filter((r) => r.id !== entry.id);
  setOpenRuns(remaining);
  if (remaining.length === 0) stopHeartbeat();
}

// --- Results / ranking ---

// Upsert: a record matching an existing row's (user, experienceId, startedAt)
// updates it in place. `supersedesStartedAt` retargets the match — an outcome
// lands on the eager DES row created at registration (keyed by registeredAt)
// even though its own startedAt is the timer start.
export function saveResult(record) {
  const results = loadJson(localStorage, RESULTS_KEY, []);
  const key = record.supersedesStartedAt ?? record.startedAt;
  const idx = results.findIndex(
    (r) => r.user === record.user && r.experienceId === record.experienceId && r.startedAt === key
  );
  const { supersedesStartedAt, ...clean } = record;
  if (idx === -1) results.push(clean);
  else results[idx] = { ...results[idx], ...clean };
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results));
}

function getPendingResults() {
  return loadJson(localStorage, PENDING_KEY, []);
}

function setPendingResults(list) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(list));
}

// Submit a completed run: always recorded locally; when the API is
// configured it is also sent to the server and queued for retry on failure.
export async function submitResult(record) {
  if (record.result !== 'desisted') {
    // Link the outcome to the eager DES row created at registration so the
    // upsert converts it instead of appending a second row.
    const entry = findOpenRunByRecord(record);
    if (entry) record.supersedesStartedAt = new Date(entry.registeredAt).toISOString();
    closeOpenRunByRecord(record);
  }
  saveResult(record);
  if (!apiEnabled()) return { ok: true, queued: false };

  try {
    const { status } = await apiSubmitResult(record);
    if (status >= 200 && status < 300) return { ok: true, queued: false };
  } catch {
    // fall through to queue
  }
  setPendingResults([...getPendingResults(), record]);
  return { ok: true, queued: true };
}

// Retry pending submissions; called when the ranking screen loads.
export async function flushPendingResults() {
  if (!apiEnabled()) return;
  const pending = getPendingResults();
  if (pending.length === 0) return;

  const remaining = [];
  for (const record of pending) {
    try {
      const { status } = await apiSubmitResult(record);
      if (status < 200 || status >= 300) remaining.push(record);
    } catch {
      remaining.push(record);
    }
  }
  setPendingResults(remaining);
}

// Comprehension: closest booked appointment first. Chromatic: shorter
// journeys first. Records without the per-experience metric rank last.
// Abandoned runs always rank after every completed one — ordered among
// themselves by elapsed time DESCENDING (longest survival first). Ties:
// earlier end, then username.
const NO_SLOT = '9999';
const NO_ROUTE = Number.MAX_SAFE_INTEGER;
const dnfWeight = (r) => (r.result === 'abandoned' ? 1 : 0);
export function getRanking(experienceId, { limit = 10, all = false } = {}) {
  const sorted = loadJson(localStorage, RESULTS_KEY, [])
    .filter(
      (r) =>
        r.experienceId === experienceId &&
        (r.result === 'completed' || r.result === 'abandoned')
    )
    .sort(
      (a, b) =>
        dnfWeight(a) - dnfWeight(b) ||
        (a.appointmentAt ?? NO_SLOT).localeCompare(b.appointmentAt ?? NO_SLOT) ||
        (a.routeMinutes ?? NO_ROUTE) - (b.routeMinutes ?? NO_ROUTE) ||
        (a.result === 'abandoned'
          ? b.elapsedMs - a.elapsedMs
          : a.elapsedMs - b.elapsedMs) ||
        a.endedAt.localeCompare(b.endedAt) ||
        a.user.localeCompare(b.user)
    );
  return all ? sorted : sorted.slice(0, limit);
}

// API-backed ranking with local fallback.
export async function fetchRanking(experienceId, { limit = 10, all = false } = {}) {
  await flushPendingResults();
  if (apiEnabled()) {
    try {
      const { status, data } = await apiFetchRanking(experienceId, all);
      if (status === 200 && Array.isArray(data.ranking)) {
        return all ? data.ranking : data.ranking.slice(0, limit);
      }
    } catch {
      // fall back to local data
    }
  }
  return getRanking(experienceId, { limit, all });
}

// 10-row slice of the full sorted ranking centered on the participant:
// 4 rows above + their best run + 5 rows below, clamped at both ends.
// offset = number of rows skipped, so callers render real positions.
export function rankingWindow(sorted, user) {
  if (sorted.length <= 10) return { rows: sorted, offset: 0 };
  const selfIdx = sorted.findIndex((r) => r.user === user);
  if (selfIdx === -1) return { rows: sorted.slice(0, 10), offset: 0 };
  const rank = selfIdx + 1;
  let start = 1;
  if (rank > sorted.length - 10) start = sorted.length - 9;
  else if (rank > 10) start = rank - 4;
  return { rows: sorted.slice(start - 1, start + 9), offset: start - 1 };
}

export function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
