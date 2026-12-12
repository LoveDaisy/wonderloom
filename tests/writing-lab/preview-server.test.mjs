import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';

// Drive the actual serving process, including MIME and failure responses.
test('private preview server binds loopback and serves only dist with no-store/noindex', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-preview-http-'));
  let child, exited;
  try {
    await mkdir(join(root, 'dist'));
    await writeFile(join(root, '.wonderloom-local-preview'), 'local-only\n');
    await writeFile(join(root, 'dist/index.html'), '<h1>合成预览</h1>');
    await writeFile(join(root, 'dist/404.html'), '<h1>未找到</h1>');
    await writeFile(join(root, 'dist/pixel.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
    await writeFile(join(root, 'private.txt'), 'outside dist');
    await symlink(join(root, 'private.txt'), join(root, 'dist/leak.txt'));
    const reservation = createServer();
    reservation.listen(0, '127.0.0.1'); await once(reservation, 'listening');
    const port = reservation.address().port;
    await new Promise(resolve => reservation.close(resolve));
    child = spawn(process.execPath, [new URL('../../scripts/serve-local-preview.mjs', import.meta.url).pathname, '--directory', root, '--port', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
    exited = once(child, 'exit');
    await Promise.race([once(child.stdout, 'data'), exited.then(() => { throw new Error('Preview server exited before listening'); })]);
    const url = `http://127.0.0.1:${port}`;
    const home = await fetch(url);
    assert.equal(home.status, 200); assert((await home.text()).includes('合成预览'));
    assert.equal(home.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(home.headers.get('cache-control'), 'no-store');
    assert.equal((await fetch(`${url}/pixel.png`)).headers.get('content-type'), 'image/png');
    for (const path of ['/missing/', '/leak.txt', '/private.txt', '/%2e%2e/private.txt']) assert.equal((await fetch(url + path)).status, 404);
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
    await assert.rejects(fetch(`http://[::1]:${port}/`), /fetch failed/);
  } finally {
    if (child && child.exitCode === null) child.kill('SIGTERM');
    if (exited) await exited;
    await rm(root, { recursive: true, force: true });
  }
});
