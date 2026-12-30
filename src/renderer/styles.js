// Lista identów. Nowy ident = nowy obiekt w tablicy (id, name, desc, color, texture, fast, draw, light).
// Czas: każdy styl trwa 2.5 s; ~1.5-1.98 s to trzymanie napisu (wydłużane przez "Długość").
(() => {
'use strict';
const { clamp, mix, ss, outExpo, inExpo, spring, rnd, Tr, Sc, RX, RY, RZ, chain, lerp3 } = window.IDENT_MATH;
const TX = 2.10, TAU = Math.PI * 2;
const peak = (t, at, w) => Math.exp(-(((t - at) / w) ** 2));
const hit = (t, at, fall) => t < at - .07 ? 0 : t < at ? Math.exp(-(at - t) * 45) : Math.exp(-(t - at) * fall);

// Mały napis nad / pod nickiem
function subtitle(E, G, t, at, op = 1, mode = 0) {
  if (!E.sub.g.length) return; const below = E.cfg.subPos === 'below';
  const y = below ? -E.big.cap / 2 - E.big.size * .30 - E.sub.cap * .6 : E.big.cap / 2 + E.big.size * .10 + E.sub.cap * .75;
  const x0 = E.style.subCenter ? 0 : below ? E.TW / 2 - E.sub.tw / 2 - E.TW * .02 : -E.TW / 2 + E.sub.tw / 2 + E.TW * .03;
  E.sub.g.forEach((g, i) => {
    const p = (t - at - i * .026) / .36, e = outExpo(p), k = 1 - e;
    const off = mode === 0 ? Tr(k * (90 + i * 9), 0, k * 160) : mode === 1 ? Tr(0, k * -46, 0) : Tr(0, 0, 0);
    E.glyph(g, chain(G, Tr(x0 + g.x, g.y + y), off), { op: ss(0, .5, p) * op, small: true });
  });
}
const byDist = E => [...E.big.g.keys()].sort((a, b) => Math.abs(E.big.g[b].x) - Math.abs(E.big.g[a].x));
// Kamera: delikatny obrót całości
const cam = (t, t0, a) => { const e = outExpo((t - t0) / .75), x = t - t0, s = 1 + .035 * x; return chain(Tr(0, -4, 0), RZ(mix(a.z0 ?? 0, a.z ?? .04, e) - .010 * x), RY(mix(a.y0 ?? 0, a.y ?? .25, e) - (a.dy ?? .25) * x), RX(mix(a.x0 ?? 0, a.x ?? -.05, e)), Sc(s)); };
const squeeze = t => { const o = ss(TX - .12, TX, t), c = inExpo((t - TX) / .17), z = ss(TX + .15, TX + .27, t), s = 1 + .03 * o; return Sc(s * (1 + c * .75) * (1 - z * .995), s * Math.max(.012, 1 - c)); };

const shards = [...Array(9)].map((_, i) => ({ a: i / 9 * TAU + rnd(i) * .5, d: 230 + rnd(i + 20) * 230, h: 46 + rnd(i + 40) * 62, w: 15 + rnd(i + 60) * 17, sp: (rnd(i + 80) - .5) * 5, fill: i % 3 !== 1, c: ['white', 'ice', 'white', 'main', 'white', 'deep'][i % 6], z: (rnd(i + 90) - .5) * 500 }));
const dust = [...Array(70)].map((_, i) => ({ a: rnd(i + 200) * TAU, d: 160 + rnd(i + 300) ** .7 * 720, r: rnd(i + 400) < .8 ? 2 + rnd(i + 500) * 2.6 : 0, h: 6 + rnd(i + 600) * 9, z: (rnd(i + 700) - .3) * 600, p: rnd(i + 800) * TAU, sp: (rnd(i + 900) - .5) * 8 }));
function burst(E, t, t0, kind, cols, grav = 10) {
  if (t < t0 - .01) return; const x = t - t0, e = 1 - Math.exp(-x * 5.2);
  dust.forEach((s, i) => { const r = s.d * (e + x * .10), op = ss(0, .04, x) * mix(1, .62 * (.55 + .45 * Math.sin(t * 9 + s.p)), ss(.1, .6, x)) * (1 - ss(TX - .05, TX + .16, t));
    const m = chain(Tr(Math.cos(s.a) * r * 1.12, Math.sin(s.a) * r * .56 - x * x * grav, s.z), RZ(s.a + t * s.sp)), c = E.pal[cols[i % cols.length]];
    if (s.r) E.shape(2, m, [s.r, s.r], c, op); else E.shape(kind, m, kind === 0 ? [s.h * .42, s.h] : [s.h * .6, s.h * .6], c, op); });
}

const lerpT = (a, b, t) => mix(a, b, ss(0, 1, t));
const shrink = t => { const a = ss(1.98, 2.13, t), b = inExpo(clamp((t - 2.10) / .16)), c = ss(2.24, 2.36, t); return Sc((1 - .13 * a) * (1 + .22 * b) * (1 - c), (1 - .13 * a) * Math.max(.018, 1 - b)); };
const PEARL = { white: [.985, .97, 1], ice: [.70, .66, 1], main: [.36, .30, 1], deep: [.20, .10, .82] };

window.IDENT_STYLES = [
{
  id: 'z1mniak', name: 'Z1mniak', desc: 'Twój oryginalny ident: tańczące prostokąty i promienie', color: '#3a35ff', texture: 9, thumb: 1.84, glint: 9, soft: .60,
  def: { font: 'Montserrat', subPos: 'above', sub: 'EDITED BY @nick' }, palette: { white: [.93, .92, 1], ice: [.62, .67, 1], main: [.14, .20, 1], deep: [.29, .03, 1] }, fast: [[0, 1.0], [2.02, 2.5]],
  waves(t) { const a = 1.25 - (t - .92) / .50 * 1.75, b = 1.25 - (t - 1.52) / .34 * 1.75; return t < 1.50 ? [a + .42, a] : [b + .36, b]; },
  draw(E, t) {
    const T0 = .56, W = E.TW, n = E.big.g.length, cap = E.big.cap, wx = Math.min(1, E.DW / 1400), x = t - T0, e = outExpo(x / .70), c = E.pal;
    // prostokąty: x, y, pół szerokości, pół wysokości, kąt, start
    const R = [[-21, 196, 21, 46, 0, 0], [-80, -200, 21, 47, 0, 0], [72, -214, 21, 13, -.42, .02], [352, -152, 24, 52, .72, .01], [338, 176, 13, 27, 1.02, .17]], go = outExpo((t - .03) / .34), back = inExpo(clamp((t - .36) / .22));
    if (t < T0 + .03) R.forEach(([px, py, w, h, a, at], i) => { const o = outExpo((t - .03 - at) / .34), s = mix(2.0, 1, o) * mix(1, .92, t) * (1 + back * .5), dr = 1 + (t - .3) * .16, spin = (1 - o) * (i % 2 ? 2.2 : -2.6) + t * (i % 2 ? .25 : -.3);
      const q = Math.floor(t * 9 + i * 1.7) % 4, col = [c.white, i % 2 ? c.main : c.ice, c.white, c.deep][q], fill = q === 1 || (q === 3 && i % 2 === 0) ? 1 : q === 0 ? 1 : (t * 9 + i) % 2 < 1 ? 0 : 1, r = o * (1 - back) * dr;
      E.shape(3, chain(Tr(px * r * wx + (1 - o) * 60 * (i - 2), py * r, (1 - o) * 380 - back * 40), RZ(a + spin * (1 - back * .5))), [w * s * (1 + back), h * s], t < .10 ? c.white : col, ss(at + .01, at + .05, t), t < .10 ? 1 : fill); });
    const sq = back * (1 - ss(T0, T0 + .07, t)); if (sq > .02 && t < T0 + .07) E.shape(3, chain(RZ(-.1), Tr(-6, -20, 0)), [46 * sq, 46 * sq], c.white, sq);
    // napis: mocno pochylony, prostuje się w locie
    const o = clamp((t - 2.04) / .26), oo = o * o * (3 - 2 * o), ze = 1 - .10 * ss(1.80, 2.06, t);
    const G = chain(Tr(0, -4), RZ(mix(.42, .055, e) - .010 * x + oo * .10), RY(mix(-.95, .20, e) - .22 * Math.max(0, x)), RX(mix(.55, -.05, e) + oo * 1.44), Sc((1 + .04 * Math.max(0, x)) * ze * (1 - .52 * oo)));
    if (x > -.08) E.big.g.forEach((g, i) => { const f = n > 1 ? i / (n - 1) : 0, p = (x + .07 - f * .30) / .44, u = outExpo(p), k = 1 - u;
      if (p > 0) E.solid(g, chain(G, Tr(g.x + k * (60 + f * 170), g.y + k * (f > .4 ? 95 : 20), -k * 340), RZ(k * -.35), Sc(1, mix(.35, 1, u))), { op: ss(0, .18, p) * (1 - ss(.72, 1, o)), heat: Math.max(0, .55 - p) * .9 }, 20); });
    // mały napis nad nickiem: litery dolatują z prawej, jedna po drugiej
    const x0 = Math.min(-W / 2 + E.big.g[0].S[0] * 1.45, W / 2 - E.sub.tw) + E.sub.tw / 2, y0 = cap / 2 + E.big.size * .10 + E.sub.cap * .75;
    E.sub.g.forEach((g, i) => { const p = (t - .80 - i * .022) / .42, u = outExpo(p), k = 1 - u; if (p > 0) E.glyph(g, chain(G, Tr(x0 + g.x + k * (110 + i * 7), y0 + g.y, 0)), { op: ss(0, .55, p) * (1 - ss(.1, .6, o)), small: true }); });
    for (let i = 0; i < 16; i++) { const a = rnd(i + 7) * TAU, op = ss(.74, 1.0, t) * (1 - ss(2.0, 2.2, t)); E.shape(2, chain(Tr(Math.cos(a) * (240 + rnd(i + 17) * 420) * wx * (1 + x * .05), Math.sin(a) * (110 + rnd(i + 27) * 210) - x * 10, (rnd(i + 37) - .4) * 300)), [3.2 + rnd(i + 47) * 2, 1], c.ice, op * (.35 + .4 * rnd(i + 57))); }
  },
  light: t => ({ x: t < .56 ? 0 : mix(-.09, .05, ss(.6, 1.9, t)), y: .004, flash: hit(t, .57, 11) * .22, streak: 0, rays: t < .56 ? 1.75 : 1.15 * (1 - ss(2.08, 2.3, t)), glow: 1.2 })
},
{
  id: 'petla', name: 'Pętla', desc: 'Iskra i kostka zderzają się, a świetlna pętla przelatuje przez litery', color: '#5a4dff', texture: 8, patchy: .28, glass: 1, wave: [.93, .60], thumb: 1.90, glint: 9, soft: .92,
  def: { font: 'Montserrat', subPos: 'below' }, subCenter: true, palette: { ...PEARL, main: [.30, .27, 1] }, fast: [[0, 1.05], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .56, n = E.big.g.length, W = E.TW, cap = E.big.cap, x = t - T0, wx = Math.min(1, E.DW / 1500), e = outExpo(x / .62), q = shrink(t);
    const G = chain(Tr(0, -4), q, RZ(mix(-.12, .035, e)), RY(mix(.95, .24, e) - .14 * Math.max(0, x)), RX(mix(-.25, -.04, e)), Sc(1 + .055 * Math.max(0, x)));
    // kostka i iskra: wlatują, krążą wokół siebie i schodzą się w środek
    const k = inExpo(clamp((t - .30) / .28)), f = outExpo((t - .02) / .42), a = 2.75 - f * 1.1 - t * 1.5 - k * 2.4, d = (mix(900, 285, f) + 20 * Math.sin(t * 6)) * (1 - k) * wx, op = ss(.01, .07, t);
    if (t < T0 + .03) { const s = mix(30, 41, f) * (1 + k * .35); E.cube(chain(Tr(Math.cos(a) * d, Math.sin(a) * d * .62, 120 * Math.sin(a)), RZ(t * 3 + k * 3), RY(t * 4.2 + .5), RX(.6 + t * 2)), s, E.pal.white, op); }
    if (t < 1.25) { const b = a + Math.PI + .5, r2 = t < T0 ? d * 1.12 : 0, o2 = t < T0 ? 0 : outExpo((t - T0) / .5), px = Math.cos(b) * r2 + o2 * W * .16, py = Math.sin(b) * r2 * .72 + o2 * cap * 1.05, s = (62 + 26 * Math.sin(t * 18) * .3) * (1 - ss(.80, 1.22, t));
      if (s > 1) E.shape(7, chain(Tr(px, py, 60), RZ(-t * 3.2)), [s * 1.45, 1], E.pal.white, op); }
    // pętla: tylna strona przed literami, przednia po nich
    const rp = (t - .92) / .50, ang = -.10 + t * .30, len = rp <= 0 ? 0 : rp < 1 ? ss(0, 1, rp) : 1, R = cap * 1.02 + 34;
    const ring = side => { if (len <= .002 || t > 2.30) return; const m = chain(G, Tr(W * .045, -cap * .02, 0), RZ(-.52), RY(1.17 + .10 * Math.sin(t * 1.7)), RZ(0)); E.shape(9, m, [R, 9], E.pal.main, 1, 1, [ang, len, side, 0]); };
    ring(-1);
    if (t > T0 - .03) for (let i = n - 1; i >= 0; i--) { const g = E.big.g[i], fr = n > 1 ? i / (n - 1) : 0, p = (x - .05 - fr * .13) / .46, u = i ? outExpo(p) : 1, open = outExpo((x - .05) / .55), pop = i ? clamp(p * 5) : spring((x + .03) / .34);
      if (i && p <= 0) continue; const x0 = mix(-g.S[0] * .0, g.x, open);
      E.solid(g, chain(G, Tr(i ? mix(E.big.g[0].x * open + 10, g.x, u) : x0, g.y, (1 - u) * -120), RY((1 - u) * 1.25), Sc(i ? mix(.55, 1, u) : Math.max(.01, pop))), { op: i ? ss(0, .16, p) : ss(-.03, .01, x), revMode: 3, rev: i ? ss(.10, .42, x - .10 - fr * .12) : 1 - .85 * ss(.02, .07, x) * (1 - ss(.16, .28, x)), heat: hit(t, T0 + .02, 11) * .5 }, 30); }
    ring(1);
    subtitle(E, G, t, .98, 1 - ss(2.02, 2.14, t), 1);
  },
  light: t => ({ x: mix(-.04, .05, ss(.6, 2, t)), y: .012, flash: hit(t, .565, 12) * .55 + peak(t, 2.27, .04) * .45, streak: hit(t, .565, 9) * .5 + peak(t, 2.25, .05) * 1.2, rays: t < .56 ? 1.5 : 1.0, glow: 1.25 })
},
{
  id: 'okruchy', name: 'Okruchy', desc: 'Wielkie rozbite litery przelatują obok kamery i sklejają się w nick', color: '#7a78ff', texture: 8, patchy: 1.0, glass: 1, wave: [.98, .58], thumb: 1.85, glint: 9, soft: .9,
  def: { font: 'Montserrat', subPos: 'above' }, subCenter: true, palette: { ...PEARL, ice: [.66, .66, 1], main: [.40, .38, .98] }, fast: [[0, 1.1], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .70, n = E.big.g.length, wx = Math.min(1, E.DW / 1500), pop = spring((t - T0) / .62), e = outExpo((t - T0) / .6), G = chain(Tr(0, -4), RZ(mix(-.16, .02, e)), RY(mix(-.6, .20, e) - .16 * Math.max(0, t - T0)), RX(-.04), Sc(t < T0 ? 1 : mix(.40, 1, pop) * (1 + .03 * (t - T0)) * (1 - .22 * ss(2.0, 2.4, t))));
    const join = ss(.30, .56, t), fly = inExpo(clamp((t - .40) / (T0 - .40)));
    E.big.g.forEach((g, i) => { const f = n > 1 ? i / (n - 1) : .5;
      if (t < T0) { const near = i % 3 === Math.floor(n / 2) % 3, a = -2.6 + f * 3.0, sx = mix(-560, 560, f) * wx + (rnd(i + 4) - .5) * 160 * wx, sy = mix(-190, 210, f) + (rnd(i + 14) - .5) * 230, inn = outExpo((t - i * .012) / .52), z = mix(near ? 1120 : 900, near ? 420 : -60 - rnd(i) * 260, inn);
        const P = chain(Tr(mix(sx * mix(1.6, 1, inn), g.x * .40, fly), mix(sy * mix(1.6, 1, inn), g.y * .4, fly), mix(z, 0, fly)), RZ(mix((rnd(i + 24) - .5) * 4 * (1 - t * .9), -.16, fly)), RY(mix((rnd(i + 34) - .5) * 2.4 * (1 - t), -.6, fly)), Sc(mix(.86, .40, fly))), K = 6;
        for (let j = 0; j < K; j++) { const b = (j + .5 - (i * .37 % 1)) / K * TAU - Math.PI, o = (1 - join) * (34 + 46 * rnd(i * 9 + j)); E.glyph(g, chain(P, Tr(Math.cos(b) * o, Math.sin(b) * o, (rnd(i * 7 + j) - .5) * 160 * (1 - join)), RZ((1 - join) * (rnd(i * 5 + j) - .5) * 1.1), RX((1 - join) * (rnd(i * 3 + j) - .5) * 1.2)), { sec: [j, K, i * .37 % 1], op: ss(0, .07, t - i * .01), heat: .12 + fly * .5 }); }
      } else { const o = clamp((t - 2.02 - rnd(i + 44) * .16) / .20), k = o * o * (3 - 2 * o); E.solid(g, chain(G, Tr(g.x, g.y - k * 6), RZ(k * (rnd(i + 54) - .5)), Sc(Math.max(.01, 1 - k))), { op: 1 - ss(.9, 1, o), heat: hit(t, T0, 7) * .55 }, 28); } });
    for (let i = 0; i < 26; i++) { const p = (t - T0) / 1.5; if (p <= 0 || p > 1) break; const a = rnd(i + 64) * TAU, r = (240 + rnd(i + 74) * 480) * outExpo(p * 1.5); E.shape(2, Tr(Math.cos(a) * r * 1.2 * wx, Math.sin(a) * r * .5, (rnd(i) - .5) * 400), [2 + rnd(i + 84) * 3, 1], E.pal.ice, Math.sin(p * Math.PI) * .8); }
    subtitle(E, G, t, .92, 1 - ss(2.0, 2.12, t), 1);
  },
  light: t => ({ x: 0, flash: hit(t, .70, 10) * .5, streak: hit(t, .70, 6) * .8, rays: .30, glow: 1.55 })
},
{
  id: 'latarnie', name: 'Latarnie', desc: 'Dwie świecące belki tańczą i rozsuwają się, odsłaniając nick w snopie światła', color: '#8d7bff', texture: 8, patchy: .72, glass: 1, wave: [1.14, .56], thumb: 1.80, glint: 9, soft: .82,
  def: { font: 'Montserrat', subPos: 'below' }, subCenter: true, palette: { white: [1, .985, .96], ice: [.80, .76, .98], main: [.42, .32, .96], deep: [.22, .12, .62] }, fast: [[0, 1.0], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .58, W = E.TW, cap = E.big.cap, e = outExpo((t - T0) / .60), out = inExpo(clamp((t - 2.02) / .24)), op = e * (1 - out), wx = Math.min(1, E.DW / 1500);
    const G = chain(Tr(0, -4), RZ(mix(.0, .05, e)), RY(mix(-.75, -.34, e) + .22 * Math.max(0, t - T0)), RX(mix(.0, -.07, e)), Sc(1 + .05 * Math.max(0, t - T0)));
    const a = t < T0 ? 1.2 - 3.55 * ss(.0, .50, t) - .0 : 0, k = ss(.36, T0, t), gap = t < T0 ? mix(mix(20, 215, outExpo(t / .36)), 16, k) * wx : 16 + op * (W * .5 + 26), h = (t < T0 ? mix(34, 46, k) : mix(46, cap * .74, clamp(e * (1 - out) * 1.2))) * (1 - ss(2.24, 2.34, t)), bright = ss(.0, .05, t) * (t < T0 ? 1 : 1 - .92 * ss(.80, 1.10, t) * (1 - ss(1.98, 2.06, t)));
    const bars = [-1, 1].forEach(s => { const m = t < T0 ? chain(Tr(Math.cos(a) * gap * s, Math.sin(a) * gap * s * .85, 160 * s * Math.sin(a)), RZ(mix(a * .55, 0, k)), RY(.7 * Math.sin(t * 7) * (1 - k))) : chain(G, Tr(gap * s, 0)); E.shape(3, m, [mix(15, 9, e), h], E.pal.white, bright); });
    E.big.g.forEach((g, i) => E.solid(g, chain(G, Tr(g.x * mix(.82, 1, e) * (1 - out * .2), g.y)), { op: t > T0 ? 1 : 0, revMode: 5, rev: op * 1.04, heat: hit(t, T0 + .08, 7) * .4 }, 30));
    subtitle(E, G, t, .98, 1 - ss(1.98, 2.08, t), 1);
  },
  light: t => ({ x: t < .58 ? 0 : mix(.03, -.10, ss(.6, 2, t)), y: .02, flash: hit(t, .58, 12) * .45 + peak(t, 2.27, .04) * .7, streak: hit(t, .58, 8) * .3 + peak(t, 2.27, .05) * .8, rays: t < .58 ? 2.0 : 1.10, glow: 1.0 })
},
{
  id: 'smuga', name: 'Smuga', desc: 'Różowy nick z błyszczącą smugą i gwiazdkami po bokach', color: '#e536ff', texture: 8, patchy: .95, wave: [1.12, .56], thumb: 1.85, glint: 1.60, soft: .88,
  def: { font: 'Montserrat', subPos: 'below' }, subCenter: true, palette: { white: [1, .90, 1], ice: [1, .56, .98], main: [.84, .12, .92], deep: [.38, .02, .62] }, fast: [[0, 1.0], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .30, W = E.TW, cap = E.big.cap, n = E.big.g.length, e = outExpo((t - T0) / .8), out = inExpo(clamp((t - 2.0) / .28)), G = chain(Tr(0, 4), RZ(mix(.10, -.015, e)), RY(mix(.55, -.18, e) + .16 * Math.max(0, t - T0)), RX(-.05), Sc(1 + .04 * Math.max(0, t - T0)));
    const arc = (R, y, tilt, s0, len, w, side, col, o = 1) => len > .004 && E.shape(9, chain(G, Tr(0, y, 0), RZ(tilt), RX(1.33), RZ(-Math.PI / 2)), [R, w * 1.3], col, o, 1, [s0, len, side, 0]);
    // smuga okrąża napis, potem zostaje jako podkreślenie
    const p = clamp((t - .10) / .62), head = ss(0, 1, p) * 1.45, len = Math.min(.34, head) * (1 - ss(.75, 1, p)), R = W * .60 + 60; if (p > 0 && p < 1) arc(R, -8, .10, head - len + .30, len, 7, -1, E.pal.main, .9);
    E.big.g.forEach((g, i) => { const f = n > 1 ? i / (n - 1) : 0, q = (t - T0 - f * .22) / .60, u = spring(q), k = 1 - u, o = clamp((t - 2.0 - f * .08) / .22), oo = o * o * o;
      E.solid(g, chain(G, Tr(g.x + oo * 900, g.y - k * 150, -k * 200), RX(-k * 1.5), RY(oo * 1.1), Sc(1 + oo * .4, 1)), { op: ss(0, .14, q) * (1 - ss(.55, .95, o)), heat: Math.max(0, .5 - q) * .8 }, 28); });
    if (p > 0 && p < 1) arc(R, -8, .10, head - len + .30, len, 7, 1, E.pal.main, 1);
    const u = ss(.88, 1.22, t) * (1 - ss(2.0, 2.12, t)); if (u > 0) { const lw = W * .20 * u, sy = -cap * .5 - E.sub.cap * 1.9 - 26; E.shape(8, chain(G, Tr(W * .24 + lw * .5 - W * .02, sy + 12), RZ(-.09)), [Math.max(6, lw), 4.4], E.pal.ice, 1); }
    const star = (x, y, at, s) => { const o = spring((t - at) / .5) * (1 - ss(1.98, 2.10, t)); if (o > .01) E.shape(7, chain(G, Tr(x, y, 40), RZ(t * .7 + Math.sin(t * 5 + x) * .14)), [s * o * (.9 + .12 * Math.sin(t * 11 + x)), 1], E.pal.white, 1); };
    star(W * .53, cap * .80, .78, 62); star(-W * .545, -cap * .45, .90, 48); star(W * .60, cap * .28, 1.02, 27); star(-W * .50, cap * .74, 1.10, 24);
    subtitle(E, G, t, .92, 1 - ss(1.98, 2.08, t), 1);
  },
  light: t => ({ x: mix(-.10, .10, ss(.4, 2, t)), flash: hit(t, .40, 8) * .25, streak: hit(t, .40, 5) * .5, rays: .62, glow: 1.35 })
},
{
  id: 'radar', name: 'Radar', desc: 'Litery wyskakują jedna po drugiej, a wokół kręcą się świetlne tarcze', color: '#1f8bff', texture: 8, patchy: 1.05, glass: 1, wave: [1.20, .54], thumb: 1.88, glint: 9, soft: .88,
  def: { font: 'Montserrat', subPos: 'below' }, subCenter: true, palette: { white: [.92, .98, 1], ice: [.50, .80, 1], main: [.06, .46, 1], deep: [.02, .14, .62] }, fast: [[0, 1.05], [1.95, 2.5]],
  dial(E, x, y, z, r, t, s, op) { if (op < .01) return; const m = a => chain(Tr(x, y, z), RY(.35 * Math.sin(t + s)), RX(.25), RZ(a)), c = E.pal; E.shape(10, m(t * 1.5 + s), [r, r * .07], c.ice, op, 1, [3, .72, 0, 0]); E.shape(10, m(-t * 2.2 + s), [r * .74, r * .11], c.main, op, 1, [18, .5, 0, 0]); E.shape(10, m(t * 3), [r * .46, r * .05], c.ice, op * .9, 1, [2, .62, 0, 0]); E.shape(2, m(0), [r * .20, 1], c.white, op); },
  draw(E, t) {
    const T0 = .12, W = E.TW, cap = E.big.cap, g0 = E.big.g, n = g0.length, st = Math.min(.075, .52 / n), wx = Math.min(1, E.DW / 1500), out = clamp((t - 2.02) / .30), e = outExpo((t - T0) / 1.1);
    const G = chain(Tr(0, 6), RZ(mix(.16, .0, e)), RY(mix(.5, -.20, e) + .15 * t), RX(-.05), Sc(mix(1.35, 1, ss(T0, T0 + n * st + .25, t)) * (1 + .03 * t)));
    // napis rośnie od środka: początek nicku jest zawsze wycentrowany
    let sh = 0; g0.forEach((g, i) => { const p = ss(0, .20, t - T0 - i * st); const L = g0[0].x - g0[0].S[0] * .8, end = i ? g.x + g.S[0] * .8 : g.x + g.S[0] * .8, prev = i ? g0[i - 1].x + g0[i - 1].S[0] * .8 : L; sh += (end - prev) * .5 * p; }); const cx = -W / 2 + sh;
    [[-.56, .92, 56, .50], [-.40, -1.28, 36, .62], [.28, 1.42, 44, .56], [.60, -.62, 34, .70], [.66, .86, 28, .78], [.02, -1.75, 48, .66], [-.70, -.35, 22, .82]].forEach(([x, y, r, at], i) => { const o = spring((t - at) / .55) * (1 - inExpo(clamp((t - 2.0) / .24))); this.dial(E, x * Math.min(W + 180, E.DW * .82) * mix(.5, 1, o), y * (cap + 40) * mix(.5, 1, o), (rnd(i) - .4) * 260, r * Math.max(0, o), t, i * 1.7, ss(0, .12, t - at)); });
    for (let i = 0; i < 40; i++) { const o = ss(.5, 1, t) * (1 - ss(2.0, 2.2, t)), a = rnd(i + 5) * TAU + t * .12; E.shape(2, Tr(Math.cos(a) * (300 + rnd(i + 15) * 600) * wx, Math.sin(a) * (120 + rnd(i + 25) * 330), (rnd(i) - .5) * 500), [1.6 + rnd(i + 35) * 2.6, 1], E.pal.ice, o * (.35 + .5 * Math.sin(t * 6 + i) ** 2)); }
    g0.forEach((g, i) => { const d = t - T0 - i * st, p = d / .46, u = spring(p), k = 1 - u, o = clamp((t - 2.02 - (n - 1 - i) / n * .14) / .17); if (d < 0) return;
      E.solid(g, chain(G, Tr(g.x - (W / 2 + -W / 2) - (cx) * 1, g.y + k * 30, k * 520), RZ(k * -.9), Sc(Math.max(.01, 1 - o * o))), { op: ss(0, .10, p) * (1 - ss(.85, 1, o)), heat: Math.max(0, .45 - p) * 1.1 }, 28); });
    subtitle(E, G, t, .96, 1 - ss(1.98, 2.10, t), 1);
  },
  light: t => ({ x: mix(-.12, .06, ss(.1, 1.6, t)), flash: peak(t, 2.33, .04) * .5, streak: peak(t, 2.33, .05) * .6 + hit(t, .13, 6) * .4, rays: .95, glow: 1.35 })
},
{
  id: 'plyn', name: 'Płynne światło', desc: 'Świecące krople zlewają się w litery jak rtęć', color: '#7fb4ff', texture: 8, patchy: .42, thumb: 1.80, glint: 1.42, soft: .9,
  def: { font: 'Montserrat', subPos: 'below' }, subCenter: true, palette: { white: [.98, 1, 1], ice: [.76, .86, .95], main: [.36, .54, .82], deep: [.12, .20, .42] }, fast: [[0, 1.1], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .40, W = E.TW, cap = E.big.cap, n = E.big.g.length, e = outExpo((t - T0) / .9), wx = Math.min(1, E.DW / 1500), G = chain(Tr(0, -4), RZ(mix(-.10, .025, e)), RY(mix(-.7, .22, e) - .15 * Math.max(0, t - T0)), RX(-.05), Sc(1 + .045 * Math.max(0, t - T0)));
    const drop = (x, y, r, vx, vy, op) => { const v = Math.hypot(vx, vy), s = 1 + Math.min(1.1, v / 1400); E.shape(5, chain(Tr(x, y), RZ(Math.atan2(vy, vx)), Sc(s, 1 / Math.sqrt(s))), [r, r], E.pal.white, op, 1); };
    if (t < .72) for (let i = 0; i < 7; i++) { const pos = u => { const f = outExpo((u - .01) / .40), k = inExpo(clamp((u - .30 - i * .012) / .30)), a = i / 7 * TAU + 1.1 + u * 3.2 + k * 1.6, d = (120 + rnd(i + 3) * 260) * f * (1 - k) * wx, tx = (n > 1 ? E.big.g[Math.round(i / 6 * (n - 1))].x : 0) * k * .8; return [Math.cos(a) * d * 1.3 + tx, Math.sin(a) * d * .72]; }, p = pos(t), q = pos(t + .012); drop(p[0], p[1], 17 + rnd(i + 13) * 26, (q[0] - p[0]) / .012, (q[1] - p[1]) / .012, ss(.0, .06, t) * (1 - ss(.60, .70, t))); }
    const out = ss(2.02, 2.32, t);
    E.big.g.forEach((g, i) => { const d = Math.abs(g.x) / (W / 2 + 1), p = clamp((t - T0 - .06 - d * .12) / .62), sq = Math.sin(clamp((t - T0 - .2 - i * .025) / .7) * Math.PI * 3) * .10 * (1 - p), rev = Math.min(ss(-.05, .92, p) , 1 - out * .97), o = inExpo(clamp((t - 2.10 - d * .04) / .22));
      const a = { op: ss(0, .16, p) * (1 - ss(.7, 1, o)), revMode: rev < .999 ? 4 : 0, rev, heat: (1 - p) * .10 }, m = chain(G, Tr(g.x * mix(.45, 1, outExpo(p * 1.1)) * (1 - o * .85), g.y + sq * 60), Sc((1 + sq) * (1 - o * .7), (1 - sq) * (1 - o * .7))); if (rev < .97) E.glyph(g, m, a); else E.solid(g, m, a, 28); });
    // kropla, która spada z ostatniej litery
    const dp = clamp((t - .98) / .62); if (dp > 0 && dp < 1) { const x = W * .5 + 22 + dp * 90, y = -cap * .30 + 60 * Math.sin(dp * 2.4) - 190 * dp * dp; E.shape(5, chain(G, Tr(x, y, 30), RZ(-.5 - dp), Sc(1.55 - dp * .4, .8)), [17 * (1 - dp * .5), 1], E.pal.white, 1 - ss(.75, 1, dp)); }
    for (let i = 0; i < 18; i++) { const p = (t - .62 - rnd(i) * .3) / 1.1; if (p <= 0 || p >= 1) continue; const a = rnd(i + 33) * TAU, r = (W * .3 + 160 + rnd(i + 43) * 260) * outExpo(p); E.shape(5, Tr(Math.cos(a) * r * wx, Math.sin(a) * r * .42 - p * p * 60, (rnd(i + 53) - .5) * 300), [2.5 + rnd(i + 63) * 5, 1], E.pal.white, Math.sin(p * Math.PI) * .9); }
    subtitle(E, G, t, 1.02, 1 - ss(1.98, 2.10, t), 1);
  },
  light: t => ({ x: mix(.08, -.06, ss(.4, 2, t)), flash: hit(t, .58, 8) * .35 + peak(t, 2.32, .04) * .6, streak: hit(t, .58, 6) * .35, rays: t < .5 ? 1.3 : .85, glow: .95 })
},
{
  id: 'lodowy', name: 'Lodowy wybuch', desc: 'Kryształy lodu, błysk i pękający lód w literach', color: '#1a3dff', texture: 0, wave: [1.06, .62], thumb: 1.92,
  palette: { white: [.90, .93, 1], ice: [.60, .76, 1], main: [.10, .24, 1], deep: [.27, .05, .98] }, fast: [[0, .24], [.40, 1.10], [2.05, 2.5]],
  draw(E, t) {
    const T0 = .64, G = chain(cam(t, T0, { z0: .30, z: .055, y0: -1.25, y: .30, x0: .7, x: -.06, dy: .30 }), squeeze(t));
    if (t < T0 + .02) shards.forEach((s, i) => { const e = outExpo((t - .02 - i * .008) / .5), k = inExpo(clamp((t - .40 - i * .006) / (T0 - .40))), r = s.d * (e + t * .18) * (1 - k), a = s.a + t * 1.5 + k * 2.2 + (1 - e) * 1.3, st = 1 + (1 - e) * 1.6 + k * 1.6, wx = Math.min(1, E.DW / 1500);
      E.shape(0, chain(Tr(Math.cos(a) * r * 1.5 * wx, Math.sin(a) * r * .80 / Math.sqrt(wx), s.z * (1 - k)), RZ(a - 1.571 + e * (1 - k) * s.sp * .35), RY(t * s.sp), Sc(1 - .55 * k, st)), [s.w, s.h], E.pal[s.c], ss(.02, .07, t - i * .008), s.fill ? 1 : ss(.30, .44, t)); });
    burst(E, t, T0, 0, ['white', 'ice']);
    const x = (t - T0) / .5; if (x > 0 && x < 1) { const e = 1 - (1 - x) ** 3; E.shape(1, RZ(.05), [60 + e * 880, (60 + e * 880) * .26], lerp3(E.pal.main, E.pal.ice, .7), (1 - x) ** 2 * .8, mix(7, .6, e)); }
    const ex = 1 - ss(TX + .22, TX + .28, t);
    if (t > T0 - .02) byDist(E).forEach(i => { const g = E.big.g[i], d = Math.abs(g.x) / (E.TW / 2), p = (t - T0 - d * .10) / .62, e = spring(p), k = 1 - e;
      E.solid(g, chain(Tr(0, 0, -Math.max(0, k) * 900), G, Tr(g.x * mix(.10, 1, e), g.y + k * (rnd(i + 7) - .5) * 240), RZ(k * (rnd(i + 3) - .5) * 2.4), RY(k * 1.8 * (g.x > 0 ? 1 : -1)), Sc(mix(.25, 1, e))), { op: ss(0, .10, p) * ex, heat: Math.max(0, 1 - p * 2.6) * .5 + inExpo((t - TX) / .17) * .6 }); });
    subtitle(E, G, t, .98, ex);
  },
  light: t => ({ x: t > .64 ? mix(-.16, .17, ss(.74, TX, t)) : 0, flash: hit(t, .64, 9) * 1.25 + (t > TX + .08 ? peak(t, TX + .20, .045) * .55 : 0), streak: hit(t, .64, 6) * 1.1 + peak(t, TX + .18, .06) })
},
{
  id: 'zar', name: 'Żar', desc: 'Litery wypalają się z lawy, a dookoła lecą iskry', color: '#ff5a14', texture: 2, thumb: 1.75, glint: 9,
  palette: { white: [1, .93, .72], ice: [1, .70, .25], main: [1, .30, .04], deep: [.62, .03, .02] }, fast: [[.2, .9], [2.0, 2.5]],
  draw(E, t) {
    const T0 = .32, G = cam(t, T0, { z: .02, y0: .35, y: .16, x0: -.35, x: -.04, dy: .20 }), W = E.TW;
    for (let i = 0; i < 120; i++) { const life = .9 + rnd(i) * .9, st = rnd(i + 50) * 2.2 - .55, p = (t - st) / life; if (p < 0 || p > 1) continue;
      const x = (rnd(i + 100) - .5) * (W * 1.25 + 200) + Math.sin(t * (3 + rnd(i) * 3) + i) * 26 * p, y = -210 + (rnd(i + 150)) * 120 + p * (330 + rnd(i + 170) * 330), r = 2.6 + rnd(i + 200) ** 3 * 7;
      const m = chain(Tr(x, y, (rnd(i + 250) - .3) * 500), RZ(Math.sin(t * 5 + i) * .8)); E.shape(i % 5 ? 2 : 8, m, i % 5 ? [r, r] : [r * 2.2, r * .8], i % 3 ? E.pal.ice : E.pal.main, Math.sin(p * Math.PI) * (.75 + .25 * Math.sin(t * 30 + i)) * (1 - ss(TX + .15, TX + .32, t))); }
    const out = ss(TX - .02, TX + .30, t);
    E.big.g.forEach((g, i) => { const p = (t - T0 - i * .035) / .72, e = outExpo(p), k = 1 - e;
      E.glyph(g, chain(G, Tr(g.x, g.y - k * 130 + out * 34, k * 180), RX(k * .9)), { op: ss(0, .1, p), revMode: 2, rev: Math.min(ss(0, .85, p), 1 - out), heat: Math.max(0, .5 - p) * .7 }); });
    subtitle(E, G, t, .92, 1 - ss(TX - .02, TX + .14, t), 1);
  },
  light: t => ({ x: .12 * Math.sin(t * 2.4), y: -.03, flash: hit(t, .34, 8) * .35, streak: hit(t, .34, 5) * .7, rays: 1.05, glow: 1.15 + .15 * Math.sin(t * 23) * Math.sin(t * 7) })
},
{
  id: 'zloto', name: 'Złoty bling', desc: 'Metalowe litery obracają się jedna po drugiej i błyszczą', color: '#ffae1a', texture: 3, thumb: 1.62, glint: 1.42,
  palette: { white: [1, .96, .80], ice: [1, .84, .46], main: [.96, .62, .12], deep: [.52, .26, .03] }, fast: [[.15, 1.0], [2.0, 2.5]],
  draw(E, t) {
    const T0 = .22, G = cam(t, T0, { z: .045, y0: -.55, y: .26, x0: .25, x: -.06, dy: .27 }), n = E.big.g.length;
    burst(E, t, .60, 7, ['white', 'ice', 'main'], 26);
    const line = ss(.02, .30, t) * (1 - ss(.36, .62, t)); E.shape(8, Tr(0, 0), [Math.max(8, E.TW * .55 * line), 3.2], E.pal.ice, line);
    E.big.g.forEach((g, i) => { const f = n > 1 ? i / (n - 1) : 0, p = (t - T0 - f * .34) / .66, e = spring(p), k = 1 - e, o = clamp((t - TX + .06 - f * .12) / .24), io = o * o;
      E.solid(g, chain(G, Tr(g.x, g.y - k * 40, k * 420 + io * 260), RY(k * 4.4 + io * 2.6), Sc(mix(.5, 1, clamp(e)))), { op: ss(0, .12, p) * (1 - ss(.55, .95, o)), heat: Math.max(0, .55 - p) * .8 + io * .5 }); });
    subtitle(E, G, t, .95, 1 - ss(TX - .04, TX + .12, t));
    [[-.47, .62, .86], [.18, .58, 1.12], [.49, -.42, 1.34], [-.22, -.50, 1.55], [.36, .52, 1.80], [-.36, .10, 1.98]].forEach(([x, y, at], i) => { const s = Math.max(0, 1 - Math.abs(t - at) / .20); if (s) E.shape(7, chain(G, Tr(x * E.TW, y * E.big.cap, 30), RZ(t * 1.4)), [mix(20, 92 - (i % 3) * 18, s), 1], E.pal.white, s); });
  },
  light: t => ({ x: mix(-.18, .18, ss(.3, 2, t)), flash: hit(t, .60, 10) * .35 + peak(t, TX + .17, .05) * .7, streak: hit(t, .26, 5) * 1.0 + peak(t, TX + .16, .07) * .9, rays: .65, glow: 1 })
},
{
  id: 'galaktyka', name: 'Czarna dziura', desc: 'Nick wylatuje ze spirali gwiazd i znika w środku', color: '#8b2bff', texture: 4, wave: [1.16, .60], thumb: 1.05, glint: 9,
  palette: { white: [.98, .90, 1], ice: [.86, .55, 1], main: [.52, .14, 1], deep: [.16, .03, .62] }, fast: [[0, 1.0], [1.95, 2.5]],
  draw(E, t) {
    const T0 = .52, inn = inExpo(clamp((t - .18) / (T0 - .18))), out = inExpo(clamp((t - TX + .06) / .30)), G = cam(t, T0, { z0: -.4, z: -.03, y0: .9, y: -.24, x0: .5, x: .05, dy: -.22 });
    const D = chain(RZ(-.16), RX(1.18)), open = outExpo((t - .02) / .5) * (1 - inn) + outExpo((t - T0) / .7), sz = Math.max(0, open * (1 - out)), wx = Math.min(1, E.DW / 1500);
    for (let i = 0; i < 150; i++) { const rr = .25 + rnd(i + 10) ** .8, a = rnd(i + 30) * TAU + t * (2.6 / rr) + (1 - sz) * 4, r = rr * 720 * wx * sz; if (r < 4) continue;
      E.shape(2, chain(D, Tr(Math.cos(a) * r, Math.sin(a) * r, (rnd(i + 60) - .5) * 60), RX(-1.18)), [2 + rnd(i + 90) ** 3 * 6, 1], E.pal[['white', 'ice', 'main', 'ice'][i % 4]], ss(0, .08, t) * (.35 + .65 * rnd(i + 70)) * (t > T0 ? .75 : 1)); }
    [.42, .62, .86].forEach((r, i) => { const R = r * 720 * wx * sz; if (R > 10) E.shape(1, chain(D, RZ(t * (1 + i))), [R, R * (.97 + .03 * i)], i === 1 ? E.pal.ice : E.pal.main, .42 * ss(0, .1, t) * (t > T0 ? .5 : 1), 3 - i * .6); });
    if (t > T0 - .02) byDist(E).forEach(i => { const g = E.big.g[i], d = Math.abs(g.x) / (E.TW / 2), p = (t - T0 - d * .08) / .70, e = Math.min(1.03, spring(p * .95)), k = (1 - e) + out, a = k * 4.2;
      E.glyph(g, chain(G, RZ(a), Tr(g.x * Math.max(.02, 1 - k), g.y, -k * 260), RZ(-a * .55), Sc(Math.max(.01, 1 - k * .95))), { op: ss(0, .1, p) * (1 - ss(.80, .99, out)), heat: Math.max(0, .4 - p) + out * .7 }); });
    subtitle(E, G, t, 1.02, 1 - ss(TX - .08, TX + .06, t));
  },
  light: t => ({ x: .10 * Math.cos(t * 2.2), y: .02 * Math.sin(t * 3), flash: hit(t, .52, 8) * 1.2 + peak(t, TX + .25, .045) * 1.1, streak: hit(t, .52, 6) * .7 + peak(t, TX + .25, .06) * .8, rays: 1.05 })
},
{
  id: 'glitch', name: 'Glitch', desc: 'Zakłócenia, rozjechane kolory i linie jak na starym TV', color: '#ff1f8f', texture: 1, thumb: 1.6, glint: 9,
  palette: { white: [1, .92, .98], ice: [1, .55, .82], main: [1, .10, .52], deep: [.42, .04, .88], alt: [.05, .90, 1] }, fast: [[9, 9]],
  draw(E, t) {
    const T0 = .20, q = Math.floor(t * 30), cap = E.big.cap, G = cam(t, T0, { z: .0, y0: .12, y: .12, x: -.03, dy: .13 });
    const amt = Math.exp(-Math.max(0, t - T0) * 5.2) * 230 + [1.12, 1.66].reduce((s, a) => s + (t > a && t < a + .13 ? 60 : 0), 0) + ss(TX, TX + .22, t) * 260;
    const flick = t < T0 ? 0 : t < T0 + .26 ? (rnd(q + 5) > .38 ? 1 : .1) : t > TX + .08 ? (rnd(q + 9) > .45 ? 1 : 0) * (1 - ss(TX + .20, TX + .27, t)) : 1;
    if (amt > 14) for (let i = 0; i < 12; i++) { const s = q * 13 + i; if (rnd(s) < .40 || t < .03) continue; E.shape(3, Tr((rnd(s + 1) - .5) * E.TW * 1.35, (rnd(s + 2) - .5) * cap * 2.5), [20 + rnd(s + 3) ** 2 * E.TW * .26, 1.5 + rnd(s + 4) ** 3 * 15], E.pal[['main', 'alt', 'white', 'deep'][i % 4]], Math.min(1, amt / 80) * (.35 + .65 * rnd(s + 6)) * (1 - ss(TX + .22, TX + .29, t))); }
    const lines = 7, lo = -cap * .5 - E.big.size * .30, hi = cap * .5 + E.big.size * .30, split = 5 + amt * .10;
    const crt = inExpo(clamp((t - TX - .12) / .13)), C = Sc(1 + crt * .4, Math.max(.02, 1 - crt));
    for (let b = 0; b < lines; b++) { const off = amt < 3 ? 0 : (rnd(q * 7 + b * 3.7) - .5) * amt * (rnd(q * 5 + b) > .35 ? 1 : .15), band = [mix(lo, hi, b / lines) - (b ? 0 : 999), mix(lo, hi, (b + 1) / lines) + (b === lines - 1 ? 999 : 0)];
      E.big.g.forEach((g, i) => { const m = d => chain(C, G, Tr(g.x + off + d, g.y)); E.glyph(g, m(-split), { band, op: flick * .75, tint: [...E.pal.alt, 1], add: 1 }); E.glyph(g, m(split), { band, op: flick * .75, tint: [...E.pal.deep, 1], add: 1 }); });
      E.big.g.forEach(g => E.glyph(g, chain(C, G, Tr(g.x + off, g.y)), { band, op: flick, heat: t < T0 + .12 ? .5 : 0 })); }
    if (rnd(q + 77) > .12 || t < 1.1) subtitle(E, G, t, .72, (1 - ss(TX, TX + .06, t)) * (t < .95 && rnd(q + 31) < .3 ? .2 : 1), 2);
  },
  light: t => ({ x: 0, flash: 0, streak: hit(t, .20, 9) * 1.2 + peak(t, TX + .24, .035) * 1.5, rays: .18, glow: 1.15 + (t > 1.12 && t < 1.25 ? .5 : 0) })
},
{
  id: 'piksele', name: 'Piksele', desc: 'Nick składa się z klocków i rozsypuje na koniec', color: '#22c95a', texture: 6, thumb: 1.8, glint: 1.35,
  palette: { white: [.92, 1, .86], ice: [.55, .96, .48], main: [.13, .74, .28], deep: [.03, .34, .24] }, fast: [[.1, 1.0], [2.0, 2.5]],
  draw(E, t) {
    const T0 = .30, G = cam(t, T0, { z: .0, y0: -.5, y: .22, x0: .3, x: -.07, dy: .22 }), cap = E.big.cap, W = E.TW, out = clamp((t - TX + .06) / .36);
    const n = 130, rev = ss(T0, T0 + .62, t) * (1 - ss(.02, .55, out));
    for (let i = 0; i < n; i++) { const tx = (rnd(i + 11) - .5) * W, ty = (rnd(i + 22) - .5) * cap, sz = 7 + Math.floor(rnd(i + 33) * 3) * 4, c = E.pal[['main', 'ice', 'white', 'deep', 'main'][i % 5]];
      const at = .02 + (tx / W + .5) * .30 + rnd(i + 44) * .22, p = clamp((t - at) / .42), e = 1 - (1 - p) ** 3, k = 1 - e;
      if (t > at && p < 1) E.shape(3, chain(G, Tr(tx + k * (rnd(i + 55) - .5) * 900, ty + k * (260 + rnd(i + 66) * 420), k * (rnd(i + 77) - .3) * 700), RZ(k * 6 * (rnd(i) - .5)), RX(k * 4)), [sz, sz], c, ss(0, .15, p) * (1 - ss(.86, 1, p)));
      if (out > 0) { const o = clamp((out - rnd(i + 88) * .25) / .75); if (o > 0) E.shape(3, chain(G, Tr(tx + (rnd(i + 99) - .5) * 520 * o, ty + (rnd(i + 111) * 260) * o - 620 * o * o, (rnd(i + 122) - .3) * 500 * o), RZ(o * 7 * (rnd(i + 1) - .5)), RX(o * 5)), [sz, sz], c, 1 - ss(.55, 1, o)); }
      else if (i < 36 && t > .8) { const a = i / 36 * TAU + t * .25, r = 1 + .25 * rnd(i + 133); E.shape(3, chain(G, Tr(Math.cos(a) * W * .62 * r, Math.sin(a) * cap * 1.35 * r + Math.sin(t * 2 + i) * 14, (rnd(i + 144) - .5) * 400), RZ(t * (rnd(i + 5) - .5) * 3)), [3 + rnd(i + 155) * 6, 3 + rnd(i + 155) * 6], c, ss(.8, 1.2, t) * .8); } }
    E.big.g.forEach((g, i) => { const b = spring((t - T0 - i * .03 - .1) / .7); E.glyph(g, chain(G, Tr(g.x, g.y + (1 - b) * 46)), { op: t > T0 ? 1 : 0, revMode: 1, rev, heat: hit(t, T0 + .60, 9) * .35 }); });
    subtitle(E, G, t, .98, 1 - ss(TX - .06, TX + .06, t), 1);
  },
  light: t => ({ x: mix(.12, -.12, ss(.3, 2, t)), flash: 0, streak: hit(t, .90, 7) * .7, rays: .42, glow: .95 })
},
{
  id: 'piorun', name: 'Piorun', desc: 'Pioruny walą w litery i zapalają je prądem', color: '#12b8ff', texture: 7, thumb: 1.5, glint: 9,
  palette: { white: [.92, .99, 1], ice: [.50, .90, 1], main: [.04, .62, 1], deep: [.03, .16, .70] }, fast: [[.2, .9], [2.0, 2.5]],
  bolt(E, seed, x0, y0, x1, y1, w, op, G) {
    const n = 11; let px = x0, py = y0; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    for (let i = 1; i <= n; i++) { const f = i / n, j = i === n ? 0 : (rnd(seed * 17 + i * 3.3) - .5) * L * .20, x = x0 + dx * f - dy / L * j, y = y0 + dy * f + dx / L * j, l = Math.hypot(x - px, y - py);
      const m = chain(G || Tr(0, 0), Tr((x + px) / 2, (y + py) / 2), RZ(Math.atan2(y - py, x - px))); E.shape(8, m, [l / 2 + w, w * 2.6], E.pal.main, op * .55); E.shape(8, m, [l / 2 + w * .6, w], E.pal.white, op);
      if (i % 4 === 2 && w > 2.5) { const a = Math.atan2(dy, dx) + (rnd(seed + i) - .5) * 1.8, ll = Math.min(150, L * (.10 + .14 * rnd(seed + i * 2))); E.shape(8, chain(G || Tr(0, 0), Tr(x + Math.cos(a) * ll / 2, y + Math.sin(a) * ll / 2), RZ(a)), [ll / 2, w * .7], E.pal.ice, op * .8); }
      px = x; py = y; }
  },
  draw(E, t) {
    const T0 = .16, G = cam(t, T0, { z0: -.05, z: .03, y0: -.25, y: .20, x0: .1, x: -.05, dy: .20 }), n = E.big.g.length, q = Math.floor(t * 24), top = E.DH * .55;
    const at = i => T0 + (n > 1 ? i / (n - 1) : 0) * .46, shake = E.big.g.reduce((s, _, i) => Math.max(s, hit(t, at(i), 14)), 0), S = Tr((rnd(q) - .5) * 16 * shake, (rnd(q + 3) - .5) * 16 * shake), GG = chain(S, G);
    E.big.g.forEach((g, i) => { const a = at(i), d = t - a; if (d > -.02 && d < .17) this.bolt(E, i * 31 + q, g.x * .7 + (rnd(i + 8) - .5) * 260, top, g.x, E.big.cap * .3, 5.5 * (1 - d * 3), 1 - ss(.05, .17, d)); });
    const o = clamp((t - TX) / .28), blink = t > TX + .06 ? (rnd(q + 13) > .4 ? 1 : .15) * (1 - ss(.75, .95, o)) : 1;
    E.big.g.forEach((g, i) => { const d = t - at(i), fl = d < .34 ? (rnd(q * 3 + i) > .4 ? 1 : .25) : 1, p = spring(d / .5);
      E.glyph(g, chain(GG, Tr(g.x, g.y - (1 - p) * -60), Sc(mix(1.25, 1, clamp(p)))), { op: d > 0 ? fl * blink : 0, revMode: 3, rev: ss(.12, .40, d) * (1 - ss(0, .5, o)), heat: hit(t, at(i), 9) * .8 + (o > 0 && o < .2 ? .5 : 0) }); });
    if (t > .8 && t < TX + .2) for (let i = 0; i < 4; i++) { const s = q * 5 + i; if (rnd(s) < .35) continue; const a = (rnd(s + 1) - .5) * E.TW, b = a + (rnd(s + 2) - .5) * 260, up = rnd(s + 3) > .5 ? 1 : -1; this.bolt(E, s, a, up * E.big.cap * .45, b, up * E.big.cap * (.7 + rnd(s + 4) * .55), 1.8, .8, GG); }
    if (t > TX - .02 && t < TX + .22) this.bolt(E, q, -E.TW * .72, (rnd(q + 1) - .5) * 120, E.TW * .72, (rnd(q + 2) - .5) * 120, 6, 1 - ss(TX + .08, TX + .22, t), S);
    burst(E, t, .62, 8, ['ice', 'white', 'main'], 60); subtitle(E, GG, t, .92, blink * (1 - ss(TX + .02, TX + .12, t)));
  },
  light(t, E) { const n = E.big.g.length; let f = 0, fx = 0; E.big.g.forEach((g, i) => { const h = hit(t, .16 + (n > 1 ? i / (n - 1) : 0) * .46, 16); if (h > f) { f = h; fx = g.x; } }); return { x: .12 * Math.sin(t * 3), flash: f * .62 + peak(t, TX + .04, .05) * .8, fx: t < 1.2 ? fx : 0, streak: peak(t, TX + .05, .07) * 1.2, rays: .95, glow: 1.05 }; }
},
{
  id: 'ksztalty', name: 'Kształty', desc: 'Litery wpadają z góry, a wokół latają kolorowe figury', color: '#12d6b0', texture: 5, wave: [1.10, .60], thumb: 1.9, glint: 9,
  palette: { white: [.93, 1, .98], ice: [.52, .96, .92], main: [.05, .78, .76], deep: [.08, .30, .92], alt: [1, .42, .52] }, fast: [[.1, .95], [2.0, 2.5]],
  draw(E, t) {
    const T0 = .20, n = E.big.g.length, G = cam(t, T0, { z0: -.14, z: .07, y0: -.7, y: .34, x0: .4, x: -.10, dy: .32 }), wx = Math.min(1, E.DW / 1500), out = inExpo(clamp((t - TX + .02) / .26));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(i + 3) * .4, e = outExpo((t - .34 - (i % 5) * .03) / .7), r = (330 + rnd(i + 13) * 300) * e * (1 - out), k = [4, 5, 6, 3][i % 4], s = 13 + rnd(i + 23) * 15, bob = Math.sin(t * 2.4 + i * 1.7) * 14;
      if (e > 0) E.shape(k, chain(Tr(Math.cos(a) * r * 1.25 * wx, Math.sin(a) * r * .66 + bob, (rnd(i + 33) - .3) * 500), RZ(t * (rnd(i + 43) - .5) * 5 + (1 - e) * 5), RY(t * (rnd(i + 53) - .5) * 4)), [s, s], E.pal[['ice', 'alt', 'main', 'white', 'deep'][i % 5]], ss(0, .06, t - .34) * (1 - ss(.8, 1, out)), i % 3 === 0 ? 1 : 0); }
    E.big.g.forEach((g, i) => { const f = n > 1 ? i / (n - 1) : 0, d = t - T0 - f * .36, p = clamp(d / .20), k = 1 - p ** 3, b = d > .20 ? Math.exp(-(d - .20) * 9) * Math.sin((d - .20) * 30) : 0, o = clamp((t - TX + .10 - f * .12) / .24), po = o < .35 ? 1 + .16 * Math.sin(o / .35 * Math.PI) : 1 - ss(.35, 1, o);
      E.solid(g, chain(G, Tr(g.x, g.y - g.S[1] * .30 + k * 90, k * 1050), RZ(k * (rnd(i) - .5) * 1.6), Sc((1 + b * .20) * po, (1 - b * .26) * po), Tr(0, g.S[1] * .30)), { op: ss(0, .35, p) * (1 - ss(.85, 1, o)), heat: hit(t, T0 + f * .36 + .20, 12) * .45 });
      const h = (d - .20) / .32; if (h > 0 && h < 1) E.shape(1, chain(G, Tr(g.x, -E.big.cap * .5), RX(1.2)), [20 + 110 * outExpo(h), 20 + 110 * outExpo(h)], E.pal.ice, (1 - h) * .7, 3 * (1 - h)); });
    subtitle(E, G, t, .90, 1 - ss(TX - .04, TX + .10, t));
  },
  light: t => ({ x: mix(-.15, .15, ss(.3, 2, t)), flash: peak(t, TX + .25, .045) * .8, streak: hit(t, .40, 6) * .5 + peak(t, TX + .25, .05) * .8, rays: .55, glow: 1.0 })
}
];
})();
