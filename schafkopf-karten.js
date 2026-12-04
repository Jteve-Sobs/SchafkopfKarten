/*!
 * Schafkopf-Karten – bayerisches/fränkisches Blatt (doppelköpfig), komplett aus Code
 * Keine Bilddateien: alle Karten werden als Inline-SVG erzeugt.
 *
 * Verwendung:
 *   <link rel="stylesheet" href="schafkopf-karten.css">
 *   <script src="schafkopf-karten.js"></script>
 *   <schafkopf-karte farbe="herz" wert="ober"></schafkopf-karte>
 *   <schafkopf-karte verdeckt></schafkopf-karte>
 *
 *   // oder per JS:
 *   const el = SchafkopfKarten.erstelle('eichel', 'sau');
 *   document.body.append(el);
 *
 * Farben: eichel, gras, herz, schellen
 * Werte:  sau, koenig, ober, unter, 10, 9, 8, 7
 */
(function (global) {
  'use strict';

  const W = 560, H = 1000, MID = 500;
  const FARBEN = ['eichel', 'gras', 'herz', 'schellen'];
  const WERTE = ['sau', 'koenig', 'ober', 'unter', '10', '9', '8', '7'];
  const INDEX = { sau: 'A', koenig: 'K', ober: 'O', unter: 'U', '10': '10', '9': '9', '8': '8', '7': '7' };
  const NAMEN = {
    farbe: { eichel: 'Eichel', gras: 'Gras', herz: 'Herz', schellen: 'Schellen' },
    wert: { sau: 'Sau', koenig: 'König', ober: 'Ober', unter: 'Unter', '10': 'Zehn', '9': 'Neun', '8': 'Acht', '7': 'Sieben' }
  };

  const C = {
    ink: '#1d1a17',
    red: '#e2252b', redDark: '#9c1419', redDot: '#b0161c',
    yellow: '#f8cd1f', yellowDark: '#c08f0a',
    green: '#22a038', greenLight: '#62c04c', greenDark: '#0f5a22',
    blue: '#46b3e8', blueDark: '#1b6aa3', navy: '#2b55a6',
    skin: '#fcdcc0', skinShade: '#cf8a64', lip: '#cf5a55', iris: '#5b7f9b',
    hair: '#e8b445', hairLight: '#f5d27c', hairDark: '#8a5a10',
    gold: '#f5c62c', goldLight: '#fde58a', goldDark: '#a06c0a',
    white: '#ffffff', fur: '#fdfdf9', lace: '#eef7fc', laceShade: '#7fb4d6',
    brown: '#a36a33', brownLight: '#d8b07a', brownDark: '#5e3615',
    steel: '#cfdbe6', steelDark: '#6f8396'
  };

  /* ------------------------------------------------------------------ *
   * Gemeinsame Definitionen (Farbsymbole, Stich-Schraffuren) – einmal pro Seite
   * ------------------------------------------------------------------ */
  const HERZ = 'M0,46 C-5,36 -36,12 -36,-14 C-36,-34 -25,-44 -13,-43 C-6,-42 -1,-35 0,-28 C1,-35 6,-42 13,-43 C25,-44 36,-34 36,-14 C36,12 5,36 0,46Z';
  const BLATT = 'M0,-46 C6,-36 38,-20 38,4 C38,24 22,32 8,27 C4,25 1,21 0,19 C-1,21 -4,25 -8,27 C-22,32 -38,24 -38,4 C-38,-20 -6,-36 0,-46Z';
  const NUSS = 'M-13,4 V-30 C-13,-52 13,-52 13,-30 V4Z';
  const KELCH = 'M-27,6 H27 C27,26 14,33 0,33 C-14,33 -27,26 -27,6Z';

  function schellenBlaetter() {
    let s = '';
    [-26, 26, -13, 13, 0].forEach(x => {
      s += `<path d="M${x - 9},13 C${x - 10},24 ${x - 5},32 ${x},37 C${x + 5},32 ${x + 10},24 ${x + 9},13Z" fill="${C.green}" stroke="${C.ink}" stroke-width="1.1"/>` +
        `<path d="M${x},16 V33" stroke="${C.greenDark}" stroke-width="1.2"/>`;
    });
    return s;
  }

  const verlauf = (id, x1, y1, x2, y2, ab) =>
    `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="${ab}" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
  const maske = (id, g) =>
    `<mask id="${id}" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox" x="0" y="0" width="1" height="1"><rect width="1" height="1" fill="url(#${g})"/></mask>`;
  const SEITEN = { r: [0, 0, 1, 0], l: [1, 0, 0, 0], u: [0, 0, 0, 1], o: [0, 1, 0, 0], ru: [0, 0, 1, 1], lu: [1, 0, 0, 1] };
  let masken = '';
  for (const [k, v] of Object.entries(SEITEN)) {
    masken += verlauf(`skk-g-${k}`, ...v, 0.42) + maske(`skk-m-${k}`, `skk-g-${k}`);
    masken += verlauf(`skk-g2-${k}`, ...v, 0.74) + maske(`skk-m2-${k}`, `skk-g2-${k}`);
  }
  // Rundung: beide Seiten schattiert (Zylinder) und Glanzlicht oben links
  masken += '<linearGradient id="skk-g-lr" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".26" stop-color="#000"/><stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>' + maske('skk-m-lr', 'skk-g-lr');
  masken += '<linearGradient id="skk-g-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#000"/></linearGradient>' + maske('skk-m-gl', 'skk-g-gl');

  const DEFS = `
  <pattern id="skk-hv" width="4.6" height="10" patternUnits="userSpaceOnUse"><rect width="1.5" height="10" fill="#000" fill-opacity=".45"/></pattern>
  <pattern id="skk-hh" width="10" height="4.6" patternUnits="userSpaceOnUse"><rect width="10" height="1.4" fill="#000" fill-opacity=".3"/></pattern>
  <pattern id="skk-sv" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="1" height="3.4" fill="#000" fill-opacity=".72"/></pattern>
  <pattern id="skk-sk" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="1" height="3.4" fill="#000" fill-opacity=".7"/><rect width="3.4" height=".9" fill="#000" fill-opacity=".55"/></pattern>
  <pattern id="skk-sf" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width=".6" height="2.6" fill="#7a3a1c" fill-opacity=".42"/></pattern>
  <pattern id="skk-sb" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><rect width="1" height="3.2" fill="${C.laceShade}"/></pattern>
  <pattern id="skk-raute" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-28) skewX(-10)">
    <rect width="64" height="64" fill="#fff"/><path d="M0,32 L32,0 L64,32 L32,64Z" fill="#2c97da"/>
  </pattern>
  <pattern id="skk-damast" width="44" height="44" patternUnits="userSpaceOnUse">
    <path d="M4,22 C4,8 20,6 22,16 C24,24 14,26 13,20 M40,22 C40,36 24,38 22,28 C20,20 30,18 31,24 M22,2 C30,6 30,14 22,16 M22,42 C14,38 14,30 22,28" stroke="#000" stroke-opacity=".32" stroke-width="1.3" fill="none"/>
  </pattern>
  <pattern id="skk-rippen" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="2.2" fill="#000" fill-opacity=".35"/></pattern>
  <pattern id="skk-spitze" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.7" fill="none" stroke="${C.laceShade}" stroke-width=".8"/><path d="M0,0 L9,9 M9,0 L0,9" stroke="${C.laceShade}" stroke-width=".35"/></pattern>
  <pattern id="skk-fell" width="8" height="10" patternUnits="userSpaceOnUse"><path d="M1,1 l2,5 M5,5 l2,4" stroke="#8fb6cf" stroke-width=".8" stroke-linecap="round"/></pattern>
  <pattern id="skk-kordel" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(55)"><rect width="1.2" height="5" fill="#000" fill-opacity=".55"/></pattern>
  <pattern id="skk-borsten" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M1,2 l2,3 M6,1 l1,4 M4,7 l2,2 M8,6 l1,3" stroke="#4a2e10" stroke-width=".9" stroke-opacity=".55" stroke-linecap="round"/></pattern>
  <pattern id="skk-brokat" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2.2" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".9"/><circle cx="0" cy="0" r="1" fill="#000" fill-opacity=".25"/><circle cx="16" cy="16" r="1" fill="#000" fill-opacity=".25"/><circle cx="0" cy="16" r="1" fill="#000" fill-opacity=".25"/><circle cx="16" cy="0" r="1" fill="#000" fill-opacity=".25"/></pattern>
  <pattern id="skk-ranken" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M20,4 C28,8 28,16 20,20 C12,24 12,32 20,36 M20,20 C24,17 29,18 30,22 M20,20 C16,23 11,22 10,18 M0,0 C4,4 4,8 0,10 M40,30 C36,34 36,38 40,40" stroke="#000" stroke-opacity=".3" stroke-width="1.2" fill="none"/>
    <path d="M30,22 C33,20 35,23 33,25Z M10,18 C7,20 5,17 7,15Z" fill="#000" fill-opacity=".3"/>
    <circle cx="20" cy="20" r="1.6" fill="#fff" fill-opacity=".35"/><circle cx="0" cy="20" r="1.2" fill="#000" fill-opacity=".2"/><circle cx="40" cy="20" r="1.2" fill="#000" fill-opacity=".2"/>
  </pattern>
  <pattern id="skk-lilien" width="30" height="34" patternUnits="userSpaceOnUse">
    <g fill="#000" fill-opacity=".26"><path d="M15,6 C18,10 18,14 16,17 H14 C12,14 12,10 15,6Z M14,17 C10,15 7,16 6,12 C10,11 12,14 14,16Z M16,17 C20,15 23,16 24,12 C20,11 18,14 16,16Z M12,18 H18 V20 H12Z"/>
    <path d="M0,23 C3,27 3,31 1,34 H-1 M30,23 C27,27 27,31 29,34 H31"/></g>
    <circle cx="0" cy="0" r="1.3" fill="#fff" fill-opacity=".4"/><circle cx="30" cy="0" r="1.3" fill="#fff" fill-opacity=".4"/>
  </pattern>
  <pattern id="skk-gitter" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <path d="M0,0 H18 M0,0 V18" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/><circle cx="9" cy="9" r="1.8" fill="#fff" fill-opacity=".45"/><circle cx="0" cy="0" r="1.6" fill="#000" fill-opacity=".25"/>
  </pattern>
  <pattern id="skk-schuppen" width="8" height="6" patternUnits="userSpaceOnUse">
    <path d="M0,6 C0,2 8,2 8,6 M-4,3 C-4,-1 4,-1 4,3 M4,3 C4,-1 12,-1 12,3" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".8"/>
  </pattern>
  <pattern id="skk-holz" width="60" height="9" patternUnits="userSpaceOnUse">
    <path d="M0,3 C15,1 30,5 60,3 M0,7 C20,8 40,6 60,7" fill="none" stroke="#5e3615" stroke-opacity=".35" stroke-width=".9"/>
  </pattern>
  <pattern id="skk-himmel" width="12" height="7" patternUnits="userSpaceOnUse"><rect width="12" height="1.1" fill="#2c78b8" fill-opacity=".45"/></pattern>
  <radialGradient id="skk-rg-licht" cx=".32" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
  <linearGradient id="skk-lg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="${C.gold}"/><stop offset="1" stop-color="#d49a12"/></linearGradient>
  ${masken}
  <clipPath id="skk-rechts"><rect x="0" y="-60" width="60" height="120"/></clipPath>
  <clipPath id="skk-kugel"><circle r="36"/></clipPath>
  <clipPath id="skk-oben"><rect x="45" y="31" width="470" height="469"/></clipPath>

  <symbol id="skk-herz" viewBox="-50 -50 100 100" overflow="visible">
    <path d="${HERZ}" fill="${C.red}"/>
    <path d="${HERZ}" fill="url(#skk-rg-licht)"/>
    <path d="${HERZ}" fill="url(#skk-hv)" clip-path="url(#skk-rechts)"/>
    <path d="M0,40 C-6,32 -28,12 -30,-12" fill="none" stroke="${C.redDark}" stroke-width="1" stroke-dasharray="1.2 2.4"/>
    <path d="${HERZ}" fill="none" stroke="${C.redDark}" stroke-width="1.1" transform="scale(.86) translate(0 -1)"/>
    <path d="M0,-28 V44" stroke="${C.redDark}" stroke-width="1.4"/>
    <path d="M-2,-24 C-4,-6 -4,18 -2,40" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
    <path d="M-27,-30 C-32,-22 -32,-10 -27,-1" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="-20" cy="-34" r="2.3" fill="#fff" opacity=".85"/>
    <path d="${HERZ}" fill="none" stroke="${C.ink}" stroke-width="1.8"/>
  </symbol>

  <symbol id="skk-gras" viewBox="-50 -50 100 100" overflow="visible">
    <path d="M0,18 C0,30 3,38 -2,47" stroke="${C.ink}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M0,18 C0,30 3,38 -2,47" stroke="${C.green}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M0.5,20 C1,30 3,38 -1.5,45" stroke="${C.greenLight}" stroke-width="1" fill="none"/>
    <path d="${BLATT}" fill="${C.green}"/>
    <path d="${BLATT}" fill="url(#skk-rg-licht)"/>
    <path d="${BLATT}" fill="url(#skk-hv)" clip-path="url(#skk-rechts)"/>
    <path d="M0,-42 V19" stroke="${C.greenDark}" stroke-width="2.4" fill="none"/>
    <path d="M-1.2,-38 V16" stroke="${C.greenLight}" stroke-width=".9" fill="none"/>
    <path d="M0,-30 C-6,-28 -12,-24 -17,-19 M0,-30 C6,-28 12,-24 17,-19 M0,-22 C-8,-20 -18,-12 -25,-3 M0,-22 C8,-20 18,-12 25,-3 M0,-12 C-8,-10 -20,-2 -29,6 M0,-12 C8,-10 20,-2 29,6 M0,-4 C-8,-2 -18,6 -26,14 M0,-4 C8,-2 18,6 26,14 M0,6 C-5,8 -11,14 -15,20 M0,6 C5,8 11,14 15,20"
      stroke="${C.greenDark}" stroke-width="1.4" fill="none"/>
    <path d="M-10,-24 l-3,-5 M-14,-15 l-2,-6 M-19,-7 l-2,-6 M-15,-1 l1,6 M-20,3 l0,7 M-10,8 l0,6 M10,-24 l3,-5 M14,-15 l2,-6 M19,-7 l2,-6 M15,-1 l-1,6 M20,3 l0,7 M10,8 l0,6"
      stroke="${C.greenDark}" stroke-width=".8" fill="none" stroke-linecap="round"/>
    <path d="M-6,-36 C-18,-26 -30,-14 -32,2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/>
    <path d="${BLATT}" fill="none" stroke="${C.ink}" stroke-width="1.8"/>
  </symbol>

  <symbol id="skk-schellen" viewBox="-50 -50 100 100" overflow="visible">
    <circle cy="40" r="5" fill="${C.green}" stroke="${C.ink}" stroke-width="1.4"/>
    <circle cx="-1.4" cy="38.6" r="1.4" fill="#fff" opacity=".7"/>
    <circle cy="-41" r="5.4" fill="none" stroke="${C.ink}" stroke-width="4.4"/>
    <circle cy="-41" r="5.4" fill="none" stroke="${C.yellow}" stroke-width="2"/>
    <path d="M-5,-35.5 H5 L4,-34 H-4Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="1"/>
    <g clip-path="url(#skk-kugel)">
      <rect x="-40" y="-40" width="80" height="31" fill="${C.yellow}"/>
      <path d="M0,-36 C-10,-30 -18,-20 -22,-9 M0,-36 C-4,-28 -6,-18 -7,-9 M0,-36 C4,-28 6,-18 7,-9 M0,-36 C10,-30 18,-20 22,-9 M-30,-20 C-20,-24 20,-24 30,-20" stroke="${C.yellowDark}" stroke-width="1.1" fill="none"/>
      <rect x="0" y="-40" width="40" height="31" fill="url(#skk-hh)"/>
      <rect x="-40" y="-10" width="80" height="20" fill="${C.red}"/>
      <rect x="2" y="-10" width="40" height="20" fill="url(#skk-hv)"/>
      <circle cx="-22" r="5.5" fill="${C.redDot}" stroke="${C.redDark}" stroke-width="1.2"/>
      <circle cx="0" r="5.5" fill="${C.redDot}" stroke="${C.redDark}" stroke-width="1.2"/>
      <circle cx="22" r="5.5" fill="${C.redDot}" stroke="${C.redDark}" stroke-width="1.2"/>
      <circle cx="-23.6" cy="-1.6" r="1.6" fill="#fff" opacity=".55"/><circle cx="-1.6" cy="-1.6" r="1.6" fill="#fff" opacity=".55"/><circle cx="20.4" cy="-1.6" r="1.6" fill="#fff" opacity=".55"/>
      <path d="M-34,-6 V6 M-11,-6 V6 M11,-6 V6 M34,-6 V6" stroke="${C.redDark}" stroke-width="1" stroke-dasharray="1.5 1.5"/>
      <rect x="-40" y="10" width="80" height="30" fill="${C.yellow}"/>
      <path d="M-30,10 V14 M-24,10 V14 M-18,10 V14 M-12,10 V14 M-6,10 V14 M0,10 V14 M6,10 V14 M12,10 V14 M18,10 V14 M24,10 V14 M30,10 V14" stroke="${C.ink}" stroke-width="1"/>
      ${schellenBlaetter()}
      <path d="M-40,-10 H40 M-40,10 H40" stroke="${C.ink}" stroke-width="1.3"/>
      <circle r="36" fill="url(#skk-rg-licht)"/>
      <ellipse cx="-15" cy="-24" rx="8" ry="4.6" fill="#fff" opacity=".7" transform="rotate(-35 -15 -24)"/>
      <circle cx="-23" cy="-13" r="1.8" fill="#fff" opacity=".8"/>
    </g>
    <circle r="36" fill="none" stroke="${C.ink}" stroke-width="1.8"/>
  </symbol>

  <symbol id="skk-eichel" viewBox="-50 -50 100 100" overflow="visible">
    <clipPath id="skk-kelch-clip"><path d="${KELCH}"/></clipPath>
    <clipPath id="skk-nuss-clip"><path d="${NUSS}"/></clipPath>
    <path d="M0,32 C3,40 0,46 -9,48" stroke="${C.ink}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
    <path d="M0,32 C3,40 0,46 -9,48" stroke="${C.green}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M1,34 C3,40 0,45 -7,46.5" stroke="${C.greenLight}" stroke-width="1" fill="none"/>
    <path d="${NUSS}" fill="${C.yellow}"/>
    <path d="M0,-46.5 C6.5,-46.5 13,-41 13,-30 V4 H0Z" fill="${C.red}"/>
    <g clip-path="url(#skk-nuss-clip)">
      <path d="M-8,-40 V4 M8,-40 V4" stroke="#000" stroke-opacity=".18" stroke-width="1"/>
      <rect x="-14" y="-50" width="28" height="56" fill="url(#skk-rg-licht)"/>
    </g>
    <path d="${NUSS}" fill="url(#skk-hv)" clip-path="url(#skk-rechts)"/>
    <path d="M-7,-38 C-8,-28 -8,-14 -7,-4" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M0,-46.5 V4" stroke="${C.ink}" stroke-width="1.1"/>
    <path d="${NUSS}" fill="none" stroke="${C.ink}" stroke-width="1.8"/>
    <path d="M-2.4,-46 C-2.6,-51 2.6,-51 2.4,-46Z" fill="${C.brown}" stroke="${C.ink}" stroke-width="1"/>
    <rect x="-13" y="-1" width="26" height="7" fill="${C.blue}" stroke="${C.ink}" stroke-width="1.5"/>
    <path d="M-9,-1 V6 M-4,-1 V6 M1,-1 V6 M6,-1 V6 M11,-1 V6" stroke="${C.blueDark}" stroke-width=".9"/>
    <path d="M-12,1 H12" stroke="#fff" stroke-opacity=".6" stroke-width="1.1"/>
    <path d="${KELCH}" fill="${C.green}"/>
    <g clip-path="url(#skk-kelch-clip)">
      <rect x="-28" y="5" width="56" height="30" fill="url(#skk-schuppen)"/>
      <rect x="-28" y="5" width="56" height="30" fill="url(#skk-rg-licht)"/>
    </g>
    <path d="${KELCH}" fill="url(#skk-hv)" clip-path="url(#skk-rechts)"/>
    <path d="M-26,6.5 H26" stroke="${C.greenLight}" stroke-width="1.6"/>
    <path d="M-14,10 C-19,16 -19,23 -14,27 C-11,23 -11,16 -14,10Z M0,10 C-4,16 -4,24 0,28 C4,24 4,16 0,10Z M14,10 C11,16 11,23 14,27 C19,23 19,16 14,10Z" fill="${C.ink}"/>
    <path d="M-14.5,13 C-16,17 -16,20 -15,23 M-0.6,13 C-2,17 -2,21 -0.8,24 M13.4,13 C12.6,17 12.6,20 13.4,23" stroke="#fff" stroke-opacity=".35" stroke-width=".9" fill="none"/>
    <path d="${KELCH}" fill="none" stroke="${C.ink}" stroke-width="1.8"/>
  </symbol>`;

  function sicherstellenDefs() {
    if (typeof document === 'undefined' || document.getElementById('skk-defs')) return;
    const holder = document.createElement('div');
    holder.innerHTML = `<svg id="skk-defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${DEFS}</defs></svg>`;
    (document.body || document.documentElement).prepend(holder.firstChild);
  }

  /* ------------------------------------------------------------------ *
   * Grundbausteine
   * ------------------------------------------------------------------ */
  const r1 = v => Math.round(v * 10) / 10;
  const pip = (farbe, x, y, s = 1, rot = 0) =>
    `<use href="#skk-${farbe}" x="-50" y="-50" width="100" height="100" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"/>`;

  const gespiegelt = inhalt => `<g transform="rotate(180 ${W / 2} ${MID})">${inhalt}</g>`;
  const beideHaelften = inhalt => inhalt + gespiegelt(inhalt);
  const gruppe = (x, y, rot, s, inhalt) => `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${s || 1})">${inhalt}</g>`;
  const spiegelX = (x, inhalt) => `<g transform="translate(${2 * x} 0) scale(-1 1)">${inhalt}</g>`;

  /**
   * Gefüllte Fläche mit Kontur und Stich-Schraffur.
   * o.s  = Seite(n) mit leichter Schraffur ('r','l','u','o','ru','lu')
   * o.s2 = Seite(n) mit dichter Kreuzschraffur
   * o.muster = zusätzliches Stoffmuster (Pattern-ID)
   */
  // Stoffmuster je Grundfarbe für die gerade gezeichnete Figur (siehe STOFFE)
  let STOFF = null;
  function flaeche(d, fill, o) {
    o = typeof o === 'number' ? { sw: o } : (o || {});
    const sw = o.sw === undefined ? 1.9 : o.sw;
    const muster = o.muster !== undefined ? o.muster : (STOFF && sw >= 1.5 && STOFF[fill]);
    let s = `<path d="${d}" fill="${fill}"/>`;
    if (muster) s += `<path d="${d}" fill="url(#${muster})"/>`;
    // weicher Tonverlauf unter der Schraffur (gibt Volumen)
    for (const k of [].concat(o.s || [])) s += `<path d="${d}" fill="#2a1505" fill-opacity=".13" mask="url(#skk-m-${k})"/>`;
    // Haut bekommt die feine warme Schraffur der Gesichter statt der grauen Stoffschraffur
    for (const k of [].concat(o.s || [])) s += `<path d="${d}" fill="url(#skk-${fill === C.skin ? 'sf' : 'sv'})" mask="url(#skk-m-${k})"/>`;
    for (const k of [].concat(o.s2 || [])) s += `<path d="${d}" fill="url(#skk-sk)" mask="url(#skk-m2-${k})"/>`;
    // Glanzlicht an der Innenkante oben links (wie beim Stich ausgespart)
    if (o.glanz !== false && sw && fill !== 'none') s += `<g mask="url(#skk-m-gl)"><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" transform="translate(2.4 2.4)"/></g>`;
    if (sw) s += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    return s;
  }
  const strich = (d, farbe = C.ink, sw = 1.6) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const kreis = (x, y, r, fill, sw = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${C.ink}" stroke-width="${sw}"/>`;
  const schraffur = (d, art = 'sv') => `<path d="${d}" fill="url(#skk-${art})"/>`;

  // Faltenlinie mit Schattenschraffur daneben
  function falte(d, dx = 4, dy = 1) {
    return `<path d="${d}" fill="none" stroke="url(#skk-sv)" stroke-width="9" stroke-linecap="round" transform="translate(${dx} ${dy})"/>` +
      strich(d, C.ink, 1.3);
  }

  // Konturierte "Röhre" (Ärmel, Stäbe …) mit optionaler Schattenseite
  function roehre(d, farbe, breite, kontur = 1.9, cap = 'round', schatten = false) {
    let s = `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${breite + kontur * 2}" stroke-linecap="${cap}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
    if (schatten) s += `<path d="${d}" fill="none" stroke="url(#skk-sv)" stroke-width="${r1(breite * 0.38)}" stroke-linecap="butt" stroke-linejoin="round" transform="translate(${r1(breite * 0.27)} ${r1(breite * 0.08)})"/>`;
    return s;
  }
  // Ärmel aus Ober- und Unterarm (verjüngt, mit Ellbogen); d = 'M x0,y0 C x1,y1 x2,y2 x3,y3'
  // Glatte Kurve (Catmull-Rom) durch eine Punktfolge
  function glatt(pts, start = true) {
    let d = start ? `M${r1(pts[0][0])},${r1(pts[0][1])}` : '';
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)},${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)},${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])},${r1(p2[1])}`;
    }
    return d;
  }
  /**
   * Ärmel als eine durchgehende Form entlang 'M x0,y0 C x1,y1 x2,y2 x3,y3' (Schulter → Handgelenk):
   * runde Schulter, verjüngt zum Handgelenk, Schattenschraffur auf der lichtabgewandten Seite,
   * Ellbogenfalten auf der Innenseite der Beugung. o.ende=false: Handgelenk ohne Abschluss (Manschette deckt).
   */
  function aermel(d, farbe, breite = 54, o = {}) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = d.match(/-?\d+(\.\d+)?/g).map(Number);
    const punkt = t => { const u = 1 - t; return [u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]; };
    const tangente = t => {
      const u = 1 - t, tx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2), ty = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
      const l = Math.hypot(tx, ty) || 1;
      return [tx / l, ty / l];
    };
    const w1 = breite, w2 = breite * 0.86, w3 = breite * (o.hand || 0.7);
    // Breite: Oberarm leicht gewölbt, am Ellbogen schmaler, Unterarm verjüngt
    const breiteBei = t => t < 0.5 ? w1 + (w2 - w1) * t * 2 + breite * 0.05 * Math.sin(Math.PI * t * 2) : w2 + (w3 - w2) * (t - 0.5) * 2 + breite * 0.06 * Math.sin(Math.PI * (t - 0.5) * 2);
    const N = 16, mitte = [], links = [], rechts = [], normalen = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, [px, py] = punkt(t), [tx, ty] = tangente(t), w = breiteBei(t) / 2;
      mitte.push([px, py]); normalen.push([-ty, tx]);
      links.push([px - ty * w, py + tx * w]); rechts.push([px + ty * w, py - tx * w]);
    }
    const [t0x, t0y] = tangente(0), [t1x, t1y] = tangente(1);
    const L0 = links[0], R0 = rechts[0], LN = links[N], RN = rechts[N];
    const kappe = w1 * 0.62, rund = w3 * 0.16;
    const umriss = glatt(links) +
      ` C${r1(LN[0] + t1x * rund)},${r1(LN[1] + t1y * rund)} ${r1(RN[0] + t1x * rund)},${r1(RN[1] + t1y * rund)} ${r1(RN[0])},${r1(RN[1])}` +
      glatt(rechts.slice().reverse(), false) +
      ` C${r1(R0[0] - t0x * kappe)},${r1(R0[1] - t0y * kappe)} ${r1(L0[0] - t0x * kappe)},${r1(L0[1] - t0y * kappe)} ${r1(L0[0])},${r1(L0[1])}Z`;
    // Schattenseite: Licht kommt von oben links
    const lSchatten = normalen.reduce((a, [nx, ny]) => a + nx + ny, 0) > 0;
    const kante = lSchatten ? links : rechts, k = lSchatten ? 1 : -1;
    const band = f => {
      const innen = kante.map((p, i) => [p[0] - normalen[i][0] * k * breiteBei(i / N) * f, p[1] - normalen[i][1] * k * breiteBei(i / N) * f]);
      return glatt(kante) + ' L' + glatt(innen.slice().reverse()).slice(1) + 'Z';
    };
    const licht = mitte.map((p, i) => [p[0] - normalen[i][0] * k * breiteBei(i / N) * 0.3, p[1] - normalen[i][1] * k * breiteBei(i / N) * 0.3]);
    const muster = o.muster !== undefined ? o.muster : (STOFF && STOFF[farbe]);
    let s = `<path d="${umriss}" fill="${farbe}"/>`;
    if (muster) s += `<path d="${umriss}" fill="url(#${muster})"/>`;
    s += `<path d="${band(0.5)}" fill="#2a1505" fill-opacity=".12"/>`;
    s += `<path d="${band(0.4)}" fill="url(#skk-sv)" opacity=".85"/>` + `<path d="${band(0.16)}" fill="url(#skk-sk)"/>` +
      `<path d="${glatt(licht.slice(1, N - 1))}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.2" stroke-linecap="round"/>`;
    if (o.naht !== false) s += naht(glatt(mitte.slice(2, N - 1).map((p, i) => [p[0] + normalen[i + 2][0] * k * breiteBei((i + 2) / N) * 0.18, p[1] + normalen[i + 2][1] * k * breiteBei((i + 2) / N) * 0.18])));
    s += `<path d="${umriss}" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
    // Ellbogenfalten auf der Innenseite der Beugung
    const [a1, a2] = tangente(0.2), [b1, b2] = tangente(0.8), kreuz = a1 * b2 - a2 * b1;
    if (Math.abs(kreuz) > 0.2) {
      const innen = kreuz > 0 ? 1 : -1;
      for (const [t, f] of [[0.46, 0.34], [0.55, 0.24]]) {
        const i = Math.round(t * N), [px, py] = mitte[i], [nx, ny] = normalen[i], w = breiteBei(t) / 2, [tx, ty] = tangente(t);
        const ax = px + nx * innen * w, ay = py + ny * innen * w, ex = ax - nx * innen * w * f * 2, ey = ay - ny * innen * w * f * 2;
        s += strich(`M${r1(ax)},${r1(ay)} Q${r1((ax + ex) / 2 + tx * w * 0.25)},${r1((ay + ey) / 2 + ty * w * 0.25)} ${r1(ex)},${r1(ey)}`, C.ink, 1.3);
      }
    }
    return s;
  }
  // Goldborte / Kordel entlang eines Pfades
  const borte = (d, b = 7, farbe = C.gold) =>
    `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${b + 3}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="url(#skk-kordel)" stroke-width="${b}" stroke-linejoin="round"/>`;
  // Knopf mit Glanzpunkt
  const knopf = (x, y, r = 5, farbe = C.gold) => kreis(x, y, r, farbe, 1.2) + `<circle cx="${r1(x - r * 0.35)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.35)}" fill="#fff" opacity=".75"/>`;
  // Goldkette entlang einer quadratischen Kurve
  function kette(x1, y1, cx, cy, x2, y2, n = 14, r = 3.2, farbe = C.gold) {
    let k = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2, y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      k += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r}" ry="${r1(r * 0.7)}" fill="${farbe}" stroke="${C.ink}" stroke-width=".9" transform="rotate(${i % 2 ? 50 : -30} ${r1(x)} ${r1(y)})"/>`;
    }
    return k;
  }
  // Fransen (Quaste) nach unten
  const fransen = (x, y, b, l, farbe = C.gold) => flaeche(`M${x - b / 2},${y} H${x + b / 2} L${x + b / 2 + 3},${y + l} H${x - b / 2 - 3}Z`, farbe, { s: 'r', sw: 1.2 }) +
    [...Array(Math.round(b / 4)).keys()].map(i => strich(`M${r1(x - b / 2 + 2 + i * 4)},${y + 3} L${r1(x - b / 2 + 1 + i * 4.3)},${y + l - 1}`, C.goldDark, 0.9)).join('');
  // Steppnaht
  const naht = (d, farbe = '#000') => `<path d="${d}" fill="none" stroke="${farbe}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="3 3"/>`;

  /* ------------------------------------------------------------------ *
   * Pfad-Abtastung: Ornamente entlang beliebiger Pfade verteilen
   * (unterstützt M L H V C Q Z, absolut und relativ)
   * ------------------------------------------------------------------ */
  function polylinie(d) {
    const tok = d.match(/[MLHVCQZAmlhvcqza]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
    const pts = [];
    let i = 0, cmd = 'M', x = 0, y = 0, sx = 0, sy = 0;
    const zahl = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C0 = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C0 === 'Z') { pts.push([sx, sy]); x = sx; y = sy; continue; }
      if (C0 === 'M') { x = ox + zahl(); y = oy + zahl(); sx = x; sy = y; pts.push([x, y]); cmd = rel ? 'l' : 'L'; continue; }
      if (C0 === 'L') { x = ox + zahl(); y = oy + zahl(); pts.push([x, y]); continue; }
      if (C0 === 'H') { x = (rel ? x : 0) + zahl(); pts.push([x, y]); continue; }
      if (C0 === 'V') { y = (rel ? y : 0) + zahl(); pts.push([x, y]); continue; }
      if (C0 === 'C' || C0 === 'Q') {
        const n = C0 === 'C' ? 3 : 2, p = [[x, y]];
        for (let k = 0; k < n; k++) p.push([ox + zahl(), oy + zahl()]);
        for (let s = 1; s <= 20; s++) {
          const t = s / 20, u = 1 - t;
          pts.push(n === 3
            ? [u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0], u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1]]
            : [u * u * p[0][0] + 2 * u * t * p[1][0] + t * t * p[2][0], u * u * p[0][1] + 2 * u * t * p[1][1] + t * t * p[2][1]]);
        }
        [x, y] = p[n];
        continue;
      }
      if (C0 === 'A') {
        // Ellipsenbogen nach SVG-Spezifikation (Endpunkt → Mittelpunkt) abtasten
        const rx0 = Math.abs(zahl()), ry0 = Math.abs(zahl()), phi = zahl() * Math.PI / 180, fa = zahl(), fs = zahl();
        const x2 = ox + zahl(), y2 = oy + zahl();
        const cp = Math.cos(phi), sp = Math.sin(phi), dx = (x - x2) / 2, dy = (y - y2) / 2;
        const x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
        let rx = rx0, ry = ry0;
        const lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
        if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
        let k = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p) / (rx * rx * y1p * y1p + ry * ry * x1p * x1p)));
        if (fa === fs) k = -k;
        const cxp = k * rx * y1p / ry, cyp = -k * ry * x1p / rx;
        const cx = cp * cxp - sp * cyp + (x + x2) / 2, cy = sp * cxp + cp * cyp + (y + y2) / 2;
        const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
        const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
        let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
        if (!fs && dt > 0) dt -= 2 * Math.PI; else if (fs && dt < 0) dt += 2 * Math.PI;
        for (let s2 = 1; s2 <= 24; s2++) {
          const t = t1 + dt * s2 / 24;
          pts.push([cx + rx * Math.cos(t) * cp - ry * Math.sin(t) * sp, cy + rx * Math.cos(t) * sp + ry * Math.sin(t) * cp]);
        }
        x = x2; y = y2;
        continue;
      }
      i++; // unbekannt: überspringen
    }
    return pts;
  }
  /** Punkte im Abstand a entlang d: [{x, y, w (Winkel in Grad), i}] */
  function entlang(d, a, o = {}) {
    const p = polylinie(d), len = [0];
    for (let k = 1; k < p.length; k++) len.push(len[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    const L = len[len.length - 1], n = Math.max(1, Math.floor((L - 2 * (o.rand || 0)) / a)), off = (L - n * a) / 2, out = [];
    let k = 1;
    for (let j = 0; j <= n; j++) {
      const s = off + j * a;
      while (k < len.length - 1 && len[k] < s) k++;
      const t = (s - len[k - 1]) / ((len[k] - len[k - 1]) || 1);
      const px = p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, py = p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t;
      out.push({ x: r1(px), y: r1(py), w: r1(Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]) * 180 / Math.PI), i: j });
    }
    return out;
  }
  // Perlenschnur
  const perlen = (d, r = 3.2, a, farbe = '#fbf8ef') => entlang(d, a || r * 2.3).map(p =>
    `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${farbe}" stroke="${C.ink}" stroke-width="${r1(Math.min(1, r * 0.3))}"/>` +
    `<circle cx="${r1(p.x - r * 0.35)}" cy="${r1(p.y - r * 0.35)}" r="${r1(r * 0.32)}" fill="#fff"/>`).join('');
  // Geschliffener Edelstein (Facetten + Glanz)
  function edelstein(x, y, r, farbe = C.red, form = 'oval') {
    const dunkel = { [C.red]: C.redDark, [C.blue]: C.blueDark, [C.green]: C.greenDark }[farbe] || '#000';
    const umriss = form === 'raute' ? `M0,${-r * 1.25} L${r},0 L0,${r * 1.25} L${-r},0Z` : `M${-r},0 C${-r},${-r * 1.35} ${r},${-r * 1.35} ${r},0 C${r},${r * 1.35} ${-r},${r * 1.35} ${-r},0Z`;
    return gruppe(x, y, 0, 1,
      `<path d="${umriss}" fill="${farbe}" stroke="${C.ink}" stroke-width="${r1(Math.max(0.8, r * 0.2))}"/>` +
      `<path d="M${r1(-r * 0.5)},${r1(-r * 0.35)} H${r1(r * 0.5)} L${r1(r * 0.75)},${r1(r * 0.15)} L0,${r1(r * 0.9)} L${r1(-r * 0.75)},${r1(r * 0.15)}Z" fill="${dunkel}" opacity=".45"/>` +
      `<path d="M${r1(-r * 0.5)},${r1(-r * 0.35)} H${r1(r * 0.5)} M${r1(-r * 0.75)},${r1(r * 0.15)} H${r1(r * 0.75)} M0,${r1(r * 0.9)} L${r1(-r * 0.5)},${r1(-r * 0.35)} M0,${r1(r * 0.9)} L${r1(r * 0.5)},${r1(-r * 0.35)}" stroke="#fff" stroke-opacity=".5" stroke-width="${r1(r * 0.08 + 0.3)}" fill="none"/>` +
      `<ellipse cx="${r1(-r * 0.38)}" cy="${r1(-r * 0.5)}" rx="${r1(r * 0.28)}" ry="${r1(r * 0.18)}" fill="#fff" opacity=".85" transform="rotate(-30 ${r1(-r * 0.38)} ${r1(-r * 0.5)})"/>`);
  }
  // Gefasster Stein: Goldfassung mit Krappen
  const fassung = (x, y, r, farbe = C.red, form) =>
    `<circle cx="${x}" cy="${y}" r="${r1(r * 1.45)}" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/>` +
    [0, 90, 180, 270].map(a => `<circle cx="${r1(x + Math.cos(a / 57.3 + 0.785) * r * 1.3)}" cy="${r1(y + Math.sin(a / 57.3 + 0.785) * r * 1.3)}" r="${r1(r * 0.28)}" fill="${C.goldLight}" stroke="${C.ink}" stroke-width=".6"/>`).join('') +
    edelstein(x, y, r, farbe, form);
  // Gestickte Ranke entlang eines Pfades: Wellenstiel, Blättchen abwechselnd, Punkte
  function stickerei(d, farbe = C.gold, a = 14, o = {}) {
    const pts = entlang(d, a / 2), blatt = o.blatt || farbe, gr = o.gr || 1;
    let s = '', wel = '';
    pts.forEach((p, i) => {
      const n = (p.w + 90) / 57.3, amp = (i % 2 ? 1 : -1) * 2.6 * gr;
      wel += (i ? ' L' : 'M') + r1(p.x + Math.cos(n) * amp) + ',' + r1(p.y + Math.sin(n) * amp);
    });
    s += `<path d="${wel}" fill="none" stroke="${C.ink}" stroke-width="${r1(2.6 * gr)}" stroke-linejoin="round"/><path d="${wel}" fill="none" stroke="${farbe}" stroke-width="${r1(1.3 * gr)}" stroke-linejoin="round"/>`;
    pts.forEach((p, i) => {
      if (i % 2) return;
      const seite = (i / 2) % 2 ? 1 : -1;
      s += gruppe(p.x, p.y, r1(p.w + seite * 55), gr,
        `<path d="M0,0 C2,-3 7,-4 10,0 C7,4 2,3 0,0Z" fill="${blatt}" stroke="${C.ink}" stroke-width=".7"/>`);
      if (o.punkte !== false) s += `<circle cx="${r1(p.x + Math.cos((p.w - seite * 90) / 57.3) * 5 * gr)}" cy="${r1(p.y + Math.sin((p.w - seite * 90) / 57.3) * 5 * gr)}" r="${r1(1.3 * gr)}" fill="${o.punkt || C.red}" stroke="${C.ink}" stroke-width=".5"/>`;
    });
    return s;
  }
  // Zierborte: Goldband mit Rauten/Kreisen im Wechsel
  function zierborte(d, b = 12, farbe = C.gold, stein = C.red) {
    let s = `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${b + 3.4}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${b}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${C.goldDark}" stroke-width="${b - 4}" stroke-opacity=".35" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${b - 6}" stroke-linejoin="round"/>`;
    entlang(d, b * 1.5, { rand: b * 0.4 }).forEach(p => {
      s += p.i % 2
        ? `<circle cx="${p.x}" cy="${p.y}" r="${r1(b * 0.16)}" fill="${C.goldLight}" stroke="${C.ink}" stroke-width=".7"/>`
        : gruppe(p.x, p.y, p.w, 1, `<path d="M${r1(-b * 0.38)},0 L0,${r1(-b * 0.28)} L${r1(b * 0.38)},0 L0,${r1(b * 0.28)}Z" fill="${stein}" stroke="${C.ink}" stroke-width=".8"/><circle cx="${r1(-b * 0.06)}" cy="${r1(-b * 0.07)}" r="${r1(b * 0.06)}" fill="#fff" opacity=".8"/>`);
    });
    return s;
  }
  // Spitzenkante: Bögen mit Löchern entlang eines Pfades (Bögen zeigen nach links der Laufrichtung)
  function spitzenkante(d, r = 6, farbe = C.lace) {
    let s = '';
    entlang(d, r * 1.8).forEach(p => {
      s += gruppe(p.x, p.y, p.w, 1,
        `<path d="M${-r},0 C${-r},${r1(r * 1.5)} ${r},${r1(r * 1.5)} ${r},0Z" fill="${farbe}" stroke="${C.ink}" stroke-width=".9"/>` +
        `<circle cx="0" cy="${r1(r * 0.55)}" r="${r1(r * 0.28)}" fill="none" stroke="${C.laceShade}" stroke-width=".8"/>` +
        `<path d="M${r1(-r * 0.7)},${r1(r * 0.2)} L0,${r1(r * 0.9)} L${r1(r * 0.7)},${r1(r * 0.2)}" fill="none" stroke="${C.laceShade}" stroke-width=".5"/>`);
    });
    return s;
  }
  // Hermelinschwänzchen (schwarze Tupfen mit drei Strichen)
  const hermelin = (x, y, s = 1) => gruppe(x, y, 0, s,
    `<path d="M0,-8 C3,-4 3.5,2 2,6 L0,4 L-2,6 C-3.5,2 -3,-4 0,-8Z" fill="${C.ink}"/>` +
    `<path d="M-1.5,-9.5 L-3.5,-13 M0,-10 V-14 M1.5,-9.5 L3.5,-13" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`);
  // Quaste
  function quaste(x, y, s = 1, farbe = C.gold, rot = 0) {
    let g = `<path d="M0,-12 V0" stroke="${C.ink}" stroke-width="1.4"/>` + kreis(0, 2, 5, farbe, 1.1) +
      flaeche('M-5,6 C-9,14 -10,22 -9,30 H9 C10,22 9,14 5,6Z', farbe, { s: 'r', sw: 1.2 });
    for (let i = -6; i <= 6; i += 3) g += strich(`M${i * 0.6},9 L${i},29`, C.goldDark, 0.8);
    g += strich('M-7,12 H7', C.ink, 1.1);
    return gruppe(x, y, rot, s, g);
  }
  // Kleine Rosette (Blüte mit Blättern)
  function rosette(x, y, r, farbe = C.red, mitte = C.gold, n = 8) {
    let g = '';
    for (let i = 0; i < n; i++) g += gruppe(0, 0, r1(i * 360 / n), 1, `<path d="M0,0 C${r1(r * 0.35)},${r1(-r * 0.35)} ${r1(r * 0.4)},${r1(-r * 0.9)} 0,${-r} C${r1(-r * 0.4)},${r1(-r * 0.9)} ${r1(-r * 0.35)},${r1(-r * 0.35)} 0,0Z" fill="${farbe}" stroke="${C.ink}" stroke-width=".9"/><path d="M0,${r1(-r * 0.2)} V${r1(-r * 0.75)}" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>`);
    return gruppe(x, y, 0, 1, g + kreis(0, 0, r1(r * 0.3), mitte, 0.9) + `<circle cx="${r1(-r * 0.1)}" cy="${r1(-r * 0.1)}" r="${r1(r * 0.1)}" fill="#fff" opacity=".8"/>`);
  }

  // Gewellte Kante durch Punkte (für Locken, Pelz, Spitze)
  function wellen(pts, amp, start = true) {
    let d = start ? `M${pts[0][0]},${pts[0][1]}` : '';
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      d += ` Q${r1((x0 + x1) / 2 - (y1 - y0) / l * amp)},${r1((y0 + y1) / 2 + (x1 - x0) / l * amp)} ${x1},${y1}`;
    }
    return d;
  }
  const linie = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ');

  // Haarlocke: gewellte Außenkante, glatte Innenkante, Strähnen dazwischen
  function locke(aussen, innen, o = {}) {
    const farbe = o.farbe || C.hair, dunkel = o.dunkel || C.hairDark, amp = o.amp === undefined ? 5 : o.amp;
    const d = wellen(aussen, amp) + ' ' + innen.slice().reverse().map(p => 'L' + p[0] + ',' + p[1]).join(' ') + 'Z';
    let s = flaeche(d, farbe, { s: o.s || 'r', sw: 1.5 });
    for (const t of [0.08, 0.17, 0.26, 0.36, 0.46, 0.55, 0.64, 0.73, 0.82, 0.91]) {
      const pts = aussen.map((p, i) => [r1(p[0] + (innen[i][0] - p[0]) * t), r1(p[1] + (innen[i][1] - p[1]) * t)]);
      s += `<path d="${wellen(pts, amp * (0.5 + t * 0.4))}" fill="none" stroke="${dunkel}" stroke-width="${t < 0.5 ? 1.1 : 0.75}" stroke-linecap="round"${t > 0.6 ? ' stroke-opacity=".8"' : ''}/>`;
    }
    // Lockenenden: kleine eingerollte Spitzen an der Außenkante
    for (let i = 1; i < aussen.length - 1; i += 2) {
      const [ax2, ay2] = aussen[i], [bx, by] = innen[i], dx = (bx - ax2) * 0.22, dy = (by - ay2) * 0.22;
      s += `<path d="M${r1(ax2 + dx)},${r1(ay2 + dy)} q${r1(-dy * 0.8)},${r1(dx * 0.8)} ${r1(dx * 0.6)},${r1(dy * 0.6 + 3)}" fill="none" stroke="${dunkel}" stroke-width="1" stroke-linecap="round"/>`;
    }
    const hl = aussen.map((p, i) => [r1(p[0] + (innen[i][0] - p[0]) * 0.3), r1(p[1] + (innen[i][1] - p[1]) * 0.3)]);
    s += `<path d="${wellen(hl, amp * 0.7)}" fill="none" stroke="${C.hairLight}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`;
    return s;
  }

  // Spitzenrüsche / Pelzmanschette (Kreis mit Wellenkante)
  function ruesche(x, y, r, rot = 0, farbe = C.lace, ry = 0.6) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = i / 14 * Math.PI * 2;
      pts.push([r1(Math.cos(a) * r), r1(Math.sin(a) * r * ry)]);
    }
    return gruppe(x, y, rot, 1,
      flaeche(wellen(pts, -r * 0.16) + 'Z', farbe, { sw: 1.4 }) +
      `<path d="${wellen(pts, -r * 0.16)}Z" fill="url(#skk-sb)" mask="url(#skk-m-u)"/>` +
      strich(`M${r1(-r * 0.7)},${r1(-r * 0.1)} C${r1(-r * 0.3)},${r1(r * 0.3)} ${r1(r * 0.3)},${r1(r * 0.3)} ${r1(r * 0.7)},${r1(-r * 0.1)}`, C.laceShade, 1.1));
  }

  // Manschette (Stulpe) quer zum Arm
  function manschette(x, y, rot = 0, farbe = C.gold, b = 60, h = 24, zick = true) {
    let s = flaeche(`M${-b / 2},${-h / 2} C${-b / 4},${-h / 2 - 4} ${b / 4},${-h / 2 - 4} ${b / 2},${-h / 2} L${b / 2},${h / 2} C${b / 4},${h / 2 + 4} ${-b / 4},${h / 2 + 4} ${-b / 2},${h / 2}Z`, farbe, { s: 'r', sw: 1.7 });
    s += borte(`M${-b / 2 + 2},${-h / 2 + 1} C${-b / 4},${-h / 2 - 3} ${b / 4},${-h / 2 - 3} ${b / 2 - 2},${-h / 2 + 1}`, 3, farbe);
    if (zick) {
      let z = `M${-b / 2 + 4},0`;
      for (let x2 = -b / 2 + 4; x2 < b / 2 - 4; x2 += 8) z += ` L${x2 + 4},${-h / 4} L${x2 + 8},${h / 4}`;
      s += strich(z, farbe === C.gold ? C.red : C.goldDark, 2);
    }
    return gruppe(x, y, rot, 1, s);
  }

  // Bauschärmel / Schulterpuffe mit Schlitzen
  function puffe(x, y, rx, ry, farbe, schlitz, rot = 0) {
    let s = flaeche(`M${-rx},0 C${-rx},${-ry * 1.3} ${rx},${-ry * 1.3} ${rx},0 C${rx},${ry * 1.3} ${-rx},${ry * 1.3} ${-rx},0Z`, farbe, { s: 'r', s2: 'ru' });
    for (let i = -1; i <= 1; i++) {
      const xx = r1(i * rx * 0.5);
      s += flaeche(`M${xx - rx * 0.1},${-ry * 0.7} C${xx - rx * 0.16},${-ry * 0.2} ${xx - rx * 0.16},${ry * 0.2} ${xx - rx * 0.1},${ry * 0.7} C${xx + rx * 0.1},${ry * 0.5} ${xx + rx * 0.14},${-ry * 0.3} ${xx + rx * 0.1},${-ry * 0.7}Z`, schlitz, { sw: 1.2 });
    }
    return gruppe(x, y, rot, 1, s);
  }

  // Gerippte Schulterpuffe (Gras-Ober/-Unter)
  function rippenpuffe(x, y, rx, ry, farbe, rot = 0) {
    const d = `M${-rx},${ry * 0.2} C${-rx},${-ry * 1.2} ${rx},${-ry * 1.2} ${rx},${ry * 0.2} C${rx * 0.6},${ry} ${-rx * 0.6},${ry} ${-rx},${ry * 0.2}Z`;
    let s = flaeche(d, farbe, { muster: 'skk-rippen', s: 'r', s2: 'ru' });
    for (let i = -2; i <= 2; i++) s += strich(`M${i * rx * 0.36},${-ry * 0.8} C${i * rx * 0.42},${-ry * 0.2} ${i * rx * 0.42},${ry * 0.3} ${i * rx * 0.36},${ry * 0.7}`, C.ink, 1);
    return gruppe(x, y, rot, 1, s);
  }

  // Barockes Goldornament (symmetrisch)
  function ornament(x, y, s = 1, rot = 0, farbe = C.gold, mitte = C.red) {
    const d = 'M0,-40 C8,-30 14,-28 24,-30 C18,-20 26,-10 38,-12 C30,0 18,4 10,0 C10,10 6,24 0,34 C-6,24 -10,10 -10,0 C-18,4 -30,0 -38,-12 C-26,-10 -18,-20 -24,-30 C-14,-28 -8,-30 0,-40Z';
    return gruppe(x, y, rot, s, flaeche(d, farbe, { s: 'r', sw: 1.6 }) +
      strich('M0,-30 V24 M-28,-14 C-18,-8 -10,-6 -4,-8 M28,-14 C18,-8 10,-6 4,-8', C.goldDark, 1.2) + kreis(0, -6, 6, mitte, 1.3));
  }

  /* ------------------------------------------------------------------ *
   * Hände
   * ------------------------------------------------------------------ */
  // Faust um einen Stab, der senkrecht durch (0,0) läuft; Handgelenk bei -x (spiegel: bei +x)
  function faust(x, y, rot = 0, s = 1, spiegel = false) {
    // Handgelenk (verschwindet in der Manschette)
    let g = flaeche('M-12,-11 L-34,-9 C-36,-1 -36,8 -34,15 L-12,17Z', C.skin, { s: 'u', sw: 1.4, glanz: false });
    g += flaeche('M-19,-13 C-25,-4 -25,11 -17,19 L6,21 C3,8 3,-6 5,-17Z', C.skin, { s: 'lu', sw: 1.5 });
    for (let i = 0; i < 4; i++) {
      const yy = -16 + i * 8.6;
      g += flaeche(`M-3,${yy} H10 C15,${yy} 15,${yy + 8.6} 10,${yy + 8.6} H-3Z`, C.skin, { s: 'r', sw: 1.3 });
    }
    g += flaeche('M-19,-13 C-13,-25 4,-25 9,-18 C3,-15 -5,-11 -10,-5Z', C.skin, { sw: 1.3 });
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${spiegel ? -s : s} ${s})">${g}</g>`;
  }
  // Offene, hängende Hand (Finger zeigen nach unten)
  function handOffen(x, y, rot = 0, s = 1) {
    const g = flaeche('M-14,-14 C-16,0 -14,10 -12,15 L-12,31 C-11,35 -6,35 -6,31 L-5,19 L-3,35 C-2,39 3,39 3,35 L3,19 L6,33 C7,37 12,36 11,32 L9,17 L13,27 C15,30 19,28 18,25 L14,8 C14,-3 12,-11 10,-15Z', C.skin, { s: 'r', sw: 1.4 }) +
      flaeche('M-13,-6 C-21,0 -25,9 -23,15 C-21,17 -18,15 -17,11 C-16,7 -13,5 -11,3Z', C.skin, { sw: 1.3 }) +
      strich('M-6,20 L-6,24 M3,20 L3,25 M9,18 L10,22', C.skinShade, 1);
    return gruppe(x, y, rot, s, g);
  }
  // Zeigehand (Zeigefinger nach +x)
  function handZeigen(x, y, rot = 0, s = 1) {
    const g = flaeche('M-16,-12 C-19,0 -16,11 -7,13 L5,13 C10,13 11,8 9,4 L32,4 C37,4 37,-3 32,-3 L7,-4 C5,-11 -2,-15 -16,-12Z', C.skin, { s: 'u', sw: 1.4 }) +
      strich('M-6,5 C-1,7 4,7 8,5 M-8,10 C-2,11 3,11 6,10', C.ink, 1.1) +
      flaeche('M-6,-10 C2,-16 10,-13 12,-8 C6,-7 0,-6 -4,-4Z', C.skin, { sw: 1.2 });
    return gruppe(x, y, rot, s, g);
  }

  /* ------------------------------------------------------------------ *
   * Köpfe
   * ------------------------------------------------------------------ */
  /* Auge in Frontal-/Dreiviertelansicht: Mandelform, schweres Oberlid */
  function auge(x, y, w, o) {
    const blick = o.blick, lid = o.lid, ix = r1(x + blick * w * 0.2), r = r1(w * 0.25);
    const ob = (dy) => `M${r1(x - w / 2 - 1)},${y} C${r1(x - w / 4)},${r1(y - 6 + dy)} ${r1(x + w / 4)},${r1(y - 6.5 + dy)} ${r1(x + w / 2 + 1)},${r1(y - 1.5)}`;
    let g = `<path d="M${r1(x - w / 2)},${y} C${r1(x - w / 4)},${y - 6} ${r1(x + w / 4)},${y - 6.5} ${r1(x + w / 2)},${y - 1} C${r1(x + w / 4)},${y + 3.2} ${r1(x - w / 4)},${y + 3.4} ${r1(x - w / 2)},${y}Z" fill="#fbf4ec"/>`;
    g += `<circle cx="${ix}" cy="${y - 1}" r="${r}" fill="${o.iris}"/>` +
      `<circle cx="${ix}" cy="${y - 1}" r="${r}" fill="url(#skk-sf)"/>` +
      `<circle cx="${ix}" cy="${y - 1}" r="${r}" fill="none" stroke="#1d2a36" stroke-width=".9"/>` +
      [0, 60, 120, 180, 240, 300].map(a => `<path d="M${r1(ix + Math.cos(a / 57.3) * r * 0.45)},${r1(y - 1 + Math.sin(a / 57.3) * r * 0.45)} L${r1(ix + Math.cos(a / 57.3) * r * 0.9)},${r1(y - 1 + Math.sin(a / 57.3) * r * 0.9)}" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`).join('') +
      `<circle cx="${ix}" cy="${y - 1}" r="${r1(w * 0.11)}" fill="${C.ink}"/>` +
      `<circle cx="${r1(ix - w * 0.07)}" cy="${y - 2.4}" r="${r1(w * 0.05)}" fill="#fff"/>`;
    // Oberlid (Hautfläche) überdeckt den oberen Teil der Iris
    g += `<path d="${ob(lid * 5)} L${r1(x + w / 2 + 1)},${y - 13} L${r1(x - w / 2 - 1)},${y - 13}Z" fill="${C.skin}"/>`;
    g += `<path d="${ob(lid * 5)} L${r1(x + w / 2 + 1)},${y - 13} L${r1(x - w / 2 - 1)},${y - 13}Z" fill="url(#skk-sf)" opacity=".7"/>`;
    g += strich(ob(lid * 5), C.ink, 2.4);
    g += strich(`M${r1(x + w / 2)},${y - 1.6} l3,-2.2`, C.ink, 1.4);
    // Wimpern am äußeren Lidrand
    for (const [k, dx, dy] of [[0.12, 1, -2.6], [0.28, 1.6, -2.4], [0.42, 2.2, -1.8]]) {
      const lx = x + w * k, ly = y - 5.6 + lid * 3.6 + k * 4;
      g += strich(`M${r1(lx)},${r1(ly)} l${dx},${dy}`, C.ink, 0.9);
    }
    // Tränenkarunkel innen
    g += `<ellipse cx="${r1(x - w / 2 + 1.6)}" cy="${r1(y - 0.4)}" rx="1.4" ry="1" fill="#e9a79a"/>`;
    g += strich(`M${r1(x - w / 2 + 1)},${r1(y - 7 + lid * 3)} C${r1(x - w / 4)},${r1(y - 11 + lid * 3)} ${r1(x + w / 4)},${r1(y - 11.5 + lid * 3)} ${r1(x + w / 2)},${r1(y - 6 + lid * 3)}`, C.skinShade, 1.2);
    g += strich(`M${r1(x - w / 3)},${y + 2.6} C${x},${y + 4.2} ${r1(x + w / 4)},${y + 3.4} ${r1(x + w / 2)},${y}`, C.skinShade, 1);
    return g;
  }

  // Augenbraue als gefüllte Form
  function braue(x, y, w, art, farbe, gespiegelt) {
    const k = gespiegelt ? -1 : 1, schraeg = art === 'streng' ? 4 : art === 'hoch' ? -3 : 0;
    const p1 = [x - w / 2 * k, y + 1 - schraeg * k * k], p2 = [x, y - 4], p3 = [x + w / 2 * k, y + 1 + schraeg];
    return flaeche(`M${r1(p1[0])},${r1(p1[1])} C${r1(p1[0] + w * 0.2 * k)},${r1(y - 4)} ${r1(p2[0] + w * 0.2 * k)},${r1(y - 5)} ${r1(p3[0])},${r1(p3[1])} C${r1(p2[0] + w * 0.2 * k)},${r1(y - 2)} ${r1(p1[0] + w * 0.2 * k)},${r1(y - 1)} ${r1(p1[0])},${r1(p1[1] + 1.5)}Z`, farbe, { sw: 0.8, glanz: false });
  }

  /* Frisuren: erzeugt Außen-/Innenkante einer Seitenlocke (links, x negativ) */
  function seitenlocke(unten, breite, amp, u, rechts, hf, hd) {
    const ys = [-52, -40, -22, -2, 18, 38, 58, 78, 96].filter(y => y < unten - 8);
    const xo = y => -(30 + 16 * Math.min(1, (y + 52) / 34) + breite * Math.max(0, y + 10) / 100);
    const xi = y => -(25 + 8 * Math.min(1, (y + 52) / 26)) + Math.max(0, y - 24) * 0.06;
    let aussen = ys.map(y => [r1(xo(y)), y]).concat([[r1(xo(unten) + 12), unten]]);
    let innen = ys.map(y => [r1(xi(y)), y + 4]).concat([[r1(xi(unten)), unten - 4]]);
    if (rechts) {
      aussen = aussen.map(([x, y]) => [r1(-x - 4 * u), y]);
      innen = innen.map(([x, y]) => [r1(-x - 6 * u), y]);
    }
    return locke(aussen, innen, { farbe: hf, dunkel: hd, amp: rechts ? amp : -amp, s: rechts ? 'r' : 'l' });
  }

  function lockenkranz(punkte, r, hf, hd) {
    return punkte.map(([x, y], i) => flaeche(`M${x - r},${y} C${x - r},${y - r * 1.3} ${x + r},${y - r * 1.3} ${x + r},${y} C${x + r},${y + r * 1.3} ${x - r},${y + r * 1.3} ${x - r},${y}Z`, hf, { s: 'ru', sw: 1.3 }) +
      strich(`M${x - r * 0.5},${y} C${x - r * 0.5},${y - r * 0.7} ${x + r * 0.5},${y - r * 0.7} ${x + r * 0.5},${y} C${x + r * 0.4},${y + r * 0.5} ${x - r * 0.1},${y + r * 0.5} ${x},${y}`, hd, 1.1)).join('');
  }

  /**
   * Kopf in Frontal-/Dreiviertelansicht.
   * o.t Drehung -1..1 (positiv: nach rechts), o.s Größe, o.blick Irisrichtung, o.lid 0..1 (Lid gesenkt)
   * o.nase 'gerade'|'lang'|'gebogen'|'stups', o.kinn 0..1, o.mund 'ruhig'|'ernst'|'laecheln'|'blasen'
   * o.braue 'ruhig'|'streng'|'hoch', o.alter, o.haar 'lang'|'wellig'|'kurz'|'locken'|false, o.hut Funktion
   */
  function kopfFrontal(cx, cy, o = {}) {
    const t = o.t || 0, u = Math.abs(t), s = o.s || 1, flip = t < 0 ? -1 : 1;
    const hf = o.haarFarbe || C.hair, hd = o.haarDunkel || C.hairDark, stil = o.haar === undefined ? 'lang' : o.haar;
    const kinn = o.kinn === undefined ? 0.5 : o.kinn, backen = o.backen !== undefined ? o.backen : o.mund === 'blasen' ? 5 : 0;
    const ao = { blick: o.blick === undefined ? u * 0.8 : o.blick * flip, lid: o.lid === undefined ? 0.35 : o.lid, iris: o.iris || C.iris };
    const unten = { lang: 98, wellig: 92, kurz: 60, locken: 30 }[stil] || 0;
    let g = '';
    // Haar hinten (Schatten zwischen den Locken)
    if (stil && stil !== 'locken') g += flaeche(`M-46,10 C-54,${unten * 0.5} -50,${unten - 6} -34,${unten + 4} L34,${unten + 4} C50,${unten - 6} 54,${unten * 0.5} 46,10Z`, hd, { sw: 1.3, glanz: false });
    if (stil === 'locken') g += lockenkranz([[-40, 34], [-42, 18], [-41, 2], [-39, -14], [-34, -30], [r1(38 - 6 * u), 34], [r1(40 - 6 * u), 18], [r1(39 - 6 * u), 2], [r1(37 - 6 * u), -14], [r1(32 - 6 * u), -30], [-30, 48], [r1(28 - 6 * u), 48]], 8, hf, hd);
    // Hals
    if (o.hals !== false) {
      g += flaeche('M-16,32 L-18,86 L21,86 L17,32Z', C.skin, { s: 'lr', sw: 1.6 });
      g += schraffur('M-16,36 C-6,50 8,52 17,44 L18,56 C6,62 -8,60 -17,48Z', 'sf');
      g += strich('M-4,60 C0,66 4,70 6,80', C.skinShade, 1);
    }
    // Gesichtsform
    const kb = r1(14 + kinn * 8);
    const d = `M-31,-28 C${-34 - backen},-6 ${-33 - backen},18 -24,38 C-16,50 ${r1(-kb * 0.5)},57 ${r1(2 + 5 * u)},57 C${r1(kb * 0.6 + 3 * u)},56 ${r1(21 - 4 * u)},47 ${r1(25 - 4 * u + backen * 0.6)},34 C${r1(30 - 5 * u + backen)},16 ${r1(31 - 6 * u)},-4 ${r1(29 - 6 * u)},-28 C22,-52 -24,-54 -31,-28Z`;
    g += flaeche(d, C.skin, { sw: 1.6, glanz: false });
    g += `<path d="${d}" fill="url(#skk-sf)" mask="url(#skk-m-r)"/>`;
    g += `<path d="${d}" fill="url(#skk-sf)" mask="url(#skk-m2-l)" opacity=".7"/>`;
    // Schläfen- und Kieferschatten, Kinn
    g += schraffur(`M${r1(26 - 6 * u)},-24 C${r1(30 - 6 * u)},-6 ${r1(28 - 5 * u)},14 ${r1(22 - 4 * u)},34 L${r1(16 - 3 * u)},30 C${r1(20 - 4 * u)},12 ${r1(22 - 5 * u)},-6 ${r1(20 - 6 * u)},-22Z`, 'sf');
    g += schraffur(`M-14,48 C-6,56 ${r1(10 + 4 * u)},57 ${r1(18 - 3 * u)},48 C${r1(10 + 4 * u)},53 -4,53 -14,48Z`, 'sf');
    g += strich(`M${r1(-4 + 5 * u)},50 C${r1(0 + 5 * u)},52 ${r1(5 + 5 * u)},52 ${r1(8 + 5 * u)},49`, C.skinShade, 1.1);
    if (backen) g += `<ellipse cx="-22" cy="20" rx="10" ry="9" fill="#f29a88" opacity=".35"/><ellipse cx="${r1(22 - 4 * u)}" cy="20" rx="8" ry="9" fill="#f29a88" opacity=".35"/>`;
    // Augen + Brauen
    const y = -8, xn = r1(-13 + 5 * u), xf = r1(13 + 7 * u), wn = 17, wf = r1(17 * (1 - 0.3 * u));
    g += schraffur(`M${xn - 11},${y - 3} C${xn - 6},${y - 13} ${xn + 6},${y - 13} ${xn + 10},${y - 5} C${xn + 4},${y - 9} ${xn - 4},${y - 9} ${xn - 11},${y - 3}Z`, 'sf');
    g += schraffur(`M${xf - 9},${y - 4} C${xf - 4},${y - 12} ${xf + 6},${y - 12} ${xf + 10},${y - 3} C${xf + 4},${y - 8} ${xf - 4},${y - 8} ${xf - 9},${y - 4}Z`, 'sf');
    g += auge(xn, y, wn, ao) + auge(xf, y, wf, ao);
    const bf = o.braueFarbe || hd;
    g += braue(xn, y - 15, 22, o.braue, bf, true) + braue(xf, y - 15, r1(20 * (1 - 0.2 * u)), o.braue, bf, false);
    if (o.alter) g += strich(`M${xn - 6},${y + 6} C${xn - 2},${y + 9} ${xn + 4},${y + 9} ${xn + 7},${y + 6} M${xf - 6},${y + 6} C${xf - 2},${y + 9} ${xf + 3},${y + 9} ${xf + 6},${y + 6} M-4,-34 C2,-36 8,-36 14,-34 M-6,-29 C2,-31 8,-31 16,-29`, C.skinShade, 1);
    // Nase
    const ax = r1(1 + 9 * u), nl = o.nase === 'lang' ? 4 : o.nase === 'stups' ? -3 : 0;
    const tip = r1(19 + nl);
    g += schraffur(`M${r1(ax + 3)},${y - 2} C${r1(ax + 5)},4 ${r1(ax + 7 + 4 * u)},${tip - 6} ${r1(ax + 8 + 4 * u)},${tip - 2} L${r1(ax + 3 + 3 * u)},${tip - 1} C${r1(ax + 2)},${tip - 8} ${r1(ax + 1)},2 ${r1(ax)},${y}Z`, 'sf');
    g += o.nase === 'gebogen'
      ? strich(`M${r1(ax + 3)},${y - 4} C${r1(ax + 7)},0 ${r1(ax + 9 + 4 * u)},${tip - 8} ${r1(ax + 8 + 4 * u)},${tip - 1}`, C.ink, 1.3)
      : strich(`M${r1(ax + 3)},${y - 4} C${r1(ax + 4)},2 ${r1(ax + 6 + 4 * u)},${tip - 8} ${r1(ax + 8 + 4 * u)},${tip - 2}`, C.skinShade, 1.4);
    g += strich(`M${r1(ax + 9 + 4 * u)},${tip - 3} C${r1(ax + 9 + 4 * u)},${tip + 2} ${r1(ax + 4)},${tip + 4} ${r1(ax)},${tip + 1} C${r1(ax - 3)},${tip + 3} ${r1(ax - 7)},${tip + 2} ${r1(ax - 8)},${tip - 1}`, C.ink, 1.5);
    g += strich(`M${r1(ax - 8)},${tip - 1} C${r1(ax - 10)},${tip - 4} ${r1(ax - 9)},${tip - 8} ${r1(ax - 6)},${tip - 9}`, C.ink, 1.1);
    g += `<ellipse cx="${r1(ax - 3)}" cy="${r1(tip + 0.6)}" rx="2.2" ry="1.2" fill="#6b3524" opacity=".75"/><ellipse cx="${r1(ax + 5 + 3 * u)}" cy="${r1(tip + 0.2)}" rx="1.8" ry="1.1" fill="#6b3524" opacity=".6"/>`;
    g += `<circle cx="${r1(ax + 6 + 4 * u)}" cy="${r1(tip - 5)}" r="1.4" fill="#fff" opacity=".7"/>`;
    g += schraffur(`M${r1(ax - 8)},${tip + 1} C${r1(ax - 2)},${tip + 6} ${r1(ax + 6)},${tip + 6} ${r1(ax + 9)},${tip} L${r1(ax + 9)},${tip + 4} C${r1(ax + 2)},${tip + 9} ${r1(ax - 4)},${tip + 8} ${r1(ax - 8)},${tip + 1}Z`, 'sf');
    // Mund
    const mx = r1(1 + 7 * u), my = 32 + (nl > 0 ? 2 : 0);
    g += strich(`M${r1(mx - 3)},${tip + 4} L${r1(mx - 3)},${my - 3} M${r1(mx + 3)},${tip + 4} L${r1(mx + 3)},${my - 3}`, C.skinShade, 0.9);
    if (o.mund === 'blasen') {
      g += `<ellipse cx="${mx}" cy="${my}" rx="6" ry="4" fill="${C.lip}" stroke="${C.ink}" stroke-width="1.4"/>`;
    } else {
      const ecke = o.mund === 'ernst' ? 2.5 : o.mund === 'laecheln' ? -2.5 : 0;
      g += `<path d="M${r1(mx - 10)},${my + ecke} C${r1(mx - 6)},${my - 2.5} ${r1(mx - 3)},${my - 4} ${r1(mx - 1)},${my - 2.5} C${r1(mx + 1)},${my - 4} ${r1(mx + 5)},${my - 2.5} ${r1(mx + 9)},${my + ecke}Z" fill="${C.lip}"/>`;
      g += `<path d="M${r1(mx - 7)},${my + 1} C${r1(mx - 4)},${my + 6.5} ${r1(mx + 4)},${my + 6.5} ${r1(mx + 7)},${my + 1}Z" fill="${C.lip}" opacity=".6"/>`;
      g += strich(`M${r1(mx - 10)},${my + ecke} C${r1(mx - 5)},${my - 0.5} ${r1(mx - 2)},${my + 0.5} ${mx},${my} C${r1(mx + 3)},${my + 0.5} ${r1(mx + 6)},${my - 0.5} ${r1(mx + 9)},${my + ecke}`, C.ink, 1.6);
      g += strich(`M${r1(mx - 3)},${my + 3.2} C${r1(mx - 1)},${my + 4} ${r1(mx + 1)},${my + 4} ${r1(mx + 3)},${my + 3.2}`, '#fff', 1.2).replace('stroke-width', 'stroke-opacity=".6" stroke-width');
      g += schraffur(`M${r1(mx - 6)},${my + 7} C${r1(mx - 2)},${my + 10} ${r1(mx + 4)},${my + 10} ${r1(mx + 7)},${my + 7} L${r1(mx + 5)},${my + 5} C${r1(mx + 2)},${my + 7} ${r1(mx - 2)},${my + 7} ${r1(mx - 5)},${my + 5}Z`, 'sf');
    }
    if (o.alter) g += strich(`M${r1(ax - 10)},${tip + 2} C${r1(mx - 14)},${my - 2} ${r1(mx - 14)},${my + 4} ${r1(mx - 12)},${my + 8}`, C.skinShade, 1.1);
    g += `<ellipse cx="${xn - 4}" cy="14" rx="10" ry="7" fill="#ef8f7f" opacity=".26"/>`;
    if (o.schnurrbart || o.bart) {
      g += flaeche(`M${mx},${my - 5} C${mx - 6},${my - 9} ${mx - 16},${my - 7} ${mx - 21},${my + 3} C${mx - 13},${my - 1} ${mx - 6},${my - 1} ${mx},${my - 2} C${mx + 6},${my - 1} ${mx + 12},${my - 1} ${mx + 18},${my + 3} C${mx + 14},${my - 7} ${mx + 6},${my - 9} ${mx},${my - 5}Z`, hd, { sw: 1, glanz: false });
    }
    if (o.bart) g += locke([[-24, 30], [-22, 46], [-12, 60], [mx, 66], [14, 60], [24, 46], [26, 30]], [[-20, 30], [-16, 42], [-8, 50], [mx, 52], [10, 50], [18, 42], [22, 30]], { farbe: hf, dunkel: hd, amp: 3 });
    // Haar vorne
    if (stil === 'locken') {
      g += flaeche('M-30,-30 C-34,-56 30,-60 30,-30 C20,-42 -20,-42 -30,-30Z', hf, { s: 'r', sw: 1.2 });
      g += lockenkranz([[-16, -46], [0, -50], [16, -46]], 7, hf, hd);
    } else if (stil) {
      const amp = stil === 'wellig' ? 7 : stil === 'kurz' ? 6 : 3, breite = stil === 'wellig' ? 18 : 8;
      g += seitenlocke(unten, breite, amp, u, false, hf, hd) + seitenlocke(unten, breite, amp, u, true, hf, hd);
      if (stil === 'kurz') g += lockenkranz([[-40, unten - 6], [r1(38 - 4 * u), unten - 6]], 8, hf, hd);
      // Haaransatz mit Scheitel
      g += flaeche('M-34,-30 C-40,-58 -10,-68 0,-62 C10,-68 40,-58 33,-30 C26,-42 12,-46 4,-48 C2,-43 -2,-43 -4,-48 C-12,-46 -26,-42 -34,-30Z', hf, { s: 'r', sw: 1.4 });
      g += strich('M-4,-48 C-12,-56 -24,-52 -32,-36 M-4,-48 C-14,-50 -24,-44 -30,-32 M4,-48 C12,-56 24,-52 31,-36 M4,-48 C14,-50 24,-44 30,-32 M0,-60 V-46', hd, 1);
      g += strich('M-6,-56 C-14,-60 -24,-54 -28,-44 M6,-56 C14,-60 24,-54 28,-44', C.hairLight, 2);
    }
    if (o.hut) g += o.hut(o);
    // o.sy < 1: rundere, kürzere Kopfform (Kindergesicht)
    return `<g transform="translate(${cx} ${cy}) scale(${r1(s * flip * (o.sx || 1) * 100) / 100} ${r1(s * (o.sy || 1) * 100) / 100})">${g}</g>`;
  }

  /** Kopf im Profil (Blick nach rechts; o.dir = -1 nach links) */
  function kopfProfil(cx, cy, o = {}) {
    const dir = o.dir || 1, s = o.s || 1, hf = o.haarFarbe || C.hair, hd = o.haarDunkel || C.hairDark;
    const stil = o.haar === undefined ? 'lang' : o.haar, lid = o.lid === undefined ? 0.35 : o.lid;
    const unten = { lang: 98, wellig: 92, kurz: 58, locken: 26 }[stil] || 0;
    let g = '';
    if (stil && stil !== 'locken') g += flaeche(`M-40,16 C-50,${unten * 0.5} -50,${unten - 8} -34,${unten + 2} L18,${unten + 2} C14,${unten * 0.6} 8,40 0,16Z`, hd, { sw: 1.2, glanz: false });
    g += flaeche('M-14,26 L-18,86 L22,86 L20,40Z', C.skin, { s: 'l', sw: 1.6 });
    g += strich('M14,48 C16,58 18,68 20,80', C.skinShade, 1.1);
    // Profil: Stirn, Nase (Form wählbar), Lippen, Kinn
    const nase = o.nase === 'gebogen'
      ? 'C29,-14 33,-8 36,-1 C39,5 42,10 40,14 C38,17 34,17 31,17'
      : o.nase === 'stups'
        ? 'C29,-12 31,-6 33,0 C35,4 38,8 36,12 C34,15 32,16 30,17'
        : 'C29,-14 31,-9 33,-3 C36,4 40,9 39,13 C37,17 33,17 30,17';
    const d = `M-30,-34 C-20,-56 14,-58 24,-40 C27,-32 28,-25 27,-18 ${nase} C31,20 33,23 31,25 C33,27 33,30 30,33 C29,36 28,39 30,43 C31,50 25,56 14,56 C2,55 -10,47 -18,38 C-26,26 -32,4 -30,-34Z`;
    g += flaeche(d, C.skin, { sw: 1.6, glanz: false });
    g += `<path d="${d}" fill="url(#skk-sf)" mask="url(#skk-m-l)"/>`;
    g += schraffur('M-4,30 C4,44 16,50 28,48 C24,54 12,58 0,52 C-8,46 -12,36 -4,30Z', 'sf');
    g += schraffur('M14,-26 C20,-26 25,-21 27,-16 L23,-14 C20,-18 16,-22 12,-22Z', 'sf');
    g += schraffur('M26,-6 C28,2 30,8 30,14 L26,16 C26,8 24,0 22,-4Z', 'sf');
    g += strich('M4,4 C10,12 14,22 14,32', C.skinShade, 1);
    // Auge im Profil mit Lid
    g += '<path d="M13,-11 C16,-15 21,-15 24,-12 C21,-8 16,-8 13,-11Z" fill="#fbf4ec"/>';
    g += `<path d="M20.5,-14.5 A3.2,3.2 0 0 1 20.5,-8.5 A2,3 0 0 1 20.5,-14.5Z" fill="${o.iris || C.iris}"/><circle cx="21.5" cy="-11.5" r="1.5" fill="${C.ink}"/>`;
    g += `<path d="M12,-11 C15,${r1(-16 + lid * 4)} 21,${r1(-17 + lid * 4)} 25,-12 L25,-20 L12,-20Z" fill="${C.skin}"/>`;
    g += strich(`M12,-11 C15,${r1(-16 + lid * 4)} 21,${r1(-17 + lid * 4)} 25,-12`, C.ink, 2.4) + strich('M25,-12 l2.5,-1', C.ink, 1.3);
    g += strich(`M14,${r1(-18 + lid * 2)} C18,${r1(-21 + lid * 2)} 22,${r1(-21 + lid * 2)} 26,${r1(-17 + lid * 2)}`, C.skinShade, 1.1);
    g += strich('M15,-8 C18,-6 21,-6 24,-8', C.skinShade, 0.9);
    g += flaeche(o.braue === 'streng' ? 'M8,-25 C14,-28 22,-26 29,-19 C22,-23 14,-24 8,-22Z' : 'M8,-23 C14,-29 22,-28 29,-21 C22,-25 14,-25 8,-20Z', o.braueFarbe || hd, { sw: 0.8, glanz: false });
    g += strich('M32,9 C28,9 27,12 29,15', C.ink, 1.3);
    g += `<path d="M31,25 C30,22 27,21 23,23 C26,25 29,26 31,25Z" fill="${C.lip}"/><path d="M31,26 C30,29 28,31 24,30 C26,27 28,26 31,26Z" fill="${C.lip}" opacity=".7"/>`;
    g += strich('M31,25.5 C28,25 26,24.5 22,25.5', C.ink, 1.5);
    if (o.alter) g += strich('M20,6 C16,14 18,22 22,28 M10,-34 C14,-36 20,-35 24,-32', C.skinShade, 1.1);
    g += `<ellipse cx="9" cy="10" rx="9" ry="7" fill="#ef8f7f" opacity=".26"/>`;
    if (o.schnurrbart || o.bart) g += flaeche('M32,19 C26,17 18,19 10,28 C18,25 26,24 33,23Z', hd, { sw: 1, glanz: false });
    if (o.bart) g += locke([[30, 32], [28, 46], [18, 56], [4, 58], [-10, 50], [-18, 36]], [[28, 32], [24, 42], [16, 48], [4, 50], [-6, 44], [-14, 34]], { farbe: hf, dunkel: hd, amp: 3, s: 'l' });
    if (stil === 'locken' || stil === 'kurz') g += `<path d="M-10,-6 C-2,-8 2,0 0,8 C-2,16 -8,16 -12,10" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.4"/>` + strich('M-6,-2 C-2,2 -3,8 -7,10', C.skinShade, 1);
    if (stil === 'locken') {
      g += lockenkranz([[18, -46], [4, -54], [-12, -54], [-26, -46], [-34, -32], [-38, -16], [-36, 2], [-28, 16], [-20, -30], [-6, -42]], 10, hf, hd);
    } else if (stil) {
      const amp = stil === 'wellig' ? 8 : stil === 'kurz' ? 6 : 4;
      const ys = [-58, -56, -42, -18, 8, 34, 60, 84].filter(y => y < unten - 6);
      const xo = [22, 2, -26, -46, -54, -58, -58, -54];
      const xi = [20, 4, -10, -16, -14, -12, -12, -10];
      const aussen = ys.map((y, i) => [xo[i], i === 0 ? -48 : y]).concat([[-40, unten]]);
      const innen = ys.map((y, i) => [xi[i], i === 0 ? -40 : i === 1 ? -46 : y + 4]).concat([[-8, unten - 4]]);
      g += locke(aussen, innen, { farbe: hf, dunkel: hd, s: 'l', amp: -amp });
      if (stil === 'kurz') g += lockenkranz([[-46, unten - 4], [-28, unten]], 8, hf, hd);
      g += strich('M16,-46 C6,-56 -14,-56 -30,-44', C.hairLight, 2.2);
    }
    if (o.hut) g += o.hut(o);
    return `<g transform="translate(${cx} ${cy}) scale(${s * dir} ${s})">${g}</g>`;
  }

  /* Kopfbedeckungen (Koordinaten relativ zum Kopf) */
  const HUETE = {
    krone(o) {
      return `<g transform="translate(${o.kx || 0} ${o.ky || -54}) rotate(${o.kr === undefined ? -6 : o.kr}) scale(${o.ks || 1})">` +
        flaeche('M-30,4 C-32,-40 32,-40 30,4Z', o.kappe || C.red, { s: 'r', s2: 'ru' }) +
        strich('M-14,-28 C-16,-14 -16,-4 -14,4 M10,-30 C12,-16 12,-4 10,4', C.redDark, 1.3) +
        (o.kreuz ? flaeche('M-3,-46 H3 V-40 H9 V-34 H3 V-26 H-3 V-34 H-9 V-40 H-3Z', C.gold, { sw: 1.3 }) + kreis(0, -24, 5, C.gold, 1.3) : '') +
        flaeche('M-40,6 L-44,-26 L-28,-12 L-15,-36 L0,-14 L15,-36 L28,-12 L44,-26 L40,6Z', C.gold, { s: 'r', sw: 1.8 }) +
        strich('M-36,-4 L-38,-18 M-15,-8 L-15,-26 M15,-8 L15,-26 M36,-4 L38,-18', C.goldDark, 1.1) +
        strich('M-28,-12 C-24,-6 -20,-4 -15,-8 M28,-12 C24,-6 20,-4 15,-8 M0,-14 C-4,-8 -8,-6 -12,-8 M0,-14 C4,-8 8,-6 12,-8', C.goldDark, 1) +
        perlen('M-44,-29 L-28,-12 L-15,-36 L0,-14 L15,-36 L28,-12 L44,-26', 1.6, 5.2) +
        [[-44, -29], [-15, -39], [15, -39], [44, -29]].map(([x, y]) => kreis(x, y, 5, '#fbf8ef', 1.3) + `<circle cx="${x - 1.6}" cy="${y - 1.6}" r="1.6" fill="#fff"/>` + kreis(x, y - 7, 2.2, C.gold, 0.9)).join('') +
        edelstein(-15, -20, 3.6, C.red) + edelstein(15, -20, 3.6, C.red) + edelstein(-34, -8, 2.4, C.green, 'raute') + edelstein(34, -8, 2.4, C.green, 'raute') + edelstein(0, -2, 2.6, C.blue) +
        flaeche('M-42,2 C-14,-4 14,-4 42,2 L42,20 C14,14 -14,14 -42,20Z', C.gold, { s: 'r', sw: 1.8 }) +
        perlen('M-40,4.5 C-14,-1.5 14,-1.5 40,4.5', 1.5, 4.2) + perlen('M-40,18.5 C-14,12.5 14,12.5 40,18.5', 1.5, 4.2) +
        fassung(0, 10.5, 4.2, C.red) + fassung(-22, 11.5, 3, C.blue) + fassung(22, 11.5, 3, C.blue) +
        edelstein(-34, 12, 2, C.green, 'raute') + edelstein(34, 12, 2, C.green, 'raute') + edelstein(-11, 11, 1.6, C.red) + edelstein(11, 11, 1.6, C.red) +
        '</g>';
    },
    turban(o) {
      return '<g transform="translate(-2 -46) rotate(-4)">' +
        flaeche('M-44,14 C-54,-18 -30,-44 0,-44 C30,-46 52,-22 44,12 C24,22 -24,24 -44,14Z', C.red, { s: 'r', s2: 'ru' }) +
        flaeche('M-46,0 C-20,-16 18,-22 46,-6 L44,6 C18,-8 -20,-4 -44,12Z', C.gold, { s: 'r', sw: 1.5 }) +
        flaeche('M-34,-24 C-14,-36 14,-38 34,-28 L32,-20 C12,-30 -12,-28 -32,-16Z', C.gold, { sw: 1.4 }) +
        strich('M-40,-8 C-18,-20 18,-22 40,-14', C.redDark, 1.6) +
        '<g transform="translate(6 -46) scale(.7)">' +
        flaeche('M-30,6 L-34,-22 L-20,-8 L-10,-30 L0,-10 L10,-30 L20,-8 L34,-22 L30,6Z', C.gold, { s: 'r' }) +
        kreis(-10, -33, 5, C.gold) + kreis(10, -33, 5, C.gold) + kreis(-34, -25, 5, C.gold) + kreis(34, -25, 5, C.gold) +
        '</g>' + kreis(8, -6, 6, C.blue, 1.4) + '</g>';
    },
    barett(o) {
      let feder = '';
      for (let i = 0; i < 9; i++) feder += strich(`M${40 + i * 6},${-56 + i * 7} C${60 + i * 6},${-50 + i * 7} ${70 + i * 5},${-36 + i * 8} ${74 + i * 4},${-20 + i * 9}`, C.redDark, 1.1);
      return '<g transform="translate(0 -44) rotate(-4)">' +
        flaeche('M30,-56 C70,-80 120,-48 122,20 C108,-6 96,-12 92,8 C86,-14 70,-20 66,0 C58,-24 46,-30 30,-30Z', C.red, { s: 'ru', s2: 'u' }) + feder +
        flaeche('M-46,-20 C-46,-62 34,-70 46,-34 C30,-26 -20,-18 -46,-20Z', C.navy, { s: 'r', s2: 'ru' }) +
        flaeche('M-58,-10 C-56,-40 42,-46 64,-20 C66,-8 50,4 34,-2 C10,-12 -30,-10 -50,4 C-58,4 -60,-2 -58,-10Z', C.blue, { s: 'ru' }) +
        strich('M-56,-6 C-30,-18 30,-22 62,-14', C.gold, 5) + strich('M-56,-6 C-30,-18 30,-22 62,-14', C.ink, 1) +
        [-40, -20, 0, 20, 40].map(x => kreis(x, r1(-12 - (x + 60) * 0.04), 3, C.gold, 1)).join('') +
        '</g>';
    },
    zweispitz(o) {
      return `<g transform="translate(0 -46) rotate(${o.hr || -4})">` +
        flaeche('M-46,-6 C-44,-50 40,-56 46,-8Z', o.hutfarbe || C.blue, { s: 'r', s2: 'ru' }) +
        flaeche('M-68,0 C-64,-30 -50,-50 -40,-56 C-36,-36 -30,-16 -36,-2 C-10,-12 18,-12 40,-4 C36,-20 38,-40 46,-58 C58,-46 70,-24 72,0 C40,-10 -30,-12 -68,0Z', C.gold, { s: 'r', sw: 1.6 }) +
        strich('M-60,-6 C-56,-24 -48,-38 -42,-46 M64,-6 C60,-24 54,-38 48,-48', C.goldDark, 1.2) +
        flaeche('M-68,0 C-30,-12 40,-10 72,0 C40,8 -30,8 -68,0Z', o.krempe || C.navy, { s: 'u', sw: 1.4 }) +
        (o.kokarde !== false ? kreis(52, -24, 10, C.red, 1.4) + kreis(52, -24, 5, C.redDark, 1) : '') +
        (o.feder ? flaeche('M-40,-48 C-56,-74 -86,-70 -92,-50 C-78,-58 -62,-56 -50,-44Z', C.red, { s: 'u', sw: 1.4 }) + strich('M-46,-48 C-60,-62 -76,-62 -86,-54', C.redDark, 1.1) : '') +
        '</g>';
    }
  };

  /* ------------------------------------------------------------------ *
   * Requisiten
   * ------------------------------------------------------------------ */
  function zepter(x1, y1, x2, y2, knorrig = false) {
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI - 90;
    let s = roehre(`M0,0 V${r1(len)}`, C.gold, 11, 1.8, 'butt', true);
    s += strich(`M-2.5,4 V${r1(len - 6)}`, C.goldLight, 2);
    for (let t = 34; t < len - 10; t += knorrig ? 26 : 46) {
      s += knorrig
        ? flaeche(`M-6,${t} L-14,${t - 10} L-10,${t - 12} L-2,${t - 4}Z`, C.gold, { sw: 1.3 })
        : flaeche(`M-11,${t} C-11,${t - 7} 11,${t - 7} 11,${t} C11,${t + 7} -11,${t + 7} -11,${t}Z`, C.gold, { s: 'r', sw: 1.6 }) + edelstein(0, t, 2.6, (t / 46) % 2 < 1 ? C.red : C.blue);
    }
    s += flaeche('M0,-46 C9,-40 15,-28 12,-14 C9,-4 5,0 0,2 C-5,0 -9,-4 -12,-14 C-15,-28 -9,-40 0,-46Z', C.gold, { s: 'r', sw: 1.7 });
    s += flaeche('M-14,-22 C-22,-30 -22,-40 -14,-44 C-14,-36 -10,-30 -6,-26Z M14,-22 C22,-30 22,-40 14,-44 C14,-36 10,-30 6,-26Z', C.gold, { sw: 1.4 });
    s += kreis(0, -52, 6, C.gold, 1.6) + flaeche(`M-9,${r1(len)} C-9,${r1(len + 14)} 9,${r1(len + 14)} 9,${r1(len)}Z`, C.gold, { sw: 1.6 });
    s += edelstein(0, -24, 4.2, C.red) + perlen('M-9,-6 C-4,-2 4,-2 9,-6', 1.5, 3.6) + kreis(0, -60, 2.4, '#fbf8ef', 0.9) + strich('M-3,-56 V-42', C.goldLight, 1.4);
    return gruppe(x1, y1, r1(ang), 1, s);
  }

  function schwert(x, y, len, ang, o = {}) {
    let s = flaeche(`M-7,0 L-6,${-len} L0,${-len - 22} L6,${-len} L7,0Z`, o.klinge || C.steel, { s: 'r', sw: 1.7 });
    s += strich(`M0,-6 V${-len - 10}`, C.steelDark, 1.3);
    s += flaeche('M-34,-2 C-28,-12 -14,-8 0,-8 C14,-8 28,-12 34,-2 C28,8 14,4 0,4 C-14,4 -28,8 -34,-2Z', C.gold, { s: 'r', sw: 1.7 });
    s += kreis(-36, -2, 5, C.gold, 1.4) + kreis(36, -2, 5, C.gold, 1.4);
    s += strich(`M-2.6,-8 V${-len + 6} M2.6,-8 V${-len + 6}`, '#fff', 0.8).replace('stroke-width', 'stroke-opacity=".55" stroke-width') + strich(`M-4,-14 L-3,${-len * 0.4}`, '#fff', 1.6).replace('stroke-width', 'stroke-opacity=".6" stroke-width');
    s += edelstein(0, -2, 3.2, C.red) + edelstein(-36, -2, 2, C.blue) + edelstein(36, -2, 2, C.blue);
    s += roehre('M0,4 V40', o.griff || C.redDark, 10, 1.8, 'butt', true) + strich('M-5,12 L5,16 M-5,22 L5,26 M-5,32 L5,36', C.gold, 1.6) + kreis(0, 47, 8, C.gold, 1.6) + edelstein(0, 47, 3.4, C.red);
    return gruppe(x, y, ang, 1, s);
  }

  function thron(x, y, polster, o = {}) {
    let s = flaeche(`M${x - 74},${y + 300} V${y + 40} C${x - 74},${y - 14} ${x - 40},${y - 40} ${x},${y - 40} C${x + 40},${y - 40} ${x + 74},${y - 14} ${x + 74},${y + 40} V${y + 300}Z`, C.gold, { s: 'r' });
    s += flaeche(`M${x - 58},${y + 300} V${y + 46} C${x - 58},${y + 4} ${x - 32},${y - 22} ${x},${y - 22} C${x + 32},${y - 22} ${x + 58},${y + 4} ${x + 58},${y + 46} V${y + 300}Z`, polster, { muster: 'skk-damast', s: 'r', s2: 'r' });
    // geschnitzte Rahmenleiste: Perlstab + Edelsteine
    s += perlen(`M${x - 66},${y + 300} V${y + 40} C${x - 66},${y - 8} ${x - 36},${y - 32} ${x},${y - 32} C${x + 36},${y - 32} ${x + 66},${y - 8} ${x + 66},${y + 40} V${y + 300}`, 2.2, 7.4, C.goldLight);
    for (let a = -1.15; a <= 1.15; a += 0.46) s += fassung(r1(x + Math.sin(a) * 66), r1(y + 40 - Math.cos(a) * 72), 3.4, Math.abs(a) < 0.3 ? C.blue : C.red);
    s += zierborte(`M${x - 58},${y + 46} C${x - 58},${y + 4} ${x - 32},${y - 22} ${x},${y - 22} C${x + 32},${y - 22} ${x + 58},${y + 4} ${x + 58},${y + 46}`, 9);
    // Polsterknöpfe (Capitonné)
    for (let yy = y + 50; yy < y + 300; yy += 46) for (let xx = x - 36; xx <= x + 36; xx += 36) s += strich(`M${xx - 7},${yy - 7} L${xx},${yy} L${xx + 7},${yy - 7} M${xx - 7},${yy + 7} L${xx},${yy} L${xx + 7},${yy + 7}`, '#000', 0.8).replace('stroke="#000"', 'stroke="#000" stroke-opacity=".35"') + knopf(xx, yy, 3, C.gold);
    s += flaeche(`M${x - 26},${y - 34} C${x - 30},${y - 62} ${x - 8},${y - 74} ${x},${y - 64} C${x + 8},${y - 74} ${x + 30},${y - 62} ${x + 26},${y - 34}Z`, o.krone || C.red, { s: 'r', s2: 'ru' });
    s += strich(`M${x - 16},${y - 52} C${x - 8},${y - 44} ${x + 8},${y - 44} ${x + 16},${y - 52}`, C.redDark, 1.3) + perlen(`M${x - 24},${y - 38} C${x - 10},${y - 34} ${x + 10},${y - 34} ${x + 24},${y - 38}`, 1.8, 5) +
      quaste(x - 28, y - 30, 0.8) + quaste(x + 28, y - 30, 0.8) + kreis(x, y - 72, 5, C.gold, 1.3) + kreis(x, y - 80, 2.6, C.gold, 1) + edelstein(x, y - 54, 4, C.gold === (o.krone || C.red) ? C.red : C.gold);
    return s;
  }

  function speer(x1, y1, x2, y2) {
    const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI + 90;
    return roehre(`M${x1},${y1} L${x2},${y2}`, C.gold, 10, 1.8, 'butt', true) +
      gruppe(x2, y2, r1(ang), 1,
        flaeche('M0,-70 C12,-46 14,-22 6,0 H-6 C-14,-22 -12,-46 0,-70Z', C.blue, { s: 'r', sw: 1.8 }) + strich('M0,-62 V-4', C.blueDark, 1.4) +
        flaeche('M-12,0 H12 L8,12 H-8Z', C.gold, { sw: 1.6 }) + flaeche('M-6,12 H6 L5,26 H-5Z', C.gold, { sw: 1.4 }));
  }

  function saebel(x, y, ang) {
    return gruppe(x, y, ang, 1,
      flaeche('M-4,0 C-14,-90 30,-200 140,-250 C60,-190 18,-100 9,0Z', C.blue, { s: 'r', sw: 1.8 }) +
      strich('M3,-8 C0,-90 34,-180 128,-242', C.blueDark, 1.3) +
      flaeche('M-26,-2 C-16,-12 22,-12 32,-2 C22,6 -16,6 -26,-2Z', C.gold, { s: 'r', sw: 1.7 }) +
      roehre('M3,4 V36', C.gold, 10, 1.8, 'butt', true) + kreis(3, 42, 7, C.gold, 1.6));
  }

  function trommel(x, y, rot = -6) {
    let s = flaeche('M-90,-20 V50 C-90,80 90,80 90,50 V-20Z', C.goldLight, { s: 'r', s2: 'r' });
    for (let i = -84; i <= 84; i += 28) s += strich(`M${i},-12 L${i + 14},60 M${i + 28},-12 L${i + 14},60`, C.red, 2.4);
    s += flaeche('M-92,46 C-92,74 92,74 92,46 V58 C92,86 -92,86 -92,58Z', C.red, { s: 'r', sw: 1.6 });
    s += `<ellipse cx="0" cy="-20" rx="90" ry="26" fill="#f6eedb" stroke="${C.ink}" stroke-width="1.9"/>`;
    s += `<ellipse cx="0" cy="-20" rx="90" ry="26" fill="url(#skk-sv)" mask="url(#skk-m-ru)"/>`;
    s += flaeche('M-92,-20 C-92,8 92,8 92,-20 V-10 C92,18 -92,18 -92,-10Z', C.red, { s: 'r', sw: 1.6 });
    s += perlen('M-88,-10 C-60,8 60,8 88,-10', 1.8, 9, C.gold) + perlen('M-88,56 C-60,76 60,76 88,56', 1.8, 9, C.gold);
    s += `<ellipse cx="0" cy="-20" rx="70" ry="18" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1"/>` + strich('M-60,-30 C-30,-38 20,-40 50,-34', '#fff', 2);
    s += quaste(-70, 22, 0.8, C.red) + quaste(70, 26, 0.8, C.red);
    return gruppe(x, y, rot, 1, s);
  }

  function schild(x, y, rx, ry, rot = -14) {
    const kreuz = 'M0,-46 C6,-40 4,-30 8,-24 C14,-30 20,-28 22,-22 C18,-16 12,-14 8,-10 C20,-8 36,-14 44,-8 C46,-2 46,2 44,8 C36,14 20,8 8,10 C12,14 18,16 22,22 C20,28 14,30 8,24 C4,30 6,40 0,46 C-6,40 -4,30 -8,24 C-14,30 -20,28 -22,22 C-18,16 -12,14 -8,10 C-20,8 -36,14 -44,8 C-46,2 -46,-2 -44,-8 C-36,-14 -20,-8 -8,-10 C-12,-14 -18,-16 -22,-22 C-20,-28 -14,-30 -8,-24 C-4,-30 -6,-40 0,-46Z';
    return gruppe(x, y, rot, 1,
      `<ellipse rx="${rx}" ry="${ry}" fill="${C.red}" stroke="${C.ink}" stroke-width="2.2"/>` +
      `<ellipse rx="${rx}" ry="${ry}" fill="url(#skk-sv)" mask="url(#skk-m-ru)"/>` +
      `<ellipse rx="${rx - 10}" ry="${ry - 10}" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-dasharray="2 5"/>` +
      `<ellipse rx="${rx - 18}" ry="${ry - 18}" fill="none" stroke="${C.redDark}" stroke-width="1.4"/>` +
      `<g transform="scale(${r1(rx / 56)} ${r1(ry / 56)})">${flaeche(kreuz, C.yellow, { s: 'r', sw: 1.5 })}${strich('M0,-40 V40 M-40,0 H40', C.goldDark, 0.8)}</g>` +
      [0, 90, 180, 270].map(a => edelstein(r1(Math.cos(a / 57.3) * (rx - 30)), r1(Math.sin(a / 57.3) * (ry - 30)), 4, a % 180 ? C.blue : C.green)).join('') +
      `<circle r="15" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.6"/><circle r="15" fill="url(#skk-rg-licht)"/>` + edelstein(0, 0, 7, C.red) +
      `<ellipse rx="${rx - 4}" ry="${ry - 4}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="40 300"/>`);
  }

  function lilie(x, y, s = 1, rot = 0, farbe = C.gold) {
    return gruppe(x, y, rot, s,
      flaeche('M0,-26 C7,-18 8,-8 3,2 L-3,2 C-8,-8 -7,-18 0,-26Z', farbe, { sw: 1.3 }) +
      flaeche('M-3,0 C-10,-4 -18,-2 -20,-12 C-12,-14 -6,-8 -2,-4Z M3,0 C10,-4 18,-2 20,-12 C12,-14 6,-8 2,-4Z', farbe, { sw: 1.3 }) +
      flaeche('M-9,2 H9 V7 H-9Z', farbe, { sw: 1.3 }) + flaeche('M-3,7 C-6,14 -2,20 0,22 C2,20 6,14 3,7Z', farbe, { sw: 1.2 }));
  }

  /* ------------------------------------------------------------------ *
   * Die zwölf Figuren (je obere Hälfte, wird um 180° gedreht wiederholt)
   * ------------------------------------------------------------------ */
  const krone = HUETE.krone;
  // Gestickte Ziernaht (Goldranke mit roten Beeren) statt einfacher Steppnaht
  const zierNaht = (d, farbe = C.gold) => stickerei(d, farbe, 15, { gr: 0.9 });
  // Stoffe: Grundfarbe → Webmuster, je Figur
  const STOFFE = {
    eichel: { koenig: { [C.blue]: 'skk-lilien' }, ober: { [C.green]: 'skk-ranken' }, unter: { [C.green]: 'skk-lilien', [C.red]: 'skk-gitter' } },
    gras: { koenig: { [C.green]: 'skk-ranken', [C.red]: 'skk-damast' }, ober: { [C.green]: 'skk-gitter', [C.yellow]: 'skk-ranken' }, unter: { [C.red]: 'skk-ranken', [C.green]: 'skk-lilien' } },
    herz: { koenig: { [C.green]: 'skk-damast' }, ober: { [C.green]: 'skk-lilien' }, unter: { [C.red]: 'skk-gitter', [C.blue]: 'skk-ranken' } },
    schellen: { koenig: { [C.green]: 'skk-ranken', [C.red]: 'skk-damast' }, ober: { [C.red]: 'skk-lilien', [C.blue]: 'skk-gitter' }, unter: { [C.red]: 'skk-ranken', [C.blue]: 'skk-gitter', [C.green]: 'skk-lilien' } }
  };
  const FIGUREN = {
    herz: {
      koenig() {
        return kopfFrontal(302, 168, { t: -0.2, s: 1.14, haar: 'wellig', haarFarbe: '#e9b443', lid: 0.3, blick: -0.7, kinn: 0.4, hut: krone, kreuz: true, kr: -4 }) +
          thron(440, 250, C.green) +
          // Körper
          flaeche('M196,330 C200,282 238,262 300,258 C362,262 404,282 418,322 L436,420 C444,460 448,482 452,505 H166 C170,470 180,440 188,410Z', C.red, { s: 'lr', s2: 'r', muster: 'skk-damast' }) +
          falte('M232,360 C226,400 222,450 218,505') + falte('M368,360 C376,400 382,450 390,505') + falte('M330,360 C334,410 336,460 336,505', 3, 1) +
          flaeche('M280,300 H312 L316,505 H276Z', C.gold, { s: 'r' }) +
          borte('M278,300 L274,505', 4) + borte('M314,300 L318,505', 4) + zierNaht('M206,360 C200,420 196,460 194,505') + zierNaht('M406,360 C414,420 420,460 426,505') +
          [320, 346, 372, 398, 424].map(y => knopf(296, y, 5, C.red)).join('') +
          strich('M282,310 L282,500 M310,310 L312,500', C.goldDark, 1) +
          flaeche('M214,436 C258,446 338,446 392,436 L394,458 C340,468 258,468 212,458Z', C.gold, { s: 'r', sw: 1.7 }) +
          flaeche('M284,440 H310 V462 H284Z', C.gold, { sw: 1.5 }) + [232, 252, 272, 322, 342, 362, 382].map(x => knopf(x, 448, 3.4, C.goldDark)).join('') + `<ellipse cx="297" cy="451" rx="6" ry="7" fill="${C.red}" stroke="${C.ink}" stroke-width="1.1"/>` +
          // rechter Arm (vom Betrachter)
          aermel('M418,318 C434,370 436,420 412,470', C.red, 60) +
          flaeche('M424,350 C430,360 432,372 430,384 L422,380Z M432,400 C434,410 434,420 430,430 L424,426Z', C.blue, { sw: 1.1 }) +
          ruesche(406, 482, 30, -30) + handOffen(394, 500, 20, 1.05) +
          // Hermelinkragen
          flaeche(wellen([[192, 304], [206, 270], [236, 246], [270, 232], [300, 230], [332, 232], [368, 244], [400, 262], [424, 296]], -5) + ' C400,330 360,338 300,342 C240,338 212,330 192,304Z', C.fur, { sw: 1.6, muster: 'skk-fell' }) +
          `<path d="M192,304 C206,270 236,246 300,230 C368,244 400,262 424,296 C400,330 360,338 300,342 C240,338 212,330 192,304Z" fill="url(#skk-sb)" mask="url(#skk-m-u)"/>` +
          [[214, 300], [236, 318], [262, 292], [338, 292], [366, 316], [392, 298], [300, 322], [252, 262], [350, 262]].map(([x, y]) => `<path d="M${x},${y - 7} l-3.5,10 l3.5,-2.5 l3.5,2.5Z" fill="${C.ink}"/>`).join('') +
          flaeche('M276,236 C284,252 316,252 324,236 L320,250 C312,262 288,262 280,250Z', C.white, { sw: 1.3 }) +
          pip('herz', 298, 290, 0.32) +
          kette(232, 290, 300, 340, 368, 290, 16) +
          // linker Arm mit Zepter
          aermel('M222,304 C196,340 186,392 176,428', C.red, 60) +
          flaeche('M196,340 C192,352 190,364 190,376 L198,374Z M186,392 C184,402 182,412 182,422 L190,420Z', C.blue, { sw: 1.1 }) +
          zepter(118, 230, 118, 505) + faust(124, 444, 0, 1.15, true) +
          ruesche(172, 438, 30, 30);
      },
      ober() {
        return kopfFrontal(280, 162, { t: 0.1, s: 1.14, haar: 'wellig', haarFarbe: '#d9a23a', haarDunkel: '#7d4f0c', lid: 0.6, blick: 0.8, nase: 'lang', kinn: 0.6, mund: 'ernst', hut: HUETE.barett }) +
          flaeche('M194,300 C198,262 238,240 282,238 C330,240 380,262 392,300 L372,384 C386,424 398,464 406,505 H166 C176,464 192,424 206,384Z', C.green, { s: 'lr', s2: 'r' }) +
          borte('M256,262 C252,300 252,340 256,370', 5) + borte('M312,262 C316,300 316,340 312,370', 5) + zierNaht('M220,300 C214,340 212,360 214,372') + zierNaht('M360,300 C366,340 368,360 364,372') +
          falte('M226,400 C222,440 214,470 206,505') + falte('M340,400 C346,440 352,470 360,505') +
          // Rock-Besatz
          flaeche('M262,388 H286 V505 H262Z', C.gold, { s: 'r', sw: 1.4 }) + flaeche('M296,388 H320 V505 H296Z', C.gold, { s: 'r', sw: 1.4 }) +
          [404, 428, 452, 476, 500].map(y => knopf(274, y, 3.5, C.goldDark) + knopf(308, y, 3.5, C.goldDark)).join('') +
          // Brust
          [236, 252, 314, 330].map(x => `<ellipse cx="${x}" cy="304" rx="6" ry="16" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.1"/><ellipse cx="${x}" cy="304" rx="3.4" ry="12.5" fill="${C.red}"/><ellipse cx="${x}" cy="304" rx="3.4" ry="12.5" fill="url(#skk-sv)"/>`).join('') +
          ornament(284, 328, 1.25) +
          flaeche('M248,236 H318 L314,262 H252Z', C.gold, { s: 'r', sw: 1.5 }) +
          flaeche('M212,368 C250,378 318,378 356,368 L358,388 C318,398 250,398 210,388Z', C.gold, { s: 'r', sw: 1.6 }) +
          flaeche('M270,368 H298 V394 H270Z', C.gold, { sw: 1.4 }) + `<rect x="277" y="374" width="14" height="14" fill="none" stroke="${C.ink}" stroke-width="1.2"/>` +
          // Arme in die Hüften gestemmt
          aermel('M206,292 C176,320 152,370 148,428', C.green, 52) +
          handOffen(148, 452, 6, 1.1) + manschette(148, 432, 6, C.gold, 58, 22) +
          aermel('M382,292 C414,326 428,370 404,410', C.green, 52) +
          handOffen(386, 432, -20, 1.05) + manschette(400, 416, -40, C.gold, 58, 22) +
          rippenpuffe(202, 274, 36, 30, C.red, -20) + rippenpuffe(384, 274, 36, 30, C.red, 20) +
          strich(wellen([[170, 296], [186, 300], [202, 302], [218, 300], [234, 296]], 4), C.gold, 4) +
          strich(wellen([[352, 296], [368, 300], [384, 302], [400, 300], [416, 296]], 4), C.gold, 4) +
          // Hirschfänger-Parierstange
          flaeche('M150,476 C160,466 176,468 186,474 L290,474 C300,464 312,464 320,474 L398,474 C408,468 422,470 428,480 C420,486 408,486 400,482 L320,484 C312,494 300,494 290,484 L186,484 C176,490 160,490 150,482Z', C.gold, { s: 'r', sw: 1.6 }) +
          knopf(305, 479, 7, C.red) + fransen(305, 487, 18, 14) + [178, 206, 234, 262, 352, 380, 408].map(x => knopf(x, 479, 2.6, C.goldDark)).join('');
      },
      unter() {
        return kopfProfil(386, 150, { s: 1.14, haar: 'lang', haarFarbe: '#f0c45c', braue: 'streng', lid: 0.3 }) +
          speer(270, 260, 112, 74) + gruppe(150, 118, -38, 1, fransen(0, 0, 16, 26, C.red)) +
          flaeche('M262,300 C270,262 322,240 382,238 C442,240 480,264 488,302 L482,420 C486,452 490,480 492,505 H288 C288,472 286,446 284,420Z', C.red, { s: 'lr', s2: 'r' }) +
          falte('M330,330 C324,380 318,440 312,505') + falte('M450,330 C456,380 462,440 468,505') +
          flaeche('M338,240 L430,238 L390,304Z', C.blue, { s: 'u', sw: 1.6 }) + borte('M338,240 L390,304 L430,238', 4) + zierNaht('M300,320 C296,370 294,420 292,446') + zierNaht('M470,330 C474,380 476,420 478,446') +
          ornament(400, 360, 1.55, 0) + flaeche('M392,400 H408 L412,450 H388Z', C.gold, { s: 'r', sw: 1.3 }) +
          flaeche('M290,446 C340,456 440,456 486,446 L488,468 C440,476 340,476 288,468Z', C.gold, { s: 'r', sw: 1.6 }) +
          [312, 336, 360, 384, 408, 432, 456].map(x => strich(`M${x},450 V472`, C.goldDark, 1.1)).join('') +
          // rechter Arm hängt herab (blau)
          aermel('M476,318 C486,370 490,420 484,490', C.blue, 50) +
          puffe(474, 300, 30, 40, C.red, C.gold, 10) +
          // Arm mit Speer
          aermel('M296,282 C230,310 130,236 172,200', C.blue, 48) +
          puffe(300, 286, 44, 48, C.red, C.gold, -10) +
          faust(199, 176, -40, 1.12) + manschette(174, 198, 50, C.gold, 50, 20, false) +
          // Säbelgriff an der Hüfte
          schwert(298, 432, 40, 200, { griff: C.red });
      }
    },
    schellen: {
      koenig() {
        return kopfFrontal(318, 170, { t: 0.3, s: 1.14, haar: 'kurz', haarFarbe: '#e6ad3a', lid: 0.4, kinn: 0.75, blick: 0.2, hut: krone, kr: -4 }) +
          thron(452, 238, C.red, { krone: C.gold }) +
          flaeche('M206,330 C212,286 250,264 316,262 C380,264 420,286 432,326 L446,420 C452,460 456,484 458,505 H178 C182,470 190,440 198,410Z', C.green, { s: 'lr', s2: 'r' }) +
          falte('M240,380 C236,420 232,460 228,505') + falte('M392,380 C398,420 404,460 410,505') +
          flaeche('M302,300 H330 L332,350 H300Z', C.gold, { s: 'r', sw: 1.4 }) + borte('M300,300 L298,350', 3) + borte('M332,300 L334,350', 3) + kette(250, 298, 316, 350, 384, 298, 16) + zierNaht('M218,350 C212,400 206,450 202,505') + zierNaht('M420,350 C426,400 432,450 436,505') + [312, 326, 340].map(y => knopf(316, y, 4, C.red)).join('') +
          // Brustornament (Flamme)
          gruppe(316, 384, 0, 1.1, flaeche('M0,-30 C10,-20 20,-26 34,-30 C26,-18 30,-6 46,-2 C30,4 16,2 8,10 C10,20 6,30 0,38 C-6,30 -10,20 -8,10 C-16,2 -30,4 -46,-2 C-30,-6 -26,-18 -34,-30 C-20,-26 -10,-20 0,-30Z', C.yellow, { s: 'r', sw: 1.6 }) +
            flaeche('M0,-16 C6,-10 14,-12 20,-14 C14,-6 18,0 26,2 C16,4 8,4 4,8 C4,14 2,20 0,24 C-2,20 -4,14 -4,8 C-8,4 -16,4 -26,2 C-18,0 -14,-6 -20,-14 C-14,-12 -6,-10 0,-16Z', C.red, { sw: 1.2 }) + knopf(0, -2, 5, C.red)) +
          flaeche('M220,450 C270,460 370,460 420,450 L422,472 C370,482 270,482 218,472Z', C.gold, { s: 'r', sw: 1.6 }) +
          strich(wellen([[226, 460], [246, 462], [266, 464], [286, 465], [306, 466], [326, 466], [346, 465], [366, 464], [386, 462], [406, 460]], 3), C.red, 1.6) +
          // rechter Arm
          aermel('M426,320 C446,380 446,430 424,470', C.green, 60) +
          [[436, 352], [442, 392]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="15" fill="${C.red}" stroke="${C.ink}" stroke-width="1.1"/>`).join('') +
          handOffen(408, 494, 40, 1.05) + manschette(422, 472, -30, C.gold, 62, 26) +
          // Spitzenkragen
          flaeche(wellen([[236, 270], [254, 248], [284, 236], [316, 232], [350, 236], [380, 248], [400, 270], [384, 292], [350, 300], [316, 302], [282, 300], [252, 292], [236, 270]], -5) + 'Z', C.lace, { sw: 1.5, muster: 'skk-spitze' }) +
          `<path d="M236,270 C254,248 284,236 316,232 C350,236 380,248 400,270 C384,292 350,300 316,302 C282,300 252,292 236,270Z" fill="url(#skk-sb)" mask="url(#skk-m-r)"/>` +
          [[262, 282], [290, 290], [342, 290], [370, 282], [316, 294]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="${C.laceShade}" stroke-width="1"/>`).join('') +
          // linker Arm mit Zepter
          aermel('M226,304 C196,346 168,394 150,436', C.green, 60) +
          [[200, 344], [184, 380]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="15" fill="${C.red}" stroke="${C.ink}" stroke-width="1.1" transform="rotate(25 ${x} ${y})"/>`).join('') +
          zepter(112, 250, 112, 505) + faust(116, 450, 0, 1.15, true) +
          manschette(152, 440, 30, C.gold, 62, 26);
      },
      ober() {
        return kopfFrontal(302, 158, { t: 0.6, s: 1.14, haar: 'wellig', haarFarbe: '#dca23c', lid: 0.5, blick: 1, nase: 'lang', mund: 'ernst', braue: 'streng' }) +
          flaeche('M212,300 C218,262 256,242 300,240 C344,242 382,262 388,300 L376,400 C384,440 392,470 398,505 H202 C208,470 216,440 224,400Z', C.red, { s: 'lr', s2: 'r' }) +
          flaeche('M288,250 H312 L314,400 H286Z', C.gold, { s: 'r', sw: 1.4 }) + borte('M286,252 L284,400', 3) + borte('M314,252 L316,400', 3) + zierNaht('M262,300 C258,340 256,370 256,400') + zierNaht('M338,300 C342,340 344,370 344,400') + [272, 296, 320, 344, 368].map(y => knopf(300, y, 4, C.goldDark)).join('') +
          [[246, 330], [354, 330]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="30" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.3"/><ellipse cx="${x}" cy="${y}" rx="3" ry="22" fill="${C.redDark}"/>`).join('') +
          flaeche('M220,400 C270,410 330,410 380,400 L382,422 C330,432 270,432 218,422Z', C.gold, { s: 'r', sw: 1.6 }) + [236, 260, 284, 316, 340, 364].map(x => knopf(x, 412, 3, C.goldDark)).join('') + fransen(250, 428, 22, 20) + fransen(350, 428, 22, 20) +
          falte('M240,430 C236,460 232,480 230,505') + falte('M360,430 C364,460 368,480 370,505') +
          // Unterarme (blau) diagonal zur Mitte
          aermel('M214,330 C192,380 214,402 262,398', C.blue, 46) +
          aermel('M388,330 C412,392 384,440 338,446', C.blue, 46) +
          puffe(216, 300, 42, 52, C.yellow, C.red, -8) + puffe(386, 300, 42, 52, C.yellow, C.red, 8) +
          // Dolch senkrecht, Spitze nach unten
          gruppe(300, 470, 180, 1, flaeche('M-7,0 L-6,-110 L0,-128 L6,-110 L7,0Z', C.blue, { s: 'r', sw: 1.6 }) + strich('M0,-8 V-118', C.blueDark, 1.2) +
            flaeche('M-28,-2 C-20,-10 20,-10 28,-2 C20,6 -20,6 -28,-2Z', C.gold, { s: 'r', sw: 1.6 }) + roehre('M0,4 V96', C.gold, 11, 1.8, 'butt', true) + knopf(0, 102, 7, C.gold)) +
          faust(300, 398, 0, 1.1) + faust(300, 444, 0, 1.1, true) +
          ruesche(262, 398, 22, 90, C.white) + ruesche(338, 446, 22, 90, C.white) +
          // Spitzenkragen
          flaeche(wellen([[226, 270], [246, 248], [276, 236], [300, 234], [326, 236], [356, 248], [376, 270], [352, 286], [326, 290], [300, 292], [274, 290], [248, 286], [226, 270]], -5) + 'Z', C.lace, { sw: 1.5, muster: 'skk-spitze' }) +
          `<path d="M226,270 C246,248 276,236 300,234 C326,236 356,248 376,270 C352,286 326,290 300,292 C274,290 248,286 226,270Z" fill="url(#skk-sb)" mask="url(#skk-m-r)"/>` +
          [[254, 276], [282, 282], [318, 282], [346, 276]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="${C.laceShade}" stroke-width="1"/>`).join('');
      },
      unter() {
        return kopfProfil(372, 168, { s: 1.14, haar: 'wellig', haarFarbe: '#e4ae48', nase: 'gebogen', braue: 'streng', lid: 0.15 }) +
          saebel(392, 84, -135) +
          // blauer Umhang hinten rechts
          flaeche('M420,320 C460,360 488,420 486,505 H400 C410,440 412,380 420,320Z', C.blue, { s: 'lr', s2: 'r' }) +
          flaeche('M236,322 C246,282 300,264 352,264 C404,266 434,292 440,332 L434,440 C438,470 440,490 442,505 H246 C244,484 242,462 244,440Z', C.red, { s: 'lr', s2: 'r' }) + zierNaht('M262,330 C256,380 254,420 254,446') + zierNaht('M420,332 C424,380 426,420 426,446') + borte('M262,290 C300,272 380,270 424,296', 5) +
          falte('M270,340 C266,390 262,440 258,505') +
          // Rückenornament mit Schlüsselloch
          gruppe(340, 380, 0, 1, flaeche('M0,-80 C10,-66 26,-64 28,-48 C30,-30 22,-20 30,-6 C36,8 30,30 20,46 C10,58 4,66 0,76 C-4,66 -10,58 -20,46 C-30,30 -36,8 -30,-6 C-22,-20 -30,-30 -28,-48 C-26,-64 -10,-66 0,-80Z', C.gold, { s: 'r', sw: 1.6 }) +
            strich('M-18,-46 C-10,-40 10,-40 18,-46 M-20,20 C-10,26 10,26 20,20', C.goldDark, 1.2) +
            `<path d="M0,-12 C6,-12 8,-4 4,0 L6,14 H-6 L-4,0 C-8,-4 -6,-12 0,-12Z" fill="${C.ink}"/>`) +
          flaeche('M246,448 C300,458 390,458 438,448 L440,470 C390,480 300,480 244,470Z', C.gold, { s: 'r', sw: 1.6 }) + [262, 290, 318, 346, 374, 402, 426].map(x => knopf(x, 460, 3.2, C.goldDark)).join('') +
          flaeche('M244,470 C300,480 390,480 440,470 L442,505 H242Z', C.yellow, { s: 'r', sw: 1.5 }) +
          [256, 276, 296, 316, 336, 356, 376, 396, 416, 432].map(x => strich(`M${x},478 V505`, C.goldDark, 1.2)).join('') +
          // linker Arm hängt
          aermel('M232,340 C214,380 210,420 220,460', C.green, 48) + handOffen(224, 476, -6, 1.05) + manschette(222, 462, -10, C.gold, 52, 20, false) +
          puffe(234, 330, 34, 44, C.yellow, C.red, -6) +
          // erhobener Arm
          aermel('M424,288 C496,250 488,152 432,96', C.green, 46) +
          puffe(420, 296, 40, 46, C.yellow, C.red, 12) +
          faust(404, 68, -135, 1.12) + manschette(436, 100, -45, C.gold, 50, 20, false);
      }
    },
    gras: {
      koenig() {
        return kopfProfil(320, 158, { dir: -1, s: 1.14, haar: 'lang', haarFarbe: '#e8bf62', schnurrbart: true, nase: 'gebogen', alter: true, hut: HUETE.turban }) +
          flaeche('M380,430 C430,420 500,440 520,505 H400Z', C.red, { s: 'lr', s2: 'r' }) +
          flaeche('M206,350 C210,300 250,276 330,272 C410,276 450,302 456,350 L466,430 C470,460 474,484 476,505 H190 C192,470 196,440 200,410Z', C.green, { s: 'lr', s2: 'r' }) + flaeche('M318,360 H350 L354,505 H314Z', C.gold, { s: 'r', sw: 1.4 }) + borte('M316,360 L312,505', 3) + borte('M352,360 L356,505', 3) + [384, 410, 436, 462, 488].map(y => knopf(334, y, 5, C.red)).join('') +
          falte('M262,380 C258,420 254,460 252,505') + falte('M410,390 C414,430 418,470 420,505') +
          // geschlitzte rote Ärmelpuffen
          puffe(246, 384, 34, 40, C.red, C.gold, -8) + puffe(440, 390, 34, 40, C.red, C.gold, 8) +
          // Hermelinkragen
          flaeche(wellen([[214, 330], [226, 294], [256, 266], [296, 252], [338, 250], [380, 256], [418, 274], [448, 306], [462, 338]], -6) + ' C430,356 390,350 340,360 C300,368 250,356 214,330Z', C.fur, { sw: 1.6, muster: 'skk-fell' }) +
          `<path d="M214,330 C226,294 256,266 338,250 C418,274 448,306 462,338 C430,356 390,350 340,360 C300,368 250,356 214,330Z" fill="url(#skk-sb)" mask="url(#skk-m-ru)"/>` +
          [[240, 320], [262, 294], [410, 290], [432, 320], [290, 336], [390, 340], [450, 340]].map(([x, y]) => `<path d="M${x},${y - 7} l-3.5,10 l3.5,-2.5 l3.5,2.5Z" fill="${C.ink}"/>`).join('') +
          // goldener Halskragen mit Medaillon
          flaeche('M288,266 C300,300 370,304 384,266 L392,278 C378,318 296,318 280,280Z', C.gold, { s: 'r', sw: 1.6 }) +
          strich(wellen([[290, 284], [304, 296], [322, 302], [340, 302], [358, 298], [374, 290], [386, 280]], 3), C.goldDark, 1.2) +
          `<ellipse cx="338" cy="336" rx="18" ry="20" fill="${C.red}" stroke="${C.ink}" stroke-width="1.6"/>` + knopf(338, 330, 7, C.blue) +
          flaeche('M318,256 L340,262 L358,256 L352,272 H322Z', C.white, { sw: 1.2 }) +
          // Hand auf dem Schoß
          aermel('M440,410 C420,450 380,470 330,478', C.green, 50) + ruesche(326, 478, 26, 80, C.fur) + handOffen(296, 482, 76, 1.1) +
          // Arm mit Zepter
          aermel('M232,400 C222,425 214,440 196,450', C.green, 50) +
          zepter(92, 270, 176, 505, true) + faust(160, 460, -20, 1.15, true) + ruesche(196, 450, 28, 70, C.fur);
      },
      ober() {
        return kopfFrontal(298, 170, { t: 0.15, s: 1.14, haar: 'kurz', haarFarbe: '#c98d36', haarDunkel: '#6e4208', kinn: 0.95, nase: 'stups', lid: 0.15, braue: 'hoch', blick: 0.6, hut: HUETE.zweispitz, feder: true, kokarde: false }) +
          flaeche('M198,310 C204,270 246,250 292,248 C340,250 382,270 390,310 L384,420 C390,450 394,480 396,505 H192 C194,480 196,450 200,420Z', C.green, { s: 'lr', s2: 'r' }) +
          flaeche('M262,256 H326 L330,420 H258Z', C.yellow, { s: 'r', sw: 1.6 }) + [284, 310, 336, 362, 388].map(y => knopf(306, y, 4.5, C.gold)).join('') + zierNaht('M270,262 L266,420') + zierNaht('M318,262 L322,420') +
          flaeche('M276,236 H316 L318,262 C306,268 286,268 274,262Z', C.red, { s: 'r', sw: 1.5 }) +
          // rote Schärpe
          flaeche('M220,268 L246,260 L372,436 L346,444Z', C.red, { s: 'r', sw: 1.6 }) +
          strich('M234,272 L356,440 M228,276 L350,444', C.gold, 1.2) + gruppe(360, 446, -36, 1, fransen(0, 0, 26, 22, C.red)) +
          // blauer Gürtel
          flaeche('M200,400 C250,410 340,410 386,400 L388,424 C340,434 250,434 198,424Z', C.blue, { s: 'r', sw: 1.6 }) +
          strich(wellen([[206, 412], [226, 416], [246, 418], [266, 419], [286, 419], [306, 419], [326, 418], [346, 416], [366, 414], [382, 410]], 3), C.blueDark, 1.4) +
          kreis(326, 418, 9, C.gold, 1.4) +
          aermel('M206,300 C190,350 188,400 196,452', C.green, 54) +
          aermel('M384,300 C402,350 396,394 362,424', C.green, 54) +
          rippenpuffe(208, 290, 38, 34, C.red, -14) + rippenpuffe(382, 290, 38, 34, C.red, 14) +
          trommel(282, 488, -4) +
          strich('M342,418 L292,505', C.brownDark, 5) + strich('M342,418 L292,505', C.goldLight, 2) +
          faust(334, 432, 30, 1.1, true) + manschette(358, 426, -50, C.yellow, 52, 20, false) +
          handOffen(200, 470, 10, 1.1);
      },
      unter() {
        const rot = C.red, ripp = { muster: 'skk-rippen', naht: false };
        return kopfFrontal(384, 168, { t: -0.3, s: 1.1, haar: 'locken', haarFarbe: '#f0c050', mund: 'blasen', lid: 0.65, blick: -0.5, hut: HUETE.zweispitz, hr: 6 }) +
          // Rumpf
          flaeche('M240,318 C246,278 288,258 344,256 C402,258 444,278 454,318 L450,420 C454,452 458,482 460,505 H240 C240,480 238,450 240,420Z', rot, { s: 'lr', s2: 'r' }) +
          flaeche('M306,264 H360 L356,400 H310Z', C.green, { s: 'lr', sw: 1.5 }) +
          [282, 306, 330, 354, 378].map(y => knopf(333, y, 4, C.gold)).join('') + borte('M304,264 L308,400', 4) + borte('M362,264 L358,400', 4) +
          zierNaht('M262,330 C258,370 256,400 256,420') + zierNaht('M432,330 C436,370 438,400 438,420') +
          // blaue Schärpe von der rechten Schulter
          flaeche('M424,262 L452,282 L284,398 L262,378Z', C.blue, { s: 'lr', sw: 1.6 }) +
          strich('M430,268 L272,382 M446,280 L278,392', C.blueDark, 1) + gruppe(272, 398, 40, 1, fransen(0, 0, 26, 24, C.blue)) +
          // Gürtel mit Nieten, Schoß mit Goldborte
          flaeche('M240,402 C300,412 400,412 452,402 L454,424 C400,434 300,434 238,424Z', C.gold, { s: 'r', sw: 1.6 }) +
          [254, 278, 302, 326, 350, 374, 398, 422, 446].map(x => knopf(x, 414, 3.2, C.goldDark)).join('') +
          flaeche('M238,424 H454 L458,505 H236Z', rot, { s: 'lr', s2: 'r' }) +
          borte('M240,432 H452', 5) + borte('M236,498 H458', 5) + [256, 292, 328, 364, 400, 436].map(x => knopf(x, 466, 4, C.gold)).join('') +
          flaeche('M348,432 H372 V505 H348Z', C.gold, { s: 'r', sw: 1.3 }) +
          schwert(482, 426, 40, 160, { griff: C.gold }) +
          // rechter Arm: Ellbogen unten, Hand an der Pfeife beim Mund
          aermel('M438,298 C446,322 456,348 462,372', rot, 48, ripp) +
          aermel('M462,372 C424,336 380,292 346,262', rot, 42, ripp) +
          rippenpuffe(440, 290, 34, 30, rot, 18) +
          // linker Arm: Ellbogen links unten, Unterarm steil hoch zur Pfeife
          aermel('M272,292 C246,304 218,316 198,330', rot, 48, ripp) +
          aermel('M198,330 C204,310 214,292 222,274', rot, 40, ripp) +
          rippenpuffe(270, 286, 34, 30, rot, -30) +
          // Querpfeife mit Grifflöchern, beide Fäuste greifen
          roehre('M108,254 L372,214', C.gold, 10, 1.7, 'round', true) +
          [140, 168, 196, 252, 280, 306].map(x => `<ellipse cx="${x}" cy="${r1(254 - (x - 108) * 0.1515)}" rx="2.6" ry="2" fill="${C.ink}"/>`).join('') +
          strich('M126,248 L126,258 M360,212 L360,222', C.goldDark, 2) +
          faust(220, 236, 81, 1.05, true) + faust(334, 220, 81, 1.05, true) +
          manschette(223, 270, 14, C.gold, 38, 16, false) + manschette(348, 262, -45, C.gold, 40, 16, false);
      }
    },
    eichel: {
      koenig() {
        return kopfProfil(330, 168, { dir: -1, s: 1.14, haar: 'lang', haarFarbe: '#e2ae4a', schnurrbart: true, alter: true, nase: 'gebogen', hut: krone, kappe: C.ink, kr: 6, ky: -58 }) +
          thron(458, 250, C.green) +
          flaeche('M196,320 C206,282 250,262 320,258 C392,262 436,284 446,324 L462,420 C468,458 472,484 474,505 H170 C172,470 178,440 186,410Z', C.red, { s: 'lr', s2: 'r', muster: 'skk-damast' }) +
          // blaues Futter des Mantels
          flaeche('M190,370 C230,420 300,440 380,440 C420,440 452,430 468,416 L474,470 C440,486 380,492 320,486 C260,480 210,450 182,420Z', C.blue, { s: 'u', s2: 'u' }) + borte('M190,370 C230,420 300,440 380,440 C420,440 452,430 468,416', 6) + kette(262, 290, 320, 330, 380, 290, 14) +
          falte('M230,330 C226,360 224,380 222,400') + falte('M420,330 C424,360 426,380 428,400') +
          flaeche('M306,286 H336 L340,440 H302Z', C.red, { muster: 'skk-damast', s: 'r', sw: 1.4 }) +
          [310, 334, 358, 382, 406].map(y => `<path d="M321,${y - 8} l6,8 l-6,8 l-6,-8Z" fill="${C.redDark}" stroke="${C.ink}" stroke-width="1"/>`).join('') +
          strich('M306,290 L302,440 M336,290 L340,440', C.gold, 3) +
          // Kragen mit Schließe
          flaeche('M262,262 C282,280 360,280 380,262 L384,276 C362,298 280,298 258,276Z', C.gold, { s: 'r', sw: 1.5 }) +
          kreis(320, 290, 9, C.gold, 1.5) + knopf(320, 290, 4, C.red) +
          flaeche('M296,248 L320,262 L344,248 L340,266 H300Z', C.white, { sw: 1.2 }) +
          // Hand rafft den Mantel
          aermel('M424,330 C440,390 420,440 380,470', C.red, 56) + handOffen(352, 486, 60, 1.1) + manschette(376, 474, -60, C.gold, 58, 24) +
          // Arm mit Zepter
          aermel('M220,326 C190,380 188,456 152,438', C.red, 58) +
          zepter(232, 182, 84, 470) + faust(110, 420, 27, 1.15, true) + manschette(154, 439, -63, C.gold, 62, 26);
      },
      ober() {
        return kopfFrontal(330, 150, { t: 0.5, s: 1.14, haar: 'wellig', haarFarbe: '#d98f30', haarDunkel: '#7a440a', lid: 0.8, blick: 0.7, nase: 'lang' }) +
          flaeche('M216,276 C224,244 268,226 324,224 C378,226 420,246 428,282 L424,420 C428,452 432,480 434,505 H210 C210,480 208,450 212,420Z', C.green, { s: 'lr', s2: 'r' }) + zierNaht('M240,300 C236,360 234,400 236,436') + zierNaht('M404,300 C408,360 410,400 408,436') +
          flaeche(wellen([[266, 228], [282, 238], [300, 244], [320, 246], [340, 244], [358, 238], [374, 228]], 3) + ' L380,248 C350,266 290,266 260,248Z', C.gold, { s: 'r', sw: 1.5 }) +
          strich(linie([[268, 248], [276, 256], [284, 248], [292, 258], [300, 250], [308, 260], [316, 252], [324, 260], [332, 252], [340, 258], [348, 250], [356, 256], [364, 248], [372, 254]]), C.red, 1.6) +
          flaeche('M224,248 C236,236 252,234 262,240 L254,262 C244,258 232,258 224,262Z', C.gold, { s: 'r', sw: 1.4 }) +
          // Gürtel mit Zickzack
          flaeche('M214,436 C270,446 370,446 428,436 L430,460 C370,470 270,470 212,460Z', C.gold, { s: 'r', sw: 1.6 }) +
          strich(linie([[220, 450], [228, 444], [236, 452], [244, 444], [252, 452], [260, 444], [268, 452], [276, 444], [284, 452], [292, 444], [300, 452], [308, 444], [316, 452], [324, 444], [332, 452], [340, 444], [348, 452], [356, 444], [364, 452], [372, 444], [380, 452], [388, 444], [396, 452], [404, 444], [412, 452], [420, 446]]), C.red, 1.5) +
          falte('M272,466 C270,480 268,494 268,505') + falte('M372,466 C374,480 376,494 378,505') +
          // Arm mit Schwert
          aermel('M224,268 C186,320 136,396 158,437', C.green, 54) +
          manschette(160, 439, -58, C.gold, 58, 22) +
          // Schwert vor dem Arm: Parierstange über der Faust, Klinge nach oben links
          schwert(178, 441, 230, -32, { klinge: C.blue, griff: C.brownDark }) +
          faust(188, 459, -32, 1.15) +
          // Schildarm verschwindet hinter dem Schild
          aermel('M424,290 C450,330 448,380 420,420', C.green, 52) +
          // Schild
          schild(330, 352, 140, 88, -16) + [...Array(18).keys()].map(i => { const a = i / 18 * Math.PI * 2, x = Math.cos(a) * 128, y = Math.sin(a) * 77, c = Math.cos(-16 * Math.PI / 180), sn = Math.sin(-16 * Math.PI / 180); return knopf(r1(330 + x * c - y * sn), r1(352 + x * sn + y * c), 3.2, C.gold); }).join('') +
          '';
      },
      unter() {
        return kopfFrontal(332, 150, { t: 0.45, s: 1.12, haar: 'kurz', haarFarbe: '#e08e2e', haarDunkel: '#73400a', braue: 'streng', mund: 'ernst', alter: true, nase: 'gebogen', lid: 0.3, kinn: 0.8, blick: 0.9 }) +
          flaeche('M236,280 C244,248 288,232 330,230 C376,232 418,248 426,282 L440,420 C446,452 452,482 454,505 H216 C218,480 220,450 224,420Z', C.green, { s: 'lr', s2: 'r' }) +
          // rote Weste und Aufschläge
          flaeche('M290,250 L310,505 H262 L268,260Z', C.red, { s: 'r', sw: 1.5 }) + flaeche('M370,250 L352,505 H400 L392,262Z', C.red, { s: 'l', sw: 1.5 }) +
          strich('M276,270 L286,505 M384,270 L376,505', C.gold, 2.4) + [300, 330, 360, 390, 420, 450, 480].map(y => knopf(r1(276 + (y - 270) * 0.04) - 10, y, 4.5, C.gold) + knopf(r1(384 - (y - 270) * 0.035) + 10, y, 4.5, C.gold)).join('') + flaeche('M226,420 C240,414 262,414 272,420 L270,436 C258,440 240,440 228,436Z', C.green, { s: 'u', sw: 1.4 }) + knopf(249, 430, 3.4) + flaeche('M392,420 C402,414 424,414 436,420 L438,436 C426,440 406,440 394,436Z', C.green, { s: 'u', sw: 1.4 }) + knopf(415, 430, 3.4) +
          flaeche('M308,262 H354 L350,410 H312Z', C.blue, { s: 'r', sw: 1.5 }) +
          flaeche('M306,400 C320,404 342,404 356,400 L356,418 C342,422 320,422 306,418Z', C.gold, { s: 'r', sw: 1.4 }) +
          flaeche('M318,402 H344 V418 H318Z', C.gold, { sw: 1.2 }) + `<rect x="325" y="405" width="12" height="10" fill="none" stroke="${C.ink}" stroke-width="1"/>` +
          flaeche('M300,440 H360 V505 H300Z', C.red, { s: 'lr', s2: 'r' }) +
          // Halstuch (Jabot)
          flaeche(wellen([[322, 236], [312, 260], [304, 286], [310, 312], [330, 326], [350, 312], [354, 286], [348, 260], [338, 236]], -3) + 'Z', C.lace, { sw: 1.4, muster: 'skk-spitze' }) +
          `<path d="M322,236 C306,270 300,300 330,326 C360,300 354,270 338,236Z" fill="url(#skk-sb)" mask="url(#skk-m-r)"/>` +
          strich('M330,244 V318 M316,272 C324,280 336,280 344,272 M312,296 C322,306 338,306 348,296', C.laceShade, 1.1) +
          // Schulterlitzen
          flaeche('M240,262 C256,246 280,240 296,246 L292,262 C276,258 256,262 246,272Z', C.gold, { s: 'r', sw: 1.3 }) +
          flaeche('M364,246 C380,240 404,246 420,262 L414,272 C404,262 384,258 368,262Z', C.gold, { s: 'r', sw: 1.3 }) +
          // linker Arm hängt mit Hut
          aermel('M246,280 C226,340 214,400 210,450', C.green, 56) + manschette(210, 454, 4, C.red, 60, 24) + ruesche(208, 470, 24, 90, C.white) +
          `<ellipse cx="234" cy="500" rx="44" ry="18" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.6"/>` +
          handOffen(196, 484, 0, 1.05) +
          // rechter Arm zeigt
          aermel('M418,282 C442,340 456,390 466,430', C.green, 54) + manschette(468, 434, -24, C.red, 58, 24) + ruesche(474, 452, 22, 66, C.white) +
          handZeigen(484, 468, 52, 1.1);
      }
    }
  };

  /* Zusätzliche Verzierungen über den Figuren (Schmuck, Stickerei, Perlen) */
  function orden(x, y, r = 16, band = C.blue) {
    let st = '';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.55 : r; st += (i ? 'L' : 'M') + r1(Math.cos(a) * rr) + ',' + r1(Math.sin(a) * rr); }
    return gruppe(x, y, 0, 1, `<path d="${st}Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.2"/><path d="${st}Z" fill="url(#skk-rg-licht)"/>` +
      [0, 1, 2, 3, 4, 5, 6, 7].map(i => strich(`M0,0 L${r1(Math.cos(i * Math.PI / 4) * r * 0.9)},${r1(Math.sin(i * Math.PI / 4) * r * 0.9)}`, C.goldDark, 0.7)).join('') +
      `<circle r="${r1(r * 0.42)}" fill="${band}" stroke="${C.ink}" stroke-width="1"/>` + edelstein(0, 0, r1(r * 0.24), C.red) +
      perlen(`M${r1(r * 0.42)},0 A${r1(r * 0.42)},${r1(r * 0.42)} 0 1 1 ${r1(r * 0.42)},0.1`, 1, 2.6));
  }
  const ZIER = {
    herz: {
      koenig: () => [[224, 292], [250, 322], [350, 322], [378, 292], [272, 254], [328, 254], [206, 312], [398, 308]].map(([x, y]) => hermelin(x, y, 0.9)).join('') +
        perlen('M214,438 C258,448 338,448 392,438', 1.8, 6) + perlen('M212,458 C258,468 340,468 394,458', 1.8, 6) +
        fassung(297, 451, 5, C.red) + [320, 346, 372, 398, 424].map(y => edelstein(296, y, 2.6, C.red)).join('') +
        stickerei('M246,346 C238,400 234,450 230,505', C.gold, 16, { gr: 0.9 }) + stickerei('M356,346 C362,400 368,450 372,505', C.gold, 16, { gr: 0.9 }),
      ober: () => perlen('M254,260 H312', 2.2) + perlen('M214,371 C250,381 318,381 354,371', 1.8, 6) +
        stickerei('M198,310 C174,336 158,370 154,408', C.gold, 15) + stickerei('M392,310 C412,332 420,362 412,394', C.gold, 15) +
        fassung(284, 382, 3.4, C.red) + edelstein(284, 322, 4.6, C.red),
      unter: () => perlen('M340,242 L390,302 L428,242', 2) + perlen('M292,449 C340,459 440,459 484,449', 1.8, 6) +
        fassung(400, 351, 4.6, C.red) + stickerei('M482,342 C488,380 490,420 487,470', C.gold, 15) +
        stickerei('M314,330 C310,370 306,410 304,440', C.gold, 16) + stickerei('M466,340 C470,380 472,410 474,440', C.gold, 16)
    },
    schellen: {
      koenig: () => perlen('M222,452 C270,462 370,462 418,452', 1.8, 6) + perlen('M222,470 C270,480 370,480 418,470', 1.8, 6) +
        orden(382, 344, 17, C.red) + fassung(316, 382, 4, C.red) + spitzenkante('M246,288 C282,300 350,300 392,284', 5.4) +
        stickerei('M262,350 C256,400 250,450 246,505', C.gold, 16) + stickerei('M372,350 C378,400 384,450 388,505', C.gold, 16),
      ober: () => perlen('M222,402 C270,412 330,412 378,402', 1.8, 6) + spitzenkante('M232,280 C260,292 340,292 370,280', 5.4) +
        [272, 296, 320, 344, 368].map(y => edelstein(300, y, 2.2, C.red)).join('') + orden(246, 352, 12, C.blue) + orden(354, 352, 12, C.blue),
      unter: () => perlen('M248,450 C300,460 390,460 436,450', 1.8, 6) + zierborte('M262,290 C300,272 380,270 424,296', 10) +
        fassung(340, 316, 4.4, C.red) + fassung(340, 444, 3.6, C.blue) + edelstein(310, 380, 2.6, C.green, 'raute') + edelstein(370, 380, 2.6, C.green, 'raute')
    },
    gras: {
      koenig: () => [[228, 314], [252, 342], [276, 300], [404, 302], [426, 338], [452, 326], [300, 352], [380, 352]].map(([x, y]) => hermelin(x, y, 0.9)).join('') +
        perlen('M290,282 C304,300 370,302 384,280', 2) + fassung(338, 336, 7, C.blue) + perlen('M323,318 C330,312 346,312 353,318', 1.5, 4) +
        quaste(338, 358, 0.7) + [384, 410, 436, 462, 488].map(y => edelstein(334, y, 2.8, C.red)).join(''),
      ober: () => perlen('M202,402 C250,412 340,412 384,402', 1.8, 6) + stickerei('M240,266 L356,430', C.gold, 16, { punkt: C.blue }) +
        orden(232, 330, 12, C.red) + fassung(326, 418, 4, C.red),
      unter: () => perlen('M242,404 C300,414 400,414 450,404', 1.8, 6) + zierborte('M240,467 H452', 9) +
        stickerei('M270,300 C266,340 264,380 262,400', C.gold, 15) + stickerei('M424,300 C428,340 430,380 432,400', C.gold, 15)
    },
    eichel: {
      koenig: () => perlen('M264,264 C282,282 360,282 378,264', 2) + zierborte('M190,370 C230,420 300,440 380,440 C420,440 452,430 468,416', 10) +
        fassung(320, 290, 4.6, C.red) + [310, 334, 358, 382, 406].map(y => edelstein(321, y, 2.4, C.blue, 'raute')).join('') + orden(392, 330, 13, C.blue),
      ober: () => perlen('M216,438 C270,448 370,448 426,438', 1.8, 6) + perlen('M268,250 C300,264 340,264 372,250', 2),
      unter: () => stickerei('M282,282 L292,500', C.gold, 16, { punkt: C.blue }) + stickerei('M380,282 L370,500', C.gold, 16, { punkt: C.blue }) +
        perlen('M310,402 C322,406 340,406 352,402', 1.6, 4.4) + fassung(331, 410, 3.2, C.red) +
        perlen('M244,262 C258,250 278,244 294,248', 1.8) + perlen('M366,248 C382,244 402,250 416,262', 1.8) +
        quaste(272, 500, 0.8, C.red, -20) + perlen('M196,498 C214,490 254,490 272,498', 1.6, 5)
    }
  };

  /* ------------------------------------------------------------------ *
   * Daus / Sau
   * ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ *
   * Ornamente für die Säue
   * ------------------------------------------------------------------ */
  // Gerollter Akanthusbogen: Stiel bei (0,0), Rolle oben rechts
  function akanthus(x, y, s, rot, farbe = C.blue, lappen = C.green) {
    const stiel = 'M0,0 C-22,-30 -26,-74 2,-100 C26,-120 62,-108 64,-80 C66,-58 44,-48 32,-60 C24,-68 30,-80 40,-78';
    const blatt = (lx, ly, lr, sc, f) => gruppe(lx, ly, lr, sc,
      flaeche('M0,0 C4,-14 18,-22 34,-18 C30,-12 38,-8 44,-10 C42,-2 48,2 54,0 C48,8 40,10 32,8 C34,14 28,18 20,14 C12,14 4,8 0,0Z', f, { s: 'u', s2: 'u', sw: 1.4 }) +
      strich('M2,0 C14,-4 30,-6 50,-2 M18,-3 L26,-12 M30,-4 L38,-10 M18,0 L22,8 M32,0 L36,6', f === farbe ? C.blueDark : C.greenDark, 1));
    let g = roehre(stiel, farbe, 12, 1.6, 'round', true);
    [[-6, -6, -140, 1.1], [-18, -36, -165, 1.15], [-20, -70, 175, 1.1], [-6, -98, 140, 1.05], [22, -114, 100, 1], [52, -108, 58, 0.95], [66, -82, 14, 0.85]].forEach(([lx, ly, lr, sc]) => { g += blatt(lx, ly, lr, sc, farbe); });
    [[0, -20, -120, 0.7], [-8, -56, -150, 0.7], [-4, -86, 160, 0.65], [26, -100, 110, 0.6], [48, -94, 70, 0.55]].forEach(([lx, ly, lr, sc]) => { g += blatt(lx, ly, lr, sc, lappen); });
    g += strich('M36,-74 C30,-72 30,-66 34,-64', C.ink, 1.2);
    return gruppe(x, y, rot, s, g);
  }
  function rose(x, y, r) {
    r = r1(r);
    const q = f => r1(r * f);
    return gruppe(x, y, 0, 1,
      flaeche(`M${-r},0 C${-r},${q(-1.2)} ${r},${q(-1.2)} ${r},0 C${r},${q(1.2)} ${-r},${q(1.2)} ${-r},0Z`, C.red, { s: 'ru', s2: 'ru', sw: 1.4 }) +
      strich(`M${q(-0.75)},${q(0.1)} C${q(-0.65)},${q(-0.75)} ${q(0.55)},${q(-0.85)} ${q(0.65)},${q(-0.1)}`, C.redDark, 1.3) +
      strich(`M${q(-0.45)},${q(0.15)} C${q(-0.3)},${q(-0.45)} ${q(0.35)},${q(-0.45)} ${q(0.35)},${q(0.05)} C${q(0.3)},${q(0.4)} ${q(-0.2)},${q(0.4)} ${q(-0.15)},0`, C.redDark, 1.2) +
      strich(`M${q(-0.9)},${q(0.35)} C${q(-0.4)},${q(0.8)} ${q(0.4)},${q(0.8)} ${q(0.9)},${q(0.35)}`, C.redDark, 1.1) +
      `<circle cx="${q(-0.35)}" cy="${q(-0.45)}" r="${q(0.14)}" fill="#fff" opacity=".6"/>`);
  }
  // Laubblatt mit Mittelrippe (zeigt nach +x)
  function laub(x, y, s, rot, farbe = C.green) {
    return gruppe(x, y, rot, s,
      flaeche('M0,0 C8,-11 24,-15 40,-7 C44,-4 47,-1 50,2 C42,8 28,13 14,11 C6,9 2,5 0,0Z', farbe, { s: 'u', s2: 'u', sw: 1.3 }) +
      strich('M2,1 C14,0 30,0 48,2 M16,1 L24,-8 M28,1 L36,-5 M16,2 L22,9 M30,2 L36,7', C.greenDark, 0.9));
  }
  function weinblatt(x, y, s, rot) {
    return gruppe(x, y, rot, s,
      flaeche('M0,30 C-8,22 -26,24 -30,10 C-38,8 -42,-4 -34,-10 C-40,-20 -30,-32 -20,-26 C-16,-38 -2,-40 0,-30 C2,-40 16,-38 20,-26 C30,-32 40,-20 34,-10 C42,-4 38,8 30,10 C26,24 8,22 0,30Z', C.green, { s: 'r', s2: 'ru', sw: 1.4 }) +
      strich('M0,28 V-28 M0,10 L-26,-6 M0,10 L26,-6 M0,18 L-22,14 M0,18 L22,14 M-12,4 L-18,-18 M12,4 L18,-18', C.greenDark, 1));
  }
  // Goldene Volute entlang eines Pfades
  const volute = (d, b = 11) => roehre(d, C.gold, b, 1.7, 'round', true) + `<path d="${d}" fill="none" stroke="${C.goldLight}" stroke-width="2" stroke-linecap="round" transform="translate(-2 -2)"/>`;
  function ranke(x, y, s, rot, farbe = C.blue) { return akanthus(x, y, s, rot, farbe); }

  // Sich verjüngender Ärmel/Glied als Fläche
  function glied(x1, y1, x2, y2, w1, w2, farbe, o = {}) {
    const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const p = (x, y, w) => `${r1(x + nx * w)},${r1(y + ny * w)}`;
    const d = `M${p(x1, y1, w1 / 2)} Q${p(mx, my, (w1 + w2) / 4 + (o.bauch || 3))} ${p(x2, y2, w2 / 2)} L${p(x2, y2, -w2 / 2)} Q${p(mx, my, -(w1 + w2) / 4 - (o.bauch || 3))} ${p(x1, y1, -w1 / 2)}Z`;
    return flaeche(d, farbe, { s: o.s || 'r', s2: o.s2 || 'r', muster: o.muster, sw: 1.7 }) +
      (o.naht !== false ? naht(`M${p(x1, y1, -w1 * 0.2)} Q${p(mx, my, -(w1 + w2) * 0.12)} ${p(x2, y2, -w2 * 0.2)}`) : '');
  }
  // Tapered Bein mit Huf/Pfote
  function bein(x1, y1, x2, y2, w1, w2, fell, huf) {
    const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
    const p = (x, y, w, k) => `${r1(x + nx * w * k)},${r1(y + ny * w * k)}`;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const d = `M${p(x1, y1, w1, 0.5)} Q${p(mx, my, (w1 + w2) / 2, 0.62)} ${p(x2, y2, w2, 0.5)} L${p(x2, y2, w2, -0.5)} Q${p(mx, my, (w1 + w2) / 2, -0.4)} ${p(x1, y1, w1, -0.5)}Z`;
    return flaeche(d, fell, { muster: 'skk-borsten', s: 'r', s2: 'r', sw: 1.5 }) +
      (huf ? flaeche(`M${p(x2, y2, w2, 0.6)} L${p(x2 + (x2 - x1) / l * 12, y2 + (y2 - y1) / l * 12, w2, 0.5)} L${p(x2 + (x2 - x1) / l * 12, y2 + (y2 - y1) / l * 12, w2, -0.6)} L${p(x2, y2, w2, -0.6)}Z`, huf, { sw: 1.3 }) : '');
  }

  function keiler() {
    const fell = '#bf9558', dunkel = '#76501f';
    let g = bein(-84, 30, -76, 104, 36, 15, dunkel, C.ink) + bein(80, 36, 98, 104, 32, 14, dunkel, C.ink);
    const k = 'M-150,-8 C-154,-46 -130,-64 -90,-68 C-50,-72 -10,-76 20,-88 C44,-98 70,-96 86,-84 C100,-74 112,-60 124,-48 C144,-30 164,-10 184,8 C188,14 186,22 180,24 C170,28 158,28 148,24 C138,32 124,34 112,30 C100,42 84,50 66,52 C30,58 -20,54 -70,50 C-110,46 -146,28 -150,-8Z';
    g += flaeche(k, fell, { muster: 'skk-borsten', s: 'u', s2: 'u' });
    g += `<path d="${k}" fill="url(#skk-borsten)" mask="url(#skk-m-lu)"/>`;
    g += strich('M-112,26 C-80,42 -30,48 20,44 M-132,-6 C-100,2 -60,8 -20,6 M40,-70 C60,-46 72,-14 70,20 M104,-60 C112,-30 112,0 106,22', 'rgba(60,35,10,.45)', 1.3);
    let kamm = 'M-70,-70';
    for (let x = -70; x < 92; x += 7) { const yb = x < 40 ? -70 - (x + 70) / 110 * 26 : -96 + (x - 40) / 52 * 14; kamm += ` L${x + 3.5},${r1(yb - 12)} L${x + 7},${r1(yb + 1)}`; }
    g += strich(kamm, '#43290d', 2.2);
    g += flaeche('M94,-80 L84,-112 L110,-86Z', fell, { s: 'r', sw: 1.5 }) + strich('M94,-86 L88,-102', dunkel, 1.3);
    g += `<ellipse cx="128" cy="-42" rx="4.5" ry="3.4" fill="${C.ink}"/>` + strich('M118,-50 C124,-54 132,-52 136,-46', C.ink, 1.4) + strich('M120,-34 C126,-32 132,-34 136,-38', C.ink, 0.9);
    g += `<ellipse cx="183" cy="15" rx="7" ry="11" fill="#e3a38f" stroke="${C.ink}" stroke-width="1.4"/><circle cx="182" cy="10" r="1.6" fill="${C.ink}"/><circle cx="183" cy="20" r="1.6" fill="${C.ink}"/>`;
    g += strich('M134,-30 C148,-22 160,-12 170,-2 M140,-40 C152,-32 162,-22 172,-12 M128,-20 C140,-12 150,-4 158,4', 'rgba(60,35,10,.55)', 1.1);
    g += strich('M176,24 C162,26 146,26 132,22', C.ink, 1.4);
    g += flaeche('M154,24 C160,12 160,0 150,-10 C160,-4 168,10 162,26Z', '#fffdf3', { sw: 1.2 });
    g += bein(-112, 28, -120, 108, 40, 15, fell, C.ink) + bein(54, 40, 60, 108, 36, 14, fell, C.ink);
    g += strich('M-150,-24 C-166,-30 -174,-16 -166,-8 C-160,-2 -168,6 -176,2', '#43290d', 3);
    return g;
  }

  function hund() {
    const fell = '#dcb673', dunkel = '#97672a';
    let g = roehre('M-44,-88 C-60,-74 -62,-56 -48,-38', dunkel, 15, 1.6, 'round', true) + `<ellipse cx="-46" cy="-34" rx="9" ry="6" fill="#5a3a14" stroke="${C.ink}" stroke-width="1.2"/>`;
    g += strich('M-82,-86 C-102,-100 -110,-120 -100,-136', C.ink, 7) + strich('M-82,-86 C-102,-100 -110,-120 -100,-136', fell, 3.6);
    const k = 'M-84,-84 C-76,-122 -24,-140 36,-140 C68,-140 90,-132 104,-122 C110,-134 124,-140 138,-132 C150,-126 156,-112 154,-100 C162,-94 166,-84 160,-78 C152,-74 140,-76 132,-80 C126,-76 118,-78 112,-84 C98,-90 80,-92 60,-92 C30,-90 0,-86 -30,-84 C-52,-82 -74,-78 -84,-84Z';
    g += flaeche(k, fell, { muster: 'skk-borsten', s: 'u', s2: 'u' });
    g += strich('M-62,-104 C-20,-118 30,-122 84,-114 M-40,-92 C0,-98 40,-100 92,-98 M10,-130 C30,-122 50,-118 70,-118', 'rgba(90,60,20,.4)', 1.2);
    g += flaeche('M130,-132 C118,-124 114,-106 118,-92 C128,-100 136,-112 138,-126Z', dunkel, { s: 'r', sw: 1.4 });
    g += `<ellipse cx="143" cy="-116" rx="3.6" ry="2.8" fill="${C.ink}"/>` + strich('M136,-122 C140,-125 146,-124 150,-120', C.ink, 1.3);
    g += `<ellipse cx="161" cy="-84" rx="4.4" ry="3.4" fill="${C.ink}"/>`;
    g += `<path d="M134,-80 C140,-70 152,-68 158,-74 L154,-79Z" fill="#b8323a" stroke="${C.ink}" stroke-width="1"/>` + strich('M140,-78 l1,5 M147,-77 l1,5', '#fff', 1.6);
    g += roehre('M92,-100 C112,-96 124,-84 124,-62', fell, 16, 1.6, 'round', true) + `<ellipse cx="126" cy="-58" rx="9" ry="6" fill="#5a3a14" stroke="${C.ink}" stroke-width="1.2"/>`;
    g += roehre('M-60,-92 C-84,-80 -90,-62 -76,-44', fell, 17, 1.6, 'round', true) + `<ellipse cx="-74" cy="-40" rx="9" ry="6" fill="#5a3a14" stroke="${C.ink}" stroke-width="1.2"/>`;
    return gruppe(20, -118, 10, 1, `<g transform="translate(-20 118)">${g}</g>`);
  }

  /**
   * Weicher, rundlicher Körperteil entlang einer Punktfolge [x, y, breite]
   * (Babyspeck: Breiten frei wählbar, runde Enden). o.s = Schattenseite
   */
  function speck(pts, farbe = C.skin, o = {}) {
    const n = pts.length, li = [], re = [];
    const tan = i => { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; return [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]; };
    pts.forEach(([x, y, w], i) => { const [tx, ty] = tan(i); li.push([x - ty * w / 2, y + tx * w / 2]); re.push([x + ty * w / 2, y - tx * w / 2]); });
    const [ax, ay] = tan(0), [ex, ey] = tan(n - 1), w0 = pts[0][2] * 0.62, w1 = pts[n - 1][2] * 0.62;
    const L = li[n - 1], R = re[n - 1], L0 = li[0], R0 = re[0];
    const d = glatt(li) + ` C${r1(L[0] + ex * w1)},${r1(L[1] + ey * w1)} ${r1(R[0] + ex * w1)},${r1(R[1] + ey * w1)} ${r1(R[0])},${r1(R[1])}` +
      glatt(re.slice().reverse(), false) + ` C${r1(R0[0] - ax * w0)},${r1(R0[1] - ay * w0)} ${r1(L0[0] - ax * w0)},${r1(L0[1] - ay * w0)} ${r1(L0[0])},${r1(L0[1])}Z`;
    return flaeche(d, farbe, { s: o.s || 'r', s2: o.s2, sw: o.sw || 1.6 });
  }
  // Speckfalte (kleiner Bogen) an einem Gelenk
  const falteHaut = (x, y, r, rot) => gruppe(x, y, rot, 1, strich(`M${-r},0 C${-r * 0.5},${r1(r * 0.45)} ${r * 0.5},${r1(r * 0.45)} ${r},0`, C.skinShade, 1.2));
  // Pummeliger Fuß mit Zehen (Zehen zeigen nach +x)
  function fuss(x, y, rot = 0, s = 1) {
    let g = flaeche('M-8,-10 C2,-12 14,-8 22,-4 C28,-2 30,4 26,8 C18,11 4,11 -6,9 C-12,6 -13,-6 -8,-10Z', C.skin, { s: 'u', sw: 1.4 });
    [[24, -2, 3.4], [25, 4, 3], [21, 8.2, 2.6], [16, 10, 2.2]].forEach(([zx, zy, r]) => { g += `<ellipse cx="${zx}" cy="${zy}" rx="${r}" ry="${r1(r * 0.8)}" fill="${C.skin}" stroke="${C.ink}" stroke-width="1"/><ellipse cx="${zx + r * 0.3}" cy="${zy - r * 0.2}" rx="${r1(r * 0.4)}" ry="${r1(r * 0.3)}" fill="#f6b8a6"/>`; });
    g += strich('M-4,-4 C0,-1 0,4 -3,7', C.skinShade, 1);
    return gruppe(x, y, rot, s, g);
  }
  // Kleiner Engelsflügel (Federn fächerförmig, Spitze nach links oben)
  function fluegel(x, y, s = 1, rot = 0) {
    let g = '';
    for (let i = 5; i >= 0; i--) {
      const a = -150 + i * 14, l = 44 - i * 3;
      g += gruppe(0, 0, a, 1, flaeche(`M0,-5 C${r1(l * 0.4)},-9 ${r1(l * 0.85)},-6 ${l},0 C${r1(l * 0.85)},6 ${r1(l * 0.4)},8 0,5Z`, '#fff', { s: 'u', sw: 1.2 }) + strich(`M2,0 H${r1(l - 4)}`, C.laceShade, 0.8));
    }
    g += flaeche('M-6,-8 C-20,-22 -34,-20 -36,-8 C-30,-4 -18,-2 -4,6Z', '#fff', { sw: 1.3 }) + `<path d="M-6,-8 C-20,-22 -34,-20 -36,-8 C-30,-4 -18,-2 -4,6Z" fill="url(#skk-sb)" mask="url(#skk-m-u)"/>` +
      strich('M-10,-6 C-18,-10 -26,-12 -32,-10 M-12,0 C-20,-2 -28,-4 -33,-4', C.laceShade, 0.9);
    return gruppe(x, y, rot, s, g);
  }

  // Putto (Bacchus-Kind) auf dem Fass, prostet mit einem Krug
  function putto() {
    let g = '';
    // Flügel hinter dem Rücken (links groß, rechts lugt einer hervor)
    g += fluegel(226, 250, 1.35, 6) + spiegelX(282, fluegel(282, 252, 0.9, 10));
    // hinteres Bein: Oberschenkel nach vorn, Unterschenkel hängt am Fass herab
    g += speck([[266, 334, 38], [290, 338, 36], [314, 342, 31], [330, 346, 27]], C.skin, { s: 'u' });
    g += speck([[328, 342, 27], [328, 360, 29], [325, 378, 24], [323, 392, 16]], C.skin, { s: 'r' });
    g += fuss(321, 400, 70, 0.88);
    // Rumpf: kurz, rund, Kugelbauch – kein Hals (Kopf sitzt direkt auf)
    const rumpf = 'M234,226 C216,230 208,246 210,264 C212,282 206,300 210,318 C214,338 230,350 254,352 C278,354 298,346 306,330 C316,312 314,290 306,274 C302,260 304,246 296,236 C288,226 270,222 256,222 C248,222 240,223 234,226Z';
    g += flaeche(rumpf, C.skin, { s: 'r' });
    g += schraffur('M212,300 C216,326 230,342 252,348 C234,348 218,336 212,318Z', 'sf');
    g += schraffur('M300,262 C310,282 312,312 300,334 C306,312 306,286 296,268Z', 'sf');
    g += strich('M232,256 C238,262 248,262 254,258 M266,258 C274,262 284,262 290,256', C.skinShade, 1.2);
    g += `<circle cx="244" cy="262" r="1.8" fill="#e79a8c"/><circle cx="280" cy="262" r="1.8" fill="#e79a8c"/>`;
    g += strich('M218,290 C236,302 276,304 304,290', C.skinShade, 1.2);
    g += strich('M260,310 C258,316 262,320 266,316', C.skinShade, 1.4) + `<ellipse cx="262" cy="314" rx="2.2" ry="3" fill="#c97a62" opacity=".7"/>`;
    g += `<ellipse cx="250" cy="282" rx="20" ry="13" fill="#fff" opacity=".22"/>`;
    // Lendentuch (rote Draperie) über Hüfte und Schoß
    g += flaeche('M210,326 C230,340 272,346 308,330 C320,336 332,342 346,340 C340,352 324,358 302,358 C270,364 232,358 212,346 C206,340 206,332 210,326Z', C.red, { s: 'u' });
    g += strich('M224,340 C238,348 264,352 288,348 M302,340 C312,346 326,348 338,344', C.redDark, 1.3) + borte('M212,346 C232,358 270,364 302,358', 3);
    g += flaeche('M346,340 C354,346 358,358 352,374 C348,368 342,358 338,350Z', C.red, { s: 'r', sw: 1.4 });
    // vorderes Bein: dicker Oberschenkel, Knie, Wade, Fuß
    g += speck([[272, 322, 44], [298, 320, 42], [324, 320, 38], [346, 324, 32]], C.skin, { s: 'u' });
    g += speck([[348, 322, 30], [352, 344, 32], [356, 366, 27], [360, 386, 19], [362, 398, 15]], C.skin, { s: 'r' });
    g += falteHaut(344, 312, 8, -60) + `<circle cx="350" cy="328" r="1.6" fill="${C.skinShade}" opacity=".7"/>` + falteHaut(361, 394, 7, 0);
    g += fuss(366, 404, 20, 1);
    // rechter Arm (vom Betrachter links) stützt sich vor dem Körper aufs Fass
    g += speck([[224, 238, 28], [212, 258, 27], [204, 280, 24], [200, 300, 22], [200, 318, 20], [202, 330, 17]], C.skin, { s: 'r' });
    g += falteHaut(203, 288, 8, 75) + falteHaut(201, 326, 7, 90);
    g += handOffen(204, 342, -4, 0.74);
    // linker Arm hebt den Krug
    g += speck([[294, 240, 28], [310, 254, 26], [324, 260, 24], [338, 254, 21], [350, 244, 19], [358, 236, 16]], C.skin, { s: 'u' });
    g += falteHaut(322, 262, 8, 110) + falteHaut(354, 240, 6, 60);
    g += gruppe(386, 216, -14, 1.05, flaeche('M-16,-24 H16 L14,24 H-14Z', C.red, { s: 'lr', s2: 'r' }) +
      strich('M16,-14 C30,-14 32,12 15,12', C.ink, 5) + strich('M16,-14 C30,-14 32,12 15,12', C.red, 2.4) +
      borte('M-15,-16 H15', 3) + borte('M-14,16 H14', 3) + kreis(0, 0, 4, C.gold, 1) +
      flaeche('M-19,-24 C-22,-32 -12,-38 -4,-34 C2,-40 14,-38 16,-30 C22,-30 22,-22 18,-22 C10,-18 -10,-18 -19,-24Z', '#fffbea', { sw: 1.3 }) +
      `<circle cx="-8" cy="-30" r="2.4" fill="#fff" stroke="${C.ink}" stroke-width=".6"/><circle cx="6" cy="-33" r="1.8" fill="#fff" stroke="${C.ink}" stroke-width=".6"/>` +
      strich('M-14,-6 H12', C.redDark, 1.2));
    g += faust(368, 228, -14, 0.72);
    // großer Kinderkopf mit Weinlaubkranz, sitzt ohne Hals auf den Schultern
    g += kopfFrontal(256, 178, { t: 0.3, s: 0.95, sx: 1.12, sy: 0.86, backen: 7, haar: 'locken', haarFarbe: '#e8b04a', kinn: 1, mund: 'laecheln', lid: 0.15, nase: 'stups', blick: 1, hals: false });
    g += `<ellipse cx="240" cy="196" rx="11" ry="8" fill="#ef8f7f" opacity=".3"/><ellipse cx="282" cy="196" rx="9" ry="8" fill="#ef8f7f" opacity=".3"/>`;
    [[214, 150, -165], [224, 138, -135], [242, 130, -105], [264, 128, -75], [284, 134, -45], [296, 148, -15]].forEach(([x, y, r]) => { g += laub(x, y, 0.42, r); });
    g += strich('M206,156 C220,132 280,124 304,152', C.greenDark, 2) + rosette(254, 132, 5, C.red, C.gold, 6);
    g += traube(306, 158, 0.46, -24) + traube(206, 158, 0.44, 24);
    return g;
  }

  function amor() {
    let g = '';
    g += gruppe(0, 0, 0, 1,
      flaeche('M-6,-12 C-40,-44 -64,-34 -60,-8 C-50,-14 -40,-10 -34,-2 C-42,2 -44,12 -38,16 C-28,8 -16,4 -6,2Z', '#fff', { s: 'u', sw: 1.4 }) +
      `<path d="M-6,-12 C-40,-44 -64,-34 -60,-8 C-50,-14 -40,-10 -34,-2 C-42,2 -44,12 -38,16 C-28,8 -16,4 -6,2Z" fill="url(#skk-sb)" mask="url(#skk-m-u)"/>` +
      strich('M-14,-14 C-30,-28 -44,-30 -54,-24 M-18,-6 C-30,-12 -40,-12 -50,-8', C.laceShade, 1));
    g += flaeche('M8,-12 C34,-40 52,-30 48,-10 C40,-14 32,-10 28,-4 C34,0 34,10 30,12 C22,6 14,2 6,0Z', '#fff', { s: 'u', sw: 1.4 });
    g += roehre('M-6,28 C-14,40 -22,48 -30,52', C.skin, 13, 1.5, 'round', true) + roehre('M6,28 C14,38 18,46 16,56', C.skin, 13, 1.5, 'round', true);
    g += flaeche('M-14,-6 C-18,10 -14,28 0,32 C14,30 18,12 14,-6 C8,-14 -8,-14 -14,-6Z', C.skin, { s: 'lr' });
    g += flaeche('M-18,14 C-4,24 10,22 20,10 L26,22 C12,34 -8,34 -22,26Z', C.red, { s: 'u', s2: 'u', sw: 1.4 });
    g += roehre('M12,-4 C22,-6 30,-10 36,-14', C.skin, 10, 1.4, 'round', true);
    g += strich('M30,-46 C50,-24 50,12 32,30', C.ink, 5) + strich('M30,-46 C50,-24 50,12 32,30', C.gold, 2.6) + strich('M30,-46 L32,30', C.ink, 0.8);
    g += strich('M-30,-16 L44,-14', C.brownDark, 2) + flaeche('M44,-18 L54,-14 L44,-10Z', C.steel, { sw: 1 });
    g += kopfFrontal(-2, -28, { t: 0.2, s: 0.4, haar: 'locken', haarFarbe: '#e9b24a', mund: 'laecheln', nase: 'stups', kinn: 0.9 });
    return g;
  }

  // Weintraube: Beeren-Kegel mit Glanzpunkten, Stiel und Ranke
  function traube(x, y, s = 1, rot = 0) {
    let g = strich('M0,-30 C2,-38 8,-42 14,-40', C.brownDark, 2.4) + strich('M4,-36 C10,-46 22,-44 20,-36 C18,-30 12,-32 14,-36', C.greenDark, 1.2);
    const reihen = [[-12, -24, 4], [-9, -14, 4], [-6, -4, 3], [-3, 6, 3], [0, 16, 2], [0, 24, 1]];
    reihen.forEach(([x0, yy, n]) => { for (let i = 0; i < n; i++) { const bx = x0 + i * 8; g += `<circle cx="${bx}" cy="${yy}" r="5.4" fill="#5b3f8f" stroke="${C.ink}" stroke-width="1"/><circle cx="${bx}" cy="${yy}" r="5.4" fill="url(#skk-rg-licht)"/><circle cx="${bx - 1.8}" cy="${yy - 1.8}" r="1.3" fill="#fff" opacity=".85"/>`; } });
    return gruppe(x, y, rot, s, g);
  }
  // Laubbaum: Stamm + Kronenballen
  function baum(x, y, s = 1, farbe = C.green) {
    let g = flaeche('M-5,0 C-4,-14 -6,-26 -3,-36 H3 C6,-26 4,-14 5,0Z', C.brown, { s: 'r', sw: 1.3, muster: 'skk-holz' }) + strich('M0,-24 L-10,-34 M1,-30 L10,-40', C.brownDark, 2);
    [[-14, -44, 13], [12, -46, 14], [0, -60, 16], [-10, -66, 11], [12, -68, 11], [0, -46, 12]].forEach(([bx, by, r]) => {
      g += flaeche(`M${bx - r},${by} C${bx - r},${by - r * 1.3} ${bx + r},${by - r * 1.3} ${bx + r},${by} C${bx + r},${by + r * 1.1} ${bx - r},${by + r * 1.1} ${bx - r},${by}Z`, farbe, { s: 'ru', sw: 1.2, muster: 'skk-schuppen' });
    });
    return gruppe(x, y, 0, s, g);
  }
  function wolke(x, y, s = 1) {
    const d = 'M-30,6 C-40,6 -40,-8 -28,-8 C-28,-20 -10,-22 -6,-12 C-2,-24 18,-24 20,-10 C32,-12 36,4 26,6Z';
    return gruppe(x, y, 0, s, `<path d="${d}" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/><path d="${d}" fill="url(#skk-himmel)" mask="url(#skk-m-u)"/>` + strich('M-26,0 C-14,3 10,3 22,0', '#9cc7e6', 1));
  }
  const bluemchen = (x, y, r, farbe = '#fff', mitte = C.yellow) => rosette(x, y, r, farbe, mitte, 6);

  const SAU = {
    herz() {
      const gemeinsam = pip('herz', 150, 124, 1.6, -26) + pip('herz', 410, 124, 1.6, 26) +
        // Girlande mit Rose über einer Schale
        [[-150, 0.95], [-120, 1], [-60, 1], [-30, 0.95], [-170, 0.8], [-10, 0.8]].map(([w, sc], i) => laub(280 + (i % 2 ? 18 : -18), 168, sc, w)).join('') +
        laub(230, 186, 0.9, 170) + laub(330, 186, 0.9, 10) + laub(210, 200, 0.75, 150) + laub(350, 200, 0.75, 30) +
        rose(280, 158, 20) + rose(244, 176, 11) + rose(316, 176, 11) +
        flaeche('M190,198 C226,214 334,214 370,198 L362,220 C334,234 226,234 198,220Z', C.red, { s: 'lr', s2: 'u' }) +
        borte('M192,200 C226,215 334,215 368,200', 5) + [214, 238, 262, 286, 310, 334].map(x => knopf(x + 6, 220, 3, C.gold)).join('') +
        // Akanthusranken links und rechts
        akanthus(112, 432, 1.15, 8) + spiegelX(280, akanthus(112, 432, 1.15, 8)) +
        akanthus(150, 300, 0.7, -160, C.blue) + spiegelX(280, akanthus(150, 300, 0.7, -160, C.blue)) +
        // Laub und Rosen unten
        laub(230, 478, 1, 180) + laub(330, 478, 1, 0) + laub(256, 470, 0.8, -130) + laub(304, 470, 0.8, -50) +
        rose(244, 486, 13) + rose(316, 486, 13) + rose(280, 478, 15);
      const medA = `<circle cx="280" cy="350" r="104" fill="${C.gold}" stroke="${C.ink}" stroke-width="2"/>` +
        `<circle cx="280" cy="350" r="104" fill="url(#skk-sv)" mask="url(#skk-m-ru)"/>` +
        [...Array(24).keys()].map(i => { const a = i / 24 * Math.PI * 2; return knopf(r1(280 + Math.cos(a) * 96), r1(350 + Math.sin(a) * 96), 3.6, C.red); }).join('') +
        `<circle cx="280" cy="350" r="86" fill="#fff" stroke="${C.ink}" stroke-width="1.8"/>` +
        `<circle cx="280" cy="350" r="80" fill="none" stroke="${C.blue}" stroke-width="3"/>` +
        [...Array(7).keys()].map(i => laub(r1(280 - Math.cos(0.5 + i * 0.3) * 66), r1(350 + Math.sin(0.5 + i * 0.3) * 60), 0.42, r1(-90 + i * 17))).join('') +
        [...Array(7).keys()].map(i => laub(r1(280 + Math.cos(0.5 + i * 0.3) * 66), r1(350 + Math.sin(0.5 + i * 0.3) * 60), 0.42, r1(-90 - i * 17))).join('') +
        pip('herz', 280, 338, 1.25) + pip('herz', 280, 344, 0.34);
      const medB = flaeche('M216,288 C186,320 182,380 214,416 C240,444 320,444 346,416 C378,380 374,320 344,288 L326,300 C350,326 352,370 330,398 C310,420 250,420 230,398 C208,370 210,326 234,300Z', C.gold, { s: 'ru', s2: 'u' }) +
        [...Array(13).keys()].map(i => { const a = Math.PI * (-0.18 + i * 1.36 / 12); return knopf(r1(280 - Math.sin(a) * 82), r1(356 + Math.cos(a) * 74), 3.6, C.red); }).join('') +
        flaeche('M216,286 C240,270 320,270 344,286 C330,300 320,296 306,292 C298,304 262,304 254,292 C240,296 230,300 216,286Z', C.red, { s: 'u', s2: 'u' }) +
        gruppe(280, 360, 160, 1.35, amor());
      const extra = perlen('M196,203 C228,217 332,217 364,203', 2, 6) + bluemchen(190, 170, 5.6, C.blue, C.yellow) + bluemchen(370, 170, 5.6, C.blue, C.yellow) +
        bluemchen(206, 486, 5, '#fff', C.red) + bluemchen(354, 486, 5, '#fff', C.red) + quaste(192, 222, 0.7, C.gold) + quaste(368, 222, 0.7, C.gold);
      const medA2 = perlen('M196,350 A84,84 0 1 1 364,350 A84,84 0 1 1 196,350', 1.8, 7.5);
      return gemeinsam + extra + medA + medA2 + gespiegelt(gemeinsam + extra + medB);
    },
    schellen() {
      let gras = '';
      for (let i = 0; i < 42; i++) {
        const x = 50 + i * 11.3, y = 392 + (i * 37 % 92);
        gras += strich(`M${r1(x - 4)},${y} L${r1(x)},${y - 9} L${r1(x + 3)},${y}`, C.greenDark, 1.3);
      }
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 50, y = 420 + (i * 23 % 60);
        gras += [[0, -5], [-5, 2], [5, 2]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="4.5" fill="${C.green}" stroke="${C.greenDark}" stroke-width="1"/>`).join('');
      }
      let blumen = '';
      for (let i = 0; i < 16; i++) {
        const x = 64 + (i * 97 % 440), y = 404 + (i * 41 % 84);
        blumen += i % 4 === 0 ? bluemchen(x, y, 5, C.red, C.ink) : i % 3 === 0 ? bluemchen(x, y, 4.4, C.yellow, C.redDark) : bluemchen(x, y, 4.6);
      }
      const hinten = `<rect x="46" y="200" width="468" height="180" fill="url(#skk-himmel)" mask="url(#skk-m-o)"/>` +
        wolke(110, 236, 1) + wolke(452, 222, 0.85) + wolke(330, 206, 0.6) +
        flaeche('M46,384 C90,344 150,332 214,352 C262,366 300,344 346,334 C406,322 470,344 514,362 V392 H46Z', '#8fcb6a', { s: 'u', sw: 1.3, muster: 'skk-schuppen' }) +
        baum(92, 356, 1.05) + baum(128, 362, 0.8, C.greenDark) + baum(470, 352, 1.1) + baum(436, 360, 0.75, C.greenDark) +
        strich('M190,350 C200,342 212,342 222,350 M370,330 C380,322 392,322 402,330', C.greenDark, 1.2);
      const h = hinten + flaeche('M44,378 C120,370 200,374 280,370 C360,366 440,372 516,376 L516,500 H44Z', C.greenLight, { s: 'u', sw: 1.4 }) +
        `<path d="M44,378 C120,370 200,374 280,370 C360,366 440,372 516,376 L516,392 C440,388 360,384 280,386 C200,390 120,386 44,394Z" fill="${C.green}"/>` + gras + blumen +
        gruppe(286, 350, 0, 1, keiler() + hund()) +
        pip('schellen', 152, 124, 1.6) + pip('schellen', 408, 124, 1.6);
      return beideHaelften(h);
    },
    gras() {
      const henkel = volute('M238,272 C214,252 182,236 160,248 C144,258 148,280 166,280 C178,280 180,266 170,262') +
        volute('M176,256 C150,290 146,340 172,368 C186,382 206,378 210,362 C212,350 200,344 192,352');
      const h = pip('gras', 150, 116, 1.6, -90) + pip('gras', 410, 116, 1.6, 90) +
        roehre('M280,80 V262', C.red, 8, 1.6, 'butt', true) + [110, 140, 170].map(y => knopf(280, y, 4.5, C.gold)).join('') +
        lilie(280, 74, 1.5, 0, C.red) +
        laub(250, 214, 0.9, 160) + laub(310, 214, 0.9, 20) + laub(262, 180, 0.7, -150) + laub(298, 180, 0.7, -30) + laub(230, 236, 0.7, 140) + laub(330, 236, 0.7, 40) +
        rose(246, 196, 17) + rose(314, 196, 17) + rose(280, 226, 12) +
        `<ellipse cx="226" cy="168" rx="6" ry="9" fill="${C.red}" stroke="${C.ink}" stroke-width="1.2"/><ellipse cx="334" cy="168" rx="6" ry="9" fill="${C.red}" stroke="${C.ink}" stroke-width="1.2"/>` +
        henkel + spiegelX(280, henkel) +
        // Vase
        flaeche('M232,262 H328 C334,270 330,280 320,282 H240 C230,280 226,270 232,262Z', C.red, { s: 'lr', s2: 'u' }) + borte('M234,264 H326', 4) +
        flaeche('M248,282 H312 L304,296 H256Z', C.gold, { s: 'lr' }) +
        flaeche('M186,304 C198,290 362,290 374,304 C380,334 352,370 322,380 H238 C208,370 180,334 186,304Z', C.blue, { s: 'lr', s2: 'u' }) +
        [-3, -2, -1, 0, 1, 2, 3].map(i => strich(`M${280 + i * 26},300 C${280 + i * 27},330 ${280 + i * 22},356 ${280 + i * 13},378`, C.blueDark, 1.4) +
          `<path d="M${280 + i * 26 - 8},302 C${280 + i * 27 - 8},330 ${280 + i * 22 - 7},354 ${280 + i * 13 - 5},372" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4"/>`).join('') +
        flaeche('M186,304 C200,290 360,290 374,304 C360,314 200,314 186,304Z', C.gold, { s: 'u', sw: 1.6 }) +
        flaeche('M238,380 H322 L334,396 C322,408 238,408 226,396Z', C.red, { s: 'lr', s2: 'u' }) + borte('M232,392 C250,400 310,400 328,392', 3) +
        flaeche('M244,406 C256,398 304,398 316,406 C322,420 308,432 280,436 C252,432 238,420 244,406Z', C.red, { s: 'lr', s2: 'u' }) +
        knopf(266, 416, 4.5, C.gold) + knopf(294, 416, 4.5, C.gold) + strich('M280,418 L276,428 H284', C.goldDark, 1.4) +
        roehre('M280,436 V500', C.gold, 8, 1.6, 'butt', true) +
        flaeche('M234,450 C250,440 310,440 326,450 C310,460 250,460 234,450Z', C.blue, { s: 'u' }) +
        zierborte('M150,494 C200,490 244,487 280,486 C316,487 360,490 410,494', 9) +
        flaeche('M234,470 C250,462 310,462 326,470 L330,490 H230Z', C.gold, { s: 'r', sw: 1.5 }) + perlen('M236,472 C252,465 308,465 324,472', 1.8, 5.2) + edelstein(280, 480, 4.4, C.red) +
        perlen('M190,306 C204,297 356,297 370,306', 2, 6.2) + rosette(232, 336, 9, C.red, C.gold, 8) + rosette(328, 336, 9, C.red, C.gold, 8) + rosette(280, 352, 11, C.yellow, C.red, 8) +
        laub(244, 330, 0.36, -20) + laub(316, 330, 0.36, 200) + laub(262, 356, 0.32, 160) + laub(298, 356, 0.32, 20) +
        bluemchen(262, 164, 6, C.blue, C.yellow) + bluemchen(298, 164, 6, C.blue, C.yellow) + bluemchen(220, 214, 5.4) + bluemchen(340, 214, 5.4) + rosette(280, 252, 6, C.yellow, C.red, 6);
      return beideHaelften(h);
    },
    eichel() {
      let ranken = roehre('M168,98 C196,40 300,24 346,72', C.gold, 5, 1.4) + roehre('M392,98 C364,40 260,24 214,72', C.gold, 5, 1.4);
      [[200, 58, -150], [232, 44, -170], [328, 44, -10], [360, 58, -30], [250, 38, 160], [310, 38, 20]].forEach(([x, y, r]) => { ranken += laub(x, y, 0.5, r); });
      ranken += flaeche('M280,30 L290,42 L280,54 L270,42Z', C.red, { sw: 1.3 });
      // Fass
      const fass = 'M86,352 C180,334 320,334 404,350 C412,390 412,440 404,478 C320,494 180,494 86,476 C80,440 80,390 86,352Z';
      let f = flaeche(fass, '#e8b64c', { s: 'u', s2: 'u', muster: 'skk-holz' });
      f += [366, 390, 414, 438, 462].map(y => strich(`M88,${y} C180,${y - 10 + (y - 414) * 0.05} 320,${y - 10 + (y - 414) * 0.05} 404,${y}`, '#8a5a14', 1.2)).join('');
      f += [118, 154, 338, 374].map(x => flaeche(`M${x},${x < 200 ? 346 : 343} C${x + 9},390 ${x + 9},440 ${x},${x < 200 ? 482 : 485} L${x + 13},${x < 200 ? 483 : 486} C${x + 22},440 ${x + 22},390 ${x + 13},${x < 200 ? 345 : 342}Z`, C.blue, { s: 'lr', sw: 1.4 })).join('');
      f += `<ellipse cx="404" cy="414" rx="24" ry="64" fill="#f0c766" stroke="${C.ink}" stroke-width="1.8"/>` +
        `<ellipse cx="404" cy="414" rx="24" ry="64" fill="url(#skk-sv)" mask="url(#skk-m-r)"/>` +
        strich('M392,360 C396,390 396,440 392,468 M404,352 V476 M416,360 C412,390 412,440 416,468', '#8a5a14', 1) +
        flaeche('M398,420 H412 V436 H398Z', C.gold, { sw: 1.2 }) + knopf(405, 428, 3, C.red) +
        [118, 154, 338, 374].map(x => [360, 392, 424, 456].map(y => `<circle cx="${x + 9}" cy="${y + (x < 200 ? 2 : 0)}" r="1.7" fill="${C.steel}" stroke="${C.ink}" stroke-width=".6"/>`).join('')).join('') +
        // Zapfhahn
        flaeche('M412,452 H432 C438,452 440,458 434,460 H426 V474 H418 V460 H412Z', C.gold, { s: 'r', sw: 1.3 }) + flaeche('M424,444 C424,436 436,436 436,444 L432,452 H428Z', C.gold, { sw: 1.2 }) +
        `<path d="M422,478 C420,484 424,488 422,494" fill="none" stroke="#c98a20" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="422" cy="496" rx="4" ry="2.6" fill="#e9b44a" stroke="${C.ink}" stroke-width=".7"/>`;
      let reben = strich('M96,470 C78,400 112,320 86,236', C.greenDark, 4) + strich('M96,470 C78,400 112,320 86,236', C.green, 2);
      reben += strich('M90,280 C72,270 70,252 82,248 C90,246 92,256 86,258 M100,340 C120,330 126,312 116,306', C.greenDark, 1.4);
      [[86, 250, 0.7, -10], [104, 300, 0.75, 30], [80, 330, 0.8, -30]].forEach(([x, y, s, r]) => { reben += weinblatt(x, y, s, r); });
      const vorne = [[116, 372, 1, -20], [158, 420, 1.1, 10], [96, 444, 0.95, -40], [176, 360, 0.8, 30], [136, 476, 0.9, 20], [440, 470, 0.7, 40]].map(([x, y, s, r]) => weinblatt(x, y, s, r)).join('');
      const trauben = traube(108, 302, 0.9, 10) + traube(70, 392, 0.8, -12) + traube(190, 452, 0.85, 8);
      const h = ranken + pip('eichel', 132, 120, 1.7, -135) + pip('eichel', 428, 120, 1.7, 135) + rosette(280, 42, 7, C.red, C.gold) +
        reben + traube(96, 238, 0.7, -6) + f + putto() + vorne + trauben;
      return beideHaelften(h);
    }
  };

  /* ------------------------------------------------------------------ *
   * Zahlenkarten: jede Hälfte zeigt alle Augen
   * ------------------------------------------------------------------ */
  // Herz & Schellen: senkrechte, überlappende Säulen [x, y-Start, Anzahl]
  const SAEULEN = {
    '10': [[125, 205, 3], [280, 168, 4], [435, 205, 3]],
    '9': [[125, 205, 3], [280, 168, 3], [435, 205, 3]],
    '8': [[172, 172, 4], [388, 172, 4]],
    '7': [[140, 222, 3], [420, 222, 3], [280, 160, 1]]
  };
  // Gras & Eichel: quer liegende Augen an einem Mittelstängel
  const ZWEIGE = {
    '10': { n: 5, y0: 126, oben: null, lilie: 'unten' },
    '9': { n: 4, y0: 222, oben: true },
    '8': { n: 4, y0: 182, oben: null, lilie: 'oben' },
    '7': { n: 3, y0: 244, oben: true }
  };

  // Kleine Banderole mit Schwalbenschwanz hinter dem X der Zehn
  function bandX() {
    return flaeche('M214,58 L232,48 L232,98 L214,108 L222,83Z M346,58 L328,48 L328,98 L346,108 L338,83Z', C.redDark, { sw: 1.4 }) +
      flaeche('M232,44 C260,52 300,52 328,44 V94 C300,102 260,102 232,94Z', C.yellow, { s: 'u', sw: 1.6 }) +
      strich('M236,50 C262,57 298,57 324,50 M236,88 C262,95 298,95 324,88', C.goldDark, 1);
  }
  // Ranke quer über die Mittellinie (punktsymmetrisch, passt zum Doppelbild)
  function mittelzier(farbe, wert) {
    const mitte = !((farbe === 'gras' || farbe === 'eichel') && wert === '10');
    const x0 = mitte ? 296 : 318;
    const d = `M${x0},${MID} C${x0 + 26},${MID - 16} ${x0 + 58},${MID - 18} ${x0 + 82},${MID - 8} C${x0 + 98},${MID - 1} ${x0 + 110},${MID - 4} ${x0 + 114},${MID - 14} C${x0 + 117},${MID - 22} ${x0 + 108},${MID - 26} ${x0 + 103},${MID - 20}`;
    let h = roehre(d, C.gold, 4.4, 1.3, 'round', false);
    h += laub(x0 + 22, MID - 10, 0.42, -60) + laub(x0 + 46, MID - 15, 0.4, -110) + laub(x0 + 70, MID - 12, 0.38, -50) + laub(x0 + 90, MID - 5, 0.32, 30);
    h += [[x0 + 36, MID - 4], [x0 + 60, MID - 3], [x0 + 84, MID + 1]].map(([x, y]) => kreis(x, y, 2.6, C.red, 0.8)).join('');
    h += rosette(x0 + 110, MID - 30, 5, farbe === 'gras' ? C.blue : C.red, C.gold, 6);
    return beideHaelften(h) + (mitte ? rosette(280, MID, 11, C.red, C.gold, 8) + `<circle cx="280" cy="${MID}" r="15" fill="none" stroke="${C.gold}" stroke-width="2"/>` + perlen(`M265,${MID} A15,15 0 1 1 295,${MID} A15,15 0 1 1 265,${MID}`, 1.4, 4.6) : '');
  }

  function zahlenkarte(farbe, wert) {
    let h = '';
    if (farbe === 'herz' || farbe === 'schellen') {
      const herz = farbe === 'herz', step = herz ? 64 : 70;
      SAEULEN[wert].forEach(([x, y0, n]) => {
        const reihe = [...Array(n).keys()].map(i => pip(farbe, x, y0 + i * step, 1.42));
        // Herz: untere Herzen überdecken die Spitze des oberen; Schellen umgekehrt
        h += (herz ? reihe : reihe.reverse()).join('');
      });
    } else {
      const gras = farbe === 'gras', z = ZWEIGE[wert];
      const s = gras ? 1.22 : 1.48, step = gras ? 70 : 72, dx = gras ? 74 : 92;
      const stiel = gras ? C.yellow : C.red, ast = gras ? C.gold : C.green;
      const yEnd = z.y0 + (z.n - 1) * step;
      const yStart = z.oben ? 196 : (z.lilie === 'oben' ? 140 : z.y0 - 24);
      h += roehre(`M280,${yStart} V${z.lilie === 'unten' ? yEnd + 44 : yEnd + 22}`, stiel, 6, 1.6, 'butt');
      for (let i = 0; i < z.n; i++) {
        const y = z.y0 + i * step;
        h += strich(`M280,${y - 26} C268,${y - 24} ${280 - dx + 46 * s},${y - 18} ${280 - dx + 47 * s},${y}`, C.ink, 5.4) + strich(`M280,${y - 26} C268,${y - 24} ${280 - dx + 46 * s},${y - 18} ${280 - dx + 47 * s},${y}`, ast, 2.6);
        h += strich(`M280,${y - 26} C292,${y - 24} ${280 + dx - 46 * s},${y - 18} ${280 + dx - 47 * s},${y}`, C.ink, 5.4) + strich(`M280,${y - 26} C292,${y - 24} ${280 + dx - 46 * s},${y - 18} ${280 + dx - 47 * s},${y}`, ast, 2.6);
        h += gras
          ? flaeche(`M280,${y - 40} C286,${y - 34} 286,${y - 26} 280,${y - 20} C274,${y - 26} 274,${y - 34} 280,${y - 40}Z`, C.red, { s: 'r', sw: 1.2 })
          : kreis(280, y - 30, 5, C.gold, 1.2);
      }
      for (let i = 0; i < z.n; i++) {
        const y = z.y0 + i * step;
        h += pip(farbe, 280 - dx, y, s, -90) + pip(farbe, 280 + dx, y, s, 90);
      }
      if (z.oben) h += pip(farbe, 280, gras ? 136 : 118, s);
      if (z.lilie === 'oben') h += lilie(280, 128, 1.3, 0, C.gold);
      if (z.lilie === 'unten') h += lilie(280, yEnd + 54, 1.3, 180, C.gold);
    }
    if (wert === '10') h += `<text x="280" y="94" text-anchor="middle" class="skk-zahl" font-size="70">X</text>`;
    // Banderole hinter dem X
    if (wert === '10') h = bandX() + h;
    return beideHaelften(h) + mittelzier(farbe, wert);
  }

  /* ------------------------------------------------------------------ *
   * Rahmen, Ecken, Rückseite
   * ------------------------------------------------------------------ */
  function rahmen(farbe, wert) {
    const idx = INDEX[wert];
    const breit = idx.length > 1;
    const ecke = x => `<text x="${x}" y="96" text-anchor="middle" class="skk-zahl" font-size="${breit ? 50 : 56}" ${breit ? 'textLength="54" lengthAdjust="spacingAndGlyphs"' : ''}>${idx}</text>` +
      pip(farbe, x, 128, 0.36);
    const linien = `<path d="M60,58 C60,38 72,32 92,32 H468 C488,32 500,38 500,58" fill="none" stroke="${C.ink}" stroke-width="1.8"/>` +
      `<path d="M66,58 C66,44 76,38 92,38 H260 M300,38 H468 C484,38 494,44 494,58" fill="none" stroke="${C.ink}" stroke-width=".7"/>` +
      `<path d="M44,168 V500 M516,168 V500" fill="none" stroke="${C.ink}" stroke-width="1.8"/>` +
      `<path d="M49,176 V480 M511,176 V480" fill="none" stroke="${C.ink}" stroke-width=".6" stroke-dasharray="1 4"/>` +
      // Schnörkel am oberen Ende der Seitenlinien und Rosette in der Mitte des Bogens
      strich('M44,168 C44,158 52,154 56,160 C59,165 54,169 51,166', C.ink, 1.3) + strich('M516,168 C516,158 508,154 504,160 C501,165 506,169 509,166', C.ink, 1.3) +
      strich('M60,58 C60,66 54,70 50,66', C.ink, 1.2) + strich('M500,58 C500,66 506,70 510,66', C.ink, 1.2) +
      rosette(280, 33, 8, C.red, C.gold, 8) + laub(266, 33, 0.3, 180) + laub(294, 33, 0.3, 0);
    return beideHaelften(linien + ecke(46) + ecke(514));
  }

  // Eichenlaubkranz um das Rückseiten-Medaillon
  function kranz() {
    let k = '';
    entlang('M206,610 C150,560 150,440 214,388', 16).forEach((p, i) => {
      k += eichenblatt(p.x, p.y, 0.55, p.w + (i % 2 ? 40 : -40) + 180) + (i % 3 === 1 ? pip('eichel', p.x - 6, p.y, 0.26, p.w - 90) : '');
    });
    return k + spiegelX(280, k) + gruppe(280, 628, 0, 1, flaeche('M-30,-6 C-10,4 10,4 30,-6 L36,10 C12,18 -12,18 -36,10Z', C.red, { s: 'u', sw: 1.4 }) + strich('M-26,0 C-8,8 8,8 26,0', C.redDark, 1));
  }
  function eichenblatt(x, y, s, rot) {
    return gruppe(x, y, rot, s, flaeche('M0,0 C4,-6 10,-4 12,-8 C16,-12 20,-6 24,-8 C28,-12 32,-6 36,-6 C40,-8 44,-2 48,0 C44,2 40,8 36,6 C32,6 28,12 24,8 C20,6 16,12 12,8 C10,4 4,6 0,0Z', C.green, { s: 'u', sw: 1.3 }) +
      strich('M2,0 H46 M14,0 L12,-6 M26,0 L24,-7 M14,0 L12,6 M26,0 L24,7 M36,0 L35,-5 M36,0 L35,5', C.greenDark, 0.9));
  }

  function rueckseiteSVG() {
    const krone2 = (x, y, r) => gruppe(x, y, r, 0.42, HUETE.krone({ ky: 0, kr: 0 }));
    // Steigender, gekrönter Löwe (heraldisch, blickt nach links), Lokalkoordinaten ±70
    const lg = C.gold, ld = C.goldDark, krallen = (x, y, rot) => gruppe(x, y, rot, 1, strich('M0,0 C-3,-2 -6,-1 -7,2 M0,3 C-4,2 -7,4 -7,7 M0,6 C-3,6 -5,9 -4,12', C.red, 1.8));
    let lw = '';
    // Schwanz (S-Form mit Quaste)
    lw += roehre('M14,34 C38,30 44,10 34,-2 C26,-12 30,-30 44,-36', lg, 6, 1.6, 'round', true);
    lw += flaeche('M44,-36 C46,-48 58,-52 60,-60 C62,-48 56,-44 60,-38 C56,-34 50,-32 44,-36Z', lg, { s: 'r', sw: 1.3 }) + strich('M48,-40 C52,-46 56,-50 58,-56', ld, 1);
    // hinteres Bein (Standbein) und vorderes Hinterbein
    lw += roehre('M10,30 C24,40 26,54 16,64', lg, 13, 1.7, 'round', true) + flaeche('M8,62 C12,58 22,58 24,64 C20,68 10,68 8,62Z', lg, { sw: 1.4 }) + krallen(8, 63, -90);
    lw += roehre('M2,34 C-10,46 -18,52 -30,52', lg, 12, 1.7, 'round', true) + krallen(-34, 50, 0);
    // Rumpf
    lw += flaeche('M-24,-26 C-10,-40 14,-32 18,-12 C21,6 24,22 18,38 C10,46 -4,42 -6,30 C-8,14 -22,-4 -24,-26Z', lg, { s: 'r', s2: 'r' });
    lw += strich('M-4,8 C2,12 8,12 12,8 M-2,18 C4,22 10,22 14,18 M0,-6 C6,-2 10,-2 14,-6', ld, 1.1);
    // Vorderpranken
    lw += roehre('M-14,-16 C-28,-22 -40,-20 -50,-12', lg, 10, 1.7, 'round', true) + krallen(-54, -12, 20);
    lw += roehre('M-10,-2 C-24,2 -34,12 -42,22', lg, 10, 1.7, 'round', true) + krallen(-45, 24, 40);
    // Mähne: flammige Locken
    let maehne = '';
    for (let i = 0; i < 10; i++) {
      const a = -2.25 + i * 0.36, L = 24 + (i % 2) * 6, x0 = -16 + Math.cos(a) * 8, y0 = -42 + Math.sin(a) * 10, x1 = -16 + Math.cos(a) * L, y1 = -42 + Math.sin(a) * L;
      maehne += flaeche(`M${r1(x0 - 5)},${r1(y0)} C${r1(x1 - 8)},${r1(y1 + 2)} ${r1(x1 + 4)},${r1(y1 - 6)} ${r1(x1)},${r1(y1)} C${r1(x1 + 6)},${r1(y1 + 6)} ${r1(x0 + 8)},${r1(y0 + 6)} ${r1(x0 + 5)},${r1(y0)}Z`, '#e9a821', { s: 'r', sw: 1.3 });
    }
    lw += maehne;
    // Kopf im Profil mit herausgestreckter Zunge
    lw += flaeche('M-6,-56 C2,-50 2,-36 -4,-30 C-10,-24 -20,-24 -26,-28 L-36,-30 C-40,-34 -40,-38 -36,-40 L-38,-44 C-40,-50 -34,-54 -28,-52 C-22,-60 -12,-60 -6,-56Z', lg, { s: 'r', sw: 1.6 });
    lw += flaeche('M-36,-34 C-44,-34 -48,-30 -46,-26 C-42,-28 -38,-30 -34,-30Z', C.red, { sw: 1.1 });
    lw += strich('M-36,-35 C-30,-34 -26,-34 -22,-36', C.ink, 1.3) + `<ellipse cx="-24" cy="-46" rx="2.6" ry="2" fill="#fff" stroke="${C.ink}" stroke-width=".9"/><circle cx="-25" cy="-46" r="1.2" fill="${C.ink}"/>` +
      strich('M-30,-50 C-26,-53 -21,-52 -18,-49', C.ink, 1.3) + `<circle cx="-37" cy="-42" r="1.3" fill="${C.ink}"/>` + strich('M-30,-38 C-28,-36 -26,-36 -24,-37', ld, 0.9) +
      strich('M-12,-54 C-8,-48 -8,-40 -12,-34', ld, 1) + flaeche('M-10,-56 L-6,-64 L-2,-56Z', lg, { sw: 1.1 });
    // Krone
    lw += gruppe(-20, -57, -8, 0.24, HUETE.krone({ ky: 0, kr: 0 }));
    const loewe = `<g transform="translate(286 506) scale(1.45)">${lw}</g>`;
    let rand = '';
    for (let y = 70; y < 940; y += 26) rand += strich(`M40,${y} c10,8 10,18 0,26 M520,${y} c-10,8 -10,18 0,26`, '#b5551c', 3);
    for (let x = 70; x < 500; x += 26) rand += strich(`M${x},40 c8,10 18,10 26,0 M${x},960 c8,-10 18,-10 26,0`, '#b5551c', 3);
    return `${rand}
      <rect x="62" y="62" width="436" height="876" fill="url(#skk-raute)" stroke="${C.ink}" stroke-width="2"/>
      <rect x="54" y="54" width="452" height="892" fill="none" stroke="#b5551c" stroke-width="3"/>
      ${krone2(52, 52, -45)}${krone2(508, 52, 45)}${krone2(52, 948, -135)}${krone2(508, 948, 135)}
      <ellipse cx="280" cy="500" rx="120" ry="140" fill="#fff" stroke="${C.ink}" stroke-width="2.4"/>
      <ellipse cx="280" cy="500" rx="110" ry="130" fill="none" stroke="#b5551c" stroke-width="4"/>
      ${perlen('M280,374 A116,136 0 1 1 279.9,374', 2.2, 8.2, '#fbf8ef')}
      ${kranz()}
      ${loewe}
      ${gruppe(280, 352, 0, 0.7, HUETE.krone({ ky: 0, kr: 0 }))}`;
  }

  /* ------------------------------------------------------------------ *
   * Öffentliche API
   * ------------------------------------------------------------------ */
  function svgHuelle(inhalt, titel) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${titel}">` +
      `<title>${titel}</title>${inhalt}</svg>`;
  }

  // Position des großen Farbzeichens auf den Bildkarten
  const BILD_PIP = {
    eichel: { koenig: [126, 178, 1.95], ober: [126, 178, 1.95], unter: [124, 410, 1.9] },
    gras: { koenig: [146, 150, 1.85], ober: [146, 150, 1.85], unter: [128, 416, 1.8] },
    herz: { koenig: [150, 140, 1.85], ober: [146, 140, 1.85], unter: [124, 414, 1.8] },
    schellen: { koenig: [148, 140, 1.9], ober: [146, 140, 1.9], unter: [126, 418, 1.85] }
  };

  function normalisiere(farbe, wert) {
    farbe = String(farbe).toLowerCase(); wert = String(wert).toLowerCase().replace('ö', 'oe');
    if (!FARBEN.includes(farbe) || !WERTE.includes(wert)) throw new Error(`Unbekannte Karte: ${farbe} ${wert}`);
    return [farbe, wert];
  }

  // Zeichnung einer Kartenvorderseite ohne Hintergrund (Koordinaten 560 × 1000)
  function kartenInhalt(farbe, wert) {
    let inhalt;
    if (wert === 'sau') inhalt = SAU[farbe]();
    else if (FIGUREN[farbe][wert]) {
      STOFF = STOFFE[farbe][wert];
      let figur;
      try { figur = FIGUREN[farbe][wert]() + (ZIER[farbe][wert] ? ZIER[farbe][wert]() : ''); } finally { STOFF = null; }
      const haelfte = `<g clip-path="url(#skk-oben)">${figur}</g>`;
      inhalt = beideHaelften(haelfte + pip(farbe, ...BILD_PIP[farbe][wert]));
    } else inhalt = zahlenkarte(farbe, wert);
    const enden = beideHaelften(`<path d="M44,${MID} m0,-7 l7,7 l-7,7" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/>` + `<circle cx="58" cy="${MID}" r="2" fill="${C.red}" stroke="${C.ink}" stroke-width=".7"/>`);
    return inhalt + `<path d="M44,${MID} H516" stroke="${C.ink}" stroke-width="1.5"/>` + enden + rahmen(farbe, wert);
  }
  const HINTERGRUND = `<rect x="0" y="0" width="${W}" height="${H}" rx="34" fill="#fff"/>`;

  function svg(farbe, wert) {
    [farbe, wert] = normalisiere(farbe, wert);
    return svgHuelle(HINTERGRUND + kartenInhalt(farbe, wert), `${NAMEN.farbe[farbe]} ${NAMEN.wert[wert]}`);
  }

  function rueckseite() { return svgHuelle(HINTERGRUND + rueckseiteSVG(), 'Kartenrückseite'); }

  /* ------------------------------------------------------------------ *
   * Druckdaten (Vorgaben z. B. meinspiel.de: 3 mm Beschnitt, 4 mm Spielkartenrand,
   * keine Schnittmarken, kein Kartenumriss, Rand und Beschnitt einheitlich weiß)
   * ------------------------------------------------------------------ */
  const DRUCK = { breite: 56, hoehe: 100, beschnitt: 3, rand: 4, dpi: 300 };
  // Ausdehnung der Zeichnung auf der 560 × 1000-Karte (gemessen, mit etwas Luft)
  const AUSDEHNUNG = { vorne: [18, 20, 542, 980], hinten: [8, 8, 552, 992] };
  const SCHRIFT = '.skk-zahl{font-family:"Times New Roman","Liberation Serif","Nimbus Roman",Georgia,serif;font-weight:700;fill:#1d1a17}';

  function druckMasse(o) {
    o = Object.assign({}, DRUCK, o);
    const b = o.breite + 2 * o.beschnitt, h = o.hoehe + 2 * o.beschnitt;
    return Object.assign(o, { dateiBreite: b, dateiHoehe: h, pxBreite: Math.round(b / 25.4 * o.dpi), pxHoehe: Math.round(h / 25.4 * o.dpi) });
  }

  /**
   * Eigenständiges Druck-SVG in mm (Dateimaß = Kartenformat + Beschnitt).
   * Die Zeichnung wird so skaliert, dass sie komplett im Gestaltbaren Bereich liegt.
   * o: { breite, hoehe, beschnitt, rand } in mm, o.verdeckt für die Rückseite
   */
  function druckSVG(farbe, wert, o = {}) {
    const m = druckMasse(o);
    let inhalt, titel;
    if (m.verdeckt) { inhalt = rueckseiteSVG(); titel = 'Kartenrückseite'; }
    else { [farbe, wert] = normalisiere(farbe, wert); inhalt = kartenInhalt(farbe, wert); titel = `${NAMEN.farbe[farbe]} ${NAMEN.wert[wert]}`; }
    const [x1, y1, x2, y2] = AUSDEHNUNG[m.verdeckt ? 'hinten' : 'vorne'];
    const fw = m.dateiBreite * 10, fh = m.dateiHoehe * 10;
    const sk = Math.min((m.breite - 2 * m.rand) * 10 / (x2 - x1), (m.hoehe - 2 * m.rand) * 10 / (y2 - y1));
    const tx = fw / 2 - (x1 + x2) / 2 * sk, ty = fh / 2 - (y1 + y2) / 2 * sk;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${m.dateiBreite}mm" height="${m.dateiHoehe}mm" viewBox="0 0 ${fw} ${fh}">` +
      `<title>${titel}</title><defs>${DEFS}</defs><style>${SCHRIFT}</style>` +
      `<rect width="${fw}" height="${fh}" fill="#fff"/>` +
      `<g transform="translate(${r1(tx)} ${r1(ty)}) scale(${sk.toFixed(5)})">${inhalt}</g></svg>`;
  }

  // CRC32 (für PNG-Chunks und ZIP)
  const CRC_TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(bytes, start = 0, end = bytes.length) {
    let c = 0xFFFFFFFF;
    for (let i = start; i < end; i++) c = CRC_TAB[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // pHYs-Chunk einfügen, damit Druckprogramme die Auflösung (dpi) erkennen
  function pngMitDpi(bytes, dpi) {
    const ppm = Math.round(dpi / 0.0254), chunk = new Uint8Array(21), dv = new DataView(chunk.buffer);
    dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
    dv.setUint32(17, crc32(chunk, 4, 17));
    const ende = 33; // Signatur (8) + IHDR (25)
    const out = new Uint8Array(bytes.length + 21);
    out.set(bytes.subarray(0, ende)); out.set(chunk, ende); out.set(bytes.subarray(ende), ende + 21);
    return out;
  }

  /** PNG mit Druckauflösung (Standard 300 dpi) als Blob */
  function druckPNG(farbe, wert, o = {}) {
    const m = druckMasse(o), text = druckSVG(farbe, wert, m);
    return new Promise((ok, fehler) => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = m.pxBreite; cv.height = m.pxHoehe;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        const bin = atob(cv.toDataURL('image/png').split(',')[1]), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        ok(new Blob([pngMitDpi(bytes, m.dpi)], { type: 'image/png' }));
      };
      img.onerror = () => fehler(new Error('SVG konnte nicht gerendert werden'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
    });
  }

  // Minimaler ZIP-Packer (ohne Kompression)
  function zip(dateien) {
    const enc = new TextEncoder(), teile = [], zentral = [];
    let pos = 0;
    for (const { name, daten } of dateien) {
      const n = enc.encode(name), crc = crc32(daten);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, daten.length, true); lh.setUint32(22, daten.length, true); lh.setUint16(26, n.length, true);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, daten.length, true); ch.setUint32(24, daten.length, true); ch.setUint16(28, n.length, true); ch.setUint32(42, pos, true);
      teile.push(new Uint8Array(lh.buffer), n, daten); zentral.push(new Uint8Array(ch.buffer), n);
      pos += 30 + n.length + daten.length;
    }
    const groesse = zentral.reduce((a, b) => a + b.length, 0), ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x06054b50, true); ende.setUint16(8, dateien.length, true); ende.setUint16(10, dateien.length, true);
    ende.setUint32(12, groesse, true); ende.setUint32(16, pos, true);
    return new Blob([...teile, ...zentral, new Uint8Array(ende.buffer)], { type: 'application/zip' });
  }

  /** Alle 32 Karten + Rückseite als PNG in einer ZIP-Datei; fortschritt(i, gesamt) optional */
  async function druckZIP(o = {}, fortschritt) {
    const liste = blatt().map((k, i) => ({ ...k, name: `${String(i + 1).padStart(2, '0')}_${k.farbe}_${k.wert}.png` }));
    liste.push({ verdeckt: true, name: '33_rueckseite.png' });
    const dateien = [];
    for (let i = 0; i < liste.length; i++) {
      const k = liste[i];
      const blob = await druckPNG(k.farbe, k.wert, Object.assign({}, o, { verdeckt: !!k.verdeckt }));
      dateien.push({ name: k.name, daten: new Uint8Array(await blob.arrayBuffer()) });
      if (fortschritt) fortschritt(i + 1, liste.length);
    }
    return zip(dateien);
  }

  /** Druckansicht: jede Karte eine Seite im Dateimaß → im Druckdialog „Als PDF speichern“ */
  function druckAnsicht(o = {}) {
    const m = druckMasse(o);
    const alt = document.getElementById('skk-druck');
    if (alt) alt.remove();
    const box = document.createElement('div');
    box.id = 'skk-druck';
    const seiten = blatt().map(k => druckSVG(k.farbe, k.wert, m)).concat(m.mitRueckseite === false ? [] : [druckSVG(null, null, Object.assign({}, m, { verdeckt: true }))]);
    box.innerHTML = `<style>@page{size:${m.dateiBreite}mm ${m.dateiHoehe}mm;margin:0}
      @media screen{#skk-druck{display:none}}
      @media print{body>*:not(#skk-druck){display:none!important}#skk-druck .seite{width:${m.dateiBreite}mm;height:${m.dateiHoehe}mm;break-after:page;overflow:hidden}#skk-druck svg{display:block;width:100%;height:100%}}</style>` +
      seiten.map(sv => `<div class="seite">${sv}</div>`).join('');
    document.body.append(box);
    const weg = () => { box.remove(); window.removeEventListener('afterprint', weg); };
    window.addEventListener('afterprint', weg);
    window.print();
  }

  function erstelle(farbe, wert, opts = {}) {
    sicherstellenDefs();
    const el = document.createElement('div');
    el.className = 'skk-karte';
    el.dataset.farbe = farbe; el.dataset.wert = wert;
    el.innerHTML = opts.verdeckt ? rueckseite() : svg(farbe, wert);
    return el;
  }

  function blatt() {
    const karten = [];
    FARBEN.forEach(f => WERTE.forEach(w => karten.push({ farbe: f, wert: w })));
    return karten;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('schafkopf-karte')) {
    customElements.define('schafkopf-karte', class extends HTMLElement {
      static get observedAttributes() { return ['farbe', 'wert', 'verdeckt']; }
      connectedCallback() { this.render(); }
      attributeChangedCallback() { if (this.isConnected) this.render(); }
      render() {
        sicherstellenDefs();
        this.classList.add('skk-karte');
        const verdeckt = this.hasAttribute('verdeckt');
        const f = this.getAttribute('farbe'), w = this.getAttribute('wert');
        try { this.innerHTML = verdeckt ? rueckseite() : svg(f, w); }
        catch (e) { this.innerHTML = ''; console.warn('[schafkopf-karte]', e.message); }
      }
    });
  }

  global.SchafkopfKarten = { FARBEN, WERTE, NAMEN, DRUCK, svg, rueckseite, erstelle, blatt, druckSVG, druckPNG, druckZIP, druckAnsicht, druckMasse, defs: () => DEFS };
})(typeof window !== 'undefined' ? window : globalThis);
