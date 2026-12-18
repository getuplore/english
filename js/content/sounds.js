// Letter sounds (Junior KG and Senior KG), taught several ways:
// Learn first: a chant for each sound, then the sounds blend into a word.
// Practice: hear-and-pick, a mystery box, sorting pictures into sound baskets, and making words from the sounds.
import { pick, shuffle } from '../core/ui.js';
import { mouth, MOUTH_TIP, mouthShape } from '../core/art.js';
import { GROUPS, ORDER, lettersUpTo, START, ENDS, CVC, sounds, decodable } from './words.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// How the voice says each sound on its own (not the letter name: "sss", not "ess").
export const SOUND_SAY = {
  s: 'sss', a: 'ah', t: 'tuh', p: 'puh', i: 'ih', n: 'nnn', m: 'mmm', d: 'duh', g: 'guh', o: 'aw', c: 'kuh', k: 'kuh',
  e: 'eh', u: 'uh', r: 'rrr', h: 'huh', ck: 'kuh', b: 'buh', f: 'fff', l: 'lll', j: 'juh',
  v: 'vvv', w: 'wuh', x: 'ks', y: 'yuh', z: 'zzz', qu: 'kwuh'
};
const snd = l => SOUND_SAY[l] || l;

// The first word each group can make, so children read a word in their very first sounds lesson.
const FIRST_WORD = { s1: ['sat', '🪑'], s2: ['pin', '📌'], s3: ['dog', '🐶'], s4: ['hen', '🐔'], s5: ['bus', '🚌'], s6: ['van', '🚐'] };
// Words to build from each group's sounds (with a picture), beyond the shared CVC list.
const BUILD = { s1: [['sat', '🪑'], ['tap', '🚰'], ['pat', '🐶'], ['at', '📍']] };

// A word with its sound marked: [s]un, bo[x].
const markIn = (w, l) => { const i = ENDS.has(l) ? w.lastIndexOf(l) : w.indexOf(l); return i < 0 ? esc(w) : `${esc(w.slice(0, i))}<mark>${esc(l)}</mark>${esc(w.slice(i + l.length))}`; };

// One chant line, "s, s, sun": tap it to hear it.
const chantLine = (l, [w, e]) => `<button class="lword lchant" data-say="${snd(l)}, ${snd(l)}, ${esc(w)}"><span class="pic">${e}</span><span class="lw"><i>${esc(l)}</i> <i>${esc(l)}</i> ${markIn(w, l)}</span></button>`;

function intro(g) {
  const letters = GROUPS[g];
  const frames = letters.map(l => {
    const ws = START[l], end = ENDS.has(l);
    return {
      html: `<div class="lfocus"><div class="lsnd"><button class="lbig" data-sound="${snd(l)}">${esc(l)}</button>${mouth(l)}</div><span class="lhint">${MOUTH_TIP[mouthShape(l)]}</span></div>
        <div class="lsents lchants">${ws.map(x => chantLine(l, x)).join('')}</div>${end ? '<p class="exnote">Listen to the end of each word.</p>' : ''}`,
      say: `${snd(l)}. ${ws.map(([w]) => `${snd(l)}, ${snd(l)}, ${w}.`).join(' ')}`
    };
  });
  const [fw, fe] = FIRST_WORD[g], fs = sounds(fw);
  frames.push({
    html: `<p class="extip">Push the sounds together to make a word.</p><div class="exblend mkword">${fs.map((s, i) => `<span style="--i:${i}">${esc(s)}</span>`).join('')}</div>
      <div class="lsents"><button class="lword lsent good" data-say="${fw}"><span class="pic">${fe}</span> <span class="lw">${esc(fw)}</span></button></div>`,
    say: `${fs.map(snd).join(', ')}. ${fs.map(snd).join(' ')}. ${fw}!`
  });
  const l = letters.find(x => !ENDS.has(x)), right = START[l][0];
  const other = START[GROUPS[ORDER[(ORDER.indexOf(g) + 1) % ORDER.length]][0]][0];
  const opts = shuffle([right, other]);
  frames.push({
    html: `<div class="mbox open"><span class="mlid">🎁</span><span class="pic mpic">❓</span></div><p class="extip">Mystery box! Which one starts with <b>${esc(l)}</b>?</p>`,
    say: `Mystery box! Which one starts with ${snd(l)}?`,
    try: { options: opts.map(([w, e]) => `<span class="pic">${e}</span> ${esc(w)}`), answer: opts.indexOf(right), right: `Yes! ${right[0]} starts with ${snd(l)}.`, wrong: `Listen: ${snd(l)}, ${right[0]}.` }
  });
  return {
    title: `Sounds: ${letters.join(' ')}`,
    notes: {
      aim: `Hear, say and recognise the sounds ${letters.join(', ')}, and blend them into a word.`,
      words: 'sound: what a letter says (s says "sss", not "ess") · blend: push sounds together to read a word',
      ask: [`Chant it together and clap on each word: ${snd(letters[0])}, ${snd(letters[0])}, ${START[letters[0]][0][0]}!`,
        `Look around the room. What can you find that starts with ${letters[0]}?`,
        `Say ${fs.join('-')} slowly, then faster. What word is it?`,
        'Mystery box: hide an object in a bag, pull it out, and ask for its first sound.']
    },
    frames
  };
}
export const SOUND_INTROS = Object.fromEntries(ORDER.map(g => [g, intro(g)]));

// ---- Practice ----
const placeAnswer = (right, wrong) => { const opts = shuffle([right, ...wrong]); return { options: opts, answer: opts.indexOf(right) }; };
const take = (list, n) => shuffle(list).slice(0, n);

// Mystery box: a box shakes open and a picture pops out. Which sound does it start with?
function mysteryBox({ group, upTo }) {
  const l = pick(GROUPS[group].filter(x => !ENDS.has(x))), [w, e] = pick(START[l]);
  const pool = lettersUpTo(upTo || group).filter(x => !ENDS.has(x) && x !== l && x.length === 1);
  const { options, answer } = placeAnswer(l, take(pool, 2));
  return { template: 'choose', prompt: 'Mystery box! Which sound does it start with?', say: w, answer,
    data: { show: `<div class="mbox"><span class="mlid">🎁</span><span class="pic mpic">${e}</span><b class="mword">${esc(w)}</b></div>`, options: options.map(x => ({ html: `<span class="letter">${esc(x)}</span>`, label: x })), letters: true },
    hint: `Say "${w}" slowly. What is the very first sound?`, solution: [`<b>${esc(w)}</b> starts with <b>${esc(l)}</b>.`] };
}
// Sound baskets: put each picture in the basket of the sound it starts with.
function soundSort({ group }) {
  const two = take(GROUPS[group].filter(x => !ENDS.has(x)), 2);
  const words = shuffle(two.flatMap(b => START[b].map(([w, e]) => ({ w: `${e} ${w}`, b }))));
  return { template: 'sortit', prompt: `Put each picture in its basket. Does it start with <b>${esc(two[0])}</b> or <b>${esc(two[1])}</b>?`, answer: 'done',
    data: { boxes: two, words, big: true }, hint: 'Tap a picture, say its name, then tap the basket for its first sound.',
    solution: two.map(b => `<b>${esc(b)}:</b> ${words.filter(x => x.b === b).map(x => esc(x.w)).join(', ')}`) };
}
// Make a word: hear it, then tap the sounds in order.
function makeWord({ group, upTo }) {
  const known = lettersUpTo(upTo || group), mine = GROUPS[group];
  const list = BUILD[group] || CVC.filter(([w]) => decodable(w, known) && sounds(w).some(s => mine.includes(s)));
  const [w, e] = pick(list.length ? list : CVC.filter(([x]) => decodable(x, known))), s = sounds(w);
  const extra = take(mine.filter(x => !s.includes(x)), Math.max(1, 4 - s.length));
  return { template: 'spell', prompt: 'Listen, then make the word with the sounds.', say: w, answer: w,
    data: { word: w, pic: e, tiles: shuffle([...s, ...extra]), n: s.length },
    hint: `Say it slowly: ${s.join(' - ')}. Tap the first sound.`, solution: [`${s.map(esc).join(' - ')} makes <b>${esc(w)}</b>.`] };
}
export const GEN_SOUNDS = { mysteryBox, soundSort, makeWord };
