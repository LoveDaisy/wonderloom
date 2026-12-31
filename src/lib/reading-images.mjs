import assert from 'node:assert/strict';
// auto uses the actual laid-out width of lazy images, including narrow table
// cells and guide columns, before fetching. The fallback is for older browsers.
export function readingImageAttributes(resource, { columns = 1, eager = false } = {}) {
  if (!resource.variants?.length) return { src: resource.display };
  const mobile = columns > 1 ? `calc((100vw - 60px) / ${columns} - 22px)` : 'calc(100vw - 60px)';
  const fallback = `(max-width: 760px) ${mobile}, ${Math.ceil(700 / columns)}px`;
  return { src: resource.display, srcset: resource.variants.map(variant => `${variant.url} ${variant.width}w`).join(', '), sizes: `${eager ? '' : 'auto, '}${fallback}` };
}
export const readingAttributeHtml = attributes => Object.entries(attributes).map(([name, value]) => ` ${name}="${String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;').replaceAll('\n', '&#10;').replaceAll('\r', '&#13;')}"`).join('');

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
