// Animated "Learn first" introduction: frames with a picture, spoken words, and an optional try-it question.
// Each frame builds up piece by piece while Pip explains it, so the learner watches the idea come together.
import { esc, squash, wiggle, popIn, RM, toast } from '../../core/ui.js';
import { t } from '../../core/i18n.js';
import { sfx, say, speechRate, voiceOn } from '../../core/audio.js';
import { ICON, PIP, mouth } from '../../core/art.js';
import { sortit, spell, storybook } from './english.js';
import { STORIES } from '../../content/words.js';

const VOICE_OFF = 'Voice is turned off. Turn it on in Grown-ups on the Uplore home page.';
// The pieces of a frame that appear one after another: lines, table rows, word chips, examples.
function beatsOf(fr) {
  const out = [];
  [...fr.children].forEach(c => {
    if (c.matches('.lex, .lvs')) out.push(...c.children);
    else if (c.matches('.ltab')) { c.classList.add('beat-host'); out.push(...c.querySelectorAll('tr')); }
    else if (c.matches('.lchips, .exwords, .exblend, .lwords, .lsents, .lmeet, .lbaskets')) out.push(...c.children);
    else if (!c.matches('.extry')) out.push(c);
  });
  return out;
}
// A little burst of stars from an element.
function stars(el) {
  if (RM) return; const r = el.getBoundingClientRect();
  for (let k = 0; k < 8; k++) {
    const s = document.createElement('i'); s.className = 'burst'; s.textContent = ['★', '✦', '●'][k % 3];
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px'; s.style.color = ['#ffd23f', '#ff6b4a', '#4dabf7', '#5cc96b'][k % 4]; document.body.append(s);
    const a = s.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: `translate(${Math.cos(k) * 90}px,${Math.sin(k) * 70 - 40}px) scale(1.2)`, opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)' });
    a.onfinish = () => s.remove(); setTimeout(() => s.remove(), 1000);
  }
}

export function explainer(host, ex) {
  return new Promise(resolve => {
    let i = 0, timers = [], bookStop = null;
    const mode = document.documentElement.dataset.mode, guide = mode !== 'adult';
    // Classroom mode: the teacher sets the pace. Nothing moves or speaks until they click.
    const classMode = document.documentElement.classList.contains('classmode');
    const N = ex.notes;
    host.innerHTML = `<div class="t-ex"><div class="exhead">${guide ? `<span class="expip">${PIP()}</span>` : ''}<h3>${esc(ex.title)}</h3></div><div class="frame"></div><div class="exdots">${ex.frames.map(() => '<i></i>').join('')}</div>
      ${classMode && N ? `<details class="exnotes"><summary>📝 Teacher notes</summary><p><b>Aim:</b> ${N.aim}</p>${N.words ? `<p><b>Key words:</b> ${N.words}</p>` : ''}<p><b>Ask the class:</b></p><ul>${N.ask.map(q => `<li>${q}</li>`).join('')}</ul></details>` : ''}
      <div class="exnav"><button class="btn exback">${t('ui.back')}</button><button class="btn exsay" aria-label="${t('ui.listen')}">${ICON.speak}</button><button class="btn primary exnext">${t('ui.next')}</button></div><button class="linkbtn exskip">${t('ui.skip')}</button></div>`;
    const fr = host.querySelector('.frame'), pip = host.querySelector('.expip .pip');
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const cheer = () => { if (!pip) return; pip.classList.remove('think'); pip.classList.add('cheer'); setTimeout(() => pip.classList.remove('cheer'), 1400); };
    // Show the pieces one by one, paced to the spoken explanation.
    const build = () => {
      const beats = beatsOf(fr); if (RM || beats.length < 2) return;
      beats.forEach(b => b.classList.add('beat'));
      if (classMode) { beats[0].classList.add('in'); return; }
      const words = (ex.frames[i].say || '').split(/\s+/).length, total = Math.min(9000, words * 380 / speechRate());
      const per = Math.max(380, Math.min(1300, total / beats.length));
      beats.forEach((b, k) => timers.push(setTimeout(() => { b.classList.add('in'); if (k && mode !== 'adult') sfx.tick(); }, 150 + k * per)));
    };
    const revealAll = () => { clear(); fr.querySelectorAll('.beat').forEach(b => b.classList.add('in')); };
    // Tap a picture word to hear it; its team letters light up.
    fr.addEventListener('click', e => {
      // Tap a picture word to hear it, its team letters glowing. Tap the big letters to hear the sound on its own.
      const w = e.target.closest('.lword');
      if (w) { w.classList.remove('lsaid', 'lsound'); void w.offsetWidth; squash(w);
        const word = () => { w.classList.remove('lsound'); w.classList.add('lsaid'); if (w.dataset.say) say(w.dataset.say, true); };
        // The sound comes first only on the first word tapped on a screen; after that, just the word.
        if (w.dataset.sound && !fr.dataset.heard) { fr.dataset.heard = '1'; w.classList.add('lsound'); say(w.dataset.sound, false, { onEnd: () => setTimeout(word, 250) }); } else word();
        return; }
      const big = e.target.closest('.lbig');
      if (big && big.dataset.sound) { squash(big); say(big.dataset.sound); return; }
      if (!classMode && !e.target.closest('.exopt')) revealAll();
    });
    // In classroom mode, Next shows the next piece first, then the next screen.
    const revealNext = () => { const b = fr.querySelector('.beat:not(.in)'); if (!b) return false; b.classList.add('in'); sfx.tick(); return true; };
    const show = () => {
      clear(); bookStop?.(); bookStop = null;
      fr.innerHTML = ex.frames[i].html; fr.animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
      build();
      // A "try it" frame: one question with Pip before practice. Next waits for a first answer.
      const tr = ex.frames[i].try, nx = host.querySelector('.exnext');
      nx.disabled = !!tr && !tr.done;
      if (tr) {
        const box = document.createElement('div'); box.className = 'extry';
        box.innerHTML = `<div class="exopts">${tr.options.map((o, k) => `<button class="btn exopt" data-k="${k}">${o}</button>`).join('')}</div><p class="exfb" role="status"></p>`;
        fr.append(box);
        box.querySelectorAll('.exopt').forEach((b, k) => popIn(b, 250 + k * 90));
        if (pip) pip.classList.add('think');
        box.querySelectorAll('.exopt').forEach(b => b.onclick = () => {
          const k = +b.dataset.k, fb = box.querySelector('.exfb');
          if (k === tr.answer) { b.classList.add('ok'); squash(b); stars(b); cheer(); box.querySelectorAll('.exopt').forEach(x => { x.disabled = true; }); fb.textContent = tr.right; fb.className = 'exfb ok'; sfx.chime(); say(tr.right); }
          else { b.classList.add('no'); wiggle(b); b.disabled = true; fb.textContent = tr.wrong; fb.className = 'exfb no'; sfx.boing(); say(tr.wrong); }
          tr.done = true; nx.disabled = false;
        });
      } else if (pip) pip.classList.remove('think');
      // A "sort it" frame: move each picture into its basket. Next waits until all are in.
      const so = ex.frames[i].sort;
      if (so) {
        nx.disabled = !so.done;
        const box = document.createElement('div'); box.className = 'exsort'; fr.append(box);
        sortit.render(box, { data: { boxes: so.boxes, words: so.words, big: true, cls: so.cls } }, { submit: () => { so.done = true; nx.disabled = false; cheer(); sfx.chime(); if (so.right) { box.insertAdjacentHTML('beforeend', `<p class="exfb ok" role="status">${esc(so.right)}</p>`); say(so.right); } return { ok: true }; } });
      }
      // A "build it" frame: tap the letters in order to make the word.
      const bu = ex.frames[i].build;
      if (bu) {
        nx.disabled = !bu.done;
        const box = document.createElement('div'); box.className = 'exbuild'; fr.append(box);
        spell.render(box, { answer: bu.word, data: { word: bu.word, pic: bu.pic, tiles: bu.tiles, n: bu.word.length } }, { submit: a => {
          if (a !== bu.word) { sfx.boing(); say(bu.wrong || 'Try again.'); return { ok: false }; }
          bu.done = true; nx.disabled = false; cheer(); sfx.chime(); stars(box.querySelector('.slots')); const ok = bu.right || `Yes! ${bu.word}!`; box.insertAdjacentHTML('beforeend', `<p class="exfb ok" role="status">${esc(ok)}</p>`); say(ok); return { ok: true }; } });
      }
      // A "push together" frame: tap each letter (say its sound), then push the sounds together to read the word.
      const sl = ex.frames[i].slide;
      if (sl) {
        nx.disabled = !sl.done;
        const box = document.createElement('div'); box.className = 'exslide' + (sl.hide ? ' hide' : '');
        box.innerHTML = `<div class="sltiles">${sl.sounds.map((s, k) => `<button class="sltile" data-k="${k}"><b>${esc(s)}</b><i class="sldot"></i></button>`).join('')}</div>
          <div class="slmouth" aria-hidden="true"></div><button class="btn primary slpush" disabled${sl.hide ? ' hidden' : ''}>👉 Push together 👈</button><div class="slpic" aria-live="polite"></div><p class="exfb" role="status"></p>`;
        fr.append(box);
        const tiles = [...box.querySelectorAll('.sltile')], push = box.querySelector('.slpush'), mb = box.querySelector('.slmouth');
        let next = 0;
        const reveal = quiet => {
          box.classList.add('joined'); push.hidden = true; mb.innerHTML = '';
          box.querySelector('.slpic').innerHTML = `<span class="pic">${sl.pic}</span><b>${esc(sl.word)}</b>`;
          const fb = box.querySelector('.exfb'); fb.textContent = sl.right; fb.className = 'exfb ok';
          if (quiet) return;
          sl.done = true; nx.disabled = false; cheer(); sfx.chime(); stars(box.querySelector('.slpic')); say(sl.right);
        };
        tiles.forEach(b => b.onclick = () => {
          const k = +b.dataset.k;
          if (box.classList.contains('joined')) { say(sl.word); squash(box.querySelector('.sltiles')); return; }
          if (k !== next) { wiggle(tiles[next]); sfx.boing(); return; }
          b.classList.add('on'); squash(b); sfx.pop(); mb.innerHTML = mouth(sl.sounds[k]); next++;
          if (next === tiles.length) { if (sl.hide) setTimeout(() => reveal(false), 350); else { push.disabled = false; push.classList.add('glow'); } }
        });
        push.onclick = () => { sfx.tap(); reveal(false); };
        if (sl.done) { tiles.forEach(b => b.classList.add('on')); reveal(true); }
      }
      // A "spot it" frame: tap the word in the sentence.
      const sp = ex.frames[i].spot;
      if (sp) {
        nx.disabled = !sp.done;
        const box = document.createElement('div'); box.className = 'exspot';
        box.innerHTML = `<p class="tapsent">${sp.words.map((w, k) => `<button class="tapw" data-k="${k}">${esc(w)}</button>`).join(' ')}</p><p class="exfb" role="status"></p>`;
        fr.append(box);
        const fb = box.querySelector('.exfb');
        const win = quiet => { box.querySelector(`[data-k="${sp.answer}"]`).classList.add('ok'); fb.textContent = sp.right; fb.className = 'exfb ok'; if (quiet) return; sp.done = true; nx.disabled = false; cheer(); sfx.chime(); stars(box.querySelector('.ok')); say(sp.right); };
        box.querySelectorAll('.tapw').forEach(b => b.onclick = () => {
          if (sp.done) return;
          if (+b.dataset.k === sp.answer) { squash(b); win(false); } else { wiggle(b); sfx.boing(); b.classList.add('bad'); }
        });
        if (sp.done) win(true);
      }
      // A storybook frame: read the story page by page.
      if (ex.frames[i].book) {
        const box = document.createElement('div'); box.className = 'exbook'; fr.append(box);
        storybook(box, STORIES[ex.frames[i].book], f => { bookStop = f; });
      }
      host.querySelectorAll('.exdots i').forEach((d, k) => d.classList.toggle('on', k <= i));
      host.querySelector('.exback').disabled = i === 0;
      host.querySelector('.exnext').textContent = i === ex.frames.length - 1 ? t('ex.start') : t('ui.next');
      if (!classMode) say(ex.frames[i].say);
    };
    const finish = () => { clear(); bookStop?.(); resolve(); };
    host.querySelector('.exnext').onclick = () => { sfx.tap(); if (classMode && revealNext()) return; if (i < ex.frames.length - 1) { i++; show(); } else finish(); };
    host.querySelector('.exback').onclick = () => { if (i > 0) { i--; show(); } };
    host.querySelector('.exsay').onclick = () => { revealAll(); if (!voiceOn()) toast(VOICE_OFF); say(ex.frames[i].say); };
    host.querySelector('.exskip').onclick = finish;
    show();
  });
}
