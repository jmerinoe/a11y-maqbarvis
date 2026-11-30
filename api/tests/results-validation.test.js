// results-validation.test.js — POST /api/results accepts 'desisted' and
// rejects unknown result values; ranking excludes desisted rows.
// @azure/functions is mocked to capture handlers; the table layer uses the
// same in-memory fake as table.test.js.

import { describe, it, expect, beforeEach, vi } from 'vitest';

const handlers = new Map();
const store = new Map(); // `${pk}|${rk}` → entity

vi.mock('@azure/functions', () => ({
  app: {
    http: (name, config) => handlers.set(name, config.handler),
  },
}));

vi.mock('@azure/data-tables', () => ({
  TableClient: {
    fromConnectionString: () => ({
      createTable: async () => {},
      createEntity: async (entity) => {
        store.set(`${entity.partitionKey}|${entity.rowKey}`, { ...entity });
      },
      listEntities: async function* () {
        yield* store.values();
      },
    }),
  },
}));

// Event key is required on writes — fake the env var.
process.env.EVENT_KEY = 'test-key';
await import('../src/functions/public.js');

function req(body, query = '') {
  return {
    json: async () => body,
    headers: new Map([['x-event-key', 'test-key']]),
    query: new URLSearchParams(query),
    params: {},
  };
}

const validPayload = {
  user: 'Ana',
  experienceId: 'chromatic',
  startedAt: '2026-01-01T10:00:00Z',
  endedAt: '2026-01-01T10:04:00Z',
  elapsedMs: 240000,
};

beforeEach(() => {
  store.clear();
});

describe('POST /api/results — result validation', () => {
  it('accepts result: desisted', async () => {
    const res = await handlers.get('results')(req({ ...validPayload, result: 'desisted' }));
    expect(res.status).toBe(201);
    expect([...store.values()][0].result).toBe('desisted');
  });

  it('rejects unknown result values', async () => {
    const res = await handlers.get('results')(req({ ...validPayload, result: 'cheated' }));
    expect(res.status).toBe(400);
    expect(store.size).toBe(0);
  });
});

describe('GET /api/ranking — desisted exclusion', () => {
  it('returns only completed/abandoned rows', async () => {
    await handlers.get('results')(req({ ...validPayload, result: 'desisted', user: 'Ana' }));
    await handlers.get('results')(req({ ...validPayload, user: 'Belén' }));

    const res = await handlers.get('ranking')(req(null, 'experienceId=chromatic'));
    expect(res.jsonBody.ranking.map((r) => r.user)).toEqual(['Belén']);
  });
});
