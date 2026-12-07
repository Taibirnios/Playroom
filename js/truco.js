// Anotador de truco: fósforos en grupos de 5, malas y buenas, a 15 o a 30.
(function () {
  'use strict';

  var STORAGE_KEY = 'playroom.truco';
  var state = load() || { names: ['Nosotros', 'Ellos'], pts: [0, 0], goal: 30 };
  var history = [];

  var root = document.getElementById('view-truco');
  var teams = root.querySelectorAll('.team');
  var banner = document.getElementById('truco-banner');

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && Array.isArray(s.pts) && Array.isArray(s.names) && (s.goal === 15 || s.goal === 30)) return s;
    } catch (e) { /* sin almacenamiento */ }
    return null;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignorar */ }
  }

  // Los 5 fósforos de un grupo: izquierda, arriba, derecha, abajo y diagonal.
  var STROKES = [
    [10, 48, 10, 10],
    [10, 10, 48, 10],
    [48, 10, 48, 48],
    [48, 48, 10, 48],
    [12, 46, 46, 12]
  ];

  function groupSvg(n) {
    var out = '<svg viewBox="0 0 58 58" aria-hidden="true">';
    STROKES.forEach(function (s, i) {
      var on = i < n;
      out += '<line class="' + (on ? 'match' : 'match-ghost') + '" x1="' + s[0] + '" y1="' + s[1] +
        '" x2="' + s[2] + '" y2="' + s[3] + '"/>';
      if (on) out += '<circle class="match-head" cx="' + s[2] + '" cy="' + s[3] + '" r="3.5"/>';
    });
    return out + '</svg>';
  }

  function matchesHtml(pts) {
    var groups = state.goal / 5;
    var html = '';
    for (var g = 0; g < groups; g++) {
      if (g === 3) html += '<div class="divider"></div>';
      html += groupSvg(Math.max(0, Math.min(5, pts - g * 5)));
    }
    return html;
  }

  function phase(pts) {
    if (state.goal !== 30) return '';
    if (pts < 15) return pts + (pts === 1 ? ' mala' : ' malas');
    var b = pts - 15;
    return b + (b === 1 ? ' buena' : ' buenas');
  }

  function winner() {
    if (state.pts[0] >= state.goal) return 0;
    if (state.pts[1] >= state.goal) return 1;
    return -1;
  }

  function render() {
    var w = winner();
    teams.forEach(function (el, i) {
      var name = el.querySelector('.team-name');
      if (document.activeElement !== name) name.value = state.names[i];
      el.querySelector('.matches').innerHTML = matchesHtml(state.pts[i]);
      el.querySelector('.pts').textContent = state.pts[i];
      el.querySelector('.phase').textContent = phase(state.pts[i]);
      el.classList.toggle('winner', w === i);
      el.querySelectorAll('[data-add]').forEach(function (b) {
        var add = Number(b.dataset.add);
        b.disabled = add > 0 ? w !== -1 : state.pts[i] === 0;
      });
    });
    root.querySelectorAll('#truco-goal button').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.goal) === state.goal);
    });
    banner.hidden = w === -1;
    banner.className = 'banner win';
    if (w !== -1) banner.textContent = '¡Ganó ' + (state.names[w] || 'el equipo ' + (w + 1)) + '!';
    document.getElementById('truco-undo').disabled = history.length === 0;
    save();
  }

  function snapshot() {
    history.push({ pts: state.pts.slice(), goal: state.goal });
    if (history.length > 200) history.shift();
  }

  teams.forEach(function (el, i) {
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-add]');
      if (!b || b.disabled) return;
      snapshot();
      state.pts[i] = Math.max(0, Math.min(state.goal, state.pts[i] + Number(b.dataset.add)));
      render();
    });
    el.querySelector('.team-name').addEventListener('input', function (ev) {
      state.names[i] = ev.target.value;
      render();
    });
  });

  document.getElementById('truco-goal').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-goal]');
    if (!b) return;
    var goal = Number(b.dataset.goal);
    if (goal === state.goal) return;
    snapshot();
    state.goal = goal;
    state.pts = state.pts.map(function (p) { return Math.min(p, goal); });
    render();
  });

  document.getElementById('truco-undo').addEventListener('click', function () {
    var prev = history.pop();
    if (!prev) return;
    state.pts = prev.pts;
    state.goal = prev.goal;
    render();
  });

  document.getElementById('truco-new').addEventListener('click', function () {
    if (state.pts[0] === 0 && state.pts[1] === 0) return;
    snapshot(); // "Deshacer" recupera la partida si se tocó sin querer
    state.pts = [0, 0];
    render();
  });

  render();
})();
