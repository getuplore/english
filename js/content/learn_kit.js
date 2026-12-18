// Building blocks for "Learn first" explainers (Grades 2 and up).
// A lesson's explainer is a function that returns { title, frames }, so the try-it options are shuffled
// and the wording follows the learner's country each time it is shown.
// F(html, say) is one teaching frame; T(html, right, wrong, why) is one question the learner tries before practice.
import { shuffle } from '../core/ui.js';

// Spoken text from a frame: highlights inside a word (r<mark>ai</mark>n) must not split it into pieces,
// table cells and lines get short pauses, and symbols that sound odd aloud are left out.
const plain = s => String(s)
  .replace(/<thead>[\s\S]*?<\/thead>/g, '').replace(/_{3,}/g, ' blank ')
  .replace(/<\/(td|th|li)>/g, ', ').replace(/<\/(p|tr|div|h\d)>|<br\s*\/?>/g, '. ')
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/[✓✗→·]/g, ' ').replace(/\s+([,.])/g, '$1').replace(/([,.]\s*){2,}/g, '. ').replace(/\s+/g, ' ').replace(/^[\s.,]+/, '').trim();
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

// ---- One idea per screen, for young learners and classrooms ----
// A word card: picture + word with the letters to notice marked. Tap it to hear the word.
// w is written with the focus letters in [brackets], e.g. 'n[igh]t'.
// sound (optional) is how to say the team on its own, e.g. 'eye' for igh: tapping says the sound first, then the word.
export const word = (w, pic, sound = '') => { const plainW = w.replace(/[[\]]/g, ''); return `<button class="lword" data-say="${plainW}" data-sound="${sound}"><span class="pic">${pic}</span><span class="lw">${w.replace(/\[([^\]]+)\]/g, '<mark>$1</mark>')}</span></button>`; };
// A big focus sound with its picture words.
// sound: the team said on its own (tap the big letters to hear it).
export const focus = (letters, hint, words, sound = '') => `<div class="lfocus">${letters ? `<button class="lbig" data-sound="${sound}">${letters}</button>` : ''}${hint ? `<span class="lhint">${hint}</span>` : ''}</div><div class="lwords">${words.map(([w, pic]) => word(w, pic, sound)).join('')}</div>`;
const said = s => String(s).replace(/<[^>]*>/g, '').replace(/[[\]]/g, '').replace(/"/g, '&quot;');
const marked = s => String(s).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
// A big idea word with a short meaning under it (tap to hear the word).
export const big = (t, hint) => `<div class="lfocus"><button class="lbig lterm" data-sound="${said(t)}">${marked(t)}</button>${hint ? `<span class="lhint">${hint}</span>` : ''}</div>`;
// Example cards: [text with [focus] marks, picture]. Tap to hear.
export const cards = items => `<div class="lwords">${items.map(([t, pic]) => `<button class="lword" data-say="${said(t)}">${pic ? `<span class="pic">${pic}</span>` : ''}<span class="lw">${marked(t)}</span></button>`).join('')}</div>`;
// Example sentences, one per big card. Tap to hear. Right/wrong pairs use ok('…') and no('…').
export const sent = (...rows) => `<div class="lsents">${rows.map(r => { const bad = r.startsWith('✗'); const text = r.replace(/^[✓✗]\s*/, '');
  return `<button class="lword lsent${bad ? ' bad' : r.startsWith('✓') ? ' good' : ''}" data-say="${bad ? '' : said(text)}">${bad ? '<b>✗</b> ' : r.startsWith('✓') ? '<b>✓</b> ' : ''}<span class="lw">${marked(text)}</span></button>`; }).join('')}</div>`;
// A lesson: title, teacher notes { aim, words, ask: [...] }, then its screens.
export const lesson = (title, notes, ...frames) => () => ({ title, notes, frames });
