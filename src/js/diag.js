

var BekaDiag = (function () {
  'use strict';
  var K = 'bk_diag';
  function ligado() { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } }
  function log() {
    if (!ligado()) return;
    var a = Array.prototype.slice.call(arguments);
    a.unshift('[Diag]');
    console.info.apply(console, a);
  }

  function id(x) { var s = String(x == null ? '-' : x); return s.length > 28 ? s.slice(0, 28) + '…' : s; }

  window.bekaDiag = function (on) {
    try { if (on === false) localStorage.removeItem(K); else localStorage.setItem(K, '1'); } catch (e) {}
    console.info('[Diag] diagnóstico do modo apresentação ' + (ligado() ? 'LIGADO' : 'desligado') + '.');
    return ligado();
  };

  var t0 = 0;
  window.addEventListener('beka-apresentacao', function (ev) {
    if (!ligado()) return;
    var d = ev.detail || {};
    if (d.fase === 'inicio') { t0 = performance.now(); log('apresentação #' + d.id + ' começou: ' + d.cenas + ' cena(s) [' + (d.tipos || []).join(', ') + ']' + (d.reduzir ? ', movimento reduzido' : '')); }
    else if (d.fase === 'deixa') log('  +' + Math.round(performance.now() - t0) + ' ms → cena ' + (d.deixa && d.deixa.tipo) + ' (alvo ' + id(d.deixa && d.deixa.alvo) + ')');
    else if (d.fase === 'fim') log('  +' + Math.round(performance.now() - t0) + ' ms → fim (' + (d.motivo || '-') + ')');
  });

  return { ligado: ligado, log: log, id: id };
})();
