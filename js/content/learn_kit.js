// Building blocks for "Learn first" explainers (Grades 2 and up).
// A lesson's explainer is a function that returns { title, frames }, so the try-it options are shuffled
// and the wording follows the learner's country each time it is shown.
// F(html, say) is one teaching frame; T(html, right, wrong, why) is one question the learner tries before practice.
import { shuffle } from '../core/ui.js';

const plain = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const F = (html, say) => ({ html, say: say || plain(html) });
// right: the correct option; wrong: one or more wrong options; why: what Pip says after a right answer.
export function T(html, right, wrong, why) {
  const opts = shuffle([right, ...[].concat(wrong)]);
  return { html, say: plain(html), try: { options: opts.map(o => `<span class="exw">${o}</span>`), answer: opts.indexOf(right), right: why ? `Yes! ${plain(why)}` : 'Yes, that is right!', wrong: 'Not quite. Read it again and have another go.' } };
}
// A rule in a box.
export const rule = s => `<p class="lrule">${s}</p>`;
// Example sentences, one per line. Use <mark> for the part to notice.
export const ex = (...rows) => `<div class="lex">${rows.map(r => `<p>${r}</p>`).join('')}</div>`;
// Right and wrong side by side.
export const vs = (good, bad) => `<div class="lvs"><p class="yes"><b>✓</b> ${good}</p><p class="no"><b>✗</b> ${bad}</p></div>`;
// A small table: [[head, head], [cell, cell], ...].
export const table = rows => `<table class="ltab"><thead><tr>${rows[0].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
// Word chips, for lists of words.
export const chips = ws => `<div class="lchips">${ws.map(w => `<span>${w}</span>`).join('')}</div>`;
export const p = s => `<p>${s}</p>`;
export const L = (title, ...frames) => () => ({ title, frames });
