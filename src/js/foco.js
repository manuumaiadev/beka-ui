

var BekaFoco = (function () {
  'use strict';
  var anel = null, alvo = null, raf = 0, timer = 0;

  function reduzir() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function visivel(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }
  function acompanhar() {
    raf = 0;
    if (!anel || !alvo || !alvo.isConnected) { soltar(); return; }
    var r = alvo.getBoundingClientRect(), p = 3;
    anel.style.left = (r.left - p) + 'px'; anel.style.top = (r.top - p) + 'px';
    anel.style.width = (r.width + p * 2) + 'px'; anel.style.height = (r.height + p * 2) + 'px';
    raf = requestAnimationFrame(acompanhar);
  }
  function soltar() {
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = 0; timer = 0;
    if (alvo) alvo.classList.remove('bk-foco-alvo', 'bk-foco-expandido');
    if (anel) anel.remove();
    anel = null; alvo = null;
  }
  function focar(el, opts) {
    opts = opts || {};
    if (!visivel(el)) return false;
    soltar();
    alvo = el;
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduzir() ? 'auto' : 'smooth' }); } catch (e) {}
    el.classList.add('bk-foco-alvo');
    if (opts.expandir) el.classList.add('bk-foco-expandido');
    anel = document.createElement('div');
    anel.className = 'bk-foco-anel' + (reduzir() ? ' bk-foco-parado' : '');
    anel.setAttribute('aria-hidden', 'true');
    var raio = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 10;
    anel.style.borderRadius = (raio + 3) + 'px';
    document.body.appendChild(anel);
    acompanhar();
    timer = setTimeout(soltar, opts.ms || 7000);
    return true;
  }

  function cardDoQuadro(id) {
    if (!id) return null;
    var attr = '.kb-card[data-card-id="' + (window.CSS && CSS.escape ? CSS.escape(String(id)) : String(id)) + '"]';
    var sel = '#kbBoard ' + attr;

    var el = document.querySelector('#kbColunaBody ' + attr);
    if (!visivel(el)) el = document.querySelector(sel);
    if (!el && typeof _kbMostrarCard === 'function' && _kbMostrarCard(id)) el = document.querySelector(sel);
    return visivel(el) ? el : null;
  }

  function naTela(el) {
    if (!visivel(el) || (el.closest && el.closest('.bk-palco'))) return false;
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  }
  function focarWidget(nome) {
    var n = String(nome || '').replace(/"/g, '');
    if (!n) return false;
    var el = document.querySelector('.ab-card[data-ab="' + n + '"]');
    if (!naTela(el) && n === 'agenda') el = document.getElementById('homeAgendaCard');
    if (!naTela(el) && n === 'horario') el = document.querySelector('.wk-wrap > :first-child');
    return naTela(el) ? focar(el) : false;
  }

  function focarCena(cena) {
    if (!cena || !cena.dados) return false;
    if (cena.tipo === 'card_projeto') return focar(cardDoQuadro(cena.dados.id), { expandir: true });

    if (typeof BekaComunicacao !== 'undefined' && cena.tipo === 'comunicacao_lista') { BekaComunicacao.abrirLista(cena.dados.conta); return true; }
    if (typeof BekaComunicacao !== 'undefined' && cena.tipo === 'comunicacao_email') { BekaComunicacao.mostrarEmail(cena.dados); return true; }
    return false;
  }

  return { focar: focar, soltar: soltar, focarCena: focarCena, focarWidget: focarWidget };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaFoco;

(function () {
  if (typeof window === 'undefined' || !window.CSS || !CSS.supports) return;
  var refracao = CSS.supports('backdrop-filter', 'url(#bk-vidro)') || CSS.supports('-webkit-backdrop-filter', 'url(#bk-vidro)');
  var menos = false;
  try { menos = !!(window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches); } catch (e) {}
  var caminho = menos ? 'vidro simples (o Windows pede menos transparência)' : refracao ? 'vidro com refração' : 'vidro transparente sem refração (o navegador não aceitou o filtro)';
  console.info('[Beka vidro] ' + caminho + (document.getElementById('bk-vidro') ? '' : ' — filtro #bk-vidro não encontrado no index.html'));
  if (document.body) document.body.dataset.vidro = menos ? 'simples' : refracao ? 'refracao' : 'transparente';
})();
