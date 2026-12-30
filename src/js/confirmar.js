

(function (g) {
  'use strict';
  var aberta = null;

  function bekaConfirmar(texto, opcoes) {
    opcoes = opcoes || {};
    var doc = g.document;
    if (!doc || !doc.body) return Promise.resolve(typeof g.confirm === 'function' ? g.confirm(String(texto || '')) : false);
    if (aberta) aberta(false);
    return new Promise(function (resolve) {
      var partes = String(texto || '').split(/\n\s*\n/), titulo = partes.shift() || '', corpo = partes.join('\n\n');
      var anterior = doc.activeElement;
      var ov = doc.createElement('div'); ov.className = 'bk-conf-ov';
      var box = doc.createElement('div'); box.className = 'bk-conf'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
      var h = doc.createElement('div'); h.className = 'bk-conf-titulo'; h.id = 'bkConfTitulo'; h.textContent = titulo; box.setAttribute('aria-labelledby', 'bkConfTitulo');
      box.appendChild(h);
      if (corpo) { var p = doc.createElement('div'); p.className = 'bk-conf-corpo'; p.textContent = corpo; box.appendChild(p); }
      var bt = doc.createElement('div'); bt.className = 'bk-conf-botoes';
      var nao = doc.createElement('button'); nao.type = 'button'; nao.className = 'kb-btn-sm bk-conf-nao'; nao.textContent = opcoes.cancelar || 'Cancelar';
      var sim = doc.createElement('button'); sim.type = 'button'; sim.className = 'kb-btn-sm bk-conf-sim' + (opcoes.perigo ? ' kb-btn-red' : ''); sim.textContent = opcoes.ok || 'Confirmar';
      bt.appendChild(nao); bt.appendChild(sim); box.appendChild(bt); ov.appendChild(box);

      var fechado = false;
      function fechar(v) {
        if (fechado) return; fechado = true; aberta = null;
        doc.removeEventListener('keydown', tecla, true);
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        try { if (anterior && anterior.focus) anterior.focus(); } catch (e) {}
        resolve(v);
      }
      function tecla(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(false); }
        else if (e.key === 'Enter' && doc.activeElement !== nao) { e.preventDefault(); e.stopPropagation(); fechar(true); }
        else if (e.key === 'Tab') {
          var alvo = e.shiftKey ? (doc.activeElement === nao ? sim : nao) : (doc.activeElement === sim ? nao : sim);
          e.preventDefault(); alvo.focus();
        }
      }
      nao.addEventListener('click', function () { fechar(false); });
      sim.addEventListener('click', function () { fechar(true); });
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) fechar(false); });
      doc.addEventListener('keydown', tecla, true);
      aberta = fechar;
      doc.body.appendChild(ov);
      (opcoes.perigo ? nao : sim).focus();
    });
  }

  g.bekaConfirmar = bekaConfirmar;
  if (typeof module !== 'undefined' && module.exports) module.exports = bekaConfirmar;
})(typeof window !== 'undefined' ? window : globalThis);
