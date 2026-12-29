// Sketch engine: every path is redrawn three times with fresh jitter, and the page flips between the drawings.
const phone = matchMedia('(max-width:820px),(max-height:500px)'); // same query as phone.css
const NS = 'http://www.w3.org/2000/svg';
const ruler = document.createElementNS(NS, 'path');
const sampled = new Map();

function samplePath(d, step) {
  const id = step + d;
  if (sampled.has(id)) return sampled.get(id);
  const subs = d.split(/(?=M)/).filter(s => s.trim()).map(s => {
    ruler.setAttribute('d', s);
    const len = ruler.getTotalLength(), n = Math.max(2, Math.round(len / step)), out = [];
    for (let i = 0; i <= n; i++) { const p = ruler.getPointAtLength(len * i / n); out.push([p.x, p.y]); }
    return out;
  });
  if (sampled.size > 1500) sampled.clear();
  sampled.set(id, subs);
  return subs;
}

function wobble(d, amp, step) {
  const r = v => Math.round((v + (Math.random() - .5) * 2 * amp) * 10) / 10;
  return samplePath(d, step).map(sub => {
    const p = sub.map(([x, y]) => [r(x), r(y)]);
    let o = 'M' + p[0];
    for (let i = 1; i < p.length - 1; i++) o += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`;
    return o + 'L' + p[p.length - 1];
  }).join('');
}

// Same three drawings, but straight-edged: used for paper so its corners stay square
const paperFill = (x, y, w, h) => [0, 1, 2].map(f => `<path class="f${f} pfill" d="${rect(x, y, w, h).replace(/[\d.]+/g, v => (+v + Math.random() * 2 - 1).toFixed(1))}"/>`).join('');

// S(path, class, {w: stroke width, a: jitter, step: sample spacing, n: pencil passes})
function S(d, cls = 'ink', { w = 2.5, a = 1.1, step = 13, n = 1 } = {}) {
  let out = '';
  for (let f = 0; f < 3; f++) {
    let ds = '';
    for (let k = 0; k < n; k++) ds += wobble(d, a, step);
    out += `<path class="f${f} ${cls}" stroke-width="${w}" d="${ds}"/>`;
  }
  return out;
}

const ell = (cx, cy, rx, ry = rx, rot = 0, turns = 1) => {
  let d = ''; const c = Math.cos(rot), s = Math.sin(rot), n = 20 * turns;
  for (let i = 0; i <= n; i++) {
    const t = i / 20 * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    d += `${i ? 'L' : 'M'}${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`;
  }
  return d;
};
const rect = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
const box = (x, y, w, h, o = 3) => // four strokes that overshoot their corners
  `M${x - o} ${y}L${x + w + o} ${y}M${x + w} ${y - o}L${x + w} ${y + h + o}M${x + w + o} ${y + h}L${x - o} ${y + h}M${x} ${y + h + o}L${x} ${y - o}`;
const move = (d, s, dx, dy) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${(x * s + dx).toFixed(1)} ${(y * s + dy).toFixed(1)}`);
const hatch = (x, y, w, h, gap = 11) => {
  let d = `M${x} ${y + h}`;
  for (let i = x, up = 1; i <= x + w; i += gap, up = !up) d += `L${Math.min(i + (up ? gap : 0), x + w)} ${up ? y : y + h}`;
  return d;
};

// Pencil frames around ordinary HTML elements
function paint(el) {
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h) return;
  let svg = el.querySelector(':scope>.sk');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'sk'); svg.setAttribute('aria-hidden', 'true');
    el.prepend(svg);
  }
  if (el.dataset.sk === 'sheet') {
    if (phone.matches) { // edge to edge on phones, with small peg holes when the tabs are showing
      const c = w / 2, holes = !document.body.classList.contains('focus') && innerHeight > 790;
      svg.innerHTML = paperFill(-3, 2, w + 6, h + 2) + S(`M-5 3L${w + 5} 3M-5 ${h - 1}L${w + 5} ${h - 1}`, 'ink', { step: 36, w: 2.6, a: 1.3 }) +
        (holes ? S(ell(c, 19, 7), 'hole', { step: 7, w: 2 }) + [-1, 1].map(k => S(rect(c + k * w * .27 - 18, 14, 36, 10), 'hole', { step: 7, w: 2 })).join('') : '');
      return;
    }
    const c = w / 2, y = 31, sp = Math.min(150, w * .3), slot = x => rect(x - 24, y - 6, 48, 12);
    svg.innerHTML = `<g transform="rotate(.5 ${c} ${h})">${paperFill(9, 7, w - 14, h - 8)}${S(box(9, 7, w - 14, h - 8), 'ink', { step: 45, w: 1.5 })}</g>` +
      paperFill(3, 3, w - 8, h - 8) + S(box(3, 3, w - 8, h - 8, 5), 'ink', { step: 38, w: 2.6, a: 1.4 }) +
      S(ell(c, y, 9), 'hole', { step: 8, w: 2 }) + S(slot(c - sp), 'hole', { step: 8, w: 2 }) + S(slot(c + sp), 'hole', { step: 8, w: 2 });
  } else {
    svg.innerHTML = paperFill(2, 2, w - 4, h - 4) +
      `<g class="ht">${S(hatch(8, 7, w - 16, h - 14), 'crayon', { w: 9, a: 1.6, step: 24 })}</g>` +
      S(box(2, 2, w - 4, h - 4), 'ink', { step: 24, w: 2.4, a: 1.3 });
  }
}
const frameWatch = new ResizeObserver(es => es.forEach(e => e.target.isConnected ? paint(e.target) : frameWatch.unobserve(e.target)));
const deco = root => root.querySelectorAll('[data-sk]').forEach(el => frameWatch.observe(el));

// Crotchet, drawn over blue-pencil construction lines. look: -1 (left) to 1 (right)
function crotchet(mood = 'idle', look = 0) {
  const rot = -.3, L = [72, 122], Rr = [106, 112], up = mood === 'happy', bad = mood === 'oops', lx = look * 5;
  const eye = ([x, y]) => S(ell(x, y, 13, 16), 'wfill', { w: 2.4, a: .7, step: 9 }) + S(ell(x + lx, y + (mood === 'think' ? -6 : 3), 4.5), 'solid', { w: 2, a: .5, step: 5 });
  const shut = ([x, y]) => S(`M${x - 11} ${y + 4}Q${x} ${y - 12} ${x + 11} ${y + 3}`, 'ink', { w: 3.5, a: .7, step: 8 });
  const cross = ([x, y]) => S(`M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}`, 'ink', { w: 3.5, a: .8, step: 9 });
  const pair = f => f(L) + f(Rr);
  const eyes = up || mood === 'sing' ? pair(shut) : bad ? pair(cross) : `<g class="eo">${pair(eye)}</g><g class="ec">${pair(shut)}</g>`;
  const mouth = up ? S('M76 146Q98 150 118 134Q116 166 96 165Q80 164 76 146Z', 'rfill', { w: 2.6, a: .6, step: 8 })
    : mood === 'sing' ? S(ell(98, 150, 9, 12), 'rfill', { w: 2.6, a: .6, step: 7 })
    : bad ? S('M78 154Q86 144 93 151Q100 158 108 146L116 145', 'ink', { w: 3, a: .8, step: 8 })
    : S('M80 147Q98 160 116 137', 'ink', { w: 3, a: .7, step: 9 });
  const arms = up ? 'M50 146Q24 130 20 98M20 98L10 90M20 98L22 84M140 132Q166 118 170 90M170 90L180 82M170 90L166 76'
    : bad ? 'M50 148Q34 170 38 192M38 192L30 200M38 192L46 201M140 136Q158 160 152 184M152 184L144 193M152 184L161 192'
    : mood === 'sing' ? 'M50 148Q28 150 14 134M14 134L4 136M14 134L12 122M140 134Q162 140 176 124M176 124L187 126M176 124L176 112'
    : 'M50 148Q28 158 32 180M32 180L24 188M32 180L40 189M140 134Q162 128 172 108M172 108L183 104M172 108L170 95';
  const legs = up ? 'M80 172Q62 184 68 204L52 206M112 168Q130 178 126 200L143 200' : 'M82 172L78 216L60 218M110 168L116 214L135 216';
  const flag = bad ? 'M141 46C154 60 160 84 156 112' : 'M141 24C150 48 180 48 168 88';
  return `<svg viewBox="0 0 200 230" class="m-${mood}" role="img" aria-label="Crotchet, a little note with a face">` +
    S(ell(98, 220, 62, 7), 'rough', { w: 2, a: 1.5 }) + '<g class="body">' +
    S(ell(94, 134, 60, 50, rot, 2), 'rough', { w: 1.8, a: 2.6, step: 18 }) + S('M34 154Q92 140 156 112M84 78Q104 130 108 190M141 6L139 196', 'rough', { w: 1.5, a: 1.6 }) +
    S(legs, 'ink', { w: 4 }) + S(arms, 'ink', { w: 4, a: .9 }) +
    S(ell(97, 137, 51, 39, rot), 'yfill', { w: 0, a: 1.5 }) + S(ell(94, 134, 51, 39, rot), 'ink', { w: 3.6, a: 1.3, n: 2 }) +
    S(`M141 120L141 ${bad ? 46 : 24}`, 'ink', { w: 6, a: .9 }) + S(flag, 'ink', { w: 6, a: .9, n: 2 }) + eyes + mouth + '</g></svg>';
}

const starD = (cx, cy, r) => { let d = ''; for (let i = 0; i < 6; i++) { const t = -Math.PI / 2 + i * Math.PI * .8; d += `${i ? 'L' : 'M'}${cx + r * Math.cos(t)} ${cy + r * Math.sin(t)}`; } return d; };
const stars = n => `<svg class="stars" viewBox="0 0 90 30" role="img" aria-label="${n} of 3 stars">` +
  [0, 1, 2].map(i => (i < n ? S(starD(15 + i * 30, 16, 13), 'yfill', { w: 0, a: .5, step: 25 }) + S(ell(15 + i * 30, 16, 6), 'yfill', { w: 0 }) : '') +
    S(starD(15 + i * 30, 16, 13), i < n ? 'ink' : 'rough', { w: 1.6, a: .5, step: 8 })).join('') + '</svg>';

// Flip the drawings "on threes" (8 a second), with an occasional blink
let wiggling = !matchMedia('(prefers-reduced-motion: reduce)').matches, tick = 0;
setInterval(() => {
  if (!wiggling) return;
  const r = document.documentElement; tick++;
  r.dataset.f = tick % 3;
  r.toggleAttribute('data-blink', tick % 34 < 2);
}, 125);
