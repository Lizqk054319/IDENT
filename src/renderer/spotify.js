(() => {
'use strict';
// Pamięć na filmiki użytkownika (zostają na komputerze)
const db = () => new Promise((ok, no) => { const r = indexedDB.open('ident', 1); r.onupgradeneeded = () => r.result.createObjectStore('pliki'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('pliki', mode), r = f(t.objectStore('pliki')); t.oncomplete = () => { ok(r.result); d.close(); }; t.onerror = t.onabort = () => { no(t.error); d.close(); }; }); };
window.IdentStore = {
  get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)).catch(() => {}),
  pick: () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/mp4,video/webm,.mp4,.webm,.mov,.mkv'; i.onchange = () => ok(i.files[0] || null); i.oncancel = () => ok(null); i.click(); })
};
const I = { note: '<svg viewBox="0 0 24 24"><path d="M9 3v11.3A4 4 0 1 0 11 18V8h7V3z"/></svg>', prev: '<svg viewBox="0 0 24 24"><path d="M5 4h3v16H5zM20 4v16L9 12z"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M16 4h3v16h-3zM4 4v16l11-8z"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M7 3.5v17L20.5 12z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>', vol: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zM15 8.5v7a4 4 0 0 0 0-7zM15 3.5v2.2a6.5 6.5 0 0 1 0 12.6v2.2a8.7 8.7 0 0 0 0-17z"/></svg>', find: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>' };
let box, bg, st, save, s = { running: false, vol: -1 }, cover = null, coverKey = '', at = 0, holdSeek = false, volUntil = 0, seekUntil = 0, closeT, vidUrl = null, layers = [];
const q = x => box.querySelector(x), esc = t => { const d = document.createElement('i'); d.textContent = t; return d.innerHTML; };
const mmss = ms => { const x = Math.max(0, Math.floor(ms / 1000)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
const fillR = (r, p) => { r.value = p; r.style.setProperty('--p', p / r.max * 100 + '%'); };
const cmd = (c, v) => window.api.call && window.api.call('spotify:cmd', c, v);
const view = () => !window.api.call ? 'old' : s.error === 'helper' || s.error === 'smtc' ? 'bad' : !s.running ? 'off' : s.title ? 'on' : 'idle';
let shown = '';
function build() {
  const v = view(); if (v === shown) return; shown = v; const f = q('.full');
  const txt = { old: ['Potrzebny nowy plik IDENT', 'Spotify działa od wersji 0.4.0 pliku .exe.'], bad: ['Nie mogę połączyć się ze Spotify', 'Uruchom IDENT jeszcze raz. Działa na Windowsie 10 i 11.'], off: ['Spotify jest wyłączone', 'Odpal je, a IDENT sam się połączy. Bez logowania.'], idle: ['Spotify nic nie gra', 'Puść coś w Spotify albo wyszukaj poniżej.'] }[v];
  f.innerHTML = (v === 'on' ? `<div class="now"><div class="cov"></div><div><b></b><span></span></div></div><div class="bar2"><output></output><input type="range" class="seek" min="0" max="1000" aria-label="Przewijanie"><output></output></div>
    <div class="ctl"><button class="pv" aria-label="Poprzednia">${I.prev}</button><button class="pp"></button><button class="nx" aria-label="Następna">${I.next}</button><label class="vol">${I.vol}<input type="range" min="0" max="100" aria-label="Głośność Spotify"></label></div>`
    : `<div class="off"><b>${txt[0]}</b><p>${txt[1]}</p>${v === 'off' || v === 'idle' ? '<button class="op">Otwórz Spotify</button>' : ''}</div>`)
    + (v === 'on' || v === 'idle' || v === 'off' ? `<form><input placeholder="Szukaj piosenki w Spotify" maxlength="100" aria-label="Szukaj w Spotify"><button aria-label="Szukaj">${I.find}</button></form>` : '')
    + '<div class="bgs" role="group" aria-label="Tło aplikacji"><button data-m="off">Zwykłe tło</button><button data-m="cover">Z okładki</button><button data-m="video" title="Kliknij jeszcze raz, żeby zmienić filmik">Mój filmik</button></div>';
  if (v === 'on') {
    q('.pv').onclick = () => cmd('prev'); q('.nx').onclick = () => cmd('next'); q('.pp').onclick = () => { s.pos = pos(); at = performance.now(); s.playing = !s.playing; cmd('toggle'); paint(); };
    const k = q('.seek'); k.oninput = () => { holdSeek = true; fillR(k, k.value); q('.bar2 output').textContent = mmss(k.value / 1000 * s.dur); }; k.onchange = () => { s.pos = k.value / 1000 * s.dur; at = performance.now(); seekUntil = at + 1500; holdSeek = false; cmd('seek', s.pos); };
    let vt = 0; const vo = q('.vol input'); vo.oninput = () => { s.vol = +vo.value; volUntil = performance.now() + 2200; fillR(vo, vo.value); clearTimeout(vt); vt = setTimeout(() => cmd('vol', vo.value), 40); };
  }
  if (q('.op')) q('.op').onclick = () => window.api.call('spotify:open');
  if (q('form')) q('form').onsubmit = e => { e.preventDefault(); const t = q('form input').value.trim(); if (t) window.api.call('spotify:search', t); };
  q('.bgs').onclick = async e => { const m = e.target.dataset.m; if (!m) return; if (m === 'video') { const again = st.bgMode === 'video'; let b = again ? null : await IdentStore.get('tlo').catch(() => null); if (!b) { b = await IdentStore.pick(); if (!b) return; await IdentStore.set('tlo', b).catch(() => {}); } setVid(b); } st.bgMode = m; save(); refresh(); };
  coverDone = null; paint(); requestAnimationFrame(() => box.style.setProperty('--h', f.offsetHeight + 'px'));
}
let coverDone = null;
const pos = () => Math.min(s.dur || 0, (s.pos || 0) + (s.playing ? performance.now() - at : 0));
const curCover = () => cover && coverKey === `${s.title}\n${s.artist}\n${s.album}` ? cover : null;
function paint() {
  if (shown !== 'on') { box.classList.remove('gra'); q('.mini').innerHTML = I.note; mbg(); return; }
  box.classList.toggle('gra', !!s.playing); q('.now b').textContent = s.title; q('.now span').textContent = s.artist || s.album; q('.now b').title = s.title;
  q('.pp').innerHTML = s.playing ? I.pause : I.play; q('.pp').setAttribute('aria-label', s.playing ? 'Pauza' : 'Graj');
  const c = curCover(); if (coverDone !== (c || '-')) { coverDone = c || '-'; q('.cov').innerHTML = c ? `<img alt="" src="${c}">` : I.note; q('.mini').innerHTML = c ? `<img alt="" src="${c}">` : I.note; }
  q('.seek').disabled = !s.canSeek || !(s.dur > 0); const vo = q('.vol input'); vo.disabled = s.vol < 0; if (performance.now() > volUntil) fillR(vo, Math.max(0, s.vol)); mbg(); tick();
}
function tick() { if (shown !== 'on' || holdSeek) return; const p = pos(), o = box.querySelectorAll('.bar2 output'); o[0].textContent = mmss(p); o[1].textContent = s.dur > 0 ? mmss(s.dur) : ''; fillR(q('.seek'), s.dur > 0 ? p / s.dur * 1000 : 0); }
// ---- Tło ----
let bgKey = null;
function setVid(b) { if (vidUrl) URL.revokeObjectURL(vidUrl); vidUrl = URL.createObjectURL(b); bgKey = null; }
function swap(el) { bg.append(el); layers.push(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); while (layers.length > 1) { const o = layers.shift(); o.classList.remove('in'); setTimeout(() => o.remove(), 1700); } }
function mbg() {
  const m = st.bgMode || 'off', key = m === 'video' ? vidUrl : m === 'cover' ? curCover() || (s.title && layers.length ? bgKey : null) : null, on = !!key;
  bg.classList.toggle('on', on); document.body.classList.toggle('hasbg', on); if (!on || key === bgKey) { if (!on) { bgKey = null; if (m === 'off' || m === 'video') { layers.splice(0).forEach(o => setTimeout(() => o.remove(), 1200)); } } return; } bgKey = key;
  if (m === 'video') { const v = document.createElement('video'); v.muted = v.loop = v.autoplay = true; v.src = key; v.onerror = () => { st.bgMode = 'off'; IdentStore.del('tlo'); save(); refresh(); }; swap(v); }
  else { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 96; c.height = 60; c.getContext('2d').drawImage(im, 0, im.height * .18, im.width, im.height * .64, 0, 0, 96, 60); swap(c); }; im.src = key; }
}
function refresh() { box.querySelectorAll('.bgs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === (st.bgMode || 'off'))); mbg(); }
function got(m) { if (m.cover) { cover = m.cover; coverKey = m.for; } else { const now = performance.now(), old = s; s = m; if (now < volUntil) s.vol = old.vol; if (now < seekUntil && old.title === m.title) s.pos = old.pos + (old.playing ? now - at : 0); at = now; } build(); paint(); refresh(); }
window.IdentSpotify = {
  refresh, async init(b, g, state, saver) {
    box = b; bg = g; st = state; save = saver; box.innerHTML = `<button class="mini" aria-label="Otwórz okienko Spotify">${I.note}</button><div class="full"></div>`;
    const open = () => { clearTimeout(closeT); if (!box.classList.contains('open')) { box.classList.add('open'); box.style.setProperty('--h', q('.full').offsetHeight + 'px'); } }, close = () => { clearTimeout(closeT); closeT = setTimeout(() => { if (!box.matches(':hover') && !holdSeek && !box.contains(document.activeElement === document.body ? null : document.activeElement)) box.classList.remove('open'); }, 320); };
    box.onmouseenter = open; box.onmouseleave = () => { const a = document.activeElement; if (box.contains(a) && !(a.matches('form input') && a.value)) a.blur(); close(); }; q('.mini').onclick = q('.mini').onfocus = open; box.addEventListener('focusout', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { e.stopPropagation(); document.activeElement.blur(); box.classList.remove('open'); } }, true);
    if (st.bgMode === 'video') { const v = await IdentStore.get('tlo').catch(() => null); if (v) setVid(v); else st.bgMode = 'off'; }
    build(); refresh(); setInterval(tick, 500); if (!window.api.call) return;
    window.api.onExt((n, d) => { if (n === 'spotify') got(d); }); const r = await window.api.call('spotify:state'); if (!r) return; if (r.cover) got(r.cover); got(r.state);
    if (r.demo) { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 300, 300); gr.addColorStop(0, '#ff5fa2'); gr.addColorStop(.5, '#6a3df0'); gr.addColorStop(1, '#12b8ff'); x.fillStyle = gr; x.fillRect(0, 0, 300, 300); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(150, 60); x.lineTo(205, 140); x.lineTo(150, 245); x.lineTo(95, 140); x.fill(); got({ cover: c.toDataURL(), for: `${r.state.title}\n${r.state.artist}\n${r.state.album}` }); }
  }
};
})();
