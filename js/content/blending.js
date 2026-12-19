// Reading words by blending (Senior KG and Grade 1), taught hands-on:
// Learn first: tap each letter, push the sounds together to read the word, read a word and find its picture, then build a word.
// Practice: blend and find the picture, match words to pictures, and make a word you hear.
// The voice only ever says whole words; children (or the teacher) say the single sounds.
import { pick, shuffle } from '../core/ui.js';
import { lettersUpTo, CVC, sounds, decodable } from './words.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const readable = upTo => CVC.filter(([w]) => decodable(w, lettersUpTo(upTo)));
// Words to show first in each lesson: short, familiar, with a clear picture.
const FIRST = { s2: ['sat', 'pin', 'map', 'tin'], s3: ['dog', 'cat', 'pot', 'pig'], s4: ['hen', 'sun', 'rat', 'cup'], s6: ['bus', 'fox', 'van', 'jet'] };
const PICS = { sat: '🪑' };
const picOf = w => PICS[w] || (CVC.find(([x]) => x === w) || [])[1] || '';

function intro(upTo) {
  const pool = readable(upTo), [w1, w2, w3, w4] = FIRST[upTo];
  const s1 = sounds(w1), s2 = sounds(w2);
  const wrong = shuffle(pool.filter(([x]) => x !== w3 && x[0] !== w3[0] && x !== w1 && x !== w2)).slice(0, 2);
  const opts = shuffle([[w3, picOf(w3)], ...wrong]);
  const known = lettersUpTo(upTo), s4 = sounds(w4);
  const extra = shuffle(known.filter(x => !s4.includes(x) && x.length === 1)).slice(0, 2);
  return {
    title: 'Read words: blend the sounds',
    notes: {
      aim: 'Read a short word by saying each sound, then pushing the sounds together.',
      words: 'sound: what a letter says · blend: push the sounds together to hear the word',
      ask: [`Point to each letter of ${w1} and say its sound with the class. Then say them faster and faster.`,
        'Sound buttons: draw a dot under each letter. Children touch each dot as they say the sound, then sweep a finger under the word.',
        `Hold up a picture of a ${w3} and two others. Write ${w3} on the board. Which picture is it?`,
        `Say ${w4} slowly. How many sounds can you hear? Which letters do we need?`]
    },
    frames: [
      { html: `<p class="extip">Tap each letter and say its sound. Then push the sounds together!</p>`,
        say: `Tap each letter and say its sound. Then push them together to read the word.`,
        slide: { sounds: s1, word: w1, pic: picOf(w1), right: `You read ${w1}!` } },
      { html: `<p class="extip">Your turn. Tap the letters, push them together. What word is it?</p>`,
        say: 'Your turn. Tap each letter, then push them together. What word is it?',
        slide: { sounds: s2, word: w2, pic: picOf(w2), right: `Yes! It says ${w2}.` } },
      { html: `<div class="exblend rd">${sounds(w3).map(s => `<span>${esc(s)}</span>`).join('')}</div><p class="extip">Read the word. Which picture is it?</p>`,
        say: 'Read the word. Which picture is it?',
        try: { options: opts.map(([, e]) => `<span class="pic">${e}</span>`), answer: opts.findIndex(([x]) => x === w3), right: `Yes! That says ${w3}.`, wrong: `Tap each letter in your head, then push them together.` } },
      { html: `<p class="extip">Now build a word. Listen, then tap the letters in order.</p>`,
        say: `Now build a word. ${w4}. Tap the letters in order to make ${w4}.`,
        build: { word: w4, pic: picOf(w4), tiles: shuffle([...s4, ...extra]), right: `Yes! You made ${w4}!`, wrong: `Say ${w4} slowly. What do you hear first?` } }
    ]
  };
}
export const BLEND_INTROS = Object.fromEntries(['s2', 's3', 's4', 's6'].map(g => ['blend-' + g, intro(g)]));

// ---- Practice ----
// Match each word to its picture.
function readPairs({ upTo }) {
  const ps = shuffle(readable(upTo)).filter((x, i, a) => a.findIndex(y => y[1] === x[1]) === i).slice(0, 3);
  return { template: 'pairs', prompt: 'Read each word, then tap its picture.', answer: 'done',
    data: { left: ps.map(p => p[0]), right: shuffle(ps.map(p => p[1])), pairs: ps, pics: true },
    hint: 'Say each sound, then push them together. Which picture is that?', solution: ps.map(([w, e]) => `<b>${esc(w)}</b> ${e}`) };
}
// Make a word you hear, from the sounds learnt so far.
function blendBuild({ upTo }) {
  const known = lettersUpTo(upTo), [w, e] = pick(readable(upTo)), s = sounds(w);
  const extra = shuffle(known.filter(x => !s.includes(x) && x.length === 1)).slice(0, 2);
  return { template: 'spell', prompt: 'Listen, then build the word.', say: w, answer: w,
    data: { word: w, pic: e, tiles: shuffle([...s, ...extra]), n: s.length },
    hint: `Say it slowly. It starts with ${s[0]}.`, solution: [`${s.map(esc).join(' - ')} makes <b>${esc(w)}</b>.`] };
}
export const GEN_BLEND = { readPairs, blendBuild };
