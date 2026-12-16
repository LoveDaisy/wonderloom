// Mechanical export of specifically approved public snapshots. No candidate or
// directors-cut input is accepted. Audit/restore material never enters packages/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { imageSize } from 'image-size';
import { selectManuscriptImages } from './lib/writing-lab/convert.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
export async function confinedFile(root, path) {
  root = await realpath(root);
  const file = resolve(root, path);
  assert(file.startsWith(root + '/') && await realpath(file) === file && (await lstat(file)).isFile(), `Unsafe input path: ${path}`);
  return readFile(file);
}
export function restoreHistoricalBody(body, edits) {
  for (const edit of [...edits].reverse()) {
    assert.equal(body.slice(edit.offset, edit.offset + edit.after.length), edit.after, 'Restore edit mismatch');
    body = body.slice(0, edit.offset) + edit.before + body.slice(edit.offset + edit.after.length);
  }
  return body;
}
export async function prepareHistoricalPublication({ recipe, snapshots, fallbackImages, output }) {
  assert.equal(recipe.version, 1);
  output = resolve(output);
  const parent = await realpath(dirname(output));
  assert(parent !== project && !parent.startsWith(project + '/'), 'Publication audit must stay outside the delivery tree');
  // Exclusive, caller-owned output. On failure it remains visibly incomplete,
  // never a successful package; no existing output can be overwritten.
  await mkdir(output);
  const audit = { version: 1, offsetEncoding: 'UTF-16 code units', articles: [], files: [] };
  assert(Array.isArray(recipe.articles) && new Set(recipe.articles.map(article => article.id)).size === recipe.articles.length, 'Duplicate article identity');
  for (const article of recipe.articles) {
    if (article.package) {
      assert(/^[a-z-]+$/.test(article.package), 'Unsafe package identity');
      assert(/^[a-zA-Z0-9_./-]+\.md$/.test(article.output) && !article.output.startsWith('/') && article.output.split('/').every(part => part && part !== '.' && part !== '..'), 'Unsafe publication output path');
    }
    const raw = await confinedFile(snapshots, article.snapshot);
    assert.equal(digest(raw), article.snapshotSha256, `${article.id}: snapshot changed`);
    const parsed = matter(raw.toString('utf8'));
    assert.equal(parsed.data.type, 'zhihu-article', 'Only frozen public snapshots are inputs');
    assert.equal(String(parsed.data.zhihu_id), article.id);
    assert.equal(parsed.data.url, `https://zhuanlan.zhihu.com/p/${article.id}`);
    for (const key of ['publish', 'authoritative', 'migration_candidate', 'migration_status']) assert(!Object.hasOwn(parsed.data, key), 'Candidate markers are forbidden export inputs');
    assert(!/candidate|preview|draft/i.test(parsed.data.status ?? ''));
    const record = { id: article.id, routeId: article.routeId, snapshotSha256: article.snapshotSha256, historicalUrl: parsed.data.url, historicalUpdated: String(parsed.data.updated), package: article.package, withheldReason: article.withheldReason, figures: [], edits: [], originalHeader: raw.toString().slice(0, raw.toString().length - parsed.content.length) };
    let body = parsed.content;
    const replace = (before, after, reason) => {
      const offset = body.indexOf(before);
      assert(offset >= 0 && body.indexOf(before, offset + 1) < 0, `Non-unique edit: ${reason}`);
      record.edits.push({ offset, before, after, reason });
      body = body.slice(0, offset) + after + body.slice(offset + before.length);
    };
    // Downloader emits four aligned equations as inline math adjacent to prose.
    // Promote their delimiters only, preserving every TeX character.
    for (const match of [...body.matchAll(/^\$(\\begin\{aligned\}[^\n]+?)\$/gm)]) replace(match[0], `$$\n${match[1]}\n$$\n\n`, 'display aligned equation (TeX unchanged)');
    const selection = selectManuscriptImages(body);
    // Normalization is only needed to identify positions, not to rewrite prose.
    assert.equal(selection.images.length, article.figures.length, `${article.id}: figure coverage changed`);
    for (const [index, figure] of article.figures.entries()) {
      assert.equal(figure.number, index + 1);
      const node = selection.images[index];
      assert.equal(node.url, figure.snapshotPath);
      let bytes, input = 'snapshot';
      try { bytes = await confinedFile(snapshots, join(dirname(article.snapshot), figure.snapshotPath)); }
      catch (error) {
        // Only unavailable iCloud files may use the same frozen downloader bytes;
        // unsafe paths, wrong bytes, etc. must not silently fall back.
        if (!fallbackImages || !(['EAGAIN', 'EDEADLK', 'ENOENT'].includes(error.code) || error.errno === -11)) throw error;
        bytes = await confinedFile(fallbackImages, figure.snapshotPath.split('/').at(-1)); input = 'downloader-fallback';
      }
      assert.equal(digest(bytes), figure.sha256, `${article.id} F${figure.number}: image changed`);
      assert.equal(bytes.length, figure.bytes);
      const info = imageSize(bytes);
      const allowed = article.package && figure.include;
      record.figures.push({ ...figure, input, width: info.width, height: info.height, format: info.type, distributed: Boolean(allowed) });
      if (!article.package) continue;
      let replacement;
      if (allowed) {
        assert(figure.evidence && Object.keys(figure.evidence).length, 'Missing rights evidence');
        assert(/^[a-zA-Z0-9_.-]+\.(?:png|jpg)$/.test(figure.outputName));
        const extension = { png: '.png', jpg: '.jpg', jpeg: '.jpg' }[info.type];
        assert(extension && extname(figure.outputName) === extension, `${article.id} F${figure.number}: output extension must match detected ${info.type} image encoding`);
        const assetPath = join(dirname(article.output), 'img', figure.outputName);
        const path = join(output, 'packages', article.package, assetPath);
        await mkdir(dirname(path), { recursive: true }); await writeFile(path, bytes);
        replacement = `![](${['img', figure.outputName].join('/')})` + (figure.credit ? `\n\n${figure.credit}` : '');
        audit.files.push({ path: relative(output, path), sha256: digest(bytes), bytes: bytes.length });
      } else {
        assert(figure.reason, 'Missing exclusion reason');
        replacement = `> 此处历史配图未在本站收录。[查看知乎历史发表页中的第 ${figure.number} 图](${parsed.data.url})。`;
      }
      // Snapshot images have empty alt text. Explicitly reject a grammar change,
      // rather than broadly replacing image-looking text in equations or code.
      const before = `![](${figure.snapshotPath})`;
      assert(selection.markdown.slice(node.position.start.offset, node.position.end.offset) === before);
      replace(before, replacement, `figure ${figure.number}: ${allowed ? 'approved historical bytes and credit' : 'historical link only'}`);
    }
    assert.equal(record.originalHeader + restoreHistoricalBody(body, record.edits), raw.toString(), `${article.id}: lossless restore failed`);
    record.restoredSha256 = digest(Buffer.from(record.originalHeader + restoreHistoricalBody(body, record.edits)));
    if (article.package) {
      const header = { type: 'historical-publication', status: 'published', title: parsed.data.title, url: parsed.data.url, snapshotDigest: article.snapshotSha256, historicalUpdated: String(parsed.data.updated) };
      const text = `---\n${Object.entries(header).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n${body}`;
      assert(!/\/Users\/|file:\/\/|obsidian:|publish:\s*false|migration_status|审核|待审|仅本机|preview-sources/.test(text), 'Private scaffolding in publication');
      if (article.outputSha256) assert.equal(digest(Buffer.from(text)), article.outputSha256, 'Publication output changed');
      const path = join(output, 'packages', article.package, article.output);
      await mkdir(dirname(path), { recursive: true }); await writeFile(path, text);
      audit.files.push({ path: relative(output, path), sha256: digest(Buffer.from(text)), bytes: Buffer.byteLength(text) });
      record.output = relative(output, path); record.outputSha256 = digest(Buffer.from(text));
    }
    audit.articles.push(record);
  }
  audit.files.sort((a, b) => a.path.localeCompare(b.path));
  await writeFile(join(output, 'audit.json'), json(audit));
  await writeFile(join(output, 'SHA256SUMS'), audit.files.map(file => `${file.sha256}  ${file.path}`).join('\n') + '\n');
  await writeFile(join(output, 'COMPLETE.json'), json({ recipeSha256: digest(Buffer.from(json(recipe))), articleCount: audit.articles.filter(article => article.package).length, fileCount: audit.files.length }));
  return audit;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), options = {};
  for (let i = 0; i < args.length; i += 2) {
    assert(['--recipe', '--snapshots', '--fallback-images', '--output'].includes(args[i]) && args[i + 1], 'Usage: --recipe <json> --snapshots <Writing root> [--fallback-images <images>] --output <new directory>');
    options[args[i].slice(2)] = args[i + 1];
  }
  await prepareHistoricalPublication({ recipe: JSON.parse(await readFile(options.recipe, 'utf8')), snapshots: options.snapshots, fallbackImages: options['fallback-images'], output: options.output });
}
