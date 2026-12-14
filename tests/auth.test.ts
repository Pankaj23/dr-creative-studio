/**
 * Tests for the email/password authentication module.
 * Uses in-memory SQLite; no network, no real passwords stored.
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { AuthStore, handleAuthRequest, _testResetRateBuckets, type AuthUser } from '../src/server/auth.ts';
import http from 'node:http';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeStore() {
  return new AuthStore(':memory:');
}

type MockResponse = {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  json<T = Record<string, unknown>>(): T;
};

/** Build a fake IncomingMessage-like object */
function req(
  method: string,
  url: string,
  body?: Record<string, unknown>,
  extraHeaders: Record<string, string> = {}
): http.IncomingMessage {
  const chunks: Buffer[] = [];
  if (body) chunks.push(Buffer.from(JSON.stringify(body)));
  const mock = {
    method,
    url,
    headers: {
      host: 'localhost',
      'content-type': body ? 'application/json' : undefined,
      'x-requested-with': 'XMLHttpRequest',
      ...extraHeaders,
    },
    [Symbol.asyncIterator]: async function* () {
      for (const chunk of chunks) yield chunk;
    },
  };
  return mock as unknown as http.IncomingMessage;
}

/** Build a mock ServerResponse */
function res(): { mock: MockResponse; response: http.ServerResponse } {
  const mock: MockResponse = { statusCode: 200, headers: {}, body: '', json<T>() { return JSON.parse(mock.body) as T; } };
  const response = {
    statusCode: 200,
    setHeader(name: string, value: string) { mock.headers[name.toLowerCase()] = value; },
    writeHead(code: number, headers?: Record<string, string>) {
      mock.statusCode = code;
      if (headers) for (const [k, v] of Object.entries(headers)) mock.headers[k.toLowerCase()] = v;
      return response;
    },
    end(data?: string) { if (data) mock.body = data; },
  };
  return { mock, response: response as unknown as http.ServerResponse };
}

async function call(
  store: AuthStore,
  method: string,
  url: string,
  body?: Record<string, unknown>,
  extraHeaders: Record<string, string> = {}
): Promise<MockResponse> {
  const { mock, response } = res();
  await handleAuthRequest(store, req(method, url, body, extraHeaders), response);
  return mock;
}

/** Extract session token from Set-Cookie header */
function extractToken(setCookie: string | undefined): string | undefined {
  if (!setCookie) return undefined;
  const match = setCookie.match(/dr_creative_auth=([a-f0-9]{64})/);
  return match?.[1];
}

/** Add session cookie to headers for authenticated requests */
function withCookie(token: string): Record<string, string> {
  return { cookie: `dr_creative_auth=${token}` };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('auth: registration', () => {
  it('registers a new user and returns a session cookie', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', {
      email: 'alice@example.com',
      password: 'password123',
      name: 'Alice',
    });
    assert.equal(r.statusCode, 201);
    const { user } = r.json<{ user: AuthUser }>();
    assert.equal(user.email, 'alice@example.com');
    assert.equal(user.name, 'Alice');
    assert.equal(user.role, 'customer');
    assert.ok(user.id, 'user has an id');
    assert.ok(extractToken(r.headers['set-cookie']), 'session cookie is set');
    store.close();
  });

  it('rejects a duplicate email (case-insensitive)', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'bob@example.com', password: 'password123', name: 'Bob' });
    const r = await call(store, 'POST', '/api/auth/register', { email: 'BOB@example.com', password: 'different99', name: 'Bob2' });
    assert.equal(r.statusCode, 409);
    assert.equal(r.json<{ error: string }>().error, 'EMAIL_TAKEN');
    store.close();
  });

  it('rejects an invalid email address', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', { email: 'notanemail', password: 'password123', name: 'X' });
    assert.equal(r.statusCode, 422);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_EMAIL');
    store.close();
  });

  it('rejects a password shorter than 8 characters', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', { email: 'x@example.com', password: 'short', name: 'X' });
    assert.equal(r.statusCode, 422);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_PASSWORD');
    store.close();
  });

  it('rejects a missing name', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', { email: 'x@example.com', password: 'password123', name: '' });
    assert.equal(r.statusCode, 422);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_NAME');
    store.close();
  });

  it('requires X-Requested-With header to prevent CSRF', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', { email: 'x@example.com', password: 'password123', name: 'X' }, { 'x-requested-with': '' });
    assert.equal(r.statusCode, 403);
    assert.equal(r.json<{ error: string }>().error, 'CSRF');
    store.close();
  });
});

describe('auth: login', () => {
  it('logs in with correct credentials and returns a session cookie', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'carol@example.com', password: 'correcthorse', name: 'Carol' });
    const r = await call(store, 'POST', '/api/auth/login', { email: 'carol@example.com', password: 'correcthorse' });
    assert.equal(r.statusCode, 200);
    const { user } = r.json<{ user: AuthUser }>();
    assert.equal(user.email, 'carol@example.com');
    assert.ok(extractToken(r.headers['set-cookie']), 'login sets a new session cookie');
    store.close();
  });

  it('login is case-insensitive on email', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'dave@example.com', password: 'password123', name: 'Dave' });
    const r = await call(store, 'POST', '/api/auth/login', { email: 'DAVE@EXAMPLE.COM', password: 'password123' });
    assert.equal(r.statusCode, 200);
    store.close();
  });

  it('rejects wrong password with 401, not 404 (no user enumeration via error code)', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'eve@example.com', password: 'correctpass', name: 'Eve' });
    const r = await call(store, 'POST', '/api/auth/login', { email: 'eve@example.com', password: 'wrongpass!!' });
    assert.equal(r.statusCode, 401);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_CREDENTIALS');
    store.close();
  });

  it('rejects an unknown email with 401 (same code as wrong password)', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/login', { email: 'nobody@example.com', password: 'password123' });
    assert.equal(r.statusCode, 401);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_CREDENTIALS');
    store.close();
  });
});

describe('auth: session (me)', () => {
  it('returns the user for a valid session', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'frank@example.com', password: 'password123', name: 'Frank' });
    const token = extractToken(reg.headers['set-cookie'])!;
    const r = await call(store, 'GET', '/api/auth/me', undefined, withCookie(token));
    assert.equal(r.statusCode, 200);
    assert.equal(r.json<{ user: AuthUser }>().user.email, 'frank@example.com');
    store.close();
  });

  it('returns null user when no session cookie is present', async () => {
    const store = makeStore();
    const r = await call(store, 'GET', '/api/auth/me');
    assert.equal(r.statusCode, 200);
    assert.equal(r.json<{ user: null }>().user, null);
    store.close();
  });

  it('returns null user for a malformed session token', async () => {
    const store = makeStore();
    const r = await call(store, 'GET', '/api/auth/me', undefined, { cookie: 'dr_creative_auth=notavalidtoken' });
    assert.equal(r.statusCode, 200);
    assert.equal(r.json<{ user: null }>().user, null);
    store.close();
  });
});

describe('auth: logout', () => {
  it('invalidates the session cookie on logout', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'grace@example.com', password: 'password123', name: 'Grace' });
    const token = extractToken(reg.headers['set-cookie'])!;

    // Confirm session works before logout
    const before = await call(store, 'GET', '/api/auth/me', undefined, withCookie(token));
    assert.equal(before.json<{ user: AuthUser }>().user.name, 'Grace');

    // Logout
    const out = await call(store, 'POST', '/api/auth/logout', {}, withCookie(token));
    assert.equal(out.statusCode, 200);

    // Session should now be gone
    const after = await call(store, 'GET', '/api/auth/me', undefined, withCookie(token));
    assert.equal(after.json<{ user: null }>().user, null);
    store.close();
  });
});

describe('auth: admin role via env var', () => {
  it('grants admin role when email matches DR_CREATIVE_ADMIN_EMAIL', async () => {
    const store = makeStore();
    const original = process.env.DR_CREATIVE_ADMIN_EMAIL;
    process.env.DR_CREATIVE_ADMIN_EMAIL = 'owner@drcreative.in';
    try {
      const r = await call(store, 'POST', '/api/auth/register', {
        email: 'owner@drcreative.in',
        password: 'studiopassword1',
        name: 'Studio Owner',
      });
      assert.equal(r.statusCode, 201);
      assert.equal(r.json<{ user: AuthUser }>().user.role, 'admin');
    } finally {
      if (original === undefined) delete process.env.DR_CREATIVE_ADMIN_EMAIL;
      else process.env.DR_CREATIVE_ADMIN_EMAIL = original;
    }
    store.close();
  });

  it('a regular user does not get admin role', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/register', { email: 'regular@example.com', password: 'password123', name: 'Regular' });
    assert.equal(r.json<{ user: AuthUser }>().user.role, 'customer');
    store.close();
  });
});

describe('auth: routing', () => {
  it('returns false (not handled) for non-auth routes', async () => {
    const store = makeStore();
    const { mock, response } = res();
    const handled = await handleAuthRequest(store, req('GET', '/api/sim/status'), response);
    assert.equal(handled, false);
    store.close();
  });

  it('returns 404 for unknown auth sub-paths', async () => {
    const store = makeStore();
    const r = await call(store, 'GET', '/api/auth/unknown');
    assert.equal(r.statusCode, 404);
    store.close();
  });
});

describe('auth: change password', () => {
  it('changes the password with correct current password, allows login with new password', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'henry@example.com', password: 'oldpassword', name: 'Henry' });
    const token = extractToken(reg.headers['set-cookie'])!;

    // Change password
    const change = await call(store, 'POST', '/api/auth/account/password',
      { currentPassword: 'oldpassword', newPassword: 'newpassword99' },
      withCookie(token)
    );
    assert.equal(change.statusCode, 200);
    assert.ok(change.json<{ ok: boolean }>().ok);

    // Old password no longer works
    const badLogin = await call(store, 'POST', '/api/auth/login', { email: 'henry@example.com', password: 'oldpassword' });
    assert.equal(badLogin.statusCode, 401);

    // New password works
    const goodLogin = await call(store, 'POST', '/api/auth/login', { email: 'henry@example.com', password: 'newpassword99' });
    assert.equal(goodLogin.statusCode, 200);
    store.close();
  });

  it('rejects incorrect current password', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'iris@example.com', password: 'correctpass', name: 'Iris' });
    const token = extractToken(reg.headers['set-cookie'])!;

    const r = await call(store, 'POST', '/api/auth/account/password',
      { currentPassword: 'wrongguess!', newPassword: 'newpassword99' },
      withCookie(token)
    );
    assert.equal(r.statusCode, 401);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_CREDENTIALS');

    // Original password still works
    const login = await call(store, 'POST', '/api/auth/login', { email: 'iris@example.com', password: 'correctpass' });
    assert.equal(login.statusCode, 200);
    store.close();
  });

  it('rejects a new password shorter than 8 characters', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'jay@example.com', password: 'password123', name: 'Jay' });
    const token = extractToken(reg.headers['set-cookie'])!;

    const r = await call(store, 'POST', '/api/auth/account/password',
      { currentPassword: 'password123', newPassword: 'short' },
      withCookie(token)
    );
    assert.equal(r.statusCode, 422);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_PASSWORD');
    store.close();
  });

  it('requires authentication — returns 401 without a session', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/account/password',
      { currentPassword: 'password123', newPassword: 'newpassword99' }
    );
    assert.equal(r.statusCode, 401);
    assert.equal(r.json<{ error: string }>().error, 'SIGN_IN_REQUIRED');
    store.close();
  });
});

describe('auth: update name', () => {
  it('updates the display name and returns the new name', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'kim@example.com', password: 'password123', name: 'Kim' });
    const token = extractToken(reg.headers['set-cookie'])!;

    const r = await call(store, 'POST', '/api/auth/account/name',
      { name: 'Kimberly' },
      withCookie(token)
    );
    assert.equal(r.statusCode, 200);
    assert.equal(r.json<{ name: string }>().name, 'Kimberly');

    // Session now reflects new name
    const me = await call(store, 'GET', '/api/auth/me', undefined, withCookie(token));
    assert.equal(me.json<{ user: AuthUser }>().user.name, 'Kimberly');
    store.close();
  });

  it('rejects an empty name', async () => {
    const store = makeStore();
    const reg = await call(store, 'POST', '/api/auth/register', { email: 'leo@example.com', password: 'password123', name: 'Leo' });
    const token = extractToken(reg.headers['set-cookie'])!;

    const r = await call(store, 'POST', '/api/auth/account/name',
      { name: '' },
      withCookie(token)
    );
    assert.equal(r.statusCode, 422);
    assert.equal(r.json<{ error: string }>().error, 'INVALID_NAME');
    store.close();
  });

  it('requires authentication — returns 401 without a session', async () => {
    const store = makeStore();
    const r = await call(store, 'POST', '/api/auth/account/name', { name: 'Anonymous' });
    assert.equal(r.statusCode, 401);
    assert.equal(r.json<{ error: string }>().error, 'SIGN_IN_REQUIRED');
    store.close();
  });
});

describe('auth: rate limiting', () => {
  // Reset the shared in-process rate-limit map before each test to avoid cross-test contamination
  before(() => _testResetRateBuckets());

  it('blocks after RATE_LIMIT failures from the same IP', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'ratetest@example.com', password: 'correctpass', name: 'RateTest' });
    const ip = { 'x-forwarded-for': '10.0.0.1' };

    // Ten failures accumulate (each returns 401, not yet rate-limited)
    for (let i = 0; i < 10; i++) {
      const r = await call(store, 'POST', '/api/auth/login', { email: 'ratetest@example.com', password: 'wrongpass!!' }, ip);
      assert.equal(r.statusCode, 401, `Attempt ${i + 1} should be 401`);
    }

    // Eleventh attempt — now blocked (10 failures on record)
    const r = await call(store, 'POST', '/api/auth/login', { email: 'ratetest@example.com', password: 'wrongpass!!' }, ip);
    assert.equal(r.statusCode, 429);
    assert.equal(r.json<{ error: string }>().error, 'RATE_LIMITED');
    assert.ok(r.headers['retry-after'], 'Retry-After header must be set');

    store.close();
  });

  it('a different IP is not affected by another IP being rate-limited', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'ratetest2@example.com', password: 'correctpass', name: 'RateTest2' });
    const ipA = { 'x-forwarded-for': '10.0.0.2' };
    const ipB = { 'x-forwarded-for': '10.0.0.3' };

    // Exhaust ipA (10 failures → 11th is blocked)
    for (let i = 0; i < 10; i++) {
      await call(store, 'POST', '/api/auth/login', { email: 'ratetest2@example.com', password: 'wrongpass!!' }, ipA);
    }
    const blocked = await call(store, 'POST', '/api/auth/login', { email: 'ratetest2@example.com', password: 'wrongpass!!' }, ipA);
    assert.equal(blocked.statusCode, 429, 'ipA should be blocked after 10 failures');

    // ipB is unaffected and can still log in with the correct password
    const ok = await call(store, 'POST', '/api/auth/login', { email: 'ratetest2@example.com', password: 'correctpass' }, ipB);
    assert.equal(ok.statusCode, 200);

    store.close();
  });

  it('a successful login from a rate-limited IP is still allowed when under the limit', async () => {
    const store = makeStore();
    await call(store, 'POST', '/api/auth/register', { email: 'ratetest3@example.com', password: 'correctpass', name: 'RateTest3' });
    const ip = { 'x-forwarded-for': '10.0.0.4' };

    // 5 failures — still under limit
    for (let i = 0; i < 5; i++) {
      await call(store, 'POST', '/api/auth/login', { email: 'ratetest3@example.com', password: 'wrongpass!!' }, ip);
    }

    // Correct password still works
    const r = await call(store, 'POST', '/api/auth/login', { email: 'ratetest3@example.com', password: 'correctpass' }, ip);
    assert.equal(r.statusCode, 200);

    store.close();
  });
});
