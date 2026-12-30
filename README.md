# IDENT

Aplikacja na Windows, która robi identy z Twoim nickiem. Wybierasz ident, wpisujesz nick, zmieniasz kolor i pobierasz gotowy film (MOV bez tła albo MP4, 60 FPS).

**Pobieranie:** zakładka [Releases](../../releases).

## Dla programisty

```
npm install
npm start            # uruchamia aplikację
npm run selftest     # eksportuje każdy ident i robi zrzuty ekranu do selftest-out/
npm run dist         # buduje .exe do dist/
```

- `src/renderer/styles.js` — lista identów; nowy ident to nowy wpis w tablicy
- `src/renderer/engine.js` — rysowanie (litery, kształty, światło)
- `src/renderer/app.js` — galeria, edytor, pobieranie
- `src/main/main.js` — okno, zapis plików, aktualizacje

**Nowa wersja:** zmień `version` w `package.json` i listę w `ZMIANY.md`, uruchom `npm run pack` i wypchnij na `main`. Aplikacja przy starcie czyta `update/latest.json` i sama pobiera paczkę z nowym wyglądem i identami. Zmiany w `src/main` wymagają nowego `.exe` (podbij `SHELL` w `updates.js` i `minShell` w `tools/pack.js`).

Czcionki Archivo Black, Anton, Montserrat i Inter są na licencji OFL. Filmy zapisuje [FFmpeg](https://ffmpeg.org) (GPL), dołączony przez `ffmpeg-static`.

**Spotify:** `native/spotify.cpp` steruje odpalonym Spotify przez sterowanie multimediami Windowsa (`native/build.sh` buduje `ident-spotify.exe`). Bez konta i bez haseł. `src/renderer/native/ext.js` łączy go z oknem i też przychodzi w aktualizacjach.

**Scena „Gra”:** `tools/scena/vox.cpp` renderuje `src/renderer/media/gra.webm`.
