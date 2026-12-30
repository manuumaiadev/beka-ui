

Acoes.permitir(
  'goView', 'openSettings', 'toggleTheme', 'openCentralView', 'calcFn',
  '_hmToggleVoice', '_hmToggleEscuta', '_loadNewsSnippet',

  '_saudeEditProfile', '_saudeFoto', '_exOpen', '_exAdd', '_exSetMeta', '_exToggleTag', '_exSetInt', '_exSave', '_exClose', '_exSaveNota',
  '_toggleTreinoTag', '_setTreinoIntensidade', '_cvRenderExercicios', '_cvRenderHidratacao',
  'bekaAddHydration', 'bekaRemoveHydration', '_hvAddCustom', '_hvSetMeta',
  'bekaToggleMedDose', 'bekaRemoveMed', 'bekaAddMedModal',
  '_cicloSave', '_cicloToggleEdit', '_sonoSave', '_sonoToggleEdit',
  '_medStart', '_medStop', '_medQuickStart', '_medLogManual', '_medToggleTimer',

  '_spDtToggle', '_spDtDel', '_spDtKey', '_spDtAdd', '_spDtOpenNew', 'openTarefasModal', 'closeTarefasModal',
  '_tmStartEdit', '_tmDeleteRec', '_tmToggleSem', '_tmToggleMes', '_tmSave', '_tmCancelEdit',

  '_wkToggleSal', '_wkEditCompany', '_wkFoto', '_wkWOpen', '_wkWKey', '_wkWSubmit', '_wkWClose', '_wkWRemove',
  '_wkMetaToggle', '_wkMetaStep', '_wkAbrirProjeto', '_wkClienteRetorno', '_wkRelEntregue', '_wkAtualizReload',

  'openNovaTransacao', 'triggerOFXImport', 'pedirRevisaoBeka',
  '_kbNpSelCor',
  '_pjReabrirUI', '_pjSelect', '_pjNew', '_pjToggleArquivados', '_pjToggleMenu', '_pjRename', '_pjNameKey', 'kbAddColuna', 'kbArquivarProjeto',
  '_pjGithubSalvar', '_pjGithubSync', '_pjToggleEditar',

  'abrirColunaJanela', 'fecharColunaJanela'
);
Acoes.registrar({

  promptAddTreinoTagSeHouver: function () { if (typeof _promptAddTreinoTag === 'function') _promptAddTreinoTag(); },

  exNotaDraft: function (el) { _exNotaDraft = el.value; },

  bekaWidgetsEditar: function () {
    BekaWidgets.editar();
    _renderPessoalRight(document.getElementById('spRightBody'));
  },
  bekaWidget: function (el, ev, id, sim) {
    BekaWidgets.mostrar(id, sim);
    _renderPessoalRight(document.getElementById('spRightBody'));
    BekaWidgets.aplicar();
  },

  abrirNoticiasPeloCard: function (el, ev) { _wCardClick(ev, el, openNewsOverview); }
});

function updatePanels(view) {
  var leftTitles = {
    pessoal: 'Meu Dia', inicio: 'Início', trabalho: 'Trabalho', saude: 'Saúde',
    social: 'Comunicação', financeiro: 'Finanças',
    projetos: 'Projetos'
  };
  var rightTitles = {
    pessoal: 'Panorama do Dia', inicio: 'Início', trabalho: 'Estatísticas de Trabalho',
    saude: 'Estatísticas de Saúde', social: 'Comunicação',
    financeiro: 'Análise Financeira',
    projetos: 'Visão Geral'
  };

  var _sectionColors = {
    pessoal: '#2288FF', inicio: '#60A5FA', trabalho: '#FF8800', saude: '#22CC44',
    social: '#00BBCC', financeiro: '#FFCC00',
    projetos: '#FF2222'
  };
  var _sc = _sectionColors[view] || '#2288FF';
  document.documentElement.style.setProperty('--accent', _sc);
  var lt = document.getElementById('spLeftTitle');
  var rt = document.getElementById('spRightTitle');
  if (lt) lt.textContent = leftTitles[view] || 'Dados';
  if (rt) rt.textContent = rightTitles[view] || 'Estatísticas';
  _renderLeftPanel(view);
  _renderRightPanel(view);
  window._bekaCurrentView = view;
  AreaBoard.syncButton(view);

  if (view !== 'pessoal' && typeof BekaWidgets !== 'undefined') BekaWidgets.editar(false);
  document.body.setAttribute('data-view', view);
  window._bekaCurrentView = view;
  if (typeof _renderHomeRail === 'function') _renderHomeRail();
}

function _renderLeftPanel(view) {
  var body = document.getElementById('spLeftBody');
  if (!body) return;

  if (view !== 'projetos') _kbEjectInline();
  switch (view) {
    case 'inicio':     BekaInicio.montar(body);     break;
    case 'social':     _renderSocialLeft(body);     break;
    case 'saude':      _renderSaudeLeft(body);      break;
    case 'trabalho':   _renderTrabalhoLeft(body);   break;
    case 'pessoal':    _renderPessoalLeft(body);    break;
    case 'financeiro': _renderFinLeft(body);        break;
    case 'projetos':   _renderProjetosLeft(body);   break;
    default:           _renderDefaultLeft(body);    break;
  }
}

function _refreshSaude() {
  _renderSaudeLeft(document.getElementById('spLeftBody'));
  _renderSaudeRight(document.getElementById('spRightBody'));
}

var SaudeBoard = AreaBoard.create({
  id: 'saude',
  orderKey:   'ap_health_card_order',
  layoutKey:  'ap_health_card_layout',
  hiddenKey:  'saude_cards_hidden',
  widgetsKey: 'ap_health_widgets',
  defaultOrder: ['batimentos', 'calorias', 'pressao', 'sono', 'hidratacao', 'ciclo', 'exercicios', 'meditacao', 'medicamentos'],
  cards: {
    batimentos: { nome: 'Batimentos' }, calorias: { nome: 'Calorias' }, pressao: { nome: 'Pressão' }, sono: { nome: 'Sono' },
    hidratacao: { nome: 'Água' }, ciclo: { nome: 'Ciclo' }, exercicios: { nome: 'Treinos' }, meditacao: { nome: 'Meditação' },
    medicamentos: { nome: 'Medicamentos' }
  },
  catalog: [
    { id: 'glicemia', nome: 'Glicemia',         cor: '#f59e0b', icone: '🩸', descricao: 'Medições em jejum e pós-refeição, com faixa ideal.' },
    { id: 'passos',   nome: 'Passos',           cor: '#22c55e', icone: '👟', descricao: 'Passos do dia e meta semanal.' },
    { id: 'exames',   nome: 'Exames',           cor: '#3b82f6', icone: '🧪', descricao: 'Resultados de exames e lembretes de retorno.' }
  ],
  rerender: function () { _refreshSaude(); }
});

function _saudeProfile() {
  var p = {};
  try { p = JSON.parse(localStorage.getItem('ap_health_profile') || '{}') || {}; } catch (e) {}
  if (!p.nome) p.nome = localStorage.getItem('ap_nome') || '';
  return p;
}
function _saudeProfileRaw() {
  try { return JSON.parse(localStorage.getItem('ap_health_profile') || '{}') || {}; } catch (e) { return {}; }
}
function _saudeFoto() {
  _pickPhoto(function (url) {
    var p = _saudeProfileRaw();
    p.foto = url;
    localStorage.setItem('ap_health_profile', JSON.stringify(p));
    _refreshSaude();
  });
}
function _saudeIniciais(nome) {
  var w = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
}
function _saudeIdade(nasc) {
  if (!nasc) return null;
  var n = new Date(nasc + 'T00:00:00'), h = new Date();
  if (isNaN(n)) return null;
  var a = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
  return a >= 0 ? a : null;
}
function _cab(v) { return typeof BekaMenuLateral !== 'undefined' ? BekaMenuLateral.cabecalho(v) : ''; }
function _saudeProfileHTML(peso, alt, imc, imcClr, imcLbl, pesoTend) {
  var p = _saudeProfile();
  var idade = _saudeIdade(p.nascimento);
  var stat = function (val, unit, lbl, style, extra) {
    return '<div class="hp-stat"><span class="hp-val"' + (style ? ' style="' + style + '"' : '') + '>' +
      (val != null ? val + (unit ? '<small>' + unit + '</small>' : '') + (extra || '') : '—') + '</span><span class="hp-lbl">' + lbl + '</span></div>';
  };
  return '<div class="sp-widget hp-card hp-saude">' +
    _avatarHTML(p.foto, _saudeIniciais(p.nome), '', '_saudeFoto') +
    '<div class="hp-id">' + _cab('saude') +
      '<div class="hp-name">' + (p.nome ? _escHtml(p.nome) : 'Seu perfil') + '</div>' +
      '<div class="hp-age">' + (idade != null ? idade + ' anos' : 'Idade não informada') + '</div>' +
    '</div>' +
    '<div class="hp-stats">' +
      stat(peso, peso ? 'kg' : '', 'Peso', '', pesoTend) +
      stat(alt, alt ? 'cm' : '', 'Altura') +
      stat(imc, '', 'IMC' + (imcLbl ? ' · ' + imcLbl : ''), imc ? 'color:' + imcClr : '') +
    '</div>' +
    '<button class="hp-edit" data-acao="_saudeEditProfile">Editar perfil</button>' +
  '</div>';
}

function _saudeEditProfile() {
  var p = _saudeProfile();
  var ph = []; try { ph = JSON.parse(localStorage.getItem('peso_hist') || '[]'); } catch (e) {}
  ph.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var peso = null, alt = null;
  for (var i = ph.length - 1; i >= 0; i--) { if (peso == null && ph[i].peso) peso = ph[i].peso; if (alt == null && ph[i].altura) alt = ph[i].altura; }
  var ov = document.createElement('div');
  ov.className = 'kb-modal-ov hp-modal-ov';
  ov.innerHTML = '<div class="kb-modal hp-modal">' +
    '<div class="kb-modal-header"><div class="kb-modal-label" style="font-size:var(--fs-texto)">Editar perfil</div>' +
      '<button class="kb-modal-close" data-x>✕</button></div>' +
    '<label class="sp-field-lbl">Nome</label><input id="hpNome" class="sp-field-inp" type="text" maxlength="60" value="' + _escHtml(p.nome || '') + '" placeholder="Seu nome completo">' +
    '<label class="sp-field-lbl">Data de nascimento</label><input id="hpNasc" class="sp-field-inp" type="date" value="' + (p.nascimento || '') + '">' +
    '<div style="display:flex;gap:8px"><div style="flex:1"><label class="sp-field-lbl">Peso (kg)</label>' +
      '<input id="hpPeso" class="sp-field-inp" type="number" step="0.1" min="1" placeholder="' + (peso || '70.0') + '"></div>' +
      '<div style="flex:1"><label class="sp-field-lbl">Altura (cm)</label>' +
      '<input id="hpAlt" class="sp-field-inp" type="number" step="1" min="1" placeholder="' + (alt || '165') + '"></div></div>' +
    '<div class="sp-empty-sm" style="font-style:normal">Peso/altura em branco mantêm a última medição.</div>' +
    (p.foto ? '<button type="button" class="wk-per-add" data-nofoto>Remover foto</button>' : '') +
    '<div style="display:flex;gap:8px;margin-top:4px">' +
      '<button class="sp-add-btn" style="flex:1;margin-top:0" data-save>Salvar</button>' +
      '<button class="sp-add-btn" style="width:auto;margin-top:0" data-x>Cancelar</button></div>' +
  '</div>';
  document.body.appendChild(ov);
  var semFoto = false;
  function close() { ov.remove(); }
  ov.addEventListener('click', function (e) {
    if (e.target === ov || e.target.hasAttribute('data-x')) close();
    else if (e.target.hasAttribute('data-nofoto')) { semFoto = true; e.target.remove(); }
  });
  ov.querySelector('[data-save]').addEventListener('click', function () {

    var np = Object.assign({}, _saudeProfileRaw(), { nome: ov.querySelector('#hpNome').value.trim(), nascimento: ov.querySelector('#hpNasc').value });
    if (semFoto) delete np.foto;
    localStorage.setItem('ap_health_profile', JSON.stringify(np));
    var pv = parseFloat(ov.querySelector('#hpPeso').value), av = parseFloat(ov.querySelector('#hpAlt').value);
    if ((pv > 0) || (av > 0)) {
      var hist = []; try { hist = JSON.parse(localStorage.getItem('peso_hist') || '[]'); } catch (e) {}
      var today = _medTodayStr(), idx = hist.findIndex(function (h) { return h.date === today; });
      var entry = { date: today };
      if (pv > 0) entry.peso = pv;
      if (av > 0) entry.altura = av;
      if (idx !== -1) hist[idx] = Object.assign({}, hist[idx], entry); else hist.push(entry);
      localStorage.setItem('peso_hist', JSON.stringify(hist));
    }
    close();
    if (typeof renderSaude === 'function') renderSaude(); else _refreshSaude();
    if (typeof showToast === 'function') showToast('Perfil atualizado ✓', 'success');
  });
  setTimeout(function () { var n = ov.querySelector('#hpNome'); if (n) n.focus(); }, 30);
}

(function () {
  var orig = window.renderSaude;
  if (typeof orig !== 'function') return;
  window.renderSaude = function () {
    var r = orig.apply(this, arguments);
    if (window._bekaCurrentView === 'saude') _refreshSaude();
    if (typeof _renderHomeRail === 'function') _renderHomeRail();
    return r;
  };
})();
function _refreshTrabalho() {
  _renderTrabalhoLeft(document.getElementById('spLeftBody'));
  _renderTrabalhoRight(document.getElementById('spRightBody'));
}

var _exEditDate = null, _exNotaDraft = null;
var _EX_INT_CLR = ['#22c55e','#84cc16','#eab308','#f97316','#ef4444'];
var _EX_INT_LBL = ['Leve','Moderado','Intenso','Forte','Máximo'];
function _exDateStr(d) { return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function _exGetEntry(hist, date) { return hist.find(function (x) { return x.date === date; }) || null; }
function _exEnsureEntry(hist, date) {
  var e = _exGetEntry(hist, date);
  if (!e) { e = { date: date, tags: [] }; hist.push(e); }
  if (!e.tags) e.tags = [];
  return e;
}
function _exOpen(date) {
  _exEditDate = (_exEditDate === date) ? null : date;
  _exNotaDraft = null;
  _refreshSaude();
}
function _exClose() { _exEditDate = null; _exNotaDraft = null; _refreshSaude(); }
function _exToggleTag(tag) {
  if (!_exEditDate) return;
  var hist = _loadJson('treino_hist', []);
  var e = _exEnsureEntry(hist, _exEditDate);
  var i = e.tags.indexOf(tag);
  if (i !== -1) e.tags.splice(i, 1); else e.tags.push(tag);
  _saveJson('treino_hist', hist);
  _exAfterChange();
}
function _exSetInt(n) {
  if (!_exEditDate) return;
  var hist = _loadJson('treino_hist', []);
  var e = _exEnsureEntry(hist, _exEditDate);
  e.intensidade = e.intensidade === n ? 0 : n;
  _saveJson('treino_hist', hist);
  _exAfterChange();
}
function _exSave() {
  if (!_exEditDate) return;
  var ta   = document.getElementById('exInlineNota');
  var nota = ta ? ta.value.trim() : (_exNotaDraft || '');
  var hist = _loadJson('treino_hist', []);
  var e    = _exGetEntry(hist, _exEditDate);
  if (e || nota) {
    e = _exEnsureEntry(hist, _exEditDate);
    e.nota = nota;
      _saveJson('treino_hist', hist);
  }
  var temTreino = e && e.tags && e.tags.length;
  _exEditDate = null; _exNotaDraft = null;
  _exAfterChange();
  if (typeof showToast === 'function') showToast(temTreino ? 'Treino salvo ✓' : 'Nenhum grupo muscular marcado', temTreino ? 'success' : 'warn');
}
function _exAfterChange() {
  if (typeof renderSaude === 'function') renderSaude(); else _refreshSaude();
}
function _exHistoryHTML(hist) {
  var DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  var now = new Date(), rows = '';
  for (var i = 0; i < 7; i++) {
    var d  = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    var ds = _exDateStr(d);
    var e  = _exGetEntry(hist, ds);
    if (!e || !e.tags || !e.tags.length) continue;
    var lbl = i === 0 ? 'Hoje' : i === 1 ? 'Ontem' : DIAS[d.getDay()];
    var clr = e.intensidade ? _EX_INT_CLR[e.intensidade - 1] : 'rgba(255,255,255,0.25)';
    rows += '<button class="ex-hist-row' + (_exEditDate === ds ? ' on' : '') + '"' + Acoes.html('_exOpen', [String(ds)]) + ' title="Editar treino deste dia">' +
      '<span class="ex-hist-day">' + lbl + '<small>' + String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '</small></span>' +
      '<span class="ex-hist-main">' +
        '<span class="ex-hist-tags">' + e.tags.map(_escHtml).join(' · ') + '</span>' +
        (e.nota ? '<span class="ex-hist-nota">' + _escHtml(e.nota) + '</span>' : '') +
      '</span>' +
      (e.intensidade ? '<span class="ex-hist-int" style="color:' + clr + ';border-color:' + clr + '55">' + _EX_INT_LBL[e.intensidade - 1] + '</span>' : '') +
    '</button>';
  }
  return '<div class="ex-hist">' +
    '<div class="ex-sub-lbl">Últimos 7 dias</div>' +
    (rows || '<div class="sp-empty-sm">Nenhum treino registrado nos últimos 7 dias</div>') +
  '</div>';
}

function _exAdd(tag) {
  if (!_exEditDate || !tag) return;
  var hist = _loadJson('treino_hist', []);
  var e = _exEnsureEntry(hist, _exEditDate);
  if (e.tags.indexOf(tag) === -1) e.tags.push(tag);
  _saveJson('treino_hist', hist);
  _exAfterChange();
}
function _exSetMeta(n) { n = parseInt(n, 10); if (n >= 1 && n <= 7) localStorage.setItem('treino_meta', String(n)); else localStorage.removeItem('treino_meta'); _exAfterChange(); }
function _exFormHTML(hist) {
  var e     = _exGetEntry(hist, _exEditDate) || { tags: [] };
  var tags  = e.tags || [];
  var tInt  = e.intensidade || 0;
  var musc  = (typeof _getTreinoTags === 'function') ? _getTreinoTags() : ['Cardio','Ombro','Peito','Tríceps','Bíceps','Quadríceps','Posterior','Glúteos','Core'];
  var esp   = (typeof _EX_ESPORTES !== 'undefined') ? _EX_ESPORTES : [];
  var isHoje = _exEditDate === _medTodayStr();
  var dd    = _exEditDate.split('-');
  var titulo = isHoje ? 'Exercício de hoje' : 'Exercício de ' + dd[2] + '/' + dd[1];
  var meta  = parseInt(localStorage.getItem('treino_meta'), 10) || 0;
  function menu(rotulo, lista) {
    return '<select class="sp-field-inp ex-sel" data-acao-change="_exAdd" data-args-change=\'[{"$":"valor"}]\'><option value="">' + rotulo + '</option>' +
      lista.map(function (t) { return '<option value="' + _escHtml(t) + '"' + (tags.indexOf(t) !== -1 ? ' disabled' : '') + '>' + _escHtml(t) + '</option>'; }).join('') + '</select>';
  }
  return '<div class="ex-form">' +
    '<div class="ex-form-title">' + titulo + '</div>' +
    '<div class="ex-sub-lbl">Musculação</div>' + menu('Escolher grupo muscular…', musc) +
    '<div class="ex-sub-lbl">Esportes / exercícios</div>' + menu('Escolher esporte…', esp) +
    (tags.length ? '<div class="ex-chips" style="margin-top:8px">' + tags.map(function (t) {
      return '<button class="ex-chip on"' + Acoes.html('_exToggleTag', [t]) + ' title="Tirar">' + _escHtml(t) + ' ✕</button>';
    }).join('') + '</div>' : '') +
    '<div class="ex-sub-lbl">Intensidade</div>' +
    '<div class="ex-ints">' +
      [1,2,3,4,5].map(function (n) {
        var on = tInt === n, c = _EX_INT_CLR[n-1];
        return '<button class="ex-int' + (on ? ' on' : '') + '" style="' + (on ? 'background:' + c + ';border-color:' + c + ';color:#fff' : 'border-color:' + c + '55;color:' + c) + '"' + Acoes.html('_exSetInt', [n]) + '>' + _EX_INT_LBL[n-1] + '</button>';
      }).join('') +
    '</div>' +
    '<div class="ex-sub-lbl">Minha meta semanal</div>' +
    '<select class="sp-field-inp ex-sel" data-acao-change="_exSetMeta" data-args-change=\'[{"$":"valor"}]\'><option value="">Sem meta</option>' +
      [1,2,3,4,5,6,7].map(function (n) { return '<option value="' + n + '"' + (meta === n ? ' selected' : '') + '>' + n + ' dia' + (n > 1 ? 's' : '') + ' por semana</option>'; }).join('') + '</select>' +
    '<div style="display:flex;gap:6px;margin-top:8px">' +
      '<button class="sp-add-btn" style="flex:1;margin-top:0" data-acao="_exSave">Salvar</button>' +
      '<button class="sp-add-btn" style="width:auto;margin-top:0;background:rgba(255,255,255,0.04);color:var(--muted)" data-acao="_exClose">Fechar</button>' +
    '</div>' +
  '</div>';
}

var _cicloEditing = false;
function _cicloToggleEdit() { _cicloEditing = !_cicloEditing; _refreshSaude(); }
function _cicloCalc(hojeISO) { return cicloCalcular(_loadJson('mens_data', null), hojeISO); }

function _cicloRegistrar(inicioISO, ciclo, dur) {
  var c = Math.max(20, Math.min(45, parseInt(ciclo) || 28));
  var m = Math.max(1, Math.min(10, parseInt(dur) || 5));
  _saveJson('mens_data', { last: inicioISO, ciclo: c, dur: m });
  return { last: inicioISO, ciclo: c, dur: m };
}
function _cicloSave() {
  var d = (document.getElementById('cicloInicio') || {}).value;
  var c = parseInt((document.getElementById('cicloDuracao') || {}).value) || 28;
  var m = parseInt((document.getElementById('cicloMenstr') || {}).value) || 5;
  if (!d) { if (typeof showToast === 'function') showToast('Informe a data de início', 'warn'); return; }
  _cicloRegistrar(d, c, m);
  _cicloEditing = false;
  if (typeof renderSaude === 'function') renderSaude(); else _refreshSaude();
  if (typeof showToast === 'function') showToast('Período registrado ✓', 'success');
}

var _sonoEditing = false;
function _sonoToggleEdit() { _sonoEditing = !_sonoEditing; _refreshSaude(); }

function _sonoRegistrar(data, inicio, fim) {
  var a = inicio.split(':'), b = fim.split(':');
  var mD = (+a[0]) * 60 + (+a[1]), mA = (+b[0]) * 60 + (+b[1]);
  if (mA <= mD) mA += 24 * 60;
  var horas = parseFloat(((mA - mD) / 60).toFixed(1));
  var hist = _loadJson('sono_hist', []);
  var idx  = hist.findIndex(function (s) { return s.data === data; });
  var reg  = { data: data, inicio: inicio, fim: fim, horas: horas };
  if (idx !== -1) hist[idx] = reg; else hist.push(reg);
  _saveJson('sono_hist', hist);
  return reg;
}
function _sonoSave() {
  var data   = (document.getElementById('sonoData')   || {}).value;
  var inicio = (document.getElementById('sonoInicio') || {}).value;
  var fim    = (document.getElementById('sonoFim')    || {}).value;
  if (!data || !inicio || !fim) { if (typeof showToast === 'function') showToast('Preencha data e horários', 'warn'); return; }
  var horas = _sonoRegistrar(data, inicio, fim).horas;
  _sonoEditing = false;
  if (typeof renderSaude === 'function') renderSaude(); else _refreshSaude();
  if (typeof showToast === 'function') showToast('Sono registrado: ' + horas + 'h ✓', 'success');
}

function _renderSaudeLeft(body) {
  _medCheckDailyReset();
  var h    = BekaState.get('hydration') || { current: 0, goal: 2000 };
  var meds = _medGetList();
  var _DLBL = ['D','S','T','Q','Q','S','S'];

  var _todayS  = _medTodayStr();
  var _medHist = (function(){ try { return JSON.parse(localStorage.getItem('med_taken_hist') || '{}'); } catch(e) { return {}; } })();
  _medHist[_todayS] = meds.length > 0 && meds.every(function(m) { return _medAllTaken(m); });
  localStorage.setItem('med_taken_hist', JSON.stringify(_medHist));

  var _pesoHist = (function(){ try { return JSON.parse(localStorage.getItem('peso_hist') || '[]'); } catch(e) { return []; } })();
  _pesoHist.sort(function(a,b) { return a.date < b.date ? -1 : 1; });
  var _pesoVal = null, _altVal = null;
  if (_pesoHist.length) _pesoVal = _pesoHist[_pesoHist.length-1].peso || null;
  for (var _pi = _pesoHist.length-1; _pi >= 0; _pi--) { if (_pesoHist[_pi].altura) { _altVal = _pesoHist[_pi].altura; break; } }
  var _imcVal = null, _imcClr = 'var(--muted)', _imcLabel = '';
  if (_pesoVal && _altVal) {
    var _altM = _altVal / 100;
    _imcVal   = parseFloat((_pesoVal / (_altM*_altM)).toFixed(1));
    _imcClr   = _imcVal < 18.5 ? '#f97316' : _imcVal < 25 ? '#18c98a' : _imcVal < 30 ? '#eab308' : '#ef4444';
    _imcLabel = _imcVal < 18.5 ? 'Abaixo' : _imcVal < 25 ? 'Normal' : _imcVal < 30 ? 'Sobrepeso' : 'Obeso';
  }
  var _pesoTend = '';
  if (_pesoHist.length >= 2) {
    var _lp = _pesoHist[_pesoHist.length-1].peso, _pp = _pesoHist[_pesoHist.length-2].peso;
    if (_lp && _pp) {
      var _pN = parseFloat((_lp - _pp).toFixed(1));
      var _pC = _pN > 0 ? '#f97316' : _pN < 0 ? '#18c98a' : '#888';
      _pesoTend = '<span style="font-size:var(--fs-mini);color:'+_pC+';font-weight:700;margin-left:3px">'+(_pN>0?'↑':_pN<0?'↓':'—')+Math.abs(_pN)+'</span>';
    }
  }

  var _tHist = _loadJson('treino_hist', []);
  var _hStr  = _todayS;

  var _cards = {
    hidratacao:
    '<div class="sp-widget">' +
      '<div class="sp-widget-hd">💧 Hidratação' + _wExpand('openCentralView', ['hidratacao']) + '</div>' +
      '<div class="hydration-wrap bk-copo-card">' +
        (typeof bekaCopoAguaHTML === 'function' ? bekaCopoAguaHTML(h.current, h.goal) : '') +
        '<div class="hydration-btns">' +
          '<button class="sp-quick-btn"' + Acoes.html('bekaAddHydration', [200]) + '>+200ml</button>' +
          '<button class="sp-quick-btn sp-quick-btn--hi"' + Acoes.html('bekaAddHydration', [500]) + '>+500ml</button>' +
          '<button class="sp-quick-btn" style="background:rgba(239,68,68,0.1);border-color:rgba(239,68,68,0.25);color:#fca5a5"' + Acoes.html('bekaRemoveHydration', [200]) + '>−200ml</button>' +
        '</div>' +
      '</div>' +
    '</div>' + '',

    medicamentos: (meds.length === 0 && !SaudeBoard.isPinned('medicamentos')) ? null :
    '<div class="sp-widget">' +
      '<div class="sp-widget-hd">💊 Medicamentos' + _wExpand('bekaAddMedModal') + '</div>' +
      (meds.length === 0
        ? '<div class="sp-empty-sm">Nenhum medicamento cadastrado</div>'
        : meds.map(function(m, i) {
            var _mDoses = m.doses || [];
            var _mMulti = _mDoses.length > 1;
            return '<div class="sp-med-item'+(_medAllTaken(m)?' taken':'')+'">' +
              (_mMulti ? '' :
                '<button class="sp-med-chk'+(_mDoses[0] && _mDoses[0].taken?' done':'')+'"' + Acoes.html('bekaToggleMedDose', [Number(i), 0]) + '>' +
                  (_mDoses[0] && _mDoses[0].taken ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : '') +
                '</button>'
              ) +
              '<div class="sp-med-info">' +
                '<span class="sp-med-name">'+_escHtml(m.name)+(m.intervalHours ? ' <span style="opacity:.45;font-weight:400">· a cada '+m.intervalHours+'h</span>' : '')+'</span>' +
                (_mMulti
                  ? '<div class="sp-med-doses">' +
                      _mDoses.map(function(d, di) {
                        return '<button class="sp-med-dose'+(d.taken?' done':'')+'"' + Acoes.html('bekaToggleMedDose', [Number(i), Number(di)]) + ' title="'+d.time+(d.taken?' — tomado':' — pendente')+'">' +
                          (d.taken ? '✓' : d.time) +
                        '</button>';
                      }).join('') +
                    '</div>'
                  : (_mDoses[0] && _mDoses[0].taken
                      ? '<span class="sp-med-time" style="color:#22c55e">Tomado às '+_mDoses[0].takenAt+'</span>'
                      : '<span class="sp-med-time" style="color:#f97316;opacity:.7">Pendente · '+(_mDoses[0] ? _mDoses[0].time : m.scheduleTime)+'</span>'
                    )
                ) +
              '</div>' +
              '<button class="sp-med-del"' + Acoes.html('bekaRemoveMed', [Number(i)]) + '>✕</button>' +
            '</div>';
          }).join('')
      ) +
      '<div class="med-week-map">' +
        (function() {
          var rows = '';
          var _mn   = new Date();
          var _mSun = new Date(_mn); _mSun.setDate(_mn.getDate() - _mn.getDay());
          var _mTodayStr = _mn.toDateString();
          for (var _mi = 0; _mi < 7; _mi++) {
            var _md  = new Date(_mSun); _md.setDate(_mSun.getDate() + _mi);
            var _mIsToday  = _md.toDateString() === _mTodayStr;
            var _mIsFuture = _md > _mn && !_mIsToday;
            var _mds = _md.getFullYear()+'-'+String(_md.getMonth()+1).padStart(2,'0')+'-'+String(_md.getDate()).padStart(2,'0');
            var _taken = !_mIsFuture && _medHist[_mds] === true;
            rows += '<div class="med-week-day">' +
              '<div class="med-week-dot'+(_taken?' taken':'')+(_mIsToday?' today':'')+(_mIsFuture?' future':'')+'"></div>' +
              '<span class="med-week-lbl">'+(_mIsToday?'H':_DLBL[_md.getDay()])+'</span>' +
            '</div>';
          }
          return rows;
        })() +
      '</div>' +
      '<button class="sp-add-btn" style="margin-top:4px" data-acao="bekaAddMedModal">+ Adicionar</button>' +
    '</div>' + ''
  };
  Object.assign(_cards, _saudeCardsNovos(_tHist));
  if (!body) return _cards;

  body.innerHTML =
    '<div class="saude-wrap" style="grid-column:1/-1;min-width:0">' +
      _saudeProfileHTML(_pesoVal, _altVal, _imcVal, _imcClr, _imcLabel, _pesoTend) +
      '<div id="saudeBoard"></div>' +
    '</div>';
  SaudeBoard.render(document.getElementById('saudeBoard'), _cards);
  AreaBoard.syncButton(window._bekaCurrentView);
}

function _hvTodayStr() { return bekaHojeISO(); }

function _hvCheckDailyReset() {
  var today   = _hvTodayStr();
  var lastDay = localStorage.getItem('hydration_last_date') || today;
  if (lastDay === today) return;
  var h = BekaState.get('hydration') || { current: 0, goal: 2000 };
  if (h.current > 0) {
    var hist = JSON.parse(localStorage.getItem('hydration_hist') || '[]');
    hist.push({ date: lastDay, amount: h.current, goal: h.goal });
    if (hist.length > 60) hist = hist.slice(-60);
    localStorage.setItem('hydration_hist', JSON.stringify(hist));
  }
  BekaState.set('hydration', { current: 0, goal: h.goal }, true);
  localStorage.setItem('hydration_last_date', today);
}

function _hvSaveTodayToHist(amount, goal) {
  var today = _hvTodayStr();
  var hist  = JSON.parse(localStorage.getItem('hydration_hist') || '[]');
  var idx   = hist.findIndex(function(h) { return h.date === today; });
  if (idx !== -1) hist[idx] = { date: today, amount: amount, goal: goal };
  else            hist.push({ date: today, amount: amount, goal: goal });
  if (hist.length > 60) hist = hist.slice(-60);
  localStorage.setItem('hydration_hist', JSON.stringify(hist));
}

function _medDoseTimes(scheduleTime, intervalHours) {
  var base = /^\d{1,2}:\d{2}$/.test(scheduleTime || '') ? scheduleTime : '08:00';
  var parts = base.split(':');
  var baseMin = (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
  var times = [base];
  var step = parseFloat(intervalHours);
  if (step > 0) {
    var stepMin = Math.round(step * 60);
    var t = baseMin + stepMin;
    while (t < 24 * 60) {
      var hh = Math.floor(t / 60), mm = t % 60;
      times.push(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'));
      t += stepMin;
    }
  }
  return times;
}

function _medMigrate(m) {
  if (m.doses && Array.isArray(m.doses)) return m;
  var t = m.scheduleTime || m.time || '08:00';
  return Object.assign({}, m, {
    scheduleTime: t,
    intervalHours: m.intervalHours || 0,
    doses: [{ time: t, taken: !!m.taken, takenAt: m.taken ? (m.time || t) : null }]
  });
}
function _medGetList() { return (BekaState.get('medications') || []).map(_medMigrate); }
function _medTakenCount(m) { return (m.doses || []).filter(function(d) { return d.taken; }).length; }
function _medTotalCount(m) { return (m.doses || [1]).length; }
function _medAllTaken(m)   { var t = _medTotalCount(m); return t > 0 && _medTakenCount(m) === t; }

function _medCheckDailyReset() {
  var today   = _hvTodayStr();
  var lastDay = localStorage.getItem('med_last_date') || today;
  if (lastDay === today) return;
  var meds = _medGetList();
  var changed = meds.length > 0;
  meds = meds.map(function(m) {
    var times = _medDoseTimes(m.scheduleTime, m.intervalHours);
    return Object.assign({}, m, { doses: times.map(function(t) { return { time: t, taken: false, takenAt: null }; }) });
  });
  if (changed) BekaState.set('medications', meds, true);
  localStorage.setItem('med_last_date', today);
}

function _cvRenderHidratacao() {
  _hvCheckDailyReset();
  var body = document.getElementById('hvBody');
  var hdr  = document.getElementById('hvHeaderStat');
  var h    = BekaState.get('hydration') || { current: 0, goal: 2000 };
  var pct  = Math.min(100, Math.round(h.current / h.goal * 100));
  var circ = 2 * Math.PI * 80;
  var off  = circ * (1 - pct / 100);
  if (hdr) hdr.textContent = h.current + 'ml · ' + pct + '%';
  if (!body) return;

  var hist    = JSON.parse(localStorage.getItem('hydration_hist') || '[]');
  var today   = _hvTodayStr();
  var dayNms  = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  var last7   = [];
  for (var i = 6; i >= 0; i--) {
    var d    = new Date(today + 'T12:00:00');
    d.setDate(d.getDate() - i);
    var ds   = bekaDataISO(d);
    var rec  = hist.find(function(x) { return x.date === ds; });
    var amt  = (ds === today) ? h.current : (rec ? rec.amount : 0);
    var g    = rec ? rec.goal : h.goal;
    last7.push({ label: i === 0 ? 'Hoje' : dayNms[d.getDay()], amount: amt, goal: g, isToday: i === 0 });
  }
  var maxAmt = Math.max.apply(null, last7.map(function(x) { return x.amount; }).concat([h.goal]));

  var histHTML = last7.map(function(d) {
    var barPct  = maxAmt > 0 ? Math.min(100, Math.round(d.amount / maxAmt * 100)) : 0;
    var metaPct = maxAmt > 0 ? Math.min(100, Math.round(d.goal   / maxAmt * 100)) : 80;
    var col     = d.amount >= d.goal ? '#22d3ee' : (d.amount > 0 ? 'var(--accent)' : 'rgba(255,255,255,0.1)');
    var lbl     = d.amount > 0 ? (d.amount >= 1000 ? (d.amount/1000).toFixed(1)+'L' : d.amount+'ml') : '—';
    return '<div class="hv-hist-col' + (d.isToday ? ' hv-hist-today' : '') + '">'
      + '<div class="hv-hist-bar-wrap">'
        + '<div class="hv-hist-bar" style="height:' + barPct + '%;background:' + col + '"></div>'
        + '<div class="hv-hist-meta-line" style="bottom:' + metaPct + '%"></div>'
      + '</div>'
      + '<div class="hv-hist-lbl">' + d.label + '</div>'
      + '<div class="hv-hist-amt">' + lbl + '</div>'
    + '</div>';
  }).join('');

  body.innerHTML =

    '<div class="hv-ring-wrap">' +
      '<svg viewBox="0 0 200 200" class="hv-ring-svg">' +
        '<circle cx="100" cy="100" r="80" stroke="rgba(255,255,255,0.06)" stroke-width="12" fill="none"/>' +
        '<circle cx="100" cy="100" r="80" stroke="var(--accent)" stroke-width="12" fill="none"' +
          ' stroke-dasharray="'+circ+'" stroke-dashoffset="'+off+'"' +
          ' stroke-linecap="round" transform="rotate(-90 100 100)"/>' +
        '<text x="100" y="91" text-anchor="middle" fill="var(--text)" font-size="28" font-weight="800">'+h.current+'ml</text>' +
        '<text x="100" y="114" text-anchor="middle" fill="var(--muted)" font-size="14">/ '+h.goal+'ml · '+pct+'%</text>' +
      '</svg>' +
    '</div>' +

    '<div class="hv-section">' +
      '<div class="hv-section-lbl">Adicionar</div>' +
      '<div class="hv-btn-grid">' +
        [100,200,300,500,750,1000].map(function(ml) {
          return '<button class="hv-add-btn"' + Acoes.html('bekaAddHydration', [Number(ml)]) + ' data-depois="_cvRenderHidratacao">+'+ml+'ml</button>';
        }).join('') +
      '</div>' +
      '<div class="hv-custom-row">' +
        '<input id="hvCustom" class="hv-custom-inp" type="number" min="1" max="3000" placeholder="ml personalizado">' +
        '<button class="hv-add-btn" data-acao="_hvAddCustom">Adicionar</button>' +
      '</div>' +
    '</div>' +

    '<div class="hv-section">' +
      '<div class="hv-section-lbl">Remover</div>' +
      '<div class="hv-btn-grid">' +
        [100,200,500].map(function(ml) {
          return '<button class="hv-rem-btn"' + Acoes.html('bekaRemoveHydration', [Number(ml)]) + ' data-depois="_cvRenderHidratacao">−'+ml+'ml</button>';
        }).join('') +
        '<button class="hv-rem-btn hv-rem-zero"' + Acoes.html('bekaRemoveHydration', [99999]) + ' data-depois="_cvRenderHidratacao">Zerar dia</button>' +
      '</div>' +
    '</div>' +

    '<div class="hv-section">' +
      '<div class="hv-meta-row">' +
        '<div class="hv-section-lbl" style="margin:0">Meta diária</div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<input id="hvMeta" class="hv-custom-inp" type="number" min="500" max="5000" step="100" value="'+h.goal+'" style="width:80px">' +
          '<span style="font-size:var(--fs-detalhe);color:var(--muted)">ml</span>' +
          '<button class="hv-add-btn" style="padding:7px 14px" data-acao="_hvSetMeta">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="hv-section">' +
      '<div class="hv-section-lbl">Últimos 7 dias</div>' +
      '<div class="hv-hist-row">' + histHTML + '</div>' +
    '</div>';
}

function _hvSetMeta() {
  var val = parseInt((document.getElementById('hvMeta') || {}).value);
  if (!val || val < 100) return;
  var h = BekaState.get('hydration');
  BekaState.set('hydration', { current: h.current, goal: val });
  _hvSaveTodayToHist(h.current, val);
  _cvRenderHidratacao();
  _refreshSaude();
}
function _hvAddCustom() {
  var val = parseInt((document.getElementById('hvCustom') || {}).value);
  if (!val || val < 1) return;
  bekaAddHydration(val);
  _cvRenderHidratacao();
}

function _cvRenderExercicios() {
  var body = document.getElementById('exBody');
  var hdr  = document.getElementById('exHeaderStat');
  if (!body) return;
  var _INT_CLR = ['#22c55e','#84cc16','#eab308','#f97316','#ef4444'];
  var _INT_LBL = ['Leve','Moderado','Intenso','Forte','Máximo'];
  var _hStr    = _medTodayStr();
  var _tHist   = (typeof _loadJson === 'function') ? _loadJson('treino_hist', []) : [];
  var _tHoje   = _tHist.find(function(x) { return x.date === _hStr; }) || null;
  var _tAtivos = _tHoje ? (_tHoje.tags || []) : [];
  var _tInt    = _tHoje ? (_tHoje.intensidade || 0) : 0;
  var _tNota   = _tHoje ? (_tHoje.nota || '') : '';
  var _tTags   = (typeof _getTreinoTags === 'function') ? _getTreinoTags() : ['Cardio','Ombro','Peito','Tríceps','Bíceps','Quadríceps','Posterior','Glúteos','Core','Costas'];
  if (hdr) hdr.textContent = _tAtivos.length ? _tAtivos.join(', ') : 'Nenhum grupo selecionado';
  var _chips = _tTags.map(function(tag) {
    var on = _tAtivos.indexOf(tag) !== -1;
    return '<button class="treino-chip'+(on?' treino-chip-active':'')+'"' + Acoes.html('_toggleTreinoTag', [tag]) + ' data-depois="_cvRenderExercicios">'+tag+'</button>';
  }).join('') + '<button class="treino-chip" style="border-style:dashed;opacity:.6" data-acao="promptAddTreinoTagSeHouver">+ tipo</button>';
  var _intBtns = [1,2,3,4,5].map(function(n) {
    var on  = _tInt === n; var cor = _INT_CLR[n-1]; var ico = new Array(n+1).join('▸');
    return '<button class="acad-int-btn'+(on?' acad-int-active':'')+'"'
      +' style="flex:1;min-width:72px;padding:12px 10px;font-size:var(--fs-titulo);'+(on?'background:'+cor+';border-color:'+cor+';color:#fff':'border-color:'+cor+'44;color:'+cor)+'"'
      +Acoes.html('_setTreinoIntensidade', [Number(n)]) + ' data-depois="_cvRenderExercicios">'
      +ico+' <span style="font-size:var(--fs-detalhe);display:block;margin-top:4px">'+_INT_LBL[n-1]+'</span></button>';
  }).join('');
  body.innerHTML =
    '<div style="max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:24px;padding:8px 0">' +
    '<div class="hv-card" style="padding:20px 22px">' +
      '<div class="hv-card-title" style="font-size:var(--fs-titulo);margin-bottom:14px">Grupos Musculares</div>' +
      '<div class="acad-chips" style="gap:10px">'+_chips+'</div>' +
    '</div>' +
    '<div class="hv-card" style="padding:20px 22px">' +
      '<div class="hv-card-title" style="font-size:var(--fs-titulo);margin-bottom:14px">Intensidade</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">'+_intBtns+'</div>' +
    '</div>' +
    '<div class="hv-card" style="padding:20px 22px">' +
      '<div class="hv-card-title" style="font-size:var(--fs-titulo);margin-bottom:14px">Observações</div>' +
      '<textarea id="exNota" class="sp-scratch" style="min-height:110px;font-size:var(--fs-titulo);line-height:1.6" placeholder="Como foi o treino? Notas de desempenho...">'+_escHtml(_tNota)+'</textarea>' +
      '<button class="sp-add-btn" style="width:100%;margin-top:14px;padding:14px;font-size:var(--fs-titulo);font-weight:600" data-acao="_exSaveNota">Salvar treino</button>' +
    '</div>' +
    '</div>';
}

function _exSaveNota() {
  var nota = (document.getElementById('exNota') || {}).value || '';
  if (typeof _saveAcadNota === 'function') _saveAcadNota(nota);
  closeCentralView();
  _refreshSaude();
  if (typeof showToast === 'function') showToast('Treino salvo!', 'success');
}

function _renderTrabalhoLeft(body) {

  var _dtStr    = bekaHojeISO();
  var _dtTasks  = (typeof _getDailyTasks === 'function') ? _getDailyTasks(_dtStr) : [];
  var _dtVis    = _dtTasks.filter(function(t) { return !t.transferred; });
  var _dtFeitas = _dtVis.filter(function(t) { return t.feito; }).length;
  var _dtTotal  = _dtVis.length;
  var _dtPct    = _dtTotal > 0 ? Math.round(_dtFeitas / _dtTotal * 100) : 0;
  var _dtPend   = _dtVis.filter(function(t) { return !t.feito; });
  var _dtDone   = _dtVis.filter(function(t) { return t.feito; });

  function _spDtItem(t) {
    var sid = t.id.replace(/'/g, '');
    return '<div class="sp-dt-item' + (t.feito ? ' sp-dt-done' : '') + '">' +
      '<button class="sp-dt-chk' + (t.feito ? ' checked' : '') + '"' + Acoes.html('_spDtToggle', [String(_dtStr), String(sid)]) + '>' +
        (t.feito ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><polyline points="20 6 9 17 4 12"/></svg>' : '') +
      '</button>' +
      '<span class="sp-dt-title">' + _escHtml(t.titulo) + '</span>' +
      (t.recorrId ? '<span class="sp-dt-badge" title="Recorrente">↺</span>' : '') +
      '<button class="sp-dt-del"' + Acoes.html('_spDtDel', [String(_dtStr), String(sid)]) + ' title="Remover">✕</button>' +
    '</div>';
  }

  var tarefasWidgetHTML =
    '<div class="sp-widget wk-tarefas">' +
      '<div class="sp-widget-hd">Tarefas de trabalho' +
        '<button class="sp-dt-manage-btn" data-acao="openTarefasModal" title="Tarefas recorrentes">⚙</button>' +
      '</div>' +

      '<div class="wk-tarefas-prog"><div class="sp-dt-prog-wrap"><div class="sp-dt-prog-fill" style="width:' + _dtPct + '%"></div></div>' +
        '<span class="wk-tarefas-pct">' + _dtFeitas + '/' + _dtTotal + '</span></div>' +
      '<div id="spDtList">' +
        (_dtTotal === 0
          ? '<div style="font-size:var(--fs-detalhe);color:var(--muted);opacity:.5;padding:8px 0">Nenhuma tarefa hoje.</div>'
          : _dtPend.map(_spDtItem).join('') + _dtDone.map(_spDtItem).join('')
        ) +
      '</div>' +
      (_spDtAdding
        ? '<div class="wk-dt-new">' +
            '<input id="spDtInput" class="sp-field-inp" type="text" maxlength="120" placeholder="Nova tarefa… (Enter salva, Esc cancela)"' + Acoes.html('_spDtKey', [Acoes.EV], 'keydown') + '>' +
            '<button class="sp-add-btn" style="width:auto;margin-top:0" data-acao="_spDtAdd">Salvar</button>' +
          '</div>'
        : '<button class="sp-add-btn" style="margin-top:8px;width:100%" data-acao="_spDtOpenNew">+ Nova tarefa</button>') +
    '</div>';

  var agendaWidgetHTML = BekaWidgets.cartaoAgenda(false);

  if (!body) return { agenda: agendaWidgetHTML, tarefas: tarefasWidgetHTML };

  body.innerHTML =
    '<div class="wk-wrap" style="grid-column:1/-1;min-width:0">' +
      _wkProfileHTML() +
      '<div id="trabalhoBoard"></div>' +
    '</div>';
  TrabalhoBoard.render(document.getElementById('trabalhoBoard'), {
    agenda: agendaWidgetHTML, tarefas: tarefasWidgetHTML
  });
  AreaBoard.syncButton(window._bekaCurrentView);
  if (typeof agendaRenderCardHoje === 'function') agendaRenderCardHoje();

  if (_spDtAdding) {
    var _ni = document.getElementById('spDtInput');
    if (_ni) _ni.focus();
  }
  if (_wkWFocus) {
    var _wf = document.querySelector('[data-wkf="' + _wkWFocus + '"] input');
    if (_wf) _wf.focus();
    _wkWFocus = null;
  }
}

var TrabalhoBoard = AreaBoard.create({
  id: 'trabalho',
  orderKey:   'ap_work_card_order',
  layoutKey:  'ap_work_card_layout',
  hiddenKey:  'trabalho_cards_hidden',
  widgetsKey: 'ap_work_widgets',
  defaultOrder: ['agenda', 'tarefas'],
  cards: {
    agenda: { nome: 'Agenda', cor: '#FF8800' },
    tarefas: { nome: 'Tarefas de trabalho', cor: '#FF8800' }
  },
  catalog: [
    { id: 'metas',      nome: 'Metas mensais', cor: '#FF8800', icone: '🎯', descricao: 'Metas do mês com progresso e prazo.' },
    { id: 'reunioes',   nome: 'Reuniões',      cor: '#3b82f6', icone: '🗓️', descricao: 'Próximas reuniões, pauta e anotações.' },
    { id: 'projetos',   nome: 'Projetos',      cor: '#a78bfa', icone: '📁', descricao: 'Resumo dos projetos em andamento.' },
    { id: 'clientes',   nome: 'Clientes',      cor: '#14b8a6', icone: '🤝', descricao: 'Contatos, pendências e último retorno de cada cliente.' },
    { id: 'relatorios', nome: 'Relatórios',    cor: '#e05b8a', icone: '📊', descricao: 'Relatórios recorrentes e datas de entrega.' },
    { id: 'atualizacoes', nome: 'Atualizações do sistema', cor: '#6e7bff', icone: '🛠️', descricao: 'As 5 últimas atualizações que entraram na main do sistema da empresa (só leitura).' }
  ],
  widgetBody: function (w) { return _wkWidgetBody(w); },
  rerender: function () { _refreshTrabalho(); }
});

function _pickPhoto(cb) {
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.onchange = function () {
    var f = inp.files && inp.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var S = 192, s = Math.min(img.width, img.height);
        var cv = document.createElement('canvas');
        cv.width = cv.height = S;
        cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, S, S);
        try { cb(cv.toDataURL('image/jpeg', 0.85)); }
        catch (e) { if (typeof showToast === 'function') showToast('Não consegui salvar a foto', 'error'); }
      };
      img.onerror = function () { if (typeof showToast === 'function') showToast('Esse arquivo não é uma imagem', 'error'); };
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
  };
  inp.click();
}
var _CAM_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
function _avatarHTML(foto, iniciais, extraCls, acao, args) {
  return '<button type="button" class="hp-avatar ' + (extraCls || '') + (foto ? ' has-foto' : '') + '"' + Acoes.html(acao, args) + ' ' +
    'title="' + (foto ? 'Trocar foto' : 'Adicionar foto') + '" aria-label="' + (foto ? 'Trocar foto' : 'Adicionar foto') + '">' +
    (foto ? '<img src="' + foto + '" alt="">' : _escHtml(iniciais)) +
    '<span class="hp-avatar-cam">' + _CAM_SVG + '</span>' +
  '</button>';
}

var _wkSalVisivel = {};

function _wkParseHorario(txt) {
  return String(txt || '').split(/[·,;|]/).map(function (seg) {
    var m = seg.match(/(\d{1,2})[:h](\d{2})\s*[–—-]\s*(\d{1,2})[:h](\d{2})(.*)/);
    if (!m) return null;
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    return { ini: p2(m[1]) + ':' + m[2], fim: p2(m[3]) + ':' + m[4],
             tipo: /almo|pausa|interv|caf[eé]|descanso/i.test(m[5]) ? 'intervalo' : 'trabalho' };
  }).filter(Boolean);
}
function _wkCompanies() {
  var a = null;
  try { a = JSON.parse(localStorage.getItem('ap_work_companies')); } catch (e) {}
  var mudou = false;
  if (!Array.isArray(a)) {
    a = [{ id: 'emp-1', nome: 'Empresa Exemplo', horario: '09:00–12:00 · 13:00–18:00', salario: '' }];
    mudou = true;
  }
  a.forEach(function (c) {
    if (!Array.isArray(c.periodos)) { c.periodos = _wkParseHorario(c.horario); mudou = true; }
    if ('horario' in c) { delete c.horario; mudou = true; }
  });
  if (mudou) localStorage.setItem('ap_work_companies', JSON.stringify(a));
  return a;
}
function _wkSaveCompanies(a) { localStorage.setItem('ap_work_companies', JSON.stringify(a)); }
function _wkMin(h) { var p = String(h || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
function _wkHorasTxt(min) {
  var h = Math.floor(min / 60), m = min % 60;
  return h + 'h' + (m ? String(m).padStart(2, '0') : '');
}

function _wkHorarioHTML(per) {
  if (!per || !per.length) return '<span class="hp-val wk-empty">—</span><span class="hp-lbl">Horário de trabalho</span>';
  var ord = per.slice().sort(function (a, b) { return _wkMin(a.ini) - _wkMin(b.ini); });
  var total = 0;
  var blocos = ord.map(function (p) {
    var dur = Math.max(0, _wkMin(p.fim) - _wkMin(p.ini));
    if (p.tipo !== 'intervalo') total += dur;
    return '<span class="wk-per' + (p.tipo === 'intervalo' ? ' wk-per--pausa' : '') + '">' +
      (p.tipo === 'intervalo' ? '<span class="wk-per-ico" title="Intervalo"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg></span>' : '') +
      _escHtml(p.ini) + '<span class="wk-per-sep">–</span>' + _escHtml(p.fim) +
    '</span>';
  }).join('');
  return '<span class="wk-pers">' + blocos + '</span>' +
    '<span class="hp-lbl">Horário de trabalho' + (total ? ' · <b class="wk-total">' + _wkHorasTxt(total) + ' por dia</b>' : '') + '</span>';
}
var _WK_EYE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
var _WK_EYE_OFF = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
function _wkProfileHTML() {
  var emps = _wkCompanies();
  var rows = emps.map(function (c, i) {
    var id = String(c.id).replace(/'/g, '');
    var vis = !!_wkSalVisivel[c.id];
    var sal = c.salario
      ? '<span class="hp-val wk-sal">' + (vis ? _escHtml(c.salario) : '••••••') + '</span>' +
        '<button class="wk-eye"' + Acoes.html('_wkToggleSal', [String(id)]) + ' title="' + (vis ? 'Ocultar salário' : 'Mostrar salário') + '" aria-label="' + (vis ? 'Ocultar salário' : 'Mostrar salário') + '">' + (vis ? _WK_EYE_OFF : _WK_EYE) + '</button>'
      : '<span class="hp-val wk-sal wk-empty">—</span>';
    return '<div class="wk-emp">' +
      _avatarHTML(c.foto, _saudeIniciais(c.nome), 'wk-avatar', '_wkFoto', [String(id)]) +
      '<div class="hp-id">' + (i === 0 ? _cab('trabalho') : '') + '<div class="hp-name">' + _escHtml(c.nome || 'Empresa sem nome') + '</div>' +
        '<div class="hp-age">' + (emps.length > 1 ? 'Empresa / cliente' : 'Empresa atual') + '</div></div>' +
      '<div class="hp-stats wk-stats">' +
        '<div class="hp-stat wk-hor">' + _wkHorarioHTML(c.periodos) + '</div>' +
        '<div class="hp-stat"><span class="wk-sal-row">' + sal + '</span><span class="hp-lbl">Salário</span></div>' +
      '</div>' +
      '<button class="hp-edit"' + Acoes.html('_wkEditCompany', [String(id)]) + '>Editar</button>' +
    '</div>';
  }).join('');

  var add = TrabalhoBoard.editing ? '<div class="wk-add-row"><button class="hp-edit wk-add"' + Acoes.html('_wkEditCompany', [null]) + '>+ Adicionar empresa</button></div>' : '';
  return '<div class="sp-widget hp-card wk-card">' + (emps.length ? '' : '<div class="wk-emp"><div class="hp-id">' + _cab('trabalho') + '</div></div>') + rows + add + '</div>';
}
function _wkToggleSal(id) {
  _wkSalVisivel[id] = !_wkSalVisivel[id];
  _refreshTrabalho();
}
function _wkFoto(id) {
  _pickPhoto(function (url) {
    var emps = _wkCompanies(), c = emps.find(function (x) { return x.id === id; });
    if (!c) return;
    c.foto = url;
    _wkSaveCompanies(emps);
    _refreshTrabalho();
  });
}

function _wkPerRowHTML(p) {
  return '<div class="wk-per-row">' +
    '<input type="time" class="sp-field-inp" data-ini value="' + _escHtml(p.ini || '') + '">' +
    '<span class="wk-per-sep">até</span>' +
    '<input type="time" class="sp-field-inp" data-fim value="' + _escHtml(p.fim || '') + '">' +
    '<select class="sp-field-inp" data-tipo>' +
      '<option value="trabalho"' + (p.tipo !== 'intervalo' ? ' selected' : '') + '>Trabalho</option>' +
      '<option value="intervalo"' + (p.tipo === 'intervalo' ? ' selected' : '') + '>Intervalo / almoço</option>' +
    '</select>' +
    '<button type="button" class="wk-per-x" data-perx title="Remover período">✕</button>' +
  '</div>';
}

function _wkEditCompany(id) {
  var emps = _wkCompanies();
  var c = id ? emps.find(function (x) { return x.id === id; }) : null;
  var novo = !c;
  c = c || { nome: '', periodos: [{ ini: '08:00', fim: '12:00', tipo: 'trabalho' }, { ini: '13:00', fim: '18:00', tipo: 'trabalho' }], salario: '' };
  var ov = document.createElement('div');
  ov.className = 'kb-modal-ov hp-modal-ov';
  ov.innerHTML = '<div class="kb-modal hp-modal wk-modal">' +
    '<div class="kb-modal-header"><div class="kb-modal-label" style="font-size:var(--fs-texto)">' + (novo ? 'Adicionar empresa' : 'Editar empresa') + '</div>' +
      '<button class="kb-modal-close" data-x>✕</button></div>' +
    '<label class="sp-field-lbl">Empresa / cliente</label><input id="wkNome" class="sp-field-inp" type="text" maxlength="60" value="' + _escHtml(c.nome) + '" placeholder="Nome da empresa">' +
    '<label class="sp-field-lbl">Horário de trabalho</label>' +
    '<div class="wk-per-list">' + (c.periodos || []).map(_wkPerRowHTML).join('') + '</div>' +
    '<button type="button" class="wk-per-add" data-peradd>+ Período</button>' +
    '<label class="sp-field-lbl">Salário</label><input id="wkSal" class="sp-field-inp" type="password" autocomplete="off" maxlength="40" value="' + _escHtml(c.salario) + '" placeholder="R$ 0,00">' +
    (c.foto ? '<button type="button" class="wk-per-add" data-nofoto>Remover foto</button>' : '') +
    '<div style="display:flex;gap:8px;margin-top:4px">' +
      '<button class="sp-add-btn" style="flex:1;margin-top:0" data-save>Salvar</button>' +
      (novo || emps.length < 2 ? '' : '<button class="sp-add-btn wk-del" style="width:auto;margin-top:0" data-del>Remover</button>') +
      '<button class="sp-add-btn" style="width:auto;margin-top:0" data-x>Cancelar</button></div>' +
  '</div>';
  document.body.appendChild(ov);
  var semFoto = false;
  function close() { ov.remove(); }
  ov.addEventListener('click', function (e) {
    var t = e.target;
    if (t === ov || t.hasAttribute('data-x')) return close();
    if (t.hasAttribute('data-perx')) return t.closest('.wk-per-row').remove();
    if (t.hasAttribute('data-peradd')) {
      var list = ov.querySelector('.wk-per-list');
      var ult = list.querySelector('.wk-per-row:last-child [data-fim]');
      list.insertAdjacentHTML('beforeend', _wkPerRowHTML({ ini: ult ? ult.value : '', fim: '', tipo: 'trabalho' }));
      return;
    }
    if (t.hasAttribute('data-nofoto')) { semFoto = true; t.remove(); }
  });
  ov.querySelector('[data-save]').addEventListener('click', function () {
    var nome = ov.querySelector('#wkNome').value.trim();
    if (!nome) { ov.querySelector('#wkNome').style.borderColor = 'rgba(239,68,68,.6)'; return; }
    var per = Array.prototype.map.call(ov.querySelectorAll('.wk-per-row'), function (r) {
      return { ini: r.querySelector('[data-ini]').value, fim: r.querySelector('[data-fim]').value, tipo: r.querySelector('[data-tipo]').value };
    }).filter(function (p) { return p.ini && p.fim; });
    var dados = { nome: nome, periodos: per, salario: ov.querySelector('#wkSal').value.trim() };
    if (novo) emps.push(Object.assign({ id: 'emp-' + Date.now() }, dados));
    else {
      var alvo = emps.find(function (x) { return x.id === id; });
      Object.assign(alvo, dados);
      if (semFoto) delete alvo.foto;
    }
    _wkSaveCompanies(emps);
    close();
    _refreshTrabalho();
    if (typeof showToast === 'function') showToast(novo ? 'Empresa adicionada ✓' : 'Empresa atualizada ✓', 'success');
  });
  var del = ov.querySelector('[data-del]');
  if (del) del.addEventListener('click', async function () {
    if (!(await bekaConfirmar('Remover ' + c.nome + ' do perfil profissional?', { ok: 'Remover', perigo: true }))) return;
    _wkSaveCompanies(emps.filter(function (x) { return x.id !== id; }));
    delete _wkSalVisivel[id];
    close();
    _refreshTrabalho();
  });
  setTimeout(function () { var n = ov.querySelector('#wkNome'); if (n) n.focus(); }, 30);
}

var _wkWForm = {};
var _wkWFocus = null;
function _wkWLoad(id, fb) { try { var v = JSON.parse(localStorage.getItem('ap_work_w_' + id)); return v == null ? fb : v; } catch (e) { return fb; } }
function _wkWSaveData(id, v) { localStorage.setItem('ap_work_w_' + id, JSON.stringify(v)); }
function _wkHoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function _wkDias(iso) {
  var a = new Date(_wkHoje() + 'T12:00:00'), b = new Date(iso + 'T12:00:00');
  return Math.round((b - a) / 86400000);
}
function _wkDataCurta(iso) {
  var n = _wkDias(iso);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  if (n === -1) return 'Ontem';
  var d = new Date(iso + 'T12:00:00');
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
}
function _wkWOpen(id) { _wkWForm[id] = true; _wkWFocus = id; _refreshTrabalho(); }
function _wkWClose(id) { _wkWForm[id] = false; _refreshTrabalho(); }
function _wkWKey(e, id) {
  if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); _wkWSubmit(id); }
  else if (e.key === 'Escape') { e.stopPropagation(); _wkWClose(id); }
}
function _wkV(sel) { var el = document.querySelector(sel); return el ? el.value.trim() : ''; }
function _wkWId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

function _wkWRemoverDados(id, itemId) {
  var removido = null;
  var fora = function (x) { if (x.id === itemId) { removido = x; return false; } return true; };
  if (id === 'metas') {
    var all = _wkWLoad('metas', {}), mes = _wkHoje().slice(0, 7);
    all[mes] = (all[mes] || []).filter(fora);
    _wkWSaveData('metas', all);
  } else {
    _wkWSaveData(id, _wkWLoad(id, []).filter(fora));
  }
  return removido;
}
function _wkWRemove(id, itemId) {
  _wkWRemoverDados(id, itemId);
  _refreshTrabalho();
}

function _wkWFooter(id, rotulo, campos) {
  if (!_wkWForm[id]) return '<button class="sp-add-btn wkw-new"' + Acoes.html('_wkWOpen', [String(id)]) + '>' + rotulo + '</button>';
  return '<div class="wkw-form" data-wkf="' + id + '"' + Acoes.html('_wkWKey', [Acoes.EV, String(id)], 'keydown') + '>' + campos +
    '<div class="wkw-form-btns"><button class="sp-add-btn"' + Acoes.html('_wkWSubmit', [String(id)]) + '>Salvar</button>' +
    '<button class="sp-add-btn wkw-cancel"' + Acoes.html('_wkWClose', [String(id)]) + '>Cancelar</button></div></div>';
}
var _WKW_X = function (id, itemId) {
  return '<button class="wkw-x" title="Remover"' + Acoes.html('_wkWRemove', [String(id), String(itemId)]) + '>✕</button>';
};

function _wkWidgetBody(w) {
  var f = _wkWidgets[w.id];
  return f ? f() : null;
}
var _wkWidgets = {

  metas: function () {
    var mes = _wkHoje().slice(0, 7);
    var lista = (_wkWLoad('metas', {})[mes] || []);
    var feitas = lista.filter(function (m) { return m.alvo ? m.atual >= m.alvo : m.feita; }).length;
    var nomeMes = new Date().toLocaleDateString('pt-BR', { month: 'long' });
    var itens = lista.map(function (m) {
      var ok = m.alvo ? m.atual >= m.alvo : m.feita;
      var pct = m.alvo ? Math.min(100, Math.round(m.atual / m.alvo * 100)) : (m.feita ? 100 : 0);
      return '<div class="wkw-item wkw-meta' + (ok ? ' wkw-ok' : '') + '">' +
        '<div class="wkw-row">' +
          (m.alvo ? '' : '<button class="sp-dt-chk' + (m.feita ? ' checked' : '') + '"' + Acoes.html('_wkMetaToggle', [String(m.id)]) + '>' +
            (m.feita ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><polyline points="20 6 9 17 4 12"/></svg>' : '') + '</button>') +
          '<span class="wkw-title">' + _escHtml(m.titulo) + '</span>' +
          (m.alvo
            ? '<span class="wkw-ctrl"><button' + Acoes.html('_wkMetaStep', [String(m.id), -1]) + ' title="Diminuir">−</button>' +
                '<span class="wkw-num">' + m.atual + '/' + m.alvo + '</span>' +
                '<button' + Acoes.html('_wkMetaStep', [String(m.id), 1]) + ' title="Aumentar">＋</button></span>'
            : '') +
          _WKW_X('metas', m.id) +
        '</div>' +
        (m.alvo ? '<div class="wkw-bar"><div style="width:' + pct + '%"></div></div>' : '') +
      '</div>';
    }).join('');
    return '<div class="wkw-sub">' + nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1) + ' · ' +
        (lista.length ? feitas + ' de ' + lista.length + ' concluída' + (lista.length > 1 ? 's' : '') : 'nenhuma meta ainda') + '</div>' +
      '<div class="wkw-list">' + itens + '</div>' +
      _wkWFooter('metas', '+ Nova meta',
        '<input class="sp-field-inp" id="wkfMetaT" maxlength="80" placeholder="Meta (ex.: Fechar 20 notas fiscais)">' +
        '<input class="sp-field-inp" id="wkfMetaA" type="number" min="1" step="1" placeholder="Quantidade (opcional)">');
  },

  reunioes: function () {
    var hoje = _wkHoje(), agora = new Date().toTimeString().slice(0, 5);

    var lista = _wkWLoad('reunioes', []).filter(function (r) { return r.data >= hoje; }).sort(function (a, b) { return (a.data + (a.hora || '')) < (b.data + (b.hora || '')) ? -1 : 1; });
    var itens = lista.map(function (r) {
      var passou = r.data === hoje && r.hora && r.hora < agora;
      return '<div class="wkw-item' + (passou ? ' wkw-ok' : '') + '"><div class="wkw-row">' +
        '<span class="wkw-date' + (r.data === hoje ? ' wkw-date--hoje' : '') + '">' + _wkDataCurta(r.data) + (r.hora ? ' · ' + r.hora : '') + '</span>' +
        '<span class="wkw-title">' + _escHtml(r.titulo) + (r.local ? '<small>' + _escHtml(r.local) + '</small>' : '') + '</span>' +
        _WKW_X('reunioes', r.id) +
      '</div></div>';
    }).join('');
    return (lista.length ? '<div class="wkw-list">' + itens + '</div>' : '<div class="sp-empty-sm">Nenhuma reunião marcada.</div>') +
      _wkWFooter('reunioes', '+ Nova reunião',
        '<input class="sp-field-inp" id="wkfReuT" maxlength="80" placeholder="Assunto">' +
        '<div class="wkw-form-row"><input class="sp-field-inp" id="wkfReuD" type="date" value="' + hoje + '">' +
        '<input class="sp-field-inp" id="wkfReuH" type="time"></div>' +
        '<input class="sp-field-inp" id="wkfReuL" maxlength="60" placeholder="Local ou link (opcional)">');
  },

  projetos: function () {
    var ps = (BekaState.get('projects') || []).filter(function (p) { return !p.arquivado; });
    var itens = ps.map(function (p) {
      var s = (typeof _pjStats === 'function') ? _pjStats(p) : { pct: 0, done: 0, total: 0 };
      return '<button class="wkw-item wkw-proj"' + Acoes.html('_wkAbrirProjeto', [String(p.id).replace(/'/g, '')]) + '>' +
        '<div class="wkw-row"><span class="wkw-dot" style="background:' + (p.cor || '#FF8800') + '"></span>' +
          '<span class="wkw-title">' + _escHtml(p.titulo || 'Sem nome') + '</span>' +
          '<span class="wkw-num">' + BekaProjetos.STATUS[BekaProjetos.statusDe(p)] + ' · ' + s.pct + '%</span></div>' +
        '<div class="wkw-bar"><div style="width:' + s.pct + '%;background:' + (p.cor || '#FF8800') + '"></div></div>' +
      '</button>';
    }).join('');
    return (ps.length ? '<div class="wkw-list">' + itens + '</div>' : '<div class="sp-empty-sm">Nenhum projeto ainda.</div>') +
      '<button class="sp-add-btn wkw-new"' + Acoes.html('goView', ['projetos']) + '>Abrir Projetos →</button>';
  },

  clientes: function () {
    var lista = _wkWLoad('clientes', []);
    var itens = lista.map(function (c) {
      var d = c.retorno ? _wkDias(c.retorno) : null;
      var ret = d === null ? 'sem retorno registrado' : d === 0 ? 'retorno hoje' : 'último retorno há ' + (-d) + ' dia' + (d === -1 ? '' : 's');
      return '<div class="wkw-item"><div class="wkw-row">' +
        '<span class="wkw-ini">' + _escHtml(_saudeIniciais(c.nome)) + '</span>' +
        '<span class="wkw-title">' + _escHtml(c.nome) + '<small>' + (c.contato ? _escHtml(c.contato) + ' · ' : '') + ret + '</small>' +
          (c.pendencia ? '<small class="wkw-pend">⏳ ' + _escHtml(c.pendencia) + '</small>' : '') + '</span>' +
        '<button class="wkw-mini"' + Acoes.html('_wkClienteRetorno', [String(c.id)]) + ' title="Registrar retorno hoje">✓ Retorno</button>' +
        _WKW_X('clientes', c.id) +
      '</div></div>';
    }).join('');
    return (lista.length ? '<div class="wkw-list">' + itens + '</div>' : '<div class="sp-empty-sm">Nenhum cliente cadastrado.</div>') +
      _wkWFooter('clientes', '+ Novo cliente',
        '<input class="sp-field-inp" id="wkfCliN" maxlength="60" placeholder="Nome do cliente">' +
        '<input class="sp-field-inp" id="wkfCliC" maxlength="60" placeholder="Contato (telefone, e-mail…)">' +
        '<input class="sp-field-inp" id="wkfCliP" maxlength="100" placeholder="Pendência (opcional)">');
  },

  relatorios: function () {
    var lista = _wkWLoad('relatorios', []).slice().sort(function (a, b) {
      return (a.entregue ? 1 : 0) - (b.entregue ? 1 : 0) || (a.prazo < b.prazo ? -1 : 1);
    });
    var itens = lista.map(function (r) {
      var d = _wkDias(r.prazo);
      var st = r.entregue ? ['entregue', 'ok']
        : d < 0 ? ['atrasado ' + (-d) + ' dia' + (d === -1 ? '' : 's'), 'late']
        : d === 0 ? ['vence hoje', 'today']
        : ['vence em ' + d + ' dia' + (d === 1 ? '' : 's'), ''];
      return '<div class="wkw-item' + (r.entregue ? ' wkw-ok' : '') + '"><div class="wkw-row">' +
        '<span class="wkw-title">' + _escHtml(r.nome) +
          '<small><span class="wkw-st wkw-st--' + st[1] + '">' + st[0] + '</span> · ' + _wkDataCurta(r.prazo) +
          (r.recorrencia ? ' · ↺ ' + r.recorrencia : '') + '</small></span>' +
        (r.entregue ? '' : '<button class="wkw-mini"' + Acoes.html('_wkRelEntregue', [String(r.id)]) + '>✓ Entregue</button>') +
        _WKW_X('relatorios', r.id) +
      '</div></div>';
    }).join('');
    return (lista.length ? '<div class="wkw-list">' + itens + '</div>' : '<div class="sp-empty-sm">Nenhum relatório cadastrado.</div>') +
      _wkWFooter('relatorios', '+ Novo relatório',
        '<input class="sp-field-inp" id="wkfRelN" maxlength="80" placeholder="Relatório (ex.: Fechamento do mês)">' +
        '<div class="wkw-form-row"><input class="sp-field-inp" id="wkfRelP" type="date" value="' + _wkHoje() + '">' +
        '<select class="sp-field-inp" id="wkfRelR"><option value="">Uma vez</option><option value="semanal">Semanal</option><option value="mensal">Mensal</option></select></div>');
  },

  atualizacoes: function () {
    var a = _wkAtualiz;
    if ((!a.html || Date.now() - a.quando > 600000) && !a.carregando) _wkAtualizBuscar();
    return '<div id="wkAtualiz">' + (a.html || '<div class="sp-empty-sm">Buscando no GitHub…</div>') + '</div>';
  }
};

var _WK_REPO_SISTEMA = 'exemplo/sistema-da-empresa';
var _wkAtualiz = { html: '', quando: 0, carregando: false };
function _wkAtualizQuando(iso) {
  var t = Date.parse(iso || ''); if (!t) return '';
  var h = Math.round((Date.now() - t) / 3600000);
  if (h < 1) return 'agora há pouco';
  if (h < 24) return 'há ' + h + ' h';
  var d = Math.round(h / 24);
  return d === 1 ? 'ontem' : 'há ' + d + ' dias';
}

function _wkAtualizHTML(r) {
  var itens = (r.itens || []).slice(0, 5).map(function (c) {
    return '<div class="wkw-item"><div class="wkw-row"><span class="wkw-title">' + _escHtml(c.titulo) +
      '<small>' + _wkAtualizQuando(c.quando) + '</small></span></div></div>';
  }).join('');
  return '<div class="wkw-list">' + (itens || '<div class="sp-empty-sm">Nada entrou na main ainda.</div>') + '</div>' +
    '<button class="sp-add-btn wkw-new"' + Acoes.html('_wkAtualizReload', []) + '>↻ Atualizar</button>';
}
function _wkAtualizBuscar() {
  var api = window.bekaServicos && window.bekaServicos.githubAtualizacoes;
  if (!api || _wkAtualiz.carregando) return;
  _wkAtualiz.carregando = true;
  Promise.resolve().then(function () { return api(_WK_REPO_SISTEMA); }).catch(function () { return { ok: false, erro: 'rede' }; }).then(function (r) {
    _wkAtualiz.carregando = false; _wkAtualiz.quando = Date.now();
    _wkAtualiz.html = r && r.ok ? _wkAtualizHTML(r)
      : '<div class="sp-empty-sm">' + _escHtml(typeof BekaGithub !== 'undefined' ? BekaGithub.textoErro((r && r.erro) || 'rede') : 'não consegui ler o GitHub') + '</div>' +
        '<button class="sp-add-btn wkw-new"' + Acoes.html('_wkAtualizReload', []) + '>↻ Tentar de novo</button>';
    var el = document.getElementById('wkAtualiz');
    if (el) el.innerHTML = _wkAtualiz.html;
  });
}
function _wkAtualizReload() { _wkAtualiz.html = ''; _refreshTrabalho(); }

function _wkWAdicionar(id, d) {
  var item;
  if (id === 'metas') {
    var alvo = parseInt(d.alvo, 10);
    var all = _wkWLoad('metas', {}), mes = _wkHoje().slice(0, 7);
    item = { id: _wkWId(), titulo: d.titulo, alvo: alvo > 0 ? alvo : 0, atual: 0, feita: false };
    (all[mes] = all[mes] || []).push(item);
    _wkWSaveData('metas', all);
  } else if (id === 'reunioes') {
    item = { id: _wkWId(), titulo: d.titulo, data: d.data || _wkHoje(), hora: d.hora || '', local: d.local || '' };
    _wkWSaveData('reunioes', _wkWLoad('reunioes', []).concat(item));
  } else if (id === 'clientes') {
    item = { id: _wkWId(), nome: d.nome, contato: d.contato || '', pendencia: d.pendencia || '', retorno: '' };
    _wkWSaveData('clientes', _wkWLoad('clientes', []).concat(item));
  } else if (id === 'relatorios') {
    item = { id: _wkWId(), nome: d.nome, prazo: d.prazo || _wkHoje(), recorrencia: d.recorrencia || '', entregue: false };
    _wkWSaveData('relatorios', _wkWLoad('relatorios', []).concat(item));
  }
  return item || null;
}
function _wkWSubmit(id) {
  var bad = function (sel) { var el = document.querySelector(sel); if (el) { el.style.borderColor = 'rgba(239,68,68,.6)'; el.focus(); } };
  if (id === 'metas') {
    var t = _wkV('#wkfMetaT'); if (!t) return bad('#wkfMetaT');
    _wkWAdicionar('metas', { titulo: t, alvo: _wkV('#wkfMetaA') });
  } else if (id === 'reunioes') {
    var rt = _wkV('#wkfReuT'); if (!rt) return bad('#wkfReuT');
    _wkWAdicionar('reunioes', { titulo: rt, data: _wkV('#wkfReuD'), hora: _wkV('#wkfReuH'), local: _wkV('#wkfReuL') });
  } else if (id === 'clientes') {
    var cn = _wkV('#wkfCliN'); if (!cn) return bad('#wkfCliN');
    _wkWAdicionar('clientes', { nome: cn, contato: _wkV('#wkfCliC'), pendencia: _wkV('#wkfCliP') });
  } else if (id === 'relatorios') {
    var rn = _wkV('#wkfRelN'); if (!rn) return bad('#wkfRelN');
    _wkWAdicionar('relatorios', { nome: rn, prazo: _wkV('#wkfRelP'), recorrencia: _wkV('#wkfRelR') });
  }
  _wkWForm[id] = false;
  _refreshTrabalho();
}
function _wkMetaEdit(mid, fn) {
  var all = _wkWLoad('metas', {}), mes = _wkHoje().slice(0, 7);
  var m = (all[mes] || []).find(function (x) { return x.id === mid; });
  if (!m) return;
  fn(m);
  _wkWSaveData('metas', all);
  _refreshTrabalho();
}
function _wkMetaToggle(mid) { _wkMetaEdit(mid, function (m) { m.feita = !m.feita; }); }
function _wkMetaStep(mid, d) { _wkMetaEdit(mid, function (m) { m.atual = Math.max(0, Math.min(m.alvo, (m.atual || 0) + d)); }); }

function _wkClienteRetornoDados(cid) {
  var l = _wkWLoad('clientes', []);
  var c = l.find(function (x) { return x.id === cid; });
  if (!c) return null;
  c.retorno = _wkHoje();
  _wkWSaveData('clientes', l);
  return c;
}
function _wkRelEntregueDados(rid) {
  var l = _wkWLoad('relatorios', []);
  var r = l.find(function (x) { return x.id === rid; });
  if (!r) return null;
  if (r.recorrencia) {

    var d = new Date(r.prazo + 'T12:00:00');
    if (r.recorrencia === 'semanal') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
    r.prazo = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  } else r.entregue = true;
  _wkWSaveData('relatorios', l);
  return r;
}
function _wkClienteRetorno(cid) {
  if (_wkClienteRetornoDados(cid)) _refreshTrabalho();
}
function _wkRelEntregue(rid) {
  var r = _wkRelEntregueDados(rid);
  if (!r) return;
  if (r.recorrencia && typeof showToast === 'function') showToast('Entregue ✓ — próximo prazo: ' + _wkDataCurta(r.prazo), 'success');
  _refreshTrabalho();
}
function _wkAbrirProjeto(pid) {
  if (typeof _kbActiveProjectId !== 'undefined') _kbActiveProjectId = pid;
  goView('projetos');
}

var _spDtAdding = false;
function _spDtOpenNew() { _spDtAdding = true; _refreshTrabalho(); }
function _spDtKey(e) {
  if (e.key === 'Enter') { e.preventDefault(); _spDtAdd(); }
  else if (e.key === 'Escape') { e.stopPropagation(); _spDtAdding = false; _refreshTrabalho(); }
}

function _dtCriarTarefa(dataISO, titulo) {
  var all = JSON.parse(localStorage.getItem('daily_tasks') || '{}');
  if (!all[dataISO]) all[dataISO] = [];
  var t = { id: 'dt-' + Date.now() + Math.random().toString(36).slice(2,5), titulo: titulo, feito: false };
  all[dataISO].push(t);
  localStorage.setItem('daily_tasks', JSON.stringify(all));
  return t;
}

function _spDtAdd() {
  var inp    = document.getElementById('spDtInput');
  var titulo = (inp ? inp.value : '').trim();
  if (!titulo) { _spDtAdding = false; _refreshTrabalho(); return; }
  _spDtAdding = false;
  _dtCriarTarefa(bekaHojeISO(), titulo);
  if (inp) inp.value = '';
  _refreshTrabalho();
}

function _spDtToggle(dateStr, id) {
  if (typeof _toggleDailyTask === 'function') _toggleDailyTask(dateStr, id);
  _refreshTrabalho();
}

function _spDtDel(dateStr, id) {
  if (typeof _deleteDailyTask === 'function') _deleteDailyTask(dateStr, id);
  _refreshTrabalho();
}

function _tmCaiNoDia(rt, dateStr) {
  var d = new Date(dateStr + 'T12:00:00');
  var sem = rt.diasSemana || rt.dias || [];
  var mes = rt.diasMes || (rt.diaMes !== undefined ? [rt.diaMes] : []);
  return sem.indexOf(d.getDay()) !== -1 || mes.indexOf(d.getDate()) !== -1;
}
function _tmRecsAtivas() {
  var hoje = bekaHojeISO();
  return _loadJson('recurring_tasks', []).filter(function(r) { return !r.ate || r.ate >= hoje; });
}
function _tmDadosCriar(campos) {
  var titulo = String((campos && campos.titulo) || '').trim();
  var sem = (campos && campos.diasSemana || []).slice(), mes = (campos && campos.diasMes || []).slice();
  if (!titulo || (!sem.length && !mes.length)) return null;
  var rt = { id: 'rt-' + Date.now(), titulo: titulo, diasSemana: sem, diasMes: mes, desde: bekaHojeISO() };
  var recs = _loadJson('recurring_tasks', []);
  recs.push(rt);
  _saveJson('recurring_tasks', recs);
  return rt;
}

function _tmAjustarDeHojeEmDiante(rt, encerrada) {
  var hoje = bekaHojeISO();
  var all = _loadJson('daily_tasks', {});
  var mudou = false;
  Object.keys(all).forEach(function(dia) {
    if (dia < hoje || !Array.isArray(all[dia])) return;
    var antes = JSON.stringify(all[dia]);
    all[dia] = all[dia].filter(function(t) {
      if (t.recorrId !== rt.id || t.feito || t.transferred) return true;
      return !encerrada && _tmCaiNoDia(rt, dia);
    }).map(function(t) {
      if (t.recorrId === rt.id && !encerrada && t.titulo !== rt.titulo) return Object.assign({}, t, { titulo: rt.titulo });
      return t;
    });
    if (JSON.stringify(all[dia]) !== antes) mudou = true;
  });
  if (mudou) _saveJson('daily_tasks', all);
}

function _tmDadosEditar(id, campos) {
  var recs = _loadJson('recurring_tasks', []);
  var i = recs.findIndex(function(r) { return r.id === id; });
  if (i === -1) return null;
  var rt = Object.assign({}, recs[i]);
  if (campos.titulo != null && String(campos.titulo).trim()) rt.titulo = String(campos.titulo).trim();
  if (campos.diasSemana || campos.diasMes) {
    rt.diasSemana = (campos.diasSemana || []).slice();
    rt.diasMes = (campos.diasMes || []).slice();
    delete rt.dias; delete rt.diaMes;
    if (!rt.diasSemana.length && !rt.diasMes.length) return null;
  }
  recs[i] = rt;
  _saveJson('recurring_tasks', recs);
  _tmAjustarDeHojeEmDiante(rt, false);
  return rt;
}

function _tmDadosEncerrar(id) {
  var recs = _loadJson('recurring_tasks', []);
  var i = recs.findIndex(function(r) { return r.id === id; });
  if (i === -1) return null;
  var ontem = new Date(bekaHojeISO() + 'T12:00:00');
  ontem.setDate(ontem.getDate() - 1);
  var rt = Object.assign({}, recs[i], { ate: bekaDataISO(ontem) });
  recs[i] = rt;
  _saveJson('recurring_tasks', recs);
  _tmAjustarDeHojeEmDiante(rt, true);
  return rt;
}

var _tmEditId   = null;
var _tmSelSem   = [];
var _tmSelMes   = [];

function openTarefasModal() {
  var existing = document.getElementById('tmOverlay');
  if (existing) existing.remove();

  var ov = document.createElement('div');
  ov.id = 'tmOverlay';
  ov.className = 'tm-ov';
  ov.onclick = function(e) { if (e.target === ov) closeTarefasModal(); };
  ov.innerHTML = '<div class="tm-modal" id="tmModal">' + _tmBuildHTML() + '</div>';
  document.body.appendChild(ov);
  _tmEditId = null; _tmSelSem = []; _tmSelMes = [];
}

function closeTarefasModal() {
  var el = document.getElementById('tmOverlay');
  if (el) el.remove();
  _tmEditId = null; _tmSelSem = []; _tmSelMes = [];
}

function _tmBuildHTML() {
  var recs = typeof _loadJson === 'function' ? _tmRecsAtivas() : [];
  var semNms = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

  var listHTML = recs.length === 0
    ? '<div style="font-size:var(--fs-detalhe);color:var(--muted);opacity:.5;padding:6px 0">Nenhuma tarefa recorrente.</div>'
    : recs.map(function(rt) {
        var tags = [];
        var sem = (rt.diasSemana || rt.dias || []);
        var mes = (rt.diasMes   || (rt.diaMes !== undefined ? [rt.diaMes] : []));
        if (sem.length) tags.push(sem.map(function(d){ return semNms[d]; }).join(' '));
        if (mes.length) tags.push('Dias: ' + mes.join(', '));
        return '<div class="tm-task-item">'
          + '<span class="tm-task-name">' + _escHtml(rt.titulo) + '</span>'
          + (tags.length ? '<span class="tm-task-days">' + tags.join(' · ') + '</span>' : '')
          + '<button class="tm-task-edit"' + Acoes.html('_tmStartEdit', [String(rt.id)]) + ' title="Editar">✎</button>'
          + '<button class="tm-task-del" ' + Acoes.html('_tmDeleteRec', [String(rt.id)]) + '  title="Excluir">🗑</button>'
          + '</div>';
      }).join('');

  var semBtns = semNms.map(function(n, i) {
    var sel = _tmSelSem.indexOf(i) !== -1;
    return '<button class="tm-day-btn' + (sel ? ' tm-day-sel' : '') + '"' + Acoes.html('_tmToggleSem', [Number(i)]) + '>' + n + '</button>';
  }).join('');

  var domBtns = '';
  for (var d = 1; d <= 31; d++) {
    var sel = _tmSelMes.indexOf(d) !== -1;
    domBtns += '<button class="tm-dom-btn' + (sel ? ' tm-day-sel' : '') + '"' + Acoes.html('_tmToggleMes', [Number(d)]) + '>' + d + '</button>';
  }

  return '<div class="tm-header">'
    + '<span>📋 Gerenciar Tarefas</span>'
    + '<button class="tm-close" data-acao="closeTarefasModal">✕</button>'
    + '</div>'
    + '<div class="tm-section-lbl">Tarefas Recorrentes</div>'
    + '<div class="tm-list" id="tmList">' + listHTML + '</div>'
    + '<div class="tm-section-lbl" style="margin-top:14px" id="tmFormLbl">'
      + (_tmEditId ? 'Editando Tarefa' : 'Nova Tarefa') + '</div>'
    + '<input class="tm-inp" id="tmNome" placeholder="Nome da tarefa..." value="">'
    + '<div class="tm-section-lbl" style="margin-top:10px;font-size:var(--fs-mini);opacity:.5">DIAS DA SEMANA</div>'
    + '<div class="tm-sem-row" id="tmSemRow">' + semBtns + '</div>'
    + '<div class="tm-section-lbl" style="margin-top:10px;font-size:var(--fs-mini);opacity:.5">DIAS DO MÊS</div>'
    + '<div class="tm-dom-grid" id="tmDomGrid">' + domBtns + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:14px">'
      + '<button class="tm-save-btn" data-acao="_tmSave">' + (_tmEditId ? '✓ Salvar' : '+ Adicionar') + '</button>'
      + (_tmEditId ? '<button class="tm-cancel-btn" data-acao="_tmCancelEdit">Cancelar</button>' : '')
    + '</div>';
}

function _tmRefresh() {
  var modal = document.getElementById('tmModal');
  if (modal) modal.innerHTML = _tmBuildHTML();
  if (_tmEditId) {
    var inp = document.getElementById('tmNome');
    var recs = typeof _loadJson === 'function' ? _loadJson('recurring_tasks', []) : [];
    var rt = recs.find(function(r) { return r.id === _tmEditId; });
    if (rt && inp) inp.value = rt.titulo;
  }
}

function _tmRefreshKeepName() {
  var inp  = document.getElementById('tmNome');
  var nome = inp ? inp.value : '';
  _tmRefresh();
  inp = document.getElementById('tmNome');
  if (inp) inp.value = nome;
}

function _tmToggleSem(i) {
  var idx = _tmSelSem.indexOf(i);
  if (idx === -1) _tmSelSem.push(i); else _tmSelSem.splice(idx, 1);
  _tmRefreshKeepName();
}

function _tmToggleMes(d) {
  var idx = _tmSelMes.indexOf(d);
  if (idx === -1) _tmSelMes.push(d); else _tmSelMes.splice(idx, 1);
  _tmRefreshKeepName();
}

function _tmSave() {
  var inp   = document.getElementById('tmNome');
  var titulo = inp ? inp.value.trim() : '';
  if (!titulo) { if (inp) inp.style.borderColor = 'rgba(239,68,68,.6)'; return; }
  if (!_tmSelSem.length && !_tmSelMes.length) {
    if (typeof showToast === 'function') showToast('Escolha ao menos um dia.', 'error');
    return;
  }
  if (_tmEditId) {
    _tmDadosEditar(_tmEditId, { titulo: titulo, diasSemana: _tmSelSem.slice(), diasMes: _tmSelMes.slice() });
    _tmEditId = null;
  } else {
    _tmDadosCriar({ titulo: titulo, diasSemana: _tmSelSem.slice(), diasMes: _tmSelMes.slice() });
  }
  _tmSelSem = []; _tmSelMes = [];
  _tmRefresh();
  _refreshTrabalho();
}

function _tmDeleteRec(id) {
  _tmDadosEncerrar(id);
  if (_tmEditId === id) { _tmEditId = null; _tmSelSem = []; _tmSelMes = []; }
  _tmRefresh();
  _refreshTrabalho();
}

function _tmStartEdit(id) {
  var recs = typeof _loadJson === 'function' ? _loadJson('recurring_tasks', []) : [];
  var rt   = recs.find(function(r) { return r.id === id; });
  if (!rt) return;
  _tmEditId  = id;
  _tmSelSem  = (rt.diasSemana || rt.dias || []).slice();
  _tmSelMes  = (rt.diasMes    || (rt.diaMes !== undefined ? [rt.diaMes] : [])).slice();
  _tmRefresh();
  var inp = document.getElementById('tmNome');
  if (inp) inp.value = rt.titulo;
}

function _tmCancelEdit() {
  _tmEditId = null; _tmSelSem = []; _tmSelMes = [];
  _tmRefresh();
}

var _HM_ICONS = {
  mic:   '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>',
  micOff:'<line x1="2" y1="2" x2="22" y2="22"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/>',
  volOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volOff:'<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  chat:  '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  theme: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun:   '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  novaConversa: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h8"/><line x1="18" y1="3" x2="18" y2="9"/><line x1="15" y1="6" x2="21" y2="6"/>',
  gear:  '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
};
function _hmBtn(id, icon, title, acao, active) {
  return '<button class="hm-btn' + (active ? ' hm-on' : '') + '" id="' + id + '" title="' + title + '"' + Acoes.html(acao) + '>' +
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg>' +
  '</button>';
}
function _renderHomeMenu() {
  var ouvindo = (typeof _convMode !== 'undefined') && _convMode;
  var voz     = localStorage.getItem('voiceOut') === 'on';
  var escuta  = !(typeof bekaEscutaDesligada === 'function' && bekaEscutaDesligada());
  var escuro  = document.documentElement.classList.contains('dark');
  return '<div class="home-menu" id="homeMenu">' +
    '<div class="hm-status">' +

      ((typeof _consumoAnelHTML === 'function' && _consumoAnelHTML()) ||
        '<span class="hm-dot' + (ouvindo ? ' hm-dot-on' : '') + '"></span>') +
      '<div style="min-width:0">' +
        '<div class="hm-title">Beka</div>' +
        '<div class="hm-sub">' + (!escuta ? 'escuta desligada' : ouvindo ? 'ouvindo' : 'em espera') + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="hm-btns">' +

      _hmBtn('hmEscuta', escuta ? _HM_ICONS.mic : _HM_ICONS.micOff, escuta ? 'Escuta da Beka ligada (clique para ela parar de ouvir)' : 'Escuta da Beka desligada (ela não ouve nada)', '_hmToggleEscuta', escuta) +
      _hmBtn('hmVoice', voz ? _HM_ICONS.volOn : _HM_ICONS.volOff, voz ? 'Voz da Beka ligada' : 'Voz da Beka desligada', '_hmToggleVoice', voz) +

      _hmBtn('hmTheme', escuro ? _HM_ICONS.sun : _HM_ICONS.theme, escuro ? 'Mudar para tema claro' : 'Mudar para tema escuro', 'toggleTheme', false) +
      _hmBtn('hmSettings', _HM_ICONS.gear, 'Configurações', 'openSettings', false) +
    '</div>' +
  '</div>';
}
function _hmRefresh() {
  var m = document.getElementById('homeMenu');
  if (!m) return;
  var tmp = document.createElement('div');
  tmp.innerHTML = _renderHomeMenu();
  m.replaceWith(tmp.firstChild);
}
function _hmToggleVoice()  { if (typeof toggleVoiceOut === 'function') toggleVoiceOut(); _hmRefresh(); }
function _hmToggleEscuta() {
  if (typeof bekaSetEscuta !== 'function') return;
  var ligar = typeof bekaEscutaDesligada === 'function' && bekaEscutaDesligada();
  bekaSetEscuta(ligar);
  if (typeof BekaSom !== 'undefined') BekaSom.tocar();
  if (typeof showToast === 'function') showToast(ligar ? 'Escuta ligada: a Beka volta a ouvir' : 'Escuta desligada: a Beka continua falando, mas não ouve', 'info');
  _hmRefresh();
}

function _renderHomeRail() {
  var top = document.getElementById('homeTopMenu');
  if (top) top.innerHTML = _renderHomeMenu();
  if (typeof BekaMenuLateral !== 'undefined') BekaMenuLateral.ativo(window._bekaCurrentView || 'pessoal');
}

function _renderPessoalLeft(body) {

  if (body) body.innerHTML = '';
}

function _renderFinLeft(body) {
  if (typeof BekaFinanceiro !== 'undefined') BekaFinanceiro.montar(body);
}

function _renderSocialLeft(body) {
  body.innerHTML = '';
  if (typeof BekaComunicacao !== 'undefined') BekaComunicacao.montar(body);
  else if (typeof bekaMontarEmailSocial === 'function') bekaMontarEmailSocial(body);
}

function bekaWidgetDaCena(tipo, d) {
  var hoje = bekaHojeISO();
  switch (tipo) {
    case 'agua':             return ['hidratacao'];
    case 'batimentos':
    case 'pressao':
    case 'calorias':
    case 'meditacao':
    case 'ciclo':            return [tipo];
    case 'treinos_semana':   return ['exercicios'];
    case 'trabalho_horario': return ['horario'];
    case 'sono':
      return d.data && (new Date(hoje + 'T12:00') - new Date(d.data + 'T12:00')) / 86400000 > 6 ? null : ['sono'];
    case 'agenda_dia':       return d.data === hoje ? ['agenda'] : null;
    case 'tarefa':           return !d.data || d.data === hoje ? ['agenda'] : null;
    case 'tarefas_dia': {
      var itens = d.itens || [], nomes = [];
      if (itens.some(function (t) { return t.origem === 'trabalho'; })) nomes.push('tarefas');
      if (!nomes.length || itens.some(function (t) { return t.origem !== 'trabalho'; })) nomes.push('agenda');
      return nomes;
    }
    default: return null;
  }
}

function bekaWidgetExistente(nome) {
  var html = null, cor = '#22CC44';
  if (nome === 'agenda') return bekaCartaoAgenda(bekaHojeISO(), agendaItensDoDia(bekaHojeISO()));
  if (nome === 'tarefas') { html = _renderTrabalhoLeft(null).tarefas; cor = '#FF8800'; }
  else if (nome === 'horario') { html = typeof _wkProfileHTML === 'function' ? _wkProfileHTML() : null; cor = '#FF8800'; }
  else html = _renderSaudeLeft(null)[nome];
  if (!html) return null;
  var caixa = document.createElement('div');
  caixa.innerHTML = html;
  var el = caixa.firstElementChild;
  el.querySelectorAll('.sp-add-btn, .sp-dt-del, .sp-dt-manage-btn, .hydration-btns, .sp-widget-expand, .ex-form, input, textarea')
    .forEach(function (x) { x.remove(); });
  [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (x) {
    ['data-acao', 'data-args', 'data-ag-acao'].forEach(function (a) { x.removeAttribute(a); });
    if (/^sp/.test(x.id)) x.removeAttribute('id');
  });
  el.style.setProperty('--accent', cor);
  return el;
}

function _renderDefaultLeft(body) {
  body.innerHTML = '<div class="sp-empty">Selecione uma área de vida no menu para ver seus widgets.</div>';
}

var _medTimerInterval = null;
var _medTimerSec      = 0;
var _medTimerRunning  = false;
var _medQuickMin      = 0;
var _medShowTimer     = false;

function _medLoadHist() {
  try { return JSON.parse(localStorage.getItem('meditacao_hist') || '[]'); } catch(e) { return []; }
}
function _medSaveHist(h) { localStorage.setItem('meditacao_hist', JSON.stringify(h)); }
function _medTodayStr() { var d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

function _medToggleTimer() {
  _medShowTimer = !_medShowTimer;
  _refreshSaude();
}

function _meditacaoRegistrar(dataISO, mins, nota) {
  var hist = _medLoadHist();
  var idx  = hist.findIndex(function(h) { return h.data === dataISO; });
  if (idx !== -1) { hist[idx].minutos += mins; if (nota) hist[idx].nota = nota; }
  else            hist.push({ data: dataISO, minutos: mins, nota: nota || '' });
  _medSaveHist(hist);
  return hist[idx !== -1 ? idx : hist.length - 1];
}
function _medLogManual() {
  var minEl = document.getElementById('medManualMin');
  var notaEl = document.getElementById('medManualNota');
  var mins = parseInt(minEl ? minEl.value : 0);
  if (!mins || mins < 1) { if (minEl) { minEl.style.borderColor='rgba(239,68,68,0.5)'; setTimeout(function(){ minEl.style.borderColor=''; },1000); } return; }
  var nota  = notaEl ? notaEl.value.trim() : '';
  _meditacaoRegistrar(_medTodayStr(), mins, nota);
  if (typeof showToast === 'function') showToast('Meditação registrada: ' + mins + ' min ✓', 'success');
  _refreshSaude();
}

function _medStart(quickMin) {
  if (_medTimerRunning) return;
  _medQuickMin = quickMin || 0;
  _medTimerRunning = true;
  _medTimerInterval = setInterval(_medTick, 1000);
  var btn = document.getElementById('medStartBtn');
  if (btn) { btn.textContent = '⏸ Pausar'; btn.onclick = _medPause; }
  var ring = document.getElementById('medRing');
  if (ring) ring.style.stroke = '#8833EE';
}

function _medPause() {
  if (!_medTimerRunning) { _medStart(); return; }
  clearInterval(_medTimerInterval);
  _medTimerRunning = false;
  var btn = document.getElementById('medStartBtn');
  if (btn) { btn.textContent = '▶ Continuar'; btn.onclick = function() { _medStart(_medQuickMin); }; }
}

function _medTick() {
  _medTimerSec++;
  var mins = Math.floor(_medTimerSec / 60);
  var secs = _medTimerSec % 60;
  var el = document.getElementById('medTime');
  if (el) el.textContent = String(mins).padStart(2,'0') + ':' + String(secs).padStart(2,'0');

  if (_medQuickMin > 0) {
    var pct  = Math.min(1, _medTimerSec / (_medQuickMin * 60));
    var arc  = document.getElementById('medArc');
    var circ = 2 * Math.PI * 38;
    if (arc) arc.style.strokeDashoffset = circ * (1 - pct);
    if (pct >= 1) _medStop();
  }
}

function _medStop() {
  clearInterval(_medTimerInterval);
  _medTimerRunning = false;
  if (_medTimerSec < 30) {
    _medTimerSec = 0;
    _refreshSaude();
    return;
  }
  var mins  = Math.round(_medTimerSec / 60);
  var nota  = (document.getElementById('medNota') || {}).value || '';
  var today = _medTodayStr();
  var hist  = _medLoadHist();
  var idx   = hist.findIndex(function(h) { return h.data === today; });
  if (idx !== -1) { hist[idx].minutos += mins; if (nota) hist[idx].nota = nota; }
  else            hist.push({ data: today, minutos: mins, nota: nota });
  _medSaveHist(hist);
  _medTimerSec = 0; _medQuickMin = 0;
  if (typeof showToast === 'function') showToast('Meditação salva: ' + mins + ' min ✓', 'success');
  _refreshSaude();
}

function _medQuickStart(min) {
  _medTimerSec = 0;
  _refreshSaude();
  setTimeout(function() { _medStart(min); }, 50);
}

function _cvRenderMeditacao() {
  var hist  = _medLoadHist().slice().sort(function(a,b){ return a.data<b.data?1:-1; });
  var body  = document.getElementById('mvBody');
  var stat  = document.getElementById('mvHeaderStat');
  var total = hist.reduce(function(s,h){return s+h.minutos;},0);
  if (stat) stat.textContent = 'Total: ' + Math.floor(total/60) + 'h ' + (total%60) + 'min · ' + hist.filter(function(h){return h.minutos>0;}).length + ' dias';
  if (!body) return;
  if (!hist.length) { body.innerHTML = '<div class="sp-empty">Nenhuma meditação registrada ainda.</div>'; return; }
  var months = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  body.innerHTML = hist.map(function(h) {
    var d    = new Date(h.data + 'T12:00:00');
    var lbl  = d.getDate() + ' de ' + months[d.getMonth()] + ' de ' + d.getFullYear();
    var bar  = Math.min(100, Math.round(h.minutos / 30 * 100));
    return '<div class="mv-entry">' +
      '<div class="mv-entry-hd">' +
        '<span class="mv-entry-date">' + lbl + '</span>' +
        '<span class="mv-entry-min" style="color:#8833EE">' + h.minutos + ' min</span>' +
      '</div>' +
      '<div class="mv-bar-wrap"><div class="mv-bar-fill" style="width:'+bar+'%;background:#8833EE"></div></div>' +
      (h.nota ? '<div class="mv-entry-nota">' + _escHtml(h.nota) + '</div>' : '') +
    '</div>';
  }).join('');
}

function _renderRightPanel(view) {
  var body = document.getElementById('spRightBody');
  if (!body) return;
  switch (view) {
    case 'saude':     _renderSaudeRight(body);     break;
    case 'trabalho':  _renderTrabalhoRight(body);  break;
    case 'pessoal':   _renderPessoalRight(body);   break;
    case 'projetos':  _renderProjetosRight(body);  break;
    case 'social':
    case 'inicio':    body.innerHTML = '';           break;
    default:          _renderDefaultRight(body);   break;
  }
}

function _renderSaudeRight(body) { if (body) body.innerHTML = ''; }

function _renderTrabalhoRight(body) { if (body) body.innerHTML = ''; }

function _renderPessoalRight(body) {

  if (!body) return;

  var agendaHojeHTML = BekaWidgets.cartaoAgenda(true);

  var radarHTML =
    '<div class="sp-widget sp-widget-click" id="homeNewsCard" title="Ver resumo das notícias" ' +
      'data-acao="abrirNoticiasPeloCard">' +
      '<div class="sp-widget-hd">📰 Radar · Notícias' + BekaWidgets.botaoTirar('noticias') +
        '<button' + Acoes.html('_loadNewsSnippet', [true]) + ' title="Atualizar notícias" ' +
          'style="float:right;background:none;border:none;color:var(--muted);cursor:pointer;font-size:var(--fs-texto);line-height:1">↻</button>' +
      '</div>' +
      '<div id="spNewsSnippet" style="margin-top:4px;font-size:var(--fs-detalhe)"><div class="sp-empty-sm">Carregando notícias...</div></div>' +
    '</div>';

  body.innerHTML =
    '<div style="grid-column:1/-1;display:flex;justify-content:flex-end">' +
      BekaWidgets.barra() +
      '<div class="sp-widget-col" id="homeDayCards" style="flex:0 0 360px">' +

        (BekaWidgets.visivel('agenda') ? agendaHojeHTML : '') +
        (BekaWidgets.visivel('noticias') ? radarHTML : '') +
      '</div>' +
    '</div>';

  if (BekaWidgets.visivel('agenda')) agendaRenderCardHoje();
  BekaWidgets.aplicar();
  if (typeof _loadNewsSnippet === 'function') _loadNewsSnippet();
}

function _renderDefaultRight(body) {
  body.innerHTML = '<div class="sp-empty">Selecione uma área de vida para ver estatísticas.</div>';
}

function bekaAddHydration(ml) {
  _hvCheckDailyReset();
  var h   = BekaState.get('hydration');
  var val = Math.min(h.goal * 2, Math.max(0, h.current + ml));
  BekaState.set('hydration', { current: val, goal: h.goal });
  _hvSaveTodayToHist(val, h.goal);
  var view = SECTIONS[_sectionIndex] ? SECTIONS[_sectionIndex].id : 'pessoal';
  var lbody = document.getElementById('spLeftBody');
  if (view === 'saude') _refreshSaude();
  if (_centralView === 'hidratacao') _cvRenderHidratacao();
  if (!_bekaStateUpdating && typeof addMsg === 'function') addMsg('Hidratação atualizada! +' + ml + 'ml 💧', 'assistant');
}

function bekaRemoveHydration(ml) {
  _hvCheckDailyReset();
  var h   = BekaState.get('hydration');
  var val = Math.max(0, h.current - ml);
  BekaState.set('hydration', { current: val, goal: h.goal });
  _hvSaveTodayToHist(val, h.goal);
  var view = SECTIONS[_sectionIndex] ? SECTIONS[_sectionIndex].id : 'pessoal';
  if (view === 'saude') _refreshSaude();
  if (_centralView === 'hidratacao') _cvRenderHidratacao();
}

function _medSetDoseTaken(i, doseIdx, taken) {
  _medCheckDailyReset();
  var meds = _medGetList();
  if (!meds[i] || !meds[i].doses[doseIdx]) return false;
  meds[i] = Object.assign({}, meds[i], { doses: meds[i].doses.slice() });
  var dose = meds[i].doses[doseIdx] = Object.assign({}, meds[i].doses[doseIdx]);
  dose.taken = !!taken;
  dose.takenAt = dose.taken ? new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
  BekaState.set('medications', meds);
  return true;
}
function bekaToggleMedDose(i, doseIdx) {
  _medCheckDailyReset();
  var meds = _medGetList();
  if (!meds[i] || !meds[i].doses[doseIdx]) return;
  _medSetDoseTaken(i, doseIdx, !meds[i].doses[doseIdx].taken);
  _refreshSaude();
}

function bekaRemoveMed(i) {
  var meds = (BekaState.get('medications') || []).slice();
  meds.splice(i, 1);
  BekaState.set('medications', meds);
  _refreshSaude();
}

function bekaAddMedModal() {
  if (typeof openFormModal !== 'function') return;
  openFormModal('Novo Medicamento', [
    { id: 'name',     label: 'Nome',    type: 'text', placeholder: 'Ex: Vitamina D' },
    { id: 'time',     label: 'Horário', type: 'text', placeholder: '08:00' },
    { id: 'interval', label: 'De quantas em quantas horas? (deixe em branco se for 1x ao dia)', type: 'text', placeholder: 'Ex: 8' }
  ], function (vals) {
    var meds = (BekaState.get('medications') || []).slice();
    var scheduleTime   = /^\d{1,2}:\d{2}$/.test(vals.time || '') ? vals.time : '08:00';
    var intervalHours  = parseFloat((vals.interval || '').replace(',', '.')) || 0;
    var times = _medDoseTimes(scheduleTime, intervalHours);
    meds.push({
      name: vals.name,
      scheduleTime: scheduleTime,
      intervalHours: intervalHours,
      doses: times.map(function(t) { return { time: t, taken: false, takenAt: null }; })
    });
    BekaState.set('medications', meds);
    _refreshSaude();
  });
}

var _FRASES_HEADER = [
  'Pequenos passos todos os dias levam longe.',
  'Progresso, não perfeição.',
  'Cuide de você primeiro.',
  'Um dia de cada vez.',
  'Você já chegou longe — continue!',
  'Foco no que depende de você.',
  'Hoje é uma nova oportunidade.'
];

function updateAmbientGreeting() {
  var el    = document.getElementById('ambGreet');
  var frEl  = document.getElementById('ambFrase');
  if (!el) return;
  var h    = new Date().getHours();
  var saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  var nome = (typeof getUserName === 'function') ? getUserName() : (localStorage.getItem('ap_nome') || 'você');
  el.textContent = saud + ', ' + nome + '!';
  if (frEl) frEl.textContent = '"' + _FRASES_HEADER[new Date().getDay() % _FRASES_HEADER.length] + '"';
}

function updateAmbientWeather() {
  var el = document.getElementById('ambWeather');
  if (!el || typeof wCache === 'undefined') return;
  if (!wCache) {
    el.innerHTML = '<div class="cam-w-info"><div class="cam-w-desc">clima indisponível</div></div>';
    return;
  }
  var temp  = wCache.temp  != null ? Math.round(wCache.temp) + '°'  : '--°';
  var feel  = wCache.feel  != null ? Math.round(wCache.feel) + '°'  : null;
  var max   = wCache.max   != null ? Math.round(wCache.max)  + '°'  : null;
  var min   = wCache.min   != null ? Math.round(wCache.min)  + '°'  : null;
  var hum   = wCache.humidity != null ? wCache.humidity + '%' : null;
  var wind  = wCache.wind  || null;
  var desc  = wCache.desc  || '';
  var icon  = (typeof bekaClimaIcone === 'function') ? bekaClimaIcone(wCache) : '';

  var row2 = [];
  if (feel) row2.push('Sensação ' + feel);
  if (max && min) row2.push('↑' + max + ' ↓' + min);

  var row3 = [];
  if (hum)  row3.push('💧 ' + hum);
  if (wind) row3.push('💨 ' + wind);

  el.innerHTML =
    '<div class="cam-w-info">' +
      '<div class="cam-w-temp">' + temp + '</div>' +
      '<div class="cam-w-desc">' + desc + '</div>' +
      (row2.length ? '<div class="cam-w-detail">' + row2.join(' · ') + '</div>' : '') +
      (row3.length ? '<div class="cam-w-detail">' + row3.join(' · ') + '</div>' : '') +
    '</div>' +
    '<div class="cam-w-icon">' + icon + '</div>';
  if (typeof BekaWidgets !== 'undefined' && BekaWidgets.cabecalho) BekaWidgets.cabecalho();
}

var _bekaStateUpdating = false;

var SECTIONS = [
  { id: 'financeiro', label: 'Financeiro', color: '#FFCC00', colorDark: '#AA8800', colorLight: '#FFEE88' },
  { id: 'trabalho',   label: 'Trabalho',   color: '#FF8800', colorDark: '#CC5500', colorLight: '#FFCC88' },
  { id: 'projetos',   label: 'Projetos',   color: '#FF2222', colorDark: '#BB0000', colorLight: '#FF9999' },
  { id: 'pessoal',    label: 'Pessoal',    color: '#2288FF', colorDark: '#1155CC', colorLight: '#AACCFF' },
  { id: 'saude',      label: 'Saúde',      color: '#22CC44', colorDark: '#118822', colorLight: '#AAFFC0' },
  { id: 'social',     label: 'Comunicação', color: '#00BBCC', colorDark: '#007799', colorLight: '#AAEEFF' }
];
var INITIAL_SECTION = 3;

function _isLightMode() {
  return !document.documentElement.classList.contains('dark') && !document.body.classList.contains('dark');
}

var PASTEL_COLORS = {
  financeiro: { a: 'rgba(255,220,60,0.45)',  b: 'rgba(255,200,0,0.25)'  },
  trabalho:   { a: 'rgba(255,180,80,0.45)',  b: 'rgba(255,140,30,0.25)' },
  projetos:   { a: 'rgba(255,100,100,0.45)', b: 'rgba(255,40,40,0.25)'  },
  pessoal:    { a: 'rgba(80,160,255,0.45)',  b: 'rgba(40,120,255,0.25)' },
  saude:      { a: 'rgba(80,210,130,0.45)',  b: 'rgba(40,190,80,0.25)'  },
  social:     { a: 'rgba(40,200,220,0.45)',  b: 'rgba(0,170,200,0.25)'  }
};

var _sectionIndex = INITIAL_SECTION;
var _sectionTransitioning = false;

function _hexToRgba(hex, alpha) {
  var r = parseInt(hex.slice(1, 3), 16);
  var g = parseInt(hex.slice(3, 5), 16);
  var b = parseInt(hex.slice(5, 7), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

function updateAuroraColor(hexColor, lightHexColor, sectionId) {
  var chatCol = document.getElementById('chatCol');
  if (_isLightMode()) {

    var pc = (sectionId && PASTEL_COLORS[sectionId]) || PASTEL_COLORS.pessoal;
    var pl = document.getElementById('panelLeft');
    var pr = document.getElementById('panelRight');
    if (pl) pl.style.setProperty('--sp-rainbow', pc.a);
    if (pr) pr.style.setProperty('--sp-rainbow', pc.b);
    return;
  }

  if (chatCol) chatCol.style.background = '';
  var b1 = document.getElementById('auroraBlob1');
  var b2 = document.getElementById('auroraBlob2');
  if (b1) b1.style.backgroundColor = _hexToRgba(hexColor, 0.48);
  if (b2) b2.style.backgroundColor = _hexToRgba(hexColor, 0.30);
}

function updatePositionDots(index) {
  document.querySelectorAll('.section-dot').forEach(function(dot, i) {
    var active = i === index;
    dot.classList.toggle('active', active);
    if (active) {
      var sec = SECTIONS[index];
      var clr = sec ? (_isLightMode() ? sec.colorLight : sec.color) : '#fff';
      dot.style.backgroundColor = clr;
      dot.style.boxShadow = _isLightMode()
        ? '0 0 6px ' + _hexToRgba(clr, 0.5)
        : '0 0 8px ' + _hexToRgba(clr, 0.65);
    } else {
      dot.style.backgroundColor = '';
      dot.style.boxShadow = '';
    }
  });
}

function _syncSidebarAccent(sectionId, color) {
  document.querySelectorAll('.sb-nav[data-view]').forEach(function(btn) {
    btn.classList.remove('active');
    btn.style.color = '';
    btn.style.background = '';
  });
  var active = document.querySelector('.sb-nav[data-view="' + sectionId + '"]');
  if (active && color) {
    active.classList.add('active');
    active.style.color = color;
    active.style.background = _hexToRgba(color, 0.14);
  }
}

function _applyPanelAccent(color) {
  var lt = document.getElementById('spLeftTitle');
  if (lt) lt.style.color = color;
  var pl = document.getElementById('panelLeft');
  if (pl) pl.style.borderTopColor = _hexToRgba(color, 0.55);

  var mvt = document.getElementById('mainViewTitle');
  if (mvt) mvt.style.color = color;
}

function _animatePanelSlide(direction, renderFn) {

  var ids = ['spLeftBody', 'spRightBody', 'mainViewTitle'];
  var els = [];
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) els.push(el);
  }
  if (!els.length) { renderFn(); return; }
  var DIST = 52;

  els.forEach(function(el) {
    el.style.transition = 'transform 180ms cubic-bezier(0.4,0,0.2,1), opacity 160ms ease';
    el.style.transform   = 'translateX(' + (direction * -DIST) + 'px)';
    el.style.opacity     = '0';
    if (el.id !== 'mainViewTitle') el.style.overflow = 'hidden';
  });
  setTimeout(function() {
    renderFn();
    els.forEach(function(el) {
      el.style.transition = 'none';
      el.style.transform  = 'translateX(' + (direction * DIST) + 'px)';
      el.style.opacity    = '0';
    });
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        els.forEach(function(el) {
          el.style.transition = 'transform 400ms cubic-bezier(0.22,1,0.36,1), opacity 300ms ease';
          el.style.transform  = 'translateX(0)';
          el.style.opacity    = '1';
        });
      });
    });
    setTimeout(function() {
      els.forEach(function(el) { if (el.id !== 'mainViewTitle') el.style.overflow = ''; });
    }, 420);
  }, 190);
}

function _updateSectionArrows(index) {
  var prevBtn = document.getElementById('sectionArrowLeft');
  var nextBtn = document.getElementById('sectionArrowRight');
  if (prevBtn) prevBtn.classList.toggle('is-edge', index === 0);
  if (nextBtn) nextBtn.classList.toggle('is-edge', index === SECTIONS.length - 1);
}

function goToSection(newIndex) {
  var clamped = Math.max(0, Math.min(SECTIONS.length - 1, newIndex));
  if (clamped === _sectionIndex || _sectionTransitioning) return;
  _sectionTransitioning = true;

  var direction  = newIndex > _sectionIndex ? 1 : -1;
  _sectionIndex  = clamped;
  var section    = SECTIONS[clamped];

  var activeColor = _isLightMode() ? section.colorLight : section.color;
  updateAuroraColor(section.color, section.colorLight, section.id);
  updatePositionDots(clamped);
  _updateSectionArrows(clamped);
  _syncSidebarAccent(section.id, activeColor);
  _applyPanelAccent(activeColor);
  if (typeof BekaAvatar !== 'undefined') BekaAvatar.setGlow(section.color);
  if (window.BekaRobot && window.BekaRobot.setSection) window.BekaRobot.setSection(section.id);

  _animatePanelSlide(direction, function() {
    updatePanels(section.id);

    _syncSidebarAccent(section.id, activeColor);

    if (typeof window._bekaOrigGoView === 'function') {
      window._bekaOrigGoView.call(window, section.id);
    }

    _syncSidebarAccent(section.id, activeColor);
  });

  setTimeout(function() { _sectionTransitioning = false; }, 620);
}

function _buildSectionDots() {
  var container = document.getElementById('sectionDots');
  if (!container) return;
  container.innerHTML = SECTIONS.map(function(s, i) {
    return '<div class="section-dot" data-index="' + i + '" title="' + s.label + '"></div>';
  }).join('');
  container.querySelectorAll('.section-dot').forEach(function(dot) {
    dot.addEventListener('click', function() {
      goToSection(parseInt(this.getAttribute('data-index'), 10));
    });
  });
  updatePositionDots(_sectionIndex);
}

var _kbActiveProjectId = null;
var _kbDragCardId = null;
var _kbDragProjectId = null;

function _kbId() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

function openKanban(projectId) {
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === projectId; });
  if (!proj) return;

  _kbActiveProjectId = projectId;

  var kv = document.getElementById('kanbanView');
  if (kv) kv.style.display = 'flex';

  var header = document.getElementById('kbHeader');
  if (header) header.style.borderBottomColor = _hexToRgba(proj.cor, 0.4);

  var title = document.getElementById('kbTitle');
  if (title) { title.textContent = proj.titulo; title.style.color = proj.cor; }

  document.querySelectorAll('.kb-proj-item').forEach(function(el) {
    el.classList.toggle('kb-proj-item--active', el.getAttribute('data-proj-id') === projectId);
  });

  _kbRenderBoard(proj);
}

function _kbEjectInline() {
  var kv = document.getElementById('kanbanView');
  if (!kv) return;
  kv.classList.remove('kv-inline');
  kv.style.display = 'none';
  var mainArea = document.querySelector('.main-area');
  if (mainArea && kv.parentNode !== mainArea) mainArea.appendChild(kv);
}

function _kbMountInline() {
  var kv   = document.getElementById('kanbanView');
  var slot = document.getElementById('sp-proj-kanban');
  if (kv && slot) { slot.appendChild(kv); kv.classList.add('kv-inline'); }
}

function closeKanban() {
  _kbActiveProjectId = null;
  var kv = document.getElementById('kanbanView');
  if (kv) kv.style.display = 'none';
  var title = document.getElementById('kbTitle');
  if (title) title.textContent = 'Projeto';
}

var _kbColunaJanela = null;

function _kbColunaLadoSalvo() {
  try { return localStorage.getItem('bk_coluna_lado') === 'esquerda' ? 'esquerda' : 'direita'; } catch (e) { return 'direita'; }
}

function abrirColunaJanela(projectId, coluna, lado, distancia) {
  var proj = (BekaState.get('projects') || []).find(function(p) { return p.id === projectId; });
  var ov = document.getElementById('kbColunaOv');
  if (!ov || !proj || proj.arquivado || (proj.colunas || []).indexOf(coluna) === -1) return false;
  var pediu = lado === 'esquerda' || lado === 'direita' || distancia != null;
  lado = lado === 'esquerda' || lado === 'direita' ? lado : _kbColunaLadoSalvo();
  try { localStorage.setItem('bk_coluna_lado', lado); } catch (e) {}
  _kbColunaJanela = { pid: projectId, coluna: coluna, lado: lado };
  ov.dataset.lado = lado;
  ov.style.display = 'flex';
  _kbRenderColunaJanela();
  var jan = document.getElementById('kbColunaJanela');
  if (jan && typeof BekaEspaco !== 'undefined') BekaEspaco.perto(jan, lado, distancia, pediu);
  document.addEventListener('keydown', _kbColunaEsc);
  return true;
}

function fecharColunaJanela() {
  _kbColunaJanela = null;
  var ov = document.getElementById('kbColunaOv');
  if (ov) ov.style.display = 'none';
  var body = document.getElementById('kbColunaBody');
  if (body) body.innerHTML = '';
  document.removeEventListener('keydown', _kbColunaEsc);
}

function _kbColunaEsc(e) {
  if (e.key !== 'Escape' || !_kbColunaJanela) return;
  var t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  fecharColunaJanela();
}

function _kbRenderColunaJanela() {
  var j = _kbColunaJanela, body = document.getElementById('kbColunaBody');
  if (!j || !body) return;
  var proj = (BekaState.get('projects') || []).find(function(p) { return p.id === j.pid; });

  if (!proj || proj.arquivado || (proj.colunas || []).indexOf(j.coluna) === -1) { fecharColunaJanela(); return; }

  var cards = (proj.cards || []).filter(function(c) { return c.coluna === j.coluna; });
  if (j.coluna === proj.colunas[proj.colunas.length - 1] && typeof BekaProjetos !== 'undefined' && BekaProjetos.maisNovosPrimeiro) {
    cards = BekaProjetos.maisNovosPrimeiro(cards);
  }

  var janela = body.parentNode;
  if (janela && janela.style) janela.style.setProperty('--kb-cor', proj.cor || '');
  var projEl = document.getElementById('kbColunaProj');
  if (projEl) projEl.textContent = proj.titulo;
  var tit = document.getElementById('kbColunaTitulo');
  if (tit) {
    tit.textContent = j.coluna;
    var n = document.createElement('span');
    n.className = 'kb-col-count';
    n.textContent = cards.length;
    tit.appendChild(n);
  }

  body.innerHTML = '';
  cards.forEach(function(card) {
    var el = _kbMakeCard(card, proj);
    el.draggable = false;
    var del = el.querySelector('.kb-card-del');

    if (del) del.onclick = function(e) { e.stopPropagation(); _pjCardApagar(proj.id, card.id); _pjRedesenharSeVisivel(); };
    body.appendChild(el);
  });
  if (!cards.length) {
    var empty = document.createElement('div');
    empty.className = 'kb-col-empty';
    empty.textContent = 'Nenhum card aqui ainda';
    body.appendChild(empty);
  }
  var addBtn = document.createElement('button');
  addBtn.className = 'kb-add-card';
  addBtn.textContent = '+ Card';
  addBtn.onclick = function() {
    _kbInlineInput(addBtn, 'Nome do card...', function(titulo) {
      var card = _pjCardAdicionar(proj.id, { titulo: titulo, coluna: j.coluna });
      if (!card) return;
      _pjRedesenharSeVisivel();
      _kbCardVirarIssue(proj.id, card);
    });
  };
  body.appendChild(addBtn);
}

if (typeof BekaState !== 'undefined' && BekaState.on) BekaState.on('projects', function() {
  if (!_kbColunaJanela) return;
  var body = document.getElementById('kbColunaBody');
  if (body && body.querySelector('.kb-add-form, [contenteditable="true"]')) return;
  _kbRenderColunaJanela();
});

if (typeof BekaTela !== 'undefined') BekaTela.registrar('kanban', function () {
  var board = document.getElementById('kbBoard');
  if (!board || window._bekaCurrentView !== 'projetos') return [];
  var proj = (BekaState.get('projects') || []).find(function (p) { return p.id === _kbActiveProjectId; });
  if (!proj) return [];
  return Array.prototype.map.call(board.querySelectorAll('.kb-col'), function (col) {
    var nome = col.dataset.coluna, total = (col.querySelector('.kb-col-count') || {}).textContent || '0';
    return { id: 'kanban:' + nome, titulo: 'Kanban ' + proj.titulo + ', ' + nome + ' (' + total + ')', el: col,
      resumo: function () {
        return Array.prototype.map.call(col.querySelectorAll('.kb-card-title'), function (t) { return BekaTela.cortar(t.textContent, 55); }).join('; ');
      } };
  });
});

var _KB_CONCLUIDO_MAX = 5, _kbConcluidoAberto = {};

function _kbMostrarCard(cardId) {
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === _kbActiveProjectId; });
  if (!proj || !(proj.cards || []).some(function(c) { return c.id === cardId; }) || _kbConcluidoAberto[proj.id]) return false;
  _kbConcluidoAberto[proj.id] = true;
  _kbRenderBoard(proj);
  return true;
}
function _kbRenderBoard(proj) {
  var board = document.getElementById('kbBoard');
  if (!board) return;
  board.innerHTML = '';

  proj.colunas.forEach(function(colName) {
    var cards = (proj.cards || []).filter(function(c) { return c.coluna === colName; });
    var col = document.createElement('div');
    col.className = 'kb-col';
    col.dataset.coluna = colName;

    col.addEventListener('dragover', function(e) { e.preventDefault(); col.classList.add('drag-over'); });
    col.addEventListener('dragleave', function() { col.classList.remove('drag-over'); });
    col.addEventListener('drop', function(e) {
      e.preventDefault(); col.classList.remove('drag-over');
      _kbDropCard(colName);
    });

    var hd = document.createElement('div');
    hd.className = 'kb-col-header';

    var nameEl = document.createElement('input');
    nameEl.className = 'kb-col-name';
    nameEl.value = colName;
    nameEl.title = 'Clique para editar';
    nameEl.addEventListener('blur', function() { _kbRenameColuna(proj.id, colName, nameEl.value.trim()); });
    nameEl.addEventListener('keydown', function(e) { if (e.key === 'Enter') nameEl.blur(); });

    var countEl = document.createElement('span');
    countEl.className = 'kb-col-count';
    countEl.textContent = cards.length;

    if (typeof ProjetosBoard !== 'undefined' && ProjetosBoard.editing) {
      col.classList.add('kb-col--edit');
      var handle = document.createElement('span');
      handle.className = 'ab-handle kb-col-handle';
      handle.title = 'Reorganizar colunas (em breve)';
      handle.innerHTML = AreaBoard.DOTS9;
      hd.appendChild(handle);
    }
    hd.appendChild(nameEl);
    hd.appendChild(countEl);
    col.appendChild(hd);

    var visiveis = cards, ultima = colName === proj.colunas[proj.colunas.length - 1];
    if (ultima && typeof BekaProjetos !== 'undefined' && BekaProjetos.maisNovosPrimeiro) visiveis = cards = BekaProjetos.maisNovosPrimeiro(cards);
    if (ultima && cards.length > _KB_CONCLUIDO_MAX && !_kbConcluidoAberto[proj.id]) visiveis = cards.slice(0, _KB_CONCLUIDO_MAX);
    visiveis.forEach(function(card) {
      col.appendChild(_kbMakeCard(card, proj));
    });
    if (ultima && cards.length > _KB_CONCLUIDO_MAX) {
      var verTodos = document.createElement('button');
      verTodos.className = 'kb-ver-todos';
      verTodos.textContent = _kbConcluidoAberto[proj.id] ? 'mostrar só os ' + _KB_CONCLUIDO_MAX + ' últimos' : 'ver todos (' + cards.length + ')';
      verTodos.onclick = function() { _kbConcluidoAberto[proj.id] = !_kbConcluidoAberto[proj.id]; _kbRenderBoard(proj); };
      col.appendChild(verTodos);
    }
    if (!cards.length) {
      var empty = document.createElement('div');
      empty.className = 'kb-col-empty';
      empty.textContent = 'Nenhum card aqui ainda';
      col.appendChild(empty);
    }

    var addBtn = document.createElement('button');
    addBtn.className = 'kb-add-card';
    addBtn.textContent = '+ Card';
    addBtn.onclick = function() {
      _kbInlineInput(addBtn, 'Nome do card...', function(titulo) { _kbAddCard(proj.id, colName, titulo); });
    };
    col.appendChild(addBtn);

    board.appendChild(col);
  });
}

function _kbInlineInput(btn, placeholder, onConfirm) {
  btn.style.display = 'none';
  var form = document.createElement('div');
  form.className = 'kb-add-form';
  form.innerHTML =
    '<input class="kb-add-input" maxlength="80">' +
    '<div class="kb-add-actions">' +
      '<button class="kb-add-confirm">Adicionar</button>' +
      '<button class="kb-add-cancel">Cancelar</button>' +
    '</div>';
  btn.parentNode.insertBefore(form, btn);

  var input = form.querySelector('.kb-add-input');
  input.placeholder = placeholder;
  input.focus();

  function closeForm() { form.remove(); btn.style.display = ''; }
  function confirmForm() {
    var val = input.value.trim();
    if (!val) { input.focus(); return; }
    closeForm();
    onConfirm(val);
  }

  form.querySelector('.kb-add-confirm').onclick = confirmForm;
  form.querySelector('.kb-add-cancel').onclick = closeForm;
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') confirmForm();
    if (e.key === 'Escape') closeForm();
  });
}

function _kbMakeCard(card, proj) {
  var el = document.createElement('div');
  el.className = 'kb-card';
  el.draggable = true;
  el.dataset.cardId = card.id;
  el.style.borderLeftColor = proj.cor;

  el.addEventListener('dragstart', function() {
    _kbDragCardId = card.id;
    _kbDragProjectId = proj.id;
    setTimeout(function() { el.classList.add('dragging'); }, 0);
  });
  el.addEventListener('dragend', function() { el.classList.remove('dragging'); });

  if (typeof BekaClaudeFundo !== 'undefined' && BekaClaudeFundo.temVivo && BekaClaudeFundo.temVivo(card.id)) {
    el.classList.add('kb-card-vivo');
    el.title = 'Claude Code trabalhando: clique para ver ao vivo';
    el.addEventListener('click', function(e) { if (!e.target.closest('button, input')) BekaClaudeFundo.abrirVivo(card.id); });
  }

  var titleEl = document.createElement('div');
  titleEl.className = 'kb-card-title';
  titleEl.textContent = card.titulo;
  titleEl.title = 'Clique duplo para editar';
  titleEl.addEventListener('dblclick', function() { _kbEditCardTitle(card, proj.id, titleEl); });

  var meta = document.createElement('div');
  meta.className = 'kb-card-meta';

  var prio = document.createElement('span');
  prio.className = 'kb-card-dot';
  prio.style.background = proj.cor;
  prio.title = 'Prioridade: ' + (card.prioridade || 'média');
  meta.appendChild(prio);

  if (card.gh) {
    var ghEl = document.createElement('span');
    ghEl.className = 'kb-card-gh';
    ghEl.textContent = (card.gh.tipo === 'pr' ? 'PR #' : '#') + card.gh.numero;
    ghEl.title = 'Vem do GitHub (' + card.gh.repo + '): anda sozinho com issue, PR e merge';
    meta.appendChild(ghEl);
  }

  if (card.prazo) {
    var prazoEl = document.createElement('span');
    prazoEl.className = 'kb-card-prazo';
    prazoEl.textContent = card.prazo.slice(0, 10);
    meta.appendChild(prazoEl);
  }

  var del = document.createElement('button');
  del.className = 'kb-card-del';
  del.innerHTML = '✕';
  del.title = 'Remover card';
  del.onclick = function(e) { e.stopPropagation(); _kbDeleteCard(proj.id, card.id); };
  meta.appendChild(del);

  el.appendChild(titleEl);
  el.appendChild(meta);
  return el;
}

function _pjCardAdicionar(projectId, campos) {
  var titulo = String((campos && campos.titulo) || '').trim();
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === projectId; });
  if (!titulo || !proj) return null;
  var coluna = (campos.coluna && proj.colunas.indexOf(campos.coluna) !== -1) ? campos.coluna : proj.colunas[0];
  var newCard = { id: _kbId(), titulo: titulo, descricao: campos.descricao || '', coluna: coluna,
                  prioridade: campos.prioridade || 'média', prazo: campos.prazo || null, colunaEm: Date.now() };
  BekaState.set('projects', projects.map(function(p) {
    return p.id === projectId ? Object.assign({}, p, { cards: (p.cards || []).concat(newCard) }) : p;
  }));
  return newCard;
}
function _pjCardAtualizar(projectId, cardId, mudancas) {
  var achado = null, antes = null, cols = null;
  var projects = (BekaState.get('projects') || []).map(function(p) {
    if (p.id !== projectId) return p;
    cols = p.colunas || [];
    return Object.assign({}, p, {
      cards: (p.cards || []).map(function(c) {
        if (c.id !== cardId) return c;
        antes = c;
        achado = Object.assign({}, c, mudancas);
        if (mudancas.coluna && mudancas.coluna !== c.coluna) achado.colunaEm = Date.now();
        return achado;
      })
    });
  });
  if (achado) {
    BekaState.set('projects', projects);
    _pjSyncTarefaDoDia(antes, achado, cols);
  }
  return achado;
}

function _pjSyncTarefaDoDia(antes, depois, cols) {
  if (!antes || !depois || !depois.dailyTaskId || !depois.dailyTaskDate || !cols || !cols.length) return;
  var ultima = cols[cols.length - 1];
  var era = antes.coluna === ultima, agora = depois.coluna === ultima;
  if (era === agora || typeof _syncDailyTaskFromKanban !== 'function') return;
  _syncDailyTaskFromKanban({ dataset: { id: depois.id, dailyTaskId: depois.dailyTaskId, dailyTaskDate: depois.dailyTaskDate } }, agora);
}
function _pjCardApagar(projectId, cardId) {
  var removido = null;
  var projects = (BekaState.get('projects') || []).map(function(p) {
    if (p.id !== projectId) return p;
    return Object.assign({}, p, { cards: (p.cards || []).filter(function(c) {
      if (c.id === cardId) { removido = c; return false; }
      return true;
    }) });
  });
  if (removido) BekaState.set('projects', projects);
  return removido;
}

function _pjMudarProjeto(projectId, fn) {
  var mudou = null;
  var projects = (BekaState.get('projects') || []).map(function(p) {
    if (p.id !== projectId) return p;
    var novo = fn(Object.assign({}, p, { colunas: (p.colunas || []).slice(), cards: (p.cards || []).slice() }));
    if (novo) mudou = novo;
    return novo || p;
  });
  if (mudou) BekaState.set('projects', projects);
  return mudou;
}

function _pjColunaCriar(projectId, nome, index) {
  nome = String(nome || '').trim();
  if (!nome) return null;
  return _pjMudarProjeto(projectId, function(p) {
    if (p.colunas.indexOf(nome) !== -1) return null;
    if (typeof index !== 'number' || index < 0 || index > p.colunas.length) index = p.colunas.length;
    p.colunas.splice(index, 0, nome);
    return p;
  }) ? nome : null;
}

function _pjColunaRenomear(projectId, antigo, novo) {
  novo = String(novo || '').trim();
  if (!novo || novo === antigo) return null;
  return _pjMudarProjeto(projectId, function(p) {
    if (p.colunas.indexOf(antigo) === -1 || p.colunas.indexOf(novo) !== -1) return null;
    p.colunas = p.colunas.map(function(c) { return c === antigo ? novo : c; });
    p.cards = p.cards.map(function(c) { return c.coluna === antigo ? Object.assign({}, c, { coluna: novo }) : c; });
    return p;
  }) ? novo : null;
}

function _pjColunaMover(projectId, nome, index) {
  return _pjMudarProjeto(projectId, function(p) {
    var i = p.colunas.indexOf(nome);
    if (i === -1) return null;
    p.colunas.splice(i, 1);
    if (typeof index !== 'number' || index < 0 || index > p.colunas.length) index = p.colunas.length;
    p.colunas.splice(index, 0, nome);
    return p;
  }) ? nome : null;
}

function _pjColunaApagar(projectId, nome, destino) {
  var res = null;
  _pjMudarProjeto(projectId, function(p) {
    if (p.colunas.indexOf(nome) === -1 || p.colunas.length <= 1) return null;
    if (destino != null && (destino === nome || p.colunas.indexOf(destino) === -1)) return null;
    var dela = p.cards.filter(function(c) { return c.coluna === nome; }).length;
    p.colunas = p.colunas.filter(function(c) { return c !== nome; });
    p.cards = destino != null
      ? p.cards.map(function(c) { return c.coluna === nome ? Object.assign({}, c, { coluna: destino }) : c; })
      : p.cards.filter(function(c) { return c.coluna !== nome; });
    res = { coluna: nome, cards_movidos: destino != null ? dela : 0, cards_apagados: destino != null ? 0 : dela };
    return p;
  });
  return res;
}

function _kbDropCard(targetColuna) {
  if (!_kbDragCardId || !_kbDragProjectId) return;
  _pjCardAtualizar(_kbDragProjectId, _kbDragCardId, { coluna: targetColuna });
  _kbDragCardId = null;
  _kbDragProjectId = null;
  _refreshProjetos();
}

function _kbAddCard(projectId, coluna, titulo) {
  if (!titulo || !titulo.trim()) return;
  var card = _pjCardAdicionar(projectId, { titulo: titulo, coluna: coluna });
  if (!card) return;
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === _kbActiveProjectId; });
  if (proj) { _kbRenderBoard(proj); _renderProjetosLeft(document.getElementById('spLeftBody')); }
  _kbCardVirarIssue(projectId, card);
}

async function _kbCardVirarIssue(projectId, card) {
  var p = (BekaState.get('projects') || []).find(function(x) { return x.id === projectId; });
  if (!p || !p.github || !card || card.gh || card.coluna !== (p.colunas || [])[0] || typeof BekaGithub === 'undefined') return;
  if (!(await bekaConfirmar('Criar também a issue no GitHub (' + p.github + ')?\n\n"' + card.titulo + '"', { ok: 'Criar issue' }))) return;
  BekaGithub.criarIssue(projectId, { titulo: card.titulo, corpo: card.descricao || '' }, { cardId: card.id }).then(function(r) {
    if (r.ok) {
      if (typeof showToast === 'function') showToast('Issue #' + r.numero + ' criada no GitHub', 'success');
      if (typeof BekaSom !== 'undefined') BekaSom.tocar();
    } else if (typeof showToast === 'function') {
      showToast('O card ficou só no app: ' + BekaGithub.textoErro(r.erro), 'error');
    }
  });
}

function _kbEditCardTitle(card, projectId, el) {
  el.contentEditable = 'true';
  el.focus();
  var range = document.createRange(); range.selectNodeContents(el);
  window.getSelection().removeAllRanges(); window.getSelection().addRange(range);
  el.addEventListener('blur', function save() {
    el.removeEventListener('blur', save);
    el.contentEditable = 'false';
    var newTitle = el.textContent.trim() || card.titulo;
    _pjCardAtualizar(projectId, card.id, { titulo: newTitle });

    if (newTitle !== card.titulo && card.gh && card.gh.tipo === 'issue' && typeof BekaGithub !== 'undefined') {
      bekaConfirmar('Mudar também o título da issue #' + card.gh.numero + ' no GitHub?\n\n"' + newTitle + '"', { ok: 'Mudar na issue' }).then(function(sim) {
        if (!sim) return;
        BekaGithub.editarIssue(card.gh.repo, card.gh.numero, { titulo: newTitle }).then(function(r) {
          if (typeof showToast !== 'function') return;
          if (r.ok) showToast('Issue #' + card.gh.numero + ' atualizada', 'success');
          else showToast('A issue não mudou: ' + BekaGithub.textoErro(r.erro), 'error');
        });
      });
    }
  }, { once: true });
}

function _kbDeleteCard(projectId, cardId) {
  _pjCardApagar(projectId, cardId);
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === _kbActiveProjectId; });
  if (proj) { _kbRenderBoard(proj); _renderProjetosLeft(document.getElementById('spLeftBody')); }
}

function _kbRenameColuna(projectId, oldName, newName) {
  if (!newName || newName === oldName) return;
  var cur = (BekaState.get('projects') || []).find(function(p) { return p.id === projectId; });
  if (cur && cur.colunas.indexOf(newName) !== -1) {

    if (typeof showToast === 'function') showToast('Já existe uma coluna com esse nome', 'warn');
    _kbRenderBoard(cur);
    return;
  }
  _pjColunaRenomear(projectId, oldName, newName);
  var projects = BekaState.get('projects') || [];
  var proj = projects.find(function(p) { return p.id === _kbActiveProjectId; });
  if (proj) _kbRenderBoard(proj);
}

function kbAddColuna(nome) {
  if (!_kbActiveProjectId) return;
  if (typeof nome !== 'string' || !nome.trim()) {

    var board = document.getElementById('kbBoard');
    if (!board || board.querySelector('.kb-add-form')) return;
    var anchor = document.getElementById('kbAddColAnchor');
    if (!anchor) {
      anchor = document.createElement('div');
      anchor.id = 'kbAddColAnchor';
      anchor.style.display = 'none';
    }
    board.appendChild(anchor);
    anchor.scrollIntoView({ inline: 'end' });
    _kbInlineInput(anchor, 'Nome da coluna...', kbAddColuna);
    return;
  }
  nome = nome.trim();
  var cur = (BekaState.get('projects') || []).find(function(p) { return p.id === _kbActiveProjectId; });
  if (cur && cur.colunas.indexOf(nome) !== -1) {
    if (typeof showToast === 'function') showToast('Já existe uma coluna com esse nome', 'warn');
    return;
  }
  _pjColunaCriar(_kbActiveProjectId, nome);
  _refreshProjetos();
}

function _pjCriar(campos) {
  var titulo = String((campos && campos.titulo) || '').trim();
  if (!titulo) return null;
  var projects = BekaState.get('projects') || [];
  var proj = { id: _kbId(), titulo: titulo, descricao: (campos.descricao || ''),
               cor: campos.cor || _PJ_CORES[projects.length % _PJ_CORES.length],
               colunas: ['Issues', 'Programando', 'PR aberto', 'Na main'], cards: [] };
  BekaState.set('projects', projects.concat(proj));
  return proj;
}
function _pjMarcarArquivado(projectId, arquivar) {
  var achado = null;
  var projects = (BekaState.get('projects') || []).map(function(p) {
    if (p.id !== projectId) return p;
    achado = Object.assign({}, p);
    if (arquivar) { achado.arquivado = true; achado.arquivadoEm = bekaHojeISO(); }
    else { delete achado.arquivado; delete achado.arquivadoEm; }
    return achado;
  });
  if (achado) BekaState.set('projects', projects);
  return achado;
}
function _pjArquivar(projectId) { return _pjMarcarArquivado(projectId, true); }
function _pjReabrir(projectId) { return _pjMarcarArquivado(projectId, false); }

function _pjRedesenharSeVisivel() {
  if (window._bekaCurrentView === 'projetos') _refreshProjetos();
}

async function kbArquivarProjeto() {
  if (!_kbActiveProjectId || !(await bekaConfirmar('Arquivar este projeto?', { ok: 'Arquivar' }))) return;
  _pjArquivar(_kbActiveProjectId);
  _kbActiveProjectId = null;
  _pjRedesenharSeVisivel();
}

function _kbNpSelCor(btn) {
  document.querySelectorAll('.kbnp-cor').forEach(function(b) { b.classList.remove('kbnp-cor-sel'); });
  btn.classList.add('kbnp-cor-sel');
}

var ProjetosBoard = AreaBoard.create({
  id: 'projetos',
  orderKey: 'ap_proj_order', layoutKey: 'ap_proj_layout',
  hiddenKey: 'ap_proj_hidden', widgetsKey: 'ap_proj_widgets',
  defaultOrder: [], cards: {}, catalog: [],
  rerender: function () { _refreshProjetos(); }
});
var _PJ_CORES = ['#2288FF', '#22CC44', '#FF8800', '#8833EE', '#ec4899', '#00BBCC', '#FF2222', '#eab308'];
var _pjFocusName = false;

function _refreshProjetos() {
  _renderProjetosLeft(document.getElementById('spLeftBody'));
  _renderProjetosRight(document.getElementById('spRightBody'));
}
function _pjStats(p) {
  var lastCol = p.colunas[p.colunas.length - 1];
  var total = (p.cards || []).length;
  var done  = (p.cards || []).filter(function (c) { return c.coluna === lastCol; }).length;
  return { total: total, done: done, pend: total - done, pct: total ? Math.round(done / total * 100) : 0 };
}
function _pjSelect(id) {
  if (_kbActiveProjectId === id) return;
  _kbActiveProjectId = id;
  _refreshProjetos();
}

var _pjVerArquivados = false;

function _pjToggleMenu(el) {
  var box = el && el.closest('.pj-pick');
  var m = box && box.querySelector('.pj-menu');
  if (!m) return;
  m.hidden = !m.hidden;
  el.setAttribute('aria-expanded', String(!m.hidden));
}
document.addEventListener('click', function (e) {
  document.querySelectorAll('.pj-menu:not([hidden])').forEach(function (m) {
    if (!m.parentNode.contains(e.target)) { m.hidden = true; var b = m.parentNode.querySelector('.pj-pdrop'); if (b) b.setAttribute('aria-expanded', 'false'); }
  });
});
function _pjToggleArquivados() {
  _pjVerArquivados = !_pjVerArquivados;
  _refreshProjetos();
}
function _pjReabrirUI(id) {
  var p = _pjReabrir(id);
  if (!p) return;
  _kbActiveProjectId = p.id;
  var resta = (BekaState.get('projects') || []).some(function (x) { return x.arquivado; });
  if (!resta) _pjVerArquivados = false;
  _refreshProjetos();
  if (typeof _renderHomeRail === 'function') _renderHomeRail();
  if (typeof showToast === 'function') showToast('Projeto "' + p.titulo + '" reaberto', 'success');
}
function _pjArquivadosHTML(arquivados) {
  if (!_pjVerArquivados || !arquivados.length) return '';
  return '<div class="sp-widget pj-arq">' +
    '<div class="sp-widget-hd">Projetos arquivados</div>' +
    arquivados.map(function (p) {
      var s = _pjStats(p);
      var em = /^\d{4}-\d{2}-\d{2}$/.test(p.arquivadoEm || '') ? p.arquivadoEm.split('-').reverse().join('/') : '';
      return '<div class="pj-arq-row">' +
        '<span class="hr-dot" style="background:' + _escHtml(p.cor || '#888') + '"></span>' +
        '<span class="pj-arq-n">' + _escHtml(p.titulo) + '</span>' +
        '<span class="pj-arq-m">' + s.total + ' card' + (s.total !== 1 ? 's' : '') + (em ? ' · arquivado em ' + em : '') + '</span>' +
        '<button class="hp-edit"' + Acoes.html('_pjReabrirUI', [String(p.id).replace(/'/g, '')]) + '>Reabrir</button>' +
      '</div>';
    }).join('') +
  '</div>';
}

function _pjNew() {
  var projects = BekaState.get('projects') || [];
  var nome = 'Novo projeto', n = 2;
  var nomes = projects.map(function (p) { return p.titulo; });
  while (nomes.indexOf(nome) !== -1) nome = 'Novo projeto ' + (n++);
  var proj = _pjCriar({ titulo: nome });
  _kbActiveProjectId = proj.id;
  _pjFocusName = true;
  _pjRedesenharSeVisivel();
}
function _pjNameKey(e, inp) {
  if (e.key === 'Enter') inp.blur();
  if (e.key === 'Escape') { inp.value = inp.defaultValue; inp.blur(); }
}
function _pjRename(inp) {
  var novo = inp.value.trim();
  var projects = BekaState.get('projects') || [];

  var pid = inp.getAttribute('data-pid') || _kbActiveProjectId;
  var p = projects.find(function (x) { return x.id === pid; });
  if (!p) return;
  if (!novo) { inp.value = p.titulo; return; }
  if (novo === p.titulo) return;
  BekaState.set('projects', projects.map(function (x) {
    return x.id === p.id ? Object.assign({}, x, { titulo: novo }) : x;
  }));
  _refreshProjetos();
}

function _renderProjetosLeft(body) {
  if (!body) return;

  var foco = document.activeElement;
  if (foco && foco !== document.body && body.contains(foco)) foco.blur();
  var todosPj   = BekaState.get('projects') || [];
  var projects  = todosPj.filter(function (p) { return !p.arquivado; });
  var arquivados = todosPj.filter(function (p) { return p.arquivado; });
  if (!arquivados.length) _pjVerArquivados = false;

  _kbEjectInline();

  var active = projects.find(function (p) { return p.id === _kbActiveProjectId; }) || projects[0] || null;
  _kbActiveProjectId = active ? active.id : null;

  var arqHTML = arquivados.length
    ? '<button class="hp-edit pj-arq-btn' + (_pjVerArquivados ? ' on' : '') + '" data-acao="_pjToggleArquivados" aria-expanded="' + _pjVerArquivados + '" title="Arquivados" aria-label="Arquivados (' + arquivados.length + ')">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>' +
        '<span class="pj-arq-qtd">' + arquivados.length + '</span></button>'
    : '';
  var menuHTML = '<div class="pj-menu" role="menu" hidden>' +
    projects.map(function (p) {
      var s = _pjStats(p);
      return '<button type="button" role="menuitem" class="pj-mi' + (active && p.id === active.id ? ' on' : '') + '" style="--pc:' + p.cor + '" ' + Acoes.html('_pjSelect', [String(p.id)]) + '>' +
        '<i></i><span class="pj-mn">' + _escHtml(p.titulo) + '</span><span class="pj-mp">' + s.pct + '%</span></button>';
    }).join('') +
    '<button type="button" role="menuitem" class="pj-mi pj-mi-new" data-acao="_pjNew">＋ Novo projeto</button>' +
  '</div>';
  var arquivadosHTML = _pjArquivadosHTML(arquivados);

  if (!active) {
    body.innerHTML = '<div class="pj-wrap" style="grid-column:1/-1;min-width:0">' +
      '<div class="sp-widget pj-profile pj-empty">' +
        '<div class="pj-ring pj-ring-vazio"></div>' +
        '<div class="pj-pinfo">' + _cab('projetos') + '<div class="pj-pname-txt">Nenhum projeto ainda</div><div class="pj-pstatus">Crie o primeiro para começar.</div></div>' +
        '<div class="pj-pactions"><button class="hp-edit" data-acao="_pjNew">＋ Novo projeto</button>' + arqHTML + '</div>' +
      '</div>' + arquivadosHTML +
    '</div>';
    closeKanban();
    AreaBoard.syncButton(window._bekaCurrentView);
    return;
  }

  var st = _pjStats(active);
  var R = 26, C = 2 * Math.PI * R;
  var profileHTML =
    '<div class="sp-widget pj-profile' + (_pjFocusName ? ' pj-editando' : '') + '" style="--pc:' + active.cor + '">' +
      '<div class="pj-ring">' +
        '<svg viewBox="0 0 64 64" width="56" height="56">' +
          '<circle cx="32" cy="32" r="' + R + '" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6"/>' +
          '<circle cx="32" cy="32" r="' + R + '" fill="none" stroke="' + active.cor + '" stroke-width="6" stroke-linecap="round"' +
            ' stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - st.pct / 100)) + '" transform="rotate(-90 32 32)"/>' +
        '</svg>' +
        '<span>' + st.pct + '%</span>' +
      '</div>' +
      '<div class="pj-pinfo">' + _cab('projetos') +
        '<div class="pj-pick"><button type="button" class="pj-pdrop"' + Acoes.html('_pjToggleMenu', [Acoes.EL]) + ' aria-haspopup="menu" aria-expanded="false" title="Trocar de projeto">' +
          '<span>' + _escHtml(active.titulo) + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>' + menuHTML + '</div>' +
        '<input class="pj-pname" id="pjName" data-pid="' + _escHtml(active.id) + '" value="' + _escHtml(active.titulo) + '" maxlength="60" title="Clique pra renomear" ' +
          Acoes.html('_pjRename', [Acoes.EL], 'blur') + Acoes.html('_pjNameKey', [Acoes.EV, Acoes.EL], 'keydown') + '>' +
        '<div class="pj-pstatus">' + (st.total
          ? st.pct + '% concluído · ' + st.done + ' de ' + st.total + ' card' + (st.total !== 1 ? 's' : '')
          : 'Sem cards ainda') + '</div>' +
      '</div>' +

      '<div class="pj-pactions">' +
        '<span class="pj-edit-extra"><button class="hp-edit" data-acao="kbAddColuna">＋ Coluna</button>' +
        '<button class="hp-edit pj-archive" data-acao="kbArquivarProjeto">Arquivar projeto</button></span>' +
        _pjGithubHTML(active) +
        '<button class="hp-edit pj-editar"' + Acoes.html('_pjToggleEditar', [Acoes.EL]) + ' aria-expanded="' + !!_pjFocusName + '">' + (_pjFocusName ? 'Concluir' : 'Editar') + '</button>' +
        arqHTML +
      '</div>' +
    '</div>' + arquivadosHTML;

  body.innerHTML = '<div class="pj-wrap" style="grid-column:1/-1;min-width:0">' +
    profileHTML +
    '<div id="sp-proj-kanban"></div>' +
  '</div>';

  _kbMountInline();
  openKanban(active.id);
  AreaBoard.syncButton(window._bekaCurrentView);
  if (_pjFocusName) {
    _pjFocusName = false;
    var ni = document.getElementById('pjName');
    if (ni) { ni.focus(); ni.select(); }
  }
}

var _PJ_SYNC_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12A9 9 0 0 1 18.5 5.8L21 8"/><path d="M21 3v5h-5"/><path d="M3 21v-5h5"/></svg>';

function _pjToggleEditar(el) {
  var box = el && el.closest('.pj-profile');
  if (!box) return;
  var on = box.classList.toggle('pj-editando');
  el.textContent = on ? 'Concluir' : 'Editar';
  el.setAttribute('aria-expanded', String(on));
}

function _pjGithubHTML(p) {
  if (typeof BekaGithub === 'undefined') return '';
  var st = BekaGithub.status(p.id), linha = '';
  if (p.github && st) {
    var h = new Date(st.quando), hora = ('0' + h.getHours()).slice(-2) + ':' + ('0' + h.getMinutes()).slice(-2);
    linha = st.erro ? 'Não sincronizou (' + BekaGithub.textoErro(st.erro) + ')' : '';
  }
  else linha = 'Ligue um repositório e os cards andam sozinhos: issue, PR e merge.';
  var semToken = false;
  try { semToken = !!p.github && !(window.bekaCofre && window.bekaCofre.configuradas().github); } catch (e) {}
  if (semToken && !(st && st.erro)) linha += ' · sem token: só sincroniza no botão (token em Configurações → Chaves API)';
  return '<div class="pj-gh">' +
    '<input class="pj-gh-repo' + (st && st.erro ? ' erro' : '') + '" data-pid="' + _escHtml(p.id) + '" value="' + _escHtml(p.github || '') + '" maxlength="140" ' +
      'placeholder="GitHub: dono/repositório" spellcheck="false" title="' + _escHtml(linha || 'Repositório do GitHub deste projeto') + '" ' +
      Acoes.html('_pjGithubSalvar', [Acoes.EL], 'blur') + Acoes.html('_pjNameKey', [Acoes.EV, Acoes.EL], 'keydown') + '>' +
    (p.github ? '<button class="pj-sync" title="Sincronizar com o GitHub" aria-label="Sincronizar com o GitHub"' + Acoes.html('_pjGithubSync', [String(p.id)]) + '>' + _PJ_SYNC_SVG + '</button>' : '') +
  '</div>';
}
function _pjGithubSalvar(inp) {
  var pid = inp.getAttribute('data-pid');
  var p = (BekaState.get('projects') || []).find(function (x) { return x.id === pid; });
  if (!p) return;
  var txt = inp.value.trim();
  if (txt === (p.github || '')) return;
  var r = BekaGithub.ligar(pid, txt);
  if (!r.ok) {
    inp.value = p.github || '';
    if (typeof showToast === 'function') showToast('Use o formato dono/repositório (ex.: usuario/meu-projeto).', 'error');
    return;
  }
  _refreshProjetos();
  if (r.repo) _pjGithubSync(pid);
}
async function _pjGithubSync(pid) {
  var r = await BekaGithub.sincronizar(pid);
  _pjRedesenharSeVisivel();
  if (r.ok && r.eventos && r.eventos.length && typeof BekaSom !== 'undefined') BekaSom.tocar();
  if (typeof showToast === 'function') {
    if (!r.ok && r.erro !== 'mudou') showToast('GitHub: ' + BekaGithub.textoErro(r.erro), 'error');
    else if (r.ok) showToast(r.mudou ? 'Kanban atualizado pelo GitHub' : 'GitHub: nada novo', 'success');
  }
}

function _renderProjetosRight(body) { if (body) body.innerHTML = ''; }

var _calc = { disp: '0', prev: null, op: null, fresh: false };

function _applyCalcOp(a, b, op) {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  if (op === '/') return b !== 0 ? a / b : 0;
  return b;
}

function calcFn(k) {
  var d = document.getElementById('calcDisplay');
  if (!d) return;
  if (k === 'clear') {
    _calc = { disp: '0', prev: null, op: null, fresh: false };
  } else if (k === 'sign') {
    _calc.disp = String(-parseFloat(_calc.disp || '0'));
  } else if (k === 'pct') {
    _calc.disp = String(parseFloat(_calc.disp || '0') / 100);
  } else if ('+-*/'.indexOf(k) !== -1) {
    if (_calc.op && !_calc.fresh) {
      _calc.prev = _applyCalcOp(_calc.prev, parseFloat(_calc.disp), _calc.op);
      _calc.disp = String(_calc.prev);
    } else {
      _calc.prev = parseFloat(_calc.disp || '0');
    }
    _calc.op = k; _calc.fresh = true;
  } else if (k === '=') {
    if (_calc.op !== null && _calc.prev !== null) {
      var res = _applyCalcOp(_calc.prev, parseFloat(_calc.disp || '0'), _calc.op);
      _calc.disp = String(res % 1 !== 0 ? parseFloat(res.toFixed(10)) : res);
      _calc.prev = null; _calc.op = null; _calc.fresh = true;
    }
  } else if (k === '.') {
    if (_calc.fresh) { _calc.disp = '0.'; _calc.fresh = false; }
    else if (_calc.disp.indexOf('.') === -1) _calc.disp += '.';
  } else {
    if (_calc.fresh || _calc.disp === '0') { _calc.disp = k; _calc.fresh = false; }
    else if (_calc.disp.replace('-','').replace('.','').length < 12) _calc.disp += k;
  }
  var show = _calc.disp;
  if (show.length > 12) show = parseFloat(show).toExponential(4);
  d.textContent = show;
  d.style.fontSize = show.length > 9 ? '22px' : show.length > 6 ? '28px' : '36px';
}

function _cvRenderCalc() {
  var body = document.getElementById('calcBody');
  if (!body) return;
  _calc = { disp: '0', prev: null, op: null, fresh: false };
  function b(k, label, cls) {
    return '<button class="ccb' + (cls ? ' ' + cls : '') + '"' + Acoes.html('calcFn', [String(k)]) + '>' + label + '</button>';
  }
  body.innerHTML =
    '<div class="cv-calc">' +
      '<div class="cv-calc-display" id="calcDisplay">0</div>' +
      '<div class="cv-calc-grid">' +
        b('clear','C','ccb-fn') + b('sign','±','ccb-fn') + b('pct','%','ccb-fn') + b('/','÷','ccb-op') +
        b('7','7') + b('8','8') + b('9','9') + b('*','×','ccb-op') +
        b('4','4') + b('5','5') + b('6','6') + b('-','−','ccb-op') +
        b('1','1') + b('2','2') + b('3','3') + b('+','+','ccb-op') +
        b('0','0','ccb-wide') + b('.','.',) + b('=','=','ccb-eq') +
      '</div>' +
    '</div>';
}

function _wExpand(acao, args) {
  return '<button class="sp-widget-expand"' + (acao ? Acoes.html(acao, args) : '') + ' title="Expandir">' +
    '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>' +
    '</button>';
}

var _centralView = null;

function _cvGetDefaultEls() {
  return [

    document.getElementById('chatBox'),
    document.querySelector('.chat-statusbar'),
    document.querySelector('.chat-col .input-bar')
  ];
}

function openCentralView(view) {

  if (view === 'lembretes' || view === 'lembr') view = 'agenda';
  _centralView = view;
  document.body.classList.add('cv-open');
  document.body.setAttribute('data-cv', view);

  var amb = document.getElementById('chatAmbient');
  if (amb) { amb.classList.remove('spotify-full'); amb.classList.add('spotify-inline'); }

  _cvGetDefaultEls().forEach(function(el) { if (el) el.style.display = 'none'; });

  ['agendaView', 'meditacaoView', 'hidratacaoView', 'exerciciosView', 'calcView'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  if (view === 'agenda') {

    agendaAbrir();
  } else if (view === 'meditacao') {
    var mvEl = document.getElementById('meditacaoView');
    if (mvEl) mvEl.style.display = 'flex';
    _cvRenderMeditacao();
  } else if (view === 'hidratacao') {
    var hvEl = document.getElementById('hidratacaoView');
    if (hvEl) hvEl.style.display = 'flex';
    _cvRenderHidratacao();
  } else if (view === 'exercicios') {
    var exEl = document.getElementById('exerciciosView');
    if (exEl) exEl.style.display = 'flex';
    _cvRenderExercicios();
  } else if (view === 'calc') {
    var caEl = document.getElementById('calcView');
    if (caEl) caEl.style.display = 'flex';
    _cvRenderCalc();
  }
}

function closeCentralView() {
  var _eraAgenda = _centralView === 'agenda';
  _centralView = null;
  document.body.classList.remove('cv-open');
  document.body.removeAttribute('data-cv');

  ['agendaView', 'meditacaoView', 'hidratacaoView', 'exerciciosView', 'calcView'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  _cvGetDefaultEls().forEach(function(el) {
    if (el) el.style.display = '';
  });
  var amb = document.getElementById('chatAmbient');
  var _pl = document.getElementById('ambPlayer'); var _ps = _pl && _pl.getAttribute('data-state'); var isPlaying = _ps === 'playing' || _ps === 'paused';
  if (amb) {
    amb.classList.remove('spotify-inline');
    if (isPlaying) amb.classList.add('spotify-full');
    else           amb.classList.remove('spotify-full');
  }
  if (_eraAgenda && typeof agendaAoFechar === 'function') agendaAoFechar();
}

function _wCardClick(ev, card, action) {
  var t = ev.target;
  while (t && t !== card) {
    if (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'INPUT' ||
        t.tagName === 'LABEL' || t.matches('[onclick],[data-acao]')) return;
    t = t.parentElement;
  }
  action(ev);
}

function _isoToday() {
  var n = new Date();
  return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
}

function _gcalHolidayEmoji(name) {
  var n = name || '';
  if (/namorad/i.test(n))              return '💕';
  if (/natal/i.test(n))                return '🎄';
  if (/ano novo|reveillon/i.test(n))   return '🥂';
  if (/páscoa|pascoa/i.test(n))        return '🐰';
  if (/carnaval/i.test(n))             return '🎭';
  if (/trabalho/i.test(n))             return '💪';
  if (/independ/i.test(n))             return '🇧🇷';
  if (/apare[cç]|criança/i.test(n))    return '👶';
  if (/finado/i.test(n))               return '🕯️';
  if (/república/i.test(n))            return '🇧🇷';
  if (/consciên/i.test(n))             return '✊';
  if (/mã[ei]/i.test(n))               return '💐';
  if (/\bpai\b/i.test(n))              return '👨‍👧';
  if (/tiradentes/i.test(n))           return '🇧🇷';
  if (/corpus/i.test(n))               return '✝️';
  if (/sexta.*santa/i.test(n))         return '✝️';
  if (/são.*joão|sao.*joao/i.test(n))  return '🎆';
  if (/mulher/i.test(n))               return '💜';
  if (/halloween/i.test(n))            return '🎃';
  return '📅';
}

function getHolidayToday(date) {
  var d = date || new Date();
  var year  = d.getFullYear();
  var month = d.getMonth() + 1;
  var day   = d.getDate();

  var ddmm  = String(day).padStart(2,'0') + '-' + String(month).padStart(2,'0');
  var todayIso = year + '-' + String(month).padStart(2,'0') + '-' + String(day).padStart(2,'0');

  if (typeof gcalEvents !== 'undefined' && Array.isArray(gcalEvents)) {
    for (var gi = 0; gi < gcalEvents.length; gi++) {
      var ge = gcalEvents[gi];
      if (ge.start && ge.start.date && !ge.start.dateTime && ge.start.date.slice(0,10) === todayIso && ge.summary) {
        return { nome: ge.summary, emoji: _gcalHolidayEmoji(ge.summary), tipo: 'feriado' };
      }
    }
  }

  var fixos = {
    '01-01': { nome: 'Ano Novo',                            emoji: '🥂',   tipo: 'feriado' },
    '08-03': { nome: 'Dia Internacional da Mulher',         emoji: '💜',   tipo: 'comemorativo' },
    '01-04': { nome: 'Dia da Mentira',                      emoji: '🤥',   tipo: 'comemorativo' },
    '21-04': { nome: 'Tiradentes',                          emoji: '🇧🇷',  tipo: 'feriado' },
    '01-05': { nome: 'Dia do Trabalho',                     emoji: '💪',   tipo: 'feriado' },
    '13-05': { nome: 'Abolição da Escravatura',             emoji: '✊',   tipo: 'comemorativo' },
    '05-06': { nome: 'Dia Mundial do Meio Ambiente',        emoji: '🌱',   tipo: 'comemorativo' },
    '12-06': { nome: 'Dia dos Namorados',                   emoji: '💕',   tipo: 'comemorativo' },
    '24-06': { nome: 'Festa de São João',                   emoji: '🎆',   tipo: 'comemorativo' },
    '07-09': { nome: 'Independência do Brasil',             emoji: '🇧🇷',  tipo: 'feriado' },
    '12-10': { nome: 'N. S. Aparecida / Dia das Crianças', emoji: '👶',   tipo: 'feriado' },
    '31-10': { nome: 'Halloween',                           emoji: '🎃',   tipo: 'comemorativo' },
    '02-11': { nome: 'Finados',                             emoji: '🕯️',  tipo: 'feriado' },
    '15-11': { nome: 'Proclamação da República',            emoji: '🇧🇷',  tipo: 'feriado' },
    '20-11': { nome: 'Dia da Consciência Negra',            emoji: '✊',   tipo: 'feriado' },
    '24-12': { nome: 'Véspera de Natal',                    emoji: '🎄',   tipo: 'comemorativo' },
    '25-12': { nome: 'Natal',                               emoji: '🎄',   tipo: 'feriado' },
    '31-12': { nome: 'Véspera de Ano Novo',                 emoji: '🎊',   tipo: 'comemorativo' }
  };
  if (fixos[ddmm]) return fixos[ddmm];

  function _easter(y) {
    var a=y%19,b=Math.floor(y/100),c=y%100,d2=Math.floor(b/4),e=b%4;
    var f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
    var h=(19*a+b-d2-g+15)%30,i=Math.floor(c/4),k=c%4;
    var l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    return new Date(y,Math.floor((h+l-7*m+114)/31)-1,((h+l-7*m+114)%31)+1);
  }
  var easter = _easter(year);
  var diff = Math.round((new Date(year,month-1,day) - easter) / 86400000);
  if (diff === -48) return { nome: 'Segunda de Carnaval',  emoji: '🎭', tipo: 'comemorativo' };
  if (diff === -47) return { nome: 'Terça de Carnaval',    emoji: '🎭', tipo: 'comemorativo' };
  if (diff === -46) return { nome: 'Quarta de Cinzas',     emoji: '✝️', tipo: 'comemorativo' };
  if (diff === -2)  return { nome: 'Sexta-feira Santa',    emoji: '✝️', tipo: 'feriado' };
  if (diff === 0)   return { nome: 'Páscoa',               emoji: '🐰', tipo: 'feriado' };
  if (diff === 60)  return { nome: 'Corpus Christi',       emoji: '✝️', tipo: 'feriado' };

  if (month === 5 && new Date(year,4,day).getDay() === 0) {
    var sunM = 0;
    for (var dm = 1; dm <= day; dm++) if (new Date(year,4,dm).getDay()===0) sunM++;
    if (sunM === 2) return { nome: 'Dia das Mães', emoji: '💐', tipo: 'comemorativo' };
  }

  if (month === 8 && new Date(year,7,day).getDay() === 0) {
    var sunP = 0;
    for (var dp = 1; dp <= day; dp++) if (new Date(year,7,dp).getDay()===0) sunP++;
    if (sunP === 2) return { nome: 'Dia dos Pais', emoji: '👨‍👧', tipo: 'comemorativo' };
  }

  return null;
}

function _openInPreferredBrowser(url) {
  var pref = 'system';
  try { pref = localStorage.getItem('ap_browser_pref') || 'system'; } catch (e) {}
  try { window.bekaLinks.abrir(String(url || ''), pref).catch(function () {}); } catch (e) {}
}

function _updateThemeToggleIcon() {
  var btn = document.getElementById('sbThemeToggle');
  if (!btn) return;
  var isDark = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');
  btn.textContent = isDark ? '🌙' : '☀️';
  btn.title = isDark ? 'Modo claro' : 'Modo escuro';
}

function _escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

setTimeout(function () {

  window.openBekaPanel = function () {
    var ti = document.getElementById('ti'); if (ti) ti.focus();
  };
  window.closeBekaPanel  = function () {};
  window.toggleBekaPanel = function () {
    var ti = document.getElementById('ti'); if (ti) ti.focus();
  };
  window._bekaPanelPosition = function () {};

  window._bekaOrigGoView = window.goView;
  var _scrollAreas = ['pessoal', 'inicio', 'trabalho', 'projetos', 'saude', 'social', 'financeiro'];
  var _alias = { dashboard: 'pessoal', fin: 'financeiro', hobbies: 'saude' };
  window.goView = function (name) {
    if (window._bekaOrigGoView) window._bekaOrigGoView.call(window, name);
    var resolved = _alias[name] || name;
    if (_scrollAreas.indexOf(resolved) !== -1) {

      var idx = -1;
      for (var i = 0; i < SECTIONS.length; i++) {
        if (SECTIONS[i].id === resolved) { idx = i; break; }
      }
      if (idx !== -1 && idx !== _sectionIndex) {
        _sectionIndex = idx;
        var c = _isLightMode() ? SECTIONS[idx].colorLight : SECTIONS[idx].color;
        updateAuroraColor(SECTIONS[idx].color, SECTIONS[idx].colorLight, SECTIONS[idx].id);
        updatePositionDots(idx);
        _applyPanelAccent(c);
      }
      if (idx !== -1) {
        var c2 = _isLightMode() ? SECTIONS[idx].colorLight : SECTIONS[idx].color;
        _syncSidebarAccent(resolved, c2);
      }
      updatePanels(resolved);
    }
  };

  _hvCheckDailyReset();
  _medCheckDailyReset();
  localStorage.setItem('hydration_last_date', _hvTodayStr());
  localStorage.setItem('med_last_date', _hvTodayStr());
  updatePanels('pessoal');
  _renderHomeRail();
  updateAmbientGreeting();
  setInterval(updateAmbientGreeting, 60000);

  var _prevWCache = null;
  setInterval(function () {
    if (typeof wCache !== 'undefined' && wCache !== _prevWCache) {
      _prevWCache = wCache;
      updateAmbientWeather();
    }
  }, 4000);

  _buildSectionDots();
  _updateSectionArrows(_sectionIndex);
  var _initColor = _isLightMode() ? SECTIONS[_sectionIndex].colorLight : SECTIONS[_sectionIndex].color;
  updateAuroraColor(SECTIONS[_sectionIndex].color, SECTIONS[_sectionIndex].colorLight, SECTIONS[_sectionIndex].id);
  _syncSidebarAccent(SECTIONS[_sectionIndex].id, _initColor);
  _applyPanelAccent(_initColor);
  if (typeof BekaAvatar !== 'undefined') BekaAvatar.setGlow(SECTIONS[_sectionIndex].color);
  _updateThemeToggleIcon();

  var _setCollapseTooltip = function() {
    var lh = document.querySelector('#panelLeft .sp-head');
    var rh = document.querySelector('#panelRight .sp-head');
    if (lh) lh.setAttribute('data-section-label', document.getElementById('spLeftTitle') ? document.getElementById('spLeftTitle').textContent : 'Seção');
    if (rh) rh.setAttribute('data-section-label', document.getElementById('spRightTitle') ? document.getElementById('spRightTitle').textContent : 'Seção');
  };
  _setCollapseTooltip();
  var _origUpdatePanels = updatePanels;
  updatePanels = function(v) { _origUpdatePanels(v); setTimeout(_setCollapseTooltip, 50); };

  window.addEventListener('keydown', function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      var newsOv = document.getElementById('newsModalOv');
      if (newsOv && newsOv.style.display !== 'none') {
        e.preventDefault();
        closeNewsModal();
        return;
      }
      var newsAllOv = document.getElementById('newsOverviewOv');
      if (newsAllOv && newsAllOv.style.display !== 'none') {
        e.preventDefault();
        closeNewsOverview();
        return;
      }
      var emailOv = document.getElementById('emailModalOv');
      if (emailOv && emailOv.style.display !== 'none') {
        e.preventDefault();
        closeEmailModal();
        return;
      }
      if (document.body.getAttribute('data-view') !== 'pessoal') {
        e.preventDefault();
        goView('pessoal');
      }
    }
  });

}, 150);

(function () {
  var IDLE_MS = 2000, TOP_ZONE = 0.12, TOP_OUT_MS = 250;
  var timer = 0, topTimer = 0, lastX = -1, lastY = -1, lastAct = 0;
  var b = function () { return document.body; };

  function emSecao() {
    var body = b();
    return body.getAttribute('data-view') !== 'pessoal' || body.classList.contains('cv-open');
  }
  function noMenu() {
    return !!document.querySelector('#menuLateral:hover, #menuLateral:focus-within');
  }
  function keepOn() {
    var body = b();
    if (body.classList.contains('app-locked')) return true;
    if (emSecao()) return noMenu();
    var ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable)) return true;
    if (document.querySelector('#menuLateral:hover, #homeDayCards:hover, #homeInputBar:hover, #saudeCustomMenu')) return true;
    return false;
  }
  function hide() {
    timer = 0;
    if (keepOn()) schedule();
    else if (b().classList.contains('home-ui-on')) b().classList.remove('home-ui-on');
  }
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(hide, IDLE_MS);
  }

  function minimizar() {
    if (timer) { clearTimeout(timer); timer = 0; }
    b().classList.remove('home-ui-on');
  }
  function ponto(e) {
    if (!e) return null;
    var t = e.touches && e.touches[0];
    if (t) return { x: t.clientX, y: t.clientY };
    return typeof e.clientX === 'number' ? { x: e.clientX, y: e.clientY } : null;
  }
  function activity(e) {
    if (emSecao()) return;
    b().classList.add('home-ui-on');
    var t = Date.now();
    if (t - lastAct < 150 && timer) return;
    lastAct = t;
    schedule();
  }

  function topOn() {
    if (topTimer) { clearTimeout(topTimer); topTimer = 0; }
    b().classList.add('home-top-on');
  }
  function topOff(now) {
    if (topTimer) clearTimeout(topTimer);
    topTimer = setTimeout(function () {
      topTimer = 0;
      if (!document.querySelector('#homeTopMenu:hover, #homeTopMenu :focus')) b().classList.remove('home-top-on');
    }, now ? 0 : TOP_OUT_MS);
  }

  function onMove(e) {
    if (e.clientY <= window.innerHeight * TOP_ZONE || (e.target && e.target.closest && e.target.closest('#homeTopMenu'))) topOn();
    else if (b().classList.contains('home-top-on')) topOff();

    if (lastX >= 0 && Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) < 3) return;
    lastX = e.clientX; lastY = e.clientY;
    activity(e);
  }
  var opt = { passive: true };
  document.addEventListener('mousemove', onMove, opt);

  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) topOff(true); }, opt);
  ['mousedown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, activity, opt);
  });

  var estavaEmSecao = false;
  new MutationObserver(function () {
    var agora = emSecao();
    if (agora && !estavaEmSecao) minimizar();
    estavaEmSecao = agora;
  }).observe(document.body, { attributes: true, attributeFilter: ['data-view', 'class'] });
  window.bekaMinimizarMenu = minimizar;
})();
