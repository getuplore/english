// "Learn first" introductions, shown the first time a lesson is opened (and from the Learn button).
import { GROUPS, START, ENDS, TRICKY, CVC, sounds } from './words.js';
import { mouth, MOUTH_TIP, mouthShape } from '../core/art.js';
import { SOUND_INTROS } from './sounds.js';
import { BLEND_INTROS } from './blending.js';
import { LITTLE_INTROS } from './littlewords.js';
import { LITTLE_MORE_INTROS } from './littlemore.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const row = ws => `<div class="exwords">${ws.map(([w, e]) => `<span><span class="pic">${e}</span><b>${esc(w)}</b></span>`).join('')}</div>`;

function soundsIntro(g) {
  const letters = GROUPS[g];
  const frames = letters.map(l => {
    const ws = START[l], end = ENDS.has(l);
    return { html: `<div class="exsound"><span class="glyph">${esc(l)}</span>${mouth(l)}</div><p class="extip">${MOUTH_TIP[mouthShape(l)]}</p>${row(ws)}<p class="exnote">${end ? 'Listen to the end' : 'Listen to the start'} of each word.</p>`,
      say: `Listen to the ${end ? 'end' : 'start'} of ${ws.map(x => x[0]).join(', ')}.` };
  });
  const l = letters.find(x => !ENDS.has(x)) || letters[0], right = START[l][0], other = START[GROUPS[g === 's1' ? 's2' : 's1'][0]][0];
  frames.push({ html: `<div class="exsound"><span class="glyph">${esc(l)}</span>${mouth(l)}</div><p class="extip">Your turn: which one starts with this sound?</p>`, say: 'Your turn. Which one starts with this sound?',
    try: { options: [`<span class="pic">${right[1]}</span> ${esc(right[0])}`, `<span class="pic">${other[1]}</span> ${esc(other[0])}`], answer: 0, right: `Yes! ${right[0]} starts with that sound.`, wrong: `Listen again: ${right[0]}.` } });
  return { title: `Sounds: ${letters.join(' ')}`, frames };
}
export const EXPLAINERS = {
  ...SOUND_INTROS, ...BLEND_INTROS,
  ...LITTLE_INTROS, ...LITTLE_MORE_INTROS
};
