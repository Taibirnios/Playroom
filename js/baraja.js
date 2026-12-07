// Baraja española dibujada en SVG: palos repetidos según el valor, figuras
// (sota, caballo, rey) y el marco con sus "pintas" (cortes) según el palo.
(function () {
  'use strict';

  var INK = '#3a2a1a';
  var SKIN = '#f1c9a0';

  // Cada palo dibujado en una caja de 40 x 40.
  var ART = {
    oros:
      '<circle cx="20" cy="20" r="18" fill="#f2b705" stroke="#8a5f00" stroke-width="1.6"/>' +
      '<circle cx="20" cy="20" r="14" fill="none" stroke="#8a5f00" stroke-width="1" stroke-dasharray="2 2.4"/>' +
      '<circle cx="20" cy="20" r="10" fill="#ffdf6b" stroke="#8a5f00" stroke-width="1.2"/>' +
      '<path d="M20 12l2.4 5.6 5.6 2.4-5.6 2.4L20 28l-2.4-5.6L12 20l5.6-2.4z" fill="#d9372b" stroke="#8a1c14" stroke-width=".8"/>' +
      '<circle cx="20" cy="20" r="2" fill="#ffdf6b" stroke="#8a5f00" stroke-width=".6"/>',
    copas:
      '<path d="M8 4h24v9a12 12 0 0 1-24 0z" fill="#d9372b" stroke="#7d1810" stroke-width="1.5"/>' +
      '<path d="M8 8.5h24" stroke="#f2b705" stroke-width="2.6"/>' +
      '<path d="M12 14a8 8 0 0 0 5 8" fill="none" stroke="#ff9a8f" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M17.5 24.5h5l1 3h-7z" fill="#f2b705" stroke="#8a5f00" stroke-width="1"/>' +
      '<rect x="18.2" y="27.5" width="3.6" height="4.5" fill="#f2b705" stroke="#8a5f00" stroke-width="1"/>' +
      '<path d="M10 38c0-4.5 4-6 10-6s10 1.5 10 6z" fill="#d9372b" stroke="#7d1810" stroke-width="1.5"/>',
    espadas:
      '<path d="M20 0l4.2 7v20h-8.4V7z" fill="#6aa8ea" stroke="#1c4a85" stroke-width="1.4"/>' +
      '<path d="M20 3v24" stroke="#e3f0fd" stroke-width="1.6"/>' +
      '<path d="M7 27c4-2 22-2 26 0v3.5c-4-2-22-2-26 0z" fill="#f2b705" stroke="#8a5f00" stroke-width="1.2"/>' +
      '<rect x="17.4" y="30" width="5.2" height="6.5" fill="#8a1c14" stroke="#4d0d08" stroke-width="1"/>' +
      '<circle cx="20" cy="37.6" r="2.4" fill="#f2b705" stroke="#8a5f00" stroke-width="1"/>',
    bastos:
      '<g transform="rotate(22 20 20)">' +
      '<path d="M14 5c0-5 12-5 12 0l-2 30c0 3.5-8 3.5-8 0z" fill="#3f9a4d" stroke="#16501f" stroke-width="1.5"/>' +
      '<path d="M18 6l1 28" stroke="#9bdba5" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M14.5 12l-4.5-3M25.5 17l4.5-3M15 23l-4.5-2.5M24.5 28l4-2" stroke="#16501f" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M14.5 12l-4.5-3M25.5 17l4.5-3M15 23l-4.5-2.5M24.5 28l4-2" stroke="#3f9a4d" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse cx="20" cy="3" rx="5" ry="1.8" fill="#d9b36a" stroke="#16501f" stroke-width="1"/>' +
      '</g>'
  };

  // Cortes en el marco: oros 0, copas 1, espadas 2, bastos 3.
  var PINTAS = { oros: 0, copas: 1, espadas: 2, bastos: 3 };

  // Colores de la ropa de las figuras: [principal, secundario].
  var TONE = {
    oros: ['#e0a400', '#c0392b'],
    copas: ['#c0392b', '#e0a400'],
    espadas: ['#2f6fbd', '#c0392b'],
    bastos: ['#2f8a3e', '#e0a400']
  };

  // Tamaño y posiciones de los palos para cada valor (carta de 120 x 180).
  var LAYOUT = {
    1: [84, [[60, 92]]],
    2: [46, [[60, 56], [60, 128]]],
    3: [38, [[60, 46], [60, 92], [60, 138]]],
    4: [40, [[40, 56], [80, 56], [40, 128], [80, 128]]],
    5: [36, [[39, 52], [81, 52], [60, 92], [39, 132], [81, 132]]],
    6: [34, [[40, 48], [80, 48], [40, 92], [80, 92], [40, 136], [80, 136]]],
    7: [31, [[40, 46], [80, 46], [60, 69], [40, 92], [80, 92], [40, 138], [80, 138]]],
    8: [29, [[40, 44], [80, 44], [40, 76], [80, 76], [40, 108], [80, 108], [40, 140], [80, 140]]],
    9: [28, [[33, 48], [60, 48], [87, 48], [33, 92], [60, 92], [87, 92], [33, 136], [60, 136], [87, 136]]]
  };

  function pip(suit, x, y, size) {
    return '<g transform="translate(' + (x - size / 2) + ' ' + (y - size / 2) + ') scale(' + (size / 40) + ')">' + ART[suit] + '</g>';
  }

  // Línea horizontal de a hasta b con `gaps` cortes.
  function dashed(a, b, y, gaps) {
    var GAP = 7;
    var piece = (b - a - gaps * GAP) / (gaps + 1);
    var d = '';
    for (var i = 0; i <= gaps; i++) {
      var x = a + i * (piece + GAP);
      d += 'M' + x.toFixed(1) + ' ' + y + 'H' + (x + piece).toFixed(1);
    }
    return d;
  }

  function frame(suit) {
    var n = PINTAS[suit];
    return '<path d="' + dashed(27, 111, 9, n) + 'M111 9V152' + dashed(9, 93, 171, n) + 'M9 171V28" ' +
      'fill="none" stroke="#2b3f8f" stroke-width="1.6" stroke-linecap="round"/>';
  }

  function face(cx, cy) {
    return '<circle cx="' + (cx - 3.5) + '" cy="' + cy + '" r="1" fill="' + INK + '" stroke="none"/>' +
      '<circle cx="' + (cx + 3.5) + '" cy="' + cy + '" r="1" fill="' + INK + '" stroke="none"/>' +
      '<path d="M' + (cx - 2.5) + ' ' + (cy + 4.5) + 'q2.5 2 5 0" fill="none" stroke-width="1"/>';
  }

  function sota(suit) {
    var c = TONE[suit];
    return pip(suit, 35, 54, 30) +
      '<g stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round">' +
      '<rect x="57" y="112" width="8" height="31" fill="' + c[1] + '"/><rect x="69" y="112" width="8" height="31" fill="' + c[1] + '"/>' +
      '<path d="M52 143h14v5h-14zM68 143h14v5h-14z" fill="' + INK + '"/>' +
      '<path d="M56 78l-17-5" fill="none" stroke="' + INK + '" stroke-width="8.4" stroke-linecap="round"/>' +
      '<path d="M56 78l-17-5" fill="none" stroke="' + c[0] + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M53 72h28l6 46h-40z" fill="' + c[0] + '"/>' +
      '<path d="M49.5 96h35l.7 5.5h-36.4z" fill="' + c[1] + '"/>' +
      '<path d="M61 72h12l-6 9z" fill="#fff"/>' +
      '<circle cx="38" cy="72" r="3.6" fill="' + SKIN + '"/>' +
      '<circle cx="67" cy="60" r="10" fill="' + SKIN + '"/>' +
      '<path d="M54.5 57q12.5-17 25 0z" fill="' + c[1] + '"/>' +
      '<path d="M78 51q8-11 13-3" fill="none" stroke="' + c[0] + '" stroke-width="2.6" stroke-linecap="round"/>' +
      face(67, 61) + '</g>';
  }

  function rey(suit) {
    var c = TONE[suit];
    return pip(suit, 35, 54, 30) +
      '<g stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round">' +
      '<path d="M56 78l-17-5" fill="none" stroke="' + INK + '" stroke-width="8.4" stroke-linecap="round"/>' +
      '<path d="M56 78l-17-5" fill="none" stroke="' + c[0] + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M51 72h32l10 76h-52z" fill="' + c[0] + '"/>' +
      '<path d="M62 72h10l2 76h-14z" fill="' + c[1] + '"/>' +
      '<path d="M50 72h34l3 13h-40z" fill="#fff"/>' +
      '<path d="M55 78v3M62 77v4M72 77v4M79 78v3" stroke-width="1.4"/>' +
      '<circle cx="38" cy="72" r="3.6" fill="' + SKIN + '"/>' +
      '<circle cx="67" cy="60" r="10" fill="' + SKIN + '"/>' +
      '<path d="M58.5 63q8.5 15 17 0q-8.5 4-17 0z" fill="#8a6a4a"/>' +
      '<path d="M56 53V40l5.5 6 5.5-8 5.5 8 5.5-6v13z" fill="#f2b705"/>' +
      '<circle cx="67" cy="49" r="1.6" fill="#d9372b"/>' +
      face(67, 59) + '</g>';
  }

  function caballo(suit) {
    var c = TONE[suit];
    var HORSE = '#f6f1e4';
    return pip(suit, 94, 52, 28) +
      '<g stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round">' +
      '<path d="M92 112q13 6 8 28" fill="none" stroke="#6b4a2a" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M40 122h6v25h-6zM51 124h6v23h-6zM75 124h6v23h-6zM86 122h6v25h-6z" fill="' + HORSE + '"/>' +
      '<path d="M39 147h8v4h-8zM50 147h8v4h-8zM74 147h8v4h-8zM85 147h8v4h-8z" fill="' + INK + '"/>' +
      '<ellipse cx="65" cy="116" rx="30" ry="14" fill="' + HORSE + '"/>' +
      '<path d="M39 122l-8-36 15-3 12 27z" fill="' + HORSE + '"/>' +
      '<path d="M46 83l-15-4-15 17 5 6 15-9z" fill="' + HORSE + '"/>' +
      '<path d="M39 81l2-8 5 9z" fill="' + HORSE + '"/>' +
      '<path d="M46 83l11 26" fill="none" stroke="#6b4a2a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="30" cy="87" r="1.2" fill="' + INK + '" stroke="none"/>' +
      '<path d="M22 96l22-6" fill="none" stroke="' + c[1] + '" stroke-width="1.6"/>' +
      '<path d="M52 104q13-5 26 0l1 9q-14 4-28 0z" fill="' + c[1] + '"/>' +
      '<rect x="61" y="103" width="8" height="25" fill="' + c[1] + '"/>' +
      '<path d="M58 128h13v5h-13z" fill="' + INK + '"/>' +
      '<path d="M73 82l17-9" fill="none" stroke="' + INK + '" stroke-width="8.4" stroke-linecap="round"/>' +
      '<path d="M73 82l17-9" fill="none" stroke="' + c[0] + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M54 76h22l3 30h-28z" fill="' + c[0] + '"/>' +
      '<circle cx="91" cy="72" r="3.6" fill="' + SKIN + '"/>' +
      '<circle cx="65" cy="65" r="9" fill="' + SKIN + '"/>' +
      '<path d="M53.5 62q11.5-16 23 0z" fill="' + c[1] + '"/>' +
      face(65, 66) + '</g>';
  }

  var FIGURE = { 10: sota, 11: caballo, 12: rey };

  function cardSvg(value, suit) {
    var body;
    if (FIGURE[value]) {
      body = FIGURE[value](suit);
    } else {
      var lay = LAYOUT[value];
      body = lay[1].map(function (p) { return pip(suit, p[0], p[1], lay[0]); }).join('');
    }
    var num = 'font-family="Georgia, \'Times New Roman\', serif" font-size="17" font-weight="700" fill="#1d1433" text-anchor="middle"';
    return '<svg class="naipe" viewBox="0 0 120 180" aria-hidden="true">' +
      frame(suit) + body +
      '<text x="16" y="22" ' + num + '>' + value + '</text>' +
      '<text x="104" y="170" transform="rotate(180 104 164)" ' + num + '>' + value + '</text>' +
      '</svg>';
  }

  window.Playroom = window.Playroom || {};
  window.Playroom.baraja = { suits: Object.keys(ART), cardSvg: cardSvg };
})();
