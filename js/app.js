// Navegación entre pantallas por hash (#/truco, #/truco/jugar, #/24, ...).
(function () {
  'use strict';

  var routes = {
    '': { view: 'view-home', title: '' },
    'truco': { view: 'view-truco-menu', title: 'Truco' },
    'truco/jugar': { view: 'view-truco-juego', title: 'Truco contra la máquina' },
    'truco/anotador': { view: 'view-truco', title: 'Anotador de truco' },
    'truco/reglas': { view: 'view-truco-reglas', title: 'Reglas del truco' },
    '24': { view: 'view-24', title: 'Juego del 24' },
    'tateti': { view: 'view-tateti', title: 'Tatetí' },
    'chinchon': { view: 'view-chinchon-menu', title: 'Chinchón' },
    'chinchon/jugar': { view: 'view-chinchon', title: 'Chinchón contra la máquina' },
    'chinchon/anotador': { view: 'view-chinchon-anotador', title: 'Anotador de chinchón' },
    'chinchon/reglas': { view: 'view-chinchon-reglas', title: 'Reglas del chinchón' }
  };

  function show() {
    var key = location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
    if (!routes[key]) key = '';
    var route = routes[key];
    document.querySelectorAll('.view').forEach(function (v) {
      v.hidden = v.id !== route.view;
    });

    // El botón de volver lleva al menú del juego, o al inicio.
    var parent = key.indexOf('/') === -1 ? '' : key.split('/')[0];
    var back = document.querySelector('.topbar .back');
    back.href = '#/' + parent;
    back.textContent = '‹ ' + (parent ? routes[parent].title : 'Playroom');

    document.getElementById('topbar').hidden = route.view === 'view-home';
    document.getElementById('topbar-title').textContent = route.title;
    document.title = route.title ? route.title + ' · Playroom' : 'Playroom';
    window.scrollTo(0, 0);
  }

  // Lluvia de papelitos para festejar una victoria.
  var COLORS = ['#ffc94d', '#3ddc97', '#5cc8ff', '#ff6b6b', '#c58bff', '#ffffff'];
  function celebrate() {
    var old = document.querySelector('.confetti');
    if (old) old.remove();
    var box = document.createElement('div');
    box.className = 'confetti';
    for (var i = 0; i < 90; i++) {
      var p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = COLORS[i % COLORS.length];
      p.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
      p.style.animationDelay = (Math.random() * 0.5) + 's';
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--rot', (Math.random() * 1080 - 540) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 4000);
  }
  window.Playroom = window.Playroom || {};
  window.Playroom.celebrate = celebrate;

  window.addEventListener('hashchange', show);
  show();
})();
