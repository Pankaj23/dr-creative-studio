import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { SimulationService, WorkflowError, identity } from './workflow.ts';
import { AuthStore, handleAuthRequest } from './auth.ts';

export function assertLocalSimulation(mode: string) {
  if (mode !== 'local-simulation' || process.env.NODE_ENV === 'production' || process.env.DR_CREATIVE_ENV === 'production') throw new Error('Synthetic identities/payments are disabled outside explicit local-simulation mode.');
}
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const cookieName = 'dr_creative_local_simulation';
const mime: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

export function createSimulationServer(service: SimulationService, options: { mode: string; staticDir: string; authStore?: AuthStore }) {
  assertLocalSimulation(options.mode);
  const root = path.resolve(options.staticDir);
  function session(request: http.IncomingMessage) {
    const token = request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
    const row = service.store.db.prepare('SELECT * FROM sessions WHERE hash=?').get(sha(token));
    return row && Number(row.expires) > Date.now() ? { hash: row.hash as string, identity: row.identity as string, csrf: row.csrf as string } : undefined;
  }
  const authStore = options.authStore;
  return http.createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '')) throw new WorkflowError(421, 'LOCAL_HOST_ONLY', 'The simulator accepts only loopback hosts.');
      const url = new URL(request.url ?? '/', `http://${request.headers.host}`);
      if (authStore && url.pathname.startsWith('/api/auth/')) {
        await handleAuthRequest(authStore, request, response);
        return;
      }
      if (!url.pathname.startsWith('/api/sim/')) {
        if (!['GET', 'HEAD'].includes(request.method ?? '')) { response.writeHead(405).end(); return; }
        const decoded = decodeURIComponent(url.pathname);
        let file = path.resolve(root, '.' + decoded);
        if (path.relative(root, file).startsWith('..')) { response.writeHead(403).end(); return; }
        if (!path.extname(decoded)) file = path.join(root, 'index.html');
        try {
          const body = await fs.readFile(file);
          response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
          response.end(request.method === 'HEAD' ? undefined : body);
        } catch { response.writeHead(404).end('Not found'); }
        return;
      }
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      const current = session(request);
      if (request.method === 'GET') {
        if (url.pathname === '/api/sim/status') { response.end(JSON.stringify({ ...service.meta(), actor: current ? identity(current.identity) : null, csrf: current?.csrf ?? null })); return; }
        if (url.pathname === '/api/sim/requests') { response.end(JSON.stringify(service.list(current?.identity))); return; }
        if (url.pathname.startsWith('/api/sim/requests/')) { response.end(JSON.stringify(service.view(current?.identity, decodeURIComponent(url.pathname.slice('/api/sim/requests/'.length))))); return; }
        throw new WorkflowError(404, 'NOT_FOUND', 'Simulation API not found.');
      }
      if (request.method !== 'POST') throw new WorkflowError(405, 'METHOD', 'Use GET or POST.');
      if (request.headers.origin !== `http://${request.headers.host}`) throw new WorkflowError(403, 'ORIGIN', 'Same-origin requests are required.');
      if (!request.headers['content-type']?.startsWith('application/json')) throw new WorkflowError(415, 'JSON_REQUIRED', 'Send application/json.');
      let body = ''; let bytes = 0;
      for await (const chunk of request) { bytes += Buffer.byteLength(chunk); if (bytes > 65536) throw new WorkflowError(413, 'BODY_LIMIT', 'Simulation input is too large.'); body += chunk; }
      let payload: Record<string, unknown>;
      try { payload = JSON.parse(body); if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error(); }
      catch { throw new WorkflowError(400, 'JSON_INVALID', 'Expected a JSON object.'); }
      if (url.pathname === '/api/sim/session') {
        const actor = identity(typeof payload.identity === 'string' ? payload.identity : undefined);
        const token = randomBytes(32).toString('hex'); const csrf = randomBytes(24).toString('hex');
        service.store.transaction(() => {
          if (current) service.store.db.prepare('DELETE FROM sessions WHERE hash=?').run(current.hash);
          service.store.db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(sha(token), actor.id, csrf, Date.now() + 8 * 3600000);
        });
        response.setHeader('Set-Cookie', `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/api/sim; Max-Age=28800`);
        response.end(JSON.stringify({ actor, csrf })); return;
      }
      if (url.pathname === '/api/sim/estimate') { response.end(JSON.stringify(service.estimate(payload.lines))); return; }
      if (!current) throw new WorkflowError(401, 'SIGN_IN_REQUIRED', 'Choose a synthetic identity.');
      const csrf = request.headers['x-simulation-csrf'];
      if (typeof csrf !== 'string' || !/^[a-f0-9]{48}$/.test(csrf) || !timingSafeEqual(Buffer.from(csrf), Buffer.from(current.csrf))) throw new WorkflowError(403, 'CSRF', 'Refresh the local simulator session.');
      if (url.pathname !== '/api/sim/commands') throw new WorkflowError(404, 'NOT_FOUND', 'Simulation API not found.');
      const key = request.headers['idempotency-key'];
      const result = service.execute(current.identity, typeof payload.kind === 'string' ? payload.kind : '', payload.input, typeof key === 'string' ? key : '');
      response.end(JSON.stringify(result));
    } catch (error) {
      const known = error instanceof WorkflowError;
      if (!known) console.error('Local simulator error:', error);
      response.writeHead(known ? error.status : 500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ error: known ? error.code : 'INTERNAL', message: known ? error.message : 'Local transaction failed; no partial command was committed.' }));
    }
  });
}
