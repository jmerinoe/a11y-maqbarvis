// lib/table.js — Table Storage access layer
// Two tables: 'users' (username registry, partitioned by experienceId — the
// same name may participate once per experience) and 'results' (ranking
// records, also partitioned by experienceId).

import { TableClient } from '@azure/data-tables';

const RESULTS_TABLE = 'results';
const USERS_TABLE = 'users';
const SETTINGS_TABLE = 'settings';

let clients = null;

function getConnectionString() {
  return process.env.STORAGE_CONNECTION_STRING || 'UseDevelopmentStorage=true';
}

export function getTableClients() {
  if (!clients) {
    const conn = getConnectionString();
    clients = {
      results: TableClient.fromConnectionString(conn, RESULTS_TABLE),
      users: TableClient.fromConnectionString(conn, USERS_TABLE),
      settings: TableClient.fromConnectionString(conn, SETTINGS_TABLE),
    };
  }
  return clients;
}

// Test hook — inject fake clients.
export function _setClientsForTests(injected) {
  clients = injected;
}

export async function ensureTables() {
  const { results, users, settings } = getTableClients();
  await Promise.all([
    results.createTable().catch(() => {}),
    users.createTable().catch(() => {}),
    settings.createTable().catch(() => {}),
  ]);
}

// --- Settings ---

const SETTINGS_PK = 'global';

// Scalar flags shared across apps (e.g. blindOverlay for BLIND BUY).
export async function getSetting(key) {
  const { settings } = getTableClients();
  try {
    const e = await settings.getEntity(SETTINGS_PK, key);
    return e.value;
  } catch (err) {
    if (err.statusCode === 404) return undefined;
    throw err;
  }
}

export async function setSetting(key, value) {
  const { settings } = getTableClients();
  await settings.upsertEntity(
    { partitionKey: SETTINGS_PK, rowKey: key, value },
    'Merge'
  );
}

// --- Users ---

export async function createUser(name, normalized, experienceId) {
  const { users } = getTableClients();
  await users.createEntity({
    partitionKey: experienceId,
    rowKey: normalized,
    name,
    createdAt: new Date().toISOString(),
  });
}

export async function userExists(experienceId, normalized) {
  const { users } = getTableClients();
  try {
    await users.getEntity(experienceId, normalized);
    return true;
  } catch (e) {
    if (e.statusCode === 404) return false;
    throw e;
  }
}

// --- Results ---

export async function createResult(record) {
  const { results } = getTableClients();
  const endedEpoch = new Date(record.endedAt).getTime();
  const rowKey = `${String(9999999999999 - endedEpoch)}-${crypto.randomUUID().slice(0, 8)}`;
  const entity = {
    partitionKey: record.experienceId,
    rowKey,
    user: record.user,
    elapsedMs: record.elapsedMs,
    startedAt: record.startedAt,
    endedAt: record.endedAt,
    result: record.result || 'completed',
  };
  // Table Storage rejects undefined values — only set when present.
  if (record.routeMinutes != null) entity.routeMinutes = record.routeMinutes;
  if (record.appointmentAt != null) entity.appointmentAt = record.appointmentAt;
  await results.createEntity(entity);
  return { partitionKey: entity.partitionKey, rowKey: entity.rowKey };
}

// Find the result row for a run: the natural key is (experienceId, user,
// startedAt) — the eager DES row uses the registration time, the outcome
// record the timer start, so callers may try several keys.
export async function findResultByRun(experienceId, user, startedAt) {
  const { results } = getTableClients();
  const esc = (s) => String(s).replace(/'/g, "''");
  const filter = `PartitionKey eq '${esc(experienceId)}' and user eq '${esc(user)}' and startedAt eq '${esc(startedAt)}'`;
  for await (const e of results.listEntities({ queryOptions: { filter } })) {
    return e;
  }
  return null;
}

export async function listResults(experienceId) {
  const { results } = getTableClients();
  const filter = experienceId
    ? `PartitionKey eq '${experienceId.replace(/'/g, "''")}'`
    : undefined;
  const entities = [];
  for await (const e of results.listEntities({ queryOptions: { filter } })) {
    entities.push(e);
  }
  return entities;
}

export async function updateResult(pk, rk, fields) {
  const { results } = getTableClients();
  await results.updateEntity({ partitionKey: pk, rowKey: rk, ...fields }, 'Merge');
}

export async function deleteResult(pk, rk) {
  const { results } = getTableClients();
  await results.deleteEntity(pk, rk);
}

// Experience ids are the union of partitions across both tables — a board
// exists as soon as someone registers (users), not only when results land.
export async function listExperienceIds() {
  const { results, users } = getTableClients();
  const ids = new Set();
  for await (const e of results.listEntities()) ids.add(e.partitionKey);
  for await (const e of users.listEntities()) {
    // 'users' is the legacy fallback partition for registrations posted
    // without experienceId — not a real experience.
    if (e.partitionKey !== 'users') ids.add(e.partitionKey);
  }
  return [...ids];
}

export async function resetResults(experienceId) {
  const { results } = getTableClients();
  const entities = await listResults(experienceId);
  for (const e of entities) {
    await results.deleteEntity(e.partitionKey, e.rowKey);
  }
  return entities.length;
}
