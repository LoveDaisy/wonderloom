import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageSize } from 'image-size';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// A content + recipe address invalidates derivatives when input, encoder or
// policy changes. SVG/GIF and all multi-frame inputs keep their exact semantics.
export const readingImagePolicy = {
  version: 3, encoding: 'jpeg-vp8-avif-lossy-png-vp8l-lossless', pruning: 'byte-pareto-original-cap', nativeGap: 1.2, fallback: 720, maximum: 2100, resize: 'explicit-rounded-full-frame', animation: 'svg-gif-apng-multiframe-pass', orientation: 'sharp-autoOrient-dimensions', colour: 'keep-icc', widths: [180, 360, 540, 720, 1080, 1440, 2100],
  photo: { quality: 88, effort: 4 }, diagram: { lossless: true, effort: 4 },
  encoder: sharp.versions,
};
export const readingImageRecipe = digest(JSON.stringify(readingImagePolicy));
export const readingWidths = width => {
  const top = Math.min(width, readingImagePolicy.maximum);
  return [...readingImagePolicy.widths.filter(size => size < top / readingImagePolicy.nativeGap), top];
};
export function isLosslessWebp(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Invalid WebP RIFF');
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = bytes.toString('ascii', offset, offset + 4), length = bytes.readUInt32LE(offset + 4);
    if (offset + 8 + length > bytes.length) throw new Error('Truncated WebP chunk');
    if (type === 'VP8L') return true;
    if (type === 'VP8 ') return false;
    offset += 8 + length + (length % 2);
  }
  throw new Error('WebP lacks static image chunk');
}
export const readingOriginalUrl = resource => `/writing-lab-assets/reading/${resource.sha256}-${readingImageRecipe}-native.${resource.type === 'jpeg' ? 'jpg' : resource.type}`;
export function pruneReadingCandidates(candidates) {
  // At an equal width prefer the smaller encoding; at equal bytes prefer detail.
  const byWidth = new Map();
  for (const candidate of candidates) if (!byWidth.has(candidate.width) || candidate.bytes < byWidth.get(candidate.width).bytes) byWidth.set(candidate.width, candidate);
  let limit = Infinity;
  return [...byWidth.values()].sort((a,b) => b.width-a.width).filter(candidate => {
    if (candidate.bytes >= limit) return false;
    limit = candidate.bytes; return true;
  }).reverse();
}
export const readingFallback = (variants, width) => (variants.find(v => v.width >= Math.min(readingImagePolicy.fallback, width)) ?? variants.at(-1)).url;

export const readingVariantUrl = (sha256, width) => `/writing-lab-assets/reading/${sha256}-${readingImageRecipe}-${width}.webp`;

export { readingImageAttributes, readingAttributeHtml } from '../../../src/lib/reading-images.mjs';
// libvips may decode only APNG's default frame. Inspect the PNG chunk grammar
// before invoking it, so animation cannot silently become a static derivative.
export function isAnimatedPng(bytes) {
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return false;
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset), type = bytes.toString('ascii', offset + 4, offset + 8);
    if (offset + length + 12 > bytes.length) break;
    if (type === 'acTL') return true;
    offset += length + 12;
  }
  return false;
}

// image-size identifies formats and handles vectors without rasterizing them.
// For rasters, use the same decoder as autoOrient: EXIF can occur outside JPEG,
// and AVIF container transforms are already reflected by Sharp's metadata.
export async function visualImageInfo(body) {
  const info = imageSize(body);
  if (['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(info.type)) {
    const metadata = await sharp(body).metadata();
    return { ...info, width: metadata.autoOrient.width, height: metadata.autoOrient.height };
  }
  return info;
}

export function createReadingImageGenerator({ assetsRoot, cacheRoot, writeCache = true }) {
  const generated = new Map();
  return async (body, resource) => {
    if (['svg', 'gif'].includes(resource.type) || isAnimatedPng(body)) return { display: resource.original, variants: [] };
    const metadata = await sharp(body, { animated: true }).metadata();
    if ((metadata.pages ?? 1) > 1 || metadata.depth !== 'uchar') return { display: resource.original, variants: [] };
    if (resource.width !== metadata.autoOrient.width || resource.height !== metadata.autoOrient.height) throw new Error('Reading resource dimensions differ from visually oriented raster');
    if (generated.has(resource.sha256)) return generated.get(resource.sha256);
    const work = (async () => {
      const candidates = [], bodies = new Map();
      // Serialize encoding to bound CI memory, even for large camera originals.
      for (const width of readingWidths(resource.width)) {
        const url = readingVariantUrl(resource.sha256, width), file = url.split('/').at(-1);
        const height = Math.max(1, Math.round(resource.height * width / resource.width));
        let bytes;
        try {
          if (!cacheRoot) throw new Error('No reading cache');
          const record = JSON.parse(await readFile(join(cacheRoot, file + '.json'), 'utf8'));
          bytes = await readFile(join(cacheRoot, file));
          if (record.sha256 !== digest(bytes) || record.recipe !== readingImageRecipe || record.original !== resource.sha256) bytes = undefined;
          else {
            const cached = await sharp(bytes).metadata();
            if (cached.width !== width || cached.height !== height || cached.format !== 'webp') bytes = undefined;
          }
        } catch { bytes = undefined; }
        if (!bytes) {
          bytes = await sharp(body).autoOrient().resize({ width, height, fit: 'fill', withoutEnlargement: true }).keepIccProfile().webp(['jpg', 'jpeg', 'avif'].includes(resource.type) || resource.type === 'webp' && !isLosslessWebp(body) ? readingImagePolicy.photo : readingImagePolicy.diagram).toBuffer();
          if (cacheRoot && writeCache) {
            await mkdir(cacheRoot, { recursive: true });
            await writeFile(join(cacheRoot, file), bytes);
            await writeFile(join(cacheRoot, file + '.json'), JSON.stringify({ sha256: digest(bytes), recipe: readingImageRecipe, original: resource.sha256 }));
          }
        }
        bodies.set(url, bytes);
        candidates.push({ url, width, height, bytes: bytes.length, sha256: digest(bytes) });
      }
      // A reading copy keeps original URLs click-only. No re-encode is useful
      // when an already-oriented original provides more detail for fewer bytes.
      if ((!metadata.orientation || metadata.orientation === 1) && (resource.width <= readingImagePolicy.maximum || body.length <= candidates.at(-1).bytes)) {
        const url = readingOriginalUrl(resource);
        candidates.push({ url, width: resource.width, height: resource.height, bytes: body.length, sha256: resource.sha256 });
        bodies.set(url, body);
      }
      const variants = pruneReadingCandidates(candidates);
      for (const variant of variants) if (assetsRoot) {
        await mkdir(join(assetsRoot, 'reading'), { recursive: true });
        await writeFile(join(assetsRoot, 'reading', variant.url.split('/').at(-1)), bodies.get(variant.url));
      }
      return { display: readingFallback(variants, resource.width), variants, candidates, recipe: readingImageRecipe };
    })();
    generated.set(resource.sha256, work);
    return work;
  };
}
