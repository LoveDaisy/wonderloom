// Restore only the editorial dependencies of the tiny, offline drill sources.
// These are explicitly synthetic guides, never competing production full texts.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import matter from 'gray-matter';
import { contentSources } from '../../src/data/content-sources.ts';

export async function prepareSyntheticSite(site) {
  // A ledger can sit under another checkout with an uninstalled tsconfig.
  // Pin Vite's config lookup to this disposable site's own file.
  const configPath = join(site, 'astro.config.mjs');
  const config = await readFile(configPath, 'utf8');
  await writeFile(configPath, config.replace('export default defineConfig({', "export default defineConfig({\n  vite: { tsconfig: 'tsconfig.json' },"));
  for (const source of contentSources) {
    const id = source.id === 'halo-origin' ? 'drawing-light' : source.id;
    const path = join(site, 'src/content/articles', `${id}.md`);
    await writeFile(path, matter.stringify('这是隔离演练中的合成导读，不是作者正文。\n\n## 2 黑体辐射的颜色\n\n合成目标。\n\n## 3 蓝天的颜色\n\n合成目标。\n\n## 4 彩虹的颜色\n\n合成目标。\n', { sourceId: source.id, summary: '合成导读。' }));
  }
  // The drill has no real mountain author source. Keep only its synthetic
  // historical guide and use the existing static image in this disposable site.
  const mountainPath = join(site, 'src/content/series/mountains.md');
  const mountains = matter(await readFile(mountainPath, 'utf8'));
  mountains.data.authorFeed = false;
  mountains.data.chapters = [{ label: '1', sourceId: 'mountains-1' }];
  await writeFile(mountainPath, matter.stringify('这是隔离演练的合成山川目录。', mountains.data));
  const mediaPath = join(site, 'src/data/media.ts');
  await writeFile(mediaPath, (await readFile(mediaPath, 'utf8')).replace("articleId: 'mountains-1', asset: 'darjeeling-hills.jpg',", 'image: mountains,'));
  const networkPath = join(site, 'src/data/content-network.ts');
  await writeFile(networkPath, (await readFile(networkPath, 'utf8')).replace(", 'article:mountains-2', 'article:mountains-3', 'article:mountains-4'", ''));
  const altioraPath = join(site, 'src/content/projects/altiora.md');
  const altiora = matter(await readFile(altioraPath, 'utf8'));
  await writeFile(altioraPath, matter.stringify('这是隔离演练的合成项目。[返回合成导读](/writing/mountains/)。', altiora.data));
  const path = join(site, 'src/content/series/calendar.md');
  const calendar = matter(await readFile(path, 'utf8'));
  calendar.data.authorFeed = false;
  calendar.data.chapters = [1, 2, 3, 4, 5].map(chapter => ({ label: String(chapter), sourceId: `calendar-${chapter}` }));
  await writeFile(path, matter.stringify(calendar.content, calendar.data));
  // Offline drills only select a tiny synthetic halo source. Keep the new
  // editorial endpoint reachable using an explicitly synthetic guide directory.
  const foldsPath = join(site, 'src/content/series/folds.md');
  const folds = matter(await readFile(foldsPath, 'utf8'));
  folds.data.authorFeed = false;
  folds.data.chapters = [{ label: '1', sourceId: 'calendar-1' }];
  await writeFile(foldsPath, matter.stringify('这是隔离演练的合成目录，不是褶皱作者稿。', folds.data));
}
