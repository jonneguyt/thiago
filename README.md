# Thiago's Pokéwereld

Kleine, speelse oefenspelletjes voor Thiago (5 jaar), in het Nederlands, voor op de iPad.

## Lezen en rekenen

Het spel opent bij **Lezen**. Tik op **Rekenen** voor Tellen, Sommen, Keer, Hoeveel is, Buurgetallen en Meer of minder.

- **Mini-avonturen** bevat vier korte verhalen. Lees samen de eerste zin, laat hem de volgende proberen en tik op **Kijk!** om de tekening te zien. De luidspreker leest de zin voor. Het vierde verhaal verschijnt bij **Woordjes lezen** vanaf niveau 4.
- **Mijn boekjes** bewaart elk verhaal zodra de laatste tekening te zien is. Je kunt het zo vaak teruglezen als je wilt.
- Bij **Lees en doe** kiest hij wat de vos doet.
- Bij **Woorddetective** hoort hij een woord en kiest hij uit drie woorden die op elkaar lijken.
- Bij **Maak het woord** zegt hij het woord na en legt hij de klanken van links naar rechts. De oe in boek blijft bij elkaar.
- Bij **Woordjes lezen** zoekt hij het plaatje bij het woord of andersom. Bij **Zoek het woord** zoekt hij in een tekening.
- Met **Klanken** en **Sorteren** oefent hij de eerste en laatste klank.

Begin met een paar bekende woorden. Doe één woord voor, zoem het samen en laat hem daarna zelf lezen. Bij **Woordjes lezen** komen na de korte woorden eerst aa, oo, ee, oe en ui, elk in een eigen stap. Bekende woorden blijven terugkomen. Elke spelvorm heeft een eigen niveau. Kies het startniveau in het ouderoverzicht.

Elk goed antwoord geeft een Pokébal, ook na hulp. Bij acht ballen vangt hij een Pokémon. Na vier zelfstandige antwoorden achter elkaar die meteen goed zijn gaat het niveau omhoog. Een voorbeeld onderbreekt die reeks en telt niet als fout. De opdracht nog eens horen mag altijd. Bij twee flinke missers of vier vragen met een tweede poging in de laatste zes vragen gaat het niveau omlaag. De boekjes hebben geen score of tijdslimiet.

Open de gewone site één keer met wifi in Safari en laat de bestanden laden. Daarna kun je ook zonder internet spelen. Een testlink via GitHack werkt online en houdt de voortgang gescheiden van die op de gewone site.

Op de pagina "Voortgang voor ouders" staan per dag en per spel de niveaus, wat makkelijk ging, wat nog lastig is,
de stemkeuze, de letter van de week en knoppen om de geschiedenis te wissen. Voortgang wordt op het apparaat zelf bewaard.

## Geluid

Ga naar **Voortgang voor ouders → Luisterstand**. Je keuze blijft op dit apparaat staan.

- **Zelf lezen** is de standaard. Woordjes lezen, Zoek het woord, Lees en doe en de boekjes beginnen zonder stem. Tik op 🔊 voor het woord of de zin, of op 🐝 om mee te zoemen. Na een verkeerde keuze vervaagt het plaatje. Na twee pogingen lichten de klanken of de woorden op. Hij bepaalt zelf of hij wil luisteren.
- **Samen oefenen** leest opdrachten en boekjes voor en geeft gesproken feedback.
- **Stil** zet alle geluid uit. Woorddetective toont dan het voorbeeldwoord en telt het antwoord als oefenen met hulp. Bij Maak het woord blijft het plaatje zichtbaar. De geluidsknop op het startscherm wisselt tussen Stil en de vorige luisterstand.

Bij Zelf lezen hoor je in Woorddetective, Maak het woord en Klanken alleen het gevraagde woord. In Sorteren hoor je ook de voorbeelden. Zet **Rekenen voorlezen** aan voor automatische uitleg en feedback bij rekenen. Met de luidspreker kun je een rekenopdracht ook zelf laten voorlezen.

Je kunt de stem, de korte geluidseffecten en de muziek bij de vangst apart uitzetten. De muziek speelt alleen bij een vangst. Alle effecten worden op het apparaat gemaakt.

## Stem

De pagina gebruikt de Nederlandse stem van de iPad. Het mooiste is een "Verbeterde" stem:
Instellingen → Toegankelijkheid → Gesproken materiaal → Stemmen → Nederlands → Xander of Claire (Verbeterd) downloaden.

Bij **Zoem mee** lichten de klanken op terwijl de computerstem ze laat horen. Daarna hoor je het hele woord. Bij lastige spelling of ontbrekende klanken hoor je alleen het hele woord. Voor nieuwe woorden en verhalen is een Nederlandse apparaatstem nodig. Zonder geluid kun je het voorbeeld samen lezen.

## Testen

Pas de verhalen en woordgroepen aan in `BOOKS`, `ACTIONS` en `CASES` in `app.html`. Bouw de site met `python3 tools/build_pages.py`. Voer daarna `node tools/test_reading.mjs` uit om de niveaus, woordkeuze, klanken en bestaande voortgang te controleren.

## Bestanden

- `index.html`: de site (gebouwd uit `app.html` met `python3 tools/build_pages.py`).
- `app.html`: dezelfde pagina zonder `<head>`, voor de Claude-versie.
- `schaak/`: Thiago's Schaakavontuur, te openen via https://jonneguyt.github.io/thiago/schaak/
- `img/`: Pokémon-plaatjes (officiële artwork via PokeAPI, alleen voor privégebruik).
- `voice.json`: optionele computerstem (Piper, stem nl rdh, CC0), gemaakt met `tools/make_voice.py`. Zinnen die er niet in staan (nieuwe woorden en Pokémon) leest de stem van de iPad voor.
- `sw.js`: bewaart de site op het apparaat voor gebruik zonder internet; wordt geschreven door `tools/build_pages.py`.
- `klank-f.mp3` en `klank-ie.mp3` vullen de bestaande klanken aan. De losse klanken zijn gemaakt met eSpeak NG (nl, `[[fff]]` en `[[i:]]`).
