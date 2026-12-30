

var BekaSom = (function () {
  'use strict';
  var CHAVE = 'bk_som', VOLUME = 0.05, ctx = null, saida = null;
  function ligado() { try { return localStorage.getItem(CHAVE) !== 'off'; } catch (e) { return true; } }
  function tocar() {
    if (!ligado()) return false;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx) { ctx = new AC(); saida = (typeof BekaSaidaSom !== 'undefined' && BekaSaidaSom.saidaDe(ctx)) || ctx.destination; }
      if (ctx.state === 'suspended') ctx.resume();
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(990, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(VOLUME, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(saida || ctx.destination);
      o.start(t); o.stop(t + 0.18);
      return true;
    } catch (e) { return false; }
  }

  function acao(tipo, r) {
    if (tipo === 'leitura' || !r || !r.ok || r.precisa_confirmacao || r.ja_estava) return false;
    return tocar();
  }
  return { tocar: tocar, acao: acao, ligado: ligado };
})();
window.bekaSetSom = function (on) {
  try { localStorage.setItem('bk_som', on ? 'on' : 'off'); } catch (e) {}
  if (on) BekaSom.tocar();
};
if (typeof Acoes !== 'undefined') Acoes.permitir('bekaSetSom');
