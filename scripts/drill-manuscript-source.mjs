// Reproducible local-only publication drill. Never edits production config or
// fetches a repository. All git history, prose and images are synthetic.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentSources } from '../src/data/content-sources.ts';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { colourFixtureSource, createSource, fixtureBody, spectralUrl } from '../tests/writing-lab/fixtures.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export async function drillManuscriptSource(outputDirectory) {
  const root = resolve(outputDirectory);
  // Exclusive creation: do not overwrite a previous run or any user directory.
  await mkdir(root);
  const halo = manuscriptSources.find(source => source.id === 'ice-halos');
  const haloDir = join(root, 'halo-source'), colourDir = join(root, 'colour-source');
  const haloSha = await createSource(haloDir, halo, ['0', '03', '6', '8.1'].map(chapter => ({
    chapter, name: chapter === '03' ? '相同文件名' : `合成冰晕${chapter}`,
    title: `现代冰晕研究漫谈(${Number(chapter)}): 合成演练`, url: `https://example.test/halo/${chapter}`,
    body: '这是合成冰晕正文，不是真实稿件。$x_i$。\n\n## 合成小节\n\n[[Halo Notes]]\n\n![合成图](img/test.svg)\n',
  })));
  // The loom displays the current article title. Hold it constant to isolate the guide upgrade.
  const spectral = contentSources.find(entry => entry.id === 'spectral-rendering');
  const colourSha = await createSource(colourDir, colourFixtureSource, [{
    title: spectral.title, url: spectralUrl, imageColour: '#b5412f',
    body: fixtureBody + '\n## 2 黑体辐射的颜色\n\n合成黑体目标。\n\n## 3 蓝天的颜色\n\n合成回链目标。\n\n## 4 彩虹的颜色\n\n合成彩虹目标。\n',
  }]);
  const evidence = { synthetic: true, haloSha, colourSha, states: {} };
  for (const state of ['guide', 'full']) {
    const site = join(root, state);
    await mkdir(site);
    const omittedSeries = manuscriptSources
      .filter(source => source.seriesId && source.seriesId !== halo.seriesId)
      .map(source => `src/content/series/${source.seriesId}.md`);
    for (const path of ['src', 'scripts', 'tests', 'docs', 'public', 'package.json', 'package-lock.json', 'astro.config.mjs', 'tsconfig.json', '.nvmrc']) {
      await cp(join(project, path), join(site, path), { recursive: true, filter: path => ![...omittedSeries, 'src/generated', 'public/writing-lab', 'public/writing-lab-assets'].some(excluded => path === join(project, excluded)) });
    }
    await symlink(join(project, 'node_modules'), join(site, 'node_modules'), 'dir');
    await writeFile(join(site, 'src/content/articles/spectral-rendering.md'), '---\nsourceId: spectral-rendering\nsummary: 合成导读。\n---\n这是合成导读，非正式正文。\n\n## 2 黑体辐射的颜色\n\n合成黑体目标。\n\n## 3 蓝天的颜色\n\n合成蓝天目标。\n\n## 4 彩虹的颜色\n\n合成彩虹目标。\n');
    const checkouts = { [halo.id]: { directory: haloDir, sha: haloSha } };
    const registry = join(site, 'src/data/manuscript-sources.ts');
    const selected = state === 'full' ? [halo, colourFixtureSource] : [halo];
    await writeFile(registry, `${await readFile(registry, 'utf8')}\n// Synthetic drill only.\nmanuscriptSources.splice(0, manuscriptSources.length, ...(${JSON.stringify(selected, null, 2)} satisfies ManuscriptSource[]));\n`);
    if (state === 'full') {
      checkouts[colourFixtureSource.id] = { directory: colourDir, sha: colourSha };
      await writeFile(join(site, `src/content/series/${colourFixtureSource.seriesId}.md`), `---\ntitle: 第二来源接入演练（合成）\nquestion: 同为第 03 章能否保持独立？\nsummary: 仅用于本地演练的合成系列，不是公开作者作品。\ntopic: 合成样例\nmedia: spectrum\nreadingNote: 本演练只提供第 03 章，不虚构第 01、02 章。\nchapters:\n  - label: "03"\n    sourceId: spectral-rendering\n---\n这是隔离副本中的合成系列。\n`);
    }
    const env = { ...process.env, WRITING_LAB_SOURCE_DIR: '', WRITING_LAB_SOURCE_SHA: '', WRITING_LAB_CHECKOUTS: JSON.stringify(checkouts) };
    for (const command of ['check', 'build', 'test:site']) {
      const result = spawnSync('npm', ['run', command], { cwd: site, env, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
      await writeFile(join(root, `${state}-${command.replace(':', '-')}.log`), result.stdout + result.stderr);
      assert.equal(result.status, 0, `${state}: npm run ${command} failed; see the drill log`);
    }
    const html = await readFile(join(site, 'dist/writing/articles/spectral-rendering/index.html'), 'utf8');
    const writing = await readFile(join(site, 'dist/writing/index.html'), 'utf8');
    assert(html.includes('id="article-guide"'), 'original guide was lost');
    const generated = JSON.parse(await readFile(join(site, 'src/generated/writing-lab/manifest.json'), 'utf8'));
    if (state === 'full') assert(generated.articles.find(article => article.id === 'spectral-rendering').historicalUrl === spectralUrl, 'historical provenance was lost');
    if (state === 'full') {
      assert(html.includes('id="article-full"') && !html.includes('id="article-source"'));
      assert(html.includes('这是完全合成的接入演练'));
      const cerulea = await readFile(join(site, 'dist/projects/cerulea/index.html'), 'utf8');
      assert(decodeURI(cerulea).includes('/writing/articles/spectral-rendering/#3-蓝天的颜色'));
      assert(html.includes('class="katex"') && !html.includes('katex-error'));
      assert(html.includes('/writing-lab-assets/fixture-colour/original/'));
      assert(html.includes('/writing/fixture-colour-series/#chapters'));
      assert(!html.includes('/writing/ice-halos/#chapters'));
      const row = [...writing.matchAll(/<li data-reading-state="[^"]+">[\s\S]*?<\/li>/g)].find(([row]) => row.includes('href="/writing/articles/spectral-rendering/"'))?.[0];
      assert(row?.startsWith('<li data-reading-state="full">'));
    } else {
      assert(html.includes('id="article-source"') && !html.includes('id="article-full"'));
      assert(!html.includes('这是完全合成的接入演练'));
    }
    const manifest = JSON.parse(await readFile(join(site, 'src/generated/writing-lab/manifest.json'), 'utf8'));
    evidence.states[state] = {
      articleIds: manifest.articles.map(article => article.id), sources: manifest.sources,
      guideProse: html.match(/<div class="loom-prose">[\s\S]*?<\/div>/)?.[0],
      relations: html.match(/<section\b[^>]*id="related-works"[\s\S]*?<\/section>/)?.[0],
    };
  }
  assert(evidence.states.guide.guideProse && evidence.states.guide.relations);
  assert.equal(evidence.states.full.guideProse, evidence.states.guide.guideProse, 'guide prose changed during upgrade');
  assert.equal(evidence.states.full.relations, evidence.states.guide.relations, 'editorial relations changed during upgrade');
  assert.deepEqual(evidence.states.full.articleIds.filter(id => id.startsWith('halo-')), evidence.states.guide.articleIds);
  await writeFile(join(root, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  console.log(`Synthetic guide/full drill passed. Preview with: npm --prefix ${join(root, 'full')} run preview -- --port 4322`);
  return evidence;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--output') throw new Error('Usage: node scripts/drill-manuscript-source.mjs --output <new-directory>');
  await drillManuscriptSource(args[1]);
}
