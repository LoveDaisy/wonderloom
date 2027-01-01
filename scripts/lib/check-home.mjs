import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const section = (html, id) => html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?</section>`))?.[0] ?? '';
const hrefs = html => [...html.matchAll(/\bhref="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'));
const required = (html, targets, context) => {
  for (const href of targets) assert(hrefs(html).includes(href), `home: ${context} missing ${href}`);
};

export function verifyHomeMarkup(html) {
  const sections = ['folds', 'meili', 'light-path', 'calendar', 'eclipse', 'trails'];
  let previous = -1;
  for (const id of sections) {
    assert(section(html, id), `home: missing selection ${id}`);
    const position = html.indexOf(`id="${id}"`);
    assert(position > previous, `home: selection order differs at ${id}`);
    previous = position;
  }
  assert(html.includes('理解一个现象，') && html.includes('试着把它重新造出来。'), 'home: opening premise missing');
  assert(/<figure\b[^>]*\bdata-stitch-board[\s>]/.test(html) && /<button\b[^>]*\bdata-stitch-toggle[\s>]/.test(html), 'home: pausable stitch board missing');
  for (const id of ['home-title', 'light-path', 'light-path-title', 'folds', 'folds-title', 'questions-title', 'routes-title', 'stitch-caption']) assert(html.includes(`id="${id}"`), `home: legacy anchor missing ${id}`);
  assert(!html.includes('cy-stations') && !html.includes('光是其中的一条路'), 'home: obsolete optical hierarchy');
  required(section(html, 'folds'), ['/writing/folds/', '/projects/folds/', 'https://folds.wonderloom.space/web/story/?from=wonderloom'], 'folds');
  const mountain = section(html, 'meili');
  assert(mountain.includes('把澜沧江大峡谷填平，梅里雪山会矮多少？'), 'home: Meili question missing');
  required(mountain, ['https://altiora.wonderloom.space/?from=wonderloom', '/writing/articles/mountains-2/#hidden-valley', '/writing/mountains/', '/projects/altiora/'], 'Meili continuation');
  const frames = [...mountain.matchAll(/<figure\b[^>]*data-fill-frame="(\d+)"[^>]*>[\s\S]*?<\/figure>/g)];
  assert.deepEqual(frames.map(match => match[1]), ['0', '50', '100'], 'home: sample states missing or reordered');
  for (const [frame, amount] of frames) {
    assert(!/^<figure[^>]*\bhidden\b/.test(frame), 'home: no-script frame hidden');
    assert(frame.includes(`src="/home/meili-${amount}.webp"`) && frame.includes('loading="lazy"'), 'home: sample identity or lazy loading differs');
    assert(frame.includes('width="1200"') && frame.includes('height="500"'), 'home: sample aspect ratio changed');
    required(frame, [`/home/meili-${amount}.webp`], 'full sample');
    if (amount !== '0') {
      for (const tag of ['template', 'noscript']) assert(new RegExp(`<${tag}\\b[^>]*>\\s*<img\\b[^>]*src="/home/meili-${amount}.webp"`).test(frame), 'home: deferred sample identity or fallback differs');
    }
  }
  for (const amount of ['0', '50', '100']) assert(new RegExp(`<button\\b[^>]*data-fill="${amount}"[^>]*aria-pressed="${amount === '0'}"`).test(mountain), 'home: sample control state differs');
  assert(/<button\b[^>]*\bdata-fill-reset[\s>]/.test(mountain) && mountain.includes('role="status"'), 'home: reset/status missing');
  assert(/<noscript\b/.test(mountain) && mountain.includes('离散取样') && mountain.includes('不作连续求解') && mountain.includes('同高平地对照不同'), 'home: sample conditions or fallback missing');
  assert(mountain.indexOf('先猜一猜') < mountain.indexOf('data-fill-frame') && mountain.indexOf('原本也看不见谷底') > mountain.indexOf('data-fill-frame'), 'home: guess/observe sequence differs');
  assert(!html.includes('/gongga.html') && !html.includes('/namcha.html'), 'home: competing mountain doorway');
  required(section(html, 'light-path'), ['/writing/articles/drawing-light/', '/projects/lumice/'], 'crystal');
  required(section(html, 'calendar'), ['/writing/calendar/'], 'calendar');
  required(section(html, 'eclipse'), ['/projects/umbrelume/', 'https://umbrelume.wonderloom.space/?from=wonderloom'], 'eclipse');
  const trails = section(html, 'trails');
  for (const title of ['光', '山川', '万物成形', '时间']) assert(trails.includes(`>${title}</`), `home: missing trail ${title}`);
  required(trails, ['/writing/ice-halos/', '/writing/articles/spectral-rendering/', '/writing/colour-space-spectral-rendering/', '/projects/cerulea/', 'https://cerulea.wonderloom.space/?from=wonderloom', '/explore/paths/understand-halos/', '/explore/paths/spectrum-to-colour/', '#meili', '/explore/topics/morphogenesis/', '/writing/calendar/', '/explore/', '/writing/', '/projects/'], 'preserved doorway');
  assert(trails.includes('读本站全文：光谱渲染'), 'home: reading action differs from availability');
  assert(!html.includes('cy-station-source'), 'home: sources differ from availability');
  required(html, ['/about/'], 'author');
  assert(!/<iframe\b/.test(html), 'home: full experiment embedded');
}

// Independent capture identities, obtained from the fixed upstream canvas,
// rather than accepting whichever hashes the site's own manifest declares.
const sampleHashes = [
  '2e41f4af04875863a18080e31c143bfec89982979344492a418d512b48903e14',
  'ab0f8ea10d5ea82bce9b234ebb1adf5c94d1b78cacbb42f7e7f280faae3763a0',
  'ba49f3ed426a218270c4639aca3cbaca8da9628e864cd71009777679ceca5ec2',
];
export async function verifyHomeAssets(dist) {
  const provenance = JSON.parse(await readFile(join(dist, 'home/meili-source.json')));
  assert.equal(provenance.sourceCommit, '87ba11d9774e523d14a84909efac552da90d3b11', 'home: upstream capture version changed');
  assert.equal(provenance.terrainSha256, 'abcca8fe160cc0fa4bb6455fc8187c873dc433c047b96c76d8a0031637d467fe', 'home: terrain identity changed');
  assert.deepEqual(provenance.frames.map(frame => frame.fill), [0, 50, 100]);
  for (const [index, amount] of [0, 50, 100].entries()) {
    const bytes = await readFile(join(dist, `home/meili-${amount}.webp`));
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest, sampleHashes[index], 'home: sample differs from fixed capture');
    assert.equal(provenance.frames[index].sha256, digest, 'home: sample provenance differs');
  }
  const notice = await readFile(join(dist, 'home/meili-notice.txt'), 'utf8');
  for (const text of ['Copernicus WorldDEM-30 © DLR', 'Airbus', 'do not incur any liability', 'No endorsement', 'License-COPDEM-30.pdf']) assert(notice.includes(text), 'home: terrain notice incomplete');
}
