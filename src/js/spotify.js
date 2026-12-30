var SpotifyPlayer = (function () {
  'use strict';

  var REDIRECT = 'http://127.0.0.1:8765/callback';

  var _token        = false;
  var _deviceId     = null;
  var _player       = null;
  var _duration     = 0;
  var _position     = 0;
  var _playing      = false;
  var _pollTimer    = null;
  var _seeking      = false;
  var _volume       = null;
  var _temVolume    = true;
  var _duck         = null;
  var _now          = { track: '', artist: '' };

  var ART_PLACEHOLDER =
    '<svg class="cam-art-ph" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';

  function _toast(msg, type) { if (typeof showToast === 'function') showToast(msg, type || 'success'); }
  function _sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function _el(id) { return document.getElementById(id); }

  function _lerEstado() {
    try { _token = !!(window.bekaSpotifyAPI && window.bekaSpotifyAPI.estado().conectado); }
    catch (e) { _token = false; }
  }

  function _clientId() { return (localStorage.getItem('sp_client_id') || '').trim(); }

  function isConnected() { return !!_token; }

  async function _freshToken() {
    if (!_token) return null;
    try { return (await window.bekaSpotifyAPI.tokenAcesso()) || null; }
    catch (e) { return null; }
  }

  function _logout(silent) {
    _token = false;
    try { window.bekaSpotifyAPI.desconectar(); } catch (e) {}
    _stopPolling();
    if (_player) { try { _player.disconnect(); } catch (e) {} _player = null; }
    _deviceId = null;
    _setStatus(false);
    _renderOff();
    if (!silent) _toast('Spotify desconectado.');
  }

  async function _api(method, path, body) {
    if (!_token) { var e0 = new Error('not authenticated'); e0.status = 401; throw e0; }
    var r = await window.bekaSpotifyAPI.api(method, path, body);
    if (r && r.ok) return r.json || {};
    if (r && r.desconectado) {

      _logout(true);
      _toast('O Spotify desconectou. Clique no card pra conectar de novo.', 'error');
    }
    var err = new Error((r && r.mensagem) || 'erro');
    err.status = r && r.status;
    err.reason = r && r.reason;
    throw err;
  }

  function _explain(err) {
    if (!err) return 'Erro no Spotify.';
    if (err.reason === 'PREMIUM_REQUIRED' || (err.status === 403 && /premium/i.test(err.message)))
      return 'Pra Beka controlar o Spotify precisa ser conta Premium.';
    if (err.status === 401) return 'Conecte o Spotify primeiro (clique no card).';
    if (err.status === 403) return 'O Spotify recusou o comando (' + err.message + ').';
    if (err.status === 404 || err.reason === 'NO_ACTIVE_DEVICE')
      return 'Não achei nenhum Spotify aberto. Abra o app do Spotify e tente de novo.';
    if (err.status === 429) return 'Spotify pediu pra ir com calma — tenta de novo em alguns segundos.';
    return 'Erro no Spotify: ' + err.message;
  }

  function _setCardState(state) {
    var p = _el('ambPlayer');
    if (p) p.setAttribute('data-state', state);
  }

  function _setTexts(title, sub) {
    var t = _el('ambTrack'), a = _el('ambArtist');
    if (t) { t.textContent = title; t.title = title; }
    if (a) { a.textContent = sub;   a.title = sub; }
  }

  function _resetArt() {
    var art = _el('ambArt');
    if (art && !art.querySelector('.cam-art-ph')) art.innerHTML = ART_PLACEHOLDER;
  }

  function _renderOff(connecting) {
    _now = { track: '', artist: '' };
    _setCardState(connecting ? 'connecting' : 'off');
    _setTexts(connecting ? 'Conectando…' : 'Conectar Spotify',
              connecting ? 'Termine o login no navegador' : 'Clique pra entrar com sua conta');
    _resetArt();
    _updateProgressSlider(0, 0);
  }

  function _renderIdle() {
    _now = { track: '', artist: '' };
    _playing = false;
    _setCardState('idle');
    _setTexts('Nada tocando', 'Peça pra Beka: “toca…”');
    _resetArt();
    _updateProgressSlider(0, 0);
  }

  function _updateProgressSlider(posMs, durMs) {
    var sl = _el('spProgress');
    if (!sl) return;
    var pct = durMs ? Math.min(100, Math.max(0, posMs / durMs * 100)) : 0;
    sl.value = pct;
    sl.style.setProperty('--sp-pct', pct + '%');
  }

  function _updateAmbientPlayer(item, paused, posMs, durMs) {
    if (!item) return;
    var name    = item.name || '';
    var artists = (item.artists || []).map(function (a) { return a.name; }).join(', ')
                  || (item.show && item.show.name) || (item.owner && item.owner.display_name) || '';
    var images  = (item.album && item.album.images) || item.images || [];

    var img     = images.length ? (images[images.length - 2] || images[0]).url : null;

    _now = { track: name, artist: artists };
    _setTexts(name, artists);
    _setCardState(paused ? 'paused' : 'playing');

    var artEl = _el('ambArt');
    if (artEl) {
      if (img) {
        var cur = artEl.querySelector('img');
        if (!cur || cur.getAttribute('src') !== img) {
          artEl.innerHTML = '<img alt="" src="' + img.replace(/"/g, '&quot;') + '">';
        }
      } else {
        _resetArt();
      }
    }
    if (!_seeking && posMs !== undefined) _updateProgressSlider(posMs, durMs || _duration);

    var amb = _el('chatAmbient');
    if (amb && name) {
      amb.classList.add('spotify-inline');
      amb.classList.remove('spotify-full');
    }
  }

  function _setStatus(connected) {
    var el  = _el('spStatus');
    var btn = _el('spConnectBtn');
    var dis = _el('spDisconnectWrap');
    if (el)  el.textContent  = connected ? '🟢 Conectado' : '⚪ Desconectado';
    if (btn) {
      btn.textContent      = connected ? '✓ Spotify conectado' : '🎵 Conectar Spotify';
      btn.style.background = connected ? 'rgba(29,185,84,.12)' : 'var(--surface)';
      btn.style.color      = connected ? '#1DB954' : 'var(--text)';
    }
    if (dis) dis.style.display = connected ? '' : 'none';
  }

  async function _pollPlayback() {
    if (_seeking || !_token) return;
    try {
      var state = await _api('GET', '/me/player?additional_types=episode');
      if (!state || !state.item) {
        _renderIdle();
        return;
      }
      _duration = state.item.duration_ms || 0;
      _position = state.progress_ms || 0;
      _playing  = !!state.is_playing;
      if (state.device && typeof state.device.volume_percent === 'number') _volume = state.device.volume_percent;
      if (state.device) _temVolume = state.device.supports_volume !== false;
      _updateAmbientPlayer(state.item, !state.is_playing, _position, _duration);
    } catch (e) {
      if (e.status === 401 && !_token) _renderOff();
    }
  }

  function _startPolling() {
    if (_pollTimer) return;
    _pollPlayback();
    _pollTimer = setInterval(_pollPlayback, 2500);
  }

  function _stopPolling() {
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  }

  function _initSDK() {
    if (_player) return;
    window.onSpotifyWebPlaybackSDKReady = function () {
      try {
        _player = new Spotify.Player({
          name: 'Beka',
          getOAuthToken: async function (cb) { cb(await _freshToken() || ''); },
          volume: 0.8
        });
      } catch (e) { _player = null; return; }
      _player.addListener('ready',     function (ref) { _deviceId = ref.device_id; });
      _player.addListener('not_ready', function ()    { _deviceId = null; });
      ['initialization_error', 'authentication_error', 'account_error'].forEach(function (ev) {
        _player.addListener(ev, function () { _deviceId = null; });
      });
      _player.addListener('player_state_changed', function (state) {
        if (!state || _seeking) return;
        _duration = state.duration || 0;
        _position = state.position || 0;
        _playing  = !state.paused;
        _updateAmbientPlayer(state.track_window.current_track, state.paused, _position, _duration);
      });
      _player.connect();
    };
    if (!_el('sp-sdk')) {
      var s = document.createElement('script');
      s.id = 'sp-sdk'; s.src = 'https://sdk.scdn.co/spotify-player.js';
      document.head.appendChild(s);
    } else if (window.Spotify) {
      window.onSpotifyWebPlaybackSDKReady();
    }
  }

  async function connect() {
    var cid = _clientId();
    if (!cid) {
      _toast('Cole o Client ID do Spotify em Configurações → Conexões.', 'error');
      if (typeof openSettings === 'function') {
        openSettings();
        if (typeof _switchSettingsTab === 'function') _switchSettingsTab('conexoes');
        setTimeout(function () { var i = _el('spClientId'); if (i) i.focus(); }, 80);
      }
      return;
    }
    _renderOff(true);
    var r;
    try { r = await window.bekaSpotifyAPI.conectar(cid); }
    catch (e) { r = { ok: false, motivo: 'erro', mensagem: e.message }; }

    if (r && r.ok) {
      _token = true;
      _setStatus(true);
      _renderIdle();
      _initSDK();
      _startPolling();
      _toast('Spotify conectado! 🎵');
      return;
    }
    _lerEstado();
    if (_token) { _renderIdle(); return; }
    _renderOff();
    var motivo = r && r.motivo;
    if (motivo === 'cancelado')          _toast('Login do Spotify cancelado.', 'error');
    else if (motivo === 'porta_ocupada') _toast('A porta 8765 está ocupada por outro programa — feche-o e tente de novo.', 'error');
    else if (motivo === 'tempo')         _toast('O login do Spotify não voltou. Confira se o Redirect URI ' + REDIRECT + ' está cadastrado no seu app do Spotify Developer.', 'error');
    else if (motivo === 'client_id')     _toast('Esse Client ID do Spotify não parece certo. Confira em Configurações → Conexões.', 'error');
    else                                 _toast('Erro no login do Spotify: ' + ((r && r.mensagem) || 'resposta inválida'), 'error');
  }

  function disconnect() { _logout(false); }

  async function _getDevices() {
    try { var d = await _api('GET', '/me/player/devices'); return (d && d.devices) || []; }
    catch (e) { return []; }
  }

  function _pickDevice(list) {
    if (!list.length) return null;
    var usable = list.filter(function (d) { return !d.is_restricted; });
    if (!usable.length) return null;
    return usable.find(function (d) { return d.is_active; })
        || usable.find(function (d) { return d.id === _deviceId; })
        || usable.find(function (d) { return d.type === 'Computer'; })
        || usable[0];
  }

  async function _ensureDevice() {
    var dev = _pickDevice(await _getDevices());
    if (dev) return dev.id;

    _toast('Abrindo o Spotify…');
    try { await window.bekaSpotifyAPI.abrirApp(); } catch (e) {}
    for (var i = 0; i < 15; i++) {
      await _sleep(1000);
      dev = _pickDevice(await _getDevices());
      if (dev) return dev.id;
    }
    return null;
  }

  async function _startOn(devId, body) {
    var path = '/me/player/play?device_id=' + encodeURIComponent(devId);
    try {
      await _api('PUT', path, body);
    } catch (e) {

      if (e.status === 404 || e.status === 502 || e.reason === 'NO_ACTIVE_DEVICE') {
        await _api('PUT', '/me/player', { device_ids: [devId], play: false });
        await _sleep(800);
        await _api('PUT', path, body);
      } else {
        throw e;
      }
    }
  }

  var _TIPOS = {
    musica: 'track', 'música': 'track', track: 'track', faixa: 'track',
    artista: 'artist', artist: 'artist', banda: 'artist',
    album: 'album', 'álbum': 'album',
    playlist: 'playlist', lista: 'playlist',
    curtidas: 'liked', liked: 'liked', favoritas: 'liked'
  };

  function _norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }

  async function _findMyPlaylist(query) {
    var q = _norm(query);
    if (!q) return null;
    try {
      var res = await _api('GET', '/me/playlists?limit=50');
      var items = (res.items || []).filter(Boolean);
      return items.find(function (p) { return _norm(p.name) === q; })
          || items.find(function (p) { return _norm(p.name).indexOf(q) !== -1; })
          || null;
    } catch (e) { return null; }
  }

  async function _search(query, type) {
    var res = await _api('GET', '/search?q=' + encodeURIComponent(query) + '&type=' + type + '&limit=5');
    var bucket = res[type + 's'];
    var items  = (bucket && bucket.items || []).filter(Boolean);
    return items[0] || null;
  }

  async function _resolve(query, kind) {
    if (kind === 'liked') {
      var lib = await _api('GET', '/me/tracks?limit=50');
      var uris = (lib.items || []).map(function (i) { return i.track && i.track.uri; }).filter(Boolean);
      if (!uris.length) return null;
      var first = lib.items[0].track;
      return { body: { uris: uris }, preview: first, label: 'suas músicas curtidas', shuffle: true };
    }
    if (kind === 'playlist') {
      var mine = await _findMyPlaylist(query);
      var pl   = mine || await _search(query, 'playlist');
      if (!pl) return null;
      return { body: { context_uri: pl.uri }, preview: { name: pl.name, images: pl.images, owner: pl.owner }, label: 'a playlist ' + pl.name };
    }
    if (kind === 'artist') {
      var ar = await _search(query, 'artist');
      if (!ar) return null;
      return { body: { context_uri: ar.uri }, preview: { name: ar.name, images: ar.images, artists: [{ name: 'Artista' }] }, label: ar.name };
    }
    if (kind === 'album') {
      var al = await _search(query, 'album');
      if (!al) return null;
      return { body: { context_uri: al.uri }, preview: al, label: 'o álbum ' + al.name };
    }
    var tr = await _search(query, 'track');
    if (!tr) return null;
    return { body: { uris: [tr.uri] }, preview: tr, label: tr.name };
  }

  async function play(query, tipo) {
    if (!_token) {
      _toast('Conecte o Spotify primeiro — clique no card do Spotify.', 'error');
      _renderOff();
      return false;
    }
    var kind = _TIPOS[_norm(tipo)] || 'track';
    if (kind !== 'liked' && !_norm(query)) { _toast('O que você quer ouvir?', 'error'); return false; }

    try {
      var target = await _resolve(query, kind);
      if (!target) { _toast('Não encontrei "' + query + '" no Spotify.', 'error'); return false; }

      var devId = await _ensureDevice();
      if (!devId) {
        _toast('Não achei o Spotify aberto. Abra o app (ou open.spotify.com) e peça de novo.', 'error');
        return false;
      }
      if (target.shuffle) { try { await _api('PUT', '/me/player/shuffle?state=true&device_id=' + encodeURIComponent(devId)); } catch (e) {} }
      await _startOn(devId, target.body);

      _updateAmbientPlayer(target.preview, false, 0, target.preview.duration_ms || 0);
      _playing = true;
      setTimeout(_pollPlayback, 900);
      _startPolling();
      return true;
    } catch (e) {
      console.error('SpotifyPlayer.play:', e);
      _toast(_explain(e), 'error');
      return false;
    }
  }

  function playTrack(query) { return play(query, 'musica'); }

  async function pause() {
    try {
      await _api('PUT', '/me/player/pause');
      _playing = false;
      _setCardState('paused');
    } catch (e) {
      if (_player) { try { _player.pause(); return; } catch (x) {} }
      if (e.status !== 403) _toast(_explain(e), 'error');
    }
  }

  async function resume() {
    if (!_token) { connect(); return; }
    try {
      var state = null;
      try { state = await _api('GET', '/me/player'); } catch (e) {}
      if (state && state.device && state.device.id) {
        await _api('PUT', '/me/player/play?device_id=' + encodeURIComponent(state.device.id));
      } else {
        var devId = await _ensureDevice();
        if (!devId) { _toast('Não achei o Spotify aberto. Abra o app e tente de novo.', 'error'); return; }

        await _api('PUT', '/me/player', { device_ids: [devId], play: true });
      }
      _playing = true;
      _setCardState('playing');
      setTimeout(_pollPlayback, 700);
      _startPolling();
    } catch (e) {
      if (_player) { try { _player.resume(); return; } catch (x) {} }
      _toast(_explain(e), 'error');
    }
  }

  async function pauseOrResume() {
    if (!_token) { connect(); return; }
    if (_playing) return pause();
    return resume();
  }

  async function skipNext() {
    if (!_token) { connect(); return; }
    try { await _api('POST', '/me/player/next'); setTimeout(_pollPlayback, 600); }
    catch (e) { if (_player) _player.nextTrack(); else _toast(_explain(e), 'error'); }
  }

  async function skipPrev() {
    if (!_token) { connect(); return; }
    try { await _api('POST', '/me/player/previous'); setTimeout(_pollPlayback, 600); }
    catch (e) { if (_player) _player.previousTrack(); else _toast(_explain(e), 'error'); }
  }

  async function setVolume(pct) {
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    if (!isFinite(pct)) return false;
    _soltarDuck();
    try {
      await _api('PUT', '/me/player/volume?volume_percent=' + pct);
      _volume = pct;
      _toast('Volume ' + pct + '%');
      return true;
    } catch (e) { _toast(_explain(e), 'error'); return false; }
  }

  function _soltarDuck() {
    if (_duck && _duck.timer) clearInterval(_duck.timer);
    _duck = null;
  }
  async function _volumeQuieto(pct) {
    await _api('PUT', '/me/player/volume?volume_percent=' + pct);
    _volume = pct;
  }
  async function abaixarParaOuvir() {
    if (_duck) {
      if (_duck.timer) { clearInterval(_duck.timer); _duck.timer = null; }
      return;
    }
    if (!_token || !_playing || !_temVolume || typeof BekaEscuta === 'undefined') return;
    var de = _volume, para = BekaEscuta.volumeParaOuvir(de);
    if (para == null) return;
    var d = _duck = { de: de, para: para, timer: null };
    try { await _volumeQuieto(para); }
    catch (e) { if (_duck === d) _duck = null; }
  }

  function voltarDepoisDeOuvir(livre) {
    var d = _duck;
    if (!d || d.timer) return;
    var inicio = Date.now(), livreDesde = 0;
    d.timer = setInterval(function () {
      if (_duck !== d) { clearInterval(d.timer); return; }
      var agora = Date.now();
      if (livre && !livre() && agora - inicio < 90000) { livreDesde = 0; return; }
      if (!livreDesde) livreDesde = agora;
      if (agora - livreDesde < 1500 && agora - inicio < 90000) return;
      clearInterval(d.timer);
      _duck = null;
      if (_volume != null && Math.abs(_volume - d.para) > 3) return;
      _volumeQuieto(d.de).catch(function () {});
    }, 500);
  }

  async function _volumeStep(delta) {
    if (_volume == null) {
      try { var s = await _api('GET', '/me/player'); if (s && s.device) _volume = s.device.volume_percent; } catch (e) {}
    }
    return setVolume((_volume == null ? 50 : _volume) + delta);
  }

  async function seek(pct) {
    if (!_duration) return;
    _seeking = true;
    var ms = Math.round(pct / 100 * _duration);
    _updateProgressSlider(ms, _duration);
    try { await _api('PUT', '/me/player/seek?position_ms=' + ms); } catch (e) {}
    setTimeout(function () { _seeking = false; }, 600);
  }

  function control(cmd, valor) {
    var c = _norm(cmd).replace(/\s+/g, '_');
    if (!_token) { _toast('Conecte o Spotify primeiro — clique no card do Spotify.', 'error'); return; }
    if (/^(pausa|pausar|parar|para|stop)$/.test(c))                    return pause();
    if (/^(continua|continuar|play|retomar|despausar)$/.test(c))       return resume();
    if (/^(proxima|pular|next|avancar)$/.test(c))                      return skipNext();
    if (/^(anterior|voltar|previous)$/.test(c))                        return skipPrev();
    if (/^(aumentar_volume|mais_alto|volume_up)$/.test(c))             return _volumeStep(15);
    if (/^(diminuir_volume|mais_baixo|volume_down|abaixar)$/.test(c))  return _volumeStep(-15);
    if (/^(volume|definir_volume)$/.test(c) && valor != null)          return setVolume(parseFloat(valor));
  }

  function cardClick(ev) {
    if (ev && ev.target && ev.target.closest && ev.target.closest('button, input')) return;
    if (!_token) connect();
  }

  async function dispositivos() { return _token ? await _getDevices() : []; }

  async function transferir(devId) {
    if (!_token || !devId) return false;
    try {
      await _api('PUT', '/me/player', { device_ids: [devId], play: !!_playing });
      setTimeout(_pollPlayback, 1200);
      return true;
    } catch (e) { _toast(_explain(e), 'error'); return false; }
  }

  function status() {
    return { connected: !!_token, playing: _playing, track: _now.track, artist: _now.artist };
  }

  function init() {
    _lerEstado();
    if (_token) {
      _setStatus(true);
      _renderIdle();
      _initSDK();
      _startPolling();
    } else {
      _setStatus(false);
      _renderOff();
    }
  }

  return {
    init: init, connect: connect, disconnect: disconnect, isConnected: isConnected, status: status,
    play: play, playTrack: playTrack, pause: pause, resume: resume, pauseOrResume: pauseOrResume,
    skipNext: skipNext, skipPrev: skipPrev, seek: seek, setVolume: setVolume,
    abaixarParaOuvir: abaixarParaOuvir, voltarDepoisDeOuvir: voltarDepoisDeOuvir,
    control: control, cardClick: cardClick, dispositivos: dispositivos, transferir: transferir
  };
})();
