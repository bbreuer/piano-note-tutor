// Saved progress
const KEY = 'piano-note-tutor';
const fresh = () => ({ notes: {}, lessons: {}, days: [], best: {}, opts: { mode: 'read', clef: 'treble', sharps: false, len: '10' }, labels: true });
let store = fresh();
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), pick = a => a[Math.floor(Math.random() * a.length)];
const n = (...ms) => ms.map(m => ({ m }));
let current = {}, cleanup = [];
const later = (f, ms) => { const t = setTimeout(f, ms); cleanup.push(() => clearTimeout(t)); return t; };

const LESSONS = [
  { t: 'Two black keys: C, D, E', d: 'Find your way around with the black keys.', icon: 'k', clef: 'treble', kb: [60, 83], types: ['find', 'key'], pool: n(60, 62, 64, 72, 74, 76), steps: [
    { h: 'Black keys come in twos and threes', p: 'That pattern repeats all the way up the piano. It is your map. C sits just left of every pair of black keys. Press the lit key.', play: [60] },
    { h: 'D and E finish the set', p: 'D is tucked between the two black keys, and E is just right of them. Play C, D, E.', play: [60, 62, 64] },
    { h: 'It works everywhere', p: 'Find the next pair of black keys and the same three notes are there again, sounding higher.', play: [72, 74, 76] }] },
  { t: 'Three black keys: F, G, A, B', d: 'The other half of the pattern.', icon: 'k', clef: 'treble', kb: [60, 83], types: ['find', 'key'], pool: n(65, 67, 69, 71, 77, 79, 81, 83), steps: [
    { h: 'F starts the group of three', p: 'F sits just left of three black keys. B sits just right of them.', play: [65, 71] },
    { h: 'G and A fill the middle', p: 'Walk up from F: F, G, A, B. After B the alphabet starts over at C.', play: [65, 67, 69, 71] }] },
  { t: 'First notes on the staff', d: 'Middle C up to G, treble clef.', icon: 'r', clef: 'treble', kb: [60, 84], types: ['read', 'letter'], pool: n(60, 62, 64, 65, 67), steps: [
    { h: 'Higher on the staff means higher on the piano', p: 'Middle C hangs below the treble staff on a little line of its own.', play: [60] },
    { h: 'Line, space, line, space', p: 'Each step to the next white key moves up one place on the staff, from a line to a space or a space to a line.', play: [60, 62, 64, 65, 67] },
    { h: 'G is an anchor', p: 'The curl of the treble clef wraps around the G line. When you get lost, count from there.', play: [67] }] },
  { t: 'Treble spaces: F, A, C, E', d: 'Four spaces that spell a word.', icon: 'r', clef: 'treble', kb: [60, 84], types: ['read', 'letter'], pool: n(65, 69, 72, 76), steps: [
    { h: 'The spaces spell FACE', p: 'Read the four spaces from the bottom up.', play: [65, 69, 72, 76] }] },
  { t: 'Treble lines: E, G, B, D, F', d: 'Every Good Boy Does Fine.', icon: 'r', clef: 'treble', kb: [60, 84], types: ['read', 'letter'], pool: n(64, 67, 71, 74, 77), steps: [
    { h: 'Every Good Boy Does Fine', p: 'The first letters name the five lines from the bottom up.', play: [64, 67, 71, 74, 77] }] },
  { t: 'Into the bass clef', d: 'Middle C down to F, left hand.', icon: 'r', clef: 'bass', kb: [36, 60], types: ['read', 'letter'], pool: n(60, 59, 57, 55, 53), steps: [
    { h: 'The bass staff goes lower', p: 'Here middle C sits above the staff. It is the same key as before, seen from the other side.', play: [60] },
    { h: 'Step down to F', p: 'The two dots of the bass clef hug the F line. That is your anchor.', play: [60, 59, 57, 55, 53] }] },
  { t: 'Bass spaces: A, C, E, G', d: 'All Cows Eat Grass.', icon: 'r', clef: 'bass', kb: [36, 60], types: ['read', 'letter'], pool: n(45, 48, 52, 55), steps: [
    { h: 'All Cows Eat Grass', p: 'Four bass spaces, from the bottom up.', play: [45, 48, 52, 55] }] },
  { t: 'Bass lines: G, B, D, F, A', d: 'Good Boys Do Fine Always.', icon: 'r', clef: 'bass', kb: [36, 60], types: ['read', 'letter'], pool: n(43, 47, 50, 53, 57), steps: [
    { h: 'Good Boys Do Fine Always', p: 'Five bass lines, from the bottom up.', play: [43, 47, 50, 53, 57] }] },
  { t: 'Sharps and flats', d: 'What the black keys are called.', icon: 'k', clef: 'treble', kb: [60, 83], types: ['read', 'letter', 'key'], pool: [61, 63, 66, 68, 70].flatMap(m => [{ m, a: 's' }, { m, a: 'f' }]), steps: [
    { h: 'A sharp goes up one key', p: 'F♯ is the very next key to the right of F, which is a black one.', play: [65, 66] },
    { h: 'A flat goes down one key', p: 'B♭ is the very next key to the left of B.', play: [71, { m: 70, a: 'f' }] },
    { h: 'One key, two names', p: 'F♯ and G♭ are the same key. The music picks whichever name fits.', play: [{ m: 66, a: 's' }, { m: 66, a: 'f' }] }] },
  { t: 'Both staves together', d: 'The full grand staff, both hands.', icon: 'r', clef: 'grand', kb: [36, 84], types: ['read', 'letter'], pool: n(43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77), steps: [
    { h: 'Middle C joins them', p: 'Piano music stacks the two staves. Middle C lives in the gap between.', play: [57, 59, 60, 62, 64] }] }
];

const parse = s => s.trim().split(/\s+/).map(x => { const [, l, o, d] = x.match(/([A-G])(\d)(?::([\d.]+))?/); return { m: { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[l] + 12 * (+o + 1), dur: +(d || 1) }; });
const ODE = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2';
const TW = 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 ';
const SONGS = [
  { t: 'Hot Cross Buns', d: 'Three notes: C, D, E', clef: 'treble', s: 'E4 D4 C4:2 E4 D4 C4:2 C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 E4 D4 C4:2' },
  { t: 'Mary Had a Little Lamb', d: 'Four notes, mostly steps', clef: 'treble', s: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4' },
  { t: 'Ode to Joy', d: 'Beethoven, middle C to G', clef: 'treble', s: ODE },
  { t: 'Jingle Bells', d: 'The chorus, with a few jumps', clef: 'treble', s: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 G4 G4 F4 D4 C4:4' },
  { t: 'Twinkle, Twinkle, Little Star', d: 'Reaches up to A', clef: 'treble', s: TW + 'G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 ' + TW },
  { t: 'Ode to Joy, left hand', d: 'The same tune in bass clef', clef: 'bass', s: ODE.replace(/4(?=[ :]|$)/g, '3') }
];

const link = (href, text, go) => `<a class="btn ${go ? 'go' : ''}" data-sk href="${href}">${text}</a>`;
const button = (id, text, go) => `<button type="button" id="${id}" class="btn ${go ? 'go' : ''}" data-sk>${text}</button>`;
const nextLesson = () => { const i = LESSONS.findIndex((_, i) => !(store.lessons[i] >= 2)); return i < 0 ? LESSONS.length - 1 : i; };
const canMidi = () => !!navigator.requestMIDIAccess && (document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('midi') !== false;
const render = html => { main.innerHTML = html; deco(main); };
let inDrill = false;
function setView(v) { // lessons, drills and songs fill the whole screen on phones
  const b = document.body; b.dataset.view = v; b.classList.toggle('focus', ['lesson', 'drill', 'song'].includes(v));
  inDrill = v === 'drill'; main.classList.remove('slidein'); void main.offsetWidth; main.classList.add('slidein'); main.scrollTop = 0; scrollTo(0, 0);
}
// On phones, trim the piano to the part a lesson needs so the keys are as big as possible
function keysFor(cfg) {
  if (!phone.matches || cfg.kb[1] - cfg.kb[0] < 13) return cfg.kb;
  const ms = [...cfg.pool.map(p => p.m), ...(cfg.steps || []).flatMap(s => s.play.map(x => x.m || x))];
  let lo = Math.min(...ms), hi = Math.max(...ms);
  while (![0, 5].includes(pc(lo)) && lo > cfg.kb[0]) lo--;
  while (![0, 4, 11].includes(pc(hi)) && hi < cfg.kb[1]) hi++;
  return [lo, hi];
}
const turnOnSound = () => { if (!soundOn) $('#sound').click(); };

/* ---------- Play ---------- */
function viewPlay() {
  const i = nextLesson(), started = Object.keys(store.lessons).length;
  render(`<div class="hero"><div class="txt"><h1 class="boil">Press a key and watch it get drawn</h1>
    <p>This is Crotchet, your practice buddy. Every note you play lands on the staff, and older ones fade to blue pencil.</p>
    ${link('#lesson-' + (i + 1), `${started ? 'Continue with' : 'Start'} lesson ${i + 1}`, 1)}</div>
    <div id="st"></div><div class="guy" id="guy"></div></div>
    <div id="kb"></div>
    <div class="row under"><label class="check"><input type="checkbox" id="labels" ${store.labels ? 'checked' : ''}> Show note names</label>
    <p class="typing">You can also type a letter, A to G. Hold Shift for a sharp.</p>
    ${canMidi() ? '<button type="button" class="link" id="midi">Connect a MIDI piano</button>' : ''}</div>`);
  let trail = [], calm;
  const draw = () => {
    const k = trail.length, notes = [0, 1, 2, 3, 4].map(i => { const t = trail[k - 5 + i]; return t && (i === 4 ? { ...t, state: 'lit' } : { ...t, state: 'ghost', o: .35 + i * .18 }); });
    $('#st').innerHTML = staffSVG({ clef: 'grand', notes, w: 350, label: k ? `Staff showing ${nameOf(trail[k - 1].m)}` : 'Empty grand staff' });
  };
  const mood = (m, l) => $('#guy').innerHTML = crotchet(m, l);
  draw(); mood('idle');
  const kb = new Keyboard($('#kb'), { lo: 48, hi: 84, labels: store.labels, onKey: m => current.note(m) });
  current = { ref: 60, note(m) {
    playNote(m); kb.show(m); kb.tap(m); this.ref = m; trail = [...trail, { m }].slice(-5); draw(); mood('sing');
    clearTimeout(calm); calm = later(() => mood('idle', Math.max(-1, Math.min(1, (m - 66) / 12))), 600);
  } };
  $('#labels').onchange = e => { store.labels = e.target.checked; save(); $('#kb').classList.toggle('nolabels', !store.labels); };
  if ($('#midi')) $('#midi').onclick = connectMidi;
}

let midiReady = false;
async function connectMidi() {
  const b = $('#midi');
  const hook = acc => { let c = 0; acc.inputs.forEach(i => { c++; i.onmidimessage = e => { if ((e.data[0] & 0xf0) === 0x90 && e.data[2]) current.note?.(e.data[1]); }; }); return c; };
  try {
    const acc = await navigator.requestMIDIAccess(), c = hook(acc);
    if (!midiReady) { midiReady = true; acc.onstatechange = () => hook(acc); }
    b.textContent = c ? 'MIDI piano connected' : 'No piano found. Plug it in and it will connect.';
  } catch { b.textContent = 'The browser blocked MIDI. Allow it in site settings, then try again.'; }
}

/* ---------- Learn ---------- */
const miniKeys = blacks => { let s = ''; const c = blacks === 3 ? 4 : 3, w = 90 / c; for (let i = 0; i < c; i++) s += S(rect(5 + i * w, 6, w, 66), i ? 'wfill' : 'yfill', { w: 2.2 }) + (i ? '' : S(rect(5, 6, w, 66), 'ink', { w: 2.2 })); for (let i = 1; i < c; i++) s += S(rect(5 + i * w - w * .28, 6, w * .56, 38), 'solid', { w: 2 }); return `<svg viewBox="0 0 100 80" aria-hidden="true">${s}</svg>`; };
function viewLearn() {
  render(`<div class="stack"><div><h1 class="boil">Learn the notes</h1><p style="margin-top:10px">Each lesson is a short demo and ten questions. Take them in order, or jump to what you need.</p></div>
    <ol class="list">${LESSONS.map((l, i) => `<li><a data-sk class="${i === nextLesson() ? 'go' : ''}" href="#lesson-${i + 1}">${l.icon === 'k' ? miniKeys(i === 0 ? 2 : 3) : staffSVG({ clef: l.clef, notes: l.pool.slice(0, 3), w: 220, cls: '', label: '' })}
    <div><b>${i + 1}. ${l.t}</b><span>${l.d}</span>${stars(store.lessons[i] || 0)}</div></a></li>`).join('')}</ol></div>`);
}

function viewLesson(i) {
  const L = LESSONS[i], range = keysFor(L); let step = 0;
  const show = () => {
    const s = L.steps[step], seq = s.play.map(x => typeof x === 'number' ? { m: x } : x); let at = 0;
    render(`<div class="top"><h1>${L.t}</h1><a class="link" href="#learn">All lessons</a></div>
      <div class="stage"><div class="prompt"><div id="st" style="width:100%"></div></div>
      <div class="side" style="grid-template-columns:1fr"><div class="guy" id="guy"></div></div></div>
      <div class="stack" style="gap:8px;margin-bottom:8px"><h2 aria-live="polite">${s.h}</h2><p>${s.p}</p></div><div id="kb"></div>
      <div class="row steps" style="margin-top:6px">${step ? button('back', 'Back') : ''}${button('next', step < L.steps.length - 1 ? 'Next' : 'Start the ten questions')}<button type="button" class="link" id="skip">Skip to the questions</button></div>`);
    const kb = new Keyboard($('#kb'), { lo: range[0], hi: range[1], labels: true, onKey: m => current.note(m) });
    const draw = mood => {
      $('#st').innerHTML = staffSVG({ clef: L.clef, notes: seq.map((q, j) => ({ ...q, state: j === at ? 'lit' : j > at ? 'ghost' : '' })), w: 380, label: seq.map(q => nameOf(q.m, q.a)).join(', ') });
      $('#guy').innerHTML = crotchet(mood); kb.clear(); if (seq[at]) { kb.mark(seq[at].m, 'lit'); kb.show(seq[at].m); }
    };
    draw('idle');
    current = { get target() { return seq[at]?.m; }, ref: seq[0].m, note(m) {
      playNote(m); kb.tap(m);
      if (seq[at] && m === seq[at].m) { at++; draw(at === seq.length ? 'happy' : 'sing'); if (at === seq.length) $('#next').classList.add('go'); }
    } };
    $('#next').onclick = () => { if (++step < L.steps.length) show(); else drillLesson(i); };
    if ($('#back')) $('#back').onclick = () => { step--; show(); };
    $('#skip').onclick = () => drillLesson(i);
  };
  show();
}
const drillLesson = i => drill({ ...LESSONS[i], len: 10, lesson: i, again: () => drillLesson(i) });

/* ---------- Practice ---------- */
const MODES = { read: ['Read it', 'See a note, press its key'], letter: ['Name the note', 'See a note, pick its letter'], key: ['Name the key', 'See a key, pick its letter'], find: ['Find the key', 'See a letter, press its key'], ear: ['Hear it', 'Listen, then find the key'] };
const CLEFS = { treble: 'Treble clef', bass: 'Bass clef', grand: 'Both' };
const LENS = { 10: '10 questions', 60: '60-second dash', inf: 'Until I stop' };
function poolFor({ mode, clef, sharps }) {
  const [lo, hi] = mode === 'ear' ? [60, 72] : mode === 'key' || mode === 'find' ? [60, 83] : { treble: [60, 81], bass: [40, 60], grand: [40, 81] }[clef];
  const p = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) p.push({ m }); else if (sharps) p.push({ m, a: 's' }, { m, a: 'f' });
  return p;
}
function viewPractice() {
  const o = store.opts, set = (name, legend, opts) => `<fieldset id="f-${name}"><legend>${legend}</legend><div class="opts">${Object.entries(opts).map(([v, t]) =>
    `<label class="opt" data-sk><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${o[name] === v ? 'checked' : ''}>${Array.isArray(t) ? `${t[0]}<small>${t[1]}</small>` : t}</label>`).join('')}</div></fieldset>`;
  render(`<div class="stack" style="gap:30px"><div><h1 class="boil">Set up a practice round</h1><p style="margin-top:10px">Notes you miss come back more often.</p></div>
    ${set('mode', 'What to practice', MODES)}${set('clef', 'Which staff', CLEFS)}${set('len', 'How long', LENS)}
    <label class="check"><input type="checkbox" id="sharps" ${o.sharps ? 'checked' : ''}> Include sharps and flats</label>
    <div class="row begin">${button('start', 'Start practice', 1)}<p id="best"></p></div></div>`);
  const sync = () => {
    $('#f-clef').hidden = !['read', 'letter'].includes(o.mode);
    const b = store.best[bestKey(o)]; $('#best').textContent = o.len === '60' ? (b ? `Your best dash with these settings: ${b}` : 'No dash score with these settings yet.') : '';
  };
  main.oninput = e => { if (e.target.type === 'radio') o[e.target.name] = e.target.value; else if (e.target.id === 'sharps') o.sharps = e.target.checked; else return; save(); sync(); };
  sync();
  $('#start').onclick = () => practice({ ...o });
}
const bestKey = o => [o.mode, ['read', 'letter'].includes(o.mode) ? o.clef : '', o.sharps ? 's' : ''].join('-');
function practice(o, pool) {
  const clef = ['read', 'letter'].includes(o.mode) ? o.clef : 'treble';
  drill({ t: MODES[o.mode][0], clef, kb: o.mode === 'ear' ? [60, 72] : o.mode === 'key' || o.mode === 'find' ? [60, 83] : { treble: [60, 84], bass: [36, 60], grand: [36, 84] }[clef],
    types: [o.mode], pool: pool || poolFor(o), len: o.len === '10' ? 10 : Infinity, time: o.len === '60' ? 60 : 0, best: o.len === '60' && !pool ? bestKey(o) : null, again: () => practice(o, pool) });
}

/* ---------- The question engine ---------- */
const statId = (type, q) => type === 'read' || type === 'letter' ? 'r' + q.m + (q.a || '') : (type === 'ear' ? 'e' : 'k') + pc(q.m);
function drill(cfg) {
  cleanup.forEach(f => f()); cleanup = []; cfg = { ...cfg, kb: keysFor(cfg) }; setView('drill');
  try { if (!history.state?.drill) history.pushState({ drill: true }, ''); } catch {} // so the phone's back gesture leaves the drill
  const log = [], missed = new Map(); let q, type, tries, last, kb, layout = '', locked = false, left = cfg.time, over = false;
  render(`<div class="top"><h1>${cfg.t}</h1><div class="cells" id="cells"></div><button type="button" class="link" id="stop">${cfg.len === Infinity ? 'Stop' : 'Quit'}</button></div>
    <div class="stage"><div class="prompt" id="prompt"></div><div class="side"><div class="guy" id="guy"></div><div class="bubble" data-sk><span id="say" aria-live="polite"></span></div></div></div><div id="answer"></div>`);
  const say = (t, mood) => { $('#say').textContent = t; $('#guy').innerHTML = crotchet(mood); };
  const score = () => log.filter(Boolean).length;
  const cells = () => { // a strip of film frames, one per question
    $('#cells').innerHTML = cfg.time ? `<span class="time" role="timer">${left}s, ${score()} right</span>` : cfg.len === Infinity ? `<span class="time">${score()} of ${log.length} right</span>` :
      `<svg viewBox="0 0 ${cfg.len * 46} 40" role="img" aria-label="Question ${Math.min(log.length + 1, cfg.len)} of ${cfg.len}">${Array.from({ length: cfg.len }, (_, i) => {
        const x = i * 46 + 2; return (i in log ? S(hatch(x + 6, 8, 28, 24, 7), log[i] ? 'crayon' : 'redp', { w: log[i] ? 7 : 2, a: 1 }) : '') + S(rect(x, 3, 40, 34), i > log.length ? 'rough' : 'ink', { w: i === log.length ? 3.4 : 1.8, a: 1 }); }).join('')}</svg>`;
  };
  const choose = () => {
    type = pick(cfg.types);
    const w = cfg.pool.map(p => { const s = store.notes[statId(type, p)]; return last && p.m === last.m && cfg.pool.length > 1 ? 0 : 1 + (s ? (5 - s.s) * 1.2 : 3); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    return cfg.pool[w[i] ? i : w.findIndex(Boolean)];
  };
  const byLetter = () => type === 'letter' || type === 'key';
  const label = () => nameOf(q.m, q.a);
  function ask() {
    q = choose(); last = q; tries = 0; locked = false;
    const P = $('#prompt'), A = $('#answer');
    if (layout !== type) {
      layout = type; kb = null; A.className = ''; P.innerHTML = ''; A.innerHTML = '<div id="kb"></div>';
      if (byLetter()) {
        const sharps = cfg.pool.some(p => p.a), set = sharps ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, 2, 4, 5, 7, 9, 11];
        A.innerHTML = `<div class="letters ${sharps ? 'twelve' : ''}">${set.map(p => `<button type="button" data-sk data-p="${p}">${sharps && isBlack(p) ? bothNames(p) : SHARP[p]}</button>`).join('')}</div>`;
        deco(A); $$('[data-p]', A).forEach(b => b.onclick = () => answer(+b.dataset.p, true));
      }
      if (type === 'key') P.innerHTML = '<div id="kb" style="width:100%"></div>';
      if (type !== 'letter') kb = new Keyboard($('#kb'), { lo: cfg.kb[0], hi: cfg.kb[1], quiet: type === 'key', height: type === 'key' ? 170 : 200, onKey: m => current.note(m) });
      if (type === 'ear') { P.innerHTML = `<p>First you hear C, then the mystery note.</p>${button('replay', 'Hear it again', 1)}`; deco(P); $('#replay').onclick = () => { turnOnSound(); hear(); }; }
    }
    kb?.clear(); $$('.on,.no', A).forEach(b => b.classList.remove('on', 'no'));
    if (type === 'read' || type === 'letter') P.innerHTML = staffSVG({ clef: cfg.clef, notes: [{ ...q }], w: cfg.clef === 'grand' ? 360 : 300, label: 'A note on the ' + (cfg.clef === 'grand' ? 'grand' : cfg.clef) + ' staff' });
    if (type === 'find') P.innerHTML = `<div class="big boil">${label()}</div>`;
    if (type === 'key') { kb.mark(q.m, 'lit'); kb.show(q.m); }
    if (type === 'ear') hear();
    say({ read: 'Which key plays this note?', letter: 'What is this note called?', key: 'What is the yellow key called?', find: `Press any ${label()}.`, ear: 'Which key was that?' }[type], 'think');
    cells();
  }
  const hear = () => { hush(); playNote(60, 1); playNote(q.m, 1.6, .9); if (!soundOn) say('Sound is off. Tap Hear it again to turn it on.', 'think'); };

  function answer(v, letter) {
    if (locked || over) return;
    const anyOctave = letter || type === 'find' || byLetter(), ok = anyOctave ? pc(v) === pc(q.m) : v === q.m;
    if (letter) { if (ok) playNote(q.m); const b = $(`[data-p="${pc(v)}"]`); b?.classList.add(ok ? 'on' : 'no'); }
    else { playNote(v); kb?.tap(v); kb?.mark(v, ok ? 'lit' : 'bad'); }
    if (!ok) buzz([25, 40, 25]);
    if (ok) {
      locked = true;
      const good = tries === 0, id = statId(type, q), s = store.notes[id] ||= { n: 0, s: 0 };
      s.n++; s.s = good ? Math.min(5, s.s + 1) : Math.max(0, s.s - 2);
      const day = new Date().toLocaleDateString('en-CA'); if (!store.days.includes(day)) store.days.push(day);
      save(); log.push(good); if (!good) missed.set(id, { q, type });
      const place = type === 'read' || type === 'letter' ? `, ${whereIs(q.m, q.a, cfg.clef)}` : '';
      say(good ? `${pick(['Yes!', 'Got it!', 'Nice!', 'Right!'])} ${label()}${place}.` : `That's it. ${label()}${place}.`, good ? 'happy' : 'idle'); cells();
      if (type === 'read' || type === 'letter') $('#prompt').innerHTML = staffSVG({ clef: cfg.clef, notes: [{ ...q, state: 'lit' }], w: cfg.clef === 'grand' ? 360 : 300, label: label() });
      later(() => log.length >= cfg.len ? finish() : ask(), cfg.time ? 380 : good ? 1000 : 1700);
    } else {
      tries++;
      const got = bothNames(v), dist = stepOf(q.m, q.a) - stepOf(v);
      if (tries >= 2) { // show the answer, and ask for it once
        if (byLetter()) $(`[data-p="${pc(q.m)}"]`)?.classList.add('on'); else if (kb) { const t = type === 'find' ? 60 + pc(q.m) : q.m; kb.mark(t, 'lit'); kb.show(t); }
        say(`It's ${label()}${type === 'read' || type === 'letter' ? ', ' + whereIs(q.m, q.a, cfg.clef) : ''}. Press the yellow one.`, 'oops');
      } else if (!anyOctave && pc(v) === pc(q.m)) say(`Right letter, wrong octave. Look for the ${label()} further ${q.m > v ? 'right' : 'left'}.`, 'oops');
      else if (type === 'read' || type === 'ear') say(`That was ${got}. ${type === 'ear' ? 'The mystery note' : 'This one'} is ${dist && Math.abs(dist) < 8 && type === 'read' ? `${Math.abs(dist)} step${Math.abs(dist) > 1 ? 's' : ''} ` : ''}${q.m > v ? 'higher' : 'lower'}.`, 'oops');
      else if (type === 'letter') say(`Not ${got}. ${cfg.clef === 'grand' && q.m < 60 || cfg.clef === 'bass' ? 'The bass clef dots hug the F line.' : 'The treble clef curls around the G line.'} Count from there.`, 'oops');
      else say(`Not ${got}. C is just left of two black keys, and F is just left of three.`, 'oops');
    }
  }
  current = {
    note(m) { if (type === 'key') return; answer(m, type === 'letter'); },
    letter(p) { if (type === 'find' || isBlack(p) && byLetter() && !cfg.pool.some(x => x.a)) return; if (byLetter()) answer(p, true); else answer(near(p, pc(q.m) === p ? q.m : (cfg.kb[0] + cfg.kb[1]) / 2)); }
  };
  if (cfg.time) { const t = setInterval(() => { left--; cells(); if (left <= 0) finish(); }, 1000); cleanup.push(() => clearInterval(t)); }

  function finish() {
    over = true; setView('result'); cleanup.forEach(f => f()); cleanup = []; current = {};
    const right = score(), total = log.length; if (!total) return void (cfg.lesson != null ? location.hash = 'learn' : route());
    const pct = right / total, st = pct >= .9 ? 3 : pct >= .7 ? 2 : pct >= .4 ? 1 : 0;
    let note = pct >= .9 ? 'These notes are yours.' : pct >= .7 ? 'Solid. One more round would lock it in.' : 'These are still new. Another round will help.';
    if (cfg.lesson != null) { store.lessons[cfg.lesson] = Math.max(store.lessons[cfg.lesson] || 0, st); save(); }
    if (cfg.best) { const b = store.best[cfg.best] || 0; if (right > b) { store.best[cfg.best] = right; save(); note = b ? `New best! You beat your old score of ${b}.` : 'That sets your first dash score.'; } else note = `Your best is ${b}.`; }
    const miss = [...missed.values()], more = cfg.lesson != null && cfg.lesson < LESSONS.length - 1;
    render(`<div class="result"><div class="guy">${crotchet(pct >= .7 ? 'happy' : 'idle')}</div><div class="stack"><h1 class="boil">${right} of ${total} right first try</h1>${stars(st)}<p>${note}</p>
      ${miss.length ? `<p>Worth another look: ${[...new Set(miss.map(x => nameOf(x.q.m, x.q.a) + (x.type === 'read' || x.type === 'letter' ? ` (${whereIs(x.q.m, x.q.a, cfg.clef)})` : '')))].join(', ')}.</p>` : ''}
      <div class="row">${more ? link('#lesson-' + (cfg.lesson + 2), 'Next lesson', st >= 2) : ''}${button('again', 'Go again', !more || st < 2)}${miss.length > 1 ? button('misses', 'Practice just the misses') : ''}<a class="link" href="#progress">See progress</a></div></div></div>`);
    $('#again').onclick = cfg.again;
    if ($('#misses')) $('#misses').onclick = () => { const redo = () => drill({ ...cfg, types: [...new Set(miss.map(x => x.type))], pool: miss.map(x => x.q), lesson: null, best: null, time: 0, len: 10, again: redo }); redo(); };
    main.focus({ preventScroll: true }); scrollTo(0, 0);
  }
  $('#stop').onclick = () => cfg.len === Infinity ? finish() : cfg.lesson == null ? route() : location.hash = 'learn';
  ask();
}

/* ---------- Songs ---------- */
function viewSongs() {
  render(`<div class="stack"><div><h1 class="boil">Play a song</h1><p style="margin-top:10px">Each song waits for the right note, so take all the time you need.</p></div>
    <ul class="list">${SONGS.map((s, i) => `<li><a data-sk href="#song-${i + 1}">${staffSVG({ clef: s.clef, notes: parse(s.s).slice(0, 4), w: 250, cls: '', label: '' })}<div><b>${s.t}</b><span>${s.d}</span></div></a></li>`).join('')}</ul></div>`);
}
function viewSong(i) {
  const song = SONGS[i], notes = parse(song.s), bass = song.clef === 'bass'; let at = 0, slips = 0, timers = [], calm;
  render(`<div class="top"><h1>${song.t}</h1><a class="link" href="#songs">All songs</a></div><div id="st" style="margin:10px 0"></div>
    <div class="side" style="grid-template-columns:110px minmax(0,1fr);align-items:center;max-width:620px"><div class="guy" id="guy"></div><div class="bubble" data-sk><span id="say" aria-live="polite"></span></div></div>
    <div id="kb"></div><div class="row under"><div class="row">${button('listen', 'Listen')}${button('restart', 'Start over')}</div><label class="check"><input type="checkbox" id="help"> Light up the next key</label></div>`);
  const kb = new Keyboard($('#kb'), { lo: bass ? 48 : 60, hi: bass ? 60 : 72, onKey: m => current.note(m) });
  const say = (t, m) => { $('#say').textContent = t; $('#guy').innerHTML = crotchet(m); };
  const draw = pos => {
    const per = innerWidth < 700 ? 5 : 10, a = Math.floor(Math.min(pos, notes.length - 1) / per) * per;
    const page = Array.from({ length: per }, (_, k) => notes[a + k] && { ...notes[a + k], state: a + k === pos ? 'lit' : a + k < pos ? 'ghost' : '' });
    $('#st').innerHTML = staffSVG({ clef: song.clef, notes: page, w: per === 5 ? 380 : 860, cls: 'songstaff', label: 'Song notes' });
    kb.clear(); if ($('#help').checked && notes[pos]) { kb.mark(notes[pos].m, 'lit'); kb.show(notes[pos].m); }
  };
  const stopListening = () => { if (!timers.length) return; timers.forEach(clearTimeout); timers = []; hush(); $('#listen').lastChild.textContent = 'Listen'; draw(at); say(at < notes.length ? 'Your turn. Play the yellow note.' : 'Start over to play it again.', 'idle'); };
  const reset = () => { at = 0; slips = 0; draw(0); say('Play the yellow note to begin.', 'idle'); };
  $('#restart').onclick = () => { stopListening(); reset(); };
  $('#help').onchange = () => draw(at);
  $('#listen').onclick = () => {
    if (timers.length) return stopListening();
    turnOnSound(); let t = 0; $('#listen').lastChild.textContent = 'Stop'; say('Listen first.', 'sing');
    notes.forEach((x, k) => { timers.push(later(() => { draw(k); playNote(x.m, Math.max(.6, x.dur * .6)); kb.tap(x.m); }, t)); t += x.dur * 480; });
    timers.push(later(() => stopListening, t));
  };
  current = { get target() { return notes[at]?.m; }, get ref() { return notes[Math.min(at, notes.length - 1)].m; }, note(m) {
    if (timers.length) stopListening();
    playNote(m); kb.tap(m); clearTimeout(calm);
    if (at >= notes.length) return;
    if (m !== notes[at].m) { slips++; buzz([25, 40, 25]); kb.mark(m, 'bad'); say(`That was ${bothNames(m)}. The yellow note is ${m < notes[at].m ? 'higher' : 'lower'}.`, 'oops'); return; }
    at++; draw(at);
    if (at === notes.length) say(slips ? `You played the whole song, with ${slips} slip${slips > 1 ? 's' : ''}. Start over to try for a clean run.` : 'A clean run, start to finish!', 'happy');
    else { say(`${nameOf(m)}. ${notes.length - at} to go.`, 'sing'); calm = later(() => $('#guy').innerHTML = crotchet('idle'), 500); }
  } };
  reset();
}

/* ---------- Progress ---------- */
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (document.body.dataset.view === 'progress') viewProgress(); });
function installHelp() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return '';
  if (installer) return `<div class="row"><p>Keep Crotchet on your home screen. It works offline too.</p>${button('install', 'Install the app')}</div>`;
  return /iPhone|iPad/.test(navigator.userAgent) && self === top ? '<p>Keep Crotchet on your home screen: tap Share in Safari, then Add to Home Screen. It works offline too.</p>' : '';
}
const level = s => !s ? 0 : s.s >= 4 ? 3 : s.s >= 2 ? 2 : 1;
function viewProgress() {
  const reading = Object.entries(store.notes).filter(([k]) => k[0] === 'r').map(([k, s]) => ({ m: parseInt(k.slice(1)), a: k.match(/[sf]$/)?.[0], s }));
  const weak = reading.filter(x => level(x.s) < 3).sort((a, b) => a.s.s - b.s.s).slice(0, 6), solid = Object.values(store.notes).filter(s => level(s) === 3).length;
  const done = Object.values(store.lessons).filter(x => x >= 2).length, d = store.days.length;
  render(`<div class="stack" style="gap:28px"><div><h1 class="boil">${solid ? `${solid} thing${solid > 1 ? 's' : ''} you know by heart` : Object.keys(store.notes).length ? 'Your keyboard is coloring in' : 'Your keyboard is ready to color in'}</h1>
    <p style="margin-top:10px">${done} of ${LESSONS.length} lessons passed. ${d ? `Practiced on ${d} day${d > 1 ? 's' : ''}.` : 'Answer some questions and the keys below will fill with color.'}</p></div>
    <div class="keyrow"><span><i style="background:var(--yel)"></i>Solid</span><span><i style="background:#a9dcf8"></i>Getting there</span><span><i style="background:#f7a398"></i>Shaky</span><span><i style="background:#fff"></i>Not tried</span></div>
    <div><h2>Reading notes on the staff</h2><div id="k1"></div></div>
    ${weak.length ? `<div class="row">${button('weak', `Practice ${weak.map(x => nameOf(x.m, x.a)).filter((x, i, a) => a.indexOf(x) === i).join(', ')}`, 1)}<p>Your least certain notes right now.</p></div>` : link('#practice', 'Start practice', 1)}
    <div class="two"><div><h2>Knowing the keys</h2><div id="k2"></div></div><div><h2>Hearing notes</h2><div id="k3"></div></div></div>
    ${installHelp()}
    <div class="row" id="wipe"><button type="button" class="link" id="reset">Erase all progress</button></div></div>`);
  const k1 = new Keyboard($('#k1'), { lo: 36, hi: 84, labels: true, onKey: m => { playNote(m); k1.tap(m); } });
  for (let m = 36; m <= 84; m++) { const ls = ['', 's', 'f'].map(a => level(store.notes['r' + m + a])).filter(Boolean); if (ls.length) k1.mark(m, 'l' + Math.min(...ls)); }
  ['k', 'e'].forEach((g, i) => { const k = new Keyboard($('#k' + (i + 2)), { lo: 60, hi: 71, labels: true, height: 150, onKey: m => { playNote(m); k.tap(m); } }); for (let p = 0; p < 12; p++) { const l = level(store.notes[g + p]); if (l) k.mark(60 + p, 'l' + l); } });
  current = { ref: 60, note: m => { playNote(m); k1.tap(m); } };
  if ($('#weak')) $('#weak').onclick = () => { const p = weak.map(({ m, a }) => ({ m, a })), clef = p.every(x => x.m >= 60) ? 'treble' : p.every(x => x.m <= 60) ? 'bass' : 'grand'; practice({ mode: 'read', clef, len: '10' }, p); };
  if ($('#install')) $('#install').onclick = async () => { installer.prompt(); await installer.userChoice; installer = null; viewProgress(); };
  $('#reset').onclick = () => {
    $('#wipe').innerHTML = `<p>Erase every star, score and note? This can't be undone.</p>${button('yes', 'Erase')}${button('no', 'Keep it')}`; deco($('#wipe'));
    $('#yes').onclick = () => { store = fresh(); save(); viewProgress(); }; $('#no').onclick = viewProgress; $('#no').focus();
  };
}

/* ---------- Routing and input ---------- */
const near = (p, ref) => { let m = p + 12 * Math.round((ref - p) / 12); return m; };
function route() {
  cleanup.forEach(f => f()); cleanup = []; current = {}; main.oninput = null;
  const [v, id] = location.hash.slice(1).split('-'), i = id - 1;
  setView(v === 'lesson' && LESSONS[i] || v === 'song' && SONGS[i] || ['learn', 'practice', 'songs', 'progress'].includes(v) ? v : 'play');
  if (v === 'lesson' && LESSONS[i]) viewLesson(i); else if (v === 'song' && SONGS[i]) viewSong(i);
  else ({ learn: viewLearn, practice: viewPractice, songs: viewSongs, progress: viewProgress }[v] || viewPlay)();
  const tab = { lesson: 'learn', song: 'songs' }[v] || v || 'play';
  $$('nav a').forEach(a => { const on = a.hash === '#' + tab; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
}
addEventListener('popstate', () => setTimeout(() => { if (inDrill && !history.state?.drill) route(); }));
addEventListener('hashchange', () => { route(); main.focus({ preventScroll: true }); });
$$('nav a').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) route(); }));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[a-g]$/i.test(e.key)) return;
  const p = ({ c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[e.key.toLowerCase()] + (e.shiftKey ? 1 : 0)) % 12;
  if (current.letter) return current.letter(p);
  current.note?.(current.target != null && pc(current.target) === p ? current.target : near(p, current.ref ?? 60));
});
const syncTools = () => {
  $('#wiggle').textContent = wiggling ? 'Wiggle on' : 'Wiggle off'; $('#wiggle').setAttribute('aria-pressed', wiggling);
  $('#sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('#sound').setAttribute('aria-pressed', soundOn);
};
$('#wiggle').onclick = () => { wiggling = !wiggling; store.wiggle = wiggling; save(); syncTools(); };
$('#sound').onclick = () => { soundOn = !soundOn; store.sound = soundOn; if (!soundOn) hush(); save(); syncTools(); };
if (typeof store.wiggle === 'boolean') wiggling = store.wiggle;
if (typeof store.sound === 'boolean') soundOn = store.sound;
syncTools();
const ICONS = [
  S(rect(3, 4, 30, 26), 'wfill', { w: 2.2, a: .6 }) + S('M13 17L13 30M23 17L23 30', 'ink', { w: 2, a: .4 }) + S('M13 5L13 16M23 5L23 16', 'ink', { w: 6, a: .3 }),
  S('M5 7Q13 3 18 8Q24 3 31 7L31 28Q24 24 18 29Q12 24 5 28Z', 'wfill', { w: 2.2, a: .5, step: 7 }) + S('M18 9L18 28', 'ink', { w: 2, a: .4 }),
  S(ell(18, 18, 13), 'wfill', { w: 2.2, a: .6, step: 8 }) + S(ell(18, 18, 7), 'ink', { w: 2, a: .4, step: 6 }) + S(ell(18, 18, 2), 'solid', { a: .2, step: 4 }),
  S(ell(9, 27, 5, 3.6, -.3) + ell(26, 24, 5, 3.6, -.3), 'solid', { a: .4, step: 5 }) + S('M13 26L13 7L30 4L30 23', 'ink', { w: 3, a: .5, step: 9 }),
  S('M18 3L22 13L33 14L25 21L28 32L18 26L8 32L11 21L3 14L14 13Z', 'wfill', { w: 2.2, a: .4, step: 5 })];
$$('nav a').forEach((a, i) => { a.dataset.sk = ''; a.insertAdjacentHTML('afterbegin', `<svg class="ico" viewBox="0 0 36 34" aria-hidden="true">${ICONS[i]}</svg>`); });
deco(document);
phone.addEventListener('change', () => { paint($('.sheet')); });
if ('serviceWorker' in navigator && /^http/.test(location.protocol) && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
route();
