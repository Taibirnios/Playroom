// Juego del 24: con 4 cartas y + − × ÷ hay que llegar a 24.
(function () {
  'use strict';

  var TARGET = 24;
  var SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  // ---------- Fracciones exactas (para que 8 ÷ (3 − 8/3) dé 24 justo) ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }

  function frac(n, d, expr, op) {
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g, expr: expr, op: op || null };
  }

  function show(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }

  // Paréntesis solo donde hacen falta, así "1 + 2 + 3" no aparece repetido.
  function wrap(child, parentOp, isRight) {
    var c = child.op;
    if (!c) return child.expr;
    var low = c === '+' || c === '-';
    var need =
      (parentOp === '*' && low) ||
      (parentOp === '/' && (low || isRight)) ||
      (parentOp === '-' && isRight && low);
    return need ? '(' + child.expr + ')' : child.expr;
  }

  function apply(a, b, op) {
    var expr = wrap(a, op, false) + ' ' + SYMBOL[op] + ' ' + wrap(b, op, true);
    switch (op) {
      case '+': return frac(a.n * b.d + b.n * a.d, a.d * b.d, expr, op);
      case '-': return frac(a.n * b.d - b.n * a.d, a.d * b.d, expr, op);
      case '*': return frac(a.n * b.n, a.d * b.d, expr, op);
      case '/': return b.n === 0 ? null : frac(a.n * b.d, a.d * b.n, expr, op);
    }
    return null;
  }

  // Devuelve hasta `limit` formas distintas de llegar a 24.
  function solve(nums, limit) {
    limit = limit || Infinity;
    var found = [];
    var seen = {};

    function rec(list) {
      if (found.length >= limit) return;
      if (list.length === 1) {
        var f = list[0];
        if (f.d === 1 && f.n === TARGET && !seen[f.expr]) { seen[f.expr] = true; found.push(f.expr); }
        return;
      }
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
          var rest = list.filter(function (_, k) { return k !== i && k !== j; });
          var results = [
            apply(a, b, '+'), apply(a, b, '*'),
            apply(a, b, '-'), apply(b, a, '-'),
            apply(a, b, '/'), apply(b, a, '/')
          ];
          for (var r = 0; r < results.length; r++) {
            if (results[r]) rec(rest.concat([results[r]]));
            if (found.length >= limit) return;
          }
        }
      }
    }

    rec(nums.map(function (v) { return frac(v, 1, String(v)); }));
    return found;
  }

  // ---------- Pestañas ----------
  var tabs = document.getElementById('g24-tabs');
  var panes = { practice: document.getElementById('g24-practice'), solve: document.getElementById('g24-solve') };

  function setTab(name) {
    Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== name; });
    tabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
  }
  tabs.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-tab]');
    if (b) setTab(b.dataset.tab);
  });

  // ---------- Practicar ----------
  var cardsEl = document.getElementById('g24-cards');
  var opsEl = document.getElementById('g24-ops');
  var msgEl = document.getElementById('g24-msg');
  var streakEl = document.getElementById('g24-streak');
  var maxEl = document.getElementById('g24-max');

  var hand = [];      // las 4 cartas originales
  var slots = [];     // estado actual de cada lugar (null = ya usada)
  var sel = null;     // carta elegida
  var op = null;      // operación elegida
  var undo = [];
  var solved = false;
  var revealed = false;
  var streak = 0;

  function message(text, kind) {
    msgEl.hidden = !text;
    msgEl.textContent = text || '';
    msgEl.className = 'banner' + (kind ? ' ' + kind : '');
  }

  // Las cartas se dibujan en js/baraja.js.
  var SUIT_NAMES = window.Playroom.baraja.suits;
  var cardHtml = window.Playroom.baraja.cardSvg;

  // Saca 4 cartas distintas del mazo (valores 1..max en los 4 palos) que tengan solución.
  function newHand() {
    var max = Number(maxEl.value);
    var deck = [];
    SUIT_NAMES.forEach(function (suit) {
      for (var v = 1; v <= max; v++) deck.push({ v: v, suit: suit });
    });
    do {
      for (var i = 0; i < 4; i++) {
        var j = i + Math.floor(Math.random() * (deck.length - i));
        var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      hand = deck.slice(0, 4);
    } while (solve(values(hand), 1).length === 0);
    revealed = false;
    resetHand();
  }

  function values(cards) { return cards.map(function (c) { return c.v; }); }

  function resetHand() {
    slots = hand.map(function (c) {
      var f = frac(c.v, 1, String(c.v));
      f.suit = c.suit;
      return f;
    });
    sel = null; op = null; undo = []; solved = false;
    message('');
    render();
  }

  function render() {
    cardsEl.innerHTML = '';
    slots.forEach(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'g24-card' + (f ? '' : ' used') + (f && f.op ? ' derived' : '') + (sel === i ? ' selected' : '');
      if (f && f.suit) {
        b.innerHTML = cardHtml(f.n, f.suit);
        b.setAttribute('aria-label', f.n + ' de ' + f.suit);
      } else {
        b.textContent = f ? show(f) : '';
      }
      b.dataset.i = i;
      b.disabled = !f || solved;
      cardsEl.appendChild(b);
    });
    opsEl.querySelectorAll('.op').forEach(function (b) {
      b.classList.toggle('selected', b.dataset.op === op);
      b.disabled = solved;
    });
    streakEl.textContent = streak;
    document.getElementById('g24-undo').disabled = undo.length === 0 || solved;
  }

  function check() {
    var left = slots.filter(Boolean);
    if (left.length !== 1) return;
    var f = left[0];
    if (f.d === 1 && f.n === TARGET) {
      solved = true;
      if (!revealed) streak++;
      message('¡24! ' + f.expr + ' = 24', 'win');
    } else {
      sel = null;
      message('Te dio ' + show(f) + '. Deshacé o reiniciá para probar otra vez.', 'bad');
    }
  }

  cardsEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('.g24-card');
    if (!b || b.disabled) return;
    var i = Number(b.dataset.i);
    if (sel === null || op === null) {
      sel = sel === i ? null : i;
    } else if (sel === i) {
      sel = null; op = null;
    } else {
      var res = apply(slots[sel], slots[i], op);
      if (!res) { message('No se puede dividir por cero.', 'bad'); return; }
      undo.push(slots.slice());
      slots[sel] = null;
      slots[i] = res;
      sel = i; op = null;
      message('');
      check();
    }
    render();
  });

  opsEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('.op');
    if (!b || b.disabled) return;
    if (sel === null) { message('Primero elegí una carta.'); return; }
    op = op === b.dataset.op ? null : b.dataset.op;
    message('');
    render();
  });

  document.getElementById('g24-undo').addEventListener('click', function () {
    var prev = undo.pop();
    if (!prev) return;
    slots = prev; sel = null; op = null;
    message('');
    render();
  });
  document.getElementById('g24-reset').addEventListener('click', resetHand);
  document.getElementById('g24-next').addEventListener('click', function () {
    if (!solved) streak = 0;
    newHand();
  });
  document.getElementById('g24-reveal').addEventListener('click', function () {
    if (!solved) { revealed = true; streak = 0; }
    message('Una forma: ' + solve(values(hand), 1)[0] + ' = 24');
    render();
  });
  maxEl.addEventListener('change', function () { streak = 0; newHand(); });

  // ---------- Resolver ----------
  var form = document.getElementById('g24-form');
  var results = document.getElementById('g24-results');
  var SHOWN = 6;

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nums = Array.prototype.map.call(form.querySelectorAll('input'), function (el) { return Number(el.value); });
    var sols = solve(nums);
    results.innerHTML = '';

    var p = document.createElement('p');
    p.className = 'banner ' + (sols.length ? 'win' : 'bad');
    p.textContent = sols.length
      ? (sols.length === 1 ? 'Hay 1 forma de llegar a 24.' : 'Hay ' + sols.length + ' formas de llegar a 24.')
      : 'Con ' + nums.join(', ') + ' no se puede llegar a 24.';
    results.appendChild(p);
    if (!sols.length) return;

    var ul = document.createElement('ul');
    ul.className = 'solutions';
    results.appendChild(ul);

    function add(list) {
      list.forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s + ' ';
        var eq = document.createElement('span');
        eq.textContent = '= 24';
        li.appendChild(eq);
        ul.appendChild(li);
      });
    }

    add(sols.slice(0, SHOWN));
    if (sols.length > SHOWN) {
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'btn btn-ghost';
      more.style.marginTop = '12px';
      more.textContent = 'Ver las ' + (sols.length - SHOWN) + ' restantes';
      more.addEventListener('click', function () { add(sols.slice(SHOWN)); more.remove(); });
      results.appendChild(more);
    }
  });

  setTab('practice');
  newHand();

  // Para probar desde la consola.
  window.Playroom = window.Playroom || {};
  window.Playroom.solve24 = solve;
})();
