/* Homepage logo intro (progressive enhancement).
 *
 * First visit per browser session only, homepage only, never with reduced motion.
 * A small inline script in index.html's <head> adds `intro-pending` to <html> before
 * first paint, which hides the header and hero text. This module then builds the
 * JS monogram and the name large over the aerial hero video, holds briefly, and
 * flies each piece into its exact place in the header before handing back to the
 * real page.
 *
 * It never touches React's markup: the overlay lives outside #root, and the only
 * change elsewhere is a class on <html>. Tap, click, a key or a scroll skips it. If
 * this file fails to load, the head script removes the class after 6s.
 */

const html = document.documentElement;
const EASE = 'cubic-bezier(.22,1,.36,1)';
const FLY = 'cubic-bezier(.65,0,.35,1)';

const MARK = `
  <path class="d" d="M6 17.5 20 6l14 11.5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
  <path class="d" d="M17 15.5v11.5a4.5 4.5 0 0 1-9 0" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  <path class="d" d="M31 17.5c-1-1.6-2.6-2.4-4.4-2.4-2.3 0-4 1.3-4 3.2 0 4.6 8.8 2.8 8.8 7.8 0 2.1-1.9 3.6-4.5 3.6-2 0-3.8-.9-4.8-2.6" stroke="var(--gold)" stroke-width="1.9" stroke-linecap="round"/>
  <path class="d" d="M6 35h28" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`;

const CSS = `
.fx-intro{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;cursor:pointer;color:var(--ivory,#f3f1ec)}
.fx-intro-scrim{position:absolute;inset:0;background:oklch(.19 .008 250)}
.fx-intro-logo{position:relative;display:flex;align-items:center;gap:clamp(.8rem,2vw,1.2rem)}
.fx-intro-mark{width:clamp(64px,13vw,100px);height:auto;aspect-ratio:1;flex:none;overflow:visible;transform-origin:0 0}
.fx-intro-text{display:flex;flex-direction:column;line-height:1}
.fx-intro-name,.fx-intro-sub{transform-origin:0 0;white-space:nowrap}
.fx-intro-name{font-family:var(--font-display,"Cormorant Garamond",serif);font-weight:700;font-size:clamp(2.3rem,1.2rem + 5vw,4.2rem);letter-spacing:.01em}
.fx-intro-sub{color:var(--ivory-dim,#cfcac0);font-size:clamp(.72rem,.55rem + .7vw,1.05rem);letter-spacing:.22em;text-transform:uppercase;font-weight:600;margin-top:.6em}
.fx-intro .ch{display:inline-block;opacity:0}
.fx-intro-skip{position:absolute;bottom:max(1.5rem,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);font:600 .68rem/1 var(--font-body,system-ui);letter-spacing:.22em;text-transform:uppercase;color:var(--ivory-dim,#cfcac0);opacity:0}
`;

/* Ordinary homepage loads: the head script adds `hero-wait`, which pauses the hero's
   CSS entrance and hides the heading. Release it once the heading font is in and
   the page's own code has started the heading's word animation, so the whole hero
   comes in as one sequence instead of in pieces. The head script lets go after 2.5s
   regardless. */
if (html.classList.contains('hero-wait')) {
  const release = () => html.classList.remove('hero-wait');
  const fontIn = document.fonts?.load?.('700 1em "Cormorant Garamond"') ?? Promise.resolve();
  const wordsMoving = new Promise(res => {
    const check = () => {
      const w = document.querySelector('.hero .st-word');
      if (w && !/112%/.test(w.style.transform)) { mo.disconnect(); res(); }
    };
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['style'] });
    setTimeout(() => { mo.disconnect(); res(); }, 2200);
  });
  Promise.all([fontIn.catch(() => {}), wordsMoving]).then(() => requestAnimationFrame(release));
}

if (html.classList.contains('intro-pending')) {
  try { run(); } catch (err) { console.warn('[intro] skipped:', err); html.classList.remove('intro-pending'); }
}

function run() {
  clearTimeout(window.__introFailsafe);
  // Opened in a background tab: skip, so it doesn't play out of sync later.
  if (document.visibilityState === 'hidden') { html.classList.remove('intro-pending'); return; }
  try { sessionStorage.setItem('spilo-intro', '1'); } catch {}

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const ov = document.createElement('div');
  ov.className = 'fx-intro';
  ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = `<div class="fx-intro-scrim"></div>
    <div class="fx-intro-logo">
      <svg class="fx-intro-mark" viewBox="0 0 40 40" fill="none">${MARK}</svg>
      <span class="fx-intro-text"><span class="fx-intro-name">${split('John Spilotros')}</span><span class="fx-intro-sub">${split('Boise · Treasure Valley')}</span></span>
    </div>
    <div class="fx-intro-skip">Tap to skip</div>`;
  document.body.appendChild(ov);

  const $ = s => ov.querySelector(s);
  const scrim = $('.fx-intro-scrim'), mark = $('.fx-intro-mark'), name = $('.fx-intro-name'), sub = $('.fx-intro-sub');
  const anims = [];
  let done = false;

  // The aerial video shows through: start nearly solid, then thin the scrim out.
  anims.push(scrim.animate([{ opacity: .96 }, { opacity: .55 }], { duration: 1600, delay: 200, easing: 'ease-out', fill: 'forwards' }));
  anims.push($('.fx-intro-skip').animate([{ opacity: 0 }, { opacity: .55 }], { duration: 600, delay: 900, fill: 'forwards' }));

  // 1. Draw the monogram, stroke by stroke.
  const strokes = [...mark.querySelectorAll('.d')];
  strokes.forEach((s, i) => {
    const len = s.getTotalLength();
    s.style.strokeDasharray = len;
    s.style.strokeDashoffset = len;
    anims.push(s.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration: 700, delay: 150 + i * 190, easing: EASE, fill: 'forwards' }));
  });
  const markDone = 150 + strokes.length * 190 + 250;

  // 2. Name and tagline build letter by letter (after the display font is ready, briefly).
  const fontReady = Promise.race([
    document.fonts?.load?.('700 1em "Cormorant Garamond"') ?? Promise.resolve(),
    new Promise(r => setTimeout(r, 700)),
  ]).catch(() => {});

  fontReady.then(() => {
    if (done) return;
    const nameCh = [...name.querySelectorAll('.ch')], subCh = [...sub.querySelectorAll('.ch')];
    nameCh.forEach((c, i) => anims.push(c.animate(
      [{ opacity: 0, transform: 'translateY(.45em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration: 620, delay: markDone + i * 38, easing: EASE, fill: 'forwards' })));
    const subStart = markDone + nameCh.length * 38 + 120;
    subCh.forEach((c, i) => anims.push(c.animate(
      [{ opacity: 0, letterSpacing: '.6em' }, { opacity: 1, letterSpacing: '0em' }],
      { duration: 520, delay: subStart + i * 14, easing: EASE, fill: 'forwards' })));
    const built = subStart + subCh.length * 14 + 520 + 450; // plus a short hold
    const clock = ov.animate([], { duration: built }); // runs on the same clock as the drawing
    anims.push(clock);
    clock.finished.then(fly, () => {});
  });

  // 3. Fly each piece into the real header logo (FLIP), and fade the scrim away.
  function fly() {
    if (done) return;
    const real = document.querySelector('.site-header .brand');
    if (!real) return finish();
    const pairs = [
      [mark, real.querySelector('.brand-mark')],
      [name, real.querySelector('.brand-name')],
      [sub, real.querySelector('.brand-sub')],
    ];
    let last;
    for (const [el, target] of pairs) {
      const from = el.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      if (!to || !to.width) {           // hidden in the header (e.g. small screens): just fade
        anims.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
        continue;
      }
      const s = to.height / from.height;
      last = el.animate([{ transform: 'none' },
        { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${s})` }],
        { duration: 850, easing: FLY, fill: 'forwards' });
      anims.push(last);
    }
    anims.push(scrim.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 700, delay: 150, easing: 'ease-out', fill: 'forwards' }));
    ov.querySelector('.fx-intro-skip').remove();
    if (last) last.onfinish = finish; else finish();
  }

  // 4. Hand back to the real page: show the header and fade the hero text in.
  function finish() {
    if (done) return;
    done = true;
    ['click', 'keydown', 'wheel', 'touchstart'].forEach(t => window.removeEventListener(t, finish, true));
    html.classList.remove('intro-pending');
    document.querySelectorAll('.hero-content > *').forEach((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: i * 70, easing: EASE, fill: 'backwards' }));
    const fade = ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    fade.onfinish = () => { anims.forEach(a => a.cancel()); ov.remove(); style.remove(); };
  }

  ['click', 'keydown', 'wheel', 'touchstart'].forEach(t => window.addEventListener(t, finish, { capture: true, passive: true }));
}

function split(text) {
  return [...text].map(ch => `<span class="ch">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
}
