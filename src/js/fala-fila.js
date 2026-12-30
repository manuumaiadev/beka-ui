

var BekaFrases = (function () {
  'use strict';
  var ABREV = /^(sr|sra|srta|dr|dra|prof|profa|av|r|sto|sta|etc|ex|obs|aprox|máx|mín|nº|n|pág|pag|tel|vs|cia|ltda|jr|art|cap|p)$/i;

  function aberto(t) {
    if (((t.match(/```|~~~/g) || []).length) % 2) return true;
    return (t.match(/<(MEMORY|ACTION)>/gi) || []).length > (t.match(/<\/(MEMORY|ACTION)>/gi) || []).length;
  }

  function cortar(buf) {
    var frases = [], ini = 0, m;
    var re = /\n|[.!?…]+["'”’)\]]*(?=\s)/g;
    while ((m = re.exec(buf))) {
      var fim = m.index + m[0].length;
      if (m[0] !== '\n') {
        var depois = /^\s*(\S)/.exec(buf.slice(fim));
        if (!depois) break;
        if (/\p{Ll}/u.test(depois[1])) continue;
        var linha = buf.slice(buf.lastIndexOf('\n', m.index) + 1, fim);
        if (/^\s*\[registro do app/.test(linha)) continue;
        if (m[0] === '.') {
          if (/^\s*\d{1,3}\.$/.test(linha)) continue;
          var palavra = (/([\p{L}º]+)\.$/u.exec(linha) || [])[1];
          if (palavra && (palavra.length === 1 || ABREV.test(palavra))) continue;
        }
      }
      var trecho = buf.slice(ini, fim);
      if (aberto(trecho)) continue;
      if (trecho.trim()) frases.push(trecho.trim());
      ini = fim;
    }
    return { frases: frases, resto: buf.slice(ini) };
  }

  return { cortar: cortar };
})();

function bekaFalaEmFila(sinc) {
  var FRASES_ADIANTADAS = 2;
  var buf = '', itens = [], fechada = false, acordar = null, promessa = null, seq = 0, ditas = [], erro = null;
  var pendente = false, cortadaAntes = false;
  var ultimo = null, ep = null, sinal = null, nPostas = 0, nLidas = 0, inicios = [], faladas = [];

  var calou = false, corte = -1, sobra = [], fracao = 1;
  function fimDoBuffer() { var a = typeof _vo !== "undefined" && _vo.audio; return a && a.buffered && a.buffered.length ? a.buffered.end(a.buffered.length - 1) : 0; }

  function morta() { return !!erro || cortadaAntes || (!!promessa && !pendente && seq !== _vo.seq); }
  function avisar() { if (acordar) { var a = acordar; acordar = null; a(); } }

  function pedir(item) {
    if (!item.res) {
      var ac = new AbortController();
      if (sinal.aborted) ac.abort(); else sinal.addEventListener('abort', function () { ac.abort(); }, { once: true });
      item.ac = ac; item.t0 = Date.now();
      item.res = fetch(ep.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Beka-Token': ep.token },
        body: JSON.stringify({ text: item.texto }), signal: ac.signal });
      item.res.then(function () { item.tPronto = Date.now(); }, function () {});
    }
    return item.res;
  }

  function adiantar() {
    if (!ep || sinal.aborted) return;
    for (var i = 0; i < FRASES_ADIANTADAS && i < itens.length; i++) pedir(itens[i]);
  }
  function descartarAdiantadas() { itens.forEach(function (i) { if (i.ac) i.ac.abort(); }); }

  function registrar(r) {
    if (typeof window !== 'undefined') { var l = window._bekaFalaLog = window._bekaFalaLog || []; l.push(r); if (l.length > 100) l.shift(); }
    if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) {
      BekaDiag.log('fala · frase ' + r.n + ' (' + r.chars + ' letras) · pedido→áudio ' + r.pedidoMs + ' ms' +
        (r.n ? ' · pedida ' + r.adiantadaMs + ' ms antes da vez · fila esperou ' + r.esperaMs + ' ms · folga ' + (r.folgaMs == null ? 'n/d' : r.folgaMs + ' ms') +
               (r.buracoMs ? ' · BURACO ~' + r.buracoMs + ' ms' : ' · sem buraco') : ''));
    }
  }

  function tocandoAgora() { var a = typeof _vo !== 'undefined' && _vo.audio; return a && isFinite(a.currentTime) ? a.currentTime : null; }

  async function proxima() {
    while (!itens.length) {
      if (fechada) return null;
      await new Promise(function (ok) { acordar = ok; });
    }
    var item = itens.shift(), res;
    ultimo = item;
    try { res = await pedir(item); } catch (e) { res = null; }
    if (!res || !res.ok) {
      if (sinal.aborted) return null;
      await new Promise(function (ok) { setTimeout(ok, 700); });
      item.res = null; item.tPronto = 0;
      res = await pedir(item);
    }
    adiantar();
    return res;
  }

  async function corpo(endpoint, signal) {
    ep = endpoint; sinal = signal;
    var res = await proxima();
    if (!res || !res.ok) { descartarAdiantadas(); return res; }
    registrar({ n: 0, chars: ultimo.texto.length, pedidoMs: (ultimo.tPronto || Date.now()) - ultimo.t0 });
    var leitor = res.body.getReader();
    inicios[nLidas++] = 0;
    return new Response(new ReadableStream({
      pull: async function (saida) {
        try {
          for (;;) {
            var r = await leitor.read();
            if (!r.done) { saida.enqueue(r.value); return; }
            var vez = Date.now(), pos = tocandoAgora();
            var prox = await proxima();
            if (!prox) { descartarAdiantadas(); saida.close(); return; }
            var espera = Date.now() - vez;
            if (!prox.ok) {
              descartarAdiantadas();
              var j = await prox.json().catch(function () { return {}; });
              throw new Error('voz: HTTP ' + prox.status);
            }
            leitor = prox.body.getReader();

            await new Promise(function (ok) { setTimeout(ok, 40); });
            inicios[nLidas++] = fimDoBuffer();

            var folga = pos == null ? null : Math.max(0, Math.round((inicios[nLidas - 1] - pos) * 1000));
            registrar({ n: nLidas - 1, chars: ultimo.texto.length, pedidoMs: (ultimo.tPronto || Date.now()) - ultimo.t0, adiantadaMs: Math.max(0, vez - ultimo.t0),
                        esperaMs: espera, folgaMs: folga, buracoMs: folga == null ? null : Math.max(0, espera - folga) });
          }
        } catch (e) {
          descartarAdiantadas();
          if (!signal.aborted && typeof _voiceErrorToast === 'function') _voiceErrorToast('fila', 'A voz falhou no meio da resposta; o resto está escrito no chat.');
          try { saida.close(); } catch (x) {}
        }
      }
    }));
  }

  function tocando() {
    var a = typeof _vo !== 'undefined' && _vo.audio;
    if (a && isFinite(a.currentTime)) {
      if (!(a.currentTime > 0.05)) return -1;
      var n = 0;
      for (var i = 0; i < nLidas; i++) { if (inicios[i] != null && inicios[i] <= a.currentTime + 0.05) n = i; else if (i > 0) break; }
      return Math.min(n, faladas.length - 1);
    }
    return faladas.length ? Math.min(nLidas, faladas.length) - 1 : -1;
  }

  function palavrasDaCortada() { return corte >= 0 && ditas[corte] ? ditas[corte].split(/\s+/).filter(Boolean) : []; }
  function ouvidas() { var w = palavrasDaCortada(); return fracao >= 0.97 ? w.length : Math.round(fracao * w.length); }
  function naoOuvido() {
    var w = palavrasDaCortada(), ate = ouvidas();
    var resto = (corte < 0 ? ditas.slice() : ditas.slice(corte + 1)).concat(sobra.map(function (s) { return s.d; }));
    return (corte >= 0 ? [w.slice(ate).join(' ')] : []).concat(resto).join(' ').trim();
  }
  function ouvidoExato(resposta_inacabada) {
    var w = palavrasDaCortada(), ate = ouvidas();
    var t = (corte >= 0 ? ditas.slice(0, corte).concat([w.slice(0, ate).join(' ')]) : []).join(' ').trim();
    return t && (resposta_inacabada || naoOuvido()) ? t.replace(/[\s.,;:!?…]+$/, '') + '…' : t;
  }

  function por(frase) {
    if (morta()) {

      if (calou && !erro) {
        var l = typeof _bekaLimparTexto === 'function' ? _bekaLimparTexto(frase, []) : frase, f = toSpeakableText(l);
        if (f) sobra.push({ f: f, d: toDisplayText(l) });
      }
      return -1;
    }
    var limpa = typeof _bekaLimparTexto === 'function' ? _bekaLimparTexto(frase, []) : frase;
    var falada = toSpeakableText(limpa);
    if (!falada) return -1;
    ditas.push(toDisplayText(limpa));
    if (typeof BekaPraMim !== 'undefined') BekaPraMim.lembrarFala(falada);
    itens.push({ texto: falada });
    faladas.push(falada);
    var numero = nPostas++;
    if (!promessa) {
      var antes = _vo.seq;
      var legenda = typeof BekaLegenda !== 'undefined'
        ? BekaLegenda.daFila(function () { return faladas; }, function (n) { return n < nLidas ? inicios[n] : null; }) : null;
      promessa = _speakCore(limpa, { relisten: true, corpo: corpo, sincronia: sinc || null, legenda: legenda, aoComecar: function (n) { seq = n; pendente = false; } }).catch(function (e) {
        erro = e; _voiceErrorToast(e.code || 'unknown', e.message);
        return { ok: false, erro: e };
      });
      if (_vo.seq === antes) {
        pendente = true;
        promessa.then(function (r) { if (pendente && r && r.interrupted) { cortadaAntes = true; pendente = false; } });
      } else seq = _vo.seq;
    } else adiantar();
    avisar();
    return numero;
  }

  function fecharResposta() { var t = buf; buf = ''; if (t.trim()) por(t.trim()); }

  return {
    texto: function (pedaco) {
      if (morta() && !calou) return;
      var c = BekaFrases.cortar(buf + pedaco);
      buf = c.resto;
      c.frases.forEach(por);
    },
    fecharResposta: fecharResposta,
    frase: function (t) { fecharResposta(); t = String(t || '').trim(); return t ? por(t) : -1; },
    inicioDe: function (n) { return n < nLidas ? inicios[n] : null; },
    sinc: sinc || null,
    seq: function () { return seq; },
    terminar: function (extra) {
      fecharResposta();
      if (extra) { var c = BekaFrases.cortar(extra); c.frases.concat(c.resto.trim()).forEach(function (f) { if (f) por(f); }); }
      fechada = true; avisar();
      return promessa || Promise.resolve({ ok: true, empty: true });
    },
    comecou: function () { return !!promessa; },
    parada: morta,
    erro: function () { return erro; },
    dito: function () { return ditas.join(' '); },

    calar: function () {
      if (calou) return;
      calou = true; corte = tocando();

      var a = typeof _vo !== 'undefined' && _vo.audio;
      if (corte >= 0 && a && isFinite(a.currentTime)) {
        var ini = inicios[corte] || 0;
        var fim = corte + 1 < nLidas && inicios[corte + 1] != null ? inicios[corte + 1] : (isFinite(a.duration) && a.duration > ini ? a.duration : fimDoBuffer());
        fracao = fim > ini ? Math.max(0, Math.min(1, (a.currentTime - ini) / (fim - ini))) : 1;
      }
    },

    ouvido: function () { return ouvidoExato(); },
    ouvidoExato: ouvidoExato,

    naoOuvido: naoOuvido,

    resto: function () { fecharResposta(); return faladas.slice(Math.max(corte, 0)).concat(sobra.map(function (s) { return s.f; })).join(' '); }
  };
}
