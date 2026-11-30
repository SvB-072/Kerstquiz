# Kerstquiz

Eén motor, twee quizzen (Familie 1 en Familie 2). Statische site, geen build nodig.

- **tv-scherm**: `#/screen/CODE` (grote letters, timer, scorebord, geluid)
- **quizmaster**: `#/host/CODE` (volgende vraag, punten corrigeren, geluidsknoppen voor je assistent)
- **telefoon**: `#/play/CODE` (QR-code op het tv-scherm, kies je duo en antwoord)

## Zonder telefoons (werkt direct)
Laat `config.js` leeg. Open de site, kies een quiz, klik "Open tv-scherm" en sleep dat venster naar de tv.
Duo's schrijven op papier, jij tikt de punten in de tabel (✓ / ✗ / ±25).

## Met telefoons (Firebase, gratis)
1. Ga naar https://console.firebase.google.com en maak een project (Analytics uit).
2. Bouwen > **Realtime Database** > Database maken (regio europe-west1) > start in vergrendelde modus.
3. Tabblad **Regels**, plak dit en publiceer:
   ```json
   { "rules": { "kq": { "$room": { ".read": true, ".write": true } } } }
   ```
   Iedereen met de 4-letter code kan meeschrijven. Prima voor een familiequiz, verwijder het project na de feestdagen.
4. Projectinstellingen > Je apps > Web-app toevoegen (`</>`) en kopieer de config.
5. Vul `apiKey`, `authDomain`, `databaseURL` en `projectId` in `config.js` in.
6. Zet de site online (GitHub Pages: Settings > Pages > branch `main`, map `/`). Telefoons hebben https nodig.

## Op de avond zelf
1. Laptop aan de tv (HDMI of Chromecast-tab). Open de site, kies de quiz en klik "Open tv-scherm". Sleep dat venster naar de tv.
2. Klik op het tv-scherm één keer op de gele balk onderin voor geluid.
3. Duo's scannen de QR-code en kiezen hun naam. Eén telefoon per duo is genoeg.
4. De assistent (Thirza of Lenthe) bedient de geluidsknoppen in het quizmaster-venster: gong bij de start, drumroll voor het antwoord.
5. Telefoon valt uit? Gebruik de knoppen ✓ / ✗ in de tabel om zelf punten te geven.

## Vragen en duo's aanpassen
Alles staat in `tools/make_content.py`. Pas aan en draai:
```
python3 tools/make_content.py
python3 tools/check_overlap.py
```
`check_overlap.py` vergelijkt Familie 1 en 2 op dubbele antwoorden en gelijkende vragen.
Duo's staan bovenaan elke quiz in `make_content.py` onder `"duos"`.

## Vraagtypen
`mc` (meerkeuze, snelheidsbonus tot +50), `est` (schatting, dichtstbij wint, exact = 150), `open` (tekst, auto-check), `task` (opdracht, quizmaster geeft punten).
Een ronde met `"multiplier": 2` telt dubbel. Voor foto's: zet een plaatje in `media/` en voeg `"media": {"type":"image","src":"media/x.jpg","zoom":true}` toe aan een vraag.
