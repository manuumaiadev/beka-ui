

Acoes.permitir(
  'goView', 'openSettings', 'closeSettings', '_switchSettingsTab', 'saveSettings', 'setTheme',
  'bekaJanela.minimizar', 'bekaJanela.maximizar', 'bekaJanela.fechar',
  'SpotifyPlayer.cardClick', 'SpotifyPlayer.skipPrev', 'SpotifyPlayer.pauseOrResume',
  'SpotifyPlayer.skipNext', 'SpotifyPlayer.connect', 'SpotifyPlayer.disconnect', 'SpotifyPlayer.seek',
  'toggleChatDrawer', 'toggleConvMode', 'toggleVoiceOut', 'toggleChatCollapse', 'closeCentralView',
  'openAttach', 'handleDictBtn', 'handleFile', 'clearAttach', 'handleInputKeydown', 'handleInputKeyup',
  'onInputChange', 'handleActionBtn', 'closeKanban', 'kbAddColuna', 'kbArquivarProjeto',
  'connectWhatsApp',
  'closeNewsOverview', 'closeNewsModal', 'closeEmailModal',
  'bekaTestVoiceFromSettings', 'bekaSetSttProvider', 'bekaSetSttReserva', 'bekaSettingsClearVoiceKey', 'bekaSettingsClearReserva',
  'testGnewsConnection', 'dismissAlarm', 'snoozeAlarm', 'skipLogin'
);
Acoes.registrar({
  salvarSpotifyClientId: function (el) { localStorage.setItem('sp_client_id', el.value.trim()); },
  copiarRedirectSpotify: function (el) {
    navigator.clipboard.writeText(el.textContent);
    showToast('Redirect URI copiado!', 'success');
  }
});

var viewTitles = {
  pessoal: 'Pessoal', inicio: 'Início', trabalho: 'Trabalho', saude: 'Monitoramento',
  social: 'Comunicação', financeiro: 'Financeiro',
  projetos: 'Projetos',
  dashboard: 'Pessoal', agenda: 'Agenda', fin: 'Financeiro'
};

var _SCROLL_AREAS = ['pessoal','inicio','trabalho','projetos','saude','social','financeiro'];

var _OVERLAY_VIEWS = [];

var _AREA_ALIAS = {
  dashboard: 'pessoal', fin: 'financeiro', hobbies: 'saude'
};

var _AREA_TO_VW = {
  pessoal: 'dashboard', trabalho: 'trabalho', saude: 'saude',
  social: 'social', financeiro: 'fin'
};
var _renderedSections = {};
var _currentScrollArea = 'pessoal';
var _overlayActive = false;

function _setTopbar(key) {
  var ids = ['dashboard','pessoal','trabalho','saude','social','financeiro','fin'];
  ids.forEach(function(id) {
    var el = document.getElementById('topbar-' + id);
    if (el) el.style.display = 'none';
  });
  var tb = document.getElementById('topbar-' + key);
  if (tb) tb.style.display = 'flex';
}

function _setTitle(name) {
  var el = document.getElementById('mainViewTitle');
  if (el) el.textContent = viewTitles[name] || name;
}

function _setSidebarActive(area) {
  document.querySelectorAll('.sb-nav[data-view]').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.view === area);
  });
}

function _setDotsActive(area) {
  document.querySelectorAll('.nav-dot[data-area]').forEach(function(dot) {
    dot.classList.toggle('active', dot.dataset.area === area);
  });
}

function _renderSection(area) {
  if (_renderedSections[area]) return;
  _renderedSections[area] = true;
  if (area === 'saude'      && typeof renderSaude     === 'function') renderSaude();
  if (area === 'financeiro' && typeof renderFin       === 'function') renderFin();
}

function _hideOverlays() {
  _OVERLAY_VIEWS.forEach(function(v) {
    var el = document.getElementById('vw-' + v);
    if (el) el.style.display = 'none';
  });
  _overlayActive = false;
  if (typeof closeCentralView === 'function') closeCentralView();
  var amb = document.getElementById('chatAmbient');
  var _pl = document.getElementById('ambPlayer'); var _ps = _pl && _pl.getAttribute('data-state'); var isPlaying = _ps === 'playing' || _ps === 'paused';
  if (amb && !isPlaying) amb.classList.remove('spotify-inline');
  var col = document.getElementById('chatCol');
  if (col) col.classList.remove('chat-col--wide');
}

function _rgbToHex(rgb) {
  return '#' + rgb.map(function(v) {
    return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2);
  }).join('');
}
function _getClimateGradient() {

  var c = (typeof _getPessoalColors === 'function') ? _getPessoalColors() : null;
  if (!c) return 'linear-gradient(135deg, #26215c, #1a1650)';
  return 'linear-gradient(135deg, ' + _rgbToHex(c.from) + ', ' + _rgbToHex(c.to) + ')';
}
function _updateBgGradient(area) {
  var bg = document.getElementById('bg-layer');
  if (!bg) return;
  var c = (typeof _getAreaColors === 'function') ? _getAreaColors(area) : null;
  if (!c) { bg.style.background = _getClimateGradient(); return; }
  bg.style.background = 'linear-gradient(' + (_isDark() ? '135deg' : '180deg') + ', ' + _rgbToHex(c.from) + ', ' + _rgbToHex(c.to) + ')';
}

var _COLORS_DARK = {
  trabalho:   { from:[6,18,32],   to:[3,10,20]   },
  saude:      { from:[32,8,16],   to:[20,4,10]   },
  social:     { from:[6,16,2],    to:[3,10,1]    },
  financeiro: { from:[24,14,2],   to:[14,8,1]    }
};
var _PESSOAL_DARK = {
  night:  { from:[8,6,20],    to:[4,3,12]   },
  storm:  { from:[10,10,8],   to:[6,6,4]    },
  rain:   { from:[10,16,28],  to:[5,9,18]   },
  cloud:  { from:[14,14,18],  to:[8,8,12]   },
  sunny:  { from:[6,18,40],   to:[3,10,24]  }
};

// Tema claro: céu azul em degradê (mais azul no alto, claro embaixo); as nuvens leves vêm do CSS (#bg-layer::before).
// Chuva/nublado/tempestade deixam o céu um pouco mais acinzentado. Todas as áreas usam o mesmo céu.
var _CEU = { from:[96,170,240], to:[216,236,252] };
var _COLORS_LIGHT = { trabalho: _CEU, saude: _CEU, social: _CEU, financeiro: _CEU };
var _PESSOAL_LIGHT = {
  night:  { from:[84,142,218],  to:[196,220,244] },
  storm:  { from:[120,146,178], to:[206,218,232] },
  rain:   { from:[112,160,210], to:[208,225,242] },
  cloud:  { from:[110,168,226], to:[212,230,246] },
  sunny:  _CEU
};
function _isDark() {
  return document.body.classList.contains('dark') || document.documentElement.classList.contains('dark');
}
function _getPessoalColors() {
  var desc = (typeof wCache !== 'undefined' && wCache && wCache.desc || '')
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  var h   = new Date().getHours();
  var set = _isDark() ? _PESSOAL_DARK : _PESSOAL_LIGHT;
  if (h < 6 || h >= 19)                                        return set.night;
  if (/tempest|storm|trovao/.test(desc))                        return set.storm;
  if (/chuva|rain|drizzle|garoa/.test(desc))                    return set.rain;
  if (/nublad|cloud|overcast|coberto|parcial|fog|neblin|nevoa/.test(desc)) return set.cloud;
  return set.sunny;
}
function _getAreaColors(area) {
  if (area === 'pessoal') return _getPessoalColors();
  var palette = _isDark() ? _COLORS_DARK : _COLORS_LIGHT;
  return palette[area] || _getPessoalColors();
}

function goView(name) {
  var resolved = _AREA_ALIAS[name] || name;

  if (resolved === 'agenda' || resolved === 'lembr' || resolved === 'lembretes') {
    if (typeof openCentralView === 'function') openCentralView('agenda');
    return;
  }

  _hideOverlays();
  var area = (_SCROLL_AREAS.indexOf(resolved) !== -1) ? resolved : 'pessoal';
  var sec = document.getElementById('sec-' + area);
  if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });

  _setSidebarActive(area);
  _setDotsActive(area);
  _setTitle(area);
  _setTopbar(area);
  _renderSection(area);
  _currentScrollArea = area;

}

var BEKA_PW = 360, BEKA_PH = 520, BEKA_SIZE = 56;

function _bekaPanelPosition() {
  var panel = document.getElementById('bekaPanel');
  var sb    = document.getElementById('sbBekaBtn');
  if (!panel || !sb) return;
  var r  = sb.getBoundingClientRect();
  var vh = window.innerHeight;

  var idealTop = r.top + r.height / 2 - BEKA_PH / 2;
  var top = Math.max(8, Math.min(vh - BEKA_PH - 8, idealTop));
  panel.style.top = top + 'px';
}

function toggleBekaPanel() {
  var panel = document.getElementById('bekaPanel');
  if (!panel) return;
  panel.classList.contains('open') ? closeBekaPanel() : openBekaPanel();
}
function openBekaPanel() {
  var panel = document.getElementById('bekaPanel');
  if (!panel) return;
  _bekaPanelPosition();
  panel.classList.add('open');
  var sb = document.getElementById('sbBekaBtn');
  if (sb) sb.classList.add('active');
  setTimeout(function() {
    var box = document.getElementById('chatBox');
    if (box) box.scrollTop = box.scrollHeight;
    var ti = document.getElementById('ti');
    if (ti) ti.focus();
  }, 300);
}
function closeBekaPanel() {
  var panel = document.getElementById('bekaPanel');
  if (panel) panel.classList.remove('open');
  var sb = document.getElementById('sbBekaBtn');
  if (sb) sb.classList.remove('active');
}

(function() {
  var widget = document.getElementById('bekaWidget');
  var btn    = document.getElementById('avatarCore');
  if (!widget || !btn) return;

  var saved = JSON.parse(localStorage.getItem('beka_pos') || 'null');
  if (saved) {
    widget.style.left   = saved.left + 'px';
    widget.style.top    = saved.top  + 'px';
    widget.style.bottom = 'auto';
    widget.style.right  = 'auto';
  }

  var dragging = false, moved = false;
  var sx, sy, ox, oy;

  btn.addEventListener('mousedown', function(e) {
    if (e.button !== 0) return;
    var r = widget.getBoundingClientRect();
    sx = e.clientX; sy = e.clientY;
    ox = r.left;    oy = r.top;
    moved = false; dragging = true;
    widget.classList.add('dragging');
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
    e.preventDefault();
  });

  function onMove(e) {
    if (!dragging) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
    moved = true;
    var nl = Math.max(0, Math.min(window.innerWidth  - BEKA_SIZE, ox + dx));
    var nt = Math.max(0, Math.min(window.innerHeight - BEKA_SIZE, oy + dy));
    widget.style.left   = nl + 'px';
    widget.style.top    = nt + 'px';
    widget.style.bottom = 'auto';
    widget.style.right  = 'auto';
    if (widget.classList.contains('open')) _bekaPanelDir();
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    widget.classList.remove('dragging');
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup',   onUp);
    if (moved) {
      localStorage.setItem('beka_pos', JSON.stringify({
        left: Math.round(parseFloat(widget.style.left)),
        top:  Math.round(parseFloat(widget.style.top))
      }));
    } else {
      toggleBekaPanel();
    }
  }
})();

var _bekaBubbleTimer;
(function() {
  var bubble = document.getElementById('bekaBubble');
  if (!bubble) return;
  bubble.addEventListener('click', function() {
    clearTimeout(_bekaBubbleTimer);
    bubble.classList.remove('show');
    bubble.classList.add('hide');
    setTimeout(function() { bubble.classList.remove('hide'); }, 400);
    openBekaPanel();
  });
})();

function showBekaBubble(text) {
  var panel = document.getElementById('bekaPanel');
  if (panel && panel.classList.contains('open')) return;
  var bubble = document.getElementById('bekaBubble');
  if (!bubble) return;

  var sb = document.getElementById('sbBekaBtn');
  if (sb) {
    var r = sb.getBoundingClientRect();
    bubble.style.top  = (r.top + r.height / 2) + 'px';
    bubble.style.left = '68px';
  }
  clearTimeout(_bekaBubbleTimer);
  bubble.classList.remove('show', 'hide');
  bubble.textContent = text.length > 220 ? text.substring(0, 217) + '...' : text;
  void bubble.offsetWidth;
  bubble.classList.add('show');
  _bekaBubbleTimer = setTimeout(function() {
    bubble.classList.remove('show');
    bubble.classList.add('hide');
    setTimeout(function() { bubble.classList.remove('hide'); }, 400);
  }, 20000);
}

function hideBekaBubble() {
  clearTimeout(_bekaBubbleTimer);
  var bubble = document.getElementById('bekaBubble');
  if (!bubble) return;
  bubble.classList.remove('show');
  bubble.classList.add('hide');
  setTimeout(function() { bubble.classList.remove('hide'); }, 400);
}

var _bekaNotifTimer;
function showBekaNotification(msg) {
  var panel = document.getElementById('bekaPanel');
  if (panel && !panel.classList.contains('open')) {
    var sb = document.getElementById('sbBekaBtn');
    if (sb) {
      sb.style.boxShadow = '0 0 20px rgba(28,168,255,0.6)';
      clearTimeout(_bekaNotifTimer);
      _bekaNotifTimer = setTimeout(function() { if (sb) sb.style.boxShadow = ''; }, 2500);
    }
  }
  showToast(msg, 'success');
}

function setTheme(isDark) {
  isDark = !!isDark;
  document.body.classList.toggle('dark', isDark);
  document.documentElement.classList.toggle('dark', isDark);
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  var chk = document.getElementById('themeBtn');
  if (chk) chk.checked = isDark;

  if (typeof _updateBgGradient === 'function') {
    _updateBgGradient(typeof _currentScrollArea !== 'undefined' ? _currentScrollArea : 'pessoal');
  }
  if (typeof _hmRefresh === 'function') _hmRefresh();
  if (window.BecaOrb && BecaOrb.refreshTheme) BecaOrb.refreshTheme();
}
function toggleTheme() {
  setTheme(!document.documentElement.classList.contains('dark'));
}

function _settingsMostrarGoogle() {
  if (typeof window.bekaGoogleContasRender === 'function') window.bekaGoogleContasRender();
}
window._settingsMostrarGoogle = _settingsMostrarGoogle;

function openSettings() {
  document.getElementById('settNome').value        = localStorage.getItem('ap_nome')     || '';
  document.getElementById('settCidade').value      = localStorage.getItem('ap_cidade')   || '';
  document.getElementById('settIdade').value       = localStorage.getItem('ap_idade')    || '';
  document.getElementById('settEmail').value       = localStorage.getItem('ap_email')    || '';
  document.getElementById('settBrowserPref').value = localStorage.getItem('ap_browser_pref') || 'system';
  var _bm = document.getElementById('settBekaModel');
  if (_bm) {
    var _bmv = (typeof bekaModeloEscolhido === 'function') ? bekaModeloEscolhido() : 'auto';

    if (_bmv === 'opus' && !_bm.querySelector('option[value="opus"]')) _bm.add(new Option('Sempre Opus 5.5 (escolha antiga, mais cara)', 'opus'));
    _bm.value = _bmv;
  }

  if (typeof bekaSettingsKeysOnOpen === 'function') bekaSettingsKeysOnOpen();
  if (typeof bekaGoogleIdOnOpen === 'function') bekaGoogleIdOnOpen();
  if (typeof bekaPersonalidadeAoAbrir === 'function') bekaPersonalidadeAoAbrir();
  if (typeof bekaComunicacaoAoAbrir === 'function') bekaComunicacaoAoAbrir();
  if (typeof bekaVocabularioAoAbrir === 'function') bekaVocabularioAoAbrir();
  if (typeof bekaApresentacaoAoAbrir === 'function') bekaApresentacaoAoAbrir();
  if (typeof bekaAtivacaoAoAbrir === 'function') bekaAtivacaoAoAbrir();
  if (typeof bekaProatividadeAoAbrir === 'function') bekaProatividadeAoAbrir();
  _settingsMostrarGoogle();
  var chk = document.getElementById('themeBtn');
  if (chk) chk.checked = localStorage.getItem('theme') === 'dark';
  var spCid = document.getElementById('spClientId');
  if (spCid) spCid.value = localStorage.getItem('sp_client_id') || '';
  var spConn = false;
  try { spConn = !!window.bekaSpotifyAPI.estado().conectado; } catch(e) {}
  if (typeof SpotifyPlayer !== 'undefined') {
    var spEl  = document.getElementById('spStatus');
    var spBtn = document.getElementById('spConnectBtn');
    if (spEl)  spEl.textContent  = spConn ? 'Conectado' : 'Desconectado';
    if (spBtn) { spBtn.textContent = spConn ? 'Spotify conectado' : 'Conectar Spotify';
                 spBtn.style.background = spConn ? 'rgba(29,185,84,.12)' : 'var(--surface)';
                 spBtn.style.color      = spConn ? '#1DB954' : 'var(--text)'; }
    var spDis = document.getElementById('spDisconnectWrap');
    if (spDis) spDis.style.display = spConn ? '' : 'none';
  }
  document.getElementById('settingsOv').style.display = 'flex';
  _switchSettingsTab(localStorage.getItem('settings_last_tab') || 'pessoal');
}

var _ABAS_ANTIGAS = { beca: 'conversa' };
function _switchSettingsTab(tab) {
  tab = _ABAS_ANTIGAS[tab] || tab;
  if (!document.querySelector('#settingsOv .settings-pane[data-pane="' + tab + '"]')) tab = 'pessoal';
  document.querySelectorAll('#settingsOv .settings-pane').forEach(function(p) {
    p.style.display = (p.getAttribute('data-pane') === tab) ? 'flex' : 'none';
  });
  document.querySelectorAll('#settingsOv .settings-nav-item').forEach(function(b) {
    b.classList.toggle('is-active', b.getAttribute('data-tab') === tab);
  });
  localStorage.setItem('settings_last_tab', tab);
  if (tab === 'conexoes' && typeof BekaClaudeFundo !== 'undefined') BekaClaudeFundo.desenharCfg();
  if (tab === 'bluetooth' && typeof bekaAtualizarSaidasSom === 'function') bekaAtualizarSaidasSom();
}

function closeSettings() {
  document.getElementById('settingsOv').style.display = 'none';
}

var _salvandoSettings = false;
async function saveSettings() {
  if (_salvandoSettings) return;
  _salvandoSettings = true;
  var podeFechar = true;

  var erros = [];
  var toastOriginal = window.showToast;
  window.showToast = function (msg, tipo) {
    if (tipo === 'error') erros.push(String(msg));
    return toastOriginal.apply(this, arguments);
  };
  async function etapa(nome, fn) {
    try {
      var ok = await fn();
      if (ok === false) podeFechar = false;
    } catch (e) {
      podeFechar = false;
      console.error('[Configurações] ' + nome + ':', e);
      showToast('Não consegui salvar ' + nome + ': ' + (e && e.message ? e.message : 'erro inesperado'), 'error');
    }
  }
  try {

    await etapa('o Client ID do Google', function () {
      return typeof bekaGoogleIdSave === 'function' ? bekaGoogleIdSave() : true;
    });

    await etapa('os dados pessoais', function () {
      var nome   = document.getElementById('settNome').value.trim();
      var cidade = document.getElementById('settCidade').value.trim();
      var idade  = document.getElementById('settIdade').value.trim();
      if (nome)   localStorage.setItem('ap_nome',   nome);
      if (cidade) localStorage.setItem('ap_cidade', cidade);
      if (idade)  localStorage.setItem('ap_idade',  idade);
      localStorage.setItem('ap_browser_pref', document.getElementById('settBrowserPref').value);
      var _bm = document.getElementById('settBekaModel');
      if (_bm && _bm.value) localStorage.setItem('beka_model', _bm.value);

      if (typeof fetchW === 'function') Promise.resolve(fetchW()).catch(function () {});
      return true;
    });

    var k = document.getElementById('apiKeyVisible').value.trim();
    await etapa('as chaves', function () {
      if (typeof bekaSettingsSaveKeys !== 'function') return true;
      return bekaSettingsSaveKeys({
        claude: k,
        groq:   document.getElementById('voiceKeyVisible').value.trim(),
        gnews:  document.getElementById('gnewsApiKeyVisible').value.trim(),
        github: (document.getElementById('githubTokenVisible') || { value: '' }).value.trim()
      });
    });

    await etapa('a voz', function () {
      return typeof bekaSettingsSaveVoice === 'function' ? bekaSettingsSaveVoice() : true;
    });

    await etapa('a personalidade', function () {
      return typeof bekaPersonalidadeSalvarDaTela === 'function' ? bekaPersonalidadeSalvarDaTela() : true;
    });
    await etapa('as palavras da escuta', function () {
      return typeof bekaVocabularioSalvarDaTela === 'function' ? bekaVocabularioSalvarDaTela() : true;
    });
    if (!k && !getKey()) { showToast('Salvo! Chave Claude ainda não configurada.', 'warn'); }
    if (podeFechar) closeSettings();
  } finally {
    window.showToast = toastOriginal;
    _salvandoSettings = false;
    if (erros.length) toastOriginal(erros.join(' · '), 'error');
  }
}

function openFormModal(title, fields, onSave, opts) {
  var extraBtns  = (opts && opts.extraBtns) || [];
  var dangerBtns = extraBtns.filter(function(b) { return b.danger; });
  var otherBtns  = extraBtns.filter(function(b) { return !b.danger; });

  var leftHTML  = dangerBtns.map(function(b, i) {
    return '<button class="kb-modal-btn-extra kb-modal-btn-danger" data-xbtn="d' + i + '">' + b.label + '</button>';
  }).join('');
  var rightHTML = otherBtns.map(function(b, i) {
    return '<button class="kb-modal-btn-extra kb-modal-btn-success" data-xbtn="o' + i + '">' + b.label + '</button>';
  }).join('');

  var ov = document.createElement('div');
  ov.className = 'kb-modal-ov';
  ov.innerHTML =
    '<div class="kb-modal">' +
      '<div class="kb-modal-header">' +
        '<span class="kb-modal-label">' + title + '</span>' +
        '<button class="kb-modal-close">✕</button>' +
      '</div>' +
      fields.map(function(f) {
        if (f.type === 'toggle') {
          return '<div class="fm-toggle-row">' +
            '<label class="fm-toggle-label" for="fm-' + f.id + '">' +
              '<div class="fm-toggle-wrap">' +
                '<input type="checkbox" id="fm-' + f.id + '" class="fm-toggle-cb"' + (f.defaultValue === 'true' ? ' checked' : '') + '>' +
                '<span class="fm-toggle-slider"></span>' +
              '</div>' +
              '<span>' + f.label + '</span>' +
            '</label>' +
          '</div>';
        }
        return '<div class="fm-field' + (f.hideWhen ? ' fm-field-hide-when-' + f.hideWhen : '') + '">' +
          '<div class="kb-modal-label" style="margin-bottom:6px">' + f.label + '</div>' +
          (f.type === 'textarea'
            ? '<textarea class="kb-modal-obs" id="fm-' + f.id + '" placeholder="' + (f.placeholder||'') + '">' + (f.defaultValue||'') + '</textarea>'
            : f.type === 'select'
              ? '<select class="kb-modal-title-input" id="fm-' + f.id + '">' + (f.options||[]).map(function(o){ var v = (o && typeof o === 'object') ? o.value : o; var l = (o && typeof o === 'object') ? o.label : (o ? o.charAt(0).toUpperCase() + o.slice(1) : '—'); return '<option value="' + v + '"' + (f.defaultValue === v ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select>'
              : '<input class="kb-modal-title-input" id="fm-' + f.id + '" type="' + (f.type||'text') + '" placeholder="' + (f.placeholder||'') + '" value="' + (f.defaultValue||'') + '">') +
        '</div>';
      }).join('') +
      '<div class="kb-modal-footer">' +
        '<div class="km-footer-left">' + leftHTML + '</div>' +
        '<div class="km-footer-right">' + rightHTML + '<button class="kb-modal-save">Salvar</button></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(ov);

  var toggleFields = fields.filter(function(f) { return f.type === 'toggle'; });
  toggleFields.forEach(function(tf) {
    var cb = ov.querySelector('#fm-' + tf.id);
    if (!cb) return;
    function updateHidden() {
      var checked = cb.checked;
      ov.querySelectorAll('.fm-field-hide-when-' + tf.id).forEach(function(el) {
        el.style.display = checked ? 'none' : '';
      });
    }
    cb.addEventListener('change', updateHidden);
    updateHidden();
  });

  function close() { ov.remove(); }
  ov.querySelector('.kb-modal-close').addEventListener('click', close);
  ov.addEventListener('click', function(e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function onEsc(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onEsc); }
  });

  dangerBtns.forEach(function(b, i) {
    var btn = ov.querySelector('[data-xbtn="d' + i + '"]');
    if (btn) btn.addEventListener('click', function() { close(); b.onClick && b.onClick(); });
  });
  otherBtns.forEach(function(b, i) {
    var btn = ov.querySelector('[data-xbtn="o' + i + '"]');
    if (btn) btn.addEventListener('click', function() { close(); b.onClick && b.onClick(); });
  });

  ov.querySelector('.kb-modal-save').addEventListener('click', function() {
    var vals = {};
    fields.forEach(function(f) {
      var el = document.getElementById('fm-' + f.id);
      vals[f.id] = f.type === 'toggle' ? (el.checked ? 'true' : '') : el.value.trim();
    });
    if (!vals[fields[0].id]) return;
    onSave(vals);
    close();
  });
}

var SVG_VOL_ON  = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
var SVG_VOL_OFF = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

function toggleVoiceOut() {
  var next = !(typeof bekaVoiceEnabled === 'function' && bekaVoiceEnabled());
  if (typeof setBekaVoiceEnabled === 'function') setBekaVoiceEnabled(next);
  else { try { localStorage.setItem('voiceOut', next ? 'on' : 'off'); } catch (e) {} }
  var ic = document.getElementById('voiceIcon');
  if (ic && ic.parentNode) ic.parentNode.innerHTML = (next ? SVG_VOL_ON : SVG_VOL_OFF).replace('<svg ', '<svg id="voiceIcon" ');
  if (typeof showToast === 'function') showToast(next ? 'Voz da Beka ligada' : 'Voz da Beka desligada', 'success');
}

document.addEventListener('keydown', function(e) {
  if (e.altKey && e.code === 'Space') { e.preventDefault(); toggleBekaPanel(); return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if ((e.key === 'e' || e.key === 'E') && typeof agendaNovoEvento === 'function') agendaNovoEvento();
  if ((e.key === 't' || e.key === 'T') && typeof agendaNovaTarefa === 'function') agendaNovaTarefa();
  if (e.key === 'Escape') closeBekaPanel();
});

document.addEventListener('DOMContentLoaded', function() {

  var t = localStorage.getItem('theme');
  if (t === 'dark') {
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
    var chk = document.getElementById('themeBtn');
    if (chk) chk.checked = true;
  }

  try {
    window.bekaJanela.estaMaximizada().catch(function() {});
    window.bekaJanela.aoMudarEstado(function(estado) {
      document.documentElement.classList.toggle('bk-tela-cheia', estado === 'fullscreen');
      if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark');
    });
  } catch(e) {}

  var _orig = window.setSt;
  window.setSt = function(cls, lbl) {
    if (_orig) _orig(cls, lbl);

    document.body.className = document.body.className
      .replace(/state-\w+/g, '').replace(/\bstandby\b/g, '').trim();
    if (cls === 'rec')   document.body.classList.add('state-listening');
    if (cls === 'think') document.body.classList.add('state-thinking');
    if (cls === 'speak') document.body.classList.add('state-listening');

    var txt = cls === 'rec'   ? '👂 ouvindo...'
            : cls === 'think' ? '💭 pensando...'
            : cls === 'speak' ? '🔊 falando...'
            : 'em espera';
    var lblEl  = document.getElementById('bpStatusLabel');
    var pillEl = document.getElementById('statusPill');
    if (lblEl)  lblEl.textContent  = txt;
    if (pillEl) pillEl.textContent = txt;

    var overlay = document.getElementById('voiceOverlay');
    if (overlay) {
      if (cls === 'rec') overlay.classList.add('active');
      else               overlay.classList.remove('active');
    }
  };

  var _origAddMsg = window.addMsg;
  window.addMsg = function(text, role) {
    var el = _origAddMsg ? _origAddMsg(text, role) : null;
    var box = document.getElementById('chatBox');
    if (box && typeof bekaChatAoFim === 'function') bekaChatAoFim(box, role === 'user'); else if (box) box.scrollTop = box.scrollHeight;
    return el;
  };

  window._domReady = true;

  if (typeof SpotifyPlayer !== 'undefined') {
    Promise.resolve(window.bekaCofreMigracao).catch(function () {}).then(function () { SpotifyPlayer.init(); });
  }

  function _lerpColor(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function _applyGradient(fromRGB, toRGB) {
    var bg = document.getElementById('bg-layer');
    if (!bg) return;
    bg.style.background =
      'linear-gradient(' + (_isDark() ? '135deg' : '180deg') + ',rgb(' + fromRGB.join(',') + '),rgb(' + toRGB.join(',') + '))';
  }

  var _rafGrad = null;

  function _updateGradientContinuous() {
    var scrollEl = document.getElementById('main-scroll');
    if (!scrollEl || _overlayActive) return;

    var scrollTop = scrollEl.scrollTop;
    var viewH     = scrollEl.clientHeight;

    var refY      = scrollTop + viewH * 0.40;

    var sections  = Array.from(document.querySelectorAll('.sec-area'));
    if (!sections.length) return;

    var currIdx = 0, progress = 0;
    for (var i = 0; i < sections.length; i++) {
      var top = sections[i].offsetTop;
      var bot = top + sections[i].offsetHeight;
      if (refY >= top && refY < bot) {
        currIdx  = i;
        progress = (refY - top) / sections[i].offsetHeight;
        break;
      }
      if (refY < top) { currIdx = Math.max(0, i - 1); progress = 1; break; }
      if (i === sections.length - 1) { currIdx = i; progress = 1; }
    }

    var currArea = sections[currIdx]  ? sections[currIdx].dataset.area  : 'pessoal';
    var nextArea = sections[currIdx+1] ? sections[currIdx+1].dataset.area : currArea;

    var c1 = _getAreaColors(currArea);
    var c2 = _getAreaColors(nextArea);

    var t  = progress * progress * (3 - 2 * progress);
    var fromRGB = _lerpColor(c1.from, c2.from, t);
    var toRGB   = _lerpColor(c1.to,   c2.to,   t);
    _applyGradient(fromRGB, toRGB);

    var domArea = progress > 0.5 ? nextArea : currArea;
    if (domArea !== _currentScrollArea) {
      _currentScrollArea = domArea;
      _setSidebarActive(domArea);
      _setDotsActive(domArea);
      _setTitle(domArea);
      _setTopbar(domArea);
      _renderSection(domArea);
    }
  }

  var _scrollEl = document.getElementById('main-scroll');

  if (_scrollEl && typeof IntersectionObserver !== 'undefined') {
    var _observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        if (e.isIntersecting) _renderSection(e.target.dataset.area);
      });
    }, { root: _scrollEl, threshold: 0.1 });

    document.querySelectorAll('.sec-area').forEach(function(sec) {
      _observer.observe(sec);
    });
  }

  if (_scrollEl) {
    _scrollEl.addEventListener('scroll', function() {

      if (_rafGrad) cancelAnimationFrame(_rafGrad);
      _rafGrad = requestAnimationFrame(_updateGradientContinuous);

      var scrollTop    = this.scrollTop;
      var scrollHeight = this.scrollHeight - this.clientHeight;

      var pb = document.getElementById('progress-bar');
      if (pb) pb.style.width = (scrollHeight > 0 ? scrollTop / scrollHeight * 100 : 0) + '%';

      var glassOn = scrollTop > 40;
      var sb = document.querySelector('.sidebar');
      if (sb) sb.classList.toggle('sidebar--glass', glassOn);
      var mt = document.querySelector('.main-topbar');
      if (mt) mt.classList.toggle('main-topbar--glass', glassOn);
    });
  }

  (function() {
    var pc = _getPessoalColors();
    _applyGradient(pc.from, pc.to);
  })();
});
