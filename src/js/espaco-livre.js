

var BekaEspaco = (function () {
  'use strict';
  var FOLGA = 12;
  var TOPO = 48;
  var BASE = 90;
  var MEIA_ESFERA = 190;
  var OCUPADOS = '.bk-flutuante, #homeDayCards > .sp-widget, #ambPlayer, .wg-quadro, #chatCol.open';
  var BLOQUEIOS = '.wg-quadro, #chatCol.open';
  var CHAVE_POS = 'bk_pos_flutuantes';
  var CHAVE_TAM = 'bk_tam_flutuantes';
  var REDIMENSIONAVEIS = '.bk-flutuante, #homeDayCards > .sp-widget, #ambPlayer';
  var BORDA = 8;

  var MINIMOS = { kbColunaJanela: [280, 160], ccPermWidget: [320, 190], ccMissaoWidget: [340, 210], ccVivo: [260, 110], bekaLog: [220, 90], homeAgendaCard: [240, 120], homeNewsCard: [240, 120], ambPlayer: [200, 60] };

  function bate(a, b, f) { return a.x < b.x + b.w + f && a.x + a.w + f > b.x && a.y < b.y + b.h + f && a.y + a.h + f > b.y; }
  function area(a, b) {
    var dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), dy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return dx > 0 && dy > 0 ? dx * dy : 0;
  }

  function achar(w, h, W, H, ocupados, zona, pref) {
    var minX = 8, maxX = Math.max(minX, W - w - 8), minY = TOPO, maxY = Math.max(minY, H - h - BASE);
    pref = pref || { x: maxX, y: minY };
    var melhor = null;
    for (var y = minY; y <= maxY + 0.5; y += 12) {
      for (var x = minX; x <= maxX + 0.5; x += 12) {
        var r = { x: x, y: y, w: w, h: h };
        var naZona = zona ? area(r, zona) : 0;
        var cobre = 0;
        ocupados.forEach(function (o) { if (bate(r, o, FOLGA)) cobre += Math.max(1, area(r, o)); });

        var custo = naZona * 1000 + cobre * 10 + Math.hypot(x - pref.x, y - pref.y) / 1e6;
        if (!melhor || custo < melhor.custo) melhor = { x: x, y: y, custo: custo };
      }
    }
    return { x: Math.round(melhor.x), y: Math.round(melhor.y), livre: melhor.custo < 1 };
  }

  function retangulo(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  function zonaDaEsfera() {
    var W = window.innerWidth, H = window.innerHeight, cx = W / 2, cy = H / 2;
    var amb = document.getElementById('beka-orb-ambient'), r = amb && amb.getBoundingClientRect();
    if (r && r.width) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    return { x: cx - MEIA_ESFERA, y: cy - MEIA_ESFERA, w: MEIA_ESFERA * 2, h: MEIA_ESFERA * 2 };
  }
  function ocupadosSem(el, seletor) {
    return [].slice.call(document.querySelectorAll(seletor || OCUPADOS)).filter(function (o) {
      return o !== el && !o.hidden && o.offsetWidth > 0 && o.offsetHeight > 0 && getComputedStyle(o).visibility !== 'hidden';
    }).map(retangulo);
  }
  function salvos() { try { var p = JSON.parse(localStorage.getItem(CHAVE_POS) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; } }
  function guardar(id, x, y) {
    if (!id) return;
    var p = salvos(); p[id] = { x: x / window.innerWidth, y: y / window.innerHeight };
    try { localStorage.setItem(CHAVE_POS, JSON.stringify(p)); } catch (e) {}
  }
  function noJanela(x, y, w, h) {
    return { x: Math.round(Math.max(0, Math.min(x, window.innerWidth - w))), y: Math.round(Math.max(0, Math.min(y, window.innerHeight - h))) };
  }
  function por(el, x, y) {
    el.style.setProperty('left', x + 'px', 'important');
    el.style.setProperty('top', y + 'px', 'important');

    el.style.setProperty('right', 'auto', 'important');
    el.style.setProperty('bottom', 'auto', 'important');
  }

  function tamanho(w, h, min, x, y, W, H) {
    return { w: Math.round(Math.max(min[0], Math.min(w, W - x - 8))), h: Math.round(Math.max(min[1], Math.min(h, H - y - 8))) };
  }
  function minimoDe(el) { return MINIMOS[el.id] || [200, 80]; }
  function tamanhos() { try { var p = JSON.parse(localStorage.getItem(CHAVE_TAM) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; } }
  function guardarTam(id, w, h) {
    if (!id) return;
    var p = tamanhos(); p[id] = { w: w, h: h };
    try { localStorage.setItem(CHAVE_TAM, JSON.stringify(p)); } catch (e) {}
  }
  function pxTam(el, w, h) {
    el.style.setProperty('width', w + 'px', 'important');
    el.style.setProperty('height', h + 'px', 'important');
    el.style.setProperty('max-width', 'none', 'important');
    el.style.setProperty('max-height', 'none', 'important');
    el.dataset.tam = '1';
  }

  function aplicarTamanho(el) {
    var t = el && el.id && tamanhos()[el.id];
    if (!t || !isFinite(t.w) || !isFinite(t.h)) return false;
    var q = tamanho(t.w, t.h, minimoDe(el), 0, 0, window.innerWidth, window.innerHeight);
    pxTam(el, q.w, q.h);
    return true;
  }

  function zonaBorda(el, e) {
    var r = el.getBoundingClientRect();
    var d = e.clientX >= r.right - BORDA && e.clientX <= r.right + 2, b = e.clientY >= r.bottom - BORDA && e.clientY <= r.bottom + 2;
    var dentro = e.clientX >= r.left && e.clientY >= r.top && e.clientX <= r.right + 2 && e.clientY <= r.bottom + 2;
    return !dentro ? '' : d && b ? 'se' : d ? 'e' : b ? 's' : '';
  }

  function colocar(el, pref) {
    if (!el || !el.offsetWidth) return null;
    el.classList.add('bk-flutuante');
    if (pref) el._pref = pref; else pref = el._pref;
    aplicarTamanho(el);
    var w = el.offsetWidth, h = el.offsetHeight, s = el.id && salvos()[el.id];
    if (s && isFinite(s.x) && isFinite(s.y)) {

      var q = noJanela(s.x * window.innerWidth, s.y * window.innerHeight, w, h), r = { x: q.x, y: q.y, w: w, h: h };
      if (!ocupadosSem(el, BLOQUEIOS).some(function (o) { return bate(r, o, 0); })) { por(el, q.x, q.y); el.dataset.livre = '1'; return { x: q.x, y: q.y, livre: true }; }
    }
    var p = achar(w, h, window.innerWidth, window.innerHeight, ocupadosSem(el), zonaDaEsfera(), pref);
    por(el, p.x, p.y);
    el.dataset.livre = '1';
    return p;
  }

  var FOLGA_ESFERA = 40;
  function perto(el, lado, dist, esquecer) {
    if (!el || !el.offsetWidth) return null;
    var z = zonaDaEsfera(), d = Math.max(0, Math.min(+dist || 0, 600)), w = el.offsetWidth, h = el.offsetHeight;
    if (esquecer && el.id) { var p = salvos(); delete p[el.id]; try { localStorage.setItem(CHAVE_POS, JSON.stringify(p)); } catch (e) {} }
    return colocar(el, { x: lado === 'esquerda' ? z.x - FOLGA_ESFERA - d - w : z.x + z.w + FOLGA_ESFERA + d, y: z.y + z.h / 2 - h / 2 });
  }

  function chatEl() { return document.getElementById('chatCol'); }
  function naHome() { return document.body.getAttribute('data-view') === 'pessoal' && !document.body.classList.contains('cv-open'); }

  function ajustarChat() {
    var c = chatEl();
    if (!c) return;
    var s = salvos().chatCol;
    if (naHome() && s && isFinite(s.x) && isFinite(s.y)) {
      var q = noJanela(s.x * window.innerWidth, s.y * window.innerHeight, c.offsetWidth, c.offsetHeight);
      por(c, q.x, q.y); c.dataset.arrastado = '1';
    } else if (c.dataset.arrastado) {
      ['left', 'top', 'right', 'bottom'].forEach(function (p) { c.style.removeProperty(p); });
      delete c.dataset.arrastado;
    }
  }
  function esquecerChat() {
    var p = salvos(); delete p.chatCol;
    try { localStorage.setItem(CHAVE_POS, JSON.stringify(p)); } catch (e) {}
    ajustarChat(); reorganizar();
  }

  function fugirDaEsfera(c, pos) {
    var r = { x: pos.x, y: pos.y, w: c.offsetWidth, h: c.offsetHeight }, z = zonaDaEsfera();
    return area(r, z) > 0 ? achar(r.w, r.h, window.innerWidth, window.innerHeight, [], z, pos) : pos;
  }

  function moverChat(dx, dy, canto) {
    var c = chatEl(), W = window.innerWidth, H = window.innerHeight;
    if (!c || !naHome()) return { ok: false, motivo: 'fora_da_home' };
    if (!c.classList.contains('open')) return { ok: false, motivo: 'fechado' };
    var r = c.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight;
    var x = r.left + dx, y = r.top + dy;
    if (canto) { x = /esquerda/.test(canto) ? 8 : W - w - 8; y = /cima/.test(canto) ? TOPO : H - h - BASE; }
    var p = noJanela(x, y, w, h), z = zonaDaEsfera();
    if (area({ x: p.x, y: p.y, w: w, h: h }, z) > 0) {
      if (!canto) return { ok: false, motivo: 'esfera' };
      p = fugirDaEsfera(c, p);
    }
    if (Math.abs(p.x - r.left) < 1 && Math.abs(p.y - r.top) < 1) return { ok: false, motivo: 'limite' };
    por(c, p.x, p.y); c.dataset.arrastado = '1';
    guardar('chatCol', p.x, p.y);
    reorganizar();
    return { ok: true, x: Math.round(100 * p.x / W), y: Math.round(100 * p.y / H) };
  }

  function ligarArrasto() {
    var a = null, engole = false;
    var t = null, ultimo = null;
    document.addEventListener('pointerdown', function (e) {
      var alca = e.target && e.target.closest && e.target.closest('#chatArrastar');
      if (alca && !e.button) {
        var c = alca.closest('#chatCol'), rc = c.getBoundingClientRect();
        a = { el: c, dx: e.clientX - rc.left, dy: e.clientY - rc.top, x0: e.clientX, y0: e.clientY, moveu: false, pos: null, chat: true };
        e.preventDefault();
        return;
      }
      var el = e.target && e.target.closest && e.target.closest(REDIMENSIONAVEIS);
      if (!el || e.button) return;
      var zona = zonaBorda(el, e);
      if (zona && el.id) {
        var rr = el.getBoundingClientRect();
        t = { el: el, zona: zona, w0: rr.width, h0: rr.height, x0: e.clientX, y0: e.clientY, x: rr.left, y: rr.top, q: null };
        e.preventDefault();
        return;
      }
      if (!el.classList.contains('bk-flutuante') || e.target.closest('button, a, input, textarea, select, summary, [contenteditable]')) return;
      var r = el.getBoundingClientRect();
      a = { el: el, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moveu: false, pos: null };
    });
    document.addEventListener('pointermove', function (e) {
      if (t) {
        var q = tamanho(t.zona.indexOf('e') !== -1 ? t.w0 + e.clientX - t.x0 : t.w0, t.zona.indexOf('s') !== -1 ? t.h0 + e.clientY - t.y0 : t.h0,
          minimoDe(t.el), t.x, t.y, window.innerWidth, window.innerHeight);
        t.q = q; pxTam(t.el, q.w, q.h);
        e.preventDefault();
        return;
      }
      if (!a) {
        var sobre = e.target && e.target.closest && e.target.closest(REDIMENSIONAVEIS);
        if (ultimo && ultimo !== sobre) ultimo.removeAttribute('data-borda');
        if (sobre && sobre.id) { var z = zonaBorda(sobre, e); if (z) sobre.setAttribute('data-borda', z); else sobre.removeAttribute('data-borda'); }
        ultimo = sobre;
        return;
      }
      if (!a.moveu && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 5) return;
      a.moveu = true;
      a.pos = noJanela(e.clientX - a.dx, e.clientY - a.dy, a.el.offsetWidth, a.el.offsetHeight);
      por(a.el, a.pos.x, a.pos.y);
      e.preventDefault();
    });
    document.addEventListener('pointerup', function () {
      if (t) {
        if (t.q) { guardarTam(t.el.id, t.q.w, t.q.h); engole = true; setTimeout(function () { engole = false; }, 60); }
        t = null; return;
      }
      if (a && a.moveu && a.pos) {
        if (a.chat) { var f = fugirDaEsfera(a.el, a.pos); por(a.el, f.x, f.y); a.el.dataset.arrastado = '1'; a.pos = f; }
        guardar(a.el.id, a.pos.x, a.pos.y); engole = true; setTimeout(function () { engole = false; }, 60);
        if (a.chat) reorganizar();
      }
      a = null;
    });
    document.addEventListener('dblclick', function (e) { if (e.target && e.target.closest && e.target.closest('#chatArrastar')) esquecerChat(); });
    document.addEventListener('click', function (e) { if (engole && !e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); engole = false; } }, true);
  }

  function reorganizar() {
    ajustarChat();
    [].slice.call(document.querySelectorAll('.bk-flutuante')).forEach(function (el) { if (!el.hidden) colocar(el); });
  }

  function colocarSemLugar() {
    [].slice.call(document.querySelectorAll('.bk-flutuante')).forEach(function (el) {
      if (!el.hidden && el.offsetWidth && !el.style.getPropertyValue('left')) colocar(el);
    });
  }
  var _esperar = null;
  function reorganizarDepois() { clearTimeout(_esperar); _esperar = setTimeout(reorganizar, 520); }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', reorganizar);
    ligarArrasto();

    if (typeof MutationObserver !== 'undefined' && document.body) {
      var _volta = null;
      new MutationObserver(function () { ajustarChat(); clearTimeout(_volta); _volta = setTimeout(colocarSemLugar, 150); })
        .observe(document.body, { attributes: true, attributeFilter: ['data-view', 'class'] });
    }
    var chat = document.getElementById('chatCol');
    if (chat && typeof MutationObserver !== 'undefined') new MutationObserver(function () { ajustarChat(); reorganizarDepois(); }).observe(chat, { attributes: true, attributeFilter: ['class'] });
  }

  return { achar: achar, colocar: colocar, perto: perto, reorganizar: reorganizar, reorganizarDepois: reorganizarDepois, colocarSemLugar: colocarSemLugar, guardar: guardar, aplicarTamanho: aplicarTamanho, zonaBorda: zonaBorda, tamanho: tamanho, guardarTam: guardarTam, zonaDaEsfera: zonaDaEsfera, ajustarChat: ajustarChat, moverChat: moverChat, esquecerChat: esquecerChat, MEIA_ESFERA: MEIA_ESFERA };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaEspaco;
