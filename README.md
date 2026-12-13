# Thiago's Pokéwereld

Kleine, speelse oefenspelletjes voor Thiago (5 jaar), in het Nederlands, voor op de iPad.

- **Tellen**: tel de Pokémon (tot 5, 10, 15, 20).
- **Sommen**: plus- en minsommen met Pokéballen.
- **Eerste klank**: met welke klank begint het woord? Met een letter van de week.
- **Woordjes lezen**: lees een woord en kies het plaatje, of kies bij een plaatje het goede woord uit drie die op elkaar lijken.
- **Zoek het woord**: lees een woord (zon, gras, de rode auto) en tik het aan in het plaatje.
- Verder: Keer, Hoeveel is, Buurgetallen, Meer of minder en Sorteren.

Elk goed antwoord geeft een Pokébal; bij 8 ballen vangt hij een nieuwe Pokémon voor zijn Pokédex (80 in totaal).
Een vraag die fout ging komt even later en de volgende keer nog eens terug. Het niveau gaat omhoog na vier keer achter elkaar
in één keer goed, en pas omlaag als hij twee van de laatste zes vragen echt niet wist.

De site werkt ook zonder internet: open hem één keer met wifi in Safari en wacht even, daarna staat alles op het apparaat (`sw.js`).
Op de pagina "Voortgang voor ouders" staan per dag en per spel de niveaus, wat makkelijk ging, wat nog lastig is,
de stemkeuze, de letter van de week en knoppen om de geschiedenis te wissen. Voortgang wordt op het apparaat zelf bewaard.

## Stem

De pagina gebruikt de Nederlandse stem van de iPad. Het mooiste is een "Verbeterde" stem:
Instellingen → Toegankelijkheid → Gesproken materiaal → Stemmen → Nederlands → Xander of Claire (Verbeterd) downloaden.

## Bestanden

- `index.html`: de site (gebouwd uit `app.html` met `python3 tools/build_pages.py`).
- `app.html`: dezelfde pagina zonder `<head>`, voor de Claude-versie.
- `schaak/`: Thiago's Schaakavontuur, te openen via https://jonneguyt.github.io/thiago/schaak/
- `img/`: Pokémon-plaatjes (officiële artwork via PokeAPI, alleen voor privégebruik).
- `voice.json`: optionele computerstem (Piper, stem nl rdh, CC0), gemaakt met `tools/make_voice.py`. Zinnen die er niet in staan (nieuwe woorden en Pokémon) leest de stem van de iPad voor.
- `sw.js`: bewaart de site op het apparaat voor gebruik zonder internet; wordt geschreven door `tools/build_pages.py`.
