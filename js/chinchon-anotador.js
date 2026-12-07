// Anotador de chinchón: de 2 a 8 jugadores. Cada jugador tiene su tarjeta con
// el total, una barra hacia los 100 y los puntos de cada mano. Queda afuera
// el que se pasa de 100.
(function () {
  'use strict';

  var STORAGE_KEY = 'playroom.chinchon';
  var LIMIT = 100;
  var MAX_PLAYERS = 8;

  var state = load() || { names: ['Jugador 1', 'Jugador 2'], rounds: [] };

  var listEl = document.getElementById('ca-players');
  var roundEl = document.getElementById('ca-round');
  var bannerEl = document.getElementById('ca-banner');
  var saveBtn = document.getElementById('ca-save');
  var undoBtn = document.getElementById('ca-undo');

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && Array.isArray(s.names) && s.names.length >= 2 && Array.isArray(s.rounds)) return s;
    } catch (e) { /* sin almacenamiento */ }
    return null;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignorar */ }
  }

  function totals() {
    return state.names.map(function (_, i) {
      return state.rounds.reduce(function (sum, r) { return sum + (r[i] || 0); }, 0);
    });
  }

  function label(i) { return state.names[i] || 'Jugador ' + (i + 1); }
  function signed(n) { return n > 0 ? '+' + n : String(n).replace('-', '−'); }

  // Devuelve el índice del ganador, o -1 si la partida sigue.
  function winner(tot) {
    if (!state.rounds.length) return -1;
    var alive = [];
    tot.forEach(function (t, i) { if (t <= LIMIT) alive.push(i); });
    if (alive.length === 1) return alive[0];
    if (alive.length === 0) {
      // Se pasaron todos en la misma mano: gana el que quedó más bajo entre
      // los que seguían en juego antes de esa mano.
      var last = state.rounds[state.rounds.length - 1];
      var best = -1;
      tot.forEach(function (t, i) {
        if (t - (last[i] || 0) > LIMIT) return;
        if (best === -1 || t < tot[best]) best = i;
      });
      return best;
    }
    return -1;
  }

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function render() {
    var tot = totals();
    var win = winner(tot);
    var started = state.rounds.length > 0;

    // El que va ganando es el de menos puntos entre los que siguen en juego.
    var lead = -1;
    if (started && win === -1) {
      tot.forEach(function (t, i) {
        if (t <= LIMIT && (lead === -1 || t < tot[lead])) lead = i;
      });
      if (tot.filter(function (t) { return t === tot[lead]; }).length > 1) lead = -1;
    }

    listEl.innerHTML = '';
    state.names.forEach(function (name, i) {
      var t = tot[i];
      var out = t > LIMIT && win !== i;
      var card = make('div', 'ca-card' + (out ? ' out' : t >= 80 ? ' high' : t >= 50 ? ' mid' : '') + (win === i ? ' winner' : ''));
      card.dataset.i = i;

      var head = make('div', 'ca-head');
      if (win === i) head.appendChild(make('span', 'ca-badge', '🏆'));
      else if (lead === i) head.appendChild(make('span', 'ca-badge', '👑'));
      var nameEl = make('input', 'ca-name');
      nameEl.maxLength = 14;
      nameEl.value = name;
      nameEl.setAttribute('aria-label', 'Nombre del jugador ' + (i + 1));
      head.appendChild(nameEl);
      if (!started && state.names.length > 2) {
        var del = make('button', 'ca-del', '✕');
        del.type = 'button';
        del.setAttribute('aria-label', 'Quitar a ' + label(i));
        head.appendChild(del);
      }
      card.appendChild(head);

      var total = make('div', 'ca-total', String(t).replace('-', '−'));
      total.appendChild(make('small', '', '/ ' + LIMIT));
      card.appendChild(total);

      var bar = make('div', 'ca-bar');
      var fill = make('i');
      fill.style.width = Math.max(0, Math.min(100, t / LIMIT * 100)) + '%';
      bar.appendChild(fill);
      card.appendChild(bar);

      card.appendChild(make('div', 'ca-left',
        out ? 'Afuera' : (win === i ? 'Ganó la partida' : 'Le quedan ' + (LIMIT - t))));

      var chips = make('div', 'ca-chips');
      state.rounds.forEach(function (r, n) {
        var v = r[i];
        if (v === null || v === undefined) return;
        chips.appendChild(make('span', (v < 0 ? 'neg' : '') + (n === state.rounds.length - 1 ? ' last' : ''), signed(v)));
      });
      card.appendChild(chips);

      if (!out && win === -1) { // todavía juega
        var entry = make('div', 'ca-entry');
        var pts = make('input', 'ca-pts');
        pts.type = 'number';
        pts.inputMode = 'numeric';
        pts.placeholder = 'Pts';
        pts.setAttribute('aria-label', 'Puntos de esta mano para ' + label(i));
        entry.appendChild(pts);
        var minus = make('button', 'btn btn-ghost ca-m10', '−10');
        minus.type = 'button';
        minus.title = 'Cortó sin cartas sueltas';
        entry.appendChild(minus);
        card.appendChild(entry);
      }
      listEl.appendChild(card);
    });

    if (!started && state.names.length < MAX_PLAYERS) {
      var add = make('button', 'ca-add', '+ Agregar jugador');
      add.type = 'button';
      listEl.appendChild(add);
    }

    roundEl.textContent = win !== -1 ? 'Partida terminada' : 'Mano ' + (state.rounds.length + 1);
    saveBtn.textContent = 'Anotar mano ' + (state.rounds.length + 1);
    saveBtn.hidden = win !== -1;
    undoBtn.disabled = !started;

    bannerEl.hidden = win === -1;
    bannerEl.className = 'banner win';
    if (win !== -1) bannerEl.textContent = '¡Ganó ' + label(win) + ' con ' + tot[win] + ' puntos!';
    save();
  }

  function note(text) {
    bannerEl.hidden = false;
    bannerEl.className = 'banner';
    bannerEl.textContent = text;
  }

  function saveRound() {
    var tot = totals();
    if (winner(tot) !== -1) return;
    var any = false;
    var round = state.names.map(function (_, i) {
      if (tot[i] > LIMIT) return null; // ya estaba afuera
      var el = listEl.querySelector('.ca-card[data-i="' + i + '"] .ca-pts');
      var v = Math.round(Number(el.value));
      if (el.value !== '' && !isNaN(v)) { any = true; return v; }
      return 0;
    });
    if (!any) { note('Cargá los puntos de la mano antes de anotar.'); return; }
    state.rounds.push(round);
    render();
    if (winner(totals()) !== -1) window.Playroom.celebrate();
  }

  listEl.addEventListener('input', function (ev) {
    var card = ev.target.closest('.ca-card');
    if (!card) return;
    if (ev.target.classList.contains('ca-name')) {
      state.names[Number(card.dataset.i)] = ev.target.value;
      save();
    } else if (ev.target.classList.contains('ca-pts')) {
      card.querySelector('.ca-m10').classList.toggle('on', ev.target.value === '-10');
    }
  });

  listEl.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target.classList.contains('ca-pts')) saveRound();
  });

  listEl.addEventListener('click', function (ev) {
    if (ev.target.classList.contains('ca-add')) {
      state.names.push('Jugador ' + (state.names.length + 1));
      render();
      return;
    }
    var card = ev.target.closest('.ca-card');
    if (!card) return;
    if (ev.target.classList.contains('ca-m10')) {
      var pts = card.querySelector('.ca-pts');
      var on = pts.value === '-10';
      pts.value = on ? '' : -10;
      ev.target.classList.toggle('on', !on);
    } else if (ev.target.classList.contains('ca-del')) {
      state.names.splice(Number(card.dataset.i), 1);
      render();
    }
  });

  saveBtn.addEventListener('click', saveRound);

  undoBtn.addEventListener('click', function () {
    state.rounds.pop();
    render();
  });

  document.getElementById('ca-new').addEventListener('click', function () {
    state.rounds = [];
    render();
  });

  render();
})();
