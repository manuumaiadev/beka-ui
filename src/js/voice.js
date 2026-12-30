

var isRec              = false;
var isSpeak            = false;
var _autoListenTimer   = null;
var _enterHeldForVoice = false;
var _enterDownAt       = 0;
var _convMode          = false;

var STT_LIVE = {

  url:           'wss://api.elevenlabs.io/v1/speech-to-text/realtime',
  model:         'scribe_v2_realtime',
  language:      'pt',
  rates:         [8000, 16000, 22050, 24000, 44100, 48000],
  chunkMs:       100,
  connectWaitMs: 6000,
  finalWaitMs:   2500
};
var HOLD_MS             = 350;
var MAX_REC_MS          = 120000;
var CONV_MAX_REC_MS     = 25000;
var CONV_SILENCE_MS     = 1300;
var CONV_RECYCLE_MS     = 30000;
var DICT_IDLE_MS        = 10000;
var VOICE_RMS           = BekaEscuta.C.VOZ_MIN;
var UMA_FALA_ESPERA_MS  = 7000;
var PASSA_ALTA_HZ       = 120;
var _falaFimEm          = 0;
var _esperaPergunta     = false;

function bekaQuieta() { try { return localStorage.getItem('bk_quieta') === '1'; } catch (e) { return false; } }
function bekaSetQuieta(on) {
  try { if (on) localStorage.setItem('bk_quieta', '1'); else localStorage.removeItem('bk_quieta'); } catch (e) {}
  if (on) {
    _esquecerPergunta();
    if (_rec && _rec.aberta && !_rec.heard) _cancelRec(_rec);
    if (_convMode) toggleConvMode();
    stopSpeaking();
  }
}

function bekaEscutaDesligada() { try { return localStorage.getItem('bk_escuta') === 'off'; } catch (e) { return false; } }
function bekaSetEscuta(ligada) {
  try { localStorage.setItem('bk_escuta', ligada ? 'on' : 'off'); } catch (e) {}
  if (ligada) return;
  _cancelAutoListen();
  if (_convMode) {
    _convMode = false;
    try { localStorage.setItem('convMode', 'off'); } catch (e) {}
    _updateConvModeUI();
  }
  if (_rec) _cancelRec(_rec);
  _escutaAbertaInd(false);
}

function bekaLoginAberto() {
  return !!(document.body && document.body.classList.contains('app-locked'));
}

function _esquecerPergunta() {
  _esperaPergunta = false;
  if (typeof BekaOferta !== 'undefined') BekaOferta.limpar();
  if (typeof BekaBriefing !== 'undefined' && BekaBriefing.esquecer) BekaBriefing.esquecer();
}

function _abrirEscutaAberta() {
  if (_rec || bekaQuieta() || bekaLoginAberto() || !_canListen(true)) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  startRec({ aberta: true, conv: _convMode });
}

function _escutaAbertaInd(on) {
  document.body.classList.toggle('bk-ouvindo', !!on);
}

function _soltarEscutaAberta() {
  if (_rec && _rec.aberta && !_rec.heard) _cancelRec(_rec);
}

var _rec = null;
var _liveDisabledUntil = 0;
var _liveDisabledCode  = '';
var _sttToastAt = 0, _sttToastCode = '';
var _pcmWorkletUrl = null;
var _PCM_WORKLET_SRC =
  "class BekaPcm extends AudioWorkletProcessor{process(i){var c=i[0]&&i[0][0];" +
  "if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('beka-pcm',BekaPcm);";

window.bekaJanela.aoAtalhoMic(function() { toggleRec(); });

function getVoiceKey() {
  return (typeof bekaChaveConfigurada === 'function' && bekaChaveConfigurada('groq')) ? 'configurada' : '';
}

function bekaSttProvider() {
  try {
    var p = localStorage.getItem('bk_stt_provider');
    if (p === 'elevenlabs' || p === 'groq') return p;

    return localStorage.getItem('bk_live_dictation') === 'off' ? 'groq' : 'elevenlabs';
  } catch (e) { return 'elevenlabs'; }
}
function bekaSetSttProvider(p) {
  if (p !== 'elevenlabs' && p !== 'groq') return;
  try { localStorage.setItem('bk_stt_provider', p); } catch (e) {}
  _liveDisabledUntil = 0; _liveDisabledCode = '';
  _syncSttUi();
}
function bekaSttReserva() {
  try { return localStorage.getItem('bk_stt_reserva') !== 'off'; } catch (e) { return true; }
}
function bekaSetSttReserva(on) {
  try { localStorage.setItem('bk_stt_reserva', on ? 'on' : 'off'); } catch (e) {}
  _syncSttUi();
}

window.bekaResetLiveStt = function() { _liveDisabledUntil = 0; _liveDisabledCode = ''; _sttAvisoSalvar(''); };

function _sttAvisoCode() { try { return localStorage.getItem('bk_stt_aviso') || ''; } catch (e) { return ''; } }
function _sttAvisoSalvar(code) {
  try { if (code) localStorage.setItem('bk_stt_aviso', code); else localStorage.removeItem('bk_stt_aviso'); } catch (e) {}
  _syncSttUi();
}
function _syncSttUi() {
  var sel = document.getElementById('settSttProvider');
  if (sel) sel.value = bekaSttProvider();
  var cb = document.getElementById('sttReservaToggle');
  if (cb) cb.checked = bekaSttReserva();
  var av = document.getElementById('sttAviso');
  if (av) {
    var semPermissao = _sttAvisoCode() === 'missing_permissions';
    av.hidden = !semPermissao;
    if (semPermissao) av.textContent = '⚠ A chave da ElevenLabs não tem acesso a Fala para Texto: dê acesso a Fala para Texto na chave da ElevenLabs (elevenlabs.io → Developers → API Keys → editar a chave). ' +
      (getVoiceKey() ? 'Enquanto isso, a escuta usa a Groq.' : 'Ou configure a chave da Groq para ela assumir a escuta.');
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _syncSttUi);
else _syncSttUi();

function _liveWanted() {
  return bekaSttProvider() === 'elevenlabs' && Date.now() >= _liveDisabledUntil &&
    !!(window.bekaVoiceAPI && typeof window.bekaVoiceAPI.getLiveSttToken === 'function');
}

function _groqPode(r) {
  if (!getVoiceKey()) return false;
  if (bekaSttProvider() === 'groq' || bekaSttReserva()) return true;
  return (r && r.failCode === 'missing_permissions') || _liveDisabledCode === 'missing_permissions';
}

function _elevenLotePode() {
  return bekaSttProvider() === 'groq' && bekaSttReserva() && Date.now() >= _liveDisabledUntil &&
    !!(window.bekaVoiceAPI && typeof window.bekaVoiceAPI.transcribe === 'function');
}

function _ti() { return document.getElementById('ti'); }

var _campoDoDitado = false;
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'ti' && !_rec) _campoDoDitado = false; }, true);

function bekaLimparCampoDoDitado(enviado) {
  var ti = _ti();
  if (!ti || !ti.value) return;
  if (_rec && !_rec.conv && !_rec.dead) return;
  if (_campoDoDitado || _tidy(ti.value) === _tidy(enviado)) {
    ti.value = '';
    _campoDoDitado = false;
    inputHasText = !!pendingFile;
    updateActionBtn();
  }
}
function _tidy(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function _joinText(a, b) { a = _tidy(a); b = _tidy(b); return a && b ? a + ' ' + b : (a || b); }
function _delay(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }

function toggleRec() {
  _soltarEscutaAberta();
  if (_rec) stopRec();
  else      startRec();
}

function bekaStopListening() {
  if (_convMode) toggleConvMode();
  else if (_rec) stopRec();
}

function _cancelAutoListen() {
  clearTimeout(_autoListenTimer);
  _autoListenTimer = null;
}

function _schedAutoListen(delay) {
  _cancelAutoListen();
  if (!_convMode) return;
  _autoListenTimer = setTimeout(_startAutoListen, delay);
}

function forceStopAll() {
  _convMode = false;
  _esquecerPergunta();
  _cancelAutoListen();
  if (_rec) _cancelRec(_rec);
  isRec = false;
  isSpeak = false;
  stopSpeaking();
  document.body.classList.remove('state-listening', 'state-recording', 'state-speaking');
  setSt('', 'pronto');
  if (window.BekaOrb) window.BekaOrb.setState('idle');
  var ti = _ti();
  if (ti) { ti.readOnly = false; ti.placeholder = 'Pergunte qualquer coisa...'; }
  inputHasText = !!(ti && ti.value.length) || !!pendingFile;
  updateActionBtn();
  _updateConvModeUI();
}

function _canListen(silent) {
  if (!getKey()) { if (!silent) showToast('Configure a chave Claude primeiro', 'error'); return false; }
  if (!_liveWanted() && !_groqPode(null) && !_elevenLotePode()) {
    if (!silent) {
      if (_liveDisabledCode && _STT_WHY[_liveDisabledCode]) _sttToast(_liveDisabledCode, false);
      else if (getVoiceKey() && !bekaSttReserva()) showToast('A ElevenLabs não está disponível agora. Ligue "usar o outro como reserva" em Configurações → Voz e escuta, ou escolha a Groq.', 'warn');
      else showToast('Para falar com a Beka, configure a ElevenLabs ou a Groq em Configurações → Chaves API ⚙️', 'warn');
    }
    return false;
  }
  return true;
}

function startRec(opts) {
  opts = opts || {};
  if (bekaLoginAberto()) return;
  if (bekaEscutaDesligada()) {
    if (!opts.aberta && !opts.conv && !opts.umaFala && typeof showToast === 'function') showToast('A escuta está desligada. Ligue no microfone lá em cima.', 'info');
    return;
  }
  if (!opts.aberta) _soltarEscutaAberta();
  if (_rec) return;
  if (!_canListen(!!(opts.conv || opts.aberta))) return;
  if (!opts.aberta) stopSpeaking();

  var ti = _ti();
  var r = _rec = {
    phase: 'starting', conv: !!opts.conv, umaFala: (!!opts.umaFala || !!opts.aberta) && !opts.conv, aberta: !!opts.aberta,
    sendAfter: false, dead: false, det: BekaEscuta.novoDetector(Date.now()),
    base: (ti && !opts.conv) ? ti.value : '',
    committed: [], partial: '',
    stream: null, recorder: null, chunks: [], blobP: null,
    actx: null, src: null, node: null, sink: null, sampleRate: 16000,
    live: _liveWanted(), liveFailed: false, liveDone: null, _liveResolve: null,
    ws: null, wsReady: false, queue: [], queueSecs: [], liveSecs: 0, pcm: [], pcmLen: 0, commitSent: false,
    startedAt: Date.now(), heard: false, heardAt: 0, lastVoiceAt: 0, peak: 0, recAt: 0, lvlAt: 0, vozMs: 0,
    maxTimer: null, connectTimer: null, failCode: ''
  };
  isRec = true;
  if (r.aberta) _escutaAbertaInd(true);
  else _recUiListening(r);
  if (!r.conv && !r.aberta) _abaixarMusica();

  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
  }).then(function(stream) {
    if (r.dead || _rec !== r) { stream.getTracks().forEach(function(t) { t.stop(); }); return; }
    r.stream = stream;
    r.phase = 'recording';
    r.startedAt = Date.now();
    r.det.inicio = r.startedAt;
    _startRecorder(r);
    _startCapture(r);
    if (r.live && !r.conv && !r.aberta) _openLive(r);

    if (!r.conv && !r.aberta) r.maxTimer = setTimeout(function() {
      if (_rec !== r || r.phase !== 'recording') return;
      showToast('Parei de ouvir (limite de 2 min). O texto ficou no campo.', 'warn');
      stopRec();
    }, MAX_REC_MS);
  }).catch(function(err) {
    if (r.dead || _rec !== r) return;
    _cancelRec(r);
    if (r.aberta) { console.warn('[Beka escuta aberta] microfone indisponível:', err && err.name); return; }
    showToast('Permita acesso ao microfone', 'error');
    console.error(err);
  });
}

function stopRec(opts) {
  var r = _rec;
  if (!r) return;
  if (opts && opts.send) r.sendAfter = true;
  if (r.phase === 'starting') { _cancelRec(r); return; }
  if (r.phase !== 'recording') return;
  _finishRec(r);
}

function _finishRec(r) {
  r.phase = 'finishing';
  clearTimeout(r.maxTimer);
  if (!_convMode) _cancelAutoListen();
  isRec = false;
  r.recStopAt = Date.now();
  var blobP = _stopRecorder(r);
  _stopCapture(r);
  if (r.live && !r.liveFailed && r.liveDone) _liveEmit(r, true);
  _recUiFinishing(r);

  var liveP = (r.live && !r.liveFailed && r.liveDone)
    ? Promise.race([r.liveDone, _delay(STT_LIVE.finalWaitMs + (r.wsReady ? 0 : STT_LIVE.connectWaitMs))])
    : Promise.resolve('skip');

  liveP.then(function() {
    if (r.dead) return;
    var text = _liveText(r);
    var liveOk = r.live && !r.liveFailed && !!r.liveDone;
    if (liveOk && (text || !r.heard)) return _recDeliver(r, text);
    if (!r.heard && (r.conv || r.umaFala || Date.now() - r.startedAt < 600)) return _recDeliver(r, '', true);

    var lote = [];
    if (_groqPode(r)) lote.push('groq');
    if (_elevenLotePode()) lote.push('elevenlabs');
    if (!lote.length) {
      if (!text && r.liveFailed) _sttToast(r.failCode || 'no_fallback', false);
      return _recDeliver(r, text, r.liveFailed);
    }
    setSt('think', 'transcrevendo...');
    var segundos = Math.max(0, (r.recStopAt - (r.recAt || r.startedAt)) / 1000);
    return blobP.then(function(blob) { return _transcreverLote(blob, lote, segundos); }).then(function(t) {
      _recDeliver(r, _cleanWhisper(t, r));
    }).catch(function(err) {
      console.error(err);
      if (r.dead) return;
      if (err && _STT_WHY[err.code]) _sttToast(err.code, false);
      else showToast('Erro ao transcrever áudio', 'error');
      _recDeliver(r, text, true);
    });
  });
}

function _recDeliver(r, text, quiet) {
  if (r.dead) return;
  _teardownRec(r);
  if (_rec === r) _rec = null;
  isRec = false;
  text = BekaEscuta.limparAbertura(BekaEscuta.limparMarcadores(_tidy(text)));

  var aceno = !!(text && typeof bekaTemRetomada === 'function' && bekaTemRetomada() && BekaEscuta.ehAceno(text));
  var cont = !!(text && typeof bekaEhContinuacao === 'function' && bekaEhContinuacao(r.heardAt || r.startedAt));
  if (text && (r.conv || r.umaFala) && !aceno) {
    var solta = BekaEscuta.transcricaoSolta(text, { musica: _musicaTocando(), vozMs: r.vad ? r.vozMs : undefined, continuacao: cont });
    if (solta) {
      if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) BekaDiag.log('escuta: descartei "' + text + '" (' + solta + ', voz humana ' + Math.round(r.vozMs) + ' ms)');
      text = '';
    }
  }
  var ti = _ti();

  if (r.conv) {
    if (ti) ti.readOnly = false;
    _recUiIdle();
    if (!_convMode) {
      if (ti && text) { ti.value = text; _campoDoDitado = true; inputHasText = true; updateActionBtn(); }
      return;
    }
    if (!text) {
      _convPhase('listening');
      _schedAutoListen(200);
      return;
    }
    var entregar = function () {
      _convCaption(text, 'you');
      _convPhase('thinking');
      if (window.BekaOrb) window.BekaOrb.setState('thinking');
      window._bekaFaleiEm = r.lastVoiceAt || 0;
      window._bekaComecouFalarEm = r.heardAt || r.startedAt;
      handleInput(text);
    };
    if (typeof BekaPraMim === 'undefined' || aceno) { entregar(); return; }

    var pmCtx = { agora: Date.now(), inicioDaFala: r.heardAt || r.startedAt, falaFimEm: _falaFimEm,
                  continuando: typeof bekaEhContinuacao === 'function' && bekaEhContinuacao(r.heardAt || r.startedAt),
                  aguardandoResposta: typeof BekaBriefing !== 'undefined' && BekaBriefing.aguardando() || (typeof BekaOferta !== 'undefined' && BekaOferta.pendente()) };
    var v = BekaPraMim.checar(text, pmCtx);
    if (v.veredito === 'duvida') {
      _convPhase('thinking');
      if (window.BekaOrb) window.BekaOrb.setState('thinking');
    }
    BekaPraMim.decidir(text, pmCtx, window.bekaClassificarPraMim).then(function (d) {
      if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado())
        BekaDiag.log('pra mim? ' + (d.pra_mim ? 'SIM' : 'IGNOREI') + ' (' + d.motivo + ', ' + d.via + ') · ' + text.split(/\s+/).length + ' palavra(s) · ' + BekaPraMim.resumo());
      if (!_convMode) return;
      if (d.pra_mim) { entregar(); return; }
      _convIgnorou();
      _convPhase('listening');
      if (window.BekaOrb) window.BekaOrb.setState('idle');
      _schedAutoListen(200);
    });
    return;
  }

  if (r.umaFala) {
    if (ti) ti.readOnly = false;
    _recUiIdle();
    if (!text) return;
    if (window.BekaOrb) window.BekaOrb.setState('thinking');
    window._bekaFaleiEm = r.lastVoiceAt || 0;
    window._bekaComecouFalarEm = r.heardAt || r.startedAt;
    handleInput(text);
    return;
  }

  var full = _joinText(r.base, text);
  if (ti) { ti.readOnly = false; ti.value = full; if (text) _campoDoDitado = true; }
  inputHasText = full.length > 0 || !!pendingFile;
  _recUiIdle();
  if (_convMode) _schedAutoListen(400);

  if (!text) {

    if (r.sendAfter && full) {
      if (window.toggleChatDrawer && !window._chatDrawerOpen && !_convMode) window.toggleChatDrawer(true);
      sendTxt();
      return;
    }
    if (!quiet && r.heard) showToast('Não entendi, tente de novo', 'warn');
    return;
  }
  if (r.sendAfter) {
    if (window.toggleChatDrawer && !window._chatDrawerOpen && !_convMode) window.toggleChatDrawer(true);
    sendTxt();
    return;
  }
  if (ti) {
    ti.focus();
    try { ti.setSelectionRange(full.length, full.length); } catch (e) {}
    ti.scrollLeft = ti.scrollWidth;
  }
}

function _cancelRec(r) {
  if (r.dead) return;
  _teardownRec(r);
  if (_rec === r) _rec = null;
  isRec = false;
  if (r.aberta && !r.heard) return;
  var ti = _ti();
  if (ti) ti.readOnly = false;
  inputHasText = !!(ti && ti.value.length) || !!pendingFile;
  _recUiIdle();
}

function _teardownRec(r) {
  r.dead = true;
  if (r.aberta) _escutaAbertaInd(false);
  clearTimeout(r.maxTimer);
  clearTimeout(r.connectTimer);
  if (r.recorder && r.recorder.state !== 'inactive') { try { r.recorder.stop(); } catch (e) {} }
  _stopCapture(r);
  if (r.ws) {
    try { r.ws.onmessage = r.ws.onclose = r.ws.onerror = null; r.ws.close(); } catch (e) {}
    r.ws = null;
  }
  if (r._liveResolve) r._liveResolve('closed');
  _anotarEscutaAoVivo(r);
  _voltarMusica();
}

function _musicaTocando() {
  try { return typeof SpotifyPlayer !== 'undefined' && !!SpotifyPlayer.status().playing; } catch (e) { return false; }
}
function _abaixarMusica() {
  if (typeof SpotifyPlayer !== 'undefined' && SpotifyPlayer.abaixarParaOuvir) SpotifyPlayer.abaixarParaOuvir();
}
function _voltarMusica() {
  if (typeof SpotifyPlayer === 'undefined' || !SpotifyPlayer.voltarDepoisDeOuvir) return;
  SpotifyPlayer.voltarDepoisDeOuvir(function () {
    var falando = (typeof isSpeak !== 'undefined' && isSpeak) || (window.BekaApresentacao && BekaApresentacao.ativa && BekaApresentacao.ativa());
    var pensando = typeof _bekaCiclo !== 'undefined' && !!_bekaCiclo;
    return !falando && !pensando && !(_rec && _rec.heard);
  });
}

function _anotarEscutaAoVivo(r) {
  if (r.usoAnotado) return;
  r.usoAnotado = true;
  if (r.liveSecs > 0 && typeof bekaRegistrarUsoEscuta === 'function') bekaRegistrarUsoEscuta(r.liveSecs, 'ao_vivo', r.liveConta);
}

function _startRecorder(r) {
  try {
    var rec = new MediaRecorder(r.stream);
    r.recorder = rec;
    rec.ondataavailable = function(e) { if (e.data && e.data.size > 0) r.chunks.push(e.data); };
    r.blobP = new Promise(function(resolve) {
      rec.onstop = function() { resolve(new Blob(r.chunks, { type: rec.mimeType || 'audio/webm' })); };
    });
    rec.start(1000);
    r.recAt = Date.now();
  } catch (e) {
    console.warn('[Beka escuta] MediaRecorder indisponível:', e);
    r.blobP = Promise.resolve(null);
  }
}

function _recycleRecorder(r) {
  var old = r.recorder;
  r.recAt = Date.now();
  if (old) {
    old.ondataavailable = null;
    old.onstop = null;
    if (old.state !== 'inactive') { try { old.stop(); } catch (e) {} }
  }
  r.chunks = [];
  _startRecorder(r);
}

function _stopRecorder(r) {
  if (r.recorder && r.recorder.state !== 'inactive') { try { r.recorder.stop(); } catch (e) {} }
  return r.blobP || Promise.resolve(null);
}

function _startCapture(r) {
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx;
  try { actx = new AC({ sampleRate: 16000 }); } catch (e) { actx = new AC(); }
  r.actx = actx;
  r.sampleRate = actx.sampleRate;
  if (STT_LIVE.rates.indexOf(r.sampleRate) < 0) r.live = false;
  r.vad = (window.BekaVAD && BekaVAD.pronto()) ? BekaVAD.novo(r.sampleRate) : null;
  if (actx.state === 'suspended') actx.resume().catch(function() {});
  r.src  = actx.createMediaStreamSource(r.stream);

  r.filtro = null;
  try {
    r.filtro = actx.createBiquadFilter();
    r.filtro.type = 'highpass'; r.filtro.frequency.value = PASSA_ALTA_HZ; r.filtro.Q.value = 0.707;
    r.src.connect(r.filtro);
  } catch (e) { r.filtro = null; }
  var entrada = r.filtro || r.src;
  r.sink = actx.createGain();
  r.sink.gain.value = 0;
  r.sink.connect(actx.destination);

  var feed = function(f32) { if (!r.dead && r.phase === 'recording') _onPcm(r, f32); };
  var useScriptProcessor = function() {
    if (r.dead || r.actx !== actx) return;
    var sp = actx.createScriptProcessor(2048, 1, 1);
    sp.onaudioprocess = function(ev) { feed(new Float32Array(ev.inputBuffer.getChannelData(0))); };
    entrada.connect(sp); sp.connect(r.sink);
    r.node = sp;
  };
  if (actx.audioWorklet && window.AudioWorkletNode) {
    if (!_pcmWorkletUrl) _pcmWorkletUrl = URL.createObjectURL(new Blob([_PCM_WORKLET_SRC], { type: 'application/javascript' }));
    actx.audioWorklet.addModule(_pcmWorkletUrl).then(function() {
      if (r.dead || r.actx !== actx) return;
      var node = new AudioWorkletNode(actx, 'beka-pcm');
      node.port.onmessage = function(ev) { feed(ev.data); };
      entrada.connect(node); node.connect(r.sink);
      r.node = node;
    }).catch(function(err) {
      console.warn('[Beka escuta] AudioWorklet indisponível, usando ScriptProcessor:', err);
      useScriptProcessor();
    });
  } else {
    useScriptProcessor();
  }
}

function _stopCapture(r) {
  if (r.vad && window.BekaVAD) BekaVAD.fechar(r.vad);
  if (r.node) {
    try { if (r.node.port) r.node.port.onmessage = null; } catch (e) {}
    try { r.node.onaudioprocess = null; } catch (e) {}
    try { r.node.disconnect(); } catch (e) {}
    r.node = null;
  }
  if (r.src) { try { r.src.disconnect(); } catch (e) {} r.src = null; }
  if (r.filtro) { try { r.filtro.disconnect(); } catch (e) {} r.filtro = null; }
  if (r.actx) { try { r.actx.close(); } catch (e) {} r.actx = null; }
  if (r.stream) { r.stream.getTracks().forEach(function(t) { t.stop(); }); }
}

function _onPcm(r, f32) {
  var sum = 0;
  for (var i = 0; i < f32.length; i++) sum += f32[i] * f32[i];
  var rms = Math.sqrt(sum / (f32.length || 1));
  var now = Date.now();
  if (rms > r.peak) r.peak = rms;
  if (r.vad) BekaVAD.alimentar(r.vad, f32);
  var fala = (r.vad && !r.vad.fechado) ? r.vad.fala : undefined;
  var falando = !!((typeof isSpeak !== 'undefined' && isSpeak) ||
                   (window.BekaApresentacao && BekaApresentacao.ativa && BekaApresentacao.ativa()));

  var podeCortar = r.aberta || (falando && (r.conv || r.umaFala));
  var ev = BekaEscuta.quadro(r.det, { rms: rms, agora: now, falando: falando, aberta: podeCortar, fala: fala });

  if (ev.abaixar) _vozAbaixar(true);
  else if (ev.voltar) _vozAbaixar(false);

  if (!falando && now - r.lvlAt > 40 && window.BekaOrb && window.BekaOrb.setAudioLevel) {
    r.lvlAt = now;
    window.BekaOrb.setAudioLevel(BekaEscuta.nivelDaEsfera(rms, fala === undefined ? undefined : ev.voz));
  }
  if (ev.voz) r.lastVoiceAt = now;
  if (ev.voz && r.vad) r.vozMs += f32.length / r.sampleRate * 1000;
  if (ev.comecou) {
    _abaixarMusica();
    r.heard = true;
    r.heardAt = now;
    if (r.live && !r.liveDone) _openLive(r);
    if (r.aberta || ev.interromper) {
      if (r.aberta) _escutaAbertaInd(false);
      if (ev.interromper) {
        if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) BekaDiag.log('escuta aberta: você falou, a Beka parou de falar (nível ' + rms.toFixed(3) + (r.vad ? ', voz humana ' + r.vad.prob.toFixed(2) : ', só volume') + ')');
        window._bekaMotivoParada = 'voz da usuária';
        window._bekaCortadaPelaVozEm = now;
        if (typeof bekaBargeIn === 'function') bekaBargeIn();
        stopSpeaking();
        if (_convMode && r.conv) _convPhase('listening');
      }
      if (r.aberta) _recUiListening(r);
    }
  }
  if (r.live && !r.liveFailed) {
    r.pcm.push(f32);
    r.pcmLen += f32.length;
    if (r.pcmLen >= r.sampleRate * STT_LIVE.chunkMs / 1000) _liveEmit(r, false);
  }
  var quietFor = now - (r.heard ? r.lastVoiceAt : r.startedAt);
  if (r.aberta && !r.heard && !r.conv) {

    if (BekaEscuta.abertaExpirou(r.det, { agora: now, falando: falando, fimFalaEm: _falaFimEm,
                                          depoisMs: typeof _esperaPergunta !== 'undefined' && _esperaPergunta && typeof BekaOferta !== 'undefined' ? BekaOferta.ESPERA_MS : 0 })) _cancelRec(r);
  } else if (r.umaFala) {
    if (r.heard ? (quietFor >= CONV_SILENCE_MS || now - r.heardAt >= CONV_MAX_REC_MS) : quietFor >= UMA_FALA_ESPERA_MS) stopRec();
  } else if (r.conv) {

    if (r.heard) {
      if (quietFor >= CONV_SILENCE_MS || now - r.heardAt >= CONV_MAX_REC_MS) stopRec();
    } else if (now - r.recAt >= CONV_RECYCLE_MS) {
      _recycleRecorder(r);
    }
  } else if (quietFor >= DICT_IDLE_MS) {
    stopRec();
  }
}

function _openLive(r) {
  r.liveDone = new Promise(function(resolve) { r._liveResolve = resolve; });
  var maxSecs = Math.ceil((r.conv ? CONV_MAX_REC_MS : MAX_REC_MS) / 1000) + 15;
  window.bekaVoiceAPI.getLiveSttToken(maxSecs).then(function(res) {
    if (r.dead || r.liveFailed) return;
    if (!res || !res.ok) { _liveFail(r, (res && res.code) || 'upstream_error'); return; }
    r.liveConta = res.conta === 'reserva' ? 'reserva' : 'principal';
    var url = STT_LIVE.url +
      '?model_id=' + encodeURIComponent(STT_LIVE.model) +
      '&language_code=' + encodeURIComponent(STT_LIVE.language) +
      '&audio_format=pcm_' + r.sampleRate +
      '&commit_strategy=vad' +
      '&token=' + encodeURIComponent(res.token);
    var ws;
    try { ws = new WebSocket(url); } catch (e) { _liveFail(r, 'network'); return; }
    r.ws = ws;
    r.connectTimer = setTimeout(function() { if (!r.wsReady) _liveFail(r, 'timeout'); }, STT_LIVE.connectWaitMs);
    ws.onmessage = function(ev) { _liveOnMessage(r, ev.data); };
    ws.onerror   = function() { if (!r.wsReady) _liveFail(r, 'network'); };
    ws.onclose   = function() {
      r.ws = null;
      if (r.dead || r.liveFailed) return;
      if (r.phase === 'finishing') { if (r._liveResolve) r._liveResolve('closed'); }
      else _liveFail(r, 'closed');
    };
  }, function() { _liveFail(r, 'network'); });
}

function _liveOnMessage(r, raw) {
  if (r.dead) return;
  var m;
  try { m = JSON.parse(raw); } catch (e) { return; }
  var t = m && m.message_type;
  if (t === 'session_started') {
    r.wsReady = true;
    clearTimeout(r.connectTimer);
    var q = r.queue; r.queue = [];
    r.liveSecs += r.queueSecs.reduce(function(a, b) { return a + b; }, 0); r.queueSecs = [];
    if (_sttAvisoCode()) _sttAvisoSalvar('');
    try { q.forEach(function(msg) { r.ws.send(msg); }); } catch (e) { _liveFail(r, 'network'); }
  } else if (t === 'partial_transcript') {
    r.partial = m.text || '';
    _recRender(r);
  } else if (t === 'committed_transcript') {
    var c = _tidy(m.text);
    if (c) r.committed.push(c);
    r.partial = '';
    _recRender(r);
    if (r.commitSent && r._liveResolve) r._liveResolve('ok');
  } else if (t === 'commit_throttled' || t === 'insufficient_audio_activity') {
    if (r.phase === 'finishing' && r._liveResolve) r._liveResolve(t);
  } else if (t === 'session_time_limit_exceeded') {
    if (r.phase === 'recording') stopRec();
    else if (r._liveResolve) r._liveResolve(t);
  } else if (/^(error|auth_error|quota_exceeded|unaccepted_terms|rate_limited|queue_overflow|resource_exhausted|input_error|invalid_request|chunk_size_exceeded|transcriber_error)$/.test(t || '')) {
    _liveFail(r, t, m.error);
  }
}

function _liveEmit(r, commit) {
  if (!r.live || r.liveFailed) return;
  var n = r.pcmLen, pcm16, o = 0;
  if (!n) {
    if (!commit) return;
    pcm16 = new Int16Array(Math.round(r.sampleRate * 0.05));
  } else {
    pcm16 = new Int16Array(n);
    for (var k = 0; k < r.pcm.length; k++) {
      var c = r.pcm[k];
      for (var i = 0; i < c.length; i++) {
        var s = c[i] < -1 ? -1 : (c[i] > 1 ? 1 : c[i]);
        pcm16[o++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
    }
  }
  r.pcm = []; r.pcmLen = 0;
  var msg = JSON.stringify({
    message_type: 'input_audio_chunk',
    audio_base_64: _pcmToBase64(pcm16),
    commit: !!commit,
    sample_rate: r.sampleRate
  });
  if (commit) r.commitSent = true;
  var secs = pcm16.length / r.sampleRate;
  if (r.ws && r.wsReady) {
    try { r.ws.send(msg); r.liveSecs += secs; } catch (e) { _liveFail(r, 'network'); }
  } else {
    r.queue.push(msg); r.queueSecs.push(secs);
    if (!r.liveDone && r.queue.length > 10) { r.queue.shift(); r.queueSecs.shift(); }
  }
}

function _pcmToBase64(pcm16) {
  var u8 = new Uint8Array(pcm16.buffer), s = '';
  for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

function _liveText(r) { return _tidy(r.committed.join(' ') + ' ' + r.partial); }

function _recRender(r) {
  if (r.dead) return;
  if (r.conv) { _convCaption(_liveText(r), 'you'); return; }
  var ti = _ti();
  if (!ti) return;
  ti.value = _joinText(r.base, _liveText(r));
  if (_liveText(r)) _campoDoDitado = true;
  ti.scrollLeft = ti.scrollWidth;
}

var _STT_HARD = { not_configured: 1, invalid_key: 1, auth_error: 1, missing_permissions: 1,
                  no_credits: 1, quota_exceeded: 1, unaccepted_terms: 1,
                  reserva_sem_permissao: 1, reserva_chave_recusada: 1 };

function _liveFail(r, code, detail) {
  if (r.liveFailed || r.dead) return;
  r.liveFailed = true;
  clearTimeout(r.connectTimer);
  r.pcm = []; r.pcmLen = 0; r.queue = []; r.queueSecs = [];
  if (r.ws) { try { r.ws.onclose = null; r.ws.close(); } catch (e) {} r.ws = null; }
  if (r._liveResolve) r._liveResolve('failed');
  if (_STT_HARD[code]) { _liveDisabledUntil = Date.now() + 10 * 60 * 1000; _liveDisabledCode = code; }
  if (code === 'missing_permissions') _sttAvisoSalvar(code);
  console.warn('[Beka escuta] ditado ao vivo indisponível:', code, detail || '');

  r.failCode = code;
  if (!_groqPode(r)) {

    if (r.phase === 'recording') { _sttToast(code, false); _cancelRec(r); }
    return;
  }
  if (_STT_HARD[code] && code !== 'not_configured') _sttToast(code, true);
}

var _STT_WHY = {
  not_configured:      'configure a chave da ElevenLabs ou a da Groq',
  invalid_key:         'a ElevenLabs recusou a chave',
  auth_error:          'a ElevenLabs recusou a chave',
  missing_permissions: 'a chave da ElevenLabs não tem acesso a Fala para Texto',
  no_credits:          'acabaram os créditos da ElevenLabs',
  reserva_sem_permissao:  'a conta principal da ElevenLabs está sem créditos e a chave reserva não tem acesso a Fala para Texto',
  reserva_chave_recusada: 'a conta principal da ElevenLabs está sem créditos e a ElevenLabs recusou a chave reserva',
  quota_exceeded:      'acabaram os créditos da ElevenLabs',
  unaccepted_terms:    'aceite os termos de Speech to Text no site da ElevenLabs',
  no_fallback:         'a ElevenLabs não respondeu e não há chave da Groq de reserva'
};
function _sttToast(code, fallback) {
  var now = Date.now();
  if (code === _sttToastCode && now - _sttToastAt < 60000) return;
  _sttToastAt = now; _sttToastCode = code;
  if (code === 'missing_permissions') {
    if (fallback) showToast('Dê acesso a Fala para Texto na chave da ElevenLabs. Enquanto isso, a Groq transcreve quando você parar de falar.', 'warn');
    else          showToast('Não consegui ouvir: dê acesso a Fala para Texto na chave da ElevenLabs (elevenlabs.io → Developers → API Keys).', 'error');
    return;
  }
  var why = _STT_WHY[code] || 'a ElevenLabs não respondeu';
  if (fallback) showToast('Ditado ao vivo indisponível (' + why + '). Transcrevendo pela Groq quando você parar.', 'warn');
  else          showToast('Não consegui ouvir: ' + why + '. Veja Configurações → Chaves API.', 'error');
}

function _transcreverLote(blob, ordem, segundos) {
  var i = 0;
  function proximo() {
    var qual = ordem[i++];
    var p = qual === 'groq' ? _groqTranscribe(blob, segundos) : _elevenTranscribe(blob, segundos);
    return p.catch(function(err) {
      if (i >= ordem.length) throw err;
      console.warn('[Beka escuta] ' + qual + ' falhou, tentando a reserva:', err && (err.code || err.message));
      return proximo();
    });
  }
  return proximo();
}

async function _elevenTranscribe(blob, segundos) {
  if (!blob || blob.size < 1500) return '';
  var res = await window.bekaVoiceAPI.transcribe(await blob.arrayBuffer(), blob.type || 'audio/webm', segundos);
  if (res && res.ok) {
    if (typeof bekaConsumoAtualizar === 'function') bekaConsumoAtualizar();
    return res.text || '';
  }
  var code = (res && res.code) || 'upstream_error';
  if (_STT_HARD[code]) { _liveDisabledUntil = Date.now() + 10 * 60 * 1000; _liveDisabledCode = code; }
  if (code === 'missing_permissions') _sttAvisoSalvar(code);
  var err = new Error('ElevenLabs: ' + code);
  err.code = code;
  throw err;
}

async function _groqTranscribe(blob, segundos) {
  if (!blob || blob.size < 1500) return '';
  var seg = segundos > 0 ? segundos : blob.size / 4000;

  if (!window.bekaServicos) throw new Error('ponte da Groq indisponível');
  var r = await window.bekaServicos.groq(await blob.arrayBuffer(), blob.type || 'audio/webm', typeof BekaVocabulario !== 'undefined' ? BekaVocabulario.prompt() : '');
  if (!r || !r.ok) throw new Error((r && r.mensagem) || 'Erro na Groq');
  if (typeof bekaRegistrarUsoGroq === 'function') bekaRegistrarUsoGroq(seg);
  return r.text || '';
}

var _WHISPER_JUNK = /amara\.org|legendas? (pela|por)|inscreva-se|obrigad[oa] por assistir|subt[ií]tulos? (por|realizados)|^\W*beka\W+manu\W*$/i;
function _cleanWhisper(text, r) {
  text = _tidy(text);
  if (!text || _WHISPER_JUNK.test(text)) return '';
  if (typeof BekaVocabulario !== 'undefined' && BekaVocabulario.soEco(text)) return '';
  if (r.peak < VOICE_RMS / 3) return '';
  return text;
}

function _recUiListening(r) {
  if (r.conv) {
    _convPhase('listening');

    var cap = document.getElementById('bkConvCaption');
    if (!cap || cap.getAttribute('data-who') !== 'beka') _convCaption('', '');
  }
  document.body.classList.add('state-listening', 'state-recording');
  if (window.BekaOrb) window.BekaOrb.setState('listening');
  setSt('rec', 'ouvindo');
  var os = document.getElementById('orbStatus');
  if (os) os.textContent = '';
  var ti = _ti();
  if (ti) { ti.readOnly = true; ti.placeholder = ''; }
  updateActionBtn();
}

function _recUiFinishing(r) {
  document.body.classList.remove('state-listening', 'state-recording');
  if (window.BekaOrb) window.BekaOrb.setState(r && r.conv ? 'thinking' : 'idle');
  if (window.BekaOrb && window.BekaOrb.setAudioLevel) window.BekaOrb.setAudioLevel(0);
  if (r && r.conv) _convPhase('thinking');
  var os = document.getElementById('orbStatus');
  if (os) os.textContent = '';
  setSt('think', 'finalizando...');
  updateActionBtn();
}

function _recUiIdle() {
  document.body.classList.remove('state-listening', 'state-recording');
  if (window.BekaOrb && !isSpeak) window.BekaOrb.setState('idle');
  var os = document.getElementById('orbStatus');
  if (os) os.textContent = '';
  setSt('', 'pronto');
  var ti = _ti();
  if (ti) ti.placeholder = _convMode ? '🎙️ Conversa ligada — Enter desliga' : 'Pergunte qualquer coisa...';
  updateActionBtn();
}

function _startAutoListen() {
  if (_rec || isSpeak || !_convMode) return;
  if (!_canListen(true)) return;
  startRec({ conv: true });
}

function handleInputKeydown(e) {
  _soltarEscutaAberta();
  if (e.key === 'Escape' && (_rec || _convMode)) {
    e.preventDefault();
    bekaStopListening();
    return;
  }
  if (e.key !== 'Enter' || e.repeat) return;
  e.preventDefault();
  _soltarEscutaAberta();

  var ti = _ti();
  var v  = ti ? ti.value.trim() : '';
  var dictating = !!(_rec && !_rec.conv);

  if (e.ctrlKey || e.metaKey) {
    if (dictating) { if (_rec.phase !== 'finishing') stopRec(); return; }
    if (_convMode) toggleConvMode();
    if (_rec) return;
    _enterHeldForVoice = true;
    _enterDownAt = Date.now();
    startRec();
    return;
  }

  if (dictating) {
    _enterHeldForVoice = false;
    if (_rec.phase === 'finishing') _rec.sendAfter = true;
    else stopRec({ send: true });
    return;
  }

  if (_convMode) {
    if (v && !_rec) { sendTxt(); return; }
    toggleConvMode();
    return;
  }

  if (v || pendingFile) { sendTxt(); return; }
  toggleConvMode();
}

function handleInputKeyup(e) {
  if (e.key !== 'Enter' || !_enterHeldForVoice) return;
  e.preventDefault();
  _enterHeldForVoice = false;

  if (Date.now() - _enterDownAt >= HOLD_MS) stopRec();
}

function toggleConvMode() {
  _soltarEscutaAberta();
  if (!_convMode && bekaEscutaDesligada()) {
    if (typeof showToast === 'function') showToast('A escuta está desligada. Ligue no microfone lá em cima.', 'info');
    return;
  }
  if (!_convMode && !_canListen(false)) return;
  _convMode = !_convMode;
  localStorage.setItem('convMode', _convMode ? 'on' : 'off');
  _updateConvModeUI();

  var ti = _ti();
  if (_convMode) {

    if (ti) { ti.blur(); ti.placeholder = '🎙️ Conversa ligada — Enter desliga'; }
    _convCaption('', '');
    _convPhase('listening');
    _schedAutoListen(150);
  } else {
    _cancelAutoListen();
    if (_rec) { _rec.conv = false; stopRec(); }
    if (isSpeak || _vo.active) stopSpeaking();

    var pend = typeof _bekaCiclo !== 'undefined' && _bekaCiclo;
    if (window.BekaOrb && !_rec) window.BekaOrb.setState(pend ? 'thinking' : 'idle');
    if (ti) ti.placeholder = 'Pergunte qualquer coisa...';
  }
}

var _CONV_PHASE_TXT = { listening: 'Ouvindo', thinking: 'Pensando', speaking: 'Falando' };
function _convStageEl() {
  var st = document.getElementById('bkConvStage');
  if (st) return st;
  st = document.createElement('div');
  st.id = 'bkConvStage';
  st.innerHTML =
    '<div class="bkc-caption" id="bkConvCaption" aria-live="polite"></div>' +
    '<div class="bkc-note" id="bkConvNote"></div>' +
    '<div class="bkc-bar">' +
      '<span class="bkc-dot"></span>' +
      '<span class="bkc-phase" id="bkConvPhase">Ouvindo</span>' +
      '<button type="button" class="bkc-end" id="bkConvEnd" title="Encerrar a conversa (Esc)">Encerrar</button>' +
    '</div>' +
    '<div class="bkc-hint">Esc ou clique na Beka para encerrar</div>';
  document.body.appendChild(st);
  document.getElementById('bkConvEnd').addEventListener('click', function () { if (_convMode) toggleConvMode(); });
  return st;
}
function _convPhase(phase) {
  if (!_convMode) return;
  _convStageEl();
  document.body.setAttribute('data-conv-phase', phase);
  var el = document.getElementById('bkConvPhase');
  if (el) el.textContent = _CONV_PHASE_TXT[phase] || '';
}

function _convCaption(text, who) {
  if (!_convMode && text) return;
  _convStageEl();
  var el = document.getElementById('bkConvCaption');
  if (!el) return;
  el.textContent = text || '';
  el.setAttribute('data-who', who || '');
  el.classList.toggle('on', !!text);
  if (who !== 'beka') _convNote('');
}

function _convIgnorou() {
  document.body.classList.add('bk-conv-ignorou');
  setTimeout(function () { document.body.classList.remove('bk-conv-ignorou'); }, 900);
}

function _convNote(text) {
  var el = document.getElementById('bkConvNote');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('on', !!text);
}

function bekaConvAfterReply() {
  if (!_convMode) return;
  setTimeout(function () {
    var busy = _rec || isSpeak || _vo.active || (typeof _bekaCiclo !== 'undefined' && _bekaCiclo);
    if (_convMode && !busy) { _convPhase('listening'); _schedAutoListen(0); }
  }, 1500);
}

function _updateConvModeUI() {
  document.body.classList.toggle('bk-conv-live', _convMode);
  if (!_convMode) document.body.removeAttribute('data-conv-phase');
  else _convStageEl();
  if (typeof _hmRefresh === 'function') _hmRefresh();
  updateActionBtn();
  var btn = document.getElementById('convModeBtn');
  if (!btn) return;
  btn.classList.toggle('active', _convMode);
  btn.title = _convMode ? 'Modo conversa ATIVO — clique para desativar' : 'Ativar modo conversa direta';
  btn.style.color = _convMode ? 'var(--accent)' : '';
}

setTimeout(function() {

  _updateConvModeUI();
}, 100);

document.addEventListener('keydown', function(e) {
  if (e.code !== 'Space' || e.repeat) return;
  var tag = document.activeElement ? document.activeElement.tagName : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (document.activeElement && document.activeElement.isContentEditable) return;
  if (_convMode) return;
  e.preventDefault();
  toggleRec();
});

document.addEventListener('keydown', function(e) {
  if (e.key !== 'Escape') return;
  var tag = document.activeElement ? document.activeElement.tagName : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  forceStopAll();
});

var inputHasText = false;

function onInputChange(val) {
  inputHasText = val.length > 0;
  updateActionBtn();
}

function updateActionBtn() {
  var btn      = document.getElementById('actionBtn');
  var iconMic  = document.getElementById('iconMic');
  var iconSend = document.getElementById('iconSend');
  var dictating = !!(_rec && !_rec.conv && !(_rec.aberta && !_rec.heard));

  document.body.classList.toggle('bk-dictating', dictating);
  var dict = document.getElementById('dictBtn');
  if (dict) {
    dict.classList.toggle('on', dictating && isRec);
    dict.title = dictating ? 'Parar o ditado (o texto fica no campo)' : 'Ditar: fale e o texto aparece no campo';
  }
  if (!btn) return;

  var showSend = !_convMode && (inputHasText || dictating);
  btn.classList.remove('recording');
  btn.classList.toggle('conv-on', _convMode);
  if (iconMic)  iconMic.style.display  = showSend ? 'none'  : 'block';
  if (iconSend) iconSend.style.display = showSend ? 'block' : 'none';
  btn.title = _convMode ? 'Desligar a conversa'
            : showSend  ? 'Enviar'
            : 'Conversar com a Beka (ela ouve e responde sozinha)';
}

function handleActionBtn() {
  _soltarEscutaAberta();
  if (_convMode) { toggleConvMode(); return; }
  if (_rec) {
    if (_rec.phase === 'finishing') _rec.sendAfter = true;
    else stopRec({ send: true });
    return;
  }
  if (inputHasText) {
    sendTxt();
    inputHasText = false;
    updateActionBtn();
    return;
  }
  toggleConvMode();
}

function handleDictBtn() {
  _soltarEscutaAberta();
  if (_rec && !_rec.conv) {
    if (_rec.phase !== 'finishing') stopRec();
    return;
  }
  if (_convMode) toggleConvMode();
  if (_rec) return;
  startRec();
}

var _vo = {
  audio: null,
  ponte: null,
  actx: null,
  analyser: null,
  buf: null,
  raf: 0,
  abort: null,
  seq: 0,
  active: false,
  objUrl: null,
  endpoint: null,
  vozCaiu: false,
  settle: null,
  sinc: null,
  iniciando: false
};

function bekaVoiceEnabled() {
  try { return localStorage.getItem('voiceOut') === 'on'; } catch (e) { return false; }
}
function setBekaVoiceEnabled(on) {
  try { localStorage.setItem('voiceOut', on ? 'on' : 'off'); } catch (e) {}
  if (!on) stopSpeaking();
}

function _ttsEndpoint() {
  if (!_vo.endpoint) {
    var api = window.bekaVoiceAPI;
    var p = api ? api.getTtsEndpoint() : Promise.reject(_voiceError('no_bridge', 'Ponte de voz indisponível (preload).'));
    _vo.endpoint = p.catch(function (e) { _vo.endpoint = null; throw e; });
  }
  return _vo.endpoint;
}

function _ensureAudioGraph() {
  if (_vo.audio) return;
  _vo.audio = new Audio();
  _vo.audio.preload = 'auto';
  try {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    _vo.actx = new Ctx();
    var src = _vo.actx.createMediaElementSource(_vo.audio);
    var an  = _vo.actx.createAnalyser();
    an.fftSize = 512;
    an.smoothingTimeConstant = 0.5;
    _vo.ganho = _vo.actx.createGain();
    src.connect(_vo.ganho);
    _vo.ganho.connect(an);

    _vo.saidaDireta = (typeof BekaSaidaSom !== 'undefined' && BekaSaidaSom.saidaDe(_vo.actx)) || _vo.actx.destination;
    an.connect(_vo.saidaDireta);
    _vo.analyser = an;
    _vo.buf = new Uint8Array(an.fftSize);
    _saidaPeloWebRTC(an);
  } catch (e) {

    console.warn('[Beka voz] sem AnalyserNode:', e);
    _vo.analyser = null;
    if (typeof BekaSaidaSom !== 'undefined') BekaSaidaSom.registrar(_vo.audio);
  }
}

function _saidaPeloWebRTC(an) {
  if (!window.RTCPeerConnection || !_vo.actx.createMediaStreamDestination) return;
  var dest, pc1, pc2;
  try {
    dest = _vo.actx.createMediaStreamDestination();
    an.connect(dest);
    pc1 = new RTCPeerConnection(); pc2 = new RTCPeerConnection();
  } catch (e) { console.warn('[Beka voz] sem ponte WebRTC para o eco:', e && e.message); return; }
  var desistir = function (e) {
    console.warn('[Beka voz] ponte WebRTC do eco falhou; a voz toca direto:', e && (e.message || e));
    try { an.disconnect(dest); } catch (x) {}
    try { pc1.close(); pc2.close(); } catch (x) {}
    _vo.ponte = null;
  };
  _vo.ponte = { pc1: pc1, pc2: pc2, el: null };
  pc1.onicecandidate = function (ev) { if (ev.candidate) pc2.addIceCandidate(ev.candidate).catch(function () {}); };
  pc2.onicecandidate = function (ev) { if (ev.candidate) pc1.addIceCandidate(ev.candidate).catch(function () {}); };
  pc2.ontrack = function (ev) {
    var el = new Audio();
    el.srcObject = ev.streams[0] || new MediaStream([ev.track]);
    _vo.ponte.el = el;
    if (typeof BekaSaidaSom !== 'undefined') BekaSaidaSom.registrar(el);
    el.play().then(function () {

      try { an.disconnect(_vo.saidaDireta || _vo.actx.destination); } catch (x) {}
      if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) BekaDiag.log('voz da Beka saindo pelo WebRTC (cancelamento de eco)');
    }).catch(desistir);
  };
  dest.stream.getAudioTracks().forEach(function (t) { pc1.addTrack(t, dest.stream); });
  pc1.createOffer()
    .then(function (o) { return pc1.setLocalDescription(o); })
    .then(function () { return pc2.setRemoteDescription(pc1.localDescription); })
    .then(function () { return pc2.createAnswer(); })
    .then(function (a) { return pc2.setLocalDescription(a); })
    .then(function () { return pc1.setRemoteDescription(pc2.localDescription); })
    .catch(desistir);
}

function _levelLoop() {
  if (!_vo.analyser || !isSpeak) { _vo.raf = 0; return; }
  _vo.analyser.getByteTimeDomainData(_vo.buf);
  var sum = 0;
  for (var i = 0; i < _vo.buf.length; i++) {
    var v = (_vo.buf[i] - 128) / 128;
    sum += v * v;
  }
  var rms = Math.sqrt(sum / _vo.buf.length);
  var level = rms < 0.012 ? 0 : Math.min(1, rms * 3.6);
  if (window.BekaOrb && window.BekaOrb.setAudioLevel) window.BekaOrb.setAudioLevel(level);
  _vo.raf = requestAnimationFrame(_levelLoop);
}

function _releaseAudioSrc() {
  var a = _vo.audio;
  if (a) {
    try { a.pause(); } catch (e) {}
    a.removeAttribute('src');
    try { a.load(); } catch (e) {}
  }
  if (_vo.objUrl) { URL.revokeObjectURL(_vo.objUrl); _vo.objUrl = null; }
}

function _attachStream(res, seq) {
  var a = _vo.audio;
  var canStream = window.MediaSource && MediaSource.isTypeSupported('audio/mpeg') && res.body && res.body.getReader;

  if (!canStream) {
    return res.blob().then(function (blob) {
      if (seq !== _vo.seq) return;
      _vo.objUrl = URL.createObjectURL(blob);
      a.src = _vo.objUrl;
      _vo.audioInteiro = seq;
    });
  }

  var ms = new MediaSource();
  _vo.objUrl = URL.createObjectURL(ms);
  a.src = _vo.objUrl;

  ms.addEventListener('sourceopen', function () {
    if (seq !== _vo.seq) return;
    var sb;
    try { sb = ms.addSourceBuffer('audio/mpeg'); }
    catch (e) { console.warn('[Beka voz] MediaSource recusou mp3:', e); _finishSpeaking(seq, true); return; }

    var reader = res.body.getReader();
    var queue = [];
    var done = false;

    function pump() {
      if (seq !== _vo.seq) return;
      if (sb.updating) return;
      if (queue.length) {
        try { sb.appendBuffer(queue.shift()); }
        catch (e) { console.warn('[Beka voz] appendBuffer:', e); done = true; queue.length = 0; }
        return;
      }
      if (done && ms.readyState === 'open') { try { ms.endOfStream(); _vo.audioInteiro = seq; } catch (e) {} }
    }
    sb.addEventListener('updateend', pump);

    (function read() {
      reader.read().then(function (r) {
        if (seq !== _vo.seq) { try { reader.cancel(); } catch (e) {} return; }
        if (r.done) { done = true; pump(); return; }
        queue.push(r.value);
        pump();
        read();
      }).catch(function () {

        if (seq === _vo.seq) { done = true; pump(); }
      });
    })();
  }, { once: true });

  return Promise.resolve();
}

function _b64ParaBytes(b64) {
  var bin = atob(b64), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function _anotarMarcacao(sinc, al) {
  if (!sinc || !al || !Array.isArray(al.c) || !Array.isArray(al.s)) return;
  var n = Math.min(al.c.length, al.s.length);
  if (!n) return;

  if (sinc.inicios.length && (+al.s[0] || 0) + sinc.deslocamento < sinc.ultimo - 0.05) sinc.deslocamento = sinc.fim;
  var fins = Array.isArray(al.e) ? al.e : null;
  for (var i = 0; i < n; i++) {
    var t = (+al.s[i] || 0) + sinc.deslocamento;
    sinc.letras += String(al.c[i]);
    sinc.inicios.push(t);
    if (t > sinc.ultimo) sinc.ultimo = t;
    var f = fins && fins[i] != null ? (+fins[i] || 0) + sinc.deslocamento : t;
    if (f > sinc.fim) sinc.fim = f;
  }
  sinc.modo = 'marcacao';
}

function _attachStreamMarcado(res, seq, sinc) {
  var a = _vo.audio;
  var canStream = window.MediaSource && MediaSource.isTypeSupported('audio/mpeg') && res.body && res.body.getReader;
  var resto = '';
  function lerLinhas(txt, cadaAudio) {
    resto += txt;
    var partes = resto.split('\n');
    resto = partes.pop();
    partes.forEach(function (l) {
      if (!l.trim()) return;
      var o; try { o = JSON.parse(l); } catch (e) { return; }
      if (o.alinhamento) _anotarMarcacao(sinc, o.alinhamento);
      if (o.audio) { try { cadaAudio(_b64ParaBytes(o.audio)); } catch (e) {} }
    });
  }

  if (!canStream) {
    return res.text().then(function (txt) {
      if (seq !== _vo.seq) return;
      var pedacos = [];
      lerLinhas(txt + '\n', function (b) { pedacos.push(b); });
      _vo.objUrl = URL.createObjectURL(new Blob(pedacos, { type: 'audio/mpeg' }));
      a.src = _vo.objUrl;
    });
  }

  var ms = new MediaSource();
  _vo.objUrl = URL.createObjectURL(ms);
  a.src = _vo.objUrl;

  ms.addEventListener('sourceopen', function () {
    if (seq !== _vo.seq) return;
    var sb;
    try { sb = ms.addSourceBuffer('audio/mpeg'); }
    catch (e) { console.warn('[Beka voz] MediaSource recusou mp3:', e); _finishSpeaking(seq, true); return; }

    var reader = res.body.getReader();
    var dec = new TextDecoder();
    var queue = [];
    var done = false;
    var guardar = function (b) { queue.push(b); };

    function pump() {
      if (seq !== _vo.seq) return;
      if (sb.updating) return;
      if (queue.length) {
        try { sb.appendBuffer(queue.shift()); }
        catch (e) { console.warn('[Beka voz] appendBuffer:', e); done = true; queue.length = 0; }
        return;
      }
      if (done && ms.readyState === 'open') { try { ms.endOfStream(); _vo.audioInteiro = seq; } catch (e) {} }
    }
    sb.addEventListener('updateend', pump);

    (function read() {
      reader.read().then(function (r) {
        if (seq !== _vo.seq) { try { reader.cancel(); } catch (e) {} return; }
        if (r.done) { lerLinhas(dec.decode() + '\n', guardar); done = true; pump(); return; }
        lerLinhas(dec.decode(r.value, { stream: true }), guardar);
        pump();
        read();
      }).catch(function () {
        if (seq === _vo.seq) { done = true; pump(); }
      });
    })();
  }, { once: true });

  return Promise.resolve();
}

function bekaFalaTempo(seq) {
  if (!_vo.active || !isSpeak || seq !== _vo.seq) return null;
  if (!_vo.audio) return null;
  return _vo.audio.currentTime;
}

function _enterSpeaking(display) {
  isSpeak = true;
  _abrirEscutaAberta();
  setSt('speak', 'falando');
  document.body.classList.add('state-listening', 'state-speaking');
  if (window.BekaOrb) window.BekaOrb.setState('speaking');
  var os = document.getElementById('orbStatus'); if (os) os.textContent = 'falando...';
  var ab = document.getElementById('actionBtn'); if (ab) ab.classList.add('recording');
  if (_convMode) { _convPhase('speaking'); _convCaption('', ''); }
  else if (typeof showBekaBubble === 'function' && display) showBekaBubble(display);
  if (_vo.analyser && !_vo.raf) _vo.raf = requestAnimationFrame(_levelLoop);
}

function _finishSpeaking(seq, relisten, err) {
  if (seq !== undefined && seq !== _vo.seq) return;
  if (!_vo.active) return;
  _vo.active = false;
  var settle = _vo.settle;
  _vo.settle = null;
  if (_vo.sinc) {
    _vo.sinc.terminou = true;
    if (seq === undefined) _vo.sinc.interrompida = true;
    if (err) _vo.sinc.falhou = true;
    _vo.sinc = null;
  }
  isSpeak = false;
  _falaFimEm = Date.now();

  _esperaPergunta = seq !== undefined && !err && typeof BekaOferta !== 'undefined' && BekaOferta.terminaEmPergunta(_vo.texto);
  if (_esperaPergunta) {
    BekaOferta.perguntaTerminou();
    if (!_convMode) setTimeout(function () { if (_esperaPergunta && !isSpeak && !_rec) _abrirEscutaAberta(); }, 0);
  }
  _vozVolume(1);
  if (_vo.raf) { cancelAnimationFrame(_vo.raf); _vo.raf = 0; }
  if (window.BekaOrb && window.BekaOrb.setAudioLevel) window.BekaOrb.setAudioLevel(0);
  _releaseAudioSrc();
  if (typeof BekaLegenda !== 'undefined') BekaLegenda.parar();
  document.body.classList.remove('state-listening', 'state-speaking');
  var ab = document.getElementById('actionBtn'); if (ab) ab.classList.remove('recording');
  setSt('', 'pronto');
  if (window.BekaOrb) window.BekaOrb.setState('idle');
  var os = document.getElementById('orbStatus'); if (os) os.textContent = '';
  if (typeof hideBekaBubble === 'function') hideBekaBubble();

  if (relisten && _convMode) { _convPhase('listening'); _schedAutoListen(250); }
  if (settle) {
    if (err) settle.reject(err);
    else settle.resolve(seq === undefined ? { ok: false, interrupted: true } : { ok: true });
  }
}

var VOZ_ABAIXADA = 0.25;
function _vozVolume(v) {
  if (_vo.volume === v) return;
  _vo.volume = v;
  if (_vo.ganho && _vo.actx) {
    try { _vo.ganho.gain.setTargetAtTime(v, _vo.actx.currentTime, 0.04); } catch (e) { _vo.ganho.gain.value = v; }
  } else if (_vo.audio) {
    try { _vo.audio.volume = v; } catch (e) {}
  }
}
function _vozAbaixar(sim) {
  if (sim && !isSpeak) return;
  _vozVolume(sim ? VOZ_ABAIXADA : 1);
  if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) BekaDiag.log(sim ? 'fala por cima? a Beka abaixou a voz' : 'não era você: a voz da Beka voltou ao normal');
}

function stopSpeaking() {
  _vo.seq++;
  if (_vo.abort) { try { _vo.abort.abort(); } catch (e) {} _vo.abort = null; }
  _finishSpeaking(undefined, false);

  if (!_vo.iniciando && window.BekaApresentacao) window.BekaApresentacao.parar('fala_parada');
}

function _voiceErrorToast(code, message) {

  if (_vo.vozCaiu) return;
  _vo.vozCaiu = true;
  if (typeof showToast === 'function') showToast('A voz da Beka caiu — sigo só no texto.' + (code === 'no_credits' || code === 'quota_exceeded' ? ' Acabaram os créditos da ElevenLabs.' : ''), 'warn');
}

function _voiceError(code, message) {
  var e = new Error(message);
  e.code = code;
  return e;
}

function _speakCore(text, opts) {
  opts = opts || {};
  var spoken  = (typeof toSpeakableText === 'function') ? toSpeakableText(text) : String(text || '').trim();
  var display = (typeof toDisplayText === 'function') ? toDisplayText(text) : String(text || '');
  var sinc = opts.sincronia || null;
  if (opts.pensando) display = '';

  var pens = window.BekaPensandoVivo;
  if (!opts.pensando && pens) {
    pens.chegou();
    if (pens.tocando()) return pens.depois(function () { return _speakCore(text, opts); }, function () { if (sinc) { sinc.terminou = true; sinc.interrompida = true; } });
  }

  _vo.iniciando = true;
  stopSpeaking();
  _vo.iniciando = false;
  if (bekaLoginAberto()) {
    if (sinc) sinc.terminou = true;
    return Promise.resolve({ ok: true, calada: 'login' });
  }
  if (!spoken) {
    if (sinc) sinc.terminou = true;
    if (opts.relisten && _convMode) { _convPhase('listening'); _schedAutoListen(250); }
    return Promise.resolve({ ok: true, empty: true });
  }

  if (!opts.corpo || opts.pensando) { if (typeof BekaPraMim !== 'undefined') BekaPraMim.lembrarFala(spoken); }
  if (!opts.pensando) {
    _vo.texto = spoken;
    if (typeof BekaOferta !== 'undefined') BekaOferta.novaFala();
  }
  var seq = ++_vo.seq;
  if (opts.aoComecar) opts.aoComecar(seq);

  var legenda = typeof BekaLegenda === 'undefined' ? null
    : (opts.legenda || BekaLegenda.doTexto(spoken, function () { var d = _vo.audio && _vo.audio.duration; return _vo.audioInteiro === seq && isFinite(d) ? d : null; }));
  _vo.active = true;
  _vo.sinc = sinc;
  if (sinc) sinc.seq = seq;
  _ensureAudioGraph();
  var ctl = new AbortController();
  _vo.abort = ctl;

  return new Promise(function (resolve, reject) {
    _vo.settle = { seq: seq, resolve: resolve, reject: reject };

    var a = _vo.audio;
    var entrou = false;
    a.onplaying = function () {
      if (seq === _vo.seq && !entrou) {
        entrou = true; _enterSpeaking(display); _medirPrimeiraPalavra();

        if (typeof BekaLegenda !== 'undefined') BekaLegenda.comecar(seq, legenda);
      }
    };
    a.onended   = function () { _finishSpeaking(seq, opts.relisten); };
    a.onerror   = function () {
      if (seq !== _vo.seq || !_vo.active || !a.getAttribute('src')) return;
      console.warn('[Beka voz] erro ao tocar o áudio', a.error);
      _finishSpeaking(seq, opts.relisten, _voiceError('playback', 'Recebi o áudio, mas não consegui tocá-lo.'));
    };

    _ttsEndpoint().then(function (ep) {
      if (seq !== _vo.seq) return;
      return (opts.corpo ? opts.corpo(ep, ctl.signal) : fetch(ep.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Beka-Token': ep.token },
        body: JSON.stringify(sinc ? { text: spoken, timestamps: true } : { text: spoken }),
        signal: ctl.signal
      })).then(function (res) {
        if (seq !== _vo.seq || !res) return;
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (j) {
            throw _voiceError(j.error || ('http_' + res.status), j.message || ('Erro ' + res.status + ' na rota de voz.'));
          });
        }
        _vo.vozCaiu = false;
        var marcado = sinc && /ndjson/i.test(res.headers.get('content-type') || '');
        if (sinc && !marcado) { sinc.modo = 'estimativa'; sinc.motivo = 'a ElevenLabs não mandou a marcação de tempo'; }
        return (marcado ? _attachStreamMarcado(res, seq, sinc) : _attachStream(res, seq)).then(function () {
          if (seq !== _vo.seq) return;
          if (_vo.actx && _vo.actx.state === 'suspended') _vo.actx.resume();
          return a.play();
        });
      });
    }).catch(function (err) {
      if (seq !== _vo.seq || (err && err.name === 'AbortError')) return;
      console.warn('[Beka voz]', err && (err.code || ''), err && err.message);
      if (!err || !err.code) err = _voiceError('unknown', 'Não consegui falar agora — seguindo só no texto.');

      _finishSpeaking(seq, opts.relisten, err);
    });
  });
}

function _medirPrimeiraPalavra() {
  var m = window._bekaMedir;
  if (!m) return;
  window._bekaMedir = null;
  if (typeof BekaDiag === 'undefined') return;
  var agora = Date.now();
  BekaDiag.log('1ª palavra da Beka: ' + (m.faleiEm ? (agora - m.faleiEm) + ' ms depois do fim da sua fala · ' : '') +
    (agora - m.enviadoEm) + ' ms depois do envio' + (m.respostaEm ? ' (a resposta do Claude já tinha chegado inteira)' : ' (o Claude ainda estava respondendo)'));
}

function speak(text, sincronia) {
  var conv = _convMode;
  if (!bekaVoiceEnabled() && !conv) return;
  if (conv) {
    _convPhase('thinking');
    if (window.BekaOrb) window.BekaOrb.setState('thinking');
  }
  return _speakCore(text, { relisten: true, sincronia: sincronia || null }).catch(function (err) {
    _voiceErrorToast(err.code || 'unknown', err.message);

    if (conv && _convMode) {
      var shown = (typeof toDisplayText === 'function') ? toDisplayText(text) : String(text || '');
      _convCaption(shown, 'beka');
      _convNote('🔇 ' + (err.message || 'Não consegui falar agora.'));
    }
  });
}

function testBekaVoice(text) {
  return _speakCore(text, { relisten: false });
}

(function _migrateLegacyVoiceSettings() {
  var LEGACY_PREFS = ['ttsProvider', 'ttsVoice', 'ttsSpeed', 'ttsPitch', 'elevenlabsVoicesCache'];
  function drop(keys) { keys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); }

  setTimeout(function () {
    var api = window.bekaVoiceAPI;
    var oldKey = '', oldVoice = '';
    try { oldKey = localStorage.getItem('elevenlabsApiKey') || ''; oldVoice = localStorage.getItem('elevenlabsVoiceId') || ''; } catch (e) {}
    drop(LEGACY_PREFS);
    if ((!oldKey && !oldVoice) || !api) return;

    api.getSettings().then(function (st) {
      var payload = {};
      if (oldKey && !(st.key && st.key.source === 'settings')) payload.apiKey = oldKey;
      if (oldVoice && st.voiceSource !== 'settings') payload.voiceId = oldVoice;
      if (!payload.apiKey && !payload.voiceId) { drop(['elevenlabsApiKey', 'elevenlabsVoiceId']); return; }
      return api.saveSettings(payload).then(function (r) {
        var keptPlain = (r.warnings || []).some(function (w) { return w.code === 'encryption_unavailable'; });
        if (r.ok && !keptPlain) {
          drop(['elevenlabsApiKey', 'elevenlabsVoiceId']);
          console.info('[Beka voz] chave antiga da ElevenLabs migrada do navegador para o cofre criptografado.');
        }
      });
    }).catch(function (e) { console.warn('[Beka voz] migração da chave antiga adiada:', e && e.message); });
  }, 1500);
})();

Object.defineProperty(window, 'bekaIsSpeak', { get: function() { return isSpeak; }, configurable: true });
