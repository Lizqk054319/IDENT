const $ = i => document.getElementById(i);
window.api.onProgress(d => { $('m').classList.add('on'); $('t').textContent = 'Proszę czekać, trwa aktualizacja aplikacji'; $('s').textContent = 'Wersja ' + d.version; const p = Math.round(d.p * 100); $('i').style.width = p + '%'; $('o').textContent = p + '%'; });
