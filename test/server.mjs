// Local test server: serves the site and runs api/*.js with a fake Blob store.
// Run:  node test/server.mjs   then open http://localhost:4321 and /admin (password: test-pass-123)
import { registerHooks } from 'node:module';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PORT = 4321;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mock = pathToFileURL(path.join(root, 'test/mock-blob.mjs')).href;
registerHooks({ resolve: (spec, ctx, next) => (spec === '@vercel/blob' || spec === '@vercel/blob/client') ? { url: mock, shortCircuit: true } : next(spec, ctx) });

process.env.ADMIN_PASSWORD = 'test-pass-123';
process.env.BLOB_READ_WRITE_TOKEN ||= 'vercel_blob_rw_mockstore_mock';
process.env.ALLOWED_MEDIA_PREFIX = `http://localhost:${PORT}/_mock/`;
const { put } = await import(mock);
const store = globalThis.__mockStore;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(await Array.fromAsync(req));
  try {
    if (url.pathname.startsWith('/api/')) {
      const mod = await import(pathToFileURL(path.join(root, 'api', url.pathname.slice(5) + '.js')).href);
      const fn = mod[req.method];
      if (!fn) { res.writeHead(405).end(); return; }
      const out = await fn(new Request(url, { method: req.method, headers: req.headers, body }));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
      return;
    }
    if (url.pathname === '/_mock/upload') {
      const r = await put(url.searchParams.get('pathname'), body, { contentType: req.headers['content-type'] });
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(r));
      return;
    }
    if (url.pathname.startsWith('/_mock/')) {
      const f = store.get(decodeURIComponent(url.pathname.slice(7)));
      if (!f) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': f.type }).end(f.buf);
      return;
    }
    let file = url.pathname === '/' ? 'index.html' : url.pathname === '/admin' ? 'admin/index.html' : url.pathname.slice(1);
    if (file === 'admin/blob-client.js') file = 'test/mock-upload-client.js';
    const data = await fs.readFile(path.join(root, decodeURIComponent(file)));
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(data);
  } catch (e) {
    console.error(req.method, url.pathname, e.message);
    res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(e.message);
  }
}).listen(PORT, () => console.log(`Test server on http://localhost:${PORT}`));
