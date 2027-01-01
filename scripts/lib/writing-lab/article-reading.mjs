import { applyEdits, parseMarkdown } from './convert.mjs';

// Coordinates belong to these exact author images, never to an image ordinal.
// A changed image must be inspected again before its paper geometry can be used.
export const paperFigures = {
  'mountains-2': {
    file: '/02-mountains-2/img/sim01_meili_valley_fill_compare.png',
    sha256: 'bdd816b61a6e2f1a2d084b67f4cf776d8d580c9c07aa9ed0928963b3a36d7937',
    width: 3600, height: 4380,
    rectangles: [[544, 1209, 2512, 303], [544, 2413, 2512, 303], [544, 3617, 2512, 303]],
    label: '沿三幅图的眼平线遮住',
    instruction: '大家不妨拿一张纸，沿着白色虚线',
    description: '三张纸一起移开；只遮眼平线以下的山景。先比第一幅和第三幅，再看看中间一幅。',
  },
  'mountains-4': {
    file: '/03-mountains-3/img/photo_pre_saint_didier.jpg',
    sha256: '5b944753d4c9af4b244ddb11beec2e18cfa59a7711316991d50b62347e4725ed',
    rectangles: [[0, 706, 2516, 544]],
    width: 2516, height: 1250,
    label: '遮到左灯的灯罩',
    instruction: '大家不妨拿张纸把勃朗峰那幅照片的下半截遮起来',
    description: '遮住下半截，再慢慢移开。山是变大了，还是变小了？由你来判断。',
  },
};
const text = node => node.value ?? (node.children ?? []).map(text).join('');

export function enhanceArticleReading(markdown, { id, resources }) {
  const paper = paperFigures[id];
  if (paper) {
    const matches = resources.filter(resource => resource.sourcePath.endsWith(paper.file));
    if (matches.length !== 1 || matches[0].sha256 !== paper.sha256) throw new Error(`Paper image identity changed: ${id}`);
    const resource = matches[0];
    const figures = [...markdown.matchAll(/<figure>[\s\S]*?<\/figure>/g)].filter(match => match[0].includes(`href="${resource.original}"`));
    if (figures.length !== 1) throw new Error(`Paper requires one original figure: ${id}`);
    const figure = figures[0], key = `${id}-paper`;
    const sheets = paper.rectangles.map(([x, y, w, h]) => `<span class="article-paper-window" style="left:${100*x/paper.width}%;top:${100*y/paper.height}%;width:${100*w/paper.width}%;height:${100*h/paper.height}%" hidden aria-hidden="true"><span class="article-paper-sheet"></span></span>`).join('');
    const tools = `<aside class="article-site-note article-paper-controls" data-paper-controls="${key}" hidden aria-label="本站遮纸"><p><strong>本站旁注 · 试着遮纸</strong></p><p>${paper.description}</p><div class="article-reader-actions"><button type="button" data-paper-cover>${paper.label}</button><button type="button" data-paper-reveal>全部移开</button></div><label for="${key}-range">移开纸</label><input id="${key}-range" type="range" min="0" max="100" value="100" step="1" aria-controls="${key}-figure" /><output for="${key}-range" aria-live="polite">纸已全部移开</output></aside>`;
    const html = figure[0].replace('<figure>', `<figure id="${key}-figure" data-paper-figure="${key}" data-paper-sha256="${resource.sha256}">`).replace(/(<a [^>]*><img[\s\S]*?<\/a>)/, `<div class="article-paper-scene">$1${sheets}</div>`);
    const paragraphs = parseMarkdown(markdown).children.filter(node => node.type === 'paragraph' && text(node).startsWith(paper.instruction));
    if (paragraphs.length !== 1) throw new Error(`Paper instruction changed: ${id}`);
    markdown = applyEdits(markdown, [
      { start: figure.index, end: figure.index + figure[0].length, value: tools + '\n\n' + html },
      ...(id === 'mountains-2' ? [{ start: paragraphs[0].position.end.offset, end: paragraphs[0].position.end.offset, value: `\n\n<p class="article-paper-return" hidden><a href="#${key}-range">回到图上，一起遮住三幅山景</a></p>\n\n` }] : []),
    ]);
  }
  if (id === 'folds-4') {
    const blocks = parseMarkdown(markdown).children;
    const pairs = [
      ['metric', '数学苦手可以跳过下面两段。', '好了，跳过来的同学从这里接着看。', '目标度规的式子'],
      ['curvature', '下面几行算一算蚂蚁得有多好的眼力', '好了，可以接着看了。', '高斯曲率的式子'],
      ['cloth', '想自己算算看要买多少布的同学', '好了，跳过来的同学从这里接着看。', '双曲桌布的计算'],
      ['growth', '下面几段是我在计算机里拼大脑的办法。', '好了，跳过来的同学可以', '生长张量的推导'],
    ];
    const edits = [];
    for (const [key, from, to, label] of pairs) {
      const starts = blocks.filter(node => node.type === 'blockquote' && text(node).startsWith(from));
      if (starts.length !== 1) throw new Error(`Math skip start changed: ${key}`);
      const start = starts[0], end = blocks.find(node => node.type === 'blockquote' && node.position.start.offset > start.position.end.offset && text(node).startsWith(to));
      if (!end) throw new Error(`Math skip return changed: ${key}`);
      edits.push({ start: start.position.start.offset, end: start.position.start.offset, value: `<nav class="article-reading-jump" id="reading-${key}-start" aria-label="本站跳读"><a href="#reading-${key}-end">跳过${label}，接着读</a></nav>\n\n` });
      edits.push({ start: end.position.end.offset, end: end.position.end.offset, value: `\n\n<nav class="article-reading-jump" id="reading-${key}-end" aria-label="本站重返"><a href="#reading-${key}-start">回看${label}</a></nav>\n\n` });
    }
    markdown = applyEdits(markdown, edits);
  }
  // The caller opts in through manuscriptSources.readerArticles, also used by the page.
  markdown = markdown.replace(/<figure[^>]*>[\s\S]*?<\/figure>/g, figure => {
    const original = figure.match(/<a href="(\/writing-lab-assets\/[^" ]*\/original\/[^" ]+)">/)?.[1];
    if (!original) throw new Error(`Reading figure lacks original: ${id}`);
    if (resources.some(resource => resource.original === original && resource.sourcePath.endsWith('/02-mountains-2/img/fig02_meili_valley_profile.png'))) {
      figure = figure.replace('<figure>', '<figure data-reader-detail="valley-profile">').replace('</figure>', '<p class="article-reader-guidance">本站读图：右下角的小框放大了谷底；可单独放大这个小框，关闭后回到这里。</p></figure>');
    }
    if (figure.includes('>查看原图</a>')) return figure;
    return figure.replace('</figure>', `<a class="article-reading-original" href="${original}">查看原图</a></figure>`);
  });
  return markdown;
}
