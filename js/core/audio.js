// Synthesised sound effects (Web Audio) and spoken prompts (SpeechSynthesis).
import { settings } from './store.js';
import { lang, VOICE_LANG } from './i18n.js';
import { R } from './region.js';

let ac;
export function unlockAudio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }

// iPads only allow sound and speech after a real tap that plays something straight away.
// On each of the first taps: wake the audio with a silent blip and speak a silent word. Stops once both work.
let speechReady = false, soundReady = false;
function unlockOnTap() {
  try {
    const c = unlockAudio();
    if (c && !soundReady) { const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); (src.start || src.noteOn).call(src, 0); soundReady = c.state === 'running'; }
  } catch (e) {}
  try {
    if (!speechReady && 'speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); speechReady = true; }
  } catch (e) {}
  if (soundReady && speechReady) ['touchend', 'click', 'keydown'].forEach(ev => document.removeEventListener(ev, unlockOnTap, true));
}
if (typeof document !== 'undefined') ['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockOnTap, true));
function tone(f1, f2, dur, type = 'sine', vol = .2, delay = 0) {
  if (!settings().sound) return; const c = unlockAudio(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .05);
}
export const sfx = {
  tap: () => tone(600, 720, .06, 'sine', .1),
  pop: () => tone(320, 980, .11, 'sine', .22),
  chime: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, f * 1.01, .35, 'triangle', .12, i * .07)),
  boing: () => { tone(260, 110, .3, 'sine', .22); tone(390, 170, .3, 'triangle', .06); },
  tick: () => tone(1200, 1100, .03, 'square', .04),
  bead: () => tone(900, 600, .05, 'triangle', .14),
  streak: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, f * 1.02, .3, 'triangle', .11, i * .06)),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .24, 'square', .045, i * .11))
};

let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) {} }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
// Pick the most natural voice the device has for the learner's country. Built-in voices vary a lot:
// network and "natural/neural/enhanced" voices sound far better than the robotic defaults, so they win.
const GOOD = /natural|neural|online|enhanced|premium|siri|google|samantha|daniel|karen|moira|serena|rishi|veena|aria|jenny|libby|sonia|neerja|prabhat|clara|liam/i;
const POOR = /compact|espeak|zira|hazel|mark\b|novelty|whisper|bad news|bells|boing|bubbles|cellos|deranged|hysterical|organ|trinoids|zarvox|albert|jester|wobble|superstar|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
let chosen = null, chosenFor = '';
function voiceFor(l) {
  const tag = R().voice || VOICE_LANG[l] || 'en-IN', base = tag.slice(0, 2);
  if (chosen && chosenFor === tag + voices.length) return chosen;
  const norm = v => (v.lang || '').replace('_', '-');
  const score = v => (norm(v) === tag ? 40 : norm(v).startsWith(base) ? 20 : -100) + (GOOD.test(v.name) ? 25 : 0) - (POOR.test(v.name) ? 60 : 0) + (v.localService === false ? 6 : 0) + (v.default ? 2 : 0);
  const best = voices.slice().sort((a, b) => score(b) - score(a))[0] || null;
  chosen = best && score(best) > -50 ? best : null; chosenFor = tag + voices.length;
  return chosen;
}
// Speed and pitch suit the age group: slower and brighter for little ones, natural for teens and adults.
const TUNE = { little: [.86, 1.12], explore: [.9, 1.05], achieve: [.94, 1], adult: [.96, 1] };
const talking = on => { try { document.documentElement.classList.toggle('talking', on); } catch (e) {} };
// say(text) speaks; opts.onWord(charIndex) follows along word by word where the device reports it; opts.onEnd() when done.
export function say(text, queue = false, opts = {}) {
  if (!settings().voice || !('speechSynthesis' in window) || !text) { opts.onEnd && opts.onEnd(); return; }
  try {
    const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, ' '));
    if (!voices.length) loadVoices();
    const v = voiceFor(lang()); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = R().voice;
    const [rate, pitch] = TUNE[document.documentElement.dataset.mode] || TUNE.explore; u.rate = rate; u.pitch = pitch;
    u.onstart = () => { talking(true); opts.onStart && opts.onStart(); };
    u.onboundary = e => { if (opts.onWord && (e.name === 'word' || e.name === undefined)) opts.onWord(e.charIndex); };
    u.onend = u.onerror = () => { talking(false); opts.onEnd && opts.onEnd(); };
    // Safari drops speech that starts right after cancel(), so give it a moment when something is still talking.
    // Chrome can get stuck paused or silently drop an utterance: resume first, and try once more if nothing starts.
    let started = false; const start0 = u.onstart; u.onstart = () => { started = true; start0(); };
    const go = () => { try { speechSynthesis.resume(); } catch (e) {} speechSynthesis.speak(u); };
    if (!queue && (speechSynthesis.speaking || speechSynthesis.pending)) { speechSynthesis.cancel(); setTimeout(go, 120); }
    else go();
    if (!queue) setTimeout(() => { if (!started && !speechSynthesis.speaking) { try { speechSynthesis.cancel(); } catch (e) {} setTimeout(go, 80); } }, 1500);
  } catch (e) { opts.onEnd && opts.onEnd(); }
}
// Whether spoken words can play at all (the voice can be turned off in Grown-ups on Uplore).
export const voiceOn = () => !!settings().voice && 'speechSynthesis' in window;
export const speechRate = () => (TUNE[document.documentElement.dataset.mode] || TUNE.explore)[0];
export function hush() { try { speechSynthesis.cancel(); } catch (e) {} talking(false); }
