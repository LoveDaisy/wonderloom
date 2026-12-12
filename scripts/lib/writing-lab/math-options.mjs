// Historical LaTeX exports use \mbox for short, unbroken text in equations.
// Render it as KaTeX's supported text box, without rewriting source TeX.
export const mathOptions = { macros: { '\\mbox': '\\text{#1}' } };
