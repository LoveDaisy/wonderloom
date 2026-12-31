import assert from 'node:assert/strict';
import { visit } from 'unist-util-visit';
import { parseMarkdown } from '../../scripts/lib/writing-lab/convert.mjs';

// Only this exact first-publication commit predates the domain migration.
export const foldsFirstPublication = 'af1df3f458757e587bd4b060c3ffe0cb605a4c90';
export function foldsRootForSha(sha) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  return sha === foldsFirstPublication ? 'https://lovedaisy.github.io/folds/' : 'https://folds.wonderloom.space/';
}

// Independently recorded publication destinations: pathname, visitor query and
// application-state fragment are all part of the cross-repository contract.
const destinations = {
  1: [
    'web/story/?from=wonderloom#top',
    'web/story/media/stage1/wood-ear-growth.mp4',
    'web/story/media/stage1/sparassis-growth.mp4',
    'web/story/media/stage2/walnut-growth.mp4',
    'web/story/media/stage3/brain-growth.mp4',
  ],
  2: [
    'web/?from=wonderloom#view=ring&scenario=flat&beta=0.0002&g=0.03',
    'web/?from=wonderloom#view=ring&scenario=seeds&beta=0.00005&seed=19&g=0.18',
    'web/grow/?from=wonderloom#scene=fork&compare=1&frame=5&trace=1',
    'web/toys/cortex.html?from=wonderloom#canvas',
    'web/story/media/stage1/sparassis-growth.mp4',
  ],
  3: [
    'web/grow/?from=wonderloom#scene=overfold&pair=resolution&compare=1&frame=7',
    'web/toys/growth.html?from=wonderloom#canvas',
    'web/story/?from=wonderloom#free',
    'web/story/media/stage1/sparassis-growth.mp4',
    'web/story/media/stage3/brain-growth.mp4',
    'web/story/media/stage1/wood-ear-growth.mp4',
  ],
  4: ['web/story/media/stage1/sparassis-growth.mp4', 'web/story/media/stage3/brain-growth.mp4'],
};

export function documentLinks(text) {
  const links = new Set();
  visit(parseMarkdown(text), node => {
    if (node.type === 'link') links.add(node.url);
    if (node.type === 'html') for (const [anchor] of node.value.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
      const match = anchor.match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (!match) continue;
      // Compare browser destinations, including Astro's numeric ampersands.
      links.add((match[1] ?? match[2]).replace(/&(?:amp|#0*38|#x0*26);/gi, '&'));
    }
  });
  return links;
}

export function assertFoldsLinks(text, sha, chapter) {
  const expected = new Set(destinations[chapter].map(path => foldsRootForSha(sha) + path));
  const links = documentLinks(text);
  for (const href of expected) assert(links.has(href), `folds-${chapter}: missing complete destination ${href}`);
  for (const href of links) if (/^https?:\/\/(?:lovedaisy\.github\.io\/folds(?:[/?#]|$)|folds\.wonderloom\.space(?:[/:?#]|$))/i.test(href)) {
    assert(expected.has(href), `folds-${chapter}: unexpected or mixed-era destination ${href}`);
  }
}
