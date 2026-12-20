// "Learn first" introductions, shown the first time a lesson is opened (and from the Learn button).
import { GROUPS, START, ENDS, TRICKY, CVC, sounds } from './words.js';
import { mouth, MOUTH_TIP, mouthShape } from '../core/art.js';
import { SOUND_INTROS } from './sounds.js';
import { BLEND_INTROS } from './blending.js';
import { LITTLE_INTROS } from './littlewords.js';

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
const blendIntro = { title: 'Blending sounds', frames: [
  { html: '<div class="exblend"><span>c</span><span>a</span><span>t</span></div><p class="extip">Say each sound: c, a, t.</p>', say: 'Every letter makes a sound. Look at each one and say its sound.' },
  { html: '<div class="exblend fast"><span>c</span><span>a</span><span>t</span></div><p class="extip">Now say them faster and faster… <b>cat</b>!</p><div class="exwords"><span><span class="pic">🐱</span><b>cat</b></span></div>', say: 'Say the sounds faster and faster, and they blend into a word. Cat!' },
  { html: '<div class="exblend"><span>d</span><span>o</span><span>g</span></div><p class="extip">Your turn: blend the sounds. Which picture is it?</p>', say: 'Your turn. Blend the sounds. Which picture is it?',
    try: { options: ['<span class="pic">🐶</span>', '<span class="pic">🐱</span>'], answer: 0, right: 'Yes! d, o, g, dog.', wrong: 'Try again: d, o, g.' } }] };
const spellIntro = { title: 'Spelling words', frames: [
  { html: '<div class="exwords"><span><span class="pic">☀️</span><b>sun</b></span></div><p class="extip">Say the word slowly: s… u… n.</p>', say: 'To spell a word, say it slowly and listen for each sound. Sun.' },
  { html: '<div class="exblend"><span>s</span><span>u</span><span>n</span></div><p class="extip">Write a letter for each sound, in order.</p>', say: 'Then write a letter for each sound, in order.' }] };
export const EXPLAINERS = {
  ...SOUND_INTROS, ...BLEND_INTROS,
  blend: blendIntro, spell: spellIntro, ...LITTLE_INTROS
};
