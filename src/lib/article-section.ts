// Cross-page reading continuations must reach a real, unambiguous section.
// A renamed heading is an integration error, not permission to drop the hash.
export function articleSectionUrl(routeId: string, headings: { depth: number; text: string; slug: string }[], section: string) {
  const matches = headings.filter(heading => heading.depth === 2 && heading.text === section);
  if (matches.length !== 1 || !matches[0].slug) throw new Error(`${routeId}: expected exactly one section "${section}"`);
  return `/writing/articles/${routeId}/#${matches[0].slug}`;
}
