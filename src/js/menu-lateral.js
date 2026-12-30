

var BekaMenuLateral = (function () {
  'use strict';
  var I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ITENS = [
    { n: 1, view: 'inicio',     nome: 'Início',        cor: '#60A5FA', icone: I('<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>') },
    { n: 2, view: 'saude',      nome: 'Monitoramento', cor: '#34D399', icone: I('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>') },
    { n: 3, view: 'trabalho',   nome: 'Trabalho',      cor: '#F59E0B', icone: I('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/>') },
    { n: 4, view: 'social',     nome: 'Comunicação',   cor: '#22D3EE', icone: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>') },
    { n: 5, view: 'financeiro', nome: 'Financeiro',    cor: '#FACC15', icone: I('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>') },
    { n: 6, view: 'projetos',   nome: 'Projetos',      cor: '#F87171', icone: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>') }
  ];

  var DESCS = { inicio: 'Visão geral do dia', saude: 'Sua saúde', trabalho: 'Seu perfil profissional e a empresa', social: 'Suas mensagens e e-mails',
    financeiro: 'Suas contas e transações', projetos: 'Seus projetos e tarefas' };
  function cabecalho(view) {
    var it = ITENS.filter(function (x) { return x.view === view; })[0];
    return it ? '<div class="sec-cab" style="--c:' + it.cor + '"><b>0' + it.n + ' ' + it.nome + '</b><span>' + DESCS[view] + '</span></div>' : '';
  }
  var ZONA = 1 / 3, ABRE_MS = 100, FECHA_MS = 250, CHAVE_FIXO = 'bk_menu_fixo';

  function html() {
    return '<div class="ml-linha" aria-hidden="true"></div>' +
      '<nav class="ml" id="menuLateral" aria-label="Seções"><div class="ml-painel">' +
      ITENS.map(function (it, i) {
        return '<button type="button" class="ml-item" id="hr-' + it.view + '" style="--c:' + it.cor + ';--i:' + i + '" aria-label="' + it.nome + ' (' + it.n + ')"' +
          Acoes.html('goView', [it.view]) + '>' + it.icone + '<span class="ml-nome">' + it.nome + '</span></button>';
      }).join('') + '</div></nav>';
  }

  function viewDaTecla(key, alvo, mods) {
    if (mods && (mods.ctrlKey || mods.altKey || mods.metaKey)) return null;
    var t = alvo && alvo.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || (alvo && alvo.isContentEditable)) return null;
    var it = ITENS.filter(function (x) { return String(x.n) === key; })[0];
    return it ? it.view : null;
  }

  function naZona(x, larg) { return x >= 0 && x <= (larg || window.innerWidth) * ZONA; }

  var _fixo = false, _aberto = false, _timer = 0;
  function ler() { try { return localStorage.getItem(CHAVE_FIXO) === 'on'; } catch (e) { return false; } }
  function aplicar() {
    var abre = _fixo || _aberto;
    if (typeof document !== 'undefined' && document.body) { document.body.classList.toggle('ml-aberto', abre); document.body.classList.toggle('ml-fixo', _fixo); }
  }
  function quer(abrir) {
    clearTimeout(_timer);
    if (abrir === _aberto) return;
    _timer = setTimeout(function () { _aberto = abrir; aplicar(); }, abrir ? ABRE_MS : FECHA_MS);
  }
  function fixar(on) {
    _fixo = typeof on === 'boolean' ? on : !_fixo;
    try { localStorage.setItem(CHAVE_FIXO, _fixo ? 'on' : 'off'); } catch (e) {}
    aplicar();
    return _fixo;
  }
  function ativo(view) {
    if (typeof document === 'undefined') return;
    Array.prototype.forEach.call(document.querySelectorAll('.ml-item'), function (b) { b.classList.toggle('ml-ativo', b.id === 'hr-' + view); });
  }

  function montar() {
    if (document.getElementById('menuLateral')) return;
    document.body.insertAdjacentHTML('beforeend', html());
    _fixo = ler(); aplicar();
    ativo(window._bekaCurrentView || 'pessoal');
    var painel = document.querySelector('.ml-painel');
    document.addEventListener('mousemove', function (e) {
      quer(naZona(e.clientX) || !!(painel && painel.matches(':hover')));
    }, { passive: true });
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) quer(false); }, { passive: true });
    document.getElementById('menuLateral').addEventListener('focusin', function () { clearTimeout(_timer); _aberto = true; aplicar(); });
    document.getElementById('menuLateral').addEventListener('focusout', function () { quer(false); });
    document.addEventListener('keydown', function (e) {
      if (e.altKey && e.code === 'KeyM') { e.preventDefault(); fixar(); return; }
      var v = viewDaTecla(e.key, e.target, e);
      if (v && typeof window.goView === 'function') { e.preventDefault(); window.goView(v); }
    });
  }
  if (typeof document !== 'undefined' && document.body !== undefined) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  }

  return { ITENS: ITENS, cabecalho: cabecalho, ZONA: ZONA, ABRE_MS: ABRE_MS, FECHA_MS: FECHA_MS, html: html, viewDaTecla: viewDaTecla, naZona: naZona, fixar: fixar, ativo: ativo, montar: montar };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaMenuLateral;
