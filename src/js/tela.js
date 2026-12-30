

var BekaTela = (function () {
  'use strict';
  var MAX_RESUMO = 320, MAX_TOTAL = 3000;
  var grupos = {};

  function registrar(nome, listar) { grupos[nome] = listar; }
  function cortar(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function texto(el) {
    var partes = [];
    (function andar(no) {
      if (no.nodeType === 3) { var t = no.nodeValue.trim(); if (t) partes.push(t); return; }
      if (no.nodeType !== 1 || /^(BUTTON|SVG|SCRIPT|STYLE|INPUT|TEXTAREA|SELECT)$/i.test(no.nodeName)) return;
      if (no.style && no.style.display === 'none') return;
      Array.prototype.forEach.call(no.childNodes, andar);
    })(el);
    return partes.join(' · ');
  }
  function titulo(el, padrao) {
    var h = el.querySelector('.sp-widget-hd, .sp-hd, h2, h3, h4, [class*="title"]');
    return cortar((h && texto(h)) || padrao, 60);
  }

  function desenhado(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }
  function naJanela(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  }

  function itens() {
    var lista = [];
    Object.keys(grupos).forEach(function (g) {
      try { lista = lista.concat(grupos[g]() || []); } catch (e) { console.warn('[BekaTela] ' + g, e); }
    });
    return lista.filter(function (i) { return i && i.el && api.desenhado(i.el); });
  }
  function visiveis() { return itens().filter(function (i) { return api.naJanela(i.el); }); }

  function ler(base, lista) {
    var out = Object.assign({}, base), cabe = MAX_TOTAL - JSON.stringify(out).length;
    out.widgets = [];
    (lista || visiveis()).some(function (i) {
      var w = { id: i.id, titulo: cortar(i.titulo, 60) };
      var r = '';
      try { r = cortar(i.resumo ? i.resumo() : texto(i.el), MAX_RESUMO); } catch (e) {}
      if (r) w.resumo = r;
      cabe -= JSON.stringify(w).length + 1;
      if (cabe < 0) { out.cortado = true; return true; }
      out.widgets.push(w);
      return false;
    });
    return out;
  }

  var api = { registrar: registrar, itens: itens, visiveis: visiveis, ler: ler, texto: texto, titulo: titulo, cortar: cortar,
              desenhado: desenhado, naJanela: naJanela, MAX_RESUMO: MAX_RESUMO, MAX_TOTAL: MAX_TOTAL };
  return api;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaTela;
