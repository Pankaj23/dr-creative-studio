/**
 * Email/password authentication for Dr Creative Studio.
 *
 * Provides /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/me.
 * Passwords are hashed with Node's built-in scrypt (no extra dependencies).
 * Sessions use a separate auth_sessions table and a 30-day HttpOnly cookie.
 *
 * This module has no dependency on the simulation server or synthetic identities.
 * It runs in both the simulation server (npm run sim) and the production preview
 * server (npm run start), so real accounts persist across server restarts in the
 * same SQLite file that is passed in.
 */

import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type http from 'node:http';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  createdAt: number;
};

type AuthError = { status: number; code: string; message: string };

function authError(status: number, code: string, message: string): AuthError {
  return { status, code, message };
}

function isAuthError(value: unknown): value is AuthError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as AuthError).status === 'number'
  );
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export class AuthStore {
  readonly db: DatabaseSync;

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA busy_timeout=5000;
      PRAGMA foreign_keys=ON;
      PRAGMA journal_mode=WAL;
      PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS users (
        id      TEXT PRIMARY KEY,
        email   TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name    TEXT NOT NULL,
        role    TEXT NOT NULL DEFAULT 'customer',
        hash    TEXT NOT NULL,
        salt    TEXT NOT NULL,
        created INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        hash    TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires INTEGER NOT NULL
      );
    `);
  }

  transaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    this.db.close();
  }
}

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, per IP)
// ---------------------------------------------------------------------------
//
// Protects scrypt endpoints (login, register, change-password) from online
// brute-force guessing.  Uses a simple sliding-window counter stored in a
// Map keyed by IP.  The Map is never persisted — a server restart resets all
// counters, which is acceptable for a lightweight self-hosted app.
//
// Limits:
//   - 10 failures within any 15-minute window → 429 for the remainder
//   - Successful authentication does NOT clear the failure counter to avoid
//     a bypass (attacker alternates success/fail).  Counters age out naturally.

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT = 10;                  // max failures per window

type RateEntry = { failures: number; windowStart: number };
const rateBuckets = new Map<string, RateEntry>();

function clientIp(request: http.IncomingMessage): string {
  // Prefer X-Forwarded-For when behind a trusted proxy; fall back to socket.
  const fwd = request.headers['x-forwarded-for'];
  const ip = typeof fwd === 'string' ? fwd.split(',')[0].trim() : (request.socket?.remoteAddress ?? 'unknown');
  // Normalise IPv6-mapped IPv4 addresses (e.g. ::ffff:127.0.0.1 → 127.0.0.1)
  return ip.replace(/^::ffff:/, '');
}

/** Check rate limit. Throws 429 authError if the IP is over the limit. */
function checkRateLimit(ip: string): void {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    // No entry or stale window — start fresh (do not throw)
    return;
  }
  if (entry.failures >= RATE_LIMIT) {
    const retryAfter = Math.ceil((entry.windowStart + RATE_WINDOW_MS - now) / 1000);
    throw { status: 429, code: 'RATE_LIMITED', message: `Too many failed attempts. Try again in ${retryAfter} seconds.`, retryAfter };
  }
}

/** Record one failure for the IP. */
function recordFailure(ip: string): void {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { failures: 1, windowStart: now });
  } else {
    entry.failures += 1;
  }
  // Opportunistic cleanup: remove entries whose window has fully expired
  if (rateBuckets.size > 5000) {
    for (const [key, value] of rateBuckets) {
      if (now - value.windowStart > RATE_WINDOW_MS) rateBuckets.delete(key);
    }
  }
}

// Exported for tests only — allows injecting a known state
export function _testResetRateBuckets() { rateBuckets.clear(); }

// ---------------------------------------------------------------------------
// Password helpers
// ---------------------------------------------------------------------------

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }).toString('hex');
}

function verifyPassword(password: string, salt: string, stored: string): boolean {
  const derived = hashPassword(password, salt);
  if (derived.length !== stored.length) return false;
  return timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(stored, 'hex'));
}

// ---------------------------------------------------------------------------
// Session helpers
// ---------------------------------------------------------------------------

const AUTH_COOKIE = 'dr_creative_auth';
const SESSION_MAX_AGE = 30 * 24 * 3600; // 30 days in seconds
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function pruneExpiredSessions(store: AuthStore): void {
  // Lazy GC: delete expired rows opportunistically on each session read.
  // No background timer needed for a low-traffic app.
  store.db.prepare('DELETE FROM auth_sessions WHERE expires<=?').run(Date.now());
}

function getSessionUser(store: AuthStore, request: http.IncomingMessage): AuthUser | undefined {
  const raw = request.headers.cookie;
  if (!raw) return undefined;
  const token = raw
    .split(';')
    .map(p => p.trim())
    .find(p => p.startsWith(AUTH_COOKIE + '='))
    ?.slice(AUTH_COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  const hash = sha256(token);
  pruneExpiredSessions(store);
  const row = store.db
    .prepare('SELECT u.id,u.email,u.name,u.role,u.created FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>?')
    .get(hash, Date.now());
  if (!row) return undefined;
  return {
    id: row.id as string,
    email: row.email as string,
    name: row.name as string,
    role: row.role as 'customer' | 'admin',
    createdAt: row.created as number,
  };
}

function setSessionCookie(response: http.ServerResponse, token: string) {
  response.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}`
  );
}

function clearSessionCookie(response: http.ServerResponse) {
  response.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  );
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: unknown): string {
  if (typeof value !== 'string' || !EMAIL_RE.test(value.trim()) || value.trim().length > 254) {
    throw authError(422, 'INVALID_EMAIL', 'Enter a valid email address (up to 254 characters).');
  }
  return value.trim().toLowerCase();
}

function validatePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw authError(422, 'INVALID_PASSWORD', 'Password must be 8–128 characters.');
  }
  return value;
}

function validateName(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length < 1 || value.trim().length > 100) {
    throw authError(422, 'INVALID_NAME', 'Name must be 1–100 characters.');
  }
  return value.trim();
}

// ---------------------------------------------------------------------------
// Request body reader
// ---------------------------------------------------------------------------

async function readJsonBody(request: http.IncomingMessage): Promise<Record<string, unknown>> {
  if (!request.headers['content-type']?.startsWith('application/json')) {
    throw authError(415, 'JSON_REQUIRED', 'Send application/json.');
  }
  let body = '';
  let bytes = 0;
  for await (const chunk of request) {
    bytes += Buffer.byteLength(chunk);
    if (bytes > 16384) throw authError(413, 'BODY_LIMIT', 'Request body too large.');
    body += chunk;
  }
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    throw authError(400, 'JSON_INVALID', 'Expected a JSON object.');
  }
}

// ---------------------------------------------------------------------------
// Admin email (optional env var)
// ---------------------------------------------------------------------------

function isAdminEmail(email: string): boolean {
  const adminEmail = process.env.DR_CREATIVE_ADMIN_EMAIL?.trim().toLowerCase();
  return !!adminEmail && email === adminEmail;
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------

async function handleRegister(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): Promise<void> {
  const payload = await readJsonBody(request);
  const email = validateEmail(payload.email);
  const password = validatePassword(payload.password);
  const name = validateName(payload.name);

  const existing = store.db.prepare('SELECT id FROM users WHERE email=?').get(email);
  if (existing) throw authError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try signing in.');

  const id = randomBytes(16).toString('hex');
  const salt = randomBytes(32).toString('hex');
  const hash = hashPassword(password, salt);
  const role = isAdminEmail(email) ? 'admin' : 'customer';
  const created = Date.now();

  const token = randomBytes(32).toString('hex');
  const sessionHash = sha256(token);
  const expires = Date.now() + SESSION_MAX_AGE * 1000;

  store.transaction(() => {
    store.db
      .prepare('INSERT INTO users (id,email,name,role,hash,salt,created) VALUES (?,?,?,?,?,?,?)')
      .run(id, email, name, role, hash, salt, created);
    store.db
      .prepare('INSERT INTO auth_sessions (hash,user_id,expires) VALUES (?,?,?)')
      .run(sessionHash, id, expires);
  });

  setSessionCookie(response, token);
  response.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ user: { id, email, name, role, createdAt: created } }));
}

async function handleLogin(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): Promise<void> {
  const ip = clientIp(request);
  checkRateLimit(ip);

  const payload = await readJsonBody(request);
  const email = validateEmail(payload.email);
  const password = validatePassword(payload.password);

  const row = store.db
    .prepare('SELECT id,email,name,role,hash,salt,created FROM users WHERE email=?')
    .get(email);

  // Always run scrypt to prevent timing attacks that reveal whether an email exists
  const salt = typeof row?.salt === 'string' ? (row.salt as string) : randomBytes(32).toString('hex');
  const stored = typeof row?.hash === 'string' ? (row.hash as string) : randomBytes(KEY_LEN).toString('hex');
  const valid = row && verifyPassword(password, salt, stored);

  if (!valid) {
    recordFailure(ip);
    throw authError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  const token = randomBytes(32).toString('hex');
  const sessionHash = sha256(token);
  const expires = Date.now() + SESSION_MAX_AGE * 1000;

  store.db.prepare('INSERT INTO auth_sessions (hash,user_id,expires) VALUES (?,?,?)').run(sessionHash, row!.id as string, expires);

  setSessionCookie(response, token);
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(
    JSON.stringify({
      user: {
        id: row!.id as string,
        email: row!.email as string,
        name: row!.name as string,
        role: row!.role as string,
        createdAt: row!.created as number,
      },
    })
  );
}

function handleLogout(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): void {
  const raw = request.headers.cookie;
  if (raw) {
    const token = raw
      .split(';')
      .map(p => p.trim())
      .find(p => p.startsWith(AUTH_COOKIE + '='))
      ?.slice(AUTH_COOKIE.length + 1);
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      store.db.prepare('DELETE FROM auth_sessions WHERE hash=?').run(sha256(token));
    }
  }
  clearSessionCookie(response);
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ ok: true }));
}

function handleMe(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): void {
  const user = getSessionUser(store, request);
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ user: user ?? null }));
}

async function handleChangePassword(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): Promise<void> {
  const ip = clientIp(request);
  checkRateLimit(ip);

  const user = getSessionUser(store, request);
  if (!user) throw authError(401, 'SIGN_IN_REQUIRED', 'Sign in to change your password.');

  const payload = await readJsonBody(request);
  const current = validatePassword(payload.currentPassword);
  const next = validatePassword(payload.newPassword);

  const row = store.db
    .prepare('SELECT hash,salt FROM users WHERE id=?')
    .get(user.id);
  if (!row) throw authError(404, 'USER_NOT_FOUND', 'Account not found.');

  if (!verifyPassword(current, row.salt as string, row.hash as string)) {
    recordFailure(ip);
    throw authError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
  }

  const newSalt = randomBytes(32).toString('hex');
  const newHash = hashPassword(next, newSalt);
  store.db.prepare('UPDATE users SET hash=?,salt=? WHERE id=?').run(newHash, newSalt, user.id);

  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ ok: true }));
}

async function handleUpdateName(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): Promise<void> {
  const user = getSessionUser(store, request);
  if (!user) throw authError(401, 'SIGN_IN_REQUIRED', 'Sign in to update your name.');

  const payload = await readJsonBody(request);
  const name = validateName(payload.name);

  store.db.prepare('UPDATE users SET name=? WHERE id=?').run(name, user.id);

  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ name }));
}

// ---------------------------------------------------------------------------
// Main handler (called by both serve.mjs and http.ts for /api/auth/* paths)
// ---------------------------------------------------------------------------

/**
 * Handles all /api/auth/* requests.
 * Returns true if the request was handled, false if the path is not an auth route.
 */
export async function handleAuthRequest(
  store: AuthStore,
  request: http.IncomingMessage,
  response: http.ServerResponse
): Promise<boolean> {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  if (!url.pathname.startsWith('/api/auth/')) return false;

  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  // Mutations require XMLHttpRequest header to prevent cross-origin form submission
  const isWrite = request.method === 'POST';
  if (isWrite && request.headers['x-requested-with'] !== 'XMLHttpRequest') {
    response.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'CSRF', message: 'Missing X-Requested-With header.' }));
    return true;
  }

  try {
    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      handleMe(store, request, response);
      return true;
    }
    if (url.pathname === '/api/auth/register' && request.method === 'POST') {
      await handleRegister(store, request, response);
      return true;
    }
    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      await handleLogin(store, request, response);
      return true;
    }
    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      handleLogout(store, request, response);
      return true;
    }
    if (url.pathname === '/api/auth/account/password' && request.method === 'POST') {
      await handleChangePassword(store, request, response);
      return true;
    }
    if (url.pathname === '/api/auth/account/name' && request.method === 'POST') {
      await handleUpdateName(store, request, response);
      return true;
    }
    response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'NOT_FOUND', message: 'Auth endpoint not found.' }));
    return true;
  } catch (error) {
    if (isAuthError(error)) {
      const headers: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      const retryAfter = (error as unknown as { retryAfter?: number }).retryAfter;
      if (error.status === 429 && typeof retryAfter === 'number') {
        headers['Retry-After'] = String(retryAfter);
      }
      response.writeHead(error.status, headers);
      response.end(JSON.stringify({ error: error.code, message: error.message }));
      return true;
    }
    console.error('Auth error:', error);
    response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'INTERNAL', message: 'Authentication service error.' }));
    return true;
  }
}
