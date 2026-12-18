// Read-along: speak some text and light up each word as it is said.
// Uses the device's word timings where it gives them, and a steady estimate where it does not.
import { say, speechRate } from './audio.js';

// Wrap each word of an element's text in a span (once). Returns the word spans in reading order.
export function wordSpans(el) {
  if (!el.dataset.ra) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.gap, .pic, svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      if (!n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) frag.append(w); else { const s = document.createElement('span'); s.className = 'raw'; s.textContent = w; frag.append(s); } });
      n.replaceWith(frag);
    });
    el.dataset.ra = '1';
  }
  return [...el.querySelectorAll('.raw, .wd')];
}

let current = null;
// Speak the words and highlight them one by one. Returns a stop function.
export function readAlong(spans, { onEnd } = {}) {
  if (current) current();
  let text = ''; const starts = [];
  spans.forEach(s => { starts.push(text.length); text += s.textContent + ' '; });
  let i = -1, gotBoundary = false, timer = null, done = false;
  const mark = k => {
    if (k === i || k < 0 || k >= spans.length) return;
    if (spans[i]) spans[i].classList.remove('ra-on');
    i = k; spans[k].classList.add('ra-on'); spans[k].classList.add('ra-read');
  };
  const stop = () => { if (done) return; done = true; clearTimeout(timer); spans.forEach(s => s.classList.remove('ra-on', 'ra-read')); if (current === stop) current = null; };
  // Estimate: longer words take longer; punctuation adds a pause.
  const estimate = k => {
    if (gotBoundary || done || k >= spans.length) return;
    mark(k); const w = spans[k].textContent;
    timer = setTimeout(() => estimate(k + 1), (140 + w.length * 55 + (/[.,!?;:]$/.test(w) ? 260 : 0)) / speechRate());
  };
  say(text, false, {
    onStart: () => { timer = setTimeout(() => { if (!gotBoundary) estimate(Math.max(0, i)); }, 300); },
    onWord: c => { gotBoundary = true; clearTimeout(timer); let k = 0; while (k + 1 < starts.length && starts[k + 1] <= c) k++; mark(k); },
    onEnd: () => { stop(); onEnd && onEnd(); }
  });
  current = stop;
  return stop;
}
