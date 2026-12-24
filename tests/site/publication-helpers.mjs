import { readFile } from 'node:fs/promises';
import matter from 'gray-matter';
const root = new URL('../../', import.meta.url);
export async function publicationDocument(id) {
  const parsed = matter(await readFile(new URL(`src/generated/writing-lab/articles/${id}.md`, root), 'utf8'));
  return { ...parsed, data: { ...parsed.data, sourceId: parsed.data.contentSourceId } };
}
export async function publicationAsset(id, name) {
  const { data } = await publicationDocument(id);
  const resource = data.resources.find(resource => resource.sourcePath.endsWith('/' + name));
  if (!resource) throw new Error(`Missing publication asset: ${id}/${name}`);
  return readFile(new URL(`public${resource.original}`, root));
}
