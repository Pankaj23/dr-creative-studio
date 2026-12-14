import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { SimulationStore } from '../src/server/store.ts';
import { SimulationService } from '../src/server/workflow.ts';
import { createSimulationServer, assertLocalSimulation } from '../src/server/http.ts';
import { defaultConfig } from '../src/lib/catalog.ts';

async function server(t: TestContext) {
  const store = new SimulationStore(':memory:'); const service = new SimulationService(store);
  const http = createSimulationServer(service, { mode: 'local-simulation', staticDir: 'dist' });
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise<void>(resolve => http.close(() => resolve())); store.close(); });
  const base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  const post = (path: string, value: unknown, headers: Record<string, string> = {}) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base, ...headers }, body: JSON.stringify(value) });
  const login = async (id: string) => { const response = await post('/api/sim/session', { identity: id }); const json = await response.json(); return { Cookie: response.headers.get('set-cookie')!.split(';')[0], 'X-Simulation-CSRF': json.csrf } as Record<string, string>; };
  return { store, service, http, base, post, login };
}
test('HTTP sessions enforce CSRF, origin, identity allowlist and record ownership instead of client role headers', async t => {
  const s = await server(t); assert.equal((await fetch(s.base + '/api/sim/requests')).status, 401);
  assert.equal((await s.post('/api/sim/session', { identity: 'administrator', role: 'admin' })).status, 401);
  assert.equal((await s.post('/api/sim/session', { identity: 'studio-admin' }, { Origin: 'https://foreign.example' })).status, 403);
  const ada = await s.login('customer-ada'); const input = { lines: [{ artId: 'ART-000001', config: defaultConfig, quantity: 2 }], ownerId: 'customer-bea', amount: 1 };
  const command = { kind: 'submit', input };
  assert.equal((await s.post('/api/sim/commands', command, { Cookie: ada.Cookie, 'X-User-Role': 'admin', 'Idempotency-Key': 'http-submit-key' })).status, 403);
  assert.equal((await s.post('/api/sim/commands', command, { ...ada, 'X-Simulation-CSRF': 'é'.repeat(48), 'Idempotency-Key': 'http-submit-key' })).status, 403);
  let response = await s.post('/api/sim/commands', command, { ...ada, 'Idempotency-Key': 'http-submit-key' }); assert.equal(response.status, 200);
  const record = await response.json(); assert.equal(record.ownerId, 'customer-ada'); assert.equal(record.originalEstimate, 300000);
  const bea = await s.login('customer-bea'); assert.equal((await fetch(s.base + '/api/sim/requests/' + record.id, { headers: bea })).status, 404);
  assert.deepEqual(await (await fetch(s.base + '/api/sim/requests', { headers: bea })).json(), []);
  response = await s.post('/api/sim/commands', { kind: 'cancel', input: { requestId: record.id, expectedVersion: record.version, whole: true, reason: 'Cross-account cancel attempt' } }, { ...bea, 'Idempotency-Key': 'http-cross-account' }); assert.equal(response.status, 404);
  const admin = await s.login('studio-admin'); assert.equal((await fetch(s.base + '/api/sim/requests/' + record.id, { headers: admin })).status, 200);
});
test('public server estimates reject malformed configurations and ignore browser prices', async t => {
  const s = await server(t);
  const response = await s.post('/api/sim/estimate', { lines: [{ artId: 'ART-000003', config: { ...defaultConfig, size: 'large', frame: 'dark' }, quantity: 2, amount: 0 }] });
  assert.equal(response.status, 200); assert.equal((await response.json()).total, 560000);
  assert.equal((await s.post('/api/sim/estimate', { lines: [{ artId: 'ART-000003', config: defaultConfig, quantity: 0 }] })).status, 422);
  assert.equal((await s.post('/api/sim/estimate', {}, { 'Content-Type': 'text/plain' })).status, 415);
});
test('synthetic facilities reject production configuration and any unspecified mode', () => {
  assert.throws(() => assertLocalSimulation('production'), /disabled/);
  const previous = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
  try { assert.throws(() => assertLocalSimulation('local-simulation'), /disabled/); }
  finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
  const previousApp = process.env.DR_CREATIVE_ENV; process.env.DR_CREATIVE_ENV = 'production';
  try { assert.throws(() => assertLocalSimulation('local-simulation'), /disabled/); }
  finally { if (previousApp === undefined) delete process.env.DR_CREATIVE_ENV; else process.env.DR_CREATIVE_ENV = previousApp; }
});
