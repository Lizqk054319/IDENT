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

**Nowa wersja:** zmień `version` w `package.json` i opis w `ZMIANY.md`, zrób commit i wypchnij tag `vX.Y.Z`. GitHub Actions zbuduje i przetestuje `.exe`, a potem wystawi go w Releases.

Czcionki Archivo Black, Anton, Montserrat i Inter są na licencji OFL. Filmy zapisuje [FFmpeg](https://ffmpeg.org) (GPL), dołączony przez `ffmpeg-static`.
