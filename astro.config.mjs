import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { remarkSectionAnchors } from './scripts/lib/writing-lab/section-experiments.mjs';
import { mathOptions } from './scripts/lib/writing-lab/math-options.mjs';

export default defineConfig({
  output: 'static',
  site: 'https://wonderloom.space',
  base: '/',
  trailingSlash: 'always',
  markdown: { processor: unified({ smartypants: false, remarkPlugins: [remarkGfm, remarkMath, remarkSectionAnchors], rehypePlugins: [[rehypeKatex, mathOptions]] }) },
});
