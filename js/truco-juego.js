// Truco argentino mano a mano contra la máquina (sin flor).
// 40 cartas, 3 por jugador, con envido / real envido / falta envido
// y truco / retruco / vale cuatro.
(function () {
  'use strict';

  var B = window.Playroom.baraja;
  var DELAY = 1100;
  var TRUCO_NAMES = ['Truco', 'Retruco', 'Vale cuatro'];
  var ENVIDO_NAMES = { E: 'Envido', R: 'Real envido', F: 'Falta envido' };
  var WHO = { you: 'Vos', cpu: 'Máquina' };

  // ---------- Cartas ----------
  function id(c) { return c.suit + c.v; }
  function name(c) { return c.v + ' de ' + c.suit; }
  function other(p) { return p === 'you' ? 'cpu' : 'you'; }

  // Jerarquía del truco: 14 es la más fuerte (1 de espadas).
  function rank(c) {
    if (c.v === 1 && c.suit === 'espadas') return 14;
    if (c.v === 1 && c.suit === 'bastos') return 13;
    if (c.v === 7 && c.suit === 'espadas') return 12;
    if (c.v === 7 && c.suit === 'oros') return 11;
    return { 3: 10, 2: 9, 1: 8, 12: 7, 11: 6, 10: 5, 7: 4, 6: 3, 5: 2, 4: 1 }[c.v];
  }

  function envidoOf(cards) {
    function val(c) { return c.v >= 10 ? 0 : c.v; }
    var best = 0;
    for (var i = 0; i < cards.length; i++) {
      best = Math.max(best, val(cards[i]));
      for (var j = i + 1; j < cards.length; j++) {
        if (cards[i].suit === cards[j].suit) best = Math.max(best, 20 + val(cards[i]) + val(cards[j]));
      }
    }
    return best;
  }

  function buildDeck() {
    var deck = [];
    B.suits.forEach(function (suit) {
      [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].forEach(function (v) { deck.push({ v: v, suit: suit }); });
    });
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    return deck;
  }

  // Quién gana la mano según las bazas jugadas (null si todavía no se sabe).
  function handWinner(bazas, mano) {
    var w = bazas.filter(function (b) { return b.w; }).map(function (b) { return b.w; });
    var n = { you: 0, cpu: 0 };
    w.forEach(function (x) { if (x !== 'tie') n[x]++; });
    if (n.you >= 2) return 'you';
    if (n.cpu >= 2) return 'cpu';
    if (w.length >= 2) {
      if (w[0] === 'tie' && w[1] !== 'tie') return w[1];
      if (w[0] !== 'tie' && w[1] === 'tie') return w[0];
    }
    if (w.length === 3) {
      if (w[2] !== 'tie') return w[2];
      return w[0] !== 'tie' ? w[0] : mano;
    }
    return null;
  }

  function bazaWinner(b) {
    var d = rank(b.you) - rank(b.cpu);
    return d > 0 ? 'you' : (d < 0 ? 'cpu' : 'tie');
  }

  // ---------- Estado ----------
  var st = null;
  var timer = null;

  var el = {
    goal: document.getElementById('tj-goal'),
    you: document.getElementById('tj-score-you'),
    cpu: document.getElementById('tj-score-cpu'),
    cpuHand: document.getElementById('tj-cpu'),
    table: document.getElementById('tj-table'),
    status: document.getElementById('tj-status'),
    bubble: document.getElementById('tj-bubble'),
    hint: document.getElementById('tj-hint'),
    hand: document.getElementById('tj-hand'),
    actions: document.getElementById('tj-actions')
  };

  function newGame(goal) {
    clearTimeout(timer);
    st = { goal: goal || (st && st.goal) || 15, scores: { you: 0, cpu: 0 }, mano: 'you', winner: null };
    deal();
  }

  function deal() {
    clearTimeout(timer);
    var deck = buildDeck();
    st.orig = { you: deck.splice(0, 3), cpu: deck.splice(0, 3) };
    st.hands = { you: st.orig.you.slice(), cpu: st.orig.cpu.slice() };
    st.bazas = [{ you: null, cpu: null, w: null }];
    st.turn = st.mano;
    st.level = 0;        // 0 sin truco, 1 truco, 2 retruco, 3 vale cuatro
    st.owner = null;     // quién puede subir la apuesta
    st.pending = null;   // canto esperando respuesta
    st.stash = null;     // truco en espera mientras se resuelve "el envido está primero"
    st.env = { done: false, chain: [] };
    st.phase = 'play';
    st.bubble = '';     // último canto de la máquina
    st.kind = '';
    st.msg = '';        // solo resultados: envido, mano, partida
    step();
  }

  // Sin relato: solo se muestra lo que canta la máquina (en un globo) y los resultados.
  function say(who, text) {
    if (who === 'cpu') st.bubble = text;
    else if (!who) { st.msg = text; st.kind = ''; }
  }

  function actor() {
    if (st.phase !== 'play') return null;
    return st.pending ? other(st.pending.by) : st.turn;
  }

  function step() {
    render();
    clearTimeout(timer);
    if (actor() === 'cpu') timer = setTimeout(cpuAct, DELAY);
  }

  // Suma puntos; devuelve true si con eso terminó la partida.
  function addPoints(p, n) {
    st.scores[p] = Math.min(st.goal, st.scores[p] + n);
    if (st.scores[p] >= st.goal) {
      st.phase = 'over';
      st.winner = p;
      st.pending = null;
      st.msg = p === 'you' ? '¡Ganaste la partida!' : 'La máquina ganó la partida.';
      st.kind = p === 'you' ? 'win' : 'bad';
      render();
      if (p === 'you') window.Playroom.celebrate();
      return true;
    }
    return false;
  }

  function endHand(winner, pts) {
    st.pending = null;
    st.mano = other(st.mano);
    if (addPoints(winner, pts)) return;
    st.phase = 'end';
    st.msg = (winner === 'you' ? 'Ganaste la mano' : 'La máquina ganó la mano') + ' (+' + pts + ').';
    st.kind = winner === 'you' ? 'win' : 'bad';
    render();
  }

  // ---------- Envido ----------
  function chainSum(chain) {
    return chain.reduce(function (s, k) { return s + (k === 'E' ? 2 : k === 'R' ? 3 : 0); }, 0);
  }

  // ¿Se puede cantar `kind` con lo que ya se cantó?
  function envidoAllowed(kind) {
    var c = st.env.chain;
    if (c.indexOf('F') !== -1) return false;
    if (kind === 'E') return c.length < 2 && c.every(function (k) { return k === 'E'; });
    if (kind === 'R') return c.indexOf('R') === -1;
    return true;
  }

  // ¿Puede `p` abrir el envido? (primera baza, sin haber jugado su carta, sin truco querido)
  function canEnvido(p) {
    if (st.env.done || st.env.chain.length || st.bazas.length !== 1 || st.bazas[0][p] || st.level !== 0) return false;
    if (!st.pending) return st.turn === p;
    return st.pending.type === 'truco' && st.pending.level === 1 && st.pending.by !== p;
  }

  function callEnvido(p, kind) {
    if (st.pending && st.pending.type === 'truco') {
      st.stash = st.pending;
      say(p, 'El envido está primero. ¡' + ENVIDO_NAMES[kind] + '!');
    } else {
      say(p, '¡' + ENVIDO_NAMES[kind] + '!');
    }
    st.env.chain.push(kind);
    st.pending = { type: 'envido', by: p };
    step();
  }

  function respondEnvido(p, accept) {
    var chain = st.env.chain;
    var caller = st.pending.by;
    st.env.done = true;
    st.pending = null;
    say(p, accept ? 'Quiero.' : 'No quiero.');

    var winner, pts;
    if (accept) {
      var ey = envidoOf(st.orig.you), ec = envidoOf(st.orig.cpu);
      winner = ey > ec ? 'you' : (ec > ey ? 'cpu' : st.mano);
      pts = chain.indexOf('F') !== -1
        ? st.goal - Math.max(st.scores.you, st.scores.cpu)
        : chainSum(chain);
      say(null, 'Envido: vos ' + ey + ' · máquina ' + ec + '. +' + pts + (winner === 'you' ? ' para vos.' : ' para la máquina.'));
    } else {
      winner = caller;
      pts = chainSum(chain.slice(0, -1)) || 1;
      say(null, 'Envido no querido: +' + pts + (winner === 'you' ? ' para vos.' : ' para la máquina.'));
    }
    if (addPoints(winner, pts)) return;

    if (st.stash) { st.pending = st.stash; st.stash = null; }
    step();
  }

  // ---------- Truco ----------
  function canTruco(p) {
    return !st.pending && st.turn === p && st.level < 3 && (st.level === 0 || st.owner === p);
  }

  function callTruco(p) {
    var level;
    if (st.pending && st.pending.type === 'truco') {
      st.level = st.pending.level;   // subir la apuesta es aceptar la anterior
      st.env.done = true;
      level = st.pending.level + 1;
    } else {
      level = st.level + 1;
    }
    st.pending = { type: 'truco', level: level, by: p };
    say(p, '¡' + TRUCO_NAMES[level - 1] + '!');
    step();
  }

  function respondTruco(p, accept) {
    var pend = st.pending;
    say(p, accept ? 'Quiero.' : 'No quiero.');
    if (!accept) { endHand(pend.by, pend.level); return; }
    st.level = pend.level;
    st.owner = p;
    st.env.done = true;
    st.pending = null;
    step();
  }

  // ---------- Cartas en la mesa ----------
  function playCard(p, card) {
    var hand = st.hands[p];
    hand.splice(hand.indexOf(card), 1);
    var b = st.bazas[st.bazas.length - 1];
    b[p] = card;
    if (p === 'cpu') st.bubble = '';

    if (b.you && b.cpu) {
      b.w = bazaWinner(b);
      var hw = handWinner(st.bazas, st.mano);
      if (hw) { endHand(hw, st.level + 1); return; }
      st.bazas.push({ you: null, cpu: null, w: null });
      st.turn = b.w === 'tie' ? st.mano : b.w;
    } else {
      st.turn = other(p);
    }
    step();
  }

  function fold(p) {
    say(p, 'Me voy al mazo.');
    endHand(other(p), st.level + 1);
  }

  // ---------- Máquina ----------
  function wins() {
    var n = { you: 0, cpu: 0 };
    st.bazas.forEach(function (b) { if (b.w && b.w !== 'tie') n[b.w]++; });
    return n;
  }

  // Qué tan buena es la mano de la máquina para el truco.
  function strength() {
    var n = wins();
    var s = n.cpu * 1.0 - n.you * 0.7;
    st.hands.cpu.forEach(function (c) {
      var r = rank(c);
      s += r >= 11 ? 0.7 : r >= 9 ? 0.45 : r >= 8 ? 0.3 : r >= 5 ? 0.12 : 0.03;
    });
    return s;
  }

  // Con tu carta ya en la mesa: ¿la máquina tiene la mano ganada ('cpu') o perdida ('you')?
  function sure(who) {
    var b = st.bazas[st.bazas.length - 1];
    if (!b.you || b.cpu) return false;
    var results = st.hands.cpu.map(function (c) {
      var sim = st.bazas.slice(0, -1).concat([{ you: b.you, cpu: c, w: bazaWinner({ you: b.you, cpu: c }) }]);
      return handWinner(sim, st.mano);
    });
    return who === 'cpu'
      ? results.some(function (r) { return r === 'cpu'; })
      : results.every(function (r) { return r === 'you'; });
  }

  function chooseCard() {
    var cards = st.hands.cpu.slice().sort(function (a, b) { return rank(a) - rank(b); });
    var b = st.bazas[st.bazas.length - 1];
    if (b.you) {
      var target = rank(b.you);
      var better = cards.filter(function (c) { return rank(c) > target; });
      if (better.length) return better[0];
      var same = cards.filter(function (c) { return rank(c) === target; });
      return same.length ? same[0] : cards[0];
    }
    var top = cards[cards.length - 1];
    // En la primera baza se guarda las cartas más bravas.
    if (st.bazas.length === 1 && rank(top) >= 12 && cards.length > 1) return cards[cards.length - 2];
    return top;
  }

  function cpuAct() {
    if (actor() !== 'cpu') return;
    var p = st.pending;
    var e = envidoOf(st.orig.cpu);

    if (p && p.type === 'envido') {
      var chain = st.env.chain;
      var total = chainSum(chain);
      var need = chain.indexOf('F') !== -1 ? 30 : total >= 5 ? 29 : total === 4 ? 28 : total === 3 ? 27 : 25;
      if (e >= 31 && envidoAllowed('R') && Math.random() < 0.6) { callEnvido('cpu', 'R'); return; }
      respondEnvido('cpu', e >= need || Math.random() < 0.07);
      return;
    }

    if (p && p.type === 'truco') {
      if (canEnvido('cpu') && e >= 27) { callEnvido('cpu', e >= 31 ? 'R' : 'E'); return; }
      var s = strength(), L = p.level, won = sure('cpu');
      if (sure('you')) { respondTruco('cpu', false); return; }
      if (L < 3 && (won || s >= [1.45, 1.75][L - 1])) { callTruco('cpu'); return; }
      respondTruco('cpu', won || s >= [0.6, 1.0, 1.3][L - 1] || Math.random() < 0.12);
      return;
    }

    if (canEnvido('cpu') && ((e >= 27 && Math.random() < 0.85) || Math.random() < 0.05)) {
      callEnvido('cpu', e >= 30 ? 'R' : 'E');
      return;
    }
    if (canTruco('cpu')) {
      var st2 = strength();
      var bluff = st.level === 0 && Math.random() < 0.05;
      if (sure('cpu') || bluff || (st2 >= [1.0, 1.45, 1.75][st.level] && Math.random() < 0.7)) {
        callTruco('cpu');
        return;
      }
    }
    playCard('cpu', chooseCard());
  }

  // ---------- Dibujo ----------
  function cardEl(c, tag) {
    var b = document.createElement(tag);
    if (tag === 'button') b.type = 'button';
    b.className = 'carta';
    b.innerHTML = B.cardSvg(c.v, c.suit);
    b.dataset.id = id(c);
    b.setAttribute('aria-label', name(c));
    return b;
  }

  function placeholder() {
    var d = document.createElement('div');
    d.className = 'carta vacia';
    return d;
  }

  function button(label, act, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (cls || 'btn-ghost');
    b.textContent = label;
    b.dataset.act = act;
    return b;
  }

  function render() {
    var who = actor();
    el.you.textContent = st.scores.you;
    el.cpu.textContent = st.scores.cpu;
    el.goal.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.goal) === st.goal);
    });

    el.cpuHand.innerHTML = '';
    st.hands.cpu.forEach(function () {
      var d = document.createElement('div');
      d.className = 'carta dorso';
      el.cpuHand.appendChild(d);
    });

    // Mesa: una columna por baza, la máquina arriba y vos abajo.
    el.table.innerHTML = '';
    for (var i = 0; i < 3; i++) {
      var b = st.bazas[i] || {};
      var col = document.createElement('div');
      col.className = 'tj-baza';
      ['cpu', 'you'].forEach(function (p) {
        var c = b[p] ? cardEl(b[p], 'div') : placeholder();
        if (b.w === p) c.classList.add('gana');
        if (b.w && b.w !== 'tie' && b.w !== p) c.classList.add('pierde');
        col.appendChild(c);
      });
      el.table.appendChild(col);
    }

    el.status.hidden = !st.msg;
    el.status.textContent = st.msg;
    el.status.className = 'banner' + (st.kind ? ' ' + st.kind : '');
    el.bubble.textContent = st.bubble;
    el.bubble.classList.toggle('on', !!st.bubble);

    var canPlay = who === 'you' && !st.pending;
    el.hand.innerHTML = '';
    st.hands.you.forEach(function (c) {
      var btn = cardEl(c, 'button');
      btn.disabled = !canPlay;
      if (canPlay) btn.classList.add('pick');
      el.hand.appendChild(btn);
    });

    var hint = 'Tenés ' + envidoOf(st.orig.you) + ' de envido · ' + (st.mano === 'you' ? 'Sos mano' : 'Es mano la máquina');
    if (st.level) hint += ' · Se juega ' + TRUCO_NAMES[st.level - 1].toLowerCase();
    el.hint.textContent = hint;

    // Botones según lo que se puede hacer ahora.
    el.actions.innerHTML = '';
    function envidoButtons(open) {
      ['E', 'R', 'F'].forEach(function (k) {
        if (open || envidoAllowed(k)) el.actions.appendChild(button(ENVIDO_NAMES[k], 'env:' + k));
      });
    }
    if (st.phase === 'end') {
      el.actions.appendChild(button('Siguiente mano', 'next', 'btn-primary'));
    } else if (st.phase === 'over') {
      el.actions.appendChild(button('Nueva partida', 'new', 'btn-primary'));
    } else if (who === 'you' && st.pending) {
      el.actions.appendChild(button('Quiero', 'quiero', 'btn-cut'));
      el.actions.appendChild(button('No quiero', 'noquiero'));
      if (st.pending.type === 'envido') {
        envidoButtons(false);
      } else {
        if (st.pending.level < 3) el.actions.appendChild(button(TRUCO_NAMES[st.pending.level], 'truco', 'btn-primary'));
        if (canEnvido('you')) envidoButtons(true);
      }
    } else if (who === 'you') {
      if (canEnvido('you')) envidoButtons(true);
      if (canTruco('you')) el.actions.appendChild(button(TRUCO_NAMES[st.level], 'truco', 'btn-primary'));
      el.actions.appendChild(button('Me voy al mazo', 'mazo'));
    }
  }

  // ---------- Acciones del jugador ----------
  el.hand.addEventListener('click', function (ev) {
    var b = ev.target.closest('button.carta');
    if (!b || b.disabled || actor() !== 'you' || st.pending) return;
    var card = st.hands.you.filter(function (c) { return id(c) === b.dataset.id; })[0];
    if (card) playCard('you', card);
  });

  el.actions.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var act = b.dataset.act;
    if (act === 'next') { deal(); return; }
    if (act === 'new') { newGame(); return; }
    if (actor() !== 'you') return;
    var pend = st.pending;

    if (act === 'quiero' || act === 'noquiero') {
      if (!pend) return;
      if (pend.type === 'envido') respondEnvido('you', act === 'quiero');
      else respondTruco('you', act === 'quiero');
    } else if (act.indexOf('env:') === 0) {
      var kind = act.slice(4);
      if (pend && pend.type === 'envido' ? envidoAllowed(kind) : canEnvido('you')) callEnvido('you', kind);
    } else if (act === 'truco') {
      if (pend ? (pend.type === 'truco' && pend.level < 3) : canTruco('you')) callTruco('you');
    } else if (act === 'mazo') {
      if (!pend) fold('you');
    }
  });

  el.goal.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-goal]');
    if (b && Number(b.dataset.goal) !== st.goal) newGame(Number(b.dataset.goal));
  });
  document.getElementById('tj-new').addEventListener('click', function () { newGame(); });

  newGame(15);

  // Para probar desde la consola.
  window.Playroom.truco = {
    state: function () { return st; },
    rank: rank, envidoOf: envidoOf, handWinner: handWinner
  };
})();
