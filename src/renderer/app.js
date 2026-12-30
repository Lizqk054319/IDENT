(() => {
'use strict';
const $ = id => document.getElementById(id), S = window.IDENT_STYLES;
const COLORS = [['#ff3131', 'Czerwony'], ['#ff7a1a', 'Pomarańczowy'], ['#ffc21a', 'Żółty'], ['#1fd267', 'Zielony'], ['#14cfe8', 'Turkusowy'], ['#2766ff', 'Niebieski'], ['#8b3dff', 'Fioletowy'], ['#ff3fa0', 'Różowy']];
const DEF = { sub: 'EDITED BY', subPos: 'above', font: 'Archivo Black', size: 100, glow: 100, rays: 100, dur: 25 };
const load = () => { try { return JSON.parse(localStorage.getItem('ident') || '{}'); } catch { return {}; } };
const st = Object.assign({ nick: '', color: null, one: {}, dim: 'wide', bg: 'black' }, load());
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('ident', JSON.stringify(st)); } catch {} }, 250); };
let cur = null, playing = true, clock = 0, last = 0, busy = false, stop = false;
let small, big; // dwa silniki: miniatury i edytor

const own = id => Object.assign({}, DEF, S.find(s => s.id === id).def, st.one[id]);
const cfgOf = (id, extra) => { const o = own(id); return Object.assign({ style: id, nick: st.nick.trim() || 'TwojNick', sub: o.sub, subPos: o.subPos, font: o.font, color: o.color !== undefined ? o.color : st.color, size: o.size / 100, glow: o.glow / 100, rays: o.rays / 100, dur: o.dur / 10 }, extra); };
const setOne = (k, v) => { st.one[cur] = Object.assign({}, st.one[cur], { [k]: v }); save(); };
const press = (box, f) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', f(b)));

function swatches(box, get, set) {
  const mk = (c, n, cls = '') => { const b = document.createElement('button'); b.className = 'sw ' + cls; b.title = n; b.setAttribute('aria-label', n); if (c) b.style.setProperty('--c', c); b.onclick = () => { set(c); paint(); }; box.append(b); return b; };
  const o = mk(null, 'Oryginalny kolor', 'orig'), list = COLORS.map(([c, n]) => [c, mk(c, n)]);
  const l = document.createElement('label'); l.className = 'sw own'; l.title = 'Własny kolor'; l.innerHTML = '<span aria-hidden="true">+</span><input type="color" aria-label="Własny kolor" value="#7c4dff">'; box.append(l);
  const inp = l.querySelector('input'); inp.oninput = () => { set(inp.value); paint(); };
  function paint() { const c = get(); o.setAttribute('aria-pressed', !c); let hit = !c; list.forEach(([k, b]) => { b.setAttribute('aria-pressed', k === c); hit = hit || k === c; }); l.setAttribute('aria-pressed', !hit); if (!hit) { l.style.setProperty('--c', c); inp.value = c; } else l.style.removeProperty('--c'); }
  paint(); return paint;
}

// ---- Galeria ----
const cards = []; let hover = null, hoverT = 0, dirty = [];
function buildGallery() {
  S.forEach(s => {
    const b = document.createElement('button'); b.className = 'card'; b.innerHTML = '<div class="pic"><canvas width="640" height="360"></canvas></div><div class="txt"><div><b></b><p></p></div><em>Wybierz</em></div>';
    b.querySelector('b').textContent = s.name; b.querySelector('p').textContent = s.desc; const c = { s, el: b, x: b.querySelector('canvas').getContext('2d') }; cards.push(c);
    const on = () => { if (hover !== c) { hover = c; hoverT = performance.now(); } }, off = () => { if (hover === c) { hover = null; redraw(c); } };
    b.onmouseenter = b.onfocus = on; b.onmouseleave = b.onblur = off; b.onclick = () => openEditor(s.id); $('grid').append(b);
  });
}
const redraw = c => { if (!dirty.includes(c)) dirty.push(c); };
const redrawAll = () => cards.forEach(redraw);
function drawCard(c, t, q) { small.configure(cfgOf(c.s.id, { dur: 2.5 })); small.render(t, q); c.x.clearRect(0, 0, 640, 360); c.x.drawImage(small.canvas, 0, 0); }

// ---- Edytor ----
let paintAll, paintOne;
const dims = () => st.dim === 'tall' ? [1080, 1920] : [1920, 1080];
function fitView() {
  if (!cur) return; const [w, h] = dims(), v = $('view'), k = Math.min(v.clientWidth / w, v.clientHeight / h); if (!(k > 0)) return;
  $('frame').style.width = Math.floor(w * k) + 'px'; $('frame').style.height = Math.floor(h * k) + 'px'; const s = Math.min(.667, Math.max(.334, Math.ceil(k * devicePixelRatio * 6) / 6)); if (!busy) big.resize(w, h, s);
}
function fillEditor() {
  const o = own(cur); $('edName').textContent = S.find(s => s.id === cur).name; $('edNick').value = st.nick; $('edSub').value = o.sub;
  press($('subSeg'), b => b.dataset.v === o.subPos); press($('fontSeg'), b => b.dataset.v === o.font); press($('dimSeg'), b => b.dataset.v === st.dim); press($('bgSeg'), b => b.dataset.bg === st.bg); $('view').className = 'view ' + st.bg; showClip();
  ['size', 'glow', 'rays', 'dur'].forEach(k => { const i = $(k); i.value = o[k]; i.style.setProperty('--p', (o[k] - i.min) / (i.max - i.min) * 100 + '%'); i.parentNode.querySelector('output').textContent = k === 'dur' ? (o[k] / 10).toFixed(1).replace('.', ',') + ' s' : o[k] + '%'; }); paintOne && paintOne();
}
// Podkład pod identem: scena z gry albo własny klip
let clipUrl = null;
function showClip() { const v = $('clip'), src = st.bg === 'game' ? 'media/gra.webm' : st.bg === 'own' ? clipUrl : null; if (!cur || !src) { v.pause(); return; } if (v.dataset.src !== src) { v.dataset.src = src; v.src = src; } v.play().catch(() => {}); }
async function ownClip(ask) { if (!ask && clipUrl) return true; let f = ask ? null : await IdentStore.get('klip').catch(() => null); if (!f) { f = await IdentStore.pick(); if (!f) return false; IdentStore.set('klip', f).catch(() => {}); } if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(f); return true; }
$('clip').onerror = () => { if (st.bg !== 'own' || !$('clip').dataset.src) return; delete $('clip').dataset.src; clipUrl = null; IdentStore.del('klip'); st.bg = 'game'; fillEditor(); modal({ title: 'Nie mogę otworzyć tego klipu', text: 'Wybierz plik MP4 (H.264) albo WebM. Niektóre pliki MOV i HEVC nie zadziałają.', b: ['Dobra', () => modal(null)] }); };
function openEditor(id) { document.body.classList.add('ined'); cur = id; hover = null; $('gallery').hidden = true; $('editor').hidden = false; clock = 0; setPlay(true); fillEditor(); fitView(); $('back').focus({ focusVisible: false }); }
function closeEditor() { if (busy) return; const id = cur; cur = null; document.body.classList.remove('ined'); showClip(); $('editor').hidden = true; $('gallery').hidden = false; $('nick').value = st.nick; redrawAll(); const c = cards.find(k => k.s.id === id); c && c.el.scrollIntoView({ block: 'nearest' }); }
function setPlay(p) { playing = p; $('playBtn').setAttribute('aria-label', p ? 'Pauza' : 'Odtwórz'); $('playBtn').innerHTML = p ? '<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>' : '<svg viewBox="0 0 16 16"><path d="M4 1.5 14 8 4 14.5z"/></svg>'; }

function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (busy) return;
  if (cur) {
    const cfg = cfgOf(cur); if (playing) { clock += dt; if (clock > cfg.dur + .25) clock = 0; } clock = Math.min(clock, cfg.dur + .25);
    const t = Math.min(clock, cfg.dur); big.configure(cfg); big.render(t, 4); if (document.activeElement !== $('seek') || playing) $('seek').value = t / cfg.dur * 1000; $('seek').style.setProperty('--p', t / cfg.dur * 100 + '%');
    $('time').textContent = `${t.toFixed(1).replace('.', ',')} / ${cfg.dur.toFixed(1).replace('.', ',')} s`;
  } else {
    if (hover) drawCard(hover, ((now - hoverT) / 1000) % 2.7, 3);
    const c = dirty.shift(); if (c && c !== hover) drawCard(c, c.s.thumb, 3);
  }
}

// ---- Pobieranie ----
function modal(o) { $('modal').hidden = !o; if (!o) return; $('mTitle').textContent = o.title; $('mText').textContent = o.text; $('mProg').hidden = o.p === undefined; if (o.p !== undefined) $('mProg').firstChild.style.width = o.p * 100 + '%';
  for (const [id, a] of [['mA', o.a], ['mB', o.b]]) { $(id).hidden = !a; if (a) { $(id).textContent = a[0]; $(id).onclick = a[1]; } } }
async function exportIdent(type, id = cur, extra = {}) {
  if (busy) return null; busy = true; stop = false; const [w, h] = extra.dims || dims(), cfg = Object.assign(cfgOf(id), extra.cfg), scale = extra.scale || 1; let begun = false;
  try {
    const r = await api.start({ type, w: w * scale, h: h * scale, name: extra.name || `${cfg.nick} ident ${S.find(s => s.id === id).name}${h > w ? ' TikTok' : ''}` }); if (!r) return null; begun = true;
    big.resize(w, h, scale); big.configure(cfg); const n = extra.frames || Math.round(cfg.dur * 60), t0 = performance.now();
    for (let f = 0; f < n; f++) {
      const left = f > 5 ? Math.ceil((performance.now() - t0) / f * (n - f) / 1000) : 0;
      modal({ title: 'Robię Twój ident', text: left ? `Zostało około ${left} s` : 'Zaczynam', p: f / n, a: ['Anuluj', () => { stop = true; }] });
      big.render((extra.from || 0) + f / 60, 22, true); await api.frame(big.readFrame()); await new Promise(res => setTimeout(res)); if (stop) { await api.cancel(); modal(null); return null; }
    }
    modal({ title: 'Zapisuję plik', text: 'Jeszcze chwila', p: 1 }); const d = await api.finish();
    modal({ title: 'Gotowe', text: `${d.file} (${(d.size / 1048576).toFixed(0)} MB)`, a: ['Zamknij', () => modal(null)], b: ['Pokaż w folderze', () => { api.show(); modal(null); }] }); return d;
  } catch (e) {
    if (begun) await api.cancel().catch(() => {}); modal({ title: 'Nie udało się zapisać', text: String(e.message || e).replace(/^Error invoking.*?: (Error: )?/, ''), a: ['Zamknij', () => modal(null)] }); if (window.api.selftest) throw e; return null;
  } finally { busy = false; fitView(); }
}

async function selftest() {
  const res = { ok: true, version: await api.version(), idents: [] }, wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    st.nick = 'Zażółć_1'; $('nick').value = st.nick; redrawAll(); while (dirty.length) await wait(100); await wait(400); await api.selftestShot('galeria');
    openEditor('lodowy'); clock = 1.8; setPlay(false); await wait(2500); await api.selftestShot('edytor'); st.bg = 'game'; fillEditor(); await wait(2500); await api.selftestShot('edytor gra'); $('sp').classList.add('open'); await wait(3500); await api.selftestShot('edytor spotify'); st.bgMode = 'cover'; IdentSpotify.refresh(); closeEditor(); $('gallery').scrollTop = 0; await wait(4500); await api.selftestShot('galeria spotify'); $('sp').classList.remove('open'); await wait(700); openEditor('lodowy'); clock = 1.8; setPlay(false); st.dim = 'tall'; st.bg = 'check'; setOne('color', '#ff3131'); fillEditor(); fitView(); await wait(2500); await api.selftestShot('edytor pion'); st.dim = 'wide'; st.one = {};
    if (api.selftestQuick) { await api.selftestDone(res); return; } for (const s of S) { const d = await exportIdent('mov', s.id, { scale: .5, frames: 3, from: 1.6, name: 'test ' + s.id }); if (!d || d.size < 2000 || big.gl.getError()) throw new Error('Zły plik: ' + s.id); res.idents.push([s.id, d.size]); }
    const m = await exportIdent('mp4', 'lodowy', { scale: .5, frames: 20, from: 1.6, name: 'test mp4' }); res.idents.push(['mp4', m.size]);
    const f = await exportIdent('mov', 'glitch', { frames: 3, from: 1.6, name: 'test pelny' }); res.idents.push(['1080p', f.size]);
  } catch (e) { res.ok = false; res.error = String(e.stack || e); }
  await api.selftestDone(res);
}

async function main() {
  try { await IdentEngine.loadFonts(); small = new IdentEngine(document.createElement('canvas')); small.resize(1920, 1080, 1 / 3); big = new IdentEngine($('big')); }
  catch (e) { modal({ title: 'Nie mogę uruchomić animacji', text: 'Zaktualizuj sterowniki karty graficznej i odpal IDENT jeszcze raz. ' + (e.message || e) }); if (api.selftest) api.selftestDone({ ok: false, error: String(e) }); return; }
  api.version().then(v => { $('ver').textContent = 'wersja testowa ' + v; }); $('update').onclick = () => api.openReleases();
  api.ready().then(r => { if (!r) return; if (r.needShell) { $('update').hidden = false; $('update').textContent = `Pobierz nową wersję ${r.needShell}`; } if (r.news && !api.selftest) modal({ title: `Co nowego w ${r.news.version}`, text: r.news.notes.map(n => '• ' + n).join('\n'), b: ['Super', () => modal(null)] }); });
  buildGallery(); $('nick').value = st.nick; $('nick').oninput = e => { st.nick = e.target.value; save(); redrawAll(); };
  paintAll = swatches($('swAll'), () => st.color, c => { st.color = c; S.forEach(s => { if (st.one[s.id]) delete st.one[s.id].color; }); save(); redrawAll(); });
  paintOne = swatches($('swOne'), () => cur ? cfgOf(cur).color : null, c => setOne('color', c));
  $('back').onclick = closeEditor; $('edNick').oninput = e => { st.nick = e.target.value; save(); }; $('edSub').oninput = e => setOne('sub', e.target.value);
  const seg = (id, k) => { $(id).onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) { k(v); fillEditor(); fitView(); } }; }; seg('subSeg', v => setOne('subPos', v)); seg('fontSeg', v => setOne('font', v)); seg('dimSeg', v => { st.dim = v; save(); });
  $('bgSeg').onclick = async e => { const v = e.target.dataset.bg; if (!v || (v === 'own' && !await ownClip(st.bg === 'own'))) return; st.bg = v; save(); fillEditor(); };
  if (st.bg === 'own') { const f = await IdentStore.get('klip').catch(() => null); if (f) clipUrl = URL.createObjectURL(f); else st.bg = 'game'; }
  ['size', 'glow', 'rays', 'dur'].forEach(k => { $(k).oninput = e => { setOne(k, +e.target.value); fillEditor(); }; }); $('reset').onclick = () => { delete st.one[cur]; save(); fillEditor(); };
  $('playBtn').onclick = () => setPlay(!playing); $('seek').oninput = e => { setPlay(false); clock = e.target.value / 1000 * cfgOf(cur).dur; };
  $('dlMov').onclick = () => exportIdent('mov'); $('dlMp4').onclick = () => exportIdent('mp4');
  addEventListener('resize', fitView); addEventListener('keydown', e => { if (!cur || busy || !$('modal').hidden) return; if (e.key === 'Escape') closeEditor(); else if (e.key === ' ' && !/INPUT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); setPlay(!playing); } });
  IdentSpotify.init($('sp'), $('bg'), st, save); redrawAll(); requestAnimationFrame(loop); if (api.selftest) selftest();
}
main();
})();
