// Tricky words and rhymes (Junior KG to Grade 1), taught hands-on.
// Tricky words: meet them, look-cover-check, spot one in a sentence, build it.
// Rhymes: hear a rhyme family, pick the rhyme, sort pictures into rhyme baskets, find the odd one out.
// The voice says whole words and sentences only.
import { pick, shuffle } from '../core/ui.js';
import { TRICKY, RHYMES, RHYMES_EASY } from './words.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const placeAnswer = (right, wrong) => { const opts = shuffle([right, ...wrong]); return { options: opts, answer: opts.indexOf(right) }; };
const list = ws => ws.length > 1 ? `${ws.slice(0, -1).join(', ')} and ${ws[ws.length - 1]}` : ws[0];
const cap = t => t[0].toUpperCase() + t.slice(1);
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// Short sentences that use each tricky word exactly once.
const SENT = {
  I: ['I can see a cat.', 'Can I sit here?'], the: ['Pat sat on the mat.', 'Look at the big dog.'], to: ['We ran to Mum.', 'Sam went to bed.'],
  no: ['No, it is not red.', 'The cat has no hat.'], go: ['Let us go up the hill.', 'Can we go in?'], into: ['The cat ran into a box.', 'Jump into bed!'],
  he: ['Dad said he is hot.', 'Is he in bed?'], she: ['Mum said she can run.', 'Can she get a cup?'], we: ['Can we go out?', 'Now we can sing.'],
  me: ['Give it to me.', 'Look at me!'], be: ['It will be fun.', 'Can I be a cat?'], was: ['The pot was hot.', 'Pip was in bed.'],
  my: ['This is my hat.', 'Look at my red kite.'], you: ['Can you hop?', 'I like you.'],
  they: ['Look, they can run.', 'Are they in bed?'], her: ['This is her pen.', 'Pass her a cup.'], all: ['We had all the cake.', 'Is that all?'],
  are: ['You are big.', 'Ducks are wet.'], said: ['Mum said yes.', 'What did Dad say? He said no.'], have: ['I have a red pen.', 'Can I have a bun?'],
  like: ['I like jam.', 'Do you like dogs?'], so: ['It is so hot.', 'The dog is so big.'], do: ['What do you see?', 'I can do it.'],
  some: ['Can I have some milk?', 'Get some jam.'], come: ['Come and sit here.', 'Can Pip come in?'], were: ['We were in bed.', 'The cats were wet.'],
  there: ['Look over there!', 'Is Mum there?'], one: ['I have one hat.', 'Get one cup.'], what: ['What is that?', 'What a big dog!'], when: ['When can we go?', 'Clap when I say so.']
};
const tokens = s => s.split(' ');
const bare = w => w.replace(/[^A-Za-z']/g, '');
const at = (s, w) => tokens(s).findIndex(x => bare(x).toLowerCase() === w.toLowerCase());
const usable = w => !!SENT[w];

function trickyIntro(set) {
  const all = TRICKY[set], shown = all.slice(0, 8), main = all.find(w => w.length >= 3) || all[1];
  const others = shuffle(all.filter(w => w !== main)).slice(0, 2);
  const look = placeAnswer(main, others);
  const spotW = all.find(w => w !== main && w.length >= 2 && SENT[w]) || main, sent = SENT[spotW][0];
  const bw = all.filter(w => w.length >= 2 && w !== main && w !== spotW)[0] || main;
  const extra = shuffle([...LETTERS].filter(x => !bw.includes(x))).slice(0, 2);
  return {
    title: 'Tricky words',
    notes: {
      aim: `Read ${list(all)} on sight, without sounding them out.`,
      words: 'tricky word: a word we learn by looking at the whole word, because the sounds don’t all match the letters',
      ask: ['Hold up each word card. Say it together, then hide it and ask a child to point to it on the wall.',
        `Look, cover, check: show ${main}, cover it, and ask the class to write or point to it.`,
        `Write "${sent}" on the board. Who can find ${spotW}?`,
        `Give out letter cards. Can your table make ${bw}?`]
    },
    frames: [
      { html: `<p class="extip">These are tricky words. Tap each one to hear it.</p><div class="lwords tw">${shown.map(w => `<button class="lword tword" data-say="${esc(w)}"><span class="lw">${esc(w)}</span></button>`).join('')}</div>`,
        say: `These are tricky words. We learn them by looking. ${shown.join(', ')}.` },
      { html: `<div class="lookc"><span class="lookw">${esc(main)}</span><span class="lookq">?</span></div><p class="extip">Look at the word. It will hide! Which word was it?</p>`,
        say: `Look at the word. It is ${main}. Now it is hiding. Which word was it?`,
        try: { options: look.options.map(w => `<span class="word">${esc(w)}</span>`), answer: look.answer, right: `Yes! It was ${main}.`, wrong: `Look again. It was ${main}.` } },
      { html: `<p class="extip">Find <b>${esc(spotW)}</b> in the sentence. Tap it!</p>`,
        say: `Find ${spotW} in the sentence. Tap it.`,
        spot: { words: tokens(sent), answer: at(sent, spotW), right: `Yes! ${cap(sent)}` } },
      { html: `<p class="extip">Build the word <b>${esc(bw)}</b>. Tap the letters in order.</p>`,
        say: `Build the word ${bw}. Tap the letters in order.`,
        build: { word: bw.toLowerCase(), pic: '', tiles: shuffle([...bw.toLowerCase(), ...extra]), right: `Yes! You made ${bw}!`, wrong: `Look again. Make ${bw}.` } }
    ]
  };
}

function rhymeIntro(easy) {
  const fams = easy ? RHYMES_EASY : RHYMES;
  const big = fams.find(f => f.length >= 4) || fams[0], other = fams.find(f => f !== big && f.length >= 3) || fams[1];
  const dog = fams.find(f => f[0][0] === 'dog') || fams.find(f => f !== big && f !== other);
  const wrongPic = big[0];
  const t = placeAnswer(dog[1], [wrongPic]);
  const odd = shuffle([big[1], big[2], other[0]]), oddI = odd.indexOf(other[0]);
  const ends = w => { const e = big.map(x => x[0]).reduce((a, x) => { let i = 0; while (i < Math.min(a.length, x.length) && a[a.length - 1 - i] === x[x.length - 1 - i]) i++; return a.slice(a.length - i); }); return w.endsWith(e) && e ? `${esc(w.slice(0, -e.length))}<mark>${esc(e)}</mark>` : esc(w); };
  const boxes = [`${big[0][1]} ${big[0][0]}`, `${other[0][1]} ${other[0][0]}`];
  return {
    title: 'Rhyming words',
    notes: {
      aim: 'Hear when words rhyme: they end with the same sound.',
      words: 'rhyme: words that end with the same sound, like cat and hat',
      ask: [`Say ${list(big.map(x => x[0]))}. What is the same?`, `Which rhymes with ${dog[0][0]}: ${dog[1][0]} or ${wrongPic[0]}?`,
        'Rhyme baskets: put two hoops on the floor. Children put pictures or toys in the hoop of the word they rhyme with.',
        `Odd one out: ${list(odd.map(x => x[0]))}. Which one does not rhyme?`]
    },
    frames: [
      { html: `<p class="extip">Tap each picture. Listen to the end of the word.</p><div class="lwords">${big.map(([w, e]) => `<button class="lword" data-say="${esc(w)}"><span class="pic">${e}</span><span class="lw">${ends(w)}</span></button>`).join('')}</div>`,
        say: `${cap(list(big.map(x => x[0])))}. They rhyme! They end with the same sound.` },
      { html: `<div class="exwords"><span><span class="pic">${dog[0][1]}</span><b>${esc(dog[0][0])}</b></span></div><p class="extip">Which one rhymes with ${esc(dog[0][0])}?</p>`,
        say: `Your turn. Which one rhymes with ${dog[0][0]}?`,
        try: { options: t.options.map(([w, e]) => `<span class="pic">${e}</span> ${esc(w)}`), answer: t.answer, right: `Yes! ${cap(dog[0][0])} and ${dog[1][0]} rhyme.`, wrong: `Listen: ${dog[0][0]}, ${dog[1][0]}. They end the same.` } },
      { html: '<p class="extip">Rhyme baskets: move each picture into the basket it rhymes with.</p>',
        say: 'Move each picture into the basket it rhymes with.',
        sort: { boxes, cls: 'rh', words: shuffle([...big.slice(1).map(([w, e]) => ({ w: `${e} ${w}`, b: boxes[0] })), ...other.slice(1).map(([w, e]) => ({ w: `${e} ${w}`, b: boxes[1] }))]),
          right: `Well done! ${cap(list(big.map(x => x[0])))} rhyme. ${cap(list(other.map(x => x[0])))} rhyme.` } },
      { html: '<p class="extip">Odd one out! Which one does not rhyme?</p>', say: `Odd one out. ${list(odd.map(x => x[0]))}. Which one does not rhyme?`,
        try: { options: odd.map(([w, e]) => `<span class="pic">${e}</span> ${esc(w)}`), answer: oddI, right: `Yes! ${cap(other[0][0])} does not rhyme with ${big[1][0]} and ${big[2][0]}.`, wrong: `Say them all: ${list(odd.map(x => x[0]))}. Which ends differently?` } }
    ]
  };
}
export const LITTLE_INTROS = { t1: trickyIntro('t1'), t2: trickyIntro('t2'), t3: trickyIntro('t3'), 'rhyme-easy': rhymeIntro(true), rhyme: rhymeIntro(false) };

// ---- Practice ----
// Find the tricky word in a sentence.
function trickySpot({ set }) {
  const w = pick(TRICKY[set].filter(usable)), s = pick(SENT[w]);
  return { template: 'tapword', prompt: `Find the word <b>${esc(w)}</b>. Tap it!`, say: s, answer: at(s, w),
    data: { words: tokens(s) }, hint: `Look for the word that looks just like ${esc(w)}.`, solution: [esc(s).replace(new RegExp(`\\b${w}\\b`, 'i'), m => `<b>${m}</b>`)] };
}
// Build a tricky word from letters.
function trickyBuild({ set }) {
  const w = pick(TRICKY[set].filter(x => x.length >= 2)).toLowerCase();
  const extra = shuffle([...LETTERS].filter(x => !w.includes(x))).slice(0, 2);
  return { template: 'spell', prompt: 'Listen, then build the tricky word.', say: w, answer: w,
    data: { word: w, pic: '', tiles: shuffle([...w, ...extra]), n: w.length },
    hint: `It starts with ${w[0]}.`, solution: [`<b>${esc(w)}</b> is spelt ${[...w].map(x => `<b>${esc(x)}</b>`).join(' ')}.`] };
}
// Rhyme baskets: sort pictures by which word they rhyme with.
function rhymeSort({ easy }) {
  const fams = (easy ? RHYMES_EASY : RHYMES).filter(f => f.length >= 2), [a, b] = shuffle(fams);
  const boxes = [`${a[0][1]} ${a[0][0]}`, `${b[0][1]} ${b[0][0]}`];
  const words = shuffle([...a.slice(1).map(([w, e]) => ({ w: `${e} ${w}`, b: boxes[0] })), ...b.slice(1).map(([w, e]) => ({ w: `${e} ${w}`, b: boxes[1] }))]);
  return { template: 'sortit', prompt: 'Put each picture in the basket it rhymes with.', answer: 'done',
    data: { boxes, words, big: true, cls: 'rh' }, hint: 'Say the picture’s name, then each basket word. Which ends the same?',
    solution: [a, b].map(f => f.map(x => esc(x[0])).join(', ')) };
}
// Odd one out: which one does not rhyme?
function rhymeOdd({ easy }) {
  const fams = easy ? RHYMES_EASY : RHYMES, fam = pick(fams.filter(f => f.length >= 2)), [x, y] = shuffle(fam);
  const odd = pick(fams.filter(f => f !== fam).flat().filter(([w]) => w.slice(-2) !== x[0].slice(-2)));
  const { options, answer } = placeAnswer(odd, [x, y]);
  return { template: 'choose', prompt: 'Which one does <b>not</b> rhyme?', answer,
    data: { options: options.map(([w, e]) => ({ html: `<span class="pic">${e}</span><b>${esc(w)}</b>`, label: w })), speak: true },
    hint: 'Say each name. Two end the same way.', solution: [`<b>${esc(x[0])}</b> and <b>${esc(y[0])}</b> rhyme. <b>${esc(odd[0])}</b> does not.`] };
}
export const GEN_LITTLE = { trickySpot, trickyBuild, rhymeSort, rhymeOdd };
