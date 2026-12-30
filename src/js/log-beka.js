

var BekaLog = (function () {
  'use strict';
  var MAX = 60;
  var linhas = [];
  var seq = 0;

  function corta(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function hora(ts) { var d = new Date(ts); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
  function ligado() { return typeof BekaWidgets !== 'undefined' && BekaWidgets.visivel('log'); }

  function registrar(texto, o) {
    o = o || {};
    var l = { id: ++seq, texto: corta(texto, 140), chave: o.chave || '', feito: !!o.feito, erro: !!o.erro, ts: Date.now() };
    linhas.push(l);
    if (linhas.length > MAX) linhas.shift();
    desenhar();
    return l.id;
  }
  function resolver(chave, campo) {
    for (var i = linhas.length - 1; i >= 0; i--) {
      var l = linhas[i];
      if (l.chave === chave && !l.feito && !l.erro) { l[campo] = true; desenhar(); return true; }
    }
    return false;
  }
  function concluir(chave) { return !!chave && resolver(chave, 'feito'); }
  function falhar(chave) { return !!chave && resolver(chave, 'erro'); }

  function deSelo(nome, s) {
    if (!s) return;
    var t = String(s.txt || '').replace(/^(⏳|✓|✗)\s*/, '');
    if (s.cls === 'wait') registrar(t, { chave: nome });
    else if (s.cls === 'err') { if (!falhar(nome)) registrar(t, { erro: true }); }
    else if (!concluir(nome)) registrar(t, { feito: true });
  }

  function janela() {
    var w = document.getElementById('bekaLog');
    if (w || !document.body) return w;
    w = document.createElement('div');
    w.id = 'bekaLog'; w.className = 'bk-log bk-flutuante'; w.hidden = true;
    w.setAttribute('role', 'log'); w.setAttribute('aria-live', 'off'); w.setAttribute('aria-label', 'Log da Beka');
    document.body.appendChild(w);
    return w;
  }
  function desenhar() {
    if (typeof document === 'undefined') return;
    var w = janela();
    if (!w) return;
    if (!ligado()) { w.hidden = true; return; }
    var ja = !w.hidden;

    var velho = w.querySelector('.bk-log-corpo');
    var noFim = !velho || velho.scrollHeight - velho.scrollTop - velho.clientHeight < 40, y = velho ? velho.scrollTop : 0;
    w.textContent = '';
    var hd = document.createElement('div'); hd.className = 'bk-log-hd'; hd.textContent = 'Log da Beka'; w.appendChild(hd);
    var corpo = document.createElement('div'); corpo.className = 'bk-log-corpo';
    if (!linhas.length) { var v = document.createElement('div'); v.className = 'bk-log-linha bk-log-vazio'; v.textContent = 'Nada por enquanto.'; corpo.appendChild(v); }
    linhas.forEach(function (l) {
      var d = document.createElement('div');
      d.className = 'bk-log-linha' + (l.feito ? ' bk-log-feito' : '') + (l.erro ? ' bk-log-erro' : '');
      var h = document.createElement('span'); h.className = 'bk-log-hora'; h.textContent = hora(l.ts);
      var t = document.createElement('span'); t.className = 'bk-log-txt'; t.textContent = l.texto;
      d.appendChild(h); d.appendChild(t);
      if (l.feito || l.erro) { var c = document.createElement('span'); c.className = 'bk-log-check'; c.textContent = l.erro ? '✗' : '✓'; d.appendChild(c); }
      corpo.appendChild(d);
    });
    w.appendChild(corpo);
    w.hidden = false;
    corpo.scrollTop = (noFim || !ja) ? corpo.scrollHeight : y;
    if (!ja && typeof BekaEspaco !== 'undefined') BekaEspaco.colocar(w, { x: 16, y: window.innerHeight });
  }
  function aplicar() { desenhar(); }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar); else aplicar();
  }
  return { registrar: registrar, concluir: concluir, falhar: falhar, deSelo: deSelo, aplicar: aplicar, linhas: function () { return linhas.slice(); } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaLog;
