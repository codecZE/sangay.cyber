import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './worker.mjs';

const root = fileURLToPath(new URL('../dist/portfolio/browser', import.meta.url));
const workerEnv = { SERPER_API_KEY: process.env.SERPER_API_KEY };
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.gif', 'image/gif'],
]);

await readFile(resolve(root, 'index.html')).catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  throw new Error('Run npm run build before starting the portfolio.');
});

const server = createServer(async (request, reply) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const response = await worker.fetch(new Request(url, { method: request.method }), workerEnv);
      reply.writeHead(response.status, Object.fromEntries(response.headers));
      reply.end(await response.text());
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      reply.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    const pathname = decodeURIComponent(url.pathname);
    const assetPath = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    const asset = resolve(root, '.' + assetPath);
    if (!asset.startsWith(root + sep)) {
      reply.writeHead(404).end();
      return;
    }

    const content = await readFile(asset);
    reply.writeHead(200, { 'Content-Type': mime.get(extname(asset)) ?? 'application/octet-stream' });
    reply.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const status = error instanceof URIError ? 400 : ['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code) ? 404 : 500;
    reply.writeHead(status).end();
  }
});

const port = Number(process.env.PORT ?? 8787);
server.listen(port, '127.0.0.1', () => {
  console.log('Portfolio running at http://127.0.0.1:' + server.address().port);
});
