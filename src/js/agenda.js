

var AG_MESES  = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
                 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
var AG_MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
var AG_DIAS   = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
var AG_DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

var AG_ICONE_CAL = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>' +
  '<line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
var AG_ICONE_CHECK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="20 6 9 17 4 12"/></svg>';

function _agEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _agPad(n) { return String(n).padStart(2, '0'); }
function _agIso(d) { return bekaDataISO(d); }
function _agHoje() { return bekaHojeISO(); }
function _agDeIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function _agSomaDias(iso, n) { var d = _agDeIso(iso); d.setDate(d.getDate() + n); return _agIso(d); }
function _agHHMM(d) { return _agPad(d.getHours()) + ':' + _agPad(d.getMinutes()); }
function _agChaveMes(ano, mes) { return ano + '-' + _agPad(mes + 1); }

function _agDataDe(v) {
  if (!v) return null;
  var s = String(v).trim();
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + _agPad(m[2]) + '-' + _agPad(m[1]);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    var d = new Date(s);
    if (!isNaN(d)) return _agIso(d);
  }
  return null;
}
function _agHoraDe(v) {
  var m = String(v || '').match(/^(\d{1,2}):(\d{2})/);
  return m ? _agPad(m[1]) + ':' + m[2] : '';
}
function _agNorm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

var _agGoogleMes = {};
var _agGoogleBuscando = {};

function _agGoogleLigado() {
  return typeof googleConectado === 'function' && googleConectado() && typeof gcalListRangeTodas === 'function';
}

function _agGoogleCrus(iso) {
  var k = iso.slice(0, 7);
  if (_agGoogleMes[k]) return _agGoogleMes[k];
  return (typeof gcalEvents !== 'undefined' && Array.isArray(gcalEvents)) ? gcalEvents : [];
}

function _agGarantirGoogle(chaves) {
  if (!_agGoogleLigado()) return;
  chaves.forEach(function (k) {
    if (_agGoogleMes[k] || _agGoogleBuscando[k]) return;
    _agGoogleBuscando[k] = true;
    var p = k.split('-'), ano = +p[0], mes = +p[1] - 1;
    gcalListRangeTodas(new Date(ano, mes, 1).toISOString(), new Date(ano, mes + 1, 1).toISOString())
      .then(function (itens) {
        _agGoogleMes[k] = Array.isArray(itens) ? itens : [];
        delete _agGoogleBuscando[k];
        agendaRedesenhar();
      })
      .catch(function (e) {
        console.warn('[Agenda] Google ' + k + ':', e);
        _agGoogleBuscando[k] = 'erro';
      });
  });
}

function agendaGoogleMudou() {
  _agGoogleMes = {};
  _agGoogleBuscando = {};
  agendaRedesenhar();
}

function _agEventoGoogleNoDia(e, iso) {
  if (!e || !e.start) return null;
  var base = {
    id: 'g:' + (e._conta || '') + ':' + e.id, tipo: 'evento', titulo: e.summary || '(sem título)', data: iso,
    hora: '', fim: '', diaInteiro: false, concluida: false, origem: 'google',
    descricao: e.description || '', local: e.location || '', conta: e._conta || ''
  };
  if (e.start.date && !e.start.dateTime) {

    var ini = e.start.date.slice(0, 10);
    var fimEx = (e.end && e.end.date) ? e.end.date.slice(0, 10) : _agSomaDias(ini, 1);
    if (iso < ini || iso >= fimEx) return null;
    base.diaInteiro = true;
    return base;
  }
  var st = new Date(e.start.dateTime);
  if (isNaN(st) || _agIso(st) !== iso) return null;
  var en = (e.end && e.end.dateTime) ? new Date(e.end.dateTime) : null;
  base.hora = _agHHMM(st);
  base.fim = (en && !isNaN(en) && _agIso(en) === iso) ? _agHHMM(en) : '';
  return base;
}

function _agEventosLocais() { return (typeof events !== 'undefined' && Array.isArray(events)) ? events : []; }
function _agTarefas() { return (typeof reminders !== 'undefined' && Array.isArray(reminders)) ? reminders : []; }

function _agGarantirIds() {
  var mudou = false, base = Date.now();
  _agTarefas().forEach(function (r, i) { if (r && r.id == null) { r.id = base + i; mudou = true; } });
  _agEventosLocais().forEach(function (e, i) { if (e && e.id == null) { e.id = base + 1000 + i; mudou = true; } });
  if (mudou && typeof saveData === 'function') saveData();
}

function _agDataEventoLocal(e) { return _agDataDe(e.data || e.date) || _agDataDe(e.datetime); }
function _agDataTarefa(r) { return _agDataDe(r.data) || _agDataDe(r.datetime) || _agDataDe(r.time); }

function _agTarefaParaItem(r, data) {
  return {
    id: 't:' + r.id, tipo: 'tarefa', titulo: r.titulo || r.text || '(tarefa)', data: data,
    hora: _agHoraDe(r.hora), fim: '', diaInteiro: false, concluida: !!r.done, origem: 'app',
    descricao: r.descricao || '', local: ''
  };
}

function _agTarefaNoDia(r, iso, hoje) {
  var d = _agDataTarefa(r);
  if (d) return d === iso;
  if (iso !== hoje) return false;
  return !r.done || r.concluidaEm === hoje;
}

function _agOrdem(a, b) {
  if (a.tipo !== b.tipo) return a.tipo === 'evento' ? -1 : 1;
  if (a.diaInteiro !== b.diaInteiro) return a.diaInteiro ? -1 : 1;
  var ha = a.hora || '99:99', hb = b.hora || '99:99';
  if (ha !== hb) return ha < hb ? -1 : 1;
  return a.titulo.localeCompare(b.titulo, 'pt-BR');
}

function agendaItensDoDia(dia) {
  var iso = typeof dia === 'string' ? dia : _agIso(dia || new Date());
  var hoje = _agHoje();
  _agGarantirIds();

  var itens = [], vistos = {};
  _agGoogleCrus(iso).forEach(function (e) {
    var it = _agEventoGoogleNoDia(e, iso);
    if (it && !vistos[it.id]) { vistos[it.id] = true; itens.push(it); }
  });

  var doGoogle = {};
  itens.forEach(function (it) { doGoogle[_agNorm(it.titulo)] = true; });
  _agEventosLocais().forEach(function (e) {
    if (!e || _agDataEventoLocal(e) !== iso) return;
    var titulo = e.titulo || e.title || '(evento)';
    if (doGoogle[_agNorm(titulo)]) return;
    var hora = _agHoraDe(e.hora || e.inicio);
    itens.push({
      id: 'l:' + e.id, tipo: 'evento', titulo: titulo, data: iso, hora: hora, fim: _agHoraDe(e.fim),
      diaInteiro: !hora, concluida: false, origem: 'app', descricao: e.descricao || '', local: ''
    });
  });

  _agTarefas().forEach(function (r) {
    if (r && _agTarefaNoDia(r, iso, hoje)) itens.push(_agTarefaParaItem(r, _agDataTarefa(r)));
  });

  return itens.sort(_agOrdem);
}

function agendaTarefasDoMes(ano, mes) {
  _agGarantirIds();
  var chave = _agChaveMes(ano, mes), hoje = _agHoje(), mesDeHoje = hoje.slice(0, 7) === chave;
  var lista = [];
  _agTarefas().forEach(function (r) {
    if (!r) return;
    var d = _agDataTarefa(r);
    if (d ? d.slice(0, 7) === chave : (mesDeHoje && _agTarefaNoDia(r, hoje, hoje))) lista.push(_agTarefaParaItem(r, d));
  });
  return lista.sort(function (a, b) {
    var da = a.data || '9999', db = b.data || '9999';
    if (da !== db) return da < db ? -1 : 1;
    return _agOrdem(a, b);
  });
}

function _agAcharTarefa(id) {
  var cru = String(id).replace(/^t:/, '');
  return _agTarefas().find(function (r) { return r && String(r.id) === cru; }) || null;
}

function agendaDefinirTarefa(id, concluida) {
  var r = (id && typeof id === 'object') ? id : _agAcharTarefa(id);
  if (!r) return false;
  r.done = !!concluida;
  if (r.done) r.concluidaEm = _agHoje(); else delete r.concluidaEm;
  if (typeof saveData === 'function') saveData();
  agendaRedesenhar();
  return true;
}

function agendaApagarTarefa(id) {
  var r = _agAcharTarefa(id), lista = _agTarefas(), i = lista.indexOf(r);
  if (i === -1) return false;
  lista.splice(i, 1);
  if (typeof saveData === 'function') saveData();
  agendaRedesenhar();
  return true;
}

function agendaApagarEventoLocal(id) {
  var cru = String(id).replace(/^l:/, ''), lista = _agEventosLocais();
  var i = lista.findIndex(function (e) { return e && String(e.id) === cru; });
  if (i === -1) return false;
  lista.splice(i, 1);
  if (typeof saveData === 'function') saveData();
  agendaRedesenhar();
  return true;
}

function _agContaDe(id) {
  if (!id || typeof googleContas !== 'function') return null;
  var l = googleContas();
  if (l.length < 2) return null;
  var c = l.find(function (x) { return x.id === id; });
  return c && /^#[0-9a-f]{6}$/i.test(c.cor || '') ? c : null;
}

function agendaItemHTML(it, modo, opcoes) {
  modo = modo || 'lista';
  opcoes = opcoes || {};
  var cls = 'ag-item ag-' + modo + ' ag-' + it.tipo + (it.concluida ? ' feita' : '') +
            (it.origem === 'google' ? ' ag-google' : '');

  var contaG = it.origem === 'google' ? _agContaDe(it.conta) : null;
  var estiloConta = '';
  if (contaG) {
    cls += ' ag-conta';
    estiloConta = ' style="--ag-cor:' + contaG.cor + '"';
  }

  var marca;
  if (it.tipo === 'evento') {
    marca = '<span class="ag-selo" title="Evento' + (it.origem === 'google' ? ' do Google Agenda' : '') +
      (contaG ? ' · ' + _agEsc(contaG.apelido) : '') + '">' + AG_ICONE_CAL + '</span>';
  } else if (modo === 'mini') {
    marca = '<span class="ag-check" aria-hidden="true">' + (it.concluida ? AG_ICONE_CHECK : '') + '</span>';
  } else {
    marca = '<button type="button" class="ag-check" data-ag-acao="tarefa" data-id="' + _agEsc(it.id) + '" ' +
      'role="checkbox" aria-checked="' + (it.concluida ? 'true' : 'false') + '" ' +
      'aria-label="' + (it.concluida ? 'Desmarcar' : 'Concluir') + ': ' + _agEsc(it.titulo) + '" ' +
      'title="' + (it.concluida ? 'Desmarcar' : 'Concluir') + '">' + AG_ICONE_CHECK + '</button>';
  }

  var quando = '';
  if (it.tipo === 'evento') quando = it.diaInteiro ? 'Dia todo' : it.hora + (it.fim && modo === 'lista' ? ' – ' + it.fim : '');
  else if (it.hora && modo !== 'mini') quando = '⏰ ' + it.hora;
  if (opcoes.mostrarData) {
    var dia = it.data ? (+it.data.slice(8, 10)) + ' ' + AG_MESES_CURTOS[+it.data.slice(5, 7) - 1] : 'sem data';
    quando = dia + (quando ? ' · ' + quando : '');
  }

  var h = '<div class="' + cls + '" data-id="' + _agEsc(it.id) + '"' + estiloConta + '>' + marca;
  if (modo === 'mini') {
    h += '<span class="ag-titulo">' + (it.tipo === 'evento' && !it.diaInteiro ? '<b>' + _agEsc(it.hora) + '</b> ' : '') + _agEsc(it.titulo) + '</span>';
  } else {
    h += '<div class="ag-texto">' +
      (quando && modo === 'compacto' ? '<span class="ag-quando">' + _agEsc(quando) + '</span>' : '') +
      '<span class="ag-titulo">' + _agEsc(it.titulo) + '</span>' +
      (modo === 'lista' && it.local ? '<span class="ag-desc">📍 ' + _agEsc(it.local) + '</span>' : '') +
      (modo === 'lista' && it.descricao ? '<span class="ag-desc">' + _agEsc(it.descricao.slice(0, 140)) + '</span>' : '') +
    '</div>';
    if (quando && modo === 'lista') h += '<span class="ag-quando">' + _agEsc(quando) + '</span>';
  }
  if (opcoes.apagar && modo !== 'mini' && (it.tipo === 'tarefa' || it.origem === 'app')) {
    h += '<button type="button" class="ag-apagar" data-ag-acao="apagar" data-id="' + _agEsc(it.id) + '" ' +
      'title="Apagar" aria-label="Apagar: ' + _agEsc(it.titulo) + '">✕</button>';
  }
  return h + '</div>';
}

var _ag = {
  visao: (function () { try { return localStorage.getItem('ag_visao') || 'dia'; } catch (e) { return 'dia'; } })(),
  dia: null,
  calAno: null,
  calMes: null
};
var _agUltimoHoje = null;
if (['dia', 'semana', 'mes'].indexOf(_ag.visao) === -1) _ag.visao = 'dia';

function _agAberta() {
  var v = document.getElementById('agendaView');
  return !!(v && v.style.display !== 'none');
}

function _agSelecionar(iso, mudarCal) {
  _ag.dia = iso;
  if (mudarCal !== false) {
    var d = _agDeIso(iso);
    _ag.calAno = d.getFullYear(); _ag.calMes = d.getMonth();
  }
}

function agendaAbrir() {
  var v = document.getElementById('agendaView');
  if (!v) return;
  if (!_ag.dia) _agSelecionar(_agHoje());
  v.style.display = 'flex';
  _agFecharModais();

  _agGoogleMes = {}; _agGoogleBuscando = {};
  _agRenderTela();
}

function _agSemanaDe(iso) {
  var d = _agDeIso(iso);
  return _agSomaDias(iso, -d.getDay());
}

function _agMesesVisiveis() {
  var ks = {};
  ks[_agChaveMes(_ag.calAno, _ag.calMes)] = true;
  ks[_ag.dia.slice(0, 7)] = true;
  if (_ag.visao === 'semana') {
    var dom = _agSemanaDe(_ag.dia);
    ks[dom.slice(0, 7)] = true; ks[_agSomaDias(dom, 6).slice(0, 7)] = true;
  }
  return Object.keys(ks);
}

function _agRenderTela() {
  if (!_agAberta()) return;
  if (!_ag.dia) _agSelecionar(_agHoje());
  _agGarantirGoogle(_agMesesVisiveis());
  _agRenderCabecalho();
  _agRenderMiniCal();
  _agRenderTarefasMes();
  _agRenderConteudo();
}

function _agRenderCabecalho() {
  document.querySelectorAll('#agendaView .ag-visao').forEach(function (b) {
    var on = b.getAttribute('data-visao') === _ag.visao;
    b.classList.toggle('ativa', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  var el = document.getElementById('agPeriodo');
  if (!el) return;
  var d = _agDeIso(_ag.dia), txt;
  if (_ag.visao === 'dia') {
    txt = (_ag.dia === _agHoje() ? 'Hoje · ' : '') + AG_DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + AG_MESES[d.getMonth()];
  } else if (_ag.visao === 'semana') {
    var ini = _agDeIso(_agSemanaDe(_ag.dia)), fim = _agDeIso(_agSomaDias(_agSemanaDe(_ag.dia), 6));
    txt = ini.getDate() + (ini.getMonth() !== fim.getMonth() ? ' ' + AG_MESES_CURTOS[ini.getMonth()] : '') +
          ' – ' + fim.getDate() + ' ' + AG_MESES_CURTOS[fim.getMonth()] + ' ' + fim.getFullYear();
  } else {
    txt = AG_MESES[d.getMonth()].charAt(0).toUpperCase() + AG_MESES[d.getMonth()].slice(1) + ' de ' + d.getFullYear();
  }
  el.textContent = txt;
}

function _agRenderMiniCal() {
  var el = document.getElementById('agMiniCal');
  if (!el) return;
  var ano = _ag.calAno, mes = _ag.calMes, hoje = _agHoje();
  var primeiro = new Date(ano, mes, 1).getDay(), total = new Date(ano, mes + 1, 0).getDate();
  var nomeMes = AG_MESES[mes].charAt(0).toUpperCase() + AG_MESES[mes].slice(1);

  var h = '<div class="ag-mc-nav">' +
      '<button type="button" class="ag-mc-seta" data-ag-acao="cal-anterior" aria-label="Mês anterior">‹</button>' +
      '<span class="ag-mc-mes">' + nomeMes + ' ' + ano + '</span>' +
      '<button type="button" class="ag-mc-seta" data-ag-acao="cal-proximo" aria-label="Próximo mês">›</button>' +
    '</div><div class="ag-mc-grade">' +
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (x) { return '<span class="ag-mc-sem">' + x + '</span>'; }).join('');
  for (var i = 0; i < primeiro; i++) h += '<span class="ag-mc-vazio"></span>';
  for (var dd = 1; dd <= total; dd++) {
    var iso = ano + '-' + _agPad(mes + 1) + '-' + _agPad(dd);
    var tem = agendaItensDoDia(iso).length > 0;
    h += '<button type="button" class="ag-mc-dia' + (iso === hoje ? ' hoje' : '') + (iso === _ag.dia ? ' selecionado' : '') + '" ' +
      'data-ag-acao="dia" data-dia="' + iso + '" aria-label="' + dd + ' de ' + AG_MESES[mes] + (tem ? ', tem itens' : '') + '"' +
      (iso === _ag.dia ? ' aria-current="date"' : '') + '>' + dd + (tem ? '<span class="ag-mc-ponto"></span>' : '') + '</button>';
  }
  el.innerHTML = h + '</div>';
}

function _agRenderTarefasMes() {
  var tit = document.getElementById('agTarefasMesTitulo');
  var el = document.getElementById('agTarefasMes');
  if (!el) return;
  if (tit) tit.textContent = 'Tarefas de ' + AG_MESES[_ag.calMes];
  var lista = agendaTarefasDoMes(_ag.calAno, _ag.calMes);
  el.innerHTML = lista.length
    ? lista.map(function (it) { return agendaItemHTML(it, 'compacto', { mostrarData: true, apagar: true }); }).join('')
    : '<div class="ag-vazio-peq">Nenhuma tarefa neste mês.</div>';
}

function _agRenderConteudo() {
  var el = document.getElementById('agConteudo');
  if (!el) return;
  el.setAttribute('data-visao', _ag.visao);
  if (_ag.visao === 'semana') el.innerHTML = _agHtmlSemana();
  else if (_ag.visao === 'mes') el.innerHTML = _agHtmlMes();
  else el.innerHTML = _agHtmlDia();
}

function _agHtmlDia() {
  var itens = agendaItensDoDia(_ag.dia);
  if (!itens.length) {
    return '<div class="ag-vazio"><div class="ag-vazio-ico">🗓️</div>Nada marcado neste dia.' +
      '<div class="ag-vazio-sub">Use "+ Evento" ou "+ Tarefa" para adicionar.</div></div>';
  }
  return '<div class="ag-lista-dia">' +
    itens.map(function (it) { return agendaItemHTML(it, 'lista', { apagar: true }); }).join('') + '</div>';
}

function _agHtmlSemana() {
  var dom = _agSemanaDe(_ag.dia), hoje = _agHoje(), h = '<div class="ag-semana">';
  for (var i = 0; i < 7; i++) {
    var iso = _agSomaDias(dom, i), d = _agDeIso(iso), itens = agendaItensDoDia(iso);
    h += '<div class="ag-sem-col' + (iso === hoje ? ' hoje' : '') + (iso === _ag.dia ? ' selecionado' : '') + '">' +
      '<button type="button" class="ag-sem-cab" data-ag-acao="abrir-dia" data-dia="' + iso + '" title="Ver o dia">' +
        '<span class="ag-sem-nome">' + AG_DIAS_CURTOS[i] + '</span>' +
        '<span class="ag-sem-num">' + d.getDate() + '</span>' +
      '</button>' +
      '<div class="ag-sem-itens">' +
        itens.map(function (it) { return agendaItemHTML(it, 'compacto'); }).join('') +
      '</div></div>';
  }
  return h + '</div>';
}

function _agHtmlMes() {
  var d = _agDeIso(_ag.dia), ano = d.getFullYear(), mes = d.getMonth(), hoje = _agHoje();
  var inicio = _agSomaDias(ano + '-' + _agPad(mes + 1) + '-01', -new Date(ano, mes, 1).getDay());
  var total = new Date(ano, mes + 1, 0).getDate();
  var celulas = Math.ceil((new Date(ano, mes, 1).getDay() + total) / 7) * 7;

  var h = '<div class="ag-mes-cab">' +
    AG_DIAS_CURTOS.map(function (x) { return '<span class="ag-mes-sem">' + x + '</span>'; }).join('') +
    '</div><div class="ag-mes" style="grid-template-rows:repeat(' + (celulas / 7) + ',minmax(84px,1fr))">';
  for (var i = 0; i < celulas; i++) {
    var iso = _agSomaDias(inicio, i), di = _agDeIso(iso), itens = agendaItensDoDia(iso);
    var fora = di.getMonth() !== mes;
    h += '<button type="button" class="ag-mes-dia' + (fora ? ' fora' : '') + (iso === hoje ? ' hoje' : '') +
      (iso === _ag.dia ? ' selecionado' : '') + '" data-ag-acao="abrir-dia" data-dia="' + iso + '" ' +
      'aria-label="' + di.getDate() + ' de ' + AG_MESES[di.getMonth()] + ': ' + (itens.length ? itens.length + ' ' + (itens.length > 1 ? 'itens' : 'item') : 'nada marcado') + '">' +
      '<span class="ag-mes-num">' + di.getDate() + '</span>' +
      itens.slice(0, 2).map(function (it) { return agendaItemHTML(it, 'mini'); }).join('') +
      (itens.length > 2 ? '<span class="ag-mais">+' + (itens.length - 2) + ' mais</span>' : '') +
    '</button>';
  }
  return h + '</div>';
}

function _agMudarVisao(v) {
  if (['dia', 'semana', 'mes'].indexOf(v) === -1) return;
  _ag.visao = v;
  try { localStorage.setItem('ag_visao', v); } catch (e) {}
  _agRenderTela();
}

function _agAndar(passo) {
  if (_ag.visao === 'mes') {
    var d = _agDeIso(_ag.dia);
    _agSelecionar(_agIso(new Date(d.getFullYear(), d.getMonth() + passo, 1)));
  } else {
    _agSelecionar(_agSomaDias(_ag.dia, passo * (_ag.visao === 'semana' ? 7 : 1)));
  }
  _agRenderTela();
}

function _agModal(id) { return document.getElementById(id); }
function _agFecharModais() {
  ['agEventoModal', 'agTarefaModal'].forEach(function (id) {
    var m = _agModal(id);
    if (!m) return;
    m.style.display = 'none';
    m.querySelectorAll('input, textarea').forEach(function (c) { c.value = ''; });
  });
}

function _agPreencherContas() {
  var campo = document.getElementById('agEvContaCampo');
  var sel = document.getElementById('agEvConta');
  if (!campo || !sel) return;
  var l = typeof googleContas === 'function' ? googleContas() : [];
  sel.textContent = '';
  l.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c.id;
    o.textContent = c.apelido + (c.padrao ? ' (padrão)' : '');
    if (c.padrao) o.selected = true;
    sel.appendChild(o);
  });
  campo.hidden = l.length < 2;
}

function _agAbrirModal(id, campoData) {
  _agFecharModais();
  var m = _agModal(id);
  if (!m) return;
  if (id === 'agEventoModal') _agPreencherContas();
  m.style.display = 'flex';
  var data = document.getElementById(campoData);
  if (data) data.value = _ag.dia || _agHoje();
  var primeiro = m.querySelector('input');
  if (primeiro) primeiro.focus();
}

function agendaNovoEvento() {
  if (!_agAberta() && typeof openCentralView === 'function') openCentralView('agenda');
  _agAbrirModal('agEventoModal', 'agEvData');
}
function agendaNovaTarefa() {
  if (!_agAberta() && typeof openCentralView === 'function') openCentralView('agenda');
  _agAbrirModal('agTarefaModal', 'agTfData');
}

function _agValor(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }

async function _agSalvarEvento() {
  var titulo = _agValor('agEvTitulo'), data = _agValor('agEvData');
  var inicio = _agValor('agEvInicio'), fim = _agValor('agEvFim'), desc = _agValor('agEvDesc');
  var campoConta = document.getElementById('agEvContaCampo');
  var conta = campoConta && !campoConta.hidden ? _agValor('agEvConta') : '';
  if (!titulo) { var t = document.getElementById('agEvTitulo'); if (t) t.focus(); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { var dt = document.getElementById('agEvData'); if (dt) dt.focus(); return; }
  var dur = 60;
  if (inicio && fim) {
    var min = function (x) { var p = x.split(':'); return (+p[0]) * 60 + (+p[1]); };
    if (min(fim) > min(inicio)) dur = min(fim) - min(inicio);
  }
  _agFecharModais();
  _agSelecionar(data);
  try {

    var r = await agendaCriarEvento({ titulo: titulo, data: data, hora: inicio, duracao: dur, fim: fim, descricao: desc, conta: conta },
      { salvarLocalSeFalhar: true });
    if (r && r.aviso && typeof showToast === 'function') showToast(r.aviso, 'warn');
    else if (r && r.onde === 'app' && typeof showToast === 'function') showToast('Evento salvo!', 'success');
  } catch (e) {
    if (typeof showToast === 'function') showToast('Não consegui criar o evento: ' + (e && e.message || 'erro'), 'error');
  }
  agendaRedesenhar();
}

async function _agSalvarTarefa() {
  var titulo = _agValor('agTfTitulo'), data = _agValor('agTfData'), hora = _agValor('agTfHora');
  if (!titulo) { var t = document.getElementById('agTfTitulo'); if (t) t.focus(); return; }
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) data = '';
  _agFecharModais();
  if (data) _agSelecionar(data);

  await execAction({ acao: 'criar_tarefa', titulo: titulo.slice(0, 200),
    data: data ? data.split('-').reverse().join('/') : '', hora: data ? hora : '', descricao: null },
    { semLoginGoogle: true });
  agendaRedesenhar();
}

function agendaRedesenhar() {
  _agUltimoHoje = _agHoje();
  _agRenderTela();
  agendaRenderCardHoje();
  if (typeof bekaInicioRedesenhar === 'function') bekaInicioRedesenhar();
}

function agendaRenderCardHoje(alvo) {
  var el = alvo && alvo.nodeType ? alvo : document.getElementById('spAgendaSnippet');
  if (!el || typeof bekaCartaoAgenda !== 'function') return;
  var hoje = _agHoje(), itens = agendaItensDoDia(hoje);
  var cartao = bekaCartaoAgenda(hoje, itens, true);

  var fer = (typeof getHolidayToday === 'function') ? getHolidayToday(new Date()) : null;
  if (fer && !itens.some(function (it) { return _agNorm(it.titulo) === _agNorm(fer.nome); })) {
    var selo = document.createElement('div');
    selo.className = 'ag-holiday-badge';
    selo.textContent = fer.emoji + ' ' + fer.nome;
    cartao.insertBefore(selo, cartao.querySelector('.bkp-a-lista'));
  }
  el.textContent = '';
  el.appendChild(cartao);
}

function _agCliqueTela(ev) {
  var alvo = ev.target.closest('[data-ag-acao]');
  var tela = document.getElementById('agendaView');
  if (!alvo || !tela || !tela.contains(alvo)) {

    if (ev.target.classList && ev.target.classList.contains('cv-ev-modal-ov')) _agFecharModais();
    return;
  }
  var acao = alvo.getAttribute('data-ag-acao'), id = alvo.getAttribute('data-id');
  switch (acao) {
    case 'visao':        _agMudarVisao(alvo.getAttribute('data-visao')); break;
    case 'anterior':     _agAndar(-1); break;
    case 'proximo':      _agAndar(1); break;
    case 'hoje':         _agSelecionar(_agHoje()); _agRenderTela(); break;
    case 'cal-anterior': _ag.calMes--; if (_ag.calMes < 0) { _ag.calMes = 11; _ag.calAno--; } _agRenderMiniCal(); _agRenderTarefasMes(); _agGarantirGoogle(_agMesesVisiveis()); break;
    case 'cal-proximo':  _ag.calMes++; if (_ag.calMes > 11) { _ag.calMes = 0; _ag.calAno++; } _agRenderMiniCal(); _agRenderTarefasMes(); _agGarantirGoogle(_agMesesVisiveis()); break;
    case 'dia':          _agSelecionar(alvo.getAttribute('data-dia')); _agRenderTela(); break;
    case 'abrir-dia':    _agSelecionar(alvo.getAttribute('data-dia')); _ag.visao = 'dia';
                         try { localStorage.setItem('ag_visao', 'dia'); } catch (e) {}
                         _agRenderTela(); break;
    case 'tarefa':       ev.stopPropagation(); agendaDefinirTarefa(id, alvo.getAttribute('aria-checked') !== 'true'); break;
    case 'apagar':       ev.stopPropagation();
                         if (/^t:/.test(id)) agendaApagarTarefa(id); else agendaApagarEventoLocal(id);
                         if (typeof showToast === 'function') showToast('Apagado', 'success');
                         break;
    case 'novo-evento':  _agAbrirModal('agEventoModal', 'agEvData'); break;
    case 'nova-tarefa':  _agAbrirModal('agTarefaModal', 'agTfData'); break;
    case 'salvar-evento':  _agSalvarEvento(); break;
    case 'salvar-tarefa':  _agSalvarTarefa(); break;
    case 'cancelar':     _agFecharModais(); break;
    case 'fechar':       if (typeof closeCentralView === 'function') closeCentralView(); break;
  }
}

var _agVoltarAoInicio = false;
function agendaAbrirTela() {
  if (window._bekaCurrentView === 'inicio' && typeof goView === 'function') { _agVoltarAoInicio = true; goView('pessoal'); }
  openCentralView('agenda');
}
function agendaAoFechar() {
  if (!_agVoltarAoInicio) return;
  _agVoltarAoInicio = false;
  if (typeof goView === 'function') goView('inicio');
}

function _agCliqueCardHoje(ev) {
  var card = ev.target.closest('#homeAgendaCard');
  if (!card) return;
  var check = ev.target.closest('[data-ag-acao="tarefa"]');
  if (check) {
    ev.stopPropagation();
    agendaDefinirTarefa(check.getAttribute('data-id'), check.getAttribute('aria-checked') !== 'true');
    return;
  }
  if (typeof openCentralView === 'function') agendaAbrirTela();
}

function _agTeclas(ev) {
  var m = ev.target.closest && ev.target.closest('.cv-ev-modal-ov');
  if (ev.key === 'Escape') {
    var aberto = ['agEventoModal', 'agTarefaModal'].some(function (id) {
      var x = _agModal(id); return x && x.style.display !== 'none';
    });
    if (aberto) { ev.stopPropagation(); _agFecharModais(); }
    return;
  }
  if (ev.key === 'Enter' && m && ev.target.tagName === 'INPUT') {
    ev.preventDefault();
    if (m.id === 'agEventoModal') _agSalvarEvento(); else _agSalvarTarefa();
  }
}

function _agIniciar() {
  var tela = document.getElementById('agendaView');
  if (tela) tela.addEventListener('click', _agCliqueTela);

  document.addEventListener('click', _agCliqueCardHoje);
  document.addEventListener('keydown', _agTeclas, true);

  _agUltimoHoje = _agHoje();
  setInterval(function () { if (_agUltimoHoje !== _agHoje()) agendaRedesenhar(); }, 60 * 1000);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _agIniciar);
else _agIniciar();
