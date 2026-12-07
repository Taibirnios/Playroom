// Tatetí: de a dos o contra la máquina (fácil = al azar, difícil = minimax).
(function () {
  'use strict';

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  var MARK = { X: '✕', O: '◯' };

  var boardEl = document.getElementById('ttt-board');
  var statusEl = document.getElementById('ttt-status');
  var modeEl = document.getElementById('ttt-mode');

  var mode = '2p';
  var board, turn, over, timer;
  var starter = 'X';
  var score = { X: 0, O: 0, D: 0 };

  function winLine(b) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return l;
    }
    return null;
  }

  function empty(b) {
    var out = [];
    b.forEach(function (v, i) { if (!v) out.push(i); });
    return out;
  }

  // La máquina siempre es O.
  function minimax(b, player, depth) {
    var l = winLine(b);
    if (l) return { score: b[l[0]] === 'O' ? 10 - depth : depth - 10 };
    var free = empty(b);
    if (!free.length) return { score: 0 };
    var best = null;
    free.forEach(function (i) {
      b[i] = player;
      var s = minimax(b, player === 'O' ? 'X' : 'O', depth + 1).score;
      b[i] = null;
      if (!best || (player === 'O' ? s > best.score : s < best.score)) best = { score: s, move: i };
    });
    return best;
  }

  function machineMove() {
    var free = empty(board);
    var move;
    if (mode === 'easy') move = free[Math.floor(Math.random() * free.length)];
    else if (free.length === 9) move = [0, 2, 4, 6, 8][Math.floor(Math.random() * 5)];
    else move = minimax(board.slice(), 'O', 0).move;
    play(move);
  }

  function isMachineTurn() { return mode !== '2p' && turn === 'O' && !over; }

  function play(i) {
    if (over || board[i]) return;
    board[i] = turn;
    var l = winLine(board);
    if (l) {
      over = true; score[turn]++;
      // Festejo: gana cualquiera en 2 jugadores, o vos contra la máquina.
      if (mode === '2p' || turn === 'X') window.Playroom.celebrate();
    } else if (!empty(board).length) {
      over = true; score.D++;
    } else {
      turn = turn === 'X' ? 'O' : 'X';
    }
    render(l);
    if (isMachineTurn()) timer = setTimeout(machineMove, 400);
  }

  function who(mark) {
    if (mode === '2p') return MARK[mark];
    return mark === 'X' ? 'vos' : 'la máquina';
  }

  function render(line) {
    line = line || winLine(board);
    boardEl.innerHTML = '';
    board.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ttt-cell' + (v ? ' ' + v.toLowerCase() : '') + (line && line.indexOf(i) !== -1 ? ' win' : '');
      b.textContent = v ? MARK[v] : '';
      b.dataset.i = i;
      b.disabled = !!v || over || isMachineTurn();
      b.setAttribute('aria-label', 'Casilla ' + (i + 1) + (v ? ': ' + v : ''));
      boardEl.appendChild(b);
    });

    statusEl.className = 'banner';
    if (line) {
      statusEl.classList.add(mode !== '2p' && turn === 'O' ? 'bad' : 'win');
      statusEl.textContent = mode === '2p' ? '¡Ganó ' + MARK[turn] + '!' : (turn === 'X' ? '¡Ganaste!' : 'Ganó la máquina.');
    } else if (over) {
      statusEl.textContent = 'Empate.';
    } else {
      statusEl.textContent = mode === '2p' ? 'Juega ' + MARK[turn] : (turn === 'X' ? 'Te toca a vos (✕)' : 'Piensa la máquina…');
    }

    document.getElementById('ttt-sx').textContent = score.X;
    document.getElementById('ttt-so').textContent = score.O;
    document.getElementById('ttt-sd').textContent = score.D;
    modeEl.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === mode); });
  }

  function newRound() {
    clearTimeout(timer);
    board = [null, null, null, null, null, null, null, null, null];
    turn = starter;
    over = false;
    render();
    if (isMachineTurn()) timer = setTimeout(machineMove, 400);
  }

  boardEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('.ttt-cell');
    if (!b || b.disabled) return;
    play(Number(b.dataset.i));
  });

  document.getElementById('ttt-again').addEventListener('click', function () {
    starter = starter === 'X' ? 'O' : 'X'; // se alterna quién arranca
    newRound();
  });

  document.getElementById('ttt-zero').addEventListener('click', function () {
    score = { X: 0, O: 0, D: 0 };
    starter = 'X';
    newRound();
  });

  modeEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-mode]');
    if (!b || b.dataset.mode === mode) return;
    mode = b.dataset.mode;
    score = { X: 0, O: 0, D: 0 };
    starter = 'X';
    newRound();
  });

  newRound();
})();
