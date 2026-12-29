// Notes, sound, staff and keyboard
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const pc = m => ((m % 12) + 12) % 12;
const isBlack = m => SHARP[pc(m)].length > 1;
const nameOf = (m, a) => (a === 'f' ? FLAT : SHARP)[pc(m)];
const bothNames = m => isBlack(m) ? `${SHARP[pc(m)]}/${FLAT[pc(m)]}` : SHARP[pc(m)];
const stepOf = (m, a) => 'CDEFGAB'.indexOf(nameOf(m, a)[0]) + 7 * (Math.floor(m / 12) - 1); // staff position

let soundOn = true, audio, out;
try { navigator.audioSession.type = 'playback'; } catch {} // iPhone: play even when the silent switch is on
function wakeAudio() {
  audio ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
// Phones only unlock sound when a finger lifts, and pause it again when you leave the app
for (const t of ['touchend', 'click']) addEventListener(t, () => { if (soundOn) try { wakeAudio(); } catch {} }, { passive: true });
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
function playNote(m, dur = 1.6, when = 0) {
  if (!soundOn) return;
  try {
    wakeAudio();
    if (!out) { out = audio.createDynamicsCompressor(); out.connect(audio.destination); }
    const t = audio.currentTime + when, f = 440 * 2 ** ((m - 69) / 12), g = audio.createGain();
    g.connect(out); g.gain.setValueAtTime(.32, t); g.gain.setValueAtTime(.32, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
    [1, .55, .3, .16, .09, .05].forEach((v, i) => { // each overtone dies away faster than the last, like a string
      const o = audio.createOscillator(), e = audio.createGain();
      o.frequency.value = f * (i + 1) * (1 + i * i * .0003);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .006); e.gain.exponentialRampToValueAtTime(.0008, t + dur / (1 + i * .45));
      o.connect(e).connect(g); o.start(t); o.stop(t + dur + .02);
    });
  } catch (e) { console.warn('No sound available', e); }
}
function hush() { out?.disconnect(); out = null; } // keep the audio session: iPhones won't start a new one without a tap

const TREBLE = 'M2 5C-5 5 -6 -5 1 -6C9 -7 12 2 8 7C4 12 -8 12 -11 3C-14 -8 -4 -15 2 -22C8 -28 9 -38 5 -42C1 -42 -2 -34 -1 -26L5 14C6 22 -3 24 -6 19';
const BASS = 'M-7 1C-8 -7 0 -11 6 -9C14 -6 13 6 8 13C4 19 -3 24 -9 27';
const LOW = { treble: 30, bass: 18 }; // staff position of each bottom line (E4, G2)

// notes: [{m, a, state: 'lit'|'bad'|'ghost'|'', dur, o: opacity}]
function staffSVG({ clef = 'treble', notes = [], w = 330, cls = 'staff', label = 'Music staff' }) {
  const g = 14, H = (clef === 'grand' ? 19.5 : 12) * g, lines = {};
  if (clef !== 'bass') lines.treble = 8 * g;
  if (clef !== 'treble') lines.bass = (clef === 'grand' ? 16 : 8) * g;
  let s = '';
  for (const c in lines) {
    const y = lines[c];
    for (let i = 0; i < 5; i++) s += S(`M${8 - i % 2 * 4} ${y - i * g}L${w - 8 + i % 3 * 3} ${y - i * g}`, 'ink', { w: 1.8, a: .8, step: 32 });
    if (c === 'treble') s += S(move(TREBLE, 1.4, 38, y - g), 'ink', { w: 3.8, a: .7, step: 9 }) + S(ell(31, y + 11, 3.5), 'solid', { a: .4, step: 5 });
    else s += S(move(BASS, 1.4, 36, y - 3 * g), 'ink', { w: 4.2, a: .7, step: 9 }) + S(ell(29, y - 3 * g + 1, 4) + ell(60, y - 3 * g - 7, 2) + ell(60, y - 3 * g + 7, 2), 'solid', { a: .3, step: 5 });
  }
  if (clef === 'grand') s += S(`M5 ${4 * g}L5 ${16 * g}`, 'ink', { w: 3 }) + S(`M-3 ${4 * g}Q-16 ${7 * g} -8 ${9 * g}Q-7 ${9.7 * g} -16 ${10 * g}Q-7 ${10.3 * g} -8 ${11 * g}Q-16 ${13 * g} -3 ${16 * g}`, 'ink', { w: 3 });
  const x0 = 98, dx = notes.length > 1 ? (w - 30 - x0) / (notes.length - 1) : 0;
  notes.forEach((n, i) => {
    if (!n) return;
    const c = clef === 'grand' ? (n.m >= 60 ? 'treble' : 'bass') : clef, pos = stepOf(n.m, n.a) - LOW[c], y = lines[c] - pos * g / 2;
    const x = notes.length > 1 ? x0 + dx * i : (w + 50) / 2, ghost = n.state === 'ghost', ink = ghost ? 'rough' : n.state === 'bad' ? 'redp' : 'ink', up = pos < 4;
    let t = '';
    if (n.state === 'lit') t += S(hatch(x - 19, y - 14, 38, 28, 8), 'crayon', { w: 8, a: 1.5 });
    for (let p = -2; p >= pos; p -= 2) t += S(`M${x - 16} ${lines[c] - p * g / 2}L${x + 16} ${lines[c] - p * g / 2}`, ink, { w: 2.2, a: .7 });
    for (let p = 10; p <= pos; p += 2) t += S(`M${x - 16} ${lines[c] - p * g / 2}L${x + 16} ${lines[c] - p * g / 2}`, ink, { w: 2.2, a: .7 });
    const open = n.dur >= 2, solid = !open && !ghost && n.state !== 'bad';
    t += S(ell(x, y, 8.6, 6, -.35, open ? 2 : 1), solid ? 'solid' : ink, { w: open ? 2.6 : 2, a: .6, step: 6 });
    if (!solid && !open) t += S(hatch(x - 6, y - 4, 12, 8, 3), ink, { w: 2, a: .6, step: 6 });
    if (!(n.dur >= 4)) t += S(up ? `M${x + 8} ${y - 2}L${x + 8} ${y - 46}` : `M${x - 8} ${y + 2}L${x - 8} ${y + 46}`, ink, { w: 2.6, a: .7 });
    if (n.dur === .5) t += S(up ? `M${x + 8} ${y - 46}Q${x + 12} ${y - 34} ${x + 19} ${y - 24}` : `M${x - 8} ${y + 46}Q${x - 4} ${y + 34} ${x + 3} ${y + 24}`, ink, { w: 3, a: .6 });
    if (n.dur === 1.5 || n.dur === 3) t += S(ell(x + 16, y - 4, 1.8), 'solid', { a: .3, step: 5 });
    if (isBlack(n.m)) t += n.a === 'f'
      ? S(`M${x - 24} ${y - 20}L${x - 24} ${y + 7}Q${x - 11} ${y - 1} ${x - 15} ${y - 6}Q${x - 19} ${y - 9} ${x - 24} ${y - 2}`, ink, { w: 2.6, a: .5, step: 8 })
      : S(`M${x - 23} ${y - 13}L${x - 23} ${y + 14}M${x - 17} ${y - 15}L${x - 17} ${y + 12}M${x - 28} ${y - 3}L${x - 12} ${y - 7}M${x - 28} ${y + 6}L${x - 12} ${y + 2}`, ink, { w: 2.4, a: .5, step: 9 });
    s += `<g opacity="${n.o ?? 1}">${t}</g>`;
  });
  return `<svg class="${cls}" viewBox="${clef === 'grand' ? -18 : 0} 0 ${w + (clef === 'grand' ? 18 : 0)} ${H}" role="img" aria-label="${label}">${s}</svg>`;
}

const ORD = ['bottom', 'second', 'middle', 'fourth', 'top'], SP = ['bottom', 'second', 'third', 'top'];
function whereIs(m, a, clef) {
  if (clef === 'grand') clef = m >= 60 ? 'treble' : 'bass';
  const p = stepOf(m, a) - LOW[clef];
  if (p < -2) return 'below the ledger lines';
  if (p === -2) return 'on its own little line below the staff';
  if (p === -1) return 'just under the staff';
  if (p === 9) return 'just on top of the staff';
  if (p === 10) return 'on its own little line above the staff';
  if (p > 10) return 'above the ledger lines';
  return p % 2 ? `in the ${SP[(p - 1) / 2]} space` : `on the ${ORD[p / 2]} line`;
}

// Playable keyboard. onKey(midi) is called on every press.
class Keyboard {
  constructor(el, { lo, hi, labels = false, quiet = false, height = 200, onKey: press }) {
    const onKey = press && (m => { buzz(8); press(m); });
    Object.assign(this, { el, lo, hi, height, onKey });
    el.classList.add('kb'); el.classList.toggle('nolabels', !labels); el.classList.toggle('quiet', quiet);
    this.marks = {};
    this.ro = new ResizeObserver(() => el.isConnected ? this.draw() : this.ro.disconnect());
    this.draw(); this.ro.observe(el);
    el.addEventListener('pointerdown', e => {
      const k = e.target.closest('.key'); if (!k || e.button) return;
      onKey?.(+k.dataset.m);
    });
    el.addEventListener('scroll', () => this.window(), { passive: true });
    el.addEventListener('keydown', e => {
      const k = e.target.closest('.key'); if (!k) return;
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { const n = this.key(+k.dataset.m + d); if (n) { k.tabIndex = -1; n.tabIndex = 0; n.focus(); } e.preventDefault(); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey?.(+k.dataset.m); }
    });
  }
  draw() {
    const all = []; for (let m = this.lo; m <= this.hi; m++) all.push(m);
    const whites = all.filter(m => !isBlack(m)), W = this.el.clientWidth - 12;
    if (W < 50 || W === this.W) return;
    const first = !this.W; this.W = W;
    const kw = Math.max(!phone.matches ? 40 : this.el.classList.contains('quiet') ? 20 : 36, Math.min(92, W / whites.length)), h = phone.matches ? Math.round(Math.max(118, Math.min(250, innerHeight * (innerHeight > 790 ? .29 : innerHeight > 500 ? .25 : .34))) * this.height / 200) : this.height, bw = kw * .6, bh = h * .6;
    const key = (m, x, y, w, hh, b) => `<g class="key ${b ? 'b' : 'w'}" data-m="${m}" role="button" tabindex="${m === this.lo ? 0 : -1}" aria-label="${bothNames(m)}${Math.floor(m / 12) - 1}">` +
      S(rect(x, y, w, hh), 'face', { w: 2.6, a: 1.1, step: 17 }) + (b ? S(`M${x + w * .25} ${y + 10}L${x + w * .25} ${y + hh - 22}`, 'rough', { w: 1.6, a: 1 }) : '') +
      (b ? `<text x="${x + w / 2}" y="${y + hh - 27}" font-size="${Math.min(14, kw * .27)}"><tspan>${SHARP[pc(m)]}</tspan><tspan x="${x + w / 2}" dy="16">${FLAT[pc(m)]}</tspan></text>`
         : `<text x="${x + w / 2}" y="${y + hh - 16}" font-size="19">${SHARP[pc(m)]}</text>`) + '</g>';
    this.el.innerHTML = `<svg width="${kw * whites.length + 4}" height="${h + 10}" aria-label="Piano keyboard" role="group">` +
      whites.map((m, i) => key(m, i * kw + 2, 3, kw, h, 0)).join('') +
      all.filter(isBlack).map(m => key(m, (whites.indexOf(m - 1) + 1) * kw - bw / 2 + 2, 3, bw, bh, 1)).join('') + '</svg>';
    for (const m in this.marks) this.key(m)?.classList.add(this.marks[m]);
    this.addStrip(whites, all);
    if (first) this.el.scrollLeft = (this.el.scrollWidth - this.el.clientWidth) / 2;
  }
  addStrip(whites, all) { // a small map of the whole keyboard; drag the red frame to move along it
    this.strip?.remove(); this.strip = null;
    if (this.el.scrollWidth <= this.el.clientWidth + 4) return;
    const s = this.strip = document.createElement('div'), n = whites.length; s.className = 'strip'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<svg viewBox="0 0 ${n * 10} 24" preserveAspectRatio="none">${S(rect(0, 1, n * 10, 22), 'wfill', { w: 1.5, a: .4 })}${S(whites.slice(1).map((_, i) => `M${i * 10 + 10} 1L${i * 10 + 10} 23`).join(''), 'ink', { w: .8, a: .3 })}${S(all.filter(isBlack).map(m => { const x = (whites.indexOf(m - 1) + 1) * 10; return `M${x} 3L${x} 12`; }).join(''), 'ink', { w: 5, a: .3 })}</svg><i></i>`;
    const go = e => { const r = s.getBoundingClientRect(); this.el.scrollLeft = (e.clientX - r.left) / r.width * this.el.scrollWidth - this.el.clientWidth / 2; };
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); go(e); });
    s.addEventListener('pointermove', e => { if (s.hasPointerCapture(e.pointerId)) go(e); });
    this.el.before(s); this.window();
  }
  window() {
    const f = this.strip?.lastChild; if (!f) return;
    f.style.left = this.el.scrollLeft / this.el.scrollWidth * 100 + '%'; f.style.width = this.el.clientWidth / this.el.scrollWidth * 100 + '%';
  }
  key(m) { return this.el.querySelector(`.key[data-m="${m}"]`); }
  mark(m, cls) { this.marks[m] = cls; const k = this.key(m); k?.classList.remove('lit', 'bad'); k?.classList.add(cls); }
  clear() { for (const m in this.marks) this.key(m)?.classList.remove(this.marks[m]); this.marks = {}; }
  show(m) { // scroll a key into view on small screens
    const k = this.key(m); if (!k || this.el.scrollWidth <= this.el.clientWidth) return;
    const a = k.getBoundingClientRect(), b = this.el.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) this.el.scrollLeft += a.left - b.left - b.width / 2;
  }
  tap(m) { const k = this.key(m); if (!k) return; k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 190); }
}
