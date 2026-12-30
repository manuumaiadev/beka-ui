
Acoes.permitir(
  'registrarFimCiclo', 'registrarMenstruacao', 'registrarSono', 'registrarPeso',
  '_openHidratMetaEdit', '_resetHidrat', '_addHidrat', '_addHidratCustom',
  '_toggleTreinoTag', '_removeTreinoTag', '_promptAddTreinoTag', '_setTreinoIntensidade',
  '_registrarTreinoRetro', '_verHistoricoAcad', '_editAcadNota', '_trRetroInt', '_trRetroTag'
);
Acoes.registrar({

  salvarNotaAcademia: function () { _saveAcadNota(document.getElementById('acad-nota-ta').value); },

  salvarMetaHidratacao: function () { _saveHidratMeta(document.getElementById('hidrat-meta-inp').value); },

  fecharModalDoBotao: function (el) { el.closest('div').parentElement.parentElement.remove(); },

  adicionarTipoTreino: function (el) {
    _addTreinoTag(document.getElementById('_addTagInput').value);
    el.closest('div').parentElement.parentElement.remove();
  }
});

function _dpLoadScript(src, id, globalName, cb) {
  if (window[globalName]) { cb(); return; }
  if (document.getElementById(id)) {
    var t = setInterval(function() {
      if (window[globalName]) { clearInterval(t); cb(); }
    }, 60);
    return;
  }
  var s = document.createElement('script');
  s.id = id; s.src = src;
  s.onload = function() { cb(); };
  document.head.appendChild(s);
}

var _BEKA_DIR = (function() {
  try {
    var dir = window.bekaArquivos.raiz;
    if (!dir) return null;
    window.bekaArquivos.fs.mkdirSync(dir, { recursive: true });
    return dir;
  } catch(e) { return null; }
})();

function _saveJson(key, value) {
  try {
    if (_BEKA_DIR) {
      bekaArquivos.fs.writeFileSync(
        bekaArquivos.path.join(_BEKA_DIR, key + '.json'),
        JSON.stringify(value), 'utf8'
      );
    }
  } catch(e) {}
  try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) {}
}

function _sonoDoDia(hist, dia) {
  var d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() - 1);
  var noite = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return (hist || []).find(function (s) { return s.data === noite; });
}
function _loadJson(key, fallback) {
  var fileData = null, lsData = null;
  try {
    if (_BEKA_DIR) {
      var file = bekaArquivos.path.join(_BEKA_DIR, key + '.json');
      var fs = bekaArquivos.fs;
      if (fs.existsSync(file)) fileData = JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch(e) {}
  try {
    var raw = localStorage.getItem(key);
    if (raw !== null) lsData = JSON.parse(raw);
  } catch(e) {}

  if (Array.isArray(fileData) && Array.isArray(lsData)) {
    var map = {}, i, keyless = false, hasDated = false;
    var _key = function(it) { return it && (it.date || it.data); };
    for (i = 0; i < fileData.length; i++) {
      var k1 = _key(fileData[i]);
      if (k1) { map[k1] = fileData[i]; hasDated = true; } else keyless = true;
    }
    for (i = 0; i < lsData.length; i++) {
      var k2 = _key(lsData[i]);
      if (k2) { map[k2] = lsData[i]; hasDated = true; } else keyless = true;
    }
    if (hasDated && !keyless) return Object.keys(map).map(function(k) { return map[k]; });

    return fileData;
  }
  if (lsData !== null) return lsData;
  if (fileData !== null) return fileData;
  return fallback !== undefined ? fallback : null;
}

var BEKA_DHN_ARQUIVOS = ['diario_notas', 'humor_hist'];
var BEKA_DHN_CHAVES   = ['diario_notas', 'humor_hist', 'mood_hist', 'bs_mood', 'bs_scratch'];

function _bekaBackupDiarioHumorNotas() {
  if (!_BEKA_DIR) return null;
  var fs = bekaArquivos.fs, path = bekaArquivos.path;
  function lerArq(k) {
    try {
      var f = path.join(_BEKA_DIR, k + '.json');
      return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : undefined;
    } catch (e) { return { erro_leitura: String(e && e.message || e) }; }
  }
  function lerLS(k) {
    var raw = localStorage.getItem(k);
    if (raw === null) return undefined;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  }
  var arquivos = {}, chaves = {}, achou = false;
  BEKA_DHN_ARQUIVOS.forEach(function (k) { var v = lerArq(k); if (v !== undefined) { arquivos[k] = v; achou = true; } });
  BEKA_DHN_CHAVES.forEach(function (k) { var v = lerLS(k); if (v !== undefined) { chaves[k] = v; achou = true; } });
  if (!achou) return null;

  function dias(lista, campo) { return Array.isArray(lista) ? lista.map(function (x) { return x && x[campo]; }).filter(Boolean) : []; }
  function unicos(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  var diario = unicos(dias(arquivos.diario_notas, 'data').concat(dias(chaves.diario_notas, 'data')));
  var humor  = unicos(dias(arquivos.humor_hist, 'date').concat(dias(chaves.humor_hist, 'date')));
  var humorAntigo = Array.isArray(chaves.mood_hist) ? chaves.mood_hist.length : 0;
  var notas  = typeof chaves.bs_scratch === 'string' ? chaves.bs_scratch.trim() : '';

  var agora = new Date();
  var dia = agora.getFullYear() + '-' + String(agora.getMonth() + 1).padStart(2, '0') + '-' + String(agora.getDate()).padStart(2, '0');
  var nome = 'backup-diario-humor-notas-' + dia + '.json';
  if (fs.existsSync(path.join(_BEKA_DIR, nome))) {
    nome = 'backup-diario-humor-notas-' + dia + '-' + String(agora.getHours()).padStart(2, '0') + String(agora.getMinutes()).padStart(2, '0') + String(agora.getSeconds()).padStart(2, '0') + '.json';
  }
  var destino = path.join(_BEKA_DIR, nome);
  var backup = {
    criado_em: agora.toISOString(),
    motivo: 'Diário, Humor e Notas Rápidas foram removidos do app. Este arquivo guarda tudo o que existia dessas áreas.',
    contagem: {
      diario_dias: diario.length,
      humor_dias: humor.length,
      humor_registros_antigos: humorAntigo,
      humor_atual: chaves.bs_mood != null ? 1 : 0,
      notas_rapidas_caracteres: notas.length
    },
    arquivos: arquivos,
    localStorage: chaves
  };
  var texto = JSON.stringify(backup, null, 2);
  try {
    fs.writeFileSync(destino, texto, 'utf8');
    if (fs.readFileSync(destino, 'utf8') !== texto) return null;
  } catch (e) { console.error('[Beka] backup do diário/humor/notas falhou:', e); return null; }

  BEKA_DHN_ARQUIVOS.forEach(function (k) {
    try { var f = path.join(_BEKA_DIR, k + '.json'); if (fs.existsSync(f)) fs.unlinkSync(f); } catch (e) {}
  });
  BEKA_DHN_CHAVES.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  console.info('[Beka] Diário, Humor e Notas Rápidas: backup em ' + destino, backup.contagem);
  return { caminho: destino, contagem: backup.contagem };
}
window._bekaBackupDHN = _bekaBackupDiarioHumorNotas();
if (window._bekaBackupDHN) {
  setTimeout(function () {
    if (typeof showToast === 'function') showToast('Backup do Diário, Humor e Notas salvo na pasta de dados', 'success');
  }, 4000);
}

function _editAcadNota() {
  var wrap = document.querySelector('.peso-acad-card .nota-view-wrap');
  if (!wrap) return;
  var text = wrap.querySelector('.nota-view-text').innerText;
  wrap.outerHTML = '<div class="humor-nota-wrap">'
    + '<textarea id="acad-nota-ta" class="humor-nota-input">' + text + '</textarea>'
    + '<button class="acad-nota-save" data-acao="salvarNotaAcademia">Salvar</button>'
    + '</div>';
  var ta = document.getElementById('acad-nota-ta');
  if (ta) { ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; }
}

function renderSaude() {
  var el = document.getElementById('vw-saude');
  if (!el) return;

  var now        = new Date();
  var hojeInicio = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var diasAbrev  = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

  var mensData = _loadJson('mens_data', null);
  var mensHTML = '';
  if (mensData && mensData.last) {
    var ciclo    = mensData.ciclo || 28;
    var duracao  = mensData.dur   || 5;
    var ultimo   = new Date(mensData.last + 'T00:00:00');
    var _cc      = cicloCalcular(mensData) || { diff: 0, dia: 1, faltam: ciclo, atraso: 0 };
    var diffDias = _cc.diff;
    var diaAtual = _cc.dia;
    var faltam   = _cc.faltam;
    var atrasada = !!_cc.atraso;
    var ovulacao = ciclo - 14;

    var fimNesteCiclo = false;
    var fimLabel = '';
    if (mensData.fim) {
      var fimDate = new Date(mensData.fim + 'T12:00:00');
      var fimDiff = Math.floor((fimDate - ultimo) / 86400000);
      if (fimDiff >= 0 && fimDiff < ciclo) {
        fimNesteCiclo = true;
        var fimDur = fimDiff + 1;
        fimLabel = fimDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' (' + fimDur + ' dias)';
      }
    }

    var fase, faseCor, faseDesc;
    if (!fimNesteCiclo && diaAtual <= duracao)  { fase = 'Menstruação';    faseCor = '#e05b8a'; faseDesc = 'dia ' + diaAtual + ' de ' + duracao; }
    else if (fimNesteCiclo && diaAtual <= duracao + 3) { fase = 'Período encerrado'; faseCor = '#e05b8a'; faseDesc = 'duração: ' + fimLabel; }
    else if (diaAtual < ovulacao - 2)  { fase = 'Fase folicular'; faseCor = '#1ca8ff'; faseDesc = 'preparando ovulação'; }
    else if (diaAtual <= ovulacao + 2) { fase = 'Janela fértil';  faseCor = '#18c98a'; faseDesc = 'alta fertilidade'; }
    else                               { fase = 'Fase lútea';     faseCor = '#a855f7'; faseDesc = 'pré-menstrual'; }

    var proximaLabel = atrasada
      ? '<span style="color:#e05b8a;font-weight:600">' + (diffDias - ciclo) + ' dias atrasada</span>'
      : faltam === 1 ? '<span style="color:#e05b8a">amanhã</span>'
      : '<span>' + faltam + ' dias</span>';
    var progPct = Math.min(100, Math.round((diffDias % ciclo) / ciclo * 100));

    var mostrarFinalizar = !fimNesteCiclo && diffDias < Math.ceil(ciclo / 2);

    mensHTML = '<div class="mens-card">'
      + '<div class="section-head"><span class="section-title">Ciclo menstrual</span>'
      + '<div style="display:flex;gap:6px;align-items:center">'
      + (mostrarFinalizar
          ? '<button class="rotina-check-btn" style="background:rgba(224,91,138,.08);color:#e05b8a;border-color:rgba(224,91,138,.2)" data-acao="registrarFimCiclo">✓ finalizar período</button>'
          : '')
      + '<button class="rotina-check-btn" style="background:rgba(224,91,138,.12);color:#e05b8a;border-color:rgba(224,91,138,.25)" data-acao="registrarMenstruacao">+ periodo</button>'
      + '</div></div>'
      + '<div class="mens-body">'
      + '<div class="mens-fase" style="--fase-cor:' + faseCor + '"><div class="mens-fase-nome">' + fase + '</div><div class="mens-fase-desc">' + faseDesc + '</div></div>'
      + '<div class="mens-info">'
      + '<div class="mens-info-row"><span class="mens-label">Próximo período</span><span class="mens-val">' + proximaLabel + '</span></div>'
      + '<div class="mens-info-row"><span class="mens-label">Dia do ciclo</span><span class="mens-val">' + diaAtual + ' / ' + ciclo + '</span></div>'
      + '</div></div>'
      + '<div class="mens-track"><div class="mens-fill" style="width:' + progPct + '%;background:' + faseCor + '"></div>'
      + (!fimNesteCiclo && diaAtual <= duracao ? '<div class="mens-marker" style="left:0%"></div>' : '')
      + '<div class="mens-marker ovul" style="left:' + Math.round((ovulacao-1)/ciclo*100) + '%"></div></div>'
      + '<div class="mens-track-labels"><span>Menstr.</span><span>Ovulação</span><span>Próximo</span></div>'
      + '</div>';
  } else {
    mensHTML = '<div class="mens-card">'
      + '<div class="section-head"><span class="section-title">Ciclo menstrual</span></div>'
      + '<div style="font-size:11px;color:var(--muted);padding:8px 0">Registre seu ultimo periodo para acompanhar o ciclo.</div>'
      + '<button class="rotina-check-btn" style="background:rgba(224,91,138,.12);color:#e05b8a;border-color:rgba(224,91,138,.25);margin-top:4px" data-acao="registrarMenstruacao">+ registrar periodo</button>'
      + '</div>';
  }

  var sonoHist   = _loadJson('sono_hist', []);
  var sonoSemana = [], sonoDayLabels = [];
  for (var si = 6; si >= 0; si--) {
    var sd    = new Date(hojeInicio); sd.setDate(sd.getDate() - si);
    var sdStr = sd.getFullYear() + '-' + String(sd.getMonth()+1).padStart(2,'0') + '-' + String(sd.getDate()).padStart(2,'0');
    var reg   = _sonoDoDia(sonoHist, sdStr);
    sonoSemana.push(reg ? reg.horas : null);
    sonoDayLabels.push(diasAbrev[sd.getDay()]);
  }
  var sonoValidos = sonoSemana.filter(function(v) { return v !== null; });
  var sonoMedia   = sonoValidos.length ? (sonoValidos.reduce(function(a,v){return a+v;},0)/sonoValidos.length).toFixed(1) : null;

  var sonoNoitePassada = sonoSemana[6];
  var sonoHTML    = '<div class="sono-card">'
    + '<div class="section-head"><span class="section-title">Sono</span>'
    + '<div style="display:flex;align-items:center;gap:8px">'
    + (sonoMedia ? '<span style="font-size:11px;color:var(--muted)">media ' + sonoMedia + 'h</span>' : '')
    + '<button class="rotina-check-btn" style="background:rgba(236,72,153,.12);color:#ec4899;border-color:rgba(236,72,153,.25)" data-acao="registrarSono">+ sono</button>'
    + '</div></div>'
    + '<div class="sono-body">'
    + (sonoNoitePassada !== null
        ? '<div class="sono-hoje"><span class="sono-horas" style="color:' + (sonoNoitePassada>=6?'#ec4899':'#ef4444') + '">' + sonoNoitePassada + 'h</span>'
          + '<span class="sono-label">' + (sonoNoitePassada>=7?'ótimo sono':sonoNoitePassada>=6?'sono ok':'sono curto') + '</span></div>'
        : '<div style="font-size:11px;color:var(--muted);padding:4px 0">Sem registro desta noite</div>')
    + '<div class="ap-sono-chart-wrap"><canvas id="ap-sono-chart"></canvas></div>'
    + '</div></div>';

  var hojeStr   = hojeInicio.getFullYear() + '-' + String(hojeInicio.getMonth()+1).padStart(2,'0') + '-' + String(hojeInicio.getDate()).padStart(2,'0');

  var pesoHist = _loadJson('peso_hist', []);
  pesoHist.sort(function(a, b) { return a.date < b.date ? -1 : 1; });
  var pesoUltimo      = pesoHist.length ? pesoHist[pesoHist.length - 1] : null;
  var pesoChartSlice  = pesoHist.slice(-30);
  var pesoChartLabels = pesoChartSlice.map(function(p) {
    var d = new Date(p.date + 'T12:00:00');
    return String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0');
  });
  var pesoChartDados = pesoChartSlice.map(function(p) { return p.peso; });

  var _pesoAltRef = (function() {
    for (var pi = pesoHist.length - 1; pi >= 0; pi--) {
      if (pesoHist[pi].altura) return pesoHist[pi].altura;
    }
    return null;
  })();
  var pesoChartIMC = _pesoAltRef
    ? pesoChartSlice.map(function(p) {
        var altM = _pesoAltRef / 100;
        return p.peso ? parseFloat((p.peso / (altM * altM)).toFixed(1)) : null;
      })
    : [];

  var pesoDiffHTML = '';
  if (pesoHist.length >= 2) {
    var pDiff = (pesoHist[pesoHist.length-1].peso - pesoHist[pesoHist.length-2].peso).toFixed(1);
    var pN    = parseFloat(pDiff);
    var pClr  = pN < 0 ? '#18c98a' : pN > 0 ? '#ef4444' : 'var(--muted)';
    pesoDiffHTML = '<span class="peso-diff" style="color:' + pClr + '">' + (pN > 0 ? '+' : '') + pDiff + ' kg</span>';
  }

  var _pesoSideHTML = (function() {
    if (!pesoUltimo) return '<div class="peso-empty">Nenhuma medição ainda.<br>Clique em + medição para começar.</div>';
    var alturaReg = pesoUltimo.altura || _pesoAltRef;
    var imcVal = null, imcClr = '#888', imcLabel = '';
    if (alturaReg && pesoUltimo.peso) {
      var altM = alturaReg / 100;
      imcVal   = parseFloat((pesoUltimo.peso / (altM * altM)).toFixed(1));
      imcClr   = imcVal < 18.5 ? '#f97316' : imcVal < 25 ? '#18c98a' : imcVal < 30 ? '#eab308' : '#ef4444';
      imcLabel = imcVal < 18.5 ? 'Abaixo do peso' : imcVal < 25 ? 'Peso normal' : imcVal < 30 ? 'Sobrepeso' : 'Obesidade';
    }
    var imcGaugeHTML = '';
    if (imcVal !== null) {
      var _IMC_RNG = 26;
      var markerPct = Math.min(100, Math.max(0, (imcVal - 14) / _IMC_RNG * 100));
      imcGaugeHTML = '<div class="imc-gauge-wrap">'
        + '<div class="imc-gauge-bar">'
        +   '<div class="imc-zone imc-zone-baixo"></div>'
        +   '<div class="imc-zone imc-zone-normal"></div>'
        +   '<div class="imc-zone imc-zone-sobre"></div>'
        +   '<div class="imc-zone imc-zone-obeso"></div>'
        +   '<div class="imc-marker" style="left:' + markerPct.toFixed(1) + '%"></div>'
        + '</div>'
        + '<div class="imc-gauge-labels"><span>14</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>'
        + '<div class="imc-gauge-result" style="color:' + imcClr + '">IMC <b>' + imcVal + '</b> · ' + imcLabel + '</div>'
        + '</div>';
    }
    return '<div class="peso-atual-row">'
      + '<span class="peso-valor">' + pesoUltimo.peso + '</span>'
      + '<span class="peso-unit">kg</span>'
      + pesoDiffHTML
      + '</div>'
      + imcGaugeHTML
      + ((alturaReg || pesoUltimo.cintura || pesoUltimo.quadril)
          ? '<div class="peso-medidas-row">'
            + (alturaReg ? '<span class="peso-medida-item">Altura: <b>' + alturaReg + ' cm</b></span>' : '')
            + (pesoUltimo.cintura ? '<span class="peso-medida-item">Cintura: <b>' + pesoUltimo.cintura + ' cm</b></span>' : '')
            + (pesoUltimo.quadril ? '<span class="peso-medida-item">Quadril: <b>' + pesoUltimo.quadril + ' cm</b></span>' : '')
            + '</div>'
          : '')
      ;
  })();

  var hidratHist  = _loadJson('hidrat_hist', []);
  var hidratHoje  = (hidratHist.find(function(h) { return h.date === hojeStr; }) || {}).ml || 0;
  var hidratMeta  = _HIDRAT_META;
  var hidratPct   = Math.min(1, hidratHoje / hidratMeta);
  var hidratPctNum = Math.round(hidratPct * 100);

  var hidratR    = 64;
  var hidratCirc = 2 * Math.PI * hidratR;
  var hidratOffset = hidratCirc * (1 - hidratPct);
  var hidratClr   = hidratPct >= 1 ? '#00ffb3' : hidratPct >= 0.5 ? '#38c8ff' : '#1ca8ff';
  var hidratGlow  = hidratPct >= 1
    ? 'filter:drop-shadow(0 0 10px rgba(0,255,179,.6));'
    : hidratPct > 0 ? 'filter:drop-shadow(0 0 6px rgba(56,200,255,.35));' : '';
  var faltamMl = Math.max(0, hidratMeta - hidratHoje);

  var hidratStreak = 0;
  for (var hsi = 1; hsi <= 30; hsi++) {
    var hsd = new Date(hojeInicio); hsd.setDate(hsd.getDate() - hsi);
    var hsdStr = hsd.getFullYear() + '-' + String(hsd.getMonth()+1).padStart(2,'0') + '-' + String(hsd.getDate()).padStart(2,'0');
    var hse = hidratHist.find(function(x) { return x.date === hsdStr; });
    if (hse && hse.ml >= hidratMeta) hidratStreak++;
    else break;
  }
  if (hidratPct >= 1) hidratStreak++;

  var hidrat7HTML = '';
  var hidrat7Data = [];
  for (var whi = 6; whi >= 0; whi--) {
    var whd    = new Date(hojeInicio); whd.setDate(whd.getDate() - whi);
    var whdStr = whd.getFullYear() + '-' + String(whd.getMonth()+1).padStart(2,'0') + '-' + String(whd.getDate()).padStart(2,'0');
    var whEnt  = hidratHist.find(function(x) { return x.date === whdStr; });
    var whMl   = whEnt ? whEnt.ml : 0;
    hidrat7Data.push({ whd: whd, whdStr: whdStr, whMl: whMl, isHoje: whi === 0 });
  }

  var hidrat7Vals = hidrat7Data.map(function(d) { return d.whMl; }).filter(function(v) { return v > 0; });
  var hidrat7Media = hidrat7Vals.length ? Math.round(hidrat7Vals.reduce(function(a,v){return a+v;},0) / hidrat7Vals.length) : 0;

  hidrat7Data.forEach(function(item) {
    var whPct  = Math.min(1, item.whMl / hidratMeta);
    var whBarH = Math.max(item.whMl > 0 ? 10 : 4, Math.round(whPct * 80));
    var whClr  = item.whMl >= hidratMeta ? '#00ffb3'
               : item.whMl >= hidratMeta * 0.5 ? '#38c8ff'
               : item.whMl > 0 ? '#1ca8ff' : 'rgba(56,200,255,0.08)';
    var whBdr  = 'none';
    var whLbl  = item.whMl > 0
      ? (item.whMl >= 1000 ? (item.whMl/1000).toFixed(1) + 'L' : item.whMl + ' ml')
      : '';
    hidrat7HTML += '<div class="hidrat-bar-col' + (item.isHoje ? ' hidrat-bar-hoje' : '') + '" title="' + (item.whMl > 0 ? item.whMl + ' ml' : 'sem registro') + '">'
      + '<span class="hidrat-bar-val">' + whLbl + '</span>'
      + '<div class="hidrat-bar-track">'
      +   '<div class="hidrat-meta-line"></div>'
      +   '<div class="hidrat-bar-fill" style="height:' + whBarH + 'px;background:' + whClr + ';border:' + whBdr + '"></div>'
      + '</div>'
      + '<span class="hidrat-bar-day">' + (item.isHoje ? 'Hj' : diasAbrev[item.whd.getDay()]) + '</span>'
      + '</div>';
  });

  var hidratHTML = '<div class="hidrat-card">'
    + '<div class="section-head"><span class="section-title">Hidratação</span>'
    + '<div style="display:flex;align-items:center;gap:6px">'
    + '<button class="hidrat-reset-btn" data-acao="_openHidratMetaEdit" title="Editar meta" style="font-size:12px;padding:2px 8px">meta: ' + hidratMeta + ' ml</button>'
    + '<button class="hidrat-reset-btn" data-acao="_resetHidrat" title="Zerar hoje">↺</button>'
    + '</div>'
    + '</div>'
    + '<div class="hidrat-body-h">'

    + '<div class="hidrat-col-left">'
    +   '<div class="hidrat-donut-wrap" style="' + hidratGlow + '">'
    +   '<svg class="hidrat-donut" viewBox="0 0 160 160">'
    +     '<circle cx="80" cy="80" r="' + hidratR + '" fill="none" stroke="rgba(56,200,255,.12)" stroke-width="13"/>'
    +     '<circle cx="80" cy="80" r="' + hidratR + '" fill="none" stroke="' + hidratClr + '" stroke-width="13"'
    +       ' stroke-dasharray="' + hidratCirc.toFixed(2) + '"'
    +       ' stroke-dashoffset="' + hidratOffset.toFixed(2) + '"'
    +       ' stroke-linecap="round" transform="rotate(-90 80 80)"'
    +       ' class="hidrat-arc"/>'
    +     '<text x="80" y="67" text-anchor="middle" fill="' + hidratClr + '" font-size="28" font-weight="700" font-family="Inter,sans-serif">' + hidratHoje + '</text>'
    +     '<text x="80" y="82" text-anchor="middle" fill="var(--muted,#888)" font-size="10" font-family="Inter,sans-serif">de ' + hidratMeta + ' ml</text>'
    +     '<text x="80" y="98" text-anchor="middle" fill="' + hidratClr + '" font-size="15" font-weight="700" font-family="Inter,sans-serif">' + hidratPctNum + '%</text>'
    +   '</svg>'
    +   '</div>'
    +   '<div class="hidrat-left-info">'
    +   (faltamMl > 0 ? '<div class="hidrat-faltam">faltam <b>' + faltamMl + ' ml</b></div>' : '<div class="hidrat-meta-ok">✓ meta atingida!</div>')
    +   (hidratStreak > 1 ? '<div class="hidrat-streak">🔥 ' + hidratStreak + ' dias seguidos</div>' : '')
    +   '</div>'
    + '</div>'

    + '<div class="hidrat-col-right">'
    +   '<div class="hidrat-btns">'
    +   '<button class="hidrat-btn"' + Acoes.html('_addHidrat', [200]) + '>+200 ml</button>'
    +   '<button class="hidrat-btn hidrat-btn-main"' + Acoes.html('_addHidrat', [500]) + '>+500 ml</button>'
    +   '<button class="hidrat-btn" data-acao="_addHidratCustom">…</button>'
    +   '</div>'
    +   '<div class="hidrat-semana-stats">'
    +     '<span>Média semanal: <b style="color:#38c8ff">' + (hidrat7Media ? (hidrat7Media >= 1000 ? (hidrat7Media/1000).toFixed(1) + 'L' : hidrat7Media + ' ml') : '—') + '</b></span>'
    +   '</div>'
    +   '<div class="hidrat-semana">' + hidrat7HTML + '</div>'
    + '</div>'
    + '</div>'
    + '</div>';

  var treinoHist = _loadJson('treino_hist', []);
  var treinoHoje = treinoHist.find(function(h) { return h.date === hojeStr; });
  var treinoAtivos = treinoHoje ? treinoHoje.tags : [];
  var treinoIntensidade = treinoHoje ? (treinoHoje.intensidade || 0) : 0;

  var diasTreinados = 0;
  for (var ti7 = 0; ti7 < 7; ti7++) {
    var td7 = new Date(hojeInicio); td7.setDate(td7.getDate() - ti7);
    var td7s = td7.getFullYear() + '-' + String(td7.getMonth()+1).padStart(2,'0') + '-' + String(td7.getDate()).padStart(2,'0');
    var te7 = treinoHist.find(function(x) { return x.date === td7s; });
    if (te7 && te7.tags && te7.tags.length) diasTreinados++;
  }

  var _allTreinoTags = _getTreinoTags();
  var _extraTags = _loadJson('treino_tags_extra', []);
  var acadTagsHTML = _allTreinoTags.map(function(tag) {
    var ativo = treinoAtivos.indexOf(tag) !== -1;
    var isExtra = _extraTags.indexOf(tag) !== -1;
    var removeBtn = isExtra
      ? '<span' + Acoes.html('_removeTreinoTag', [String(tag)]) + ' data-parar style="margin-left:4px;opacity:0.55;font-size:9px;cursor:pointer" title="Remover tag">✕</span>'
      : '';
    return '<button class="treino-chip' + (ativo ? ' treino-chip-active' : '') + '"' + Acoes.html('_toggleTreinoTag', [String(tag)]) + '>' + tag + removeBtn + '</button>';
  }).join('')
  + '<button class="treino-chip" style="border-style:dashed;opacity:0.65" data-acao="_promptAddTreinoTag" title="Adicionar tipo de treino">+ tipo</button>';

  var _INT_LEVELS = [
    { nivel: 1, label: 'Leve',        cor: '#22c55e', ico: '▸' },
    { nivel: 2, label: 'Moderado',    cor: '#84cc16', ico: '▸▸' },
    { nivel: 3, label: 'Intenso',     cor: '#f59e0b', ico: '▸▸▸' },
    { nivel: 4, label: 'Muito forte', cor: '#f97316', ico: '▸▸▸▸' },
    { nivel: 5, label: 'Máximo',      cor: '#ef4444', ico: '▸▸▸▸▸' }
  ];
  var acadIntHTML = _INT_LEVELS.map(function(lv) {
    var ativo = treinoIntensidade === lv.nivel;
    return '<button class="acad-int-btn' + (ativo ? ' acad-int-active' : '') + '"'
      + ' style="' + (ativo ? 'background:' + lv.cor + ';border-color:' + lv.cor + ';color:#fff' : 'border-color:' + lv.cor + '44;color:' + lv.cor) + '"'
      + Acoes.html('_setTreinoIntensidade', [Number(lv.nivel)]) + ' title="' + lv.label + '">'
      + '<span class="acad-int-ico">' + lv.ico + '</span>'
      + '<span class="acad-int-lbl">' + lv.label + '</span>'
      + '</button>';
  }).join('');

  var acadSemanaDots = '';
  for (var adi = 6; adi >= 0; adi--) {
    var add = new Date(hojeInicio); add.setDate(add.getDate() - adi);
    var adds = add.getFullYear() + '-' + String(add.getMonth()+1).padStart(2,'0') + '-' + String(add.getDate()).padStart(2,'0');
    var adEnt = treinoHist.find(function(x) { return x.date === adds; });
    var adOk  = adEnt && adEnt.tags && adEnt.tags.length > 0;
    var adInt = adEnt ? (adEnt.intensidade || 0) : 0;
    var adCor = adOk
      ? (_INT_LEVELS[adInt - 1] ? _INT_LEVELS[adInt - 1].cor : '#ec4899')
      : 'var(--border)';
    var adTitle = adEnt
      ? (adEnt.tags.join(', ') || 'sem grupos') + (adInt ? ' · ' + _INT_LEVELS[adInt-1].label : '')
      : 'sem treino';
    acadSemanaDots += '<div class="humor-day">'
      + '<div class="humor-dot" style="background:' + adCor + '" title="' + adTitle + '"></div>'
      + '<span class="humor-day-label">' + diasAbrev[add.getDay()] + '</span>'
      + '</div>';
  }

  var treinoNota = treinoHoje ? (treinoHoje.nota || '') : '';
  var intAtual = treinoIntensidade ? _INT_LEVELS[treinoIntensidade - 1] : null;

  var pesoHTML = '<div class="peso-acad-card" style="grid-column:1/-1">'
    + '<div class="peso-acad-section">'
    +   '<div class="peso-acad-header">'
    +     '<span class="section-title">Peso & Medidas</span>'
    +     '<button class="rotina-check-btn" style="background:rgba(28,168,255,.12);color:#1ca8ff;border-color:rgba(28,168,255,.25)" data-acao="registrarPeso">+ medição</button>'
    +   '</div>'
    +   '<div class="peso-acad-inner">' + _pesoSideHTML + '</div>'
    + '</div>'
    + '</div>';

  var acadChartLabels = [], acadChartInts = [], acadChartColors = [], acadChartTitles = [];
  var acadTreinados21 = 0;
  for (var aci = 20; aci >= 0; aci--) {
    var acd  = new Date(hojeInicio); acd.setDate(acd.getDate() - aci);
    var acds = acd.getFullYear() + '-' + String(acd.getMonth()+1).padStart(2,'0') + '-' + String(acd.getDate()).padStart(2,'0');
    var acEnt = treinoHist.find(function(x) { return x.date === acds; });
    var acInt = acEnt ? (acEnt.intensidade || 0) : 0;
    var acOk  = acEnt && acEnt.tags && acEnt.tags.length > 0;
    if (acOk) acadTreinados21++;
    acadChartLabels.push(diasAbrev[acd.getDay()]);
    acadChartInts.push(acInt);
    acadChartColors.push(acOk ? (_INT_LEVELS[acInt - 1] ? _INT_LEVELS[acInt - 1].cor : '#ec4899') : 'rgba(0,0,0,0)');
    acadChartTitles.push(acEnt && acEnt.tags ? acEnt.tags.join(', ') + (acInt ? ' · ' + (_INT_LEVELS[acInt-1] ? _INT_LEVELS[acInt-1].label : '') : '') : 'descanso');
  }

  var acadHTML = '<div class="peso-acad-card">'
    + '<div class="peso-acad-section">'
    +   '<div class="peso-acad-header">'
    +     '<span class="section-title">Academia</span>'
    +     '<div style="display:flex;align-items:center;gap:10px">'
    +       '<span style="font-size:11px;color:var(--muted)">' + diasTreinados + 'd na semana</span>'
    +       (intAtual ? '<span style="font-size:11px;font-weight:600;color:' + intAtual.cor + '">' + intAtual.label + '</span>' : '')
    +       '<button class="rotina-check-btn" data-acao="_registrarTreinoRetro" style="font-size:10px;padding:2px 7px">+ retroativo</button>'
    +       '<button class="rotina-check-btn" data-acao="_verHistoricoAcad" style="font-size:10px;padding:2px 7px">histórico</button>'
    +     '</div>'
    +   '</div>'
    +   '<div class="peso-acad-inner">'
    +     (treinoAtivos.length ? '<div class="acad-summary">Hoje: <b>' + treinoAtivos.join(', ') + '</b></div>' : '<div class="acad-summary" style="color:var(--muted)">Selecione os grupos treinados</div>')
    +     '<div class="acad-chips">' + acadTagsHTML + '</div>'
    +     '<div class="acad-int-row">' + acadIntHTML + '</div>'
    +     (treinoNota
          ? '<div class="nota-view-wrap"><div class="nota-view-text">' + treinoNota.replace(/\n/g, '<br>') + '</div><button class="nota-edit-btn" data-acao="_editAcadNota">✏ editar</button></div>'
          : '<div class="humor-nota-wrap"><textarea id="acad-nota-ta" class="humor-nota-input" placeholder="Observações do treino..."></textarea><button class="acad-nota-save" data-acao="salvarNotaAcademia">Salvar</button></div>')
    +     '<div class="humor-week-row" style="padding-top:6px;border-top:1px solid var(--border)">' + acadSemanaDots + '</div>'
    +   '</div>'
    + '</div>'
    + '</div>';

  var evolucaoHTML = '<div class="peso-acad-card">'
    + '<div class="acad-right-col" style="padding:14px 18px">'
    +   '<div class="acad-chart-header">'
    +     '<span class="section-title">Evolução — 21 dias</span>'
    +     '<span style="font-size:11px;color:var(--muted)">' + acadTreinados21 + ' treinos</span>'
    +   '</div>'
    +   '<div class="acad-chart-legend">'
    +     _INT_LEVELS.map(function(lv) {
            return '<span class="acad-leg-item"><span class="acad-leg-dot" style="background:' + lv.cor + '"></span>' + lv.label + '</span>';
          }).join('')
    +   '</div>'
    +   '<div class="acad-chart-wrap"><canvas id="ap-acad-chart"></canvas></div>'
    + '</div>'
    + '</div>';

  var _hidratValLabel = hidratHoje >= 1000
    ? (hidratHoje / 1000).toFixed(hidratHoje % 1000 === 0 ? 0 : 1) + 'L'
    : hidratHoje + 'ml';

  var _sonoOntem = (function() {
    var hdStr = hojeInicio.getFullYear() + '-' + String(hojeInicio.getMonth()+1).padStart(2,'0') + '-' + String(hojeInicio.getDate()).padStart(2,'0');
    var reg = _sonoDoDia(sonoHist, hdStr);
    return reg ? reg.horas : null;
  })();
  var _cicloLabel = (function() {
    if (!mensData || !mensData.last) return null;
    var ult  = new Date(mensData.last); ult.setHours(0,0,0,0);
    var ciclo = mensData.ciclo || 28;
    var diff = Math.floor((hojeInicio - ult) / 86400000);
    return 'D' + ((diff % ciclo) + 1);
  })();

  var _pesoHeroInlineHTML = (function() {
    if (!pesoUltimo) return '';
    var alturaReg = pesoUltimo.altura || _pesoAltRef;
    var parts = [];
    var diffTxt = '';
    if (pesoHist.length >= 2) {
      var pD = parseFloat((pesoHist[pesoHist.length-1].peso - pesoHist[pesoHist.length-2].peso).toFixed(1));
      if (pD !== 0) {
        var pClr2 = pD < 0 ? 'rgba(74,222,128,0.9)' : 'rgba(248,113,113,0.9)';
        diffTxt = ' <span style="font-size:10px;color:' + pClr2 + '">' + (pD > 0 ? '+' : '') + pD + '</span>';
      }
    }
    parts.push('<span style="font-size:14px;font-weight:700">' + pesoUltimo.peso + ' kg' + diffTxt + '</span>');
    if (alturaReg && pesoUltimo.peso) {
      var altM2 = alturaReg / 100;
      var imc = parseFloat((pesoUltimo.peso / (altM2 * altM2)).toFixed(1));
      var imcLabel = imc < 18.5 ? 'Abaixo do peso' : imc < 25 ? 'Peso normal' : imc < 30 ? 'Sobrepeso' : 'Obesidade';
      parts.push('IMC ' + imc + ' · ' + imcLabel);
    }
    if (alturaReg) parts.push(alturaReg + ' cm');
    return parts.join('<span style="margin:0 6px;opacity:0.3">·</span>');
  })();

  var _shHora = now.getHours();
  var _shSauda = _shHora < 12 ? 'Bom dia' : _shHora < 18 ? 'Boa tarde' : 'Boa noite';

  var _shContexto = (function() {
    var parts = [];
    if (_sonoOntem !== null) {
      var sonoOk = _sonoOntem >= 7;
      parts.push((sonoOk ? '😴 Dormiu ' : '⚠️ Só ') + _sonoOntem + 'h esta noite');
    }
    if (hidratHoje > 0) {
      parts.push('💧 ' + (hidratHoje >= 1000 ? (hidratHoje/1000).toFixed(1) + 'L' : hidratHoje + 'ml') + ' de água');
    }
    if (_cicloLabel) parts.push('🌸 Ciclo ' + _cicloLabel);
    return parts;
  })();

  var saudeHeroHTML = '<div class="sh-left" style="min-height:220px">'
    +   '<div class="sh-left-label">BEM-ESTAR HOJE</div>'
    +   '<div class="sh-left-main">'
    +     '<div class="sh-left-txt">'
    +       '<div class="sh-mood-big">' + _shSauda + ', ' + getUserName() + '!</div>'
    +     '</div>'
    +   '</div>'

    + (_shContexto.length
        ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">'
          + _shContexto.map(function(c) {
              return '<span style="background:rgba(255,255,255,0.15);border-radius:20px;padding:2px 9px;font-size:11px;color:rgba(255,255,255,0.9)">' + c + '</span>';
            }).join('')
          + '</div>'
        : '')
    + (_pesoHeroInlineHTML
        ? '<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.18);display:flex;align-items:center;justify-content:space-between">'
          + '<div style="font-size:12px;color:rgba(255,255,255,0.85);display:flex;align-items:center;flex-wrap:wrap;gap:2px">' + _pesoHeroInlineHTML + '</div>'
          + '<button data-acao="registrarPeso" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);color:rgba(255,255,255,0.85);border-radius:6px;padding:2px 9px;font-size:10px;cursor:pointer;white-space:nowrap">+ medição</button>'
          + '</div>'
        : '<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.18);text-align:right">'
          + '<button data-acao="registrarPeso" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);color:rgba(255,255,255,0.85);border-radius:6px;padding:2px 9px;font-size:10px;cursor:pointer">+ adicionar medição</button>'
          + '</div>'
      )
    + '</div>';

  var _hidratPctClr = hidratPct >= 1 ? '#00ffb3' : hidratPct >= 0.5 ? '#38c8ff' : '#1ca8ff';
  var _sonoClr = _sonoOntem !== null
    ? (_sonoOntem >= 7 ? '#ec4899' : _sonoOntem >= 6 ? '#ec4899' : '#ef4444')
    : 'var(--muted)';

  var _icoSono    = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var _icoAgua    = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6 10 4 14 4 17a8 8 0 0 0 16 0c0-3-2-7-8-15z"/></svg>';
  var _icoCiclo   = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';

  var saudeMetricsHTML = '<div class="sh-metrics">'

    + '<div class="sh-metric-card" style="border-top:3px solid #ec4899">'
    +   '<div class="sh-metric-icon" style="color:#ec4899">' + _icoSono + '</div>'
    +   '<div class="sh-metric-val" style="color:' + _sonoClr + '">' + (_sonoOntem !== null ? _sonoOntem + 'h' : '—') + '</div>'
    +   '<div class="sh-metric-lbl">SONO DA NOITE</div>'
    + '</div>'

    + '<div class="sh-metric-card" style="border-top:3px solid #38c8ff">'
    +   '<div class="sh-metric-icon" style="color:#38c8ff">' + _icoAgua + '</div>'
    +   '<div class="sh-metric-val" style="color:' + _hidratPctClr + '">' + Math.round(hidratPct * 100) + '%</div>'
    +   '<div class="sh-metric-lbl">ÁGUA HOJE</div>'
    + '</div>'

    + '<div class="sh-metric-card" style="border-top:3px solid #e05b8a">'
    +   '<div class="sh-metric-icon" style="color:#e05b8a">' + _icoCiclo + '</div>'
    +   '<div class="sh-metric-val" style="color:#e05b8a">' + (_cicloLabel || '—') + '</div>'
    +   '<div class="sh-metric-lbl">CICLO MENSTRUAL</div>'
    + '</div>'
    + '</div>';

  el.innerHTML = '<div class="dash">'

    + '<div class="sh-saude-top">'
    +   saudeHeroHTML
    +   hidratHTML
    + '</div>'

    + '<div class="sh-saude-bottom">'
    +   '<div style="display:flex;flex-direction:column;gap:14px">' + acadHTML + evolucaoHTML + '</div>'
    +   '<div style="display:flex;flex-direction:column;gap:14px">' + mensHTML + sonoHTML + '</div>'
    + '</div>'
    + '</div>';

  _dpLoadScript(
    'assets/vendor/chart.umd.min.js',
    'ap-chartjs-cdn', 'Chart',
    function() {
      _initSonoChart(sonoSemana, sonoDayLabels);
      _initAcadChart(acadChartLabels, acadChartInts, acadChartColors, acadChartTitles);
    }
  );
}

function _initSonoChart(semana, labels) {
  var ctx = document.getElementById('ap-sono-chart');
  if (!ctx || !window.Chart) return;
  if (window._apChartSono) { try { window._apChartSono.destroy(); } catch(e) {} }
  var isDark  = document.body.classList.contains('dark');
  var gridClr = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  var textClr = isDark ? 'rgba(255,255,255,0.40)' : 'rgba(0,0,0,0.38)';
  var barColors = semana.map(function(v) {
    if (v === null) return isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    return v >= 6 ? 'rgba(236,72,153,0.75)' : 'rgba(239,68,68,0.6)';
  });
  var data = semana.map(function(v) { return v === null ? 0 : v; });
  window._apChartSono = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: barColors,
        borderRadius: 5,
        borderSkipped: false,
        maxBarThickness: 28
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(c) { return c.raw > 0 ? c.raw + 'h de sono' : 'sem registro'; }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: textClr, font: { size: 10, family: 'Inter' } }
        },
        y: {
          min: 0, max: 10,
          grid: { color: gridClr },
          border: { display: false },
          ticks: {
            color: textClr, font: { size: 10, family: 'Inter' },
            stepSize: 2,
            callback: function(v) { return v + 'h'; }
          }
        }
      }
    }
  });
}

function _initAcadChart(labels, ints, colors, titles) {
  var ctx = document.getElementById('ap-acad-chart');
  if (!ctx || !window.Chart) return;
  if (window._apChartAcad) { try { window._apChartAcad.destroy(); } catch(e) {} }
  var isDark  = document.body.classList.contains('dark');
  var gridClr = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
  var textClr = isDark ? 'rgba(255,255,255,0.40)' : 'rgba(0,0,0,0.38)';

  var bgColors = ints.map(function(v, i) { return v > 0 ? colors[i] : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'); });
  var data     = ints.map(function(v) { return v > 0 ? v : 0.15; });
  window._apChartAcad = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: bgColors,
        borderRadius: 5,
        borderSkipped: false,
        maxBarThickness: 22
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(c) {
              var idx = c.dataIndex;
              return titles[idx] || 'descanso';
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: textClr, font: { size: 9, family: 'Inter' }, maxRotation: 0 }
        },
        y: {
          min: 0, max: 4,
          grid: { color: gridClr },
          border: { display: false },
          ticks: {
            color: textClr, font: { size: 10, family: 'Inter' },
            stepSize: 1,
            callback: function(v) {
              var lvs = ['', 'Leve', 'Mod', 'Forte', 'Máx'];
              return lvs[v] || '';
            }
          }
        }
      }
    }
  });
}

function registrarMenstruacao() {
  var mensData  = _loadJson('mens_data', {});
  var cicloAtual = mensData.ciclo || 28;
  var durAtual   = mensData.dur   || 5;

  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = '<div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:20px;width:280px;display:flex;flex-direction:column;gap:12px">'
    + '<div style="font-size:13px;font-weight:600;color:var(--text)">Registrar periodo</div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data de início</div>'
    + '<input id="mens-data-input" type="date" value="' + bekaHojeISO() + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '<div style="display:flex;gap:8px">'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Duração do ciclo (dias)</div>'
    + '<input id="mens-ciclo-input" type="number" min="21" max="40" value="' + cicloAtual + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Duração período</div>'
    + '<input id="mens-dur-input" type="number" min="2" max="10" value="' + durAtual + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:4px">'
    + '<button' + Acoes.html('removerAncestral', ['div[style*=fixed]']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
    + '<button id="mens-salvar-btn" style="flex:1;padding:7px;border-radius:8px;border:none;background:#e05b8a;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Salvar</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  ov.querySelector('#mens-salvar-btn').addEventListener('click', function() {
    var d     = ov.querySelector('#mens-data-input').value;
    var ciclo = parseInt(ov.querySelector('#mens-ciclo-input').value) || 28;
    var dur   = parseInt(ov.querySelector('#mens-dur-input').value)   || 5;
    if (!d) return;
    _saveJson('mens_data', { last: d, ciclo: ciclo, dur: dur });
    ov.remove();
    renderSaude();
    if (typeof showToast === 'function') showToast('Período registrado!', 'success');
  });
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

function registrarFimCiclo() {
  var mensData = _loadJson('mens_data', {});
  if (!mensData.last) return;
  var hoje = bekaHojeISO();
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = '<div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:20px;width:260px;display:flex;flex-direction:column;gap:12px">'
    + '<div style="font-size:13px;font-weight:600;color:var(--text)">Finalizar período</div>'
    + '<div style="font-size:11px;color:var(--muted)">Registre a data em que o período encerrou. Isso ajusta a duração automaticamente para os próximos ciclos.</div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data de fim</div>'
    + '<input id="mens-fim-input" type="date" value="' + hoje + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '<div style="display:flex;gap:8px;margin-top:4px">'
    + '<button' + Acoes.html('removerAncestral', ['div[style*=fixed]']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
    + '<button id="mens-fim-salvar-btn" style="flex:1;padding:7px;border-radius:8px;border:none;background:#e05b8a;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Confirmar</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  ov.querySelector('#mens-fim-salvar-btn').addEventListener('click', function() {
    var fim = ov.querySelector('#mens-fim-input').value;
    if (!fim) return;
    var start = new Date(mensData.last + 'T12:00:00');
    var end   = new Date(fim + 'T12:00:00');
    var actualDur = Math.max(1, Math.round((end - start) / 86400000) + 1);
    mensData.fim = fim;
    mensData.dur = actualDur;
    _saveJson('mens_data', mensData);
    ov.remove();
    renderSaude();
    if (typeof showToast === 'function') showToast('Período finalizado — ' + actualDur + ' dias!', 'success');
  });
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

function registrarSono() {
  var sonoHist = _loadJson('sono_hist', []);
  var _h    = new Date();
  var hoje  = _h.getFullYear() + '-' + String(_h.getMonth()+1).padStart(2,'0') + '-' + String(_h.getDate()).padStart(2,'0');

  var _ontemD = new Date(_h); _ontemD.setDate(_ontemD.getDate() - 1);
  var ontem = _ontemD.getFullYear() + '-' + String(_ontemD.getMonth()+1).padStart(2,'0') + '-' + String(_ontemD.getDate()).padStart(2,'0');
  var defaultData = _h.getHours() < 14 ? ontem : hoje;
  var regHj = sonoHist.find(function(s) { return s.data === defaultData; });

  var ov = document.createElement('div');
  ov.className = 'dash-cfg-panel';
  ov.innerHTML = '<div class="dash-cfg-box">'
    + '<div class="dash-cfg-title">Registrar sono</div>'
    + '<div style="font-size:11px;color:var(--muted);margin-bottom:8px">A data refere-se à noite em que você dormiu.</div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data (noite)</div>'
    + '<input id="sono-data" type="date" value="' + defaultData + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '<div style="display:flex;gap:8px">'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Dormiu às</div>'
    + '<input id="sono-inicio" type="time" value="' + (regHj ? regHj.inicio : '23:00') + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Acordou às</div>'
    + '<input id="sono-fim" type="time" value="' + (regHj ? regHj.fim : '07:00') + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:2px">'
    + '<button' + Acoes.html('removerAncestral', ['.dash-cfg-panel']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
    + '<button id="sono-salvar" style="flex:1;padding:7px;border-radius:8px;border:none;background:#ec4899;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Salvar</button>'
    + '</div></div>';
  document.body.appendChild(ov);

  ov.querySelector('#sono-salvar').addEventListener('click', function() {
    var data   = ov.querySelector('#sono-data').value;
    var inicio = ov.querySelector('#sono-inicio').value;
    var fim    = ov.querySelector('#sono-fim').value;
    if (!data || !inicio || !fim) return;
    var ih = parseInt(inicio.split(':')[0]), im = parseInt(inicio.split(':')[1]);
    var fh = parseInt(fim.split(':')[0]),   fm = parseInt(fim.split(':')[1]);
    var minDorm = ih * 60 + im, minAcor = fh * 60 + fm;
    if (minAcor <= minDorm) minAcor += 24 * 60;
    var horas = parseFloat(((minAcor - minDorm) / 60).toFixed(1));
    var hist  = _loadJson('sono_hist', []);
    var idx   = hist.findIndex(function(s) { return s.data === data; });
    var reg   = { data: data, inicio: inicio, fim: fim, horas: horas };
    if (idx !== -1) hist[idx] = reg; else hist.push(reg);
    _saveJson('sono_hist', hist);
    ov.remove();
    renderSaude();
    if (typeof showToast === 'function') showToast('Sono registrado: ' + horas + 'h', 'success');
  });
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

function registrarPeso() {
  var hist  = _loadJson('peso_hist', []);
  var hoje  = new Date();
  var hojeS = hoje.getFullYear() + '-' + String(hoje.getMonth()+1).padStart(2,'0') + '-' + String(hoje.getDate()).padStart(2,'0');
  var ultimo = hist.length ? hist[hist.length - 1] : null;

  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  var _fInp = 'width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;box-sizing:border-box';
  ov.innerHTML = '<div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:20px;width:300px;display:flex;flex-direction:column;gap:12px">'
    + '<div style="font-size:13px;font-weight:600;color:var(--text)">Registrar medição</div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data</div>'
    + '<input id="peso-data" type="date" value="' + hojeS + '" style="' + _fInp + '"></div>'
    + '<div style="display:flex;gap:8px">'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Peso (kg)</div>'
    + '<input id="peso-val" type="number" step="0.1" min="30" max="250" placeholder="Ex: 62.5"'
    + ' value="' + (ultimo ? ultimo.peso : '') + '" style="' + _fInp + '"></div>'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Altura (cm) <span style="opacity:.5">opcional</span></div>'
    + '<input id="peso-altura" type="number" step="0.5" min="100" max="250" placeholder="Ex: 165"'
    + ' value="' + (ultimo && ultimo.altura ? ultimo.altura : '') + '" style="' + _fInp + '"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px">'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Cintura (cm) <span style="opacity:.5">opcional</span></div>'
    + '<input id="peso-cintura" type="number" step="0.5" placeholder="Ex: 72"'
    + ' value="' + (ultimo && ultimo.cintura ? ultimo.cintura : '') + '" style="' + _fInp + '"></div>'
    + '<div style="flex:1"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Quadril (cm) <span style="opacity:.5">opcional</span></div>'
    + '<input id="peso-quadril" type="number" step="0.5" placeholder="Ex: 96"'
    + ' value="' + (ultimo && ultimo.quadril ? ultimo.quadril : '') + '" style="' + _fInp + '"></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:2px">'
    + '<button' + Acoes.html('removerAncestral', ['div[style*=fixed]']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
    + '<button id="peso-salvar" style="flex:1;padding:7px;border-radius:8px;border:none;background:#1ca8ff;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Salvar</button>'
    + '</div></div>';
  document.body.appendChild(ov);

  ov.querySelector('#peso-salvar').addEventListener('click', function() {
    var data    = ov.querySelector('#peso-data').value;
    var pesoVal = parseFloat(ov.querySelector('#peso-val').value);
    if (!data || isNaN(pesoVal)) return;
    var altura  = parseFloat(ov.querySelector('#peso-altura').value) || null;
    var cintura = parseFloat(ov.querySelector('#peso-cintura').value) || null;
    var quadril = parseFloat(ov.querySelector('#peso-quadril').value) || null;
    var h = _loadJson('peso_hist', []);
    var ei = h.findIndex(function(x) { return x.date === data; });
    var reg = { date: data, peso: pesoVal };
    if (altura)  reg.altura  = altura;
    if (cintura) reg.cintura = cintura;
    if (quadril) reg.quadril = quadril;
    if (ei !== -1) h[ei] = reg; else h.push(reg);
    h.sort(function(a,b) { return a.date < b.date ? -1 : 1; });
    _saveJson('peso_hist', h);
    ov.remove();
    renderSaude();
    if (typeof showToast === 'function') showToast('Medição registrada!', 'success');
  });
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

var _HIDRAT_META = parseInt(_loadJson('hidrat_meta', 2000)) || 2000;

function _saveHidratMeta(novoValor) {
  var v = parseInt(novoValor);
  if (!v || v < 100) return;
  _HIDRAT_META = v;
  _saveJson('hidrat_meta', v);
  renderSaude();
  if (typeof showToast === 'function') showToast('Meta atualizada!', 'success');
}

function _openHidratMetaEdit() {
  var ov = document.getElementById('hidrat-meta-ov');
  if (ov) { ov.remove(); return; }
  ov = document.createElement('div');
  ov.id = 'hidrat-meta-ov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
  ov.innerHTML = '<div style="background:var(--bg);border-radius:16px;border:1px solid var(--border);padding:24px;min-width:260px;display:flex;flex-direction:column;gap:14px">'
    + '<div style="font-size:14px;font-weight:700;color:var(--text)">Meta de hidratação</div>'
    + '<div style="font-size:12px;color:var(--muted)">Define quantos ml você quer beber por dia.</div>'
    + '<input id="hidrat-meta-inp" type="number" min="100" step="100" value="' + _HIDRAT_META + '" style="padding:8px 12px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:15px;font-family:Inter,sans-serif;width:100%;box-sizing:border-box">'
    + '<div style="display:flex;gap:8px;justify-content:flex-end">'
    +   '<button' + Acoes.html('removerPorId', ['hidrat-meta-ov']) + ' style="padding:7px 16px;border-radius:8px;border:1px solid var(--border);background:none;cursor:pointer;color:var(--muted);font-family:Inter,sans-serif">Cancelar</button>'
    +   '<button data-acao="salvarMetaHidratacao" style="padding:7px 16px;border-radius:8px;border:none;background:#38c8ff;color:#fff;font-weight:700;cursor:pointer;font-family:Inter,sans-serif">Salvar</button>'
    + '</div>'
    + '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
  setTimeout(function() {
    var inp = document.getElementById('hidrat-meta-inp');
    if (inp) { inp.focus(); inp.select(); }
  }, 50);
}

function _addHidrat(ml, dateStr) {
  var hist  = _loadJson('hidrat_hist', []);
  var hoje  = dateStr || (function() {
    var now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  })();
  var idx   = hist.findIndex(function(h) { return h.date === hoje; });
  if (idx !== -1) {
    hist[idx].ml = Math.min(_HIDRAT_META * 2, (hist[idx].ml || 0) + ml);
  } else {
    hist.push({ date: hoje, ml: Math.min(_HIDRAT_META * 2, ml) });
  }
  _saveJson('hidrat_hist', hist);
  renderSaude();
}

function _addHidratCustom() {
  var now  = new Date();
  var hoje = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  var _fi  = 'width:100%;padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;box-sizing:border-box';
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = '<div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:16px;width:240px;display:flex;flex-direction:column;gap:10px">'
    + '<div style="font-size:13px;font-weight:600;color:var(--text)">Registrar hidratação</div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data</div>'
    + '<input id="hidrat-custom-data" type="date" value="' + hoje + '" style="' + _fi + '"></div>'
    + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Volume (ml)</div>'
    + '<input id="hidrat-custom-ml" type="number" min="1" max="5000" placeholder="Ex: 350" style="' + _fi + '"></div>'
    + '<div style="display:flex;gap:8px">'
    + '<button' + Acoes.html('removerAncestral', ['div[style*=fixed]']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
    + '<button id="hidrat-custom-ok" style="flex:1;padding:7px;border-radius:8px;border:none;background:#38c8ff;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Adicionar</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  var inp = ov.querySelector('#hidrat-custom-ml');
  inp.focus();
  function confirm() {
    var ml   = parseInt(inp.value);
    var data = ov.querySelector('#hidrat-custom-data').value;
    if (!isNaN(ml) && ml > 0 && data) _addHidrat(ml, data);
    ov.remove();
  }
  inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') confirm(); });
  ov.querySelector('#hidrat-custom-ok').addEventListener('click', confirm);
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

function _registrarTreinoRetro() {
  var now  = new Date(); now.setDate(now.getDate() - 1);
  var ontem = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  var _fi  = 'width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;box-sizing:border-box';
  var _INT = [{nivel:1,label:'Leve',cor:'#22c55e'},{nivel:2,label:'Moderado',cor:'#84cc16'},{nivel:3,label:'Intenso',cor:'#f59e0b'},{nivel:4,label:'Muito forte',cor:'#f97316'},{nivel:5,label:'Máximo',cor:'#ef4444'}];
  var selTags = [], selInt = 0;
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  function render() {
    var tagsHTML = _getTreinoTags().map(function(t) {
      var ativo = selTags.indexOf(t) !== -1;
      return '<button' + Acoes.html('_trRetroTag', [String(t)]) + ' style="padding:4px 10px;border-radius:20px;border:1px solid ' + (ativo ? '#ec4899' : 'var(--border)') + ';background:' + (ativo ? 'rgba(236,72,153,.15)' : 'var(--surface)') + ';color:' + (ativo ? '#ec4899' : 'var(--muted)') + ';cursor:pointer;font-size:11px;font-weight:600">' + t + '</button>';
    }).join('');
    var intHTML = _INT.map(function(lv) {
      var ativo = selInt === lv.nivel;
      return '<button' + Acoes.html('_trRetroInt', [Number(lv.nivel)]) + ' style="flex:1;padding:5px 2px;border-radius:8px;border:1px solid ' + (ativo ? lv.cor : lv.cor + '44') + ';background:' + (ativo ? lv.cor : 'transparent') + ';color:' + (ativo ? '#fff' : lv.cor) + ';cursor:pointer;font-size:10px;font-weight:600">' + lv.label + '</button>';
    }).join('');
    ov.innerHTML = '<div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:20px;width:340px;display:flex;flex-direction:column;gap:12px;max-height:90vh;overflow-y:auto">'
      + '<div style="font-size:13px;font-weight:600;color:var(--text)">Registrar treino retroativo</div>'
      + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Data</div>'
      + '<input id="tr-retro-data" type="date" value="' + ontem + '" style="' + _fi + '"></div>'
      + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:6px">Grupos musculares</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px">' + tagsHTML + '</div></div>'
      + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:6px">Intensidade</div>'
      + '<div style="display:flex;gap:6px">' + intHTML + '</div></div>'
      + '<div><div style="font-size:11px;color:var(--muted);margin-bottom:4px">Observações (opcional)</div>'
      + '<textarea id="tr-retro-nota" style="' + _fi + 'height:48px;resize:none" placeholder="Observações do treino..."></textarea></div>'
      + '<div style="display:flex;gap:8px">'
      + '<button' + Acoes.html('removerAncestral', ['div[style*=fixed]']) + ' style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px">Cancelar</button>'
      + '<button id="tr-retro-salvar" style="flex:1;padding:7px;border-radius:8px;border:none;background:#ec4899;color:#fff;cursor:pointer;font-size:12px;font-weight:600">Salvar</button>'
      + '</div></div>';
    window._trRetroTag = function(t) {
      ontem = ov.querySelector('#tr-retro-data').value;
      var i = selTags.indexOf(t);
      if (i !== -1) selTags.splice(i,1); else selTags.push(t);
      render();
    };
    window._trRetroInt = function(n) {
      ontem = ov.querySelector('#tr-retro-data').value;
      selInt = selInt === n ? 0 : n;
      render();
    };
    ov.querySelector('#tr-retro-salvar').addEventListener('click', function() {
      var data = ov.querySelector('#tr-retro-data').value;
      var nota = ov.querySelector('#tr-retro-nota').value.trim();
      if (!data) return;
      var hist = _loadJson('treino_hist', []);
      var idx  = hist.findIndex(function(h) { return h.date === data; });
      var reg  = { date: data, tags: selTags.slice(), intensidade: selInt };
      if (nota) reg.nota = nota;
      if (idx !== -1) hist[idx] = reg; else hist.push(reg);
      _saveJson('treino_hist', hist);
      ov.remove();
      renderSaude();
      if (typeof showToast === 'function') showToast('Treino registrado!', 'success');
    });
  }
  render();
  document.body.appendChild(ov);
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

async function _resetHidrat() {
  if (!(await bekaConfirmar('Zerar água de hoje?', { ok: 'Zerar', perigo: true }))) return;
  var hist  = _loadJson('hidrat_hist', []);
  var now   = new Date();
  var hoje  = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  _saveJson('hidrat_hist', hist.filter(function(h) { return h.date !== hoje; }));
  renderSaude();
}

var _TREINO_TAGS_DEFAULT = ['Cardio','Ombro','Peito','Tríceps','Bíceps','Quadríceps','Posterior','Glúteos','Core'];

var _EX_ESPORTES = ['Corrida','Caminhada','Futebol','Vôlei','Natação','Ciclismo','Yoga','Pilates','Dança','Luta','Tênis','Funcional'];
function _getTreinoTags() {
  var extras = _loadJson('treino_tags_extra', []);
  return _TREINO_TAGS_DEFAULT.concat(extras);
}

function _addTreinoTag(nome) {
  nome = (nome || '').trim();
  if (!nome) return;
  var extras = _loadJson('treino_tags_extra', []);
  var all = _TREINO_TAGS_DEFAULT.concat(extras);
  if (all.some(function(t) { return t.toLowerCase() === nome.toLowerCase(); })) return;
  extras.push(nome);
  _saveJson('treino_tags_extra', extras);
  renderSaude();
}

function _removeTreinoTag(nome) {
  var extras = _loadJson('treino_tags_extra', []);
  extras = extras.filter(function(t) { return t !== nome; });
  _saveJson('treino_tags_extra', extras);
  var hist = _loadJson('treino_hist', []);
  hist.forEach(function(e) { if (e.tags) e.tags = e.tags.filter(function(t) { return t !== nome; }); });
  _saveJson('treino_hist', hist);
  renderSaude();
}

function _promptAddTreinoTag() {
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center';
  ov.innerHTML = '<div style="background:var(--surface);border-radius:14px;padding:20px 22px;width:300px;box-shadow:0 8px 32px rgba(0,0,0,.25)">'
    + '<div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:12px">Novo tipo de treino</div>'
    + '<input id="_addTagInput" type="text" placeholder="Ex: Funcional, CrossFit, Yoga…" maxlength="30"'
    + ' style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--s1);color:var(--text);font-size:13px;outline:none">'
    + '<div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end">'
    + '<button data-acao="fecharModalDoBotao" style="background:none;border:1px solid var(--border);border-radius:8px;padding:5px 14px;cursor:pointer;color:var(--muted);font-size:12px">Cancelar</button>'
    + '<button data-acao="adicionarTipoTreino" style="background:#ec4899;border:none;border-radius:8px;padding:5px 14px;cursor:pointer;color:#fff;font-size:12px;font-weight:600">Adicionar</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
  setTimeout(function() { var inp = document.getElementById('_addTagInput'); if (inp) inp.focus(); }, 50);

  ov.querySelector('input').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { _addTreinoTag(this.value); ov.remove(); }
  });
}

function _toggleTreinoTag(tag) {
  var hist  = _loadJson('treino_hist', []);
  var now   = new Date();
  var hoje  = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  var idx   = hist.findIndex(function(h) { return h.date === hoje; });
  if (idx !== -1) {
    var ti = hist[idx].tags.indexOf(tag);
    if (ti !== -1) hist[idx].tags.splice(ti, 1);
    else hist[idx].tags.push(tag);
  } else {
    hist.push({ date: hoje, tags: [tag] });
  }
  _saveJson('treino_hist', hist);
  renderSaude();
  if (typeof _renderSaudeLeft  === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));
  if (typeof _renderSaudeRight === 'function') _renderSaudeRight(document.getElementById('spRightBody'));
}

function _saveAcadNota(nota) {
  var hist  = _loadJson('treino_hist', []);
  var now   = new Date();
  var hoje  = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  var idx   = hist.findIndex(function(h) { return h.date === hoje; });
  if (idx !== -1) { hist[idx].nota = nota; }
  else { hist.push({ date: hoje, tags: [], nota: nota }); }
  _saveJson('treino_hist', hist);
  if (typeof showToast === 'function') showToast('Observação salva!', 'success');
  renderSaude();
  if (typeof _renderSaudeLeft  === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));
  if (typeof _renderSaudeRight === 'function') _renderSaudeRight(document.getElementById('spRightBody'));
}

function _setTreinoIntensidade(nivel) {
  var hist  = _loadJson('treino_hist', []);
  var now   = new Date();
  var hoje  = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  var idx   = hist.findIndex(function(h) { return h.date === hoje; });
  if (idx !== -1) {
    hist[idx].intensidade = hist[idx].intensidade === nivel ? 0 : nivel;
  } else {
    hist.push({ date: hoje, tags: [], intensidade: nivel });
  }
  _saveJson('treino_hist', hist);
  renderSaude();
  if (typeof _renderSaudeLeft  === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));
  if (typeof _renderSaudeRight === 'function') _renderSaudeRight(document.getElementById('spRightBody'));
}

function _verHistoricoAcad() {
  var hist = _loadJson('treino_hist', []).slice().sort(function(a, b) { return b.date > a.date ? 1 : -1; }).slice(0, 30);
  var _intLabels = ['', 'Leve', 'Moderada', 'Normal', 'Intensa', 'Máxima'];
  var _intCores  = ['', '#22c55e', '#3b82f6', '#eab308', '#f97316', '#ef4444'];
  var rows = hist.map(function(e) {
    var d = new Date(e.date + 'T12:00:00');
    var dFmt = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    var tags = (e.tags || []).join(', ') || '<span style="color:var(--muted)">sem grupos</span>';
    var int  = e.intensidade ? '<span style="color:' + (_intCores[e.intensidade]||'var(--text)') + ';font-size:11px;font-weight:600">' + (_intLabels[e.intensidade]||'') + '</span>' : '';
    var nota = e.nota ? '<div style="font-size:11px;color:var(--muted);margin-top:3px;font-style:italic">"' + e.nota + '"</div>' : '';
    return '<div style="padding:10px 0;border-bottom:1px solid var(--border)">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">'
      +   '<span style="font-size:12px;font-weight:700;color:var(--text)">' + dFmt + '</span>'
      +   '<span style="font-size:12px;color:var(--text)">' + tags + '</span>'
      +   int
      + '</div>'
      + nota
      + '</div>';
  }).join('');

  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center';
  ov.innerHTML = '<div style="background:var(--surface);border-radius:16px;padding:20px 24px;width:380px;max-width:95vw;max-height:80vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,.3)">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">'
    +   '<span style="font-size:15px;font-weight:700;color:var(--text)">Histórico Academia</span>'
    +   '<button data-acao="fecharModalDoBotao" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--muted)">✕</button>'
    + '</div>'
    + (rows || '<p style="color:var(--muted);text-align:center;font-size:13px">Nenhum registro ainda.</p>')
    + '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function(e) { if (e.target === ov) ov.remove(); });
}

function _getDailyTasks(dateStr) {
  var allDays  = _loadJson('daily_tasks', {});
  var dayTasks = (allDays[dateStr] || []).map(function(t) { return Object.assign({}, t); });
  var recurring = _loadJson('recurring_tasks', []);
  var d   = new Date(dateStr + 'T12:00:00');
  var dow = d.getDay();
  var dom = d.getDate();
  var changed = false;

  var beforePrune = dayTasks.length;
  dayTasks = dayTasks.filter(function(t) {
    if (!t.recorrId || t.feito) return true;
    var rt = recurring.find(function(x) { return x.id === t.recorrId; });
    if (!rt) return false;
    if (rt.ate && dateStr > rt.ate && !t.transferred) return false;
    return true;
  });
  if (dayTasks.length !== beforePrune) changed = true;

  recurring.forEach(function(rt) {

    if (rt.desde && dateStr < rt.desde) return;
    if (rt.ate && dateStr > rt.ate) return;

    var semanaOk = (rt.diasSemana || rt.dias || []).indexOf(dow) !== -1;
    var mesOk    = rt.diasMes
      ? rt.diasMes.indexOf(dom) !== -1
      : (rt.diaMes !== undefined ? rt.diaMes === dom : false);
    if (!semanaOk && !mesOk) return;
    var exists = dayTasks.some(function(t) { return t.recorrId === rt.id; });
    if (!exists) {
      dayTasks.push({ id: 'dt-' + Date.now() + Math.random().toString(36).slice(2,5), titulo: rt.titulo, feito: false, recorrId: rt.id });
      changed = true;
    }
  });
  if (changed) {
    var fresh = _loadJson('daily_tasks', {});
    fresh[dateStr] = dayTasks;
    _saveJson('daily_tasks', fresh);
  }
  return dayTasks;
}

function _dtDefinirFeito(dateStr, id, feito) {
  var allDays = _loadJson('daily_tasks', {});
  var tasks = allDays[dateStr] || [];
  var t = tasks.find(function(x) { return x.id === id; });
  if (t) {
    t.feito = !!feito;
    var hist = JSON.parse(localStorage.getItem('kb_history') || '[]');
    hist = hist.filter(function(h) { return h.id !== t.id; });
    if (t.feito) hist.push({ id: t.id, title: t.titulo, tagCls: null, tagLabel: null, date: dateStr, colName: 'Tarefas do dia' });
    localStorage.setItem('kb_history', JSON.stringify(hist));
  }
  allDays[dateStr] = tasks;
  _saveJson('daily_tasks', allDays);
  return t || null;
}

function _toggleDailyTask(dateStr, id) {
  var atual = (_loadJson('daily_tasks', {})[dateStr] || []).find(function(x) { return x.id === id; });
  _dtDefinirFeito(dateStr, id, atual ? !atual.feito : false);
}

function _deleteDailyTask(dateStr, id) {
  var allDays = _loadJson('daily_tasks', {});
  allDays[dateStr] = (allDays[dateStr] || []).filter(function(t) { return t.id !== id; });
  _saveJson('daily_tasks', allDays);
}

function _removeDtFromStorage(taskId, taskDate) {
  if (!taskDate) return;
  var allDays = _loadJson('daily_tasks', {});
  var tasks = allDays[taskDate] || [];
  var t = tasks.find(function(x) { return x.id === taskId; });
  if (!t) return;
  if (t.recorrId) {

    t.transferred = true;
  } else {
    allDays[taskDate] = tasks.filter(function(x) { return x.id !== taskId; });
  }
  _saveJson('daily_tasks', allDays);
}

function _syncDailyTaskFromKanban(card, done) {
  var dtId   = card.dataset && card.dataset.dailyTaskId;
  var dtDate = card.dataset && card.dataset.dailyTaskDate;
  if (!dtId || !dtDate) return;
  var allDays = _loadJson('daily_tasks', {});
  var tasks = allDays[dtDate] || [];
  var t = tasks.find(function(x) { return x.id === dtId; });
  if (!t) return;
  t.feito = done;
  t.transferred = !done;
  _saveJson('daily_tasks', allDays);

  var hist = JSON.parse(localStorage.getItem('kb_history') || '[]');
  hist = hist.filter(function(h) { return h.id !== t.id; });
  if (done) hist.push({ id: t.id, title: t.titulo, tagCls: null, tagLabel: null, date: dtDate, colName: 'Kanban' });
  localStorage.setItem('kb_history', JSON.stringify(hist));
}
