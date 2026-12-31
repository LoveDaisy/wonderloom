import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// A content + recipe address invalidates derivatives when input, encoder or
// policy changes. SVG/GIF and all multi-frame inputs keep their exact semantics.
export const readingImagePolicy = {
  version: 1, resize: 'explicit-rounded-full-frame', animation: 'svg-gif-apng-multiframe-pass', orientation: 'auto', colour: 'keep-icc', widths: [180, 360, 540, 720, 1080, 1440, 2100],
  photo: { quality: 88, effort: 4 }, diagram: { lossless: true, effort: 4 },
  encoder: sharp.versions,
};
export const readingImageRecipe = digest(JSON.stringify(readingImagePolicy));
export const readingWidths = width => [...new Set([...readingImagePolicy.widths.filter(size => size < width), Math.min(width, 2100)])];
export const readingVariantUrl = (sha256, width) => `/writing-lab-assets/reading/${sha256}-${readingImageRecipe}-${width}.webp`;

// auto uses the actual laid-out width of lazy images, including narrow table
// cells and guide columns, before fetching. The fallback is for older browsers.
export function readingImageAttributes(resource, { columns = 1, eager = false } = {}) {
  if (!resource.variants?.length) return { src: resource.display };
  const mobile = columns > 1 ? `calc((100vw - 60px) / ${columns} - 22px)` : 'calc(100vw - 60px)';
  const fallback = `(max-width: 760px) ${mobile}, ${Math.ceil(700 / columns)}px`;
  return { src: resource.display, srcset: resource.variants.map(variant => `${variant.url} ${variant.width}w`).join(', '), sizes: `${eager ? '' : 'auto, '}${fallback}` };
}
export const readingAttributeHtml = attributes => Object.entries(attributes).map(([name, value]) => ` ${name}="${String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;').replaceAll('\n', '&#10;').replaceAll('\r', '&#13;')}"`).join('');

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

export function createReadingImageGenerator({ assetsRoot, cacheRoot }) {
  const generated = new Map();
  return async (body, resource) => {
    if (['svg', 'gif'].includes(resource.type) || isAnimatedPng(body)) return { display: resource.original, variants: [] };
    const metadata = await sharp(body, { animated: true }).metadata();
    if ((metadata.pages ?? 1) > 1 || metadata.depth !== 'uchar') return { display: resource.original, variants: [] };
    if (generated.has(resource.sha256)) return generated.get(resource.sha256);
    const work = (async () => {
      const variants = [];
      // Serialize encoding to bound CI memory, even for large camera originals.
      for (const width of readingWidths(resource.width)) {
        const url = readingVariantUrl(resource.sha256, width), file = url.split('/').at(-1);
        const height = Math.max(1, Math.round(resource.height * width / resource.width));
        let bytes;
        try {
          const record = JSON.parse(await readFile(join(cacheRoot, file + '.json'), 'utf8'));
          bytes = await readFile(join(cacheRoot, file));
          if (record.sha256 !== digest(bytes) || record.recipe !== readingImageRecipe || record.original !== resource.sha256) bytes = undefined;
          else {
            const cached = await sharp(bytes).metadata();
            if (cached.width !== width || cached.height !== height || cached.format !== 'webp') bytes = undefined;
          }
        } catch { bytes = undefined; }
        if (!bytes) {
          bytes = await sharp(body).autoOrient().resize({ width, height, fit: 'fill', withoutEnlargement: true }).keepIccProfile().webp(resource.type === 'jpg' || resource.type === 'jpeg' ? readingImagePolicy.photo : readingImagePolicy.diagram).toBuffer();
          await mkdir(cacheRoot, { recursive: true });
          await writeFile(join(cacheRoot, file), bytes);
          await writeFile(join(cacheRoot, file + '.json'), JSON.stringify({ sha256: digest(bytes), recipe: readingImageRecipe, original: resource.sha256 }));
        }
        const path = join(assetsRoot, 'reading', file);
        await mkdir(join(assetsRoot, 'reading'), { recursive: true });
        await writeFile(path, bytes);
        variants.push({ url, width, height, bytes: bytes.length, sha256: digest(bytes) });
      }
      return { display: variants.find(variant => variant.width >= Math.min(720, resource.width)).url, variants, recipe: readingImageRecipe };
    })();
    generated.set(resource.sha256, work);
    return work;
  };
}
