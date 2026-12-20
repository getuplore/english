// Spelling, picture words and stories for little learners, taught hands-on.
// Spelling: sound boxes, build the word, which spelling is right. Picture words: meet them, then find them.
// Stories: key words, read the book page by page, then a question.
import { pick, shuffle } from '../core/ui.js';
import { lettersUpTo, CVC, sounds, decodable, VOCAB, COLOURS, STORIES } from './words.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const placeAnswer = (right, wrong) => { const opts = shuffle([right, ...wrong]); return { options: opts, answer: opts.indexOf(right) }; };
const list = ws => ws.length > 1 ? `${ws.slice(0, -1).join(', ')} and ${ws[ws.length - 1]}` : ws[0];
const readable = upTo => CVC.filter(([w]) => decodable(w, lettersUpTo(upTo)));
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
// Near misses for a word: change the vowel, or the last letter.
function misspell(w, known) {
  const s = sounds(w), out = new Set();
  const vi = s.findIndex(x => VOWELS.includes(x));
  shuffle(VOWELS.filter(v => v !== s[vi] && known.includes(v))).slice(0, 2).forEach(v => out.add(s.map((x, i) => i === vi ? v : x).join('')));
  shuffle(known.filter(x => x.length === 1 && !VOWELS.includes(x) && x !== s[s.length - 1])).slice(0, 2).forEach(c => out.add([...s.slice(0, -1), c].join('')));
  return [...out].filter(x => x !== w && !CVC.some(([y]) => y === x));
}

// ---- Spelling ----
const SP_FIRST = { s3: ['sun', 'dog', 'pin'], s6: ['bed', 'fox', 'web'] };
function spellIntro(upTo) {
  const known = lettersUpTo(upTo), pic = w => (CVC.find(([x]) => x === w) || [])[1];
  const [w1, w2, w3] = SP_FIRST[upTo].map(w => readable(upTo).some(([x]) => x === w) ? w : readable(upTo)[0][0]);
  const s2 = sounds(w2), extra = shuffle(known.filter(x => !s2.includes(x) && x.length === 1)).slice(0, 2);
  const t = placeAnswer(w3, misspell(w3, known).slice(0, 2));
  return {
    title: 'Spell words',
    notes: {
      aim: 'Spell a short word: say it slowly, hear each sound, write a letter for each sound in order.',
      words: 'sound boxes: one box for each sound you hear',
      ask: [`Draw three boxes. Say ${w1} slowly and push a counter into a box for each sound.`, `Say ${w2}. Which sound comes first? Next? Last?`,
        `Write ${w3} and two wrong spellings on the board. Which one is right? How do you know?`, 'Spell a word on a partner’s back with a finger.']
    },
    frames: [
      { html: `<p class="extip">Say <b>${esc(w1)}</b> slowly. Tap a box for each sound you hear.</p><div class="exwords"><span><span class="pic">${pic(w1)}</span></span></div>`,
        say: `Say ${w1} slowly. Tap a box for each sound you hear.`,
        slide: { sounds: sounds(w1), word: w1, pic: pic(w1), hide: true, right: `Yes! ${w1} has ${sounds(w1).length} sounds.` } },
      { html: `<p class="extip">Your turn. Listen, then build the word.</p>`, say: `Your turn. Listen, then build the word. ${w2}.`,
        build: { word: w2, pic: pic(w2), tiles: shuffle([...s2, ...extra]), right: `Yes! You spelt ${w2}!`, wrong: `Say ${w2} slowly. What do you hear first?` } },
      { html: `<div class="exwords"><span><span class="pic">${pic(w3)}</span></span></div><p class="extip">Which one is spelt right?</p>`, say: 'Which one is spelt right?',
        try: { options: t.options.map(w => `<span class="word">${esc(w)}</span>`), answer: t.answer, right: `Yes! ${w3} is spelt ${sounds(w3).join(', ')}.`, wrong: `Say ${w3} slowly and check each letter.` } }
    ]
  };
}
// Which spelling is right?
function rightSpelling({ upTo }) {
  const known = lettersUpTo(upTo), [w, e] = pick(readable(upTo)), wrong = shuffle(misspell(w, known)).slice(0, 2);
  const { options, answer } = placeAnswer(w, wrong);
  return { template: 'choose', prompt: 'Which one is spelt right?', say: w, answer,
    data: { show: `<div class="bigpic"><span class="pic">${e}</span></div>`, options: options.map(x => ({ html: `<span class="word">${esc(x)}</span>`, label: x })), words: true },
    hint: `Say ${w} slowly and check each sound.`, solution: [`<b>${esc(w)}</b> is spelt ${sounds(w).map(x => `<b>${esc(x)}</b>`).join(' ')}.`] };
}
// The missing sound: s _ n.
function missingSound({ upTo }) {
  const known = lettersUpTo(upTo), [w, e] = pick(readable(upTo)), s = sounds(w), i = Math.floor(Math.random() * s.length);
  const wrong = shuffle(known.filter(x => x !== s[i] && x.length === s[i].length && (VOWELS.includes(x) === VOWELS.includes(s[i])))).slice(0, 2);
  const { options, answer } = placeAnswer(s[i], wrong);
  const gap = s.map((x, j) => j === i ? '<span class="gap">_</span>' : esc(x)).join(' ');
  return { template: 'choose', prompt: 'Which sound is missing?', say: w, answer,
    data: { show: `<div class="bigpic"><span class="pic">${e}</span></div><div class="mword">${gap}</div>`, options: options.map(x => ({ html: `<span class="letter">${esc(x)}</span>`, label: x })), letters: true },
    hint: `Say ${w} slowly. Listen for each sound.`, solution: [`<b>${esc(w)}</b>: the missing sound is <b>${esc(s[i])}</b>.`] };
}

// ---- Picture words ----
const NAMES = { animals: 'animals', food: 'food', colours: 'colours', body: 'parts of the body', clothes: 'clothes', home: 'things at home', travel: 'ways to travel' };
const itemsOf = set => set === 'colours' ? COLOURS : VOCAB[set];
const face = (set, [w, e]) => set === 'colours' ? `<span class="swatch" style="background:${e}"></span>` : `<span class="pic">${e}</span>`;
function vocabIntro(set, read) {
  const all = itemsOf(set), a = all.slice(0, 6), b = all.slice(6, 12);
  const target = pick(a), t = placeAnswer(target, shuffle(a.filter(x => x !== target)).slice(0, 2));
  const target2 = pick(b.length ? b : a), t2 = placeAnswer(target2[0], shuffle((b.length ? b : a).filter(x => x !== target2)).slice(0, 2).map(x => x[0]));
  const cards = xs => `<div class="lwords vw">${xs.map(x => `<button class="lword" data-say="${esc(x[0])}">${face(set, x)}<span class="lw">${esc(x[0])}</span></button>`).join('')}</div>`;
  const frames = [
    { html: `<p class="extip">Tap each picture to hear its name.</p>${cards(a)}`, say: `Let's learn some ${NAMES[set]}. ${a.map(x => x[0]).join(', ')}.` },
    ...(b.length ? [{ html: `<p class="extip">Some more. Tap each one.</p>${cards(b)}`, say: `${b.map(x => x[0]).join(', ')}.` }] : []),
    { html: `<p class="extip">Listen. Which one is it?</p><div class="bigear" aria-hidden="true">🔊</div>`, say: `Listen. Where is the ${target[0]}?`,
      try: { options: t.options.map(x => face(set, x)), answer: t.answer, right: `Yes! That is the ${target[0]}.`, wrong: `Listen again: ${target[0]}.` } }
  ];
  if (read) frames.push({ html: `<div class="exwords"><span>${face(set, target2)}</span></div><p class="extip">Read the words. Which one is this?</p>`, say: 'Read the words. Which one is this?',
    try: { options: t2.options.map(w => `<span class="word">${esc(w)}</span>`), answer: t2.answer, right: `Yes! It is ${target2[0]}.`, wrong: `Look at the first letter. It is ${target2[0]}.` } });
  return {
    title: `Words: ${NAMES[set]}`,
    notes: { aim: `Know the names of ${NAMES[set]}${read ? ' and read them' : ''}.`, words: all.map(x => x[0]).join(', '),
      ask: [`Hold up a picture or a real object. Who can name it?`, `I spy: "I can see something that is a ${set === 'colours' ? 'colour' : 'thing'} starting with ${target[0][0]}."`,
        'Play "Simon says touch the…" or "Find me the…" around the room.', read ? 'Put word cards beside pictures. Can children match them?' : 'Ask children to say the word back, then use it in a sentence.'] },
    frames
  };
}
// A bigger picture board: find the one you hear (or read) among six.
function vocabBoard({ set, read }) {
  const all = itemsOf(set), item = pick(all), { options, answer } = placeAnswer(item, shuffle(all.filter(x => x !== item)).slice(0, 5));
  const opt = x => set === 'colours' ? { html: `<span class="swatch" style="background:${x[1]}"></span>`, label: x[0] } : { html: `<span class="pic">${x[1]}</span>`, label: x[0] };
  return { template: 'choose', prompt: read ? `Find the <b>${esc(item[0])}</b>.` : 'Find the one you hear.', say: read ? '' : item[0], answer,
    data: { show: '', options: options.map(opt), speak: !read, pics: true }, hint: `Listen again: "${item[0]}".`, solution: [`That is the <b>${esc(item[0])}</b>.`] };
}
// Match words to pictures.
function vocabPairs({ set }) {
  const ps = shuffle(itemsOf(set)).slice(0, 3);
  return { template: 'pairs', prompt: 'Read each word, then tap its picture.', answer: 'done',
    data: { left: ps.map(p => p[0]), right: shuffle(ps.map(p => p[1])), pairs: ps, pics: true }, hint: 'Read the first letter, then look at the pictures.', solution: ps.map(([w, e]) => `<b>${esc(w)}</b> ${e}`) };
}
// What is this? Picture, then three spoken-word buttons (little learners tap to hear each).
function vocabName({ set }) {
  const all = itemsOf(set), item = pick(all), { options, answer } = placeAnswer(item, shuffle(all.filter(x => x !== item)).slice(0, 2));
  return { template: 'choose', prompt: 'What is this?', answer,
    data: { show: set === 'colours' ? `<div class="bigpic"><span class="swatch big" style="background:${item[1]}"></span></div>` : `<div class="bigpic"><span class="pic">${item[1]}</span></div>`,
      options: options.map(x => ({ html: `<span class="word">${esc(x[0])}</span>`, label: x[0] })), words: true, speak: true },
    hint: 'Tap each word to hear it.', solution: [`It is the <b>${esc(item[0])}</b>.`] };
}

// ---- Stories ----
function storyIntro(id) {
  const st = STORIES[id], [q, opts] = st.qs[0], t = placeAnswer(opts[0], opts.slice(1));
  return {
    title: st.title,
    notes: { aim: 'Read a short story, then answer questions about it.', words: st.words.map(x => x[0]).join(', '),
      ask: [`Before reading: show the cover (${st.pic}). What do you think the story is about?`, 'Read one page at a time. Point to each word as you read.',
        ...st.qs.slice(1, 3).map(([qq]) => qq), 'Act it out: who can be the characters?'] },
    frames: [
      { html: `<p class="extip">Words in the story. Tap each one.</p><div class="lwords vw">${st.words.map(([w, e]) => `<button class="lword" data-say="${esc(w)}"><span class="pic">${e}</span><span class="lw">${esc(w)}</span></button>`).join('')}</div>`,
        say: `Here are some words from the story. ${st.words.map(x => x[0]).join(', ')}.` },
      { html: '<p class="extip">Read the story. Tap ▶ to turn the page, or tap Read to me.</p>', say: `Let's read ${st.title}. Tap Read to me, or read it yourself.`, book: id },
      { html: `<p class="extip">${esc(q)}</p>`, say: q,
        try: { options: t.options.map(x => esc(x)), answer: t.answer, right: `Yes! ${opts[0]}.`, wrong: 'Look back at the story.' } }
    ]
  };
}
// Put the story in order.
function storyOrder({ ids }) {
  const st = STORIES[pick(ids)], ans = st.order;
  return { template: 'order', prompt: `${esc(st.title)}: what happened first, next and last? Tap them in order.`, answer: ans.join(' '),
    data: { tiles: shuffle(ans), n: ans.length, sentences: true }, hint: `What happened first? ${esc(ans[0])}`, solution: ans.map(esc) };
}

export const LITTLE_MORE_INTROS = {
  'spell-s3': spellIntro('s3'), 'spell-s6': spellIntro('s6'),
  ...Object.fromEntries(['animals', 'food', 'colours', 'body', 'clothes', 'home', 'travel'].map(s => [`v-${s}`, vocabIntro(s, false)])),
  ...Object.fromEntries(['animals', 'food', 'clothes'].map(s => [`vr-${s}`, vocabIntro(s, true)])),
  ...Object.fromEntries(Object.keys(STORIES).map(id => [`story-${id}`, storyIntro(id)]))
};
export const GEN_LITTLE_MORE = { rightSpelling, missingSound, vocabBoard, vocabPairs, vocabName, storyOrder };
