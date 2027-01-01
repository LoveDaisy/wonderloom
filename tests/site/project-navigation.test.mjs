import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { relations } from '../../src/data/content-network.ts';

const read = id => readFile(new URL(`../../dist/projects/${id}/index.html`, import.meta.url), 'utf8');
const hrefs = html => [...html.matchAll(/\bhref="([^"]+)"/g)].map(([, href]) => href.replaceAll('&amp;', '&'));
const paired = [['altiora', 'mountains'], ['folds', 'folds']];

function assertPairedNavigation(html, series) {
  const target = `/writing/${series}/`;
  const opening = html.match(/<header class="loom-opening loom-project-opening">[\s\S]*?<\/header>/)?.[0] ?? '';
  const body = html.match(/<div class="loom-project-main">[\s\S]*?<aside class="loom-project-resources"/)?.[0] ?? '';
  const resources = html.match(/<aside class="loom-project-resources"[\s\S]*?<\/aside>/)?.[0] ?? '';
  assert.equal(hrefs(html).filter(href => href === target).length, 2, 'exactly opening and contextual continuation');
  assert.equal(hrefs(opening).filter(href => href === target).length, 1, 'opening reading entrance');
  assert.equal(hrefs(body).filter(href => href === target).length, 1, 'prose reading continuation');
  assert(!hrefs(resources).includes(target), 'no duplicate sidebar choice');
  assert(!html.includes('class="loom-split loom-project-connections"'), 'no empty single-edge diagram');
  for (const id of ['project-overview', 'project-resources', 'related-works', 'connections-title']) assert(html.includes(`id="${id}"`), `legacy bookmark ${id}`);
}

test('paired projects keep only opening and contextual reading, with legacy bookmarks', async () => {
  for (const [id, series] of paired) assertPairedNavigation(await read(id), series);
});

test('other projects keep every unique direct relationship and its full reason', async () => {
  for (const id of ['cerulea', 'umbrelume', 'lumice', 'lumice-integral']) {
    const html = await read(id);
    const section = html.match(/<section id="related-works"[\s\S]*?<\/section>/)?.[0] ?? '';
    const expected = relations.filter(r => r.from === `project:${id}` || r.to === `project:${id}`);
    assert.deepEqual([...section.matchAll(/<a\b[^>]*data-work-id="([^"]+)"/g)].map(([, work]) => work), expected.map(r => r.from === `project:${id}` ? r.to : r.from));
    for (const relation of expected) assert(section.includes(relation.explanation));
  }
  // No global edge was deleted to obtain the local projection.
  for (const [id, series] of paired) assert(relations.some(r => r.from === `series:${series}` && r.to === `project:${id}`));
});

test('project navigation gate rejects duplication, loss of continuation and loss of old bookmarks', async () => {
  for (const [id, series] of paired) {
    const html = await read(id);
    const target = `/writing/${series}/`;
    for (const broken of [
      html.replace('</aside>', `<a href="${target}">duplicate</a></aside>`),
      html.replace(`href="${target}"`, 'href="/writing/"'),
      html.replace('id="related-works"', 'id="removed"'),
      html.replace('id="connections-title"', 'id="removed"'),
    ]) assert.throws(() => assertPairedNavigation(broken, series));
  }
});
