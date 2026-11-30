import { defineConfig } from 'vite';

// Dev-server in-memory API — mirrors the real Azure Functions endpoints so
// runs done in the local experience app (which points here via
// VITE_API_BASE_URL=http://localhost:5174) land in this kiosk's board and
// admin, without Azurite or func tools. Only exists in `vite dev`;
// `vite preview` and production builds hit the real API as usual.
// Data lives in memory: restarting the dev server wipes it.
// Dev admin PIN: 1234 (matches api/local.settings.example.json).

const ADMIN_PIN = '1234';
const users = [];   // { name, normalized, experienceId }
const results = []; // entities: partitionKey=experienceId, rowKey=unique id
let seq = 0;
// Feature flags — mirrors the 'settings' table; BLIND BUY runs blind by default.
let blindOverlay = true;

const normalize = (s) => (s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const readBody = (req) =>
  new Promise((resolve) => {
    let buf = '';
    req.on('data', (c) => { buf += c; });
    req.on('end', () => {
      try { resolve(JSON.parse(buf || '{}')); } catch { resolve({}); }
    });
  });

function addResult(body) {
  const e = {
    partitionKey: String(body.experienceId),
    rowKey: `${Date.now()}-${seq++}`,
    user: String(body.user),
    elapsedMs: body.elapsedMs,
    startedAt: body.startedAt || body.endedAt,
    endedAt: body.endedAt,
    result: body.result || 'completed',
  };
  if (body.routeMinutes != null) e.routeMinutes = body.routeMinutes;
  if (body.appointmentAt != null) e.appointmentAt = body.appointmentAt;
  results.push(e);
  return e;
}

// Same ordering as api/src/functions/public.js `ranking`.
function sortedRanking(experienceId) {
  const noSlot = '9999';
  const noRoute = Number.MAX_SAFE_INTEGER;
  const dnfWeight = (e) => (e.result === 'abandoned' ? 1 : 0);
  return results
    .filter((e) => e.partitionKey === experienceId)
    .filter((e) => e.result === 'completed' || e.result === 'abandoned')
    .sort(
      (a, b) =>
        dnfWeight(a) - dnfWeight(b) ||
        String(a.appointmentAt ?? noSlot).localeCompare(String(b.appointmentAt ?? noSlot)) ||
        (a.routeMinutes ?? noRoute) - (b.routeMinutes ?? noRoute) ||
        (a.result === 'abandoned' ? b.elapsedMs - a.elapsedMs : a.elapsedMs - b.elapsedMs) ||
        String(a.endedAt).localeCompare(String(b.endedAt)) ||
        String(a.user).localeCompare(String(b.user))
    );
}

const toRankingRow = (e) => ({
  user: e.user,
  experienceId: e.partitionKey,
  elapsedMs: e.elapsedMs,
  routeMinutes: e.routeMinutes,
  appointmentAt: e.appointmentAt,
  startedAt: e.startedAt,
  endedAt: e.endedAt,
  result: e.result,
});

const toOpsRow = (e) => ({ ...toRankingRow(e), partitionKey: e.partitionKey, rowKey: e.rowKey });

const mockApi = {
  name: 'kiosk-dev-api',
  configureServer(server) {
    server.middlewares.use('/api', async (req, res) => {
      // CORS — the experience dev server posts cross-origin from :5173.
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Event-Key,X-Admin-Pin');
      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        return res.end();
      }

      const send = (data, status = 200) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;
      const expId = url.searchParams.get('experienceId');
      const opsMatch = path.match(/^\/ops\/results(?:\/([^/]+)\/([^/]+))?$/);

      // ---- public endpoints ----
      if (path === '/health') return send({ status: 'ok' });

      if (path === '/config' && req.method === 'GET') {
        return send({ blindOverlay });
      }

      if (path === '/ops/config' && req.method === 'POST') {
        if (req.headers['x-admin-pin'] !== ADMIN_PIN) {
          return send({ ok: false, error: 'forbidden' }, 403);
        }
        const body = await readBody(req);
        if (typeof body.blindOverlay !== 'boolean') {
          return send({ ok: false, error: 'invalid config payload' }, 400);
        }
        blindOverlay = body.blindOverlay;
        return send({ ok: true, blindOverlay });
      }

      if (path === '/users' && req.method === 'POST') {
        const body = await readBody(req);
        const name = (body.name || '').trim().replace(/\s+/g, ' ');
        if (!name) return send({ ok: false, reason: 'empty' });
        const experienceId = (body.experienceId || '').trim() || 'users';
        const normalized = normalize(name);
        if (users.some((u) => u.experienceId === experienceId && u.normalized === normalized)) {
          return send({ ok: false, reason: 'duplicate' });
        }
        users.push({ name, normalized, experienceId });
        return send({ ok: true, name });
      }

      if (path === '/results' && req.method === 'POST') {
        const body = await readBody(req);
        const { user, experienceId, startedAt, endedAt, elapsedMs, routeMinutes, appointmentAt, result, supersedesStartedAt } = body;
        if (
          !user || !experienceId || !startedAt || !endedAt ||
          typeof elapsedMs !== 'number' || elapsedMs <= 0 ||
          (routeMinutes != null && typeof routeMinutes !== 'number') ||
          (appointmentAt != null && typeof appointmentAt !== 'string') ||
          (result != null && !['completed', 'abandoned', 'desisted'].includes(result))
        ) {
          return send({ ok: false, error: 'invalid result payload' }, 400);
        }
        // Upsert — mirrors the real API: supersedesStartedAt links the outcome
        // to the eager DES row, the natural key catches sweep re-posts.
        for (const key of [supersedesStartedAt, startedAt]) {
          if (!key) continue;
          const e = results.find(
            (r) => r.partitionKey === String(experienceId) && r.user === String(user) && r.startedAt === key
          );
          if (!e) continue;
          Object.assign(e, { startedAt, endedAt, elapsedMs, result: result || 'completed' });
          if (routeMinutes == null) delete e.routeMinutes; else e.routeMinutes = routeMinutes;
          if (appointmentAt == null) delete e.appointmentAt; else e.appointmentAt = appointmentAt;
          return send({ ok: true, partitionKey: e.partitionKey, rowKey: e.rowKey });
        }
        const e = addResult(body);
        return send({ ok: true, partitionKey: e.partitionKey, rowKey: e.rowKey }, 201);
      }

      if (path === '/ranking' && req.method === 'GET') {
        const sorted = expId
          ? sortedRanking(expId)
          : results
              .filter((e) => e.result === 'completed' || e.result === 'abandoned')
              .sort((a, b) => a.elapsedMs - b.elapsedMs);
        const capped = url.searchParams.get('all') === '1' ? sorted : sorted.slice(0, 20);
        return send({ ranking: capped.map(toRankingRow) });
      }

      if (path === '/experiences' && req.method === 'GET') {
        const ids = [...new Set([
          ...users.map((u) => u.experienceId),
          ...results.map((e) => e.partitionKey),
        ])].filter((id) => id !== 'users');
        return send({ experiences: ids });
      }

      // ---- admin endpoints (PIN-guarded) ----
      if (opsMatch) {
        if (req.headers['x-admin-pin'] !== ADMIN_PIN) {
          return send({ ok: false, error: 'forbidden' }, 403);
        }
        const [, pk, rk] = opsMatch;

        if (!pk && req.method === 'GET') {
          const list = (expId ? results.filter((e) => e.partitionKey === expId) : results)
            .map(toOpsRow)
            .sort((a, b) => a.elapsedMs - b.elapsedMs);
          return send({ results: list });
        }
        if (!pk && req.method === 'POST') {
          const body = await readBody(req);
          if (
            !body.user || !body.experienceId || !body.endedAt ||
            typeof body.elapsedMs !== 'number' || body.elapsedMs <= 0
          ) {
            return send({ ok: false, error: 'invalid result payload' }, 400);
          }
          const e = addResult(body);
          return send({ ok: true, partitionKey: e.partitionKey, rowKey: e.rowKey }, 201);
        }
        if (!pk && req.method === 'DELETE') {
          const before = results.length;
          const keep = expId ? results.filter((e) => e.partitionKey !== expId) : [];
          results.length = 0;
          results.push(...keep);
          return send({ ok: true, deleted: before - results.length });
        }
        if (pk && req.method === 'PATCH') {
          const e = results.find((r) => r.partitionKey === pk && r.rowKey === rk);
          if (!e) return send({ ok: false, error: 'not found' }, 404);
          const body = await readBody(req);
          for (const f of ['user', 'startedAt', 'endedAt', 'result']) {
            if (body[f] !== undefined) e[f] = String(body[f]);
          }
          if (body.elapsedMs !== undefined) e.elapsedMs = Number(body.elapsedMs);
          for (const f of ['routeMinutes', 'appointmentAt']) {
            if (body[f] !== undefined) {
              if (body[f] === null) delete e[f]; else e[f] = body[f];
            }
          }
          return send({ ok: true });
        }
        if (pk && req.method === 'DELETE') {
          const i = results.findIndex((r) => r.partitionKey === pk && r.rowKey === rk);
          if (i < 0) return send({ ok: false, error: 'not found' }, 404);
          results.splice(i, 1);
          return send({ ok: true });
        }
      }

      res.statusCode = 404;
      res.end();
    });
  },
};

export default defineConfig({
  base: '/kiosko/',
  plugins: [mockApi],
  // Pinned: the experience app's VITE_API_BASE_URL points at this port.
  server: { port: 5174, strictPort: true },
  // Build stamp — theme choice is invalidated on every deploy
  define: { __KIOSK_BUILD__: JSON.stringify(new Date().toISOString()) },
});
