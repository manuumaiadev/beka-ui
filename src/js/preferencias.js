

var BekaPreferencias = (function () {
  'use strict';
  function sa(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  var NEGACAO = /\b(nao|nunca|jamais|nenhum|nenhuma|odeia|detesta|chega de|para de|parar de|deixa de|deixar de|desliga\w*|desativ\w*|evit\w*|dispens\w*|cansou)\b/;
  var COMUNS = /^(quer|gosta|prefere|nada|para|pela|pelo|pelas|pelos|como|mais|menos|muito|isso|essa|esse|esta|este|tudo|todo|toda|quando|sobre|sempre|manu|beka|receber|usar|ficar|fazer)$/;
  function negativa(t) { return NEGACAO.test(sa(t)); }
  function palavras(t) {
    return sa(t).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 4 && !COMUNS.test(w) && !NEGACAO.test(w); });
  }
  function emComum(a, b) {
    var pb = palavras(b);
    return palavras(a).filter(function (w) { return pb.indexOf(w) !== -1; }).length;
  }

  function avaliar(novo, existentes) {
    var neg = negativa(novo), achou = null;
    (existentes || []).forEach(function (e) {
      if (achou) return;
      var txt = String(e || '').replace(/\s*\(\d{2}\/\d{2}\/\d{4}\)\s*$/, '');
      var minimo = Math.min(2, palavras(novo).length, palavras(txt).length);
      if (minimo >= 1 && emComum(novo, txt) >= minimo && negativa(txt) !== neg) achou = txt;
    });
    if (achou) return { motivo: 'contradiz', existente: achou };
    if (neg) return { motivo: 'negacao', existente: '' };
    return null;
  }
  return { avaliar: avaliar, negativa: negativa };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaPreferencias;
