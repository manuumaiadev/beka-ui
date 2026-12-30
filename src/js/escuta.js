

var BekaEscuta = (function () {
  'use strict';

  var C = {
    VOZ_MIN: 0.012,
    FATOR_RUIDO: 3,
    INICIO_MS: 120,
    SEGUIDA_MS: 4000,
    FIM_FATOR: 0.6,
    BARGE_FATOR: 2.5,
    BARGE_MS: 300,
    BARGE_FATOR_VAD: 1.5,
    VOZ_VAD_MIN: 0.005,
    SUSPEITA_MS: 60,
    DUVIDA_MS: 1200,
    DEPOIS_MS: 6000,
    RUIDO_INICIAL: 0.004
  };

  function novoDetector(agora) {
    return { ruido: C.RUIDO_INICIAL, vozDesde: 0, ouviu: false, ouviuEm: 0, ultimaVoz: 0, inicio: agora || 0, suspeita: false, ultimaSuspeita: 0 };
  }

  function limiar(d, falando) {
    var base = Math.max(C.VOZ_MIN, d.ruido * C.FATOR_RUIDO);
    return falando ? base * C.BARGE_FATOR : base;
  }

  function quadro(d, q) {
    var falando = !!q.falando;
    var comVad = typeof q.fala === 'boolean';
    var lim = limiar(d, falando && q.aberta);
    var voz;
    if (comVad) {
      var base = Math.max(C.VOZ_MIN, d.ruido * C.FATOR_RUIDO);
      voz = q.fala && q.rms > (falando && q.aberta ? base * C.BARGE_FATOR_VAD : C.VOZ_VAD_MIN);
    } else {
      voz = q.rms > (d.ouviu && !falando ? lim * C.FIM_FATOR : lim);
    }
    var comecou = false, interromper = false, abaixar = false, voltar = false;
    var porCima = falando && q.aberta;
    if (voz) {
      if (!d.vozDesde) d.vozDesde = q.agora;
      if (porCima && !d.ouviu) {
        if (!d.suspeita && q.agora - d.vozDesde >= C.SUSPEITA_MS) { d.suspeita = true; abaixar = true; }
        if (d.suspeita) d.ultimaSuspeita = q.agora;
      }
      if (!d.ouviu && q.agora - d.vozDesde >= (falando && q.aberta ? C.BARGE_MS : C.INICIO_MS)) {
        d.ouviu = true; d.ouviuEm = q.agora; comecou = true;
        interromper = !!(falando && q.aberta);
      }
      if (d.ouviu) d.ultimaVoz = q.agora;
      if (!comVad && !falando && q.agora - d.vozDesde > C.SEGUIDA_MS) d.ruido = Math.min(0.05, d.ruido * 0.995 + q.rms * 0.005);
    } else {
      d.vozDesde = 0;

      if (!falando) d.ruido = Math.min(0.05, q.rms < d.ruido ? d.ruido * 0.9 + q.rms * 0.1 : d.ruido * 0.995 + q.rms * 0.005);
    }

    if (d.suspeita && !interromper && (!falando || (!voz && q.agora - d.ultimaSuspeita >= C.DUVIDA_MS))) { d.suspeita = false; voltar = true; }
    if (interromper) d.suspeita = false;
    return { voz: voz && d.ouviu, comecou: comecou, interromper: interromper, abaixar: abaixar, voltar: voltar };
  }

  function nivelDaEsfera(rms, voz) {
    if (voz === false) return 0;
    if (voz === undefined && rms < C.VOZ_MIN * 0.6) return 0;
    return Math.min(1, rms * 7);
  }

  function abertaExpirou(d, q) {
    if (d.ouviu || q.falando) return false;
    return q.agora - Math.max(q.fimFalaEm || 0, d.inicio) >= (q.depoisMs > 0 ? q.depoisMs : C.DEPOIS_MS);
  }

  function normalizar(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var SILENCIO = new RegExp('^(?:(?:beka|beca|becca) )?(?:' + [
    '(?:fica|fique|ficar) (?:quieta|quietinha|calada|caladinha|em silencio)',
    '(?:cala|cale|calar) (?:a )?boca', '(?:cala|cale)(?: se)?', 'silencio', 'shh+', 'psiu', 'quieta',
    '(?:para|pare|parar)(?: de falar| ai| com isso| tudo)?', 'chega(?: de falar| ai)?', 'nao fala mais(?: nada)?', 'me deixa (?:quieta|em paz)',
    'agora nao(?: beka| beca)?', 'nao quero ouvir(?: nada)?(?: agora)?'
  ].join('|') + ')(?: (?:beka|beca|becca|por favor|agora|um pouco|ta|ta bom|ok))*$');
  function ehPedidoDeSilencio(texto) {
    var t = normalizar(texto);
    if (!t || t.split(' ').length > 8) return false;
    return SILENCIO.test(t) || /^(?:fica|fique) (?:quieta|calada|em silencio)\b/.test(t);
  }

  var ACENO = /^(?:(?:aha+m*n*|ah+m+|ah+n+|ah+|uh?u?m+|uhu+|h+u*m+|m+h*m+|e+h+|e|ta|entendi|sei|nossa|uau|legal|interessante) ){1,3}$/;
  function ehAceno(texto) {
    var t = normalizar(limparMarcadores(texto));
    return !!t && t.length <= 24 && ACENO.test(t + ' ') ;
  }

  var MARCADOR = /[\u266A-\u266F\u{1F3B5}\u{1F3B6}]|\[[^\]]{0,30}\]|\((?:musica|música|aplausos|risos|som|ruido|ruído|music|applause|laughter)[^)]{0,20}\)/giu;
  function limparMarcadores(texto) {
    return String(texto || '').replace(MARCADOR, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^[\s.,;:!?…-]+$/, '');
  }

  var RUIDO_SEMPRE = /^(?:aplausos|palmas|risos|legendas?|legendas? pela comunidade.*|transcrito por.*|obrigado por assistir|inscreva-se.*)$/;
  var ALUCINACAO = new RegExp('^(?:' + [
    'obrigad[oa](?: (?:a todos|pela atencao|por assistir|e ate a proxima))?', 'muito obrigad[oa]', 'musica(?: de fundo| tocando)?',
    'tchau(?: tchau)?', 'ate a proxima', 'ate mais', 'legendas?', 'aplausos', 'palmas', 'fogo', 'risos', 'amem', 'valeu',
    'h+u+m+', 'a+h+', 'u+h+', 'e+h+', 'o+h+', 'thank you', 'thanks', 'music', 'you', 'bye'
  ].join('|') + ')$');

  var ABERTURA_INVENTADA = /^\s*(?:aplausos|palmas|fogo|risos|m[uú]sica|legendas?)\s*[.,;:!…-]+\s*(?=\S)/i;
  function limparAbertura(texto) {
    var t = String(texto || ''), antes;
    do { antes = t; t = t.replace(ABERTURA_INVENTADA, ''); } while (t !== antes);
    return t.trim();
  }
  var COMANDO_CURTO = new RegExp('^(?:(?:beka|beca) )?(?:' + [
    'pausa', 'pausar', 'pause', 'para', 'pare', 'parar', 'continua', 'continuar', 'volta', 'voltar', 'play', 'toca', 'tocar',
    'proxima', 'pula', 'pular', 'anterior', 'aumenta', 'abaixa', 'diminui', 'mais alto', 'mais baixo', 'volume',
    'sim', 'nao', 'isso', 'pode', 'claro', 'ok', 'beleza', 'certo', 'cancela', 'oi', 'ola', 'bom dia', 'boa tarde', 'boa noite'
  ].join('|') + ')(?: (?:musica|a musica|o volume|beka|beca|por favor|ai))?$');

  function transcricaoSolta(texto, ctx) {
    ctx = ctx || {};
    var bruto = String(texto || '').trim();
    if (!bruto) return '';
    if (!limparMarcadores(bruto)) return 'marcador';
    var t = normalizar(limparMarcadores(bruto));
    if (!t) return 'marcador';
    var temVad = typeof ctx.vozMs === 'number';
    if (RUIDO_SEMPRE.test(t.replace(/[.!?…,]+$/, ''))) return 'ruido';
    if (ALUCINACAO.test(t) && (temVad ? ctx.vozMs < 400 : !!ctx.musica)) return 'alucinacao';
    if (ctx.musica && !ctx.continuacao && t.split(' ').length <= 2 && !COMANDO_CURTO.test(t) && (!temVad || ctx.vozMs < 600)) return 'curta_com_musica';
    return '';
  }

  function volumeParaOuvir(atual) {
    if (typeof atual !== 'number' || !isFinite(atual) || atual <= 15) return null;
    return Math.max(5, Math.round(atual * 0.25));
  }

  return { C: C, novoDetector: novoDetector, limiar: limiar, quadro: quadro, abertaExpirou: abertaExpirou, nivelDaEsfera: nivelDaEsfera,
           ehPedidoDeSilencio: ehPedidoDeSilencio, limparMarcadores: limparMarcadores, limparAbertura: limparAbertura, ehAceno: ehAceno, transcricaoSolta: transcricaoSolta,
           volumeParaOuvir: volumeParaOuvir };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BekaEscuta;
