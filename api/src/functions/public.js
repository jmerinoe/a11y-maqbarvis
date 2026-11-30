// functions/public.js — public API endpoints (event-key guarded writes,
// open reads for ranking/experiences, health check)

import { app } from '@azure/functions';
import { requireEventKey } from '../lib/auth.js';
import { createUser, userExists, createResult, findResultByRun, updateResult, listResults, listExperienceIds, ensureTables, getSetting } from '../lib/table.js';

function normalize(name) {
  return (name || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

app.http('health', {
  methods: ['GET'],
  route: 'health',
  authLevel: 'anonymous',
  handler: async () => ({ jsonBody: { status: 'ok' } }),
});

// Shared feature flags for the apps — unset values fall back to the event
// defaults (blindOverlay on: BLIND BUY runs behind the black overlay).
app.http('config', {
  methods: ['GET'],
  route: 'config',
  authLevel: 'anonymous',
  handler: async () => {
    await ensureTables();
    const blindOverlay = await getSetting('blindOverlay');
    return { jsonBody: { blindOverlay: blindOverlay !== false } };
  },
});

app.http('users', {
  methods: ['POST'],
  route: 'users',
  authLevel: 'anonymous',
  handler: async (request) => {
    const denied = requireEventKey(request);
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const name = (body.name || '').trim().replace(/\s+/g, ' ');
    if (!name) {
      return { status: 200, jsonBody: { ok: false, reason: 'empty' } };
    }
    // Registration is per experience: the same name may join each
    // experience once. Bundles from before that change post only {name} —
    // keep them working under the legacy global 'users' partition.
    const experienceId = (body.experienceId || '').trim() || 'users';

    const normalized = normalize(name);
    await ensureTables();
    if (await userExists(experienceId, normalized)) {
      return { status: 200, jsonBody: { ok: false, reason: 'duplicate' } };
    }
    await createUser(name, normalized, experienceId);
    return { status: 200, jsonBody: { ok: true, name } };
  },
});

app.http('results', {
  methods: ['POST'],
  route: 'results',
  authLevel: 'anonymous',
  handler: async (request) => {
    const denied = requireEventKey(request);
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const { user, experienceId, startedAt, endedAt, elapsedMs, routeMinutes, appointmentAt, result, supersedesStartedAt } = body;
    if (
      !user || !experienceId || !startedAt || !endedAt ||
      typeof elapsedMs !== 'number' || elapsedMs <= 0 ||
      (routeMinutes != null && typeof routeMinutes !== 'number') ||
      (appointmentAt != null && typeof appointmentAt !== 'string') ||
      (result != null && !['completed', 'abandoned', 'desisted'].includes(result)) ||
      (supersedesStartedAt != null && typeof supersedesStartedAt !== 'string')
    ) {
      return { status: 400, jsonBody: { ok: false, error: 'invalid result payload' } };
    }

    await ensureTables();
    // Null clears the field on Merge — a converted row drops metrics it
    // doesn't carry.
    const fields = {
      user: String(user),
      startedAt,
      endedAt,
      elapsedMs,
      routeMinutes: routeMinutes ?? null,
      appointmentAt: appointmentAt ?? null,
      result: result || 'completed',
    };
    // Upsert: `supersedesStartedAt` links an outcome to the eager DES row
    // created at registration; the natural key catches sweep re-posts that
    // only advance the DES row's elapsed/endedAt.
    for (const key of [supersedesStartedAt, startedAt]) {
      if (!key) continue;
      const existing = await findResultByRun(experienceId, user, key);
      if (!existing) continue;
      await updateResult(existing.partitionKey, existing.rowKey, fields);
      return { status: 200, jsonBody: { ok: true, partitionKey: existing.partitionKey, rowKey: existing.rowKey } };
    }
    const keys = await createResult({ ...fields, experienceId: String(experienceId) });
    return { status: 201, jsonBody: { ok: true, ...keys } };
  },
});

app.http('ranking', {
  methods: ['GET'],
  route: 'ranking',
  authLevel: 'anonymous',
  handler: async (request) => {
    const experienceId = request.query.get('experienceId');
    await ensureTables();
    const entities = await listResults(experienceId || undefined);

    // Comprehension: closest booked appointment first. Chromatic:
    // shorter journeys first. Records without the per-experience metric
    // rank last, and abandoned runs rank after every completed one —
    // ordered among themselves by elapsed time DESCENDING (longest
    // survival first). Ties fall back to earlier end, username.
    const noSlot = '9999';
    const noRoute = Number.MAX_SAFE_INTEGER;
    const dnfWeight = (e) => (e.result === 'abandoned' ? 1 : 0);
    const sorted = entities
      .filter((e) => e.result === 'completed' || e.result === 'abandoned')
      .sort(
        (a, b) =>
          dnfWeight(a) - dnfWeight(b) ||
          String(a.appointmentAt ?? noSlot).localeCompare(String(b.appointmentAt ?? noSlot)) ||
          (a.routeMinutes ?? noRoute) - (b.routeMinutes ?? noRoute) ||
          (a.result === 'abandoned'
            ? b.elapsedMs - a.elapsedMs
            : a.elapsedMs - b.elapsedMs) ||
          String(a.endedAt).localeCompare(String(b.endedAt)) ||
          String(a.user).localeCompare(String(b.user))
      );

    // Without `all`, cap at 20 — the kiosk board only shows 2 columns of 10.
    // `all=1` returns the full list so the experience app can window the
    // ranking around the current participant's position.
    const capped = request.query.get('all') === '1' ? sorted : sorted.slice(0, 20);

    return {
      jsonBody: {
        ranking: capped.map((e) => ({
          user: e.user,
          experienceId: e.partitionKey,
          elapsedMs: e.elapsedMs,
          routeMinutes: e.routeMinutes,
          appointmentAt: e.appointmentAt,
          startedAt: e.startedAt,
          endedAt: e.endedAt,
          result: e.result,
        })),
      },
    };
  },
});

app.http('experiences', {
  methods: ['GET'],
  route: 'experiences',
  authLevel: 'anonymous',
  handler: async () => {
    await ensureTables();
    const ids = await listExperienceIds();
    return { jsonBody: { experiences: ids } };
  },
});
