// Serve only a marked private preview's dist, always on IPv4 loopback.
// Astro 7 preview's host flag must not be trusted for unpublished material.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
assert(args.length === 2 || args.length === 4, 'Usage: serve-local-preview --directory <marked-site> [--port <port>]');
assert(args[0] === '--directory' && (args.length === 2 || args[2] === '--port'), 'Invalid preview arguments');
const site = await realpath(resolve(args[1]));
assert.equal(await readFile(join(site, '.wonderloom-local-preview'), 'utf8'), 'local-only\n');
const root = await realpath(join(site, 'dist'));
const port = Number(args[3] ?? 4326);
assert(Number.isInteger(port) && port > 0 && port < 65536, 'Invalid preview port');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = decodeURIComponent(url.pathname);
    let file = resolve(root, `.${path}`);
    if (!file.startsWith(root + sep) && file !== root) throw new Error('Outside preview');
    let info = await lstat(file);
    if (info.isDirectory()) {
      if (!path.endsWith('/')) { response.writeHead(301, { Location: path + '/' + url.search }).end(); return; }
      file = join(file, 'index.html'); info = await lstat(file);
    }
    const canonical = await realpath(file);
    if (!info.isFile() || canonical !== file || !canonical.startsWith(root + sep)) throw new Error('Not a preview file');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : await readFile(join(root, '404.html')).catch(() => 'Not found'));
  }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', async () => {
  const address = server.address();
  assert.equal(address.address, '127.0.0.1');
  await writeFile(join(site, '.preview-server.json'), JSON.stringify({ ...address, pid: process.pid }) + '\n');
  console.log(`Local-only preview: http://127.0.0.1:${port}/ (pid ${process.pid}); Ctrl-C to stop.`);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
