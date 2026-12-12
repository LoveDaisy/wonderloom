import assert from 'node:assert/strict';
import test from 'node:test';
import katex from 'katex';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';

test('historical mbox is rendered as text without changing the TeX annotation; unknown commands fail the strict verification lane', () => {
  const formula = '\\forall x,\\;\\mbox{s.t.}\\;x+0=x';
  const html = katex.renderToString(formula, { ...mathOptions, throwOnError: true });
  assert(!html.includes('#cc0000'));
  assert(html.includes(formula), 'source annotation must remain intact');
  assert(html.includes('s.t.'));
  // Demonstrate why checking only katex-error cannot catch all fallback output.
  const unknown = '\\notARealTeXCommand{x}';
  const fallback = katex.renderToString(unknown, { throwOnError: false });
  assert(!fallback.includes('katex-error'));
  assert(fallback.includes('#cc0000'));
  assert.throws(() => katex.renderToString(unknown, { ...mathOptions, throwOnError: true }), /Undefined control sequence/);
});
