

var BekaOferta = (function () {
  'use strict';

  var ESPERA_MS = 10000;
  var VALIDADE_MS = 3 * 60000;
  var CORTE_PELA_VOZ_MS = 4000;

  function norm(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var SIM = /^(sim|s|quero|quero sim|quero ver|pode|pode sim|pode ser|pode abrir|pode mostrar|pode ler|claro|com certeza|bora|vamos|manda|manda ver|manda sim|le|le sim|aham|uhum|ok|okay|isso|isso mesmo|por favor|gostaria|se tiver|tem sim|quero sim por favor)\b/;
  var NAO = /^(nao|n|nao quero|nao obrigad[oa]|obrigad[oa]|agora nao|por hoje nao|hoje nao|deixa|deixa pra la|deixa assim|depois|mais tarde|nao precisa|nao agora|chega|ta bom assim|so isso)\b/;

  var SIM_SO = /^(?:abre|abre sim|abre ai|mostra|mostra sim|mostra ai)$/;

  function semNome(t) { return t.replace(/^(?:(?:ei|oi) )?(?:beka|beca|becca) /, '').replace(/ (?:beka|beca|becca)$/, ''); }

  function simOuNao(texto) {
    var t = semNome(norm(texto));
    if (!t || t.split(' ').length > 6) return null;
    if (NAO.test(t)) return 'nao';
    if (SIM.test(t) || SIM_SO.test(t)) return 'sim';
    return null;
  }

  function terminaEmPergunta(texto) {
    var t = String(texto || '').replace(/[\s"'”’)\]\u{1F300}-\u{1FAFF}\u2600-\u27BF]+$/u, '');
    return /\?$/.test(t);
  }

  var _atual = null;

  function oferecer(o) {
    if (!o || typeof o.sim !== 'function') return null;
    _atual = { tipo: String(o.tipo || ''), itens: (o.itens || []).slice(), texto: String(o.texto || ''), origem: String(o.origem || ''),
               em: Date.now(), sim: o.sim, nao: typeof o.nao === 'function' ? o.nao : null, falaPropria: true };
    return _atual;
  }

  function novaFala() {
    if (!_atual) return;
    if (_atual.falaPropria) { _atual.falaPropria = false; return; }
    _atual = null;
  }
  function pendente() { return !!(_atual && Date.now() - _atual.em < VALIDADE_MS); }
  function atual() { return pendente() ? { tipo: _atual.tipo, itens: _atual.itens.slice(), texto: _atual.texto, origem: _atual.origem } : null; }
  function limpar() { _atual = null; }

  function perguntaTerminou() { if (_atual) _atual.em = Date.now(); }

  function cortadaPorEla(motivo, agora) {
    agora = agora || Date.now();
    var vozEm = (typeof window !== 'undefined' && window._bekaCortadaPelaVozEm) || 0;
    return motivo === 'nova_mensagem' || (vozEm && agora - vozEm < CORTE_PELA_VOZ_MS);
  }

  function responder(texto) {
    if (!pendente()) { _atual = null; return false; }
    var r = simOuNao(texto);
    if (!r) { _atual = null; return false; }
    var o = _atual;
    _atual = null;
    if (typeof BekaDiag !== 'undefined') BekaDiag.log('oferta (' + (o.tipo || '?') + ', ' + o.itens.length + ' item(ns)): resposta = ' + r);
    if (r === 'nao') {
      if (o.nao) { try { o.nao(); } catch (e) { console.error('[Beka oferta] não:', e); } }
      else if (typeof speak === 'function') speak('Tudo bem.');
      return true;
    }
    var feito;
    try { feito = o.sim(o.itens.slice()); } catch (e) { console.error('[Beka oferta] sim:', e); feito = false; }
    return feito !== false;
  }

  function abrirEmails(ids, opts) {
    opts = opts || {};
    var w = typeof window !== 'undefined' ? window.abrirWidgetComunicacao : null;
    if (typeof w === 'function') {
      try { return w('gmail', (ids || []).slice()); }
      catch (e) { console.error('[Beka oferta] widget de Comunicação:', e); }
    }
    return typeof opts.reserva === 'function' ? opts.reserva() : false;
  }

  return { ESPERA_MS: ESPERA_MS, VALIDADE_MS: VALIDADE_MS, CORTE_PELA_VOZ_MS: CORTE_PELA_VOZ_MS,
           simOuNao: simOuNao, terminaEmPergunta: terminaEmPergunta, oferecer: oferecer, pendente: pendente, atual: atual,
           limpar: limpar, novaFala: novaFala, perguntaTerminou: perguntaTerminou, cortadaPorEla: cortadaPorEla, responder: responder, abrirEmails: abrirEmails };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BekaOferta;
