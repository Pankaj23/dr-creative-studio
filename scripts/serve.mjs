import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { mkdirSync } from 'node:fs';

// Auth store is loaded dynamically so this file remains a plain .mjs (no TypeScript transform needed).
// We use the compiled TypeScript output only when available; in dev the sim server handles auth directly.
const { AuthStore, handleAuthRequest } = await import('../src/server/auth.ts');

const root = path.resolve('dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

mkdirSync('.data', { recursive: true });
const authStore = new AuthStore('.data/auth.sqlite');

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', 'http://localhost');

    // Auth API — handleAuthRequest sends its own complete response (including errors)
    if (url.pathname.startsWith('/api/auth/')) {
      await handleAuthRequest(authStore, request, response);
      return;
    }

    if (!['GET', 'HEAD'].includes(request.method ?? '')) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    const pathname = decodeURIComponent(url.pathname);
    let file = path.resolve(root, `.${pathname}`);
    if (path.relative(root, file).startsWith('..')) { response.writeHead(403).end(); return; }
    if (!path.extname(pathname)) file = path.join(root, 'index.html');
    const body = await fs.readFile(file);
    response.writeHead(200, {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      'Cache-Control': ['.html', '.js', '.css'].includes(path.extname(file)) ? 'no-store' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (!response.headersSent) {
      const isNotFound =
        error instanceof Error && 'code' in error && error.code === 'ENOENT';
      response.writeHead(isNotFound ? 404 : 500, { 'Content-Type': 'text/plain' }).end(isNotFound ? 'Not found' : 'Server error');
    }
  }
});
server.listen(3000, '127.0.0.1', () => console.log('Dr Creative Studio · http://127.0.0.1:3000'));
