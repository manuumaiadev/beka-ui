

var BekaAtivacao = (function () {
  'use strict';

  var VOLTA_MS = 800;

  var PASSA_ALTA_HZ = 120;
  var WORKLET_SRC =
    "class BekaAtiv extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.b=new Int16Array(1600);this.n=0}" +
    "process(i){var c=i[0]&&i[0][0];if(!c)return true;for(var k=0;k<c.length;k++){this.t+=1;if(this.t<this.r)continue;this.t-=this.r;" +
    "var v=c[k];v=v<-1?-1:v>1?1:v;this.b[this.n++]=v<0?v*32768:v*32767;if(this.n===1600){this.port.postMessage(this.b.buffer,[this.b.buffer]);" +
    "this.b=new Int16Array(1600);this.n=0}}return true}}registerProcessor('beka-ativ',BekaAtiv);";

  var api = window.bekaAtivacao || null;
  var st = { modelo: 'ausente', suportado: true, ligado: false };
  var detectorPronto = false, cap = null, abrindo = false, livreDesde = 0, tentativas = 0, baixando = false, progresso = 0;
  var workletUrl = null, ultimoMotivo = '';

  function lsv(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function querLigada() { return lsv('bk_ativacao') === 'on'; }
  function palmasLigadas() { return lsv('bk_palmas') === 'on'; }

  function modo() { return lsv('bk_ativacao_modo') === 'antigo' ? 'antigo' : 'novo'; }

  function motivoDePausa() {
    if (typeof bekaEscutaDesligada === 'function' && bekaEscutaDesligada()) return 'escuta desligada';
    if (typeof bekaLoginAberto === 'function' && bekaLoginAberto()) return 'login';
    if (typeof _convMode !== 'undefined' && _convMode) return 'conversa';
    if ((typeof isRec !== 'undefined' && isRec) || (typeof _rec !== 'undefined' && _rec)) return 'escuta';
    if (typeof isSpeak !== 'undefined' && isSpeak) return 'falando';
    if (typeof BekaApresentacao !== 'undefined' && BekaApresentacao.ativa()) return 'falando';
    return '';
  }
  function podeOuvir() { return querLigada() && detectorPronto && !motivoDePausa(); }

  function abrirMic() {
    if (cap || abrindo) return;
    abrindo = true;
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: !palmasLigadas(), autoGainControl: true, channelCount: 1 }
    }).then(function (stream) {
      abrindo = false;
      if (!podeOuvir()) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      var actx;
      try { actx = new AC({ sampleRate: 16000 }); } catch (e) { actx = new AC(); }
      var c = { stream: stream, actx: actx, src: actx.createMediaStreamSource(stream), node: null, sink: actx.createGain(), filtro: null };
      cap = c;
      try {
        c.filtro = actx.createBiquadFilter();
        c.filtro.type = 'highpass'; c.filtro.frequency.value = PASSA_ALTA_HZ; c.filtro.Q.value = 0.707;
        c.src.connect(c.filtro);
      } catch (e) { c.filtro = null; }
      c.sink.gain.value = 0;
      c.sink.connect(actx.destination);
      if (!workletUrl) workletUrl = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
      actx.audioWorklet.addModule(workletUrl).then(function () {
        if (cap !== c) return;
        var node = new AudioWorkletNode(actx, 'beka-ativ');
        node.port.onmessage = function (ev) { if (cap === c && api) api.audio(ev.data); };
        (c.filtro || c.src).connect(node); node.connect(c.sink);
        c.node = node;
        if (actx.state === 'suspended') actx.resume().catch(function () {});
        mostrarStatus();
      }).catch(function (err) {
        console.warn('[Beka ativação] não consegui abrir o áudio:', err);
        fecharMic();
      });
    }).catch(function (err) {
      abrindo = false;
      console.warn('[Beka ativação] microfone negado:', err && err.name);
      mostrarStatus('Não consegui usar o microfone. Confira a permissão do microfone no Windows.');
    });
  }

  function fecharMic() {
    var c = cap;
    cap = null;
    if (!c) return;
    try { if (c.node) { c.node.port.onmessage = null; c.node.disconnect(); } } catch (e) {}
    try { c.src.disconnect(); } catch (e) {}
    try { if (c.filtro) c.filtro.disconnect(); } catch (e) {}
    try { c.actx.close(); } catch (e) {}
    c.stream.getTracks().forEach(function (t) { t.stop(); });
    mostrarStatus();
  }

  function vigiar() {
    var motivo = querLigada() && detectorPronto ? motivoDePausa() : 'desligada';
    if (motivo) {
      livreDesde = 0;
      if (cap) fecharMic();
    } else if (!cap && !abrindo) {
      if (!livreDesde) livreDesde = Date.now();
      if (Date.now() - livreDesde >= VOLTA_MS) abrirMic();
    }
    if (motivo !== ultimoMotivo) { ultimoMotivo = motivo; mostrarStatus(); }
  }

  function ligarDetector() {
    if (!api || !querLigada()) return Promise.resolve();
    return api.ligar(palmasLigadas(), modo()).then(function (r) {
      if (!r || !r.ok) {
        if (r && r.codigo === 'sem_modelo') { lss('bk_ativacao', 'off'); }
        mostrarStatus((r && r.mensagem) || 'Não consegui ligar o detector.');
      }
      return atualizarEstado();
    });
  }
  function desligarDetector() {
    detectorPronto = false;
    fecharMic();
    return api ? api.desligar().then(atualizarEstado) : Promise.resolve();
  }

  function aoEvento(m) {
    if (m.tipo === 'pronto') { detectorPronto = true; tentativas = 0; atualizarEstado(); return; }
    if (m.tipo === 'progresso') { progresso = m.total ? m.feito / m.total : 0; mostrarStatus(); return; }
    if (m.tipo === 'erro') { console.warn('[Beka ativação]', m.mensagem); mostrarStatus(m.mensagem); return; }
    if (m.tipo === 'parou') {
      detectorPronto = false;
      fecharMic();

      if (querLigada() && tentativas++ < 1) setTimeout(ligarDetector, 3000);
      atualizarEstado();
      return;
    }
    if (motivoDePausa()) return;
    if (m.tipo === 'palmas' || (m.tipo === 'frase' && m.qual === 'chamar')) chamar(m.tipo === 'palmas' ? 'palmas' : 'voz');
    else if (m.tipo === 'frase' && m.qual === 'briefing') pedirBriefing();
  }

  function tocarSom() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      var a = new AC(), t = a.currentTime, g = a.createGain();
      g.connect((typeof BekaSaidaSom !== 'undefined' && BekaSaidaSom.saidaDe(a)) || a.destination);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      [[660, 0], [990, 0.09]].forEach(function (n) {
        var o = a.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(n[0], t + n[1]);
        o.connect(g);
        o.start(t + n[1]);
        o.stop(t + 0.3);
      });
      setTimeout(function () { try { a.close(); } catch (e) {} }, 600);
    } catch (e) {}
  }

  function chamar(origem) {
    if (typeof bekaSetQuieta === 'function') bekaSetQuieta(false);
    if (typeof startRec !== 'function') return;
    if (typeof _canListen === 'function' && !_canListen(true)) {
      if (typeof showToast === 'function') showToast('Ouvi você! Para eu entender o pedido, configure a escuta (ElevenLabs ou Groq) em Configurações → Chaves API.', 'warn');
      return;
    }
    fecharMic();
    if (typeof _abaixarMusica === 'function') _abaixarMusica();
    tocarSom();
    if (window.BekaOrb) window.BekaOrb.setState('listening');

    setTimeout(function () { if (!motivoDePausa()) startRec({ umaFala: true }); }, 320);
    console.info('[Beka ativação] chamada por ' + origem);
  }

  function pedirBriefing() {
    if (typeof bekaSetQuieta === 'function') bekaSetQuieta(false);
    fecharMic();
    if (typeof BekaBriefing !== 'undefined' && BekaBriefing.fazer) { BekaBriefing.fazer({ origem: 'voz' }); return; }
    if (typeof handleInput === 'function') handleInput('Bom dia, Beka!');
  }

  function mb(b) { return Math.round((b || 0) / 1048576) + ' MB'; }
  var statusExtra = '';
  function mostrarStatus(extra) {
    if (extra !== undefined) statusExtra = extra || '';
    var el = document.getElementById('ativacaoStatus');
    if (!el) return;
    var txt;
    if (!api || st.suportado === false) txt = 'A ativação por voz só funciona no Windows 64 bits.';
    else if (baixando || st.modelo === 'baixando') txt = 'Baixando o detector… ' + Math.round(progresso * 100) + '%';
    else if (st.modelo !== 'pronto') txt = 'Ao ligar, o detector (cerca de ' + mb(st.bytesParaBaixar || 49e6) + ') é baixado uma vez e conferido. Depois tudo funciona sem internet.';
    else if (!querLigada()) txt = 'Detector no computador (' + mb(st.bytesNoDisco) + '). Desligado.';
    else if (cap && cap.node) txt = 'Ouvindo ' + (modo() === 'antigo' ? '“Hey Beka”' : '“Ei, Beka”') + '. O áudio não sai do computador.';
    else if (detectorPronto) txt = 'Pausado agora (' + ({ conversa: 'modo conversa ligado', escuta: 'escutando você', falando: 'a Beka está falando' }[motivoDePausa()] || 'voltando') + ').';
    else txt = 'Ligando o detector…';
    el.textContent = txt + (statusExtra ? ' ' + statusExtra : '');
    var apagar = document.getElementById('ativacaoApagarBtn');
    if (apagar) apagar.hidden = st.modelo !== 'pronto';
  }

  function atualizarEstado() {
    if (!api) { mostrarStatus(); return Promise.resolve(); }
    return api.estado().then(function (e) {
      st = e || st;
      if (st.ouvindo) detectorPronto = true;
      mostrarStatus(); sincronizarTela();
    });
  }

  function sincronizarTela() {
    var a = document.getElementById('ativacaoToggle'), p = document.getElementById('palmasToggle'), v = document.getElementById('ativacaoAntigaToggle');
    if (v) v.checked = modo() === 'antigo';
    if (a) { a.checked = querLigada(); a.disabled = baixando || !api || st.suportado === false; }
    if (p) p.checked = palmasLigadas();
  }

  window.bekaSetAtivacao = function (on) {
    if (!api) return;
    if (!on) { lss('bk_ativacao', 'off'); statusExtra = ''; desligarDetector(); sincronizarTela(); return; }
    lss('bk_ativacao', 'on');
    statusExtra = '';
    if (st.modelo === 'pronto') { ligarDetector(); sincronizarTela(); return; }
    baixando = true; progresso = 0;
    sincronizarTela(); mostrarStatus();
    api.baixar().then(function (r) {
      baixando = false;
      if (!r || !r.ok) { lss('bk_ativacao', 'off'); mostrarStatus((r && r.mensagem) || 'O download falhou.'); sincronizarTela(); return; }
      return atualizarEstado().then(ligarDetector);
    });
  };
  window.bekaSetPalmas = function (on) {
    lss('bk_palmas', on ? 'on' : 'off');
    if (api) api.palmas(!!on);
    fecharMic();
    sincronizarTela();
  };

  window.bekaSetAtivacaoAntiga = function (on) {
    lss('bk_ativacao_modo', on ? 'antigo' : 'novo');
    statusExtra = '';
    if (api && querLigada() && st.modelo === 'pronto') ligarDetector();
    sincronizarTela();
  };
  window.bekaAtivacaoApagar = function () {
    if (!api) return;
    lss('bk_ativacao', 'off');
    detectorPronto = false; fecharMic();
    api.apagar().then(function (r) { mostrarStatus(r && r.ok ? 'Detector apagado do computador.' : 'Não consegui apagar.'); return atualizarEstado(); });
  };
  window.bekaAtivacaoAoAbrir = function () { statusExtra = ''; atualizarEstado(); };
  if (typeof Acoes !== 'undefined') Acoes.permitir('bekaSetAtivacao', 'bekaSetPalmas', 'bekaSetAtivacaoAntiga', 'bekaAtivacaoApagar');

  function iniciar() {
    if (!api) return;
    api.aoEvento(aoEvento);
    atualizarEstado().then(function () { if (querLigada() && st.modelo === 'pronto') ligarDetector(); });
    setInterval(vigiar, 250);
    setInterval(function () { if (document.getElementById('ativacaoStatus')) mostrarStatus(); }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  return {
    ligada: querLigada, ouvindo: function () { return !!(cap && cap.node); }, motivoDePausa: motivoDePausa,
    chamar: chamar, medirCpu: function () { return api ? api.medirCpu() : Promise.resolve(null); }
  };
})();
