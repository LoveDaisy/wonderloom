import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';
import { selectManuscriptImages, applyEdits, parseMarkdown, tableImageEdits, normalizeMathFences } from '../../scripts/lib/writing-lab/convert.mjs';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { createSource, commitFixture } from './fixtures.mjs';

const processor = await createMarkdownProcessor({ smartypants: false, remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeKatex, mathOptions]] });
const table = '| Long lens | Wide lens |\n| :--- | ---: |\n| ![Portrait](img/tall.svg) | ![Landscape](img/wide.svg) |';
const credit = '*Place. [**Photographer**](https://example.test/credit), [license](https://example.test/license).*';
const prose = '$x_i$\n\n$$x^2$$\n\n```md\n![code](missing.png)\n```\n\n| Value | Error |\n| --- | ---: |\n| 1 | 0.01 |';
const convert = (text, originalUrl = () => '/original.png') => {
  const selected = selectManuscriptImages(text);
  return applyEdits(selected.markdown, selected.images.flatMap(image => tableImageEdits(image, selected.tableImages.get(image), { url: originalUrl(image), alt: image.alt, width: 200, height: 400 })));
};

test('table context comes from GFM syntax, and only complete image-only body rows opt in', () => {
  const selection = selectManuscriptImages(`${table}\n\n${prose}`);
  assert.equal(selection.images.length, 2);
  assert(selection.images.every(image => selection.tableImages.get(image).comparison));
  for (const mixed of [table.replace('![Landscape](img/wide.svg)', '0.01'), table.replace('![Portrait](img/tall.svg)', 'Text ![Portrait](img/tall.svg)'), table + '\n| 1 | 2 |', table.replace('Long lens', '![header](img/a.svg)')]) {
    assert([...selectManuscriptImages(mixed).tableImages.values()].every(context => !context.comparison));
  }
  assert.equal(selectManuscriptImages('![ordinary](img/a.svg)').tableImages.size, 0);
});

test('inline table conversion renders headers, both image cells and the following credit without block leakage', async () => {
  const source = `${table}\n\n${credit}\n\n${prose}`;
  const converted = convert(source);
  assert(converted.endsWith(normalizeMathFences(`${credit}\n\n${prose}`)));
  assert(!converted.includes('<figure'));
  const tree = parseMarkdown(converted);
  assert.equal(tree.children.filter(node => node.type === 'table').length, 2);
  assert.equal(tree.children[0].children[1].children.length, 2);
  const { code } = await processor.render(converted);
  assert.match(code, /<th align="left">Long lens<\/th>/);
  assert.match(code, /<th align="right">Wide lens<\/th>/);
  assert.equal((code.match(/<td[^>]*><a class="article-image-original"/g) ?? []).length, 2);
  assert.match(code, /<\/table>\s*<p><em>Place\. <a href="https:\/\/example.test\/credit"><strong>Photographer/);
  assert(code.includes('class="katex"') && !code.includes('katex-error'));
  assert(code.includes('<td align="right">0.01</td>'));
  assert(!code.includes('src="missing.png"'));
});

test('table attributes escape pipes, quotes, HTML and line breaks without introducing cells or executable markup', async () => {
  const source = table.replace('Portrait', '&quot; & <script> \\| text');
  const converted = convert(source);
  const tree = parseMarkdown(converted);
  assert.equal(tree.children[0].children[1].children.length, 2);
  const { code } = await processor.render(converted);
  // The HTML serializer may decode angle brackets inside quoted attributes.
  // Quotes must remain encoded, and no script tag may exist outside attributes.
  assert(!code.replace(/"[^"]*"/g, '""').includes('<script>'));
  assert.match(code, /alt="&#x22; &#x26; <script> \| text"/);
  assert(converted.includes('&#124;'));
  const selected = selectManuscriptImages(table), image = selected.images[0];
  const edits = tableImageEdits(image, selected.tableImages.get(image), {url:'/image.png',attributes:{src:'/image.png\n|x'},alt:'"\nonerror="x"\r|',width:20,height:30});
  assert(!edits[0].value.includes('\n'));
  assert(edits[0].value.includes('&quot;&#10;onerror=&quot;x&quot;&#13;&#124;'));
});

test('authored direct and reference links are kept without nesting original-image anchors', async () => {
  for (const [image, definition] of [['[![Portrait](img/tall.svg)](https://example.test/author)', ''], ['[![Portrait](img/tall.svg)][credit]', '\n\n[credit]: https://example.test/author']]) {
    const converted = convert(table.replace('![Portrait](img/tall.svg)', image) + definition);
    const { code } = await processor.render(converted);
    assert.match(code, /<a href="https:\/\/example.test\/author"><img[^>]+><\/a> <a class="article-image-original"/);
    assert(!/<a[^>]*>\s*<a\b/.test(code));
  }
});

for (const [format, delimiter, tags] of [['plain', '', ['', '']], ['emphasis', '*', ['<em>', '</em>']], ['strong', '**', ['<strong>', '</strong>']], ['nested emphasis and strong', '***', ['<em><strong>', '</strong></em>']], ['strikethrough', '~~', ['<del>', '</del>']]]) {
  for (const reference of [false, true]) {
    test(`${format} image retains the whole ${reference ? 'reference' : 'direct'} credit link`, async () => {
      const label = `credit ${delimiter}![Portrait](img/tall.svg)${delimiter} name`;
      const link = reference ? `[${label}][author]` : `[${label}](https://example.test/author)`;
      const source = `| A | B |\n| --- | --- |\n| ${link} | x |` + (reference ? '\n\n[author]: https://example.test/author' : '');
      const { code } = await processor.render(convert(source));
      const cell = code.match(/<td>([^]*?)<\/td>/)[1];
      const anchors = [...cell.matchAll(/<a\b[^>]*>([^]*?)<\/a>/g)];
      assert.equal(anchors.length, 2);
      assert.match(anchors[0][0], /^<a href="https:\/\/example.test\/author">credit /);
      assert(anchors[0][0].endsWith(' name</a>'));
      assert(anchors[0][1].includes(`${tags[0]}<img class="article-table-image"`));
      assert(anchors[0][1].endsWith(`${tags[1]} name`));
      assert.match(anchors[1][0], /^<a class="article-image-original" href="\/original.png" aria-label="Portrait（查看原图）">查看原图<\/a>$/);
      assert(anchors.every(anchor => !/<a\b/.test(anchor[1])));
      assert.equal(cell, anchors.map(anchor => anchor[0]).join(' '));
    });
  }
}

for (const reference of [false, true]) {
  test(`multiple images in one ${reference ? 'reference' : 'direct'} link keep originals outside in source order`, async () => {
    const label = 'credit *![First](img/first.svg)* middle **![Second](img/second.svg)** and ![Third](img/third.svg) name';
    const link = reference ? `[${label}][author]` : `[${label}](https://example.test/author)`;
    const source = `| A | B |\n| --- | --- |\n| ${link} | x |` + (reference ? '\n\n[author]: https://example.test/author' : '');
    const { code } = await processor.render(convert(source, image => `/original/${image.alt}.svg`));
    const cell = code.match(/<td>([^]*?)<\/td>/)[1];
    const anchors = [...cell.matchAll(/<a\b[^>]*>([^]*?)<\/a>/g)];
    const urls = ['First', 'Second', 'Third'].map(name => `/original/${name}.svg`);
    assert.equal(anchors.length, 4);
    assert.match(anchors[0][0], /^<a href="https:\/\/example.test\/author">credit /);
    assert(anchors[0][0].endsWith(' name</a>'));
    assert.deepEqual([...anchors[0][1].matchAll(/<img[^>]* src="([^"]+)"/g)].map(match => match[1]), urls);
    assert.deepEqual(anchors.slice(1).map(anchor => anchor[0].match(/href="([^"]+)"/)[1]), urls);
    assert.deepEqual(anchors.slice(1).map(anchor => anchor[0].match(/aria-label="([^"]+)"/)[1]), ['First（查看原图）', 'Second（查看原图）', 'Third（查看原图）']);
    assert(anchors.slice(1).every(anchor => anchor[1] === '查看原图'));
    assert(anchors.every(anchor => !/<a\b/.test(anchor[1])));
    assert.equal(cell, anchors.map(anchor => anchor[0]).join(' '));
  });
}

test('edits preserve shared insertion order and adjacent replacements while rejecting overlaps', () => {
  assert.equal(applyEdits('ab', [
    { start: 1, end: 1, value: ' first' },
    { start: 1, end: 1, value: ' second' },
    { start: 1, end: 2, value: 'B' },
  ]), 'a first secondB');
  assert.throws(() => applyEdits('abc', [{ start: 0, end: 2 }, { start: 1, end: 3 }]), /Overlapping manuscript edits/);
  assert.throws(() => applyEdits('abc', [{ start: 2, end: 1 }]), /Overlapping manuscript edits/);
});

test('actual sync validates table assets, keeps original aspect metadata and retains ordinary rich figures', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-table-'));
  const source = join(root, 'source'), outputRoot = join(root, 'output');
  const halo = manuscriptSources.find(source => source.id === 'ice-halos');
  try {
    const linkedTable = '| Credit | Note |\n| --- | --- |\n| [credit *![Portrait](img/tall.svg)* **![Landscape](img/wide.svg)** name][owner] | x |\n\n[owner]: https://example.test/owner';
    const body = `${table}\n\n${credit}\n\n${linkedTable}\n\n![Standalone](img/test.svg)\n*An **existing** caption with [credit](https://example.test).*\n\n${prose}`;
    await createSource(source, halo, [{body}]);
    for (const [name, width, height] of [['tall',200,400],['wide',600,300]]) await writeFile(join(source, `03-fixture/img/${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/></svg>`);
    const sync = () => syncWritingLab({sourceDirectory:source, expectedSha:commitFixture(source), trustedSources:[halo], outputRoot});
    const manifest = await sync();
    const output = matter(await readFile(join(outputRoot,'src/generated/writing-lab/articles/halo-3.md'),'utf8')).content;
    assert.equal((output.match(/<figure>/g) ?? []).length, 1);
    assert(output.includes('<figcaption>An <strong>existing</strong> caption'));
    assert.equal((parseMarkdown(output).children.filter(node => node.type === 'table')).length, 3);
    assert.deepEqual(manifest.articles[0].resources.slice(0,2).map(({width,height})=>[width,height]), [[200,400],[600,300]]);
    const { code } = await processor.render(output);
    const linkedCell = code.match(/<td><a href="https:\/\/example.test\/owner">([^]*?)<\/td>/)[0];
    assert.match(linkedCell, /<\/strong> name<\/a> <a class="article-image-original"/);
    assert.deepEqual([...linkedCell.matchAll(/class="article-image-original" href="([^"]+)"/g)].map(match => match[1]), manifest.articles[0].resources.slice(2,4).map(resource => resource.original));
    for (const resource of manifest.articles[0].resources) {
      assert(code.includes(`href="${resource.original}"`));
      assert.deepEqual(await readFile(join(outputRoot,'public',resource.original)),await readFile(join(source,resource.sourcePath)));
    }
    for (const [input, expected] of [
      [body.replace('img/tall.svg','https://example.test/unsafe.svg'), /External article image/],
      [body.replace('img/tall.svg','..%2F..%2Foutside.svg'), /ENOENT|escaping/],
      [body.replace('![Portrait](img/tall.svg)','![Portrait][ref]') + '\n\n[ref]: img/tall.svg', /Reference images/],
      [body.replace('![Portrait](img/tall.svg)','<img src="img/tall.svg">'), /Embedded media/],
    ]) {
      await writeFile(join(source,'03-fixture/相同文件名.md'), `---\ntype: directors-cut\nstatus: published\n---\n# Fixture\n\n${input}`);
      await assert.rejects(sync(), expected);
    }
    await writeFile(join(source,'03-fixture/相同文件名.md'), `---\ntype: directors-cut\nstatus: published\n---\n# Fixture\n\n${body}`);
    await writeFile(join(source,'03-fixture/img/tall.svg'),'version https://git-lfs.github.com/spec/v1\noid sha256:bad\nsize 3\n');
    await assert.rejects(sync(), /LFS pointer/);
  } finally { await rm(root,{recursive:true,force:true}); }
});
