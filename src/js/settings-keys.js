

(function () {
  'use strict';

  var LOCAL_KEYS = {
    claude: { input: 'apiKeyVisible',      verificar: true,  quem: 'do Claude' },
    groq:   { input: 'voiceKeyVisible',    verificar: true,  quem: 'da Groq' },
    gnews:  { input: 'gnewsApiKeyVisible', verificar: false, quem: 'do GNews' },
    github: { input: 'githubTokenVisible', verificar: true,  quem: 'do GitHub' }
  };
  var _estado = {};

  var MOTIVO = {
    formato:          'não parece completa. Copie de novo e cole.',
    sem_criptografia: 'não foi salva: este computador não oferece criptografia segura agora.',
    conferencia:      'não foi salva: o cofre não conferiu. Tente de novo.'
  };

  var STATUS_LABEL = {
    ok:        '✓ Conectado',
    rejected:  '✕ Chave recusada',
    checking:  'Verificando…',
    unknown:   'Salva · não verificada',
    none:      'Não configurado',
    not_found: '✕ Voz não encontrada'
  };

  var _voiceState = null;
  var _voiceInitial = { voiceId: '', provider: '', reservaVoiceId: '' };

  function cofre() { return window.bekaCofre || null; }
  function masked(last4) { return '••••' + last4; }
  function $(id) { return document.getElementById(id); }

  function renderStatus(name, status) {
    document.querySelectorAll('[data-sk-status="' + name + '"]').forEach(function (el) {
      el.textContent = STATUS_LABEL[status] || STATUS_LABEL.unknown;
      el.className = 'sk-status sk-' + (status === 'ok' ? 'ok' : (status === 'rejected' || status === 'not_found') ? 'bad' : 'muted');
    });
  }

  function resetInput(input) {
    if (!input) return;
    input.value = '';
    input.type = 'password';
    syncEye(input);
  }
  function syncEye(input) {
    var eye = input && input.parentNode && input.parentNode.querySelector('.sk-eye');
    if (!eye) return;
    var has = input.value.length > 0;
    eye.hidden = !has;
    if (!has) input.type = 'password';
    eye.classList.toggle('sk-eye-on', input.type === 'text');
    eye.setAttribute('aria-pressed', input.type === 'text' ? 'true' : 'false');
    eye.title = input.type === 'text' ? 'Ocultar o que você digitou' : 'Mostrar o que você digitou';
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('sk-input')) syncEye(e.target);
  });
  document.addEventListener('click', function (e) {
    var eye = e.target && e.target.closest && e.target.closest('.sk-eye');
    if (!eye) return;
    var input = eye.parentNode.querySelector('.sk-input');
    if (!input || !input.value) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    syncEye(input);
    input.focus();
  });

  function verifyLocal(name) {
    if (!cofre() || !LOCAL_KEYS[name].verificar) return Promise.resolve(null);
    renderStatus(name, 'checking');
    return cofre().testar(name).then(function (r) {
      if (r && r.estado) _estado[name] = r.estado;
      var st = (r && r.status) || 'unknown';
      renderStatus(name, st);
      return st;
    }).catch(function () { renderStatus(name, 'unknown'); return 'unknown'; });
  }

  function openLocal(name) {
    var def = LOCAL_KEYS[name];
    var input = $(def.input);
    var e = _estado[name] || {};
    resetInput(input);
    if (input) input.placeholder = e.configurada
      ? masked(e.final) + ' — salva. Digite uma nova para trocar.'
      : input.getAttribute('data-empty-placeholder') || 'Cole sua chave aqui';
    if (!e.configurada) { renderStatus(name, 'none'); return; }
    var st = e.status && e.status !== 'none' ? e.status : 'unknown';
    renderStatus(name, st);
    if (st === 'unknown' && def.verificar) verifyLocal(name);
  }

  window.bekaKeyStatusSet = function (name, status, estado) {
    if (estado) _estado[name] = estado;
    else if (_estado[name]) _estado[name].status = status;
    renderStatus(name, status);
  };

  function api() { return window.bekaVoiceAPI || null; }

  function renderVoice(state) {
    _voiceState = state;
    if (!state) return;

    var kin = $('elevenKeyInput');
    resetInput(kin);
    var k = state.key || {};
    if (kin) {
      kin.placeholder = k.configured
        ? masked(k.last4) + (k.source === 'env' ? ' — vinda do .env.local. Cole aqui para salvar.' : ' — salva. Digite uma nova para trocar.')
        : 'Cole sua chave aqui (sk_...)';
    }
    renderStatus('eleven', k.configured ? (k.status || 'unknown') : 'none');
    var srcEl = $('elevenKeySource');
    if (srcEl) {
      srcEl.textContent = !k.configured ? ''
        : k.source === 'env' ? 'Usando a chave do .env.local (reserva de desenvolvimento).'
        : 'Guardada criptografada neste computador.';
    }
    var clr = $('elevenKeyClear');
    if (clr) clr.hidden = !(k.configured && k.source === 'settings');
    var encWarn = $('elevenEncWarn');
    if (encWarn) encWarn.hidden = state.encryptionAvailable !== false;

    var sel = $('settVoiceProvider');
    if (sel) {
      sel.innerHTML = (state.providers || []).map(function (p) {
        return '<option value="' + p.id + '">' + p.label + '</option>';
      }).join('');
      sel.value = state.provider;
    }
    var vin = $('settVoiceId');
    if (vin) {
      vin.value = state.voiceSource === 'settings' ? state.voiceId : '';
      vin.placeholder = state.voiceSource === 'env'
        ? 'Usando o ID do .env.local: ' + state.voiceId
        : 'Cole o ID da voz';
    }
    renderStatus('voice', state.voiceId ? (state.voiceStatus || 'unknown') : 'none');
    _voiceInitial = { voiceId: vin ? vin.value : '', provider: state.provider };

    var res = state.reserva || {}, rk = res.key || {}, rkin = $('reservaKeyInput'), rvin = $('reservaVoiceId');
    resetInput(rkin);
    if (rkin) rkin.placeholder = rk.configured ? masked(rk.last4) + (rk.source === 'env' ? ' — vinda do .env. Cole aqui para salvar.' : ' — salva. Digite uma nova para trocar.') : 'Chave da conta reserva (sk_...)';
    if (rvin) { rvin.value = res.voiceSource === 'settings' ? res.voiceId : ''; rvin.placeholder = res.voiceSource === 'env' ? 'Usando o ID do .env: ' + res.voiceId : 'ID da voz na conta reserva'; }
    document.querySelectorAll('[data-sk-status="reserva"]').forEach(function (el) {
      var pronta = rk.configured && res.voiceId;
      el.textContent = pronta ? '✓ Reserva pronta' : rk.configured ? 'Falta o ID da voz' : res.voiceId ? 'Falta a chave' : 'Não configurado';
      el.className = 'sk-status ' + (pronta ? 'sk-ok' : 'sk-muted');
    });
    var rsrc = $('reservaSource'); if (rsrc) rsrc.textContent = !(rk.configured || res.voiceId) ? '' : (rk.source === 'env' || res.voiceSource === 'env') ? 'Parte vem do .env (alternativa); o que você salvar aqui tem prioridade.' : 'Guardada criptografada neste computador.';
    var rclr = $('reservaClear'); if (rclr) rclr.hidden = !(rk.source === 'settings' || res.voiceSource === 'settings');
    _voiceInitial.reservaVoiceId = rvin ? rvin.value : '';

    var muted = $('voiceMutedNote');
    if (muted) muted.hidden = (typeof bekaVoiceEnabled === 'function') ? bekaVoiceEnabled() : true;
    setTestStatus('', '');
  }

  function reservaDirty() {
    var rk = $('reservaKeyInput'), rv = $('reservaVoiceId');
    return !!((rk && rk.value.trim()) || (rv && rv.value.trim() !== _voiceInitial.reservaVoiceId));
  }
  function voiceDirty() { return reservaDirty() || voiceDirtyPrincipal(); }
  function voiceDirtyPrincipal() {
    var kin = $('elevenKeyInput'), vin = $('settVoiceId'), sel = $('settVoiceProvider');
    return !!((kin && kin.value.trim()) ||
      (vin && vin.value.trim() !== _voiceInitial.voiceId) ||
      (sel && sel.value && sel.value !== _voiceInitial.provider));
  }

  function setTestStatus(text, kind) {
    var el = $('voiceTestStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'sk-test-status' + (kind ? ' sk-' + kind : '');
  }

  function pintarBotaoGnews() {
    var gBtn = $('gnewsTestBtn');
    if (!gBtn) return;
    var gOk = !!(_estado.gnews && _estado.gnews.status === 'ok');
    gBtn.disabled = false;
    gBtn.textContent = gOk ? '✓ Conectado' : 'Testar conexão';
    gBtn.style.background = gOk ? 'rgba(24,201,138,0.15)' : 'var(--surface)';
    gBtn.style.color = gOk ? '#0a8a5c' : 'var(--text)';
  }

  window.bekaSettingsKeysOnOpen = function () {
    Object.keys(LOCAL_KEYS).forEach(function (n) { renderStatus(n, 'checking'); });
    var gStatus = $('gnewsStatus');
    if (gStatus) gStatus.textContent = '';
    if (cofre()) {
      cofre().estado().then(function (st) {
        _estado = (st && st.itens) || {};
        Object.keys(LOCAL_KEYS).forEach(openLocal);
        pintarBotaoGnews();
      }).catch(function () { Object.keys(LOCAL_KEYS).forEach(function (n) { renderStatus(n, 'unknown'); }); });
    }

    if (!api()) { renderStatus('eleven', 'unknown'); return; }
    renderStatus('eleven', 'checking');
    api().getSettings().then(renderVoice).catch(function (e) {
      console.warn('[Config voz]', e);
      renderStatus('eleven', 'unknown');
    });
  };

  window.bekaSettingsSaveKeys = async function (typed) {
    var tudoOk = true;
    var nomes = Object.keys(typed || {}).filter(function (n) { return LOCAL_KEYS[n] && typed[n]; });
    if (!nomes.length) return true;
    if (!cofre()) { showToast('Não consegui falar com o cofre do app para salvar as chaves.', 'error'); return false; }
    for (var i = 0; i < nomes.length; i++) {
      var name = nomes[i], r;
      try { r = await cofre().salvar(name, typed[name]); } catch (e) { r = { ok: false, motivo: 'conferencia' }; }
      if (r && r.estado) _estado[name] = r.estado;
      if (!r || !r.ok) {
        tudoOk = false;
        showToast('A chave ' + LOCAL_KEYS[name].quem + ' ' + (MOTIVO[r && r.motivo] || MOTIVO.conferencia), 'error');
        continue;
      }
      openLocal(name);
      if (LOCAL_KEYS[name].verificar) {
        (function (n) {
          verifyLocal(n).then(function (st) {
            if (st === 'rejected' && typeof showToast === 'function') showToast('A chave ' + LOCAL_KEYS[n].quem + ' foi recusada — confira em Chaves API.', 'error');
          });
        })(name);
      }
    }
    return tudoOk;
  };

  window.bekaSettingsSaveVoice = async function () {
    if (!voiceDirty()) return true;
    if (!api()) { showToast('Não consegui falar com o app para salvar a voz.', 'error'); return false; }

    if (reservaDirty()) {
      var rk = $('reservaKeyInput'), rv = $('reservaVoiceId'), rr;
      try { rr = await api().saveReserva({ voiceId: rv ? rv.value.trim() : undefined, apiKey: rk && rk.value.trim() ? rk.value.trim() : undefined }); }
      catch (e) { showToast('Erro ao salvar a voz reserva: ' + (e && e.message), 'error'); return false; }
      if (rr.state) renderVoice(rr.state);
      if (!rr.ok) { showToast(rr.message || 'Não consegui salvar a voz reserva.', 'error'); return false; }
      var renc = (rr.warnings || []).filter(function (w) { return w.code === 'encryption_unavailable'; })[0];
      if (renc) { showToast(renc.message, 'warn'); return false; }
      if (!voiceDirtyPrincipal()) { showToast('Voz reserva salva!', 'success'); return true; }
    }

    var kin = $('elevenKeyInput'), vin = $('settVoiceId'), sel = $('settVoiceProvider');
    var payload = {
      provider: sel ? sel.value : undefined,
      voiceId: vin ? vin.value.trim() : undefined,
      apiKey: kin && kin.value.trim() ? kin.value.trim() : undefined
    };
    renderStatus('eleven', 'checking');
    var r;
    try { r = await api().saveSettings(payload); }
    catch (e) { showToast('Erro ao salvar a voz: ' + (e && e.message), 'error'); return false; }

    if (r.state) renderVoice(r.state);
    if (typeof window.bekaResetLiveStt === 'function') window.bekaResetLiveStt();
    if (!r.ok) { showToast(r.message || 'Não consegui salvar a voz.', 'error'); return false; }

    var enc = (r.warnings || []).filter(function (w) { return w.code === 'encryption_unavailable'; })[0];
    if (enc) { showToast(enc.message, 'warn'); return false; }

    var st = r.state || {};
    if (st.key && st.key.status === 'rejected') { showToast('A ElevenLabs recusou essa chave. Confira e cole de novo.', 'error'); return false; }
    if (st.voiceStatus === 'not_found') { showToast('A chave funciona, mas não achei esse ID de voz. Confira em Voz e escuta.', 'warn'); return false; }
    showToast('Voz da Beka salva!', 'success');
    return true;
  };

  window.bekaSettingsClearReserva = function () {
    if (!api()) return;
    api().clearReserva().then(function (r) {
      if (r && r.state) renderVoice(r.state);
      showToast('Voz reserva removida deste computador.', 'success');
    });
  };
  window.bekaSettingsClearVoiceKey = function () {
    if (!api()) return;
    api().clearKey().then(function (r) {
      if (r && r.state) renderVoice(r.state);
      showToast('Chave da ElevenLabs removida deste computador.', 'success');
    });
  };

  window.bekaTestVoiceFromSettings = function () {
    var btn = $('voiceTestBtn');
    if (typeof testBekaVoice !== 'function') { setTestStatus('Motor de voz indisponível.', 'bad'); return; }
    var nome = (typeof getUserName === 'function') ? getUserName() : '';
    var frase = (nome && nome !== 'você') ? 'Oi, ' + nome + '. Esta é a minha nova voz.' : 'Oi! Esta é a minha nova voz.';

    if (btn) btn.disabled = true;
    setTestStatus(voiceDirty() ? 'Tocando o que já está salvo — salve para testar o que você digitou…' : 'Falando…', 'muted');

    testBekaVoice(frase).then(function (r) {
      setTestStatus(r && r.interrupted ? 'Teste interrompido.' : '✓ Funcionou!', r && r.interrupted ? 'muted' : 'ok');
    }).catch(function (err) {
      setTestStatus(err && err.message ? err.message : 'Não consegui falar agora.', 'bad');
    }).then(function () {
      if (btn) btn.disabled = false;

      if (api()) api().getSettings().then(function (st) {
        var keep = $('voiceTestStatus') ? $('voiceTestStatus').textContent : '';
        var cls = $('voiceTestStatus') ? $('voiceTestStatus').className : '';
        var typedKey = $('elevenKeyInput') ? $('elevenKeyInput').value : '';
        var typedVoice = $('settVoiceId') ? $('settVoiceId').value : '';
        var typedRK = $('reservaKeyInput') ? $('reservaKeyInput').value : '', typedRV = $('reservaVoiceId') ? $('reservaVoiceId').value : '';
        renderVoice(st);

        if (typedKey && $('elevenKeyInput')) { $('elevenKeyInput').value = typedKey; syncEye($('elevenKeyInput')); }
        if ($('settVoiceId')) $('settVoiceId').value = typedVoice;
        if (typedRK && $('reservaKeyInput')) { $('reservaKeyInput').value = typedRK; syncEye($('reservaKeyInput')); }
        if ($('reservaVoiceId')) $('reservaVoiceId').value = typedRV;
        var el = $('voiceTestStatus'); if (el) { el.textContent = keep; el.className = cls; }
      }).catch(function () {});
    });
  };
})();
