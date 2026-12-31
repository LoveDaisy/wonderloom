import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { readingImageRecipe, readingWidths, readingVariantUrl, isAnimatedPng } from './reading-images.mjs';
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
  assert.deepEqual(resource.variants.map(variant => variant.width), readingWidths(resource.width), `${context}: reading widths differ`);
  assert.equal(resource.display, resource.variants.find(variant => variant.width >= Math.min(720, resource.width)).url, `${context}: reading fallback differs`);
  for (const variant of resource.variants) {
    assert.equal(variant.url, readingVariantUrl(resource.sha256, variant.width), `${context}: stale or wrong reading address`);
    assert.equal(variant.height, Math.max(1, Math.round(resource.height * variant.width / resource.width)), `${context}: reading aspect ratio differs`);
    let actual = checked.get(variant.url);
    if (!actual) {
      const bytes = await readFile(join(root, variant.url)), dimensions = imageSize(bytes);
      actual = { bytes: bytes.length, sha256: digest(bytes), width: dimensions.width, height: dimensions.height, type: dimensions.type };
      checked.set(variant.url, actual);
    }
    for (const key of ['bytes', 'sha256', 'width', 'height']) assert.equal(variant[key], actual[key], `${context}: reading ${key} mismatch`);
    assert.equal(actual.type, 'webp', `${context}: reading format mismatch`);
  }
}

const attr = (img, key) => img.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1];
export function checkReadingImageTag(img, resource, context) {
  assert.equal(attr(img, 'src'), resource.display, `${context}: generated display differs from author resource`);
  assert.equal(Number(attr(img, 'width')), resource.width, `${context}: reading HTML width differs`);
  assert.equal(Number(attr(img, 'height')), resource.height, `${context}: reading HTML height differs`);
  if (resource.variants.length) {
    assert.equal(attr(img, 'srcset'), resource.variants.map(variant => `${variant.url} ${variant.width}w`).join(', '), `${context}: reading srcset differs`);
    assert(attr(img, 'sizes')?.includes('px'), `${context}: reading sizes missing`);
    if (attr(img, 'loading') === 'lazy') assert(attr(img, 'sizes').startsWith('auto, '), `${context}: reading sizes must use actual layout`);
    assert(!img.includes(resource.original), `${context}: original requested during reading`);
  } else assert(!attr(img, 'srcset'), `${context}: passthrough srcset forbidden`);
}
