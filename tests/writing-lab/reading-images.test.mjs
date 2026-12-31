import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile, stat, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createReadingImageGenerator, readingImageAttributes, readingImageRecipe, isLosslessWebp, pruneReadingCandidates } from '../../scripts/lib/writing-lab/reading-images.mjs';
import { checkReadingResource, checkReadingImageTag } from '../../scripts/lib/writing-lab/check-reading-images.mjs';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { createSource, commitFixture } from './fixtures.mjs';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-reading-'));
  try {
    const generate = createReadingImageGenerator({ assetsRoot: join(root, 'writing-lab-assets'), cacheRoot: join(root, 'cache') });
    await run({ root, generate });
  } finally { await rm(root, { recursive: true, force: true }); }
}
async function resourceFor(bytes, type, width, height) {
  return { sourcePath: 'synthetic.' + type, original: `/writing-lab-assets/original/${digest(bytes)}.${type}`, sha256: digest(bytes), bytes: bytes.length, width, height, type };
}

test('bounded sizes never upscale and PNG pixels/alpha/colour survive lossless encoding at native size', () => fixture(async ({ root, generate }) => {
  const bytes = await sharp({ create: { width: 400, height: 200, channels: 4, background: '#234a7380' } }).png().toBuffer();
  const resource = await resourceFor(bytes, 'png', 400, 200);
  Object.assign(resource, await generate(bytes, resource));
  assert.deepEqual(resource.variants.map(({ width }) => width), [180, 400]);
  const native = await readFile(join(root, resource.variants.at(-1).url));
  assert.deepEqual(await sharp(native).raw().toBuffer(), await sharp(bytes).raw().toBuffer());
  assert.notEqual(resource.display, resource.original);
  const small = await sharp({ create: { width: 32, height: 18, channels: 3, background: 'white' } }).jpeg().toBuffer();
  assert.deepEqual((await generate(small, await resourceFor(small, 'jpg', 32, 18))).variants.map(item => item.width), [32]);
}));

test('content and recipe addressing deduplicates across references; warm cache is reused, corrupt cache regenerates', () => fixture(async ({ root, generate }) => {
  const bytes = await sharp({ create: { width: 2200, height: 800, channels: 3, background: '#234a73' } }).jpeg().toBuffer();
  const resource = await resourceFor(bytes, 'jpg', 2200, 800);
  const result = await generate(bytes, resource);
  assert.equal(await generate(bytes, { ...resource, sourcePath: 'elsewhere.jpg' }), result);
  assert(result.candidates.some(v => v.width === 2100));
  assert(result.variants.at(-1).width <= 2200);
  const first = result.variants[0], path = join(root, 'cache', first.url.split('/').at(-1));
  const before = await stat(path);
  const freshGenerator = () => createReadingImageGenerator({ assetsRoot: join(root, 'writing-lab-assets'), cacheRoot: join(root, 'cache') });
  assert.deepEqual(await freshGenerator()(bytes, resource), result);
  assert.equal((await stat(path)).mtimeMs, before.mtimeMs);
  await writeFile(path, 'corrupt cache');
  assert.deepEqual(await freshGenerator()(bytes, resource), result);
  const different = await sharp(bytes).modulate({ brightness: 0.5 }).jpeg().toBuffer();
  assert.notEqual((await generate(different, await resourceFor(different, 'jpg', 2200, 800))).display, result.display);
  assert.equal((await readdir(join(root, 'writing-lab-assets/reading'))).length, result.variants.length * 2);
}));

test('SVG, GIF and animated WebP keep their original bytes and animation', () => fixture(async ({ generate }) => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"/>');
  const raw = Buffer.concat([Buffer.alloc(4 * 4 * 3, 120), Buffer.alloc(4 * 4 * 3, 240)]);
  const animation = sharp(raw, { raw: { width: 4, height: 8, channels: 3, pageHeight: 4 } });
  for (const [bytes, type, width, height] of [[svg, 'svg', 300, 200], [await animation.clone().gif({ loop: 0, delay: [100, 100] }).toBuffer(), 'gif', 4, 4], [await animation.clone().webp({ loop: 0, delay: [100, 100] }).toBuffer(), 'webp', 4, 4]]) {
    if (type !== 'svg') assert.equal((await sharp(bytes, { animated: true }).metadata()).pages, 2);
    const resource = await resourceFor(bytes, type, width, height);
    const output = await generate(bytes, resource);
    assert.equal(output.display, resource.original);
    assert.deepEqual(output.variants, []);
    const anotherSource = { ...resource, original: resource.original.replace('/original/', '/other-source/original/') };
    assert.equal((await generate(bytes, anotherSource)).display, anotherSource.original);
  }
}));

test('APNG control chunks are preserved even when the decoder sees only its default frame', () => fixture(async ({ generate }) => {
  const { crc32 } = await import('node:zlib');
  const chunk = (type, data) => {
    const payload = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), crc = Buffer.alloc(4);
    size.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(payload));
    return Buffer.concat([size, payload, crc]);
  };
  const frame = async background => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 4, background } }).png().toBuffer();
    const chunks = [];
    for (let offset = 8; offset < png.length;) {
      const length = png.readUInt32BE(offset), type = png.toString('ascii', offset + 4, offset + 8);
      chunks.push({ type, data: png.subarray(offset + 8, offset + 8 + length) }); offset += length + 12;
    }
    return chunks;
  };
  const first = await frame('red'), second = await frame('blue');
  const control = seq => {
    const data = Buffer.alloc(26); data.writeUInt32BE(seq); data.writeUInt32BE(4, 4); data.writeUInt32BE(4, 8);
    data.writeUInt16BE(1, 20); data.writeUInt16BE(10, 22); return chunk('fcTL', data);
  };
  const animation = Buffer.alloc(8); animation.writeUInt32BE(2);
  const sequence = Buffer.alloc(4); sequence.writeUInt32BE(2);
  const bytes = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', first.find(c => c.type === 'IHDR').data), chunk('acTL', animation), control(0), ...first.filter(c => c.type === 'IDAT').map(c => chunk('IDAT', c.data)), control(1), chunk('fdAT', Buffer.concat([sequence, ...second.filter(c => c.type === 'IDAT').map(c => c.data)])), chunk('IEND', Buffer.alloc(0))]);
  const resource = await resourceFor(bytes, 'png', 4, 4);
  const result = await generate(bytes, resource);
  assert.equal(result.display, resource.original); assert.deepEqual(result.variants, []);
}));

test('explicit full-frame resize fixes half-pixel and decoder-shrink heights and remains cacheable', () => fixture(async ({ root, generate }) => {
  const bytes = await sharp({ create: { width: 3421, height: 1778, channels: 3, background: 'white' } }).jpeg().toBuffer();
  const resource = await resourceFor(bytes, 'jpg', 3421, 1778);
  const result = await generate(bytes, resource);
  for (const variant of result.variants) {
    const meta = await sharp(await readFile(join(root, variant.url))).metadata();
    assert.equal(variant.height, meta.height);
    assert.equal(variant.height, Math.round(variant.width * 1778 / 3421));
  }
  const fresh = createReadingImageGenerator({ assetsRoot: join(root, 'writing-lab-assets'), cacheRoot: join(root, 'cache') });
  assert.deepEqual(await fresh(bytes, resource), result);
}));

test('high bit-depth scientific PNG stays original instead of silently quantizing to eight bits', () => fixture(async ({ generate }) => {
  const bytes = await sharp({ create: { width: 30, height: 20, channels: 3, background: 'white' } }).toColourspace('rgb16').png().toBuffer();
  assert.equal((await sharp(bytes).metadata()).depth, 'ushort');
  const resource = await resourceFor(bytes, 'png', 30, 20), output = await generate(bytes, resource);
  assert.equal(output.display, resource.original); assert.deepEqual(output.variants, []);
}));

test('EXIF orientation is applied once with uncropped full-frame dimensions', () => fixture(async ({ root, generate }) => {
  const bytes = await sharp({ create: { width: 300, height: 600, channels: 3, background: 'red' } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
  const resource = await resourceFor(bytes, 'jpg', 600, 300);
  const result = await generate(bytes, resource);
  for (const variant of result.variants) {
    const meta = await sharp(await readFile(join(root, variant.url))).metadata();
    assert.equal(meta.width, variant.width); assert.equal(meta.height, variant.height);
    assert(!meta.orientation || meta.orientation === 1);
  }
}));

for (const format of ['png', 'webp', 'avif']) for (const orientation of [2, 6, 8]) {
  test(`${format} orientation ${orientation}: full sync preserves visual frame, original bytes and cold/warm validation`, () => fixture(async ({ root }) => {
    // An asymmetric two-colour frame catches rotation, mirroring and cropping,
    // unlike a solid-colour dimension-only fixture. AVIF stores irot/imir here.
    const raw = Buffer.alloc(300 * 600 * 3);
    for (let y = 0; y < 600; y++) for (let x = 0; x < 300; x++) {
      const offset = (y * 300 + x) * 3;
      raw[offset + (y < 200 && x < 100 ? 0 : 2)] = 255;
    }
    const bytes = await sharp(raw, { raw: { width: 300, height: 600, channels: 3 } })
      [format]({ lossless: true }).withMetadata({ orientation }).toBuffer();
    const expected = await sharp(bytes).autoOrient().raw().toBuffer({ resolveWithObject: true });
    const [width, height] = orientation >= 5 ? [600, 300] : [300, 600];
    assert.equal(expected.info.width, width); assert.equal(expected.info.height, height);
    if (format === 'avif') assert.equal((await sharp(bytes).metadata()).orientation, undefined, 'exercise container transform without EXIF orientation');
    const source = join(root, 'source'), outputRoot = join(root, 'site'), halo = manuscriptSources[0];
    const image = `img/oriented.${format}`;
    await createSource(source, halo, [{ body: `![Ordinary](${image})\n\n![Caption](${image})\n*Credit [author](https://example.test/author).*\n\n| A | B |\n| --- | --- |\n| ![A](${image}) | ![B](${image}) |` }]);
    await writeFile(join(source, '03-fixture', image), bytes);
    const options = { sourceDirectory: source, expectedSha: commitFixture(source), trustedSources: [halo], outputRoot };
    const cold = await syncWritingLab(options);
    const validate = async manifest => {
      const article = manifest.articles[0];
      const markdown = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/halo-3.md'), 'utf8');
      const tags = [...markdown.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
      assert.equal(tags.length, 4);
      for (const [index, resource] of article.resources.entries()) {
        assert.equal(resource.width, width); assert.equal(resource.height, height);
        assert.equal(resource.sha256, digest(bytes));
        assert.equal(resource.original, `/writing-lab-assets/original/${digest(bytes)}.${format}`);
        assert.deepEqual(await readFile(join(outputRoot, 'public', resource.original)), bytes);
        checkReadingImageTag(tags[index], resource, 'oriented sync');
        // No cache: independently reconstruct all candidates from source bytes.
        await checkReadingResource(resource, { root: join(outputRoot, 'public'), namespace: '', sourceDirectory: source });
        await checkReadingResource(resource, { root: join(outputRoot, 'public'), namespace: '', sourceDirectory: source, cacheRoot: join(outputRoot, '.astro/reading-images') });
        for (const variant of resource.variants) {
          const decoded = await sharp(await readFile(join(outputRoot, 'public', variant.url))).autoOrient().raw().toBuffer({ resolveWithObject: true });
          assert.equal(decoded.info.width, variant.width); assert.equal(decoded.info.height, variant.height);
          assert.equal(variant.height, Math.round(height * variant.width / width));
          // Compare to an independently decoded and explicitly rotated frame.
          const reference = await sharp(expected.data, { raw: expected.info }).resize(variant.width, variant.height, { fit: 'fill' }).raw().toBuffer();
          if (format !== 'avif' && variant.width === width) assert(decoded.data.equals(reference), 'native lossless pixels must match the oriented source');
          else {
            let error = 0;
            for (let i = 0; i < reference.length; i++) error += Math.abs(decoded.data[i] - reference[i]);
            // Decoder shrink and resampling may round edge pixels differently
            // from the raw reference. Wrong rotation/aspect loses whole regions.
            assert(error / reference.length < (format === 'avif' ? 4 : 2), 'resized image must preserve the oriented full frame');
          }
        }
      }
    };
    await validate(cold);
    const cache = join(outputRoot, '.astro/reading-images');
    const snapshot = async () => Promise.all((await readdir(cache)).sort().map(async file => [file, (await stat(join(cache, file))).mtimeMs]));
    const before = await snapshot();
    const warm = await syncWritingLab(options);
    assert.deepEqual(warm.articles[0].resources, cold.articles[0].resources);
    await validate(warm);
    assert.deepEqual(await snapshot(), before, 'warm sync and validation must reuse cache without writes');
  }));
}

test('validation rejects missing, corrupt, wrong and stale variants and eager original references', () => fixture(async ({ root, generate }) => {
  const bytes = await sharp({ create: { width: 800, height: 300, channels: 4, background: 'blue' } }).png().toBuffer();
  const resource = await resourceFor(bytes, 'png', 800, 300);
  const { mkdir } = await import('node:fs/promises');
  await mkdir(join(root, 'writing-lab-assets/original'), { recursive: true });
  await writeFile(join(root, resource.original), bytes);
  Object.assign(resource, await generate(bytes, resource));
  const validate = r => checkReadingResource(r, { root, namespace: '' });
  await validate(resource);
  const absentCache = join(root, 'absent-cache');
  await checkReadingResource(resource, { root, namespace: '', cacheRoot: absentCache });
  await assert.rejects(access(absentCache), /ENOENT/, 'verification must not create an absent cache');
  const corruptCacheFile = join(root, 'cache', resource.candidates[0].url.split('/').at(-1));
  await writeFile(corruptCacheFile, 'corrupt cache');
  await checkReadingResource(resource, { root, namespace: '', cacheRoot: join(root, 'cache') });
  assert.equal(await readFile(corruptCacheFile, 'utf8'), 'corrupt cache', 'verification must not repair cache on disk');
  await assert.rejects(validate({ ...resource, recipe: 'obsolete' }), /stale reading recipe/);
  await assert.rejects(validate({ ...resource, variants: resource.variants.slice(1) }), /reading widths differ/);
  const missingCandidate = structuredClone(resource); missingCandidate.candidates.pop();
  await assert.rejects(validate(missingCandidate), /coverage differs/);
  const fakeCost = structuredClone(resource); fakeCost.candidates[0].bytes += 1000;
  await assert.rejects(validate(fakeCost), /candidate audit differs/);
  const wrong = structuredClone(resource); wrong.variants[0].url = wrong.variants[1].url;
  await assert.rejects(validate(wrong), /coverage differs|deterministic pruning|stale or wrong reading address/);
  const first = resource.variants[0], path = join(root, first.url), baseline = await readFile(path);
  await rm(path); await assert.rejects(validate(resource), /ENOENT/);
  await writeFile(path, 'bad bytes'); await assert.rejects(validate(resource));
  await writeFile(path, baseline);
  const attrs = readingImageAttributes(resource);
  const tag = `<img ${Object.entries(attrs).map(([key,value]) => `${key}="${value}"`).join(' ')} width="800" height="300" loading="lazy">`;
  checkReadingImageTag(tag, resource, 'probe');
  assert.throws(() => checkReadingImageTag(tag.replace(resource.display, resource.original), resource, 'probe'), /generated display differs/);
  assert.throws(() => checkReadingImageTag(tag.replace('auto, ', ''), resource, 'probe'), /actual layout/);
  assert.equal(readingImageRecipe.length, 64);
}));

test('real sync covers ordinary figures, rich captions and table cells with identical reused derivatives', async () => fixture(async ({ root }) => {
  const source = join(root, 'source'), outputRoot = join(root, 'site'), halo = manuscriptSources[0];
  await createSource(source, halo, [{ body: '![Ordinary](img/photo.png)\n\n![Caption](img/photo.png)\n*Credit [author](https://example.test/author).*\n\n| Tall | Wide |\n| --- | --- |\n| ![A](img/photo.png) | ![B](img/photo.png) |' }]);
  const bytes = await sharp({ create: { width: 1200, height: 600, channels: 3, background: 'white' } }).png().toBuffer();
  await writeFile(join(source, '03-fixture/img/photo.png'), bytes);
  const manifest = await syncWritingLab({ sourceDirectory: source, expectedSha: commitFixture(source), trustedSources: [halo], outputRoot });
  const [article] = manifest.articles, output = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/halo-3.md'), 'utf8');
  assert.equal(article.resources.length, 4);
  assert(article.resources.every(r => r.display === article.resources[0].display));
  assert.equal((output.match(/sizes="auto,/g) ?? []).length, 4);
  assert(output.includes('/ 2 - 22px)'));
  assert(output.includes('<figcaption>Credit <a href="https://example.test/author">'));
  assert(output.includes(`href="${article.resources[0].original}"`));
  assert.equal((await readdir(join(outputRoot, 'public/writing-lab-assets/reading'))).length, article.resources[0].variants.length);
  const oldDisplay = article.resources[0].display;
  await writeFile(join(source, '03-fixture/img/photo.png'), await sharp({ create: { width: 800, height: 400, channels: 3, background: 'blue' } }).png().toBuffer());
  const changed = await syncWritingLab({ sourceDirectory: source, expectedSha: commitFixture(source), trustedSources: [halo], outputRoot });
  assert.notEqual(changed.articles[0].resources[0].display, oldDisplay);
  await assert.rejects(access(join(outputRoot, 'public', oldDisplay)), /ENOENT/);
  assert.equal(changed.articles[0].resources[0].width, 800);

}));


test('VP8, VP8X lossy and VP8L select matching encoders; native lossless pixels survive', () => fixture(async ({root, generate}) => {
  for (const alpha of [false,true]) for (const lossless of [false,true]) {
    const raw=await sharp({create:{width:600,height:320,channels:alpha?4:3,background:alpha?'#34567880':'#345678'}}).png().toBuffer();
    const bytes=await sharp(raw).webp(lossless?{lossless:true}:{quality:70}).toBuffer();
    assert.equal(isLosslessWebp(bytes),lossless);
    const r=await resourceFor(bytes,'webp',600,320), result=await generate(bytes,r);
    const encoded=result.candidates[0];
    assert.equal(isLosslessWebp(await readFile(join(root,'cache',encoded.url.split('/').at(-1)))),lossless);
    if(lossless){const native=result.variants.at(-1);assert.equal(native.width,600);assert.deepEqual(await sharp(await readFile(join(root,native.url))).raw().toBuffer(),await sharp(bytes).raw().toBuffer());}
    assert(result.variants.every(v=>v.bytes<=r.bytes));
  }
}));

test('Pareto pruning keeps detail at equal bytes and the smaller native encoding', () => {
 const a={width:360,bytes:100}, b={width:720,bytes:90}, c={width:1080,bytes:200}, d={width:1080,bytes:150};
 assert.deepEqual(pruneReadingCandidates([a,b,c,d]),[b,d]);
 assert.deepEqual(pruneReadingCandidates([{width:360,bytes:90},b]),[b]);
});
