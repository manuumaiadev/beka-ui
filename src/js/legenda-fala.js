

var BekaLegenda = (function () {
  'use strict';
  var LETRAS_POR_SEG = 15;
  var MAX_TRECHO = 130;
  var TAG_RE = /\[[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ ,'’\-]{1,39}\](?!\()/g;

  function limpar(t) { return String(t == null ? '' : t).replace(TAG_RE, ' ').replace(/\s+/g, ' ').trim(); }

  function trechos(texto) {
    var out = [], re = /[^.!?…]+(?:[.!?…]+["'”’)\]]*|$)\s*/g, m;
    while ((m = re.exec(texto)) && m[0]) {
      var f = m[0], base = m.index;
      while (f.trim().length > MAX_TRECHO) {
        var corte = -1, i;
        for (i = MAX_TRECHO; i > MAX_TRECHO / 2; i--) if (/[,;:]/.test(f[i - 1]) && f[i] === ' ') { corte = i; break; }
        if (corte < 0) { corte = f.lastIndexOf(' ', MAX_TRECHO); if (corte <= 0) corte = MAX_TRECHO; }
        out.push({ texto: f.slice(0, corte).trim(), ini: base });
        base += corte; f = f.slice(corte);
        var esp = f.length - f.replace(/^\s+/, '').length; base += esp; f = f.slice(esp);
      }
      if (f.trim()) out.push({ texto: f.trim(), ini: base });
    }
    return out;
  }

  function trechoEm(lista, pos) {
    if (!lista.length) return null;
    var i = 0;
    while (i + 1 < lista.length && lista[i + 1].ini <= pos) i++;
    return { texto: lista[i].texto, rel: Math.max(0, pos - lista[i].ini) };
  }

  function doTexto(falado, duracao) {
    var texto = limpar(falado), lista = trechos(texto);
    if (!lista.length) return null;
    return function (t) {
      var d = typeof duracao === 'function' ? duracao() : null;
      var ritmo = d && isFinite(d) && d > 0.5 ? texto.length / d : LETRAS_POR_SEG;
      return trechoEm(lista, Math.max(0, t) * ritmo);
    };
  }

  function daFila(frases, inicioDe) {
    var cache = {};
    return function (t) {
      var lista = frases(), j = -1;
      for (var n = 0; n < lista.length; n++) {
        var T = inicioDe(n);
        if (T != null && t >= T - 0.05) j = n; else break;
      }
      if (j < 0) return null;
      if (!cache[j]) cache[j] = trechos(limpar(lista[j]));
      return trechoEm(cache[j], (t - inicioDe(j)) * LETRAS_POR_SEG);
    };
  }

  var el = null, atual = null;

  function doc() { return typeof document !== 'undefined' ? document : null; }

  function elemento() {
    if (el) return el;
    var d = doc();
    el = d.createElement('div');
    el.id = 'bkFalaLegenda';
    el.className = 'bk-palco-legenda bk-fala-legenda';
    el.setAttribute('aria-hidden', 'true');
    d.body.appendChild(el);
    return el;
  }

  function chatAberto() {
    var d = doc(), col = d && d.getElementById('chatCol');
    if (!col || !col.classList.contains('open')) return false;
    var naHome = !!(d.body && typeof d.body.getAttribute === 'function' && d.body.getAttribute('data-view') === 'pessoal');
    return !(naHome && col.classList.contains('chat-col--ao-lado'));
  }

  function palcoMostrando() {
    var d = doc(), p = d && d.getElementById('bkPalcoLegenda');
    return !!(p && p.classList.contains('ativa'));
  }

  function posicionar() {
    var W = (typeof window !== 'undefined' && window.innerWidth) || 1280;
    var larg = Math.min(720, W - 48);
    el.style.width = larg + 'px';
    el.style.left = Math.round(Math.max(24, (W - larg) / 2)) + 'px';
  }

  function desenhar(texto) {
    el.textContent = '';
    var spans = [], re = /\S+/g, m, d = doc();
    while ((m = re.exec(texto))) {
      var sp = d.createElement('span');
      sp.textContent = m[0] + ' ';
      el.appendChild(sp);
      spans.push({ el: sp, ini: m.index, dita: false });
    }
    return spans;
  }

  function esconder(na_hora) {
    if (!el) return;
    if (na_hora) el.classList.add('bk-sem-transicao');
    el.classList.remove('ativa');
    if (na_hora) setTimeout(function () { if (el) el.classList.remove('bk-sem-transicao'); }, 50);
  }

  function tique() {
    var a = atual;
    if (!a) return;
    if (typeof _vo !== 'undefined' && _vo.seq !== a.seq) { parar(); return; }
    if (chatAberto()) { esconder(false); return; }
    if (palcoMostrando()) { esconder(true); return; }
    var t = typeof bekaFalaTempo === 'function' ? bekaFalaTempo(a.seq) : null;
    if (t == null) return;
    var r = null;
    try { r = a.fonte(t); } catch (e) { r = null; }
    if (!r || !r.texto) return;
    elemento();
    if (r.texto !== a.texto) { a.texto = r.texto; a.spans = desenhar(r.texto); posicionar(); }
    a.spans.forEach(function (sp) { if (!sp.dita && sp.ini <= r.rel) { sp.dita = true; sp.el.classList.add('dita'); } });
    if (!el.classList.contains('ativa')) el.classList.add('ativa');
  }

  function comecar(seq, fonte) {
    parar();
    if (!fonte || !doc()) return;
    atual = { seq: seq, fonte: fonte, timer: setInterval(tique, 80), texto: null, spans: [] };
    tique();
  }

  function parar() {
    if (atual) { clearInterval(atual.timer); atual = null; }
    esconder(false);
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', function () { if (el && atual) posicionar(); });
  }

  return { comecar: comecar, parar: parar, doTexto: doTexto, daFila: daFila, trechos: trechos, limpar: limpar,
           ativa: function () { return !!atual; } };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BekaLegenda;
