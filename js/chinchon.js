// Chinchón contra la máquina. Baraja de 48 cartas, 7 por jugador.
// Juegos: 3 o 4 cartas del mismo número, o escalera de 3 o más del mismo palo.
// Se puede cortar cuando las cartas sueltas suman 5 o menos.
(function () {
  'use strict';

  var B = window.Playroom.baraja;
  var LIMIT = 100;     // pierde el que se pasa
  var CUT_MAX = 5;     // máximo de puntos sueltos para cortar
  var HAND = 7;
  var CPU_DELAY = 900;

  // ---------- Cartas ----------
  function id(c) { return c.suit + c.v; }
  function name(c) { return c.v + ' de ' + c.suit; }
  function sum(cards) { return cards.reduce(function (s, c) { return s + c.v; }, 0); }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildDeck() {
    var deck = [];
    B.suits.forEach(function (suit) {
      for (var v = 1; v <= 12; v++) deck.push({ v: v, suit: suit });
    });
    return shuffle(deck);
  }

  // ---------- Juegos (combinaciones) ----------
  function allMelds(cards) {
    var melds = [];
    var byValue = {}, bySuit = {};
    cards.forEach(function (c) {
      (byValue[c.v] = byValue[c.v] || []).push(c);
      (bySuit[c.suit] = bySuit[c.suit] || []).push(c);
    });
    Object.keys(byValue).forEach(function (v) {
      var g = byValue[v];
      if (g.length >= 3) melds.push(g.slice());
      if (g.length === 4) g.forEach(function (_, skip) { melds.push(g.filter(function (_, k) { return k !== skip; })); });
    });
    Object.keys(bySuit).forEach(function (s) {
      var g = bySuit[s].slice().sort(function (a, b) { return a.v - b.v; });
      for (var i = 0; i < g.length; i++) {
        for (var j = i + 1; j < g.length && g[j].v === g[j - 1].v + 1; j++) {
          if (j - i >= 2) melds.push(g.slice(i, j + 1));
        }
      }
    });
    return melds;
  }

  // Mejor forma de armar la mano: la que deja menos puntos sueltos.
  function best(cards) {
    var melds = allMelds(cards);
    var total = sum(cards);
    var res = { dead: total, melds: [] };
    var used = {};
    var chosen = [];

    function rec(start, dead) {
      if (dead < res.dead) res = { dead: dead, melds: chosen.slice() };
      for (var k = start; k < melds.length; k++) {
        var m = melds[k];
        if (m.some(function (c) { return used[id(c)]; })) continue;
        m.forEach(function (c) { used[id(c)] = true; });
        chosen.push(m);
        rec(k + 1, dead - sum(m));
        chosen.pop();
        m.forEach(function (c) { used[id(c)] = false; });
      }
    }
    rec(0, total);

    // Chinchón: las 7 cartas en una sola escalera del mismo palo.
    var whole = melds.filter(function (m) { return m.length === HAND && cards.length === HAND; })[0];
    if (whole) res = { dead: 0, melds: [whole] };

    var inMeld = {};
    res.melds.forEach(function (m, k) { m.forEach(function (c) { inMeld[id(c)] = k; }); });
    res.inMeld = inMeld;
    res.loose = cards.filter(function (c) { return inMeld[id(c)] === undefined; })
      .sort(function (a, b) { return a.v - b.v || a.suit.localeCompare(b.suit); });
    res.chinchon = !!whole;
    return res;
  }

  // ---------- Estado ----------
  var st = null;
  var timer = null;

  var el = {
    you: document.getElementById('ch-score-you'),
    cpu: document.getElementById('ch-score-cpu'),
    cpuHand: document.getElementById('ch-cpu'),
    deck: document.getElementById('ch-deck'),
    deckCount: document.getElementById('ch-deck-count'),
    pileSlot: document.getElementById('ch-pile-slot'),
    status: document.getElementById('ch-status'),
    loose: document.getElementById('ch-loose'),
    hand: document.getElementById('ch-hand'),
    discard: document.getElementById('ch-discard'),
    cut: document.getElementById('ch-cut'),
    next: document.getElementById('ch-next')
  };

  function newGame() {
    clearTimeout(timer);
    st = { scores: { you: 0, cpu: 0 }, starter: 'you' };
    deal();
  }

  function deal() {
    clearTimeout(timer);
    var deck = buildDeck();
    st.deck = deck;
    st.hands = { you: deck.splice(0, HAND), cpu: deck.splice(0, HAND) };
    st.pile = [deck.pop()];
    st.turn = st.starter;
    st.phase = st.turn === 'you' ? 'draw' : 'cpu';
    st.sel = null;
    st.drawn = null;
    st.fromPile = false;
    st.result = null;
    st.over = false;
    st.kind = '';
    st.msg = st.turn === 'you' ? 'Arrancás vos: levantá del mazo o del pozo.' : 'Arranca la máquina…';
    render();
    if (st.phase === 'cpu') timer = setTimeout(cpuDraw, CPU_DELAY);
  }

  function refill() {
    if (st.deck.length || st.pile.length < 2) return;
    var top = st.pile.pop();
    st.deck = shuffle(st.pile);
    st.pile = [top];
  }

  function draw(who, fromPile) {
    if (!fromPile) refill();
    if (!fromPile && !st.deck.length) fromPile = true;
    var card = fromPile ? st.pile.pop() : st.deck.pop();
    st.hands[who].push(card);
    st.drawn = id(card);
    st.fromPile = fromPile;
    return card;
  }

  function remove(who, cardId) {
    var hand = st.hands[who];
    for (var i = 0; i < hand.length; i++) {
      if (id(hand[i]) === cardId) return hand.splice(i, 1)[0];
    }
    return null;
  }

  function endTurn(who) {
    st.sel = null; st.drawn = null; st.fromPile = false;
    st.turn = who === 'you' ? 'cpu' : 'you';
    st.phase = st.turn === 'you' ? 'draw' : 'cpu';
    render();
    if (st.phase === 'cpu') timer = setTimeout(cpuDraw, CPU_DELAY);
  }

  function fmt(n) { return (n > 0 ? '+' : '') + n; }

  function finishRound(cutter) {
    var r = { you: best(st.hands.you), cpu: best(st.hands.cpu) };
    var pts = { you: r.you.dead, cpu: r.cpu.dead };
    if (pts[cutter] === 0) pts[cutter] = -10;
    var chinchon = r[cutter].chinchon;
    if (!chinchon) {
      st.scores.you += pts.you;
      st.scores.cpu += pts.cpu;
    }

    var winner = null;
    if (chinchon) winner = cutter;
    else if (st.scores.you > LIMIT || st.scores.cpu > LIMIT) {
      winner = st.scores.you === st.scores.cpu ? 'tie' : (st.scores.you < st.scores.cpu ? 'you' : 'cpu');
    }

    var text = (cutter === 'you' ? 'Cortaste vos. ' : 'Cortó la máquina. ');
    if (chinchon) text = cutter === 'you' ? '¡Chinchón! ' : 'La máquina hizo chinchón. ';
    else text += 'Vos ' + fmt(pts.you) + ' · Máquina ' + fmt(pts.cpu) + '. ';
    if (winner === 'you') text += '¡Ganaste la partida!';
    else if (winner === 'cpu') text += 'Ganó la máquina.';
    else if (winner === 'tie') text += 'Empate.';

    st.result = r;
    st.phase = 'end';
    st.over = winner !== null;
    st.sel = null; st.drawn = null;
    st.msg = text;
    st.kind = winner === 'you' || (!winner && pts.you < pts.cpu) ? 'win' : (winner === 'cpu' ? 'bad' : '');
    st.starter = st.starter === 'you' ? 'cpu' : 'you';
    render();
    if (winner === 'you') window.Playroom.celebrate();
  }

  // ---------- Máquina ----------
  // Menos es mejor: puntos sueltos, con un descuento por cartas que están cerca de ligar.
  function evalHand(cards) {
    var r = best(cards);
    var score = r.dead;
    r.loose.forEach(function (c) {
      var partner = r.loose.some(function (o) {
        return o !== c && (o.v === c.v || (o.suit === c.suit && Math.abs(o.v - c.v) <= 2));
      });
      if (partner) score -= 2;
    });
    return score;
  }

  function without(cards, cardId) { return cards.filter(function (c) { return id(c) !== cardId; }); }

  // Mejor descarte de una mano de 8 (sin poder tirar `forbidden`).
  function chooseDiscard(cards, forbidden) {
    var pick = null, pickScore = Infinity;
    cards.forEach(function (c) {
      if (id(c) === forbidden) return;
      var s = evalHand(without(cards, id(c)));
      if (s < pickScore || (s === pickScore && c.v > pick.v)) { pick = c; pickScore = s; }
    });
    return pick;
  }

  function cpuDraw() {
    var hand = st.hands.cpu;
    var top = st.pile[st.pile.length - 1];
    var takePile = false;
    if (top) {
      var withTop = hand.concat([top]);
      var d = chooseDiscard(withTop, id(top));
      var after = best(without(withTop, id(d)));
      takePile = after.inMeld[id(top)] !== undefined && after.dead < best(hand).dead;
    }
    var card = draw('cpu', takePile);
    st.msg = st.fromPile ? 'La máquina levantó el ' + name(card) + ' del pozo.' : 'La máquina levantó del mazo.';
    st.kind = '';
    render();
    timer = setTimeout(cpuDiscard, CPU_DELAY);
  }

  function cpuDiscard() {
    var hand = st.hands.cpu;
    var d = chooseDiscard(hand, st.fromPile ? st.drawn : null);
    remove('cpu', id(d));
    st.pile.push(d);
    if (best(hand).dead <= CUT_MAX) { finishRound('cpu'); return; }
    st.msg = 'La máquina tiró el ' + name(d) + '. Te toca: levantá del mazo o del pozo.';
    endTurn('cpu');
  }

  // ---------- Dibujo ----------
  function cardEl(c, tag) {
    var b = document.createElement(tag || 'button');
    if (!tag) b.type = 'button';
    b.className = 'carta';
    b.innerHTML = B.cardSvg(c.v, c.suit);
    b.dataset.id = id(c);
    b.setAttribute('aria-label', name(c));
    return b;
  }

  // Ordena la mano: primero los juegos armados, después las sueltas.
  function arranged(r) {
    var out = [];
    r.melds.forEach(function (m, k) { m.forEach(function (c) { out.push({ c: c, meld: k }); }); });
    r.loose.forEach(function (c) { out.push({ c: c, meld: -1 }); });
    return out;
  }

  function looseAfterSel() {
    return best(without(st.hands.you, st.sel)).dead;
  }

  function render() {
    el.you.textContent = st.scores.you;
    el.cpu.textContent = st.scores.cpu;

    // Mano de la máquina: boca abajo, o a la vista al terminar la mano.
    el.cpuHand.innerHTML = '';
    if (st.result) {
      arranged(st.result.cpu).forEach(function (x) {
        var d = cardEl(x.c, 'div');
        if (x.meld >= 0) d.classList.add('meld-' + (x.meld % 2));
        el.cpuHand.appendChild(d);
      });
    } else {
      st.hands.cpu.forEach(function () {
        var d = document.createElement('div');
        d.className = 'carta dorso';
        el.cpuHand.appendChild(d);
      });
    }

    // Mazo y pozo
    var canDraw = st.phase === 'draw';
    el.deck.disabled = !canDraw;
    el.deck.classList.toggle('pick', canDraw);
    el.deckCount.textContent = st.deck.length;
    el.pileSlot.innerHTML = '';
    var top = st.pile[st.pile.length - 1];
    var pile;
    if (top) {
      pile = cardEl(top);
      pile.disabled = !canDraw;
      pile.classList.toggle('pick', canDraw);
    } else {
      pile = document.createElement('div');
      pile.className = 'carta vacia';
    }
    pile.id = 'ch-pile';
    el.pileSlot.appendChild(pile);

    // Tu mano
    var r = st.result ? st.result.you : best(st.hands.you);
    el.hand.innerHTML = '';
    arranged(r).forEach(function (x) {
      var b = cardEl(x.c);
      var cid = id(x.c);
      if (x.meld >= 0) b.classList.add('meld-' + (x.meld % 2));
      if (cid === st.sel) b.classList.add('sel');
      if (cid === st.drawn && st.phase === 'discard') b.classList.add('nueva');
      b.disabled = st.phase !== 'discard';
      el.hand.appendChild(b);
    });

    // Textos y botones
    if (st.phase === 'discard') {
      el.loose.textContent = st.sel
        ? 'Si tirás esa carta te quedan ' + looseAfterSel() + ' puntos sueltos.'
        : 'Elegí la carta que vas a tirar.';
    } else {
      el.loose.textContent = 'Tus cartas sueltas suman ' + r.dead + '.';
    }
    el.status.textContent = st.msg;
    el.status.className = 'banner' + (st.kind ? ' ' + st.kind : '');

    var ended = st.phase === 'end';
    el.discard.hidden = ended;
    el.cut.hidden = ended;
    el.next.hidden = !ended;
    el.next.textContent = st.over ? 'Nueva partida' : 'Siguiente mano';
    el.discard.disabled = st.phase !== 'discard' || !st.sel;
    el.cut.disabled = st.phase !== 'discard' || !st.sel || blocked() || looseAfterSel() > CUT_MAX;
  }

  // No se puede tirar la carta que recién se levantó del pozo.
  function blocked() { return st.fromPile && st.sel === st.drawn; }

  // ---------- Acciones del jugador ----------
  function playerDraw(fromPile) {
    if (st.phase !== 'draw') return;
    var card = draw('you', fromPile);
    st.phase = 'discard';
    st.kind = '';
    st.msg = 'Levantaste el ' + name(card) + '. Ahora tirá una carta' + '.';
    render();
  }

  el.deck.addEventListener('click', function () { playerDraw(false); });
  el.pileSlot.addEventListener('click', function (ev) {
    var b = ev.target.closest('button.carta');
    if (b && !b.disabled) playerDraw(true);
  });

  el.hand.addEventListener('click', function (ev) {
    var b = ev.target.closest('button.carta');
    if (!b || b.disabled) return;
    st.sel = st.sel === b.dataset.id ? null : b.dataset.id;
    render();
  });

  function playerDiscard(cut) {
    if (st.phase !== 'discard' || !st.sel) return;
    if (blocked()) {
      st.msg = 'No podés tirar la carta que recién levantaste del pozo.';
      st.kind = 'bad';
      render();
      return;
    }
    if (cut && looseAfterSel() > CUT_MAX) return;
    var card = remove('you', st.sel);
    st.pile.push(card);
    st.kind = '';
    if (cut) { finishRound('you'); return; }
    st.msg = 'Tiraste el ' + name(card) + '. Juega la máquina…';
    endTurn('you');
  }

  el.discard.addEventListener('click', function () { playerDiscard(false); });
  el.cut.addEventListener('click', function () { playerDiscard(true); });
  el.next.addEventListener('click', function () { if (st.over) newGame(); else deal(); });
  document.getElementById('ch-new').addEventListener('click', newGame);

  newGame();

  // Para probar desde la consola.
  window.Playroom.chinchon = { best: best, state: function () { return st; } };
})();
