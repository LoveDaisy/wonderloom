import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { readingImageRecipe, readingWidths, readingVariantUrl, isAnimatedPng, readingOriginalUrl, pruneReadingCandidates, readingFallback, readingImagePolicy, createReadingImageGenerator } from './reading-images.mjs';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function checkReadingResource(resource, { root, namespace, sourceDirectory, checked = new Map() }) {
  const context = resource.sourcePath;
  assert(resource.original.startsWith(`/writing-lab-assets/${namespace}original/${resource.sha256}.`), `${context}: unscoped original resource`);
  const original = await readFile(join(root, resource.original));
  assert.equal(digest(original), resource.sha256, `${context}: asset digest mismatch`);
  assert.equal(original.length, resource.bytes, `${context}: asset size mismatch`);
  if (sourceDirectory) assert.equal(digest(await readFile(join(sourceDirectory, resource.sourcePath))), resource.sha256, `${context}: author asset digest mismatch`);
  const info = imageSize(original);
  if (info.orientation >= 5) [info.width, info.height] = [info.height, info.width];
  assert.equal(resource.width, info.width, `${context}: original width mismatch`);
  assert.equal(resource.height, info.height, `${context}: original height mismatch`);
  assert.equal(resource.type, info.type, `${context}: original format mismatch`);
  const opaque = ['svg', 'gif'].includes(info.type) || isAnimatedPng(original);
  const metadata = opaque ? undefined : await sharp(original, { animated: true }).metadata();
  const passthrough = opaque || (metadata.pages ?? 1) > 1 || metadata.depth !== 'uchar';
  assert(Array.isArray(resource.variants), `${context}: reading variants missing`);
  if (passthrough) {
    assert.equal(resource.display, resource.original, `${context}: vector/animation display changed`);
    assert.equal(resource.variants.length, 0, `${context}: vector/animation derivatives forbidden`);
    return;
  }
  assert.equal(resource.recipe, readingImageRecipe, `${context}: stale reading recipe`);
  assert(Array.isArray(resource.candidates), `${context}: reading candidates missing`);
  const expectedUrls = readingWidths(resource.width).map(width => readingVariantUrl(resource.sha256, width));
  if ((!metadata.orientation || metadata.orientation === 1) && (resource.width <= readingImagePolicy.maximum || resource.bytes <= resource.candidates[expectedUrls.length-1]?.bytes)) expectedUrls.push(readingOriginalUrl(resource));
  assert.deepEqual(resource.candidates.map(c => c.url), expectedUrls, `${context}: reading candidate coverage differs`);
  for (const candidate of resource.candidates) {
    const native = candidate.url === readingOriginalUrl(resource);
    const width = native ? resource.width : readingWidths(resource.width)[expectedUrls.indexOf(candidate.url)];
    assert.equal(candidate.width, width, `${context}: candidate width differs`);
    assert.equal(candidate.height, Math.max(1, Math.round(resource.height * width / resource.width)), `${context}: candidate height differs`);
    assert(Number.isSafeInteger(candidate.bytes) && candidate.bytes > 0 && /^[a-f0-9]{64}$/.test(candidate.sha256), `${context}: invalid candidate identity`);
    if (native) { assert.equal(candidate.bytes, resource.bytes); assert.equal(candidate.sha256, resource.sha256); }
  }
  // Reconstruct the complete candidate audit from the actual original, using
  // verified encoder cache bytes. Fabricated costs cannot hide a missing rung.
  const auditKey = 'audit:' + resource.sha256;
  let expected = checked.get(auditKey);
  if (!expected) {
    expected = await createReadingImageGenerator({ cacheRoot: join(root, '../.astro/reading-images') })(original, resource);
    checked.set(auditKey, expected);
  }
  assert.deepEqual(resource.candidates, expected.candidates, `${context}: reading candidate audit differs`);
  assert.deepEqual(resource.variants, pruneReadingCandidates(resource.candidates), `${context}: reading widths differ from deterministic pruning`);
  for (let i=1;i<resource.variants.length;i++) assert(resource.variants[i].width > resource.variants[i-1].width && resource.variants[i].bytes > resource.variants[i-1].bytes, `${context}: dominated reading variant`);
  assert.equal(resource.display, readingFallback(resource.variants, resource.width), `${context}: reading fallback differs`);
  for (const variant of resource.variants) {
    if (!metadata.orientation || metadata.orientation === 1) assert(variant.bytes <= resource.bytes, `${context}: reading exceeds original byte budget`);
    assert.equal(variant.url, variant.url === readingOriginalUrl(resource) ? readingOriginalUrl(resource) : readingVariantUrl(resource.sha256, variant.width), `${context}: stale or wrong reading address`);
    assert.equal(variant.height, Math.max(1, Math.round(resource.height * variant.width / resource.width)), `${context}: reading aspect ratio differs`);
    let actual = checked.get(variant.url);
    if (!actual) {
      const bytes = await readFile(join(root, variant.url)), dimensions = imageSize(bytes);
      actual = { bytes: bytes.length, sha256: digest(bytes), width: dimensions.width, height: dimensions.height, type: dimensions.type };
      checked.set(variant.url, actual);
    }
    for (const key of ['bytes', 'sha256', 'width', 'height']) assert.equal(variant[key], actual[key], `${context}: reading ${key} mismatch`);
    assert.equal(actual.type, variant.url === readingOriginalUrl(resource) ? resource.type : 'webp', `${context}: reading format mismatch`);
  }
}

export { checkReadingImageTag } from '../../../src/lib/reading-images.mjs';
