# Schafkopf-Karten

Komplettes Schafkopf-Blatt (32 Karten + Rückseite) im Stil des doppelköpfigen bayerisch/fränkischen Bildes –
**ohne Bilddateien**, alles wird per JavaScript als Inline-SVG gezeichnet und per CSS dargestellt.

## Das Blatt

<table>
  <tr>
    <th></th>
    <th>Sau</th>
    <th>König</th>
    <th>Ober</th>
    <th>Unter</th>
    <th>10</th>
    <th>9</th>
    <th>8</th>
    <th>7</th>
  </tr>
  <tr>
    <th>Eichel</th>
    <td><img src="output/01_eichel_sau.png" width="80" height="137" alt="Eichel Sau"></td>
    <td><img src="output/02_eichel_koenig.png" width="80" height="137" alt="Eichel König"></td>
    <td><img src="output/03_eichel_ober.png" width="80" height="137" alt="Eichel Ober"></td>
    <td><img src="output/04_eichel_unter.png" width="80" height="137" alt="Eichel Unter"></td>
    <td><img src="output/05_eichel_10.png" width="80" height="137" alt="Eichel 10"></td>
    <td><img src="output/06_eichel_9.png" width="80" height="137" alt="Eichel 9"></td>
    <td><img src="output/07_eichel_8.png" width="80" height="137" alt="Eichel 8"></td>
    <td><img src="output/08_eichel_7.png" width="80" height="137" alt="Eichel 7"></td>
  </tr>
  <tr>
    <th>Gras</th>
    <td><img src="output/09_gras_sau.png" width="80" height="137" alt="Gras Sau"></td>
    <td><img src="output/10_gras_koenig.png" width="80" height="137" alt="Gras König"></td>
    <td><img src="output/11_gras_ober.png" width="80" height="137" alt="Gras Ober"></td>
    <td><img src="output/12_gras_unter.png" width="80" height="137" alt="Gras Unter"></td>
    <td><img src="output/13_gras_10.png" width="80" height="137" alt="Gras 10"></td>
    <td><img src="output/14_gras_9.png" width="80" height="137" alt="Gras 9"></td>
    <td><img src="output/15_gras_8.png" width="80" height="137" alt="Gras 8"></td>
    <td><img src="output/16_gras_7.png" width="80" height="137" alt="Gras 7"></td>
  </tr>
  <tr>
    <th>Herz</th>
    <td><img src="output/17_herz_sau.png" width="80" height="137" alt="Herz Sau"></td>
    <td><img src="output/18_herz_koenig.png" width="80" height="137" alt="Herz König"></td>
    <td><img src="output/19_herz_ober.png" width="80" height="137" alt="Herz Ober"></td>
    <td><img src="output/20_herz_unter.png" width="80" height="137" alt="Herz Unter"></td>
    <td><img src="output/21_herz_10.png" width="80" height="137" alt="Herz 10"></td>
    <td><img src="output/22_herz_9.png" width="80" height="137" alt="Herz 9"></td>
    <td><img src="output/23_herz_8.png" width="80" height="137" alt="Herz 8"></td>
    <td><img src="output/24_herz_7.png" width="80" height="137" alt="Herz 7"></td>
  </tr>
  <tr>
    <th>Schellen</th>
    <td><img src="output/25_schellen_sau.png" width="80" height="137" alt="Schellen Sau"></td>
    <td><img src="output/26_schellen_koenig.png" width="80" height="137" alt="Schellen König"></td>
    <td><img src="output/27_schellen_ober.png" width="80" height="137" alt="Schellen Ober"></td>
    <td><img src="output/28_schellen_unter.png" width="80" height="137" alt="Schellen Unter"></td>
    <td><img src="output/29_schellen_10.png" width="80" height="137" alt="Schellen 10"></td>
    <td><img src="output/30_schellen_9.png" width="80" height="137" alt="Schellen 9"></td>
    <td><img src="output/31_schellen_8.png" width="80" height="137" alt="Schellen 8"></td>
    <td><img src="output/32_schellen_7.png" width="80" height="137" alt="Schellen 7"></td>
  </tr>
</table>

<p><img src="output/33_rueckseite.png" width="80" height="137" alt="Rückseite"><br>Rückseite</p>

Die Bilder in `output/` sind die Druckdaten (56 × 100 mm + 3 mm Beschnitt, 300 dpi), erzeugt über „Alle 33 Dateien als PNG (ZIP)“ in `index.html`.

## Einbinden

```html
<link rel="stylesheet" href="schafkopf-karten.css">
<script src="schafkopf-karten.js"></script>

<schafkopf-karte farbe="herz" wert="ober"></schafkopf-karte>
<schafkopf-karte farbe="eichel" wert="sau" style="--skk-breite: 200px"></schafkopf-karte>
<schafkopf-karte verdeckt></schafkopf-karte>
```

- `farbe`: `eichel`, `gras`, `herz`, `schellen`
- `wert`: `sau`, `koenig`, `ober`, `unter`, `10`, `9`, `8`, `7`
- `verdeckt`: zeigt die Rückseite (Attribut umschalten = Karte umdrehen)
- Größe über die CSS-Variable `--skk-breite` (Seitenverhältnis 56 × 100 mm bleibt erhalten)

## JavaScript-API

```js
SchafkopfKarten.erstelle('gras', 'unter')   // → <div class="skk-karte">…</div>
SchafkopfKarten.erstelle('gras', 'unter', { verdeckt: true })
SchafkopfKarten.svg('herz', '10')           // → SVG-String
SchafkopfKarten.blatt()                     // → alle 32 Karten als {farbe, wert}
```

Hinweis zu SVG-Strings: Die Farbsymbole liegen in einem gemeinsamen `<defs>`-Block, der beim ersten
`erstelle()` bzw. `<schafkopf-karte>` automatisch in die Seite eingefügt wird.

`index.html` zeigt das komplette Blatt als Demo.

## Druckdaten (z. B. für meinspiel.de)

Der Export folgt den Layoutvorgaben von meinspiel.de:
- 3 mm Beschnitt rundherum (Dateimaß = Kartenformat + 6 mm)
- 4 mm Spielkartenrand frei, die Zeichnung wird in den Gestaltbaren Bereich eingepasst
- keine Schnittmarken, kein Kartenumriss, Rand und Beschnitt durchgehend weiß

In `index.html` gibt es dafür den Bereich „Druckdaten exportieren“ (Format, Beschnitt, Rand und dpi einstellbar).
Bei 56 × 100 mm und 300 dpi ist jede Datei 62 × 106 mm = 732 × 1252 px.

```js
const masse = SchafkopfKarten.druckMasse({ breite: 56, hoehe: 100 }); // Dateimaß, Pixel
const svg = SchafkopfKarten.druckSVG('herz', 'ober', { breite: 56, hoehe: 100 });          // SVG in mm
const png = await SchafkopfKarten.druckPNG('herz', 'ober', { dpi: 300 });                  // Blob, dpi eingetragen
const rueck = await SchafkopfKarten.druckPNG(null, null, { verdeckt: true });
const zip = await SchafkopfKarten.druckZIP({ breite: 56, hoehe: 100 }, (i, n) => {});    // 33 PNGs
SchafkopfKarten.druckAnsicht({ breite: 56, hoehe: 100 }); // Druckdialog, 1 Karte pro Seite → „Als PDF speichern“
```

Hinweis: Chrome rundet das Seitenformat beim „Als PDF speichern“ auf ganze Bildschirmpixel (Abweichung unter 0,2 mm).
Für exakte Maße die PNG-Dateien verwenden.
