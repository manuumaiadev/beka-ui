




Acoes.permitir('_scForm', '_scSalvarBpm', '_scSalvarKcal', '_scSalvarPressao');

var _scFormAberto = null;
function _scForm(nome) { _scFormAberto = _scFormAberto === nome ? null : nome; _refreshSaude(); }


var _SC_ICONE_CORRIDA = '<svg class="sc-canto" style="color:#fb923c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14.5" cy="4.5" r="2"/><path d="M4 21l3.5-5.5 3-1.5-2-3.5 4-2.5 2.5 3 3.5 1M7.5 15.5L10 20M14 14l-1.5 7"/></svg>';
var _SC_ICONE_GOTA = '<svg class="sc-canto" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5C9 7 5.5 10.5 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.5 15 7 12 2.5z" fill="#ef4444"/></svg>';
var _SC_ICONE_LOTUS = '<svg class="sc-canto" style="color:#a574ff" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20c-3.5-1.5-5-4.5-5-8 2.2.4 4 1.9 5 4 1-2.1 2.8-3.6 5-4 0 3.5-1.5 6.5-5 8z"/><path d="M12 16c-1.2-2.3-1.2-5.7 0-9.5 1.2 3.8 1.2 7.2 0 9.5z"/><path d="M3 11c2.6-.4 4.6.4 5.6 2M21 11c-2.6-.4-4.6.4-5.6 2"/></svg>';


var _SC_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function _scISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function _scSemana() {
  var n = new Date(), r = [];
  for (var i = 0; i < 7; i++) r.push(_scISO(new Date(n.getFullYear(), n.getMonth(), n.getDate() - n.getDay() + i)));
  return r;
}
function _scNum(v, casas) { return String(+(+v).toFixed(casas == null ? 1 : casas)).replace('.', ','); }
function _scHM(horas) {
  var h = Math.floor(horas + 1e-9), m = Math.round((horas - h) * 60);
  if (m === 60) { h++; m = 0; }
  return h + 'h' + (m ? ' ' + String(m).padStart(2, '0') + 'min' : '');
}
function _scMin(min) { min = Math.round(min); return min >= 60 ? Math.floor(min / 60) + 'h' + (min % 60 ? ' ' + String(min % 60).padStart(2, '0') + 'min' : '') : min + 'min'; }
function _scDataBR(iso) { var p = String(iso).split('-'); return p[2] + '/' + p[1]; }
function _scHora() { var d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function _scToast(m, t) { if (typeof showToast === 'function') showToast(m, t || 'success'); }
function _scRender() { if (typeof renderSaude === 'function') renderSaude(); else _refreshSaude(); }


function _scCurva(p) {
  if (p.length < 2) return '';
  var d = 'M' + p[0][0] + ',' + p[0][1];
  for (var i = 0; i < p.length - 1; i++) {
    var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ',' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
      (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ',' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0] + ',' + c[1];
  }
  return d;
}

function _scGrafico(vals, cor, min, max, unidade) {
  var W = 280, H = 96, px = 20, top = 14, base = H - 20, passo = (W - 2 * px) / 6;
  var pts = [];
  vals.forEach(function (v, i) {
    if (v == null) return;
    var k = Math.max(0, Math.min(1, (v - min) / (max - min)));
    pts.push([+(px + i * passo).toFixed(1), +(base - k * (base - top)).toFixed(1), v]);
  });
  var xy = pts.map(function (p) { return [p[0], p[1]]; });
  var linha = _scCurva(xy);
  var area = linha ? linha + ' L' + xy[xy.length - 1][0] + ',' + base + ' L' + xy[0][0] + ',' + base + ' Z' : '';
  var g = '<svg class="sc-graf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="scg' + cor.slice(1) + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cor + '" stop-opacity=".35"/><stop offset="1" stop-color="' + cor + '" stop-opacity="0"/></linearGradient></defs>' +
    (area ? '<path d="' + area + '" fill="url(#scg' + cor.slice(1) + ')"/>' : '') +
    (linha ? '<path d="' + linha + '" fill="none" stroke="' + cor + '" stroke-width="2.4" stroke-linecap="round"/>' : '') +
    pts.map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="' + cor + '" stroke="rgba(0,0,0,.35)"/>' +
        '<text x="' + p[0] + '" y="' + (p[1] - 8) + '" text-anchor="middle" class="sc-graf-v">' + _scNum(p[2]) + (unidade || '') + '</text>';
    }).join('') +
    _SC_DIAS.map(function (n, i) { return '<text x="' + (px + i * passo) + '" y="' + (H - 4) + '" text-anchor="middle" class="sc-graf-d">' + n + '</text>'; }).join('') +
  '</svg>';
  return g;
}
function _scMedia(vals) {
  var ok = vals.filter(function (v) { return v != null; });
  return ok.length ? ok.reduce(function (a, v) { return a + v; }, 0) / ok.length : null;
}
function _scCampo(id, rotulo, tipo, extra) {
  return '<div style="flex:1;min-width:84px"><label class="sp-field-lbl">' + rotulo + '</label>' +
    '<input id="' + id + '" class="sp-field-inp" type="' + (tipo || 'number') + '" ' + (extra || '') + '></div>';
}
function _scBotoes(salvar, fechar, arg) {
  return '<div style="display:flex;gap:6px;margin-top:8px">' +
    '<button class="sp-add-btn" style="flex:1;margin-top:0" data-acao="' + salvar + '">Salvar</button>' +
    '<button class="sp-add-btn" style="width:auto;margin-top:0;background:rgba(255,255,255,0.04);color:var(--muted)" data-acao="' + fechar + '"' + (arg ? ' data-args=\'["' + arg + '"]\'' : '') + '>Cancelar</button></div>';
}
function _scBotaoAbrir(nome, texto) { return '<button class="sp-add-btn sc-btn" data-acao="_scForm" data-args=\'["' + nome + '"]\'>' + texto + '</button>'; }
function _scCard(cls, titulo, direita, corpo) {
  return '<div class="sp-widget sc-card ' + cls + '"><div class="sc-hd"><span class="sc-tit">' + titulo + '</span>' + (direita ? '<span class="sc-pill">' + direita + '</span>' : '') + '</div>' + corpo + '</div>';
}


function _scCardSono() {
  var hist = _loadJson('sono_hist', []), hoje = _medTodayStr(), sem = _scSemana();
  var vals = sem.map(function (d) { var r = d <= hoje ? _sonoDoDia(hist, d) : null; return r && r.horas != null ? +r.horas : null; });
  var media = _scMedia(vals), noite = _sonoDoDia(hist, hoje);
  var agora = new Date();
  var padrao = agora.getHours() < 14 ? _scISO(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1)) : hoje;
  var reg = hist.find(function (s) { return s.data === padrao; });
  var corpo =
    '<svg class="sc-lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="#f6eaa8"/></svg>' +
    (media != null
      ? '<div class="sc-big">' + _scNum(media) + 'h</div><div class="sc-sub">média da semana</div>'
      : '<div class="sc-big sc-vazio">—</div><div class="sc-sub">média da semana</div>') +
    '<div class="sc-sub sc-esta-noite">' + (noite && noite.horas != null
      ? 'Esta noite você dormiu <b>' + _scHM(noite.horas) + '</b> (' + _escHtml(noite.inicio) + '–' + _escHtml(noite.fim) + ')'
      : 'Sem registro desta noite') + '</div>' +
    _scGrafico(vals, '#b69cff', 0, 10, 'h') +
    (_sonoEditing
      ? '<div class="sp-corpo-form"><div style="display:flex;gap:8px;flex-wrap:wrap">' +
          _scCampo('sonoData', 'Noite de', 'date', 'max="' + hoje + '" value="' + padrao + '"') +
          _scCampo('sonoInicio', 'Dormiu às', 'time', 'value="' + (reg ? reg.inicio : '23:00') + '"') +
          _scCampo('sonoFim', 'Acordou às', 'time', 'value="' + (reg ? reg.fim : '07:00') + '"') +
        '</div>' + _scBotoes('_sonoSave', '_sonoToggleEdit') + '</div>'
      : '<button class="sp-add-btn sc-btn" data-acao="_sonoToggleEdit">+ Registrar sono</button>');
  return _scCard('sc-sono', 'Sono', '', corpo);
}



function _treinoMeta() { var m = parseInt(localStorage.getItem('treino_meta'), 10); return m >= 1 && m <= 7 ? m : 0; }

function _treinoSemana(hist) {
  var hoje = _medTodayStr(), r = { dias: [], feitos: 0 };
  _scSemana().forEach(function (d) {
    var e = hist.find(function (x) { return x.date === d; });
    var ok = d <= hoje && !!(e && e.tags && e.tags.length);
    r.dias.push({ data: d, feito: ok, futuro: d > hoje, hoje: d === hoje });
    if (!ok) return;
    r.feitos++;
  });
  return r;
}
function _scCardTreinos(hist) {
  var w = _treinoSemana(hist), meta = _treinoMeta(), hoje = _medTodayStr();
  var C = 2 * Math.PI * 34, off = C * (1 - (meta ? Math.min(1, w.feitos / meta) : 0));
  var eHoje = hist.find(function (x) { return x.date === hoje; }), temHoje = !!(eHoje && eHoje.tags && eHoje.tags.length);
  var corpo =
    '<div class="sc-tr-topo">' +
      '<div class="sc-anel">' +
        '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="sc-anel-fundo"/>' +
        '<circle cx="40" cy="40" r="34" class="sc-anel-valor" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg>' +
        '<span class="sc-anel-txt"><b>' + (meta ? w.feitos + '/' + meta : w.feitos) + '</b><small>' + (meta ? 'meta semanal' : 'defina a meta') + '</small></span></div>' +
      '<div class="sc-tr-dados">' +
        '<div class="sc-stat"><b>' + w.feitos + '</b><small>esta semana</small></div>' +
        '<div class="sc-stat"><b>' + (meta ? Math.max(0, meta - w.feitos) : '—') + '</b><small>faltam</small></div>' +
      '</div></div>' +
    '<div class="sc-bolas">' + w.dias.map(function (d, i) {
      return '<div class="sc-bola-wrap' + (d.futuro ? '' : ' ex-dot-click') + '"' + (d.futuro ? '' : Acoes.html('_exOpen', [String(d.data)])) + '>' +
        '<span class="sc-bola' + (d.feito ? ' on' : '') + (d.hoje ? ' hoje' : '') + '">' + (d.feito ? '✓' : '') + '</span>' +
        '<small>' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][i] + '</small></div>';
    }).join('') + '</div>' +
    (_exEditDate
      ? _exFormHTML(hist)
      : '<button class="sp-add-btn sc-btn"' + Acoes.html('_exOpen', [String(hoje)]) + '>' + (temHoje ? '✏ Editar exercício de hoje' : '+ Registrar exercício de hoje') + '</button>') +
    _exHistoryHTML(hist);
  return '<div class="sp-widget sc-card sc-treinos' + (_exEditDate ? ' ex-open' : '') + '"><div class="sc-hd"><span class="sc-tit">Exercícios</span></div>' + _SC_ICONE_CORRIDA + corpo + '</div>';
}



function _saudeDisposicao() {
  var c = _cicloCalc();
  if (!c || c.estimado) return null;
  if (c.tipo === 'menstruacao' || c.tipo === 'atraso') return { score: 0.4, nivel: 'mais baixa', cor: '#e05b8a', motivo: 'menstruação' };
  if (c.tipo === 'folicular') return { score: 0.85, nivel: 'em alta', cor: '#22CC44', motivo: 'fase folicular' };
  if (c.tipo === 'fertil' || c.tipo === 'ovulacao') return { score: 1.0, nivel: 'no pico', cor: '#22CC44', motivo: c.tipo === 'ovulacao' ? 'ovulação' : 'período fértil' };
  return c.dia <= c.ciclo - 5 ? { score: 0.65, nivel: 'moderada', cor: '#eab308', motivo: 'fase lútea' } : { score: 0.4, nivel: 'mais baixa', cor: '#f97316', motivo: 'pré-menstrual' };
}
function _scCardCiclo() {
  var c = _cicloCalc(), md = _loadJson('mens_data', null);
  var COR = { menstruacao: '#e05b8a', fertil: '#18c98a', ovulacao: '#f59e0b', folicular: 'rgba(255,255,255,.14)', lutea: 'rgba(255,255,255,.14)' };
  var n = c ? c.ciclo : 28, dur = c ? c.dur : 5, R = 104, r = 70, cx = 110, cy = 110, gap = 1.4, seg = '', txt = '';
  function pt(raio, ang) { var a = (ang - 90) * Math.PI / 180; return [(cx + raio * Math.cos(a)).toFixed(2), (cy + raio * Math.sin(a)).toFixed(2)]; }

  var ini = null;
  if (c) { var p = c.last.split('-'); ini = new Date(+p[0], +p[1] - 1, +p[2] + (c.estimado ? Math.floor(c.diff / c.ciclo) * c.ciclo : 0)); }
  var datas = {};
  for (var i = 0; i < n; i++) {
    var a0 = i * 360 / n + gap / 2, a1 = (i + 1) * 360 / n - gap / 2, tipo = cicloTipoDoDia(i + 1, n, dur);
    seg += '<path d="M' + pt(R, a0).join(',') + ' A' + R + ',' + R + ' 0 0 1 ' + pt(R, a1).join(',') + ' L' + pt(r, a1).join(',') + ' A' + r + ',' + r + ' 0 0 0 ' + pt(r, a0).join(',') + ' Z" fill="' + COR[tipo] + '"/>';
    var d = ini ? new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i) : null;
    if (d) (datas[tipo] = datas[tipo] || []).push(d);
    var hoje = c && !c.estimado && i + 1 === Math.min(c.dia, n), m = pt((R + r) / 2, (i + 0.5) * 360 / n);
    if (hoje) txt += '<circle cx="' + m[0] + '" cy="' + m[1] + '" r="9.5" fill="#fff"/>';
    txt += '<text x="' + m[0] + '" y="' + m[1] + '" text-anchor="middle" dominant-baseline="central" font-size="9" font-weight="700" fill="' + (hoje ? '#222' : tipo === 'folicular' || tipo === 'lutea' ? 'rgba(255,255,255,.7)' : '#fff') + '">' + (d ? d.getDate() : i + 1) + '</text>';
  }
  var f = function (d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  var faixa = function (t) { var l = datas[t]; return l ? (l.length > 1 ? f(l[0]) + ' a ' + f(l[l.length - 1]) : f(l[0])) : ''; };
  var proximo = !c ? '' : c.atraso ? c.atraso + ' dia' + (c.atraso > 1 ? 's' : '') + ' de atraso' : c.faltam === 1 ? 'próximo período amanhã' : 'próximo período em ' + c.faltam + ' dias';
  var hojeISO = _medTodayStr(), disp = _saudeDisposicao();
  var corpo =
    '<div class="sc-ciclo-roda"><svg viewBox="0 0 220 220" aria-hidden="true">' + seg + txt + '</svg>' +
      '<div class="sc-ciclo-centro">' + (c ? '<b style="color:' + c.cor + '">' + c.fase + '</b><span>Dia ' + c.dia + '/' + c.ciclo + '</span>' : '<span>sem registro</span>') + '</div></div>' +
    (c ? '<div class="sc-sub" style="text-align:center">' + proximo + (c.estimado ? ' · estimativa' : '') + '</div>'
       : '<div class="sc-sub" style="text-align:center">Registre o início do último período para ver a roda.</div>') +
    (disp ? '<div class="ms-disp"><div class="ms-disp-top"><span>⚡ Disposição de hoje tende a estar <b style="color:' + disp.cor + '">' + disp.nivel + '</b></span><span class="ms-disp-pct">' + Math.round(disp.score * 100) + '%</span></div>' +
      '<div class="ms-disp-bar"><div style="width:' + Math.round(disp.score * 100) + '%;background:' + disp.cor + '"></div></div><div class="ms-disp-sub">Pela fase do ciclo (' + disp.motivo + ')</div></div>' : '') +
    '<div class="sc-legenda">' +
      '<span><i style="background:' + COR.menstruacao + '"></i>menstruação' + (faixa('menstruacao') ? ' · ' + faixa('menstruacao') : '') + '</span>' +
      '<span><i style="background:' + COR.fertil + '"></i>período fértil' + (faixa('fertil') ? ' · ' + faixa('fertil') : '') + '</span>' +
      '<span><i style="background:' + COR.ovulacao + '"></i>ovulação' + (faixa('ovulacao') ? ' · ' + faixa('ovulacao') : '') + '</span></div>' +
    (c ? '<div class="sc-sub" style="text-align:center;opacity:.6">início registrado: ' + _scDataBR(c.last) + '</div>' : '') +
    (_cicloEditing
      ? '<div class="sp-corpo-form"><div style="display:flex;gap:8px;flex-wrap:wrap">' +
          _scCampo('cicloInicio', 'Início do período', 'date', 'max="' + hojeISO + '" value="' + hojeISO + '"') +
          _scCampo('cicloDuracao', 'Ciclo (dias)', 'number', 'min="20" max="45" value="' + (md && md.ciclo || 28) + '"') +
          _scCampo('cicloMenstr', 'Menstruação (dias)', 'number', 'min="1" max="10" value="' + (md && md.dur || 5) + '"') +
        '</div>' + _scBotoes('_cicloSave', '_cicloToggleEdit') + '</div>'
      : '<button class="sp-add-btn sc-btn" data-acao="_cicloToggleEdit">Registrar período</button>');
  return _scCard('sc-ciclo', 'Ciclo', '', _SC_ICONE_GOTA + corpo);
}


function _batimentoRegistrar(data, bpm, hora) {
  var h = _loadJson('batimentos_hist', []);
  var reg = { date: data, hora: hora || _scHora(), bpm: Math.round(bpm) };
  h.push(reg);
  _saveJson('batimentos_hist', h.slice(-500));
  return reg;
}
function _scSalvarBpm() {
  var v = parseInt((document.getElementById('scBpm') || {}).value, 10);
  if (!(v >= 30 && v <= 220)) { _scToast('Batimentos entre 30 e 220', 'warn'); return; }
  _batimentoRegistrar(_medTodayStr(), v);
  _scFormAberto = null; _scRender(); _scToast('Batimentos registrados: ' + v + ' bpm ✓');
}
function _scCardBatimentos() {
  var h = _loadJson('batimentos_hist', []), hoje = _medTodayStr(), sem = _scSemana();
  var vals = sem.map(function (d) {
    var dia = h.filter(function (x) { return x.date === d; });
    return dia.length && d <= hoje ? Math.round(_scMedia(dia.map(function (x) { return x.bpm; }))) : null;
  });
  var ult = h.slice().sort(function (a, b) { return (a.date + (a.hora || '')) < (b.date + (b.hora || '')) ? -1 : 1; }).pop();
  var faixa = !ult ? '' : ult.bpm < 60 ? 'abaixo de 60' : ult.bpm <= 100 ? 'faixa normal em repouso' : 'acima de 100';
  var corpo =
    (ult ? '<div class="sc-big">' + ult.bpm + '<small>bpm</small></div><div class="sc-sub">' + (ult.date === hoje ? 'hoje' : _scDataBR(ult.date)) + ' às ' + _escHtml(ult.hora || '') + ' · ' + faixa + '</div>'
         : '<div class="sc-big sc-vazio">—</div><div class="sc-sub">nenhum registro ainda</div>') +
    _scGrafico(vals, '#ff6b81', 40, 140) +
    (_scFormAberto === 'batimentos'
      ? '<div class="sp-corpo-form"><div style="display:flex;gap:8px">' + _scCampo('scBpm', 'Batimentos por minuto', 'number', 'min="30" max="220" placeholder="72"') + '</div>' + _scBotoes('_scSalvarBpm', '_scForm', 'batimentos') + '</div>'
      : _scBotaoAbrir('batimentos', '+ Registrar batimentos'));
  var m = _scMedia(vals);
  return _scCard('sc-bpm', 'Batimentos', m != null ? 'média ' + Math.round(m) + ' bpm' : '', corpo);
}


function _caloriasMeta() { var m = parseInt(localStorage.getItem('calorias_meta'), 10); return m > 0 ? m : 500; }
function _caloriasRegistrar(data, kcal, nota) {
  var h = _loadJson('calorias_hist', []);
  var reg = { date: data, kcal: Math.round(kcal), nota: nota || '' };
  h.push(reg);
  _saveJson('calorias_hist', h.slice(-1000));
  return reg;
}

function _caloriasDoDia(dia) {
  var t = _loadJson('calorias_hist', []).filter(function (x) { return x.date === dia; }).reduce(function (a, x) { return a + (+x.kcal); }, 0);
  return { total: Math.round(t) };
}
function _scSalvarKcal() {
  var v = parseInt((document.getElementById('scKcal') || {}).value, 10);
  if (!(v >= 1 && v <= 10000)) { _scToast('Informe as calorias (1 a 10000)', 'warn'); return; }
  _caloriasRegistrar(_medTodayStr(), v, ((document.getElementById('scKcalNota') || {}).value || '').trim().slice(0, 120));
  _scFormAberto = null; _scRender(); _scToast('Calorias registradas: +' + v + ' kcal ✓');
}
function _scCardCalorias() {
  var hoje = _medTodayStr(), meta = _caloriasMeta(), d = _caloriasDoDia(hoje);
  var sem = _scSemana().map(function (x) { return { d: x, k: x <= hoje ? _caloriasDoDia(x).total : 0 }; });
  var max = Math.max(meta, Math.max.apply(null, sem.map(function (x) { return x.k; })));
  var barras = '<div class="sc-barras">' + sem.map(function (x, i) {
    return '<div class="sc-barra-wrap"><div class="sc-barra' + (x.d === hoje ? ' hoje' : '') + '" style="height:' + Math.max(3, Math.round(x.k / max * 100)) + '%"></div><small>' + _SC_DIAS[i][0] + '</small></div>';
  }).join('') + '</div>';
  var corpo =
    '<div class="sc-big">' + d.total + '<small>kcal</small></div>' +
    '<div class="sc-sub">de ' + meta + ' kcal hoje</div>' +
    '<div class="sc-prog"><div style="width:' + Math.min(100, Math.round(d.total / meta * 100)) + '%"></div></div>' + barras +
    (_scFormAberto === 'calorias'
      ? '<div class="sp-corpo-form"><div style="display:flex;gap:8px;flex-wrap:wrap">' + _scCampo('scKcal', 'Calorias (kcal)', 'number', 'min="1" max="10000" placeholder="250"') + _scCampo('scKcalNota', 'O que foi (opcional)', 'text', 'maxlength="120"') + '</div>' + _scBotoes('_scSalvarKcal', '_scForm', 'calorias') + '</div>'
      : _scBotaoAbrir('calorias', '+ Registrar calorias'));
  return _scCard('sc-kcal', 'Calorias', Math.round(d.total / meta * 100) + '% da meta', corpo);
}


function _pressaoRegistrar(data, sis, dia, hora) {
  var h = _loadJson('pressao_hist', []);
  var reg = { date: data, hora: hora || _scHora(), sis: Math.round(sis), dia: Math.round(dia) };
  h.push(reg);
  _saveJson('pressao_hist', h.slice(-500));
  return reg;
}
function _pressaoClasse(sis, dia) {
  if (sis >= 140 || dia >= 90) return { nome: 'alta', cor: '#ef4444' };
  if (sis >= 120 || dia >= 80) return { nome: 'um pouco elevada', cor: '#f59e0b' };
  return { nome: 'normal', cor: '#18c98a' };
}
function _scSalvarPressao() {
  var s = parseInt((document.getElementById('scSis') || {}).value, 10), d = parseInt((document.getElementById('scDia') || {}).value, 10);
  if (!(s >= 60 && s <= 260 && d >= 30 && d <= 160 && s > d)) { _scToast('Confira os valores (ex.: 120 e 80)', 'warn'); return; }
  _pressaoRegistrar(_medTodayStr(), s, d);
  _scFormAberto = null; _scRender(); _scToast('Pressão registrada: ' + s + '/' + d + ' ✓');
}
function _scCardPressao() {
  var h = _loadJson('pressao_hist', []).slice().sort(function (a, b) { return (a.date + (a.hora || '')) < (b.date + (b.hora || '')) ? -1 : 1; });
  var ult = h[h.length - 1], hoje = _medTodayStr(), cl = ult ? _pressaoClasse(ult.sis, ult.dia) : null;
  var corpo =
    (ult ? '<div class="sc-big" style="color:' + cl.cor + '">' + ult.sis + '/' + ult.dia + '<small>mmHg</small></div><div class="sc-sub">' + (ult.date === hoje ? 'hoje' : _scDataBR(ult.date)) + ' às ' + _escHtml(ult.hora || '') + ' · ' + cl.nome + '</div>'
         : '<div class="sc-big sc-vazio">—</div><div class="sc-sub">nenhum registro ainda</div>') +
    '<div class="sc-lista">' + h.slice(-5).reverse().map(function (x) {
      var c = _pressaoClasse(x.sis, x.dia);
      return '<div class="sc-lista-linha"><span>' + (x.date === hoje ? 'Hoje' : _scDataBR(x.date)) + ' · ' + _escHtml(x.hora || '') + '</span><b style="color:' + c.cor + '">' + x.sis + '/' + x.dia + '</b></div>';
    }).join('') + '</div>' +
    (_scFormAberto === 'pressao'
      ? '<div class="sp-corpo-form"><div style="display:flex;gap:8px">' + _scCampo('scSis', 'Máxima (sistólica)', 'number', 'min="60" max="260" placeholder="120"') + _scCampo('scDia', 'Mínima (diastólica)', 'number', 'min="30" max="160" placeholder="80"') + '</div>' + _scBotoes('_scSalvarPressao', '_scForm', 'pressao') + '</div>'
      : _scBotaoAbrir('pressao', '+ Registrar pressão'));
  return _scCard('sc-pressao', 'Pressão', cl ? cl.nome : '', corpo);
}


function _scCardMeditacao() {
  var hist = _medLoadHist(), hoje = _medTodayStr(), sem = _scSemana();
  var porDia = sem.map(function (d) { var r = hist.find(function (x) { return x.data === d; }); return d <= hoje && r ? r.minutos : 0; });
  var semMin = porDia.reduce(function (a, v) { return a + v; }, 0), hojeMin = porDia[sem.indexOf(hoje)] || 0;
  var seq = 0, n = new Date();
  for (var i = 0; i < 365; i++) {
    var ds = _scISO(new Date(n.getFullYear(), n.getMonth(), n.getDate() - i)), r = hist.find(function (x) { return x.data === ds; });
    if (r && r.minutos > 0) seq++; else if (i > 0) break;
  }
  var max = Math.max(20, Math.max.apply(null, porDia));
  var circ = 2 * Math.PI * 38, off = _medQuickMin > 0 ? circ * (1 - Math.min(1, _medTimerSec / (_medQuickMin * 60))) : circ;
  var tStr = String(Math.floor(_medTimerSec / 60)).padStart(2, '0') + ':' + String(_medTimerSec % 60).padStart(2, '0');
  var timer = (_medShowTimer || _medTimerRunning)
    ? '<div class="med-timer-wrap"><div class="med-ring-wrap"><svg viewBox="0 0 100 100" class="med-svg">' +
        '<circle cx="50" cy="50" r="38" stroke="rgba(136,51,238,0.15)" stroke-width="5" fill="none"/>' +
        '<circle cx="50" cy="50" r="38" id="medArc" stroke="#a574ff" stroke-width="5" fill="none" stroke-dasharray="' + circ + '" stroke-dashoffset="' + off + '" stroke-linecap="round" transform="rotate(-90 50 50)"/></svg>' +
        '<div class="med-time-overlay" id="medTime">' + tStr + '</div></div>' +
        '<div class="med-ctrl"><button id="medStartBtn" class="med-btn med-btn-main"' + Acoes.html('_medStart', [0]) + '>' + (_medTimerRunning ? '⏸ Pausar' : (_medTimerSec > 0 ? '▶ Continuar' : '▶ Iniciar')) + '</button>' +
        (_medTimerSec > 0 ? '<button class="med-btn med-btn-stop" data-acao="_medStop">⏹ Salvar</button>' : '') + '</div></div>' +
      '<div class="med-quick-row">' + [5, 10, 15, 20, 30].map(function (m) {
        return '<button class="med-quick-btn' + (_medQuickMin === m && _medTimerRunning ? ' med-quick-active' : '') + '"' + Acoes.html('_medQuickStart', [Number(m)]) + '>' + m + 'min</button>';
      }).join('') + '</div>' : '';
  var corpo =
    '<div class="sc-big">' + hojeMin + '<small>min hoje</small></div><div class="sc-sub">' + semMin + ' min esta semana · ' + seq + ' dia' + (seq === 1 ? '' : 's') + ' seguido' + (seq === 1 ? '' : 's') + '</div>' +
    '<div class="sc-barras">' + porDia.map(function (m, i) {
      return '<div class="sc-barra-wrap"><div class="sc-barra' + (sem[i] === hoje ? ' hoje' : '') + '" style="height:' + Math.max(3, Math.round(m / max * 100)) + '%"></div><small>' + _SC_DIAS[i][0] + '</small></div>';
    }).join('') + '</div>' +
    '<div class="med-log-row"><span class="med-log-lbl">Meditei por</span><input id="medManualMin" class="med-log-inp" type="number" min="1" max="240" placeholder="0"><span class="med-log-lbl">min</span><button class="med-log-btn" data-acao="_medLogManual">Registrar</button></div>' +
    '<button class="med-timer-toggle" data-acao="_medToggleTimer">' + ((_medShowTimer || _medTimerRunning) ? '▲ Ocultar cronômetro' : '⏱ Usar cronômetro') + '</button>' + timer;
  return _scCard('sc-med', 'Meditação', '', _SC_ICONE_LOTUS + corpo);
}


function _saudeCardsNovos(treinoHist) {
  return { sono: _scCardSono(), exercicios: _scCardTreinos(treinoHist), ciclo: _scCardCiclo(), batimentos: _scCardBatimentos(),
           calorias: _scCardCalorias(), pressao: _scCardPressao(), meditacao: _scCardMeditacao() };
}
