import assert from 'node:assert/strict';
import test from 'node:test';
import { articleSectionUrl } from '../../src/lib/article-section.ts';

test('cross-page continuation uses the rendered slug and rejects missing or ambiguous sections instead of dropping the hash', () => {
  const heading = { depth: 2, text: '3 蓝天的颜色', slug: 'actual-rendered-slug' };
  assert.equal(articleSectionUrl('spectral-rendering', [heading], heading.text), '/writing/articles/spectral-rendering/#actual-rendered-slug');
  for (const headings of [[], [{ ...heading, text: 'renamed' }], [{ ...heading, depth: 3 }], [heading, heading], [{ ...heading, slug: '' }]]) {
    assert.throws(() => articleSectionUrl('spectral-rendering', headings, heading.text), /expected exactly one section/);
  }
});
