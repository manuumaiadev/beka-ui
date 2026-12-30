

var BekaWidgets = (function () {
  'use strict';
  var CHAVE = 'bk_widgets';
  var CHAVE_POS = 'bk_widgets_pos';
  var NOMES = { agenda: 'Agenda', noticias: 'Notícias', spotify: 'Spotify', hora: 'Hora', data: 'Data', clima: 'Clima', log: 'Log da Beka' };

  var OPCIONAIS = ['log'];
  var CHAVE_ON = 'bk_widgets_on';

  var CABECALHO = { hora: '.cam-clock', data: '#cd', clima: '#ambWeather' };

  var ONDE_X = { hora: '.cam-clock', data: '.cam-clock-block', clima: '#ambWeather' };
  var CARDS = { agenda: 'homeAgendaCard', noticias: 'homeNewsCard', spotify: 'ambPlayer' };
  var VAO = 170;
  var editando = false;

  function tirados() {
    try {
      var l = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      return Array.isArray(l) ? l.filter(function (id) { return NOMES[id]; }) : [];
    } catch (e) { return []; }
  }
  function ligados() {
    try { var l = JSON.parse(localStorage.getItem(CHAVE_ON) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function visivel(id) { return OPCIONAIS.indexOf(id) !== -1 ? ligados().indexOf(id) !== -1 : tirados().indexOf(id) === -1; }
  function mostrar(id, sim) {
    if (!NOMES[id]) return;
    if (OPCIONAIS.indexOf(id) !== -1) {
      var on = ligados().filter(function (x) { return x !== id; });
      if (sim) on.push(id);
      try { localStorage.setItem(CHAVE_ON, JSON.stringify(on)); } catch (e) {}
      if (typeof BekaLog !== 'undefined') BekaLog.aplicar();
      return;
    }
    var l = tirados().filter(function (x) { return x !== id; });
    if (!sim) l.push(id);
    try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {}
  }

  function botaoTirar(id) {
    if (!editando) return '';
    return '<button type="button" class="wg-tirar" data-acao="bekaWidget" data-args=\'["' + id + '",false]\' data-parar ' +
      'title="Tirar ' + NOMES[id] + '" aria-label="Tirar o widget ' + NOMES[id] + '">×</button>';
  }

  function cartaoAgenda(comTirar) {
    return '<div class="sp-widget sp-widget-click" id="homeAgendaCard" title="Abrir a agenda">' +
      (comTirar ? botaoTirar('agenda') : '') +
      '<div id="spAgendaSnippet"></div>' +
    '</div>';
  }

  function barra() {
    var dots = (typeof AreaBoard !== 'undefined' && AreaBoard.DOTS9) || '⠿';
    var rotulo = editando ? 'Concluir edição dos widgets' : 'Editar widgets (arrastar, tirar e adicionar)';
    var quadro = '';
    if (editando) {

      quadro = '<div class="sp-widget wg-quadro"><div class="ab-add-sub">Widgets da tela</div><div class="wg-lista">' + Object.keys(NOMES).map(function (id) {
        var on = visivel(id);
        return '<button type="button" class="wg-linha" role="checkbox" aria-checked="' + on + '" data-acao="bekaWidget" data-args=\'["' + id + '",' + !on + ']\'>' +
          '<span class="wg-caixa">' + (on ? '✓' : '') + '</span>' + NOMES[id] + '</button>';
      }).join('') + '</div></div>';
    }
    return '<div class="wg-barra"><button type="button" class="ab-edit-btn' + (editando ? ' on' : '') + '" data-acao="bekaWidgetsEditar" ' +
      'title="' + rotulo + '" aria-label="' + rotulo + '" aria-pressed="' + editando + '">' + dots + '</button>' + quadro + '</div>';
  }
  function editar(on) {
    editando = typeof on === 'boolean' ? on : !editando;
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('bk-wg-editar', editando); spotify();
      if (typeof BekaEspaco !== 'undefined') setTimeout(BekaEspaco.reorganizar, 80);
    }
  }

  function limitar(x, y, w, h, W, H) {
    var meio = W / 2;
    if (x + w / 2 < meio) x = Math.max(8, Math.min(x, meio - VAO - w));
    else x = Math.min(W - w - 8, Math.max(x, meio + VAO));
    return { x: x, y: Math.max(40, Math.min(y, H - h - 90)) };
  }
  function posicoes() {
    try {
      var p = JSON.parse(localStorage.getItem(CHAVE_POS) || '{}');
      return p && typeof p === 'object' ? p : {};
    } catch (e) { return {}; }
  }
  function colocar(card, x, y) {
    card.classList.add('wg-solto');
    var p = limitar(x, y, card.offsetWidth, card.offsetHeight, window.innerWidth, window.innerHeight);

    card.style.setProperty('left', p.x + 'px', 'important');
    card.style.setProperty('top', p.y + 'px', 'important');
    return p;
  }
  function guardar(id, p) {
    var salvas = posicoes();
    salvas[id] = { x: p.x / window.innerWidth, y: p.y / window.innerHeight };
    try { localStorage.setItem(CHAVE_POS, JSON.stringify(salvas)); } catch (e) {}
  }

  function mover(id, dx, dy) {
    var card = document.getElementById(CARDS[id]);
    if (!card || !visivel(id)) return { ok: false, motivo: 'sumiu' };
    var r = card.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    var p = limitar(r.left + dx, r.top + dy, w, h, window.innerWidth, window.innerHeight);
    if (Math.abs(p.x - r.left) < 1 && Math.abs(p.y - r.top) < 1) return { ok: false, motivo: 'limite' };
    var bate = Object.keys(CARDS).some(function (k) {
      var o = k !== id && visivel(k) && document.getElementById(CARDS[k]);
      if (!o || !o.offsetWidth) return false;
      var q = o.getBoundingClientRect();
      return p.x < q.right && p.x + w > q.left && p.y < q.bottom && p.y + h > q.top;
    });
    if (bate) return { ok: false, motivo: 'sobreposto' };
    colocar(card, p.x, p.y);
    guardar(id, p);
    return { ok: true, x: Math.round(100 * p.x / window.innerWidth), y: Math.round(100 * p.y / window.innerHeight) };
  }

  function aoCanto(id, canto) {
    var card = document.getElementById(CARDS[id]);
    if (!card || !visivel(id)) return { ok: false, motivo: 'sumiu' };
    var r = card.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    var x = /esquerda/.test(canto) ? 8 : W - card.offsetWidth - 8, y = /cima/.test(canto) ? 40 : H - card.offsetHeight - 90;
    return mover(id, x - r.left, y - r.top);
  }

  function spotify() {
    var player = document.getElementById(CARDS.spotify);
    document.body.classList.toggle('bk-sem-spotify', !visivel('spotify'));
    cabecalho();
    if (!player) return;
    var x = player.querySelector('.wg-tirar');
    if (x) x.remove();
    if (editando) player.insertAdjacentHTML('beforeend', botaoTirar('spotify'));
  }

  function cabecalho() {
    Object.keys(CABECALHO).forEach(function (id) {
      document.body.classList.toggle('bk-sem-' + id, !visivel(id));
      var velho = document.querySelector('.wg-tirar-cab[data-wg="' + id + '"]');
      if (velho) velho.remove();
      var onde = document.querySelector(ONDE_X[id]);
      if (onde && editando && visivel(id)) {
        onde.insertAdjacentHTML('beforeend', botaoTirar(id).replace('class="wg-tirar"', 'class="wg-tirar wg-tirar-cab" data-wg="' + id + '"'));
      }
    });
  }

  function aplicar() {
    spotify();
    var salvas = posicoes();
    Object.keys(CARDS).forEach(function (id) {
      var card = document.getElementById(CARDS[id]), p = salvas[id];
      if (card && typeof BekaEspaco !== 'undefined') BekaEspaco.aplicarTamanho(card);
      if (card && p && isFinite(p.x) && isFinite(p.y)) colocar(card, p.x * window.innerWidth, p.y * window.innerHeight);
    });
  }

  function ligar() {
    var arrasto = null, engole = false;
    function cardDe(t) { return t && t.closest ? t.closest('#homeDayCards > .sp-widget, #ambPlayer') : null; }
    document.addEventListener('pointerdown', function (e) {
      var card = cardDe(e.target);
      if (!card || e.button || e.target.closest('button, a, input, textarea, select')) return;
      if (typeof BekaEspaco !== 'undefined' && BekaEspaco.zonaBorda(card, e)) return;
      var r = card.getBoundingClientRect();
      arrasto = { card: card, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moveu: false, pos: null };
      if (editando) e.preventDefault();
    });
    document.addEventListener('pointermove', function (e) {
      if (!arrasto) return;
      if (!arrasto.moveu && Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) < 5) return;
      arrasto.moveu = true;
      arrasto.pos = colocar(arrasto.card, e.clientX - arrasto.dx, e.clientY - arrasto.dy);
      e.preventDefault();
    });
    document.addEventListener('pointerup', function () {
      if (arrasto && arrasto.pos) {
        guardar(Object.keys(CARDS).filter(function (k) { return CARDS[k] === arrasto.card.id; })[0], arrasto.pos);
        engole = true; setTimeout(function () { engole = false; }, 60);
      }
      arrasto = null;
    });
    document.addEventListener('click', function (e) {

      if ((engole && !e.target.closest('button')) || (editando && cardDe(e.target) && !e.target.closest('.wg-tirar'))) { e.stopPropagation(); e.preventDefault(); engole = false; }
    }, true);
    window.addEventListener('resize', aplicar);
  }
  if (typeof document !== 'undefined') ligar();

  if (typeof BekaTela !== 'undefined') BekaTela.registrar('home', function () {
    if ((window._bekaCurrentView || 'pessoal') !== 'pessoal') return [];
    return Object.keys(NOMES).filter(visivel).map(function (id) {
      var el = document.querySelector(CARDS[id] ? '#' + CARDS[id] : CABECALHO[id]);
      return el && { id: id, titulo: NOMES[id], el: el };
    }).filter(Boolean);
  });

  return { visivel: visivel, mostrar: mostrar, tirados: tirados, botaoTirar: botaoTirar, cartaoAgenda: cartaoAgenda, barra: barra,
           editar: editar, editando: function () { return editando; }, nomes: NOMES, limitar: limitar, mover: mover, aoCanto: aoCanto, movivel: function (id) { return !!CARDS[id]; }, aplicar: aplicar, cabecalho: cabecalho };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaWidgets;
