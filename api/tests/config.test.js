// config.test.js — GET /api/config exposes the blindOverlay flag (default
// true) and POST /api/ops/config persists it under the admin PIN.
// @azure/functions is mocked to capture handlers; the table layer uses an
// in-memory fake including getEntity/upsertEntity for the settings table.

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
      getEntity: async (pk, rk) => {
        const e = store.get(`${pk}|${rk}`);
        if (!e) {
          const err = new Error('not found');
          err.statusCode = 404;
          throw err;
        }
        return e;
      },
      upsertEntity: async (entity) => {
        const key = `${entity.partitionKey}|${entity.rowKey}`;
        store.set(key, { ...store.get(key), ...entity });
      },
      listEntities: async function* () {
        yield* store.values();
      },
    }),
  },
}));

process.env.ADMIN_PIN = '1234';
await import('../src/functions/public.js');
await import('../src/functions/admin.js');

function req(body, pin = '1234') {
  return {
    json: async () => body,
    headers: new Map([['x-admin-pin', pin]]),
    query: new URLSearchParams(),
    params: {},
  };
}

beforeEach(() => {
  store.clear();
});

describe('GET /api/config', () => {
  it('defaults blindOverlay to true when unset', async () => {
    const res = await handlers.get('config')(req(null));
    expect(res.jsonBody.blindOverlay).toBe(true);
  });

  it('reflects the persisted flag', async () => {
    await handlers.get('adminConfigSet')(req({ blindOverlay: false }));
    const res = await handlers.get('config')(req(null));
    expect(res.jsonBody.blindOverlay).toBe(false);
  });
});

describe('POST /api/ops/config', () => {
  it('persists the flag with a valid PIN', async () => {
    const res = await handlers.get('adminConfigSet')(req({ blindOverlay: false }));
    expect(res.jsonBody.ok).toBe(true);
    expect(store.get('global|blindOverlay').value).toBe(false);
  });

  it('rejects without the admin PIN', async () => {
    const res = await handlers.get('adminConfigSet')(req({ blindOverlay: false }, 'wrong'));
    expect(res.status).toBe(403);
    expect(store.size).toBe(0);
  });

  it('rejects a non-boolean flag', async () => {
    const res = await handlers.get('adminConfigSet')(req({ blindOverlay: 'yes' }));
    expect(res.status).toBe(400);
    expect(store.size).toBe(0);
  });
});
