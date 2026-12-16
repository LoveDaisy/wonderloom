import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { digest, confinedFile } from './prepare-historical-publication.mjs';

// Archive-package verification only. These frozen packages are no longer the
// active colour publications; no drill may replace the revised site articles.
export async function verifyHistoricalPackages(packages, recipe) {
  const expected = new Map();
  for (const article of recipe.articles.filter(article => article.package)) {
    expected.set(`${article.package}/${article.output}`, article.outputSha256);
    for (const figure of article.figures.filter(figure => figure.include)) expected.set(`${article.package}/${dirname(article.output) === '.' ? '' : dirname(article.output) + '/'}img/${figure.outputName}`, figure.sha256);
  }
  const actual = [];
  async function walk(path = '') {
    for (const entry of await readdir(join(packages, path), { withFileTypes: true })) {
      const key = path ? `${path}/${entry.name}` : entry.name;
      assert(!entry.isSymbolicLink(), 'Package symlink forbidden');
      if (entry.isDirectory()) await walk(key); else { assert(entry.isFile()); actual.push(key); }
    }
  }
  await walk();
  assert.deepEqual(actual.sort(), [...expected.keys()].sort(), 'Package file allowlist differs');
  for (const [path, hash] of expected) {
    assert.match(hash ?? '', /^[a-f0-9]{64}$/, 'An independently pinned digest is required');
    assert.equal(digest(await confinedFile(packages, path)), hash, `Package digest differs: ${path}`);
  }
  return expected.size;
}
