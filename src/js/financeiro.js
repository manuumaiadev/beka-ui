var transacoes       = JSON.parse(localStorage.getItem('ap_fin')     || '[]');
var contasBancarias  = JSON.parse(localStorage.getItem('ap_contas')  || '[]');
var fitidsImportados = JSON.parse(localStorage.getItem('ap_fitids')  || '[]');
var finMes  = new Date();
var finTab  = 'dash';

function _finViewActive() {
  if (typeof _currentScrollArea !== 'undefined') return _currentScrollArea === 'financeiro';
  var el = document.getElementById('vw-fin');
  return el && el.style.display !== 'none';
}
function saveFin()    { localStorage.setItem('ap_fin',    JSON.stringify(transacoes));      if (_finViewActive()) renderFin(); }
function saveContas() { localStorage.setItem('ap_contas', JSON.stringify(contasBancarias)); if (_finViewActive()) renderFin(); }
function saveFitids() { localStorage.setItem('ap_fitids', JSON.stringify(fitidsImportados)); }
function finNextId()  {
  return transacoes.length ? Math.max.apply(null, transacoes.map(function(t){ return t.id; })) + 1 : 1;
}

var FIN = {
  rendaTotal:     4300,
  rendaLiquida:   4100,
  pagDia05:       3500,
  pagDia20:       0,
  investAtual:    2500,
  investMeta:     10000,
  investAporte:   400,
  cartoes: [
    { nome: 'Banco Roxo', venc: 10, meses: { 1: 420, 2: 380, 3: 300, 4: 250, 5: 250, 6: 200, 7: 200, 8: 180, 9: 180, 10: 150, 11: 150, 12: 150 } },
    { nome: 'Banco Azul', venc: 15, meses: { 1: 120, 2: 120, 3: 90, 4: 90, 5: 60, 6: 60, 7: 60, 8: 40, 9: 40, 10: 40, 11: 0, 12: 0 } }
  ],
  parcelas: [
    { titulo: 'Notebook',        valor: 250, encerra: '12/2027', cartao: 'Banco Roxo' },
    { titulo: 'Curso de inglês', valor: 90,  encerra: '06/2027', cartao: 'Banco Azul' }
  ],
  fixos: [
    { titulo: 'Aluguel',    valor: 1300, ico: '🏠' },
    { titulo: 'Academia',   valor: 110,  ico: '💪' },
    { titulo: 'Internet',   valor: 99.9, ico: '🌐' },
    { titulo: 'Streaming',  valor: 39.9, ico: '🎬', alerta: 'ver se ainda usa' }
  ],
  limites: [
    { cat: 'Alimentação', catKey: 'alimenta', teto: 600, icon: '🛒' },
    { cat: 'Transporte',  catKey: 'transport', teto: 200, icon: '🚗' },
    { cat: 'Lazer',       catKey: 'lazer',    teto: 200, icon: '🎉' }
  ],
  projMeses: [
    { label: 'Próximo mês', cartoes: 540, obs: 'exemplo' },
    { label: 'Em 2 meses',  cartoes: 470, obs: 'exemplo' },
    { label: 'Em 3 meses',  cartoes: 390, obs: 'exemplo' }
  ]
};

var BANK_CODES = {
  '341':'Itaú','237':'Bradesco','001':'Banco do Brasil','033':'Santander',
  '104':'Caixa','260':'Nubank','336':'C6 Bank','077':'Inter',
  '212':'Banco Original','290':'PagBank','748':'Sicredi','756':'Sicoob',
  '237':'Bradesco','422':'Safra','070':'BRB','389':'Mercantil'
};

function triggerOFXImport() {
  var input = document.getElementById('ofxFileInput');
  if (!input) {
    input = document.createElement('input');
    input.type = 'file';
    input.id   = 'ofxFileInput';
    input.accept = '.ofx,.ofc,.OFX,.OFC';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', function() {
      if (!this.files || !this.files.length) return;
      var file = this.files[0];
      var reader = new FileReader();
      reader.onload = function(e) {
        try { importOFX(decodificarOFX(e.target.result), file.name); }
        catch(err) { showToast('Erro ao ler OFX: ' + err.message, 'error'); console.error(err); }
        input.value = '';
      };

      reader.readAsArrayBuffer(file);
    });
  }
  input.click();
}

function decodificarOFX(buf) {
  var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch (e) { return new TextDecoder('windows-1252').decode(bytes); }
}

var _CP1252 = { 0x20AC:0x80, 0x201A:0x82, 0x0192:0x83, 0x201E:0x84, 0x2026:0x85, 0x2020:0x86, 0x2021:0x87, 0x02C6:0x88, 0x2030:0x89, 0x0160:0x8A, 0x2039:0x8B,
  0x0152:0x8C, 0x017D:0x8E, 0x2018:0x91, 0x2019:0x92, 0x201C:0x93, 0x201D:0x94, 0x2022:0x95, 0x2013:0x96, 0x2014:0x97, 0x02DC:0x98, 0x2122:0x99,
  0x0161:0x9A, 0x203A:0x9B, 0x0153:0x9C, 0x017E:0x9E, 0x0178:0x9F };

function textoOFX(s) {
  s = String(s == null ? '' : s).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, function(m, e) {
    var k = e.toLowerCase();
    if (k === 'amp') return '&'; if (k === 'lt') return '<'; if (k === 'gt') return '>'; if (k === 'quot') return '"'; if (k === 'apos') return "'"; if (k === 'nbsp') return ' ';
    var n = k.charAt(1) === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
    return n > 31 && n < 1114112 ? String.fromCodePoint(n) : m;
  });
  if (/[\u00C2\u00C3][\u0080-\u00BF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013-\u203A\u20AC\u2122]/.test(s)) {
    try {
      var b = Array.prototype.map.call(s, function(c) { var n = c.charCodeAt(0); return _CP1252[n] || n; });
      if (b.every(function(n) { return n < 256; })) return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b));
    } catch (e) {   }
  }
  return s;
}

function _bancoDoOFX(text) {
  var m = text.match(/<BANKID>([^<\r\n]*)/i) || text.match(/<FID>([^<\r\n]*)/i);
  var id = m ? m[1].trim() : '';
  if (id) return id;
  var org = (text.match(/<ORG>([^<\r\n]*)/i) || [])[1] || '';
  if (/nubank|nu pagamentos/i.test(org)) return '260';
  if (/\bc6\b/i.test(org)) return '336';
  return '';
}

function parseOFX(raw) {

  var text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  var start = text.search(/<OFX>/i);
  if (start !== -1) text = text.slice(start);

  function tagVal(tag, src) {
    var re = new RegExp('<' + tag + '>([^<\\r\\n]*)', 'i');
    var m  = (src || text).match(re);
    return m ? m[1].trim() : null;
  }

  function parseDate(d) {
    if (!d) return '';
    d = d.replace(/[\[<][^>\]]*[\]>]/g, '').trim();
    if (d.length >= 8) {
      return d.slice(6,8) + '/' + d.slice(4,6) + '/' + d.slice(0,4);
    }
    return '';
  }

  var isCreditCard = /<CREDITCARDMSGSRSV1>/i.test(text) || /<CCSTMTRS>/i.test(text);
  var bankId   = _bancoDoOFX(text);
  var acctId   = tagVal('ACCTID') || '';
  var acctType = isCreditCard ? 'CREDITCARD' : (tagVal('ACCTTYPE') || 'CHECKING');
  var bankName = BANK_CODES[bankId] || (bankId ? 'Banco ' + bankId : 'Banco Importado');

  var saldo = null, saldoData = '';
  var balMatch = text.match(/<LEDGERBAL>([\s\S]*?)(?:<\/LEDGERBAL>|<[A-Z])/i);
  if (balMatch) {
    var balAmt  = tagVal('BALAMT',  balMatch[1]);
    var balDate = tagVal('DTASOF',  balMatch[1]);
    if (balAmt !== null) saldo = parseFloat(balAmt.replace(',','.'));
    saldoData = parseDate(balDate);
  }

  var txs = [];
  var trnRe = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  var m;
  while ((m = trnRe.exec(text)) !== null) {
    var b     = m[1];
    var amt   = parseFloat((tagVal('TRNAMT', b) || '0').replace(',','.'));
    var fitid = tagVal('FITID', b) || '';
    var memo  = textoOFX(tagVal('MEMO',  b) || tagVal('NAME', b) || '');
    var dt    = parseDate(tagVal('DTPOSTED', b));
    txs.push({
      tipo:   amt >= 0 ? 'receita' : 'despesa',
      valor:  Math.abs(amt),
      titulo: memo, data: dt, fitid: fitid
    });
  }

  return { bankName, bankId, acctId, acctType, isCreditCard, saldo, saldoData, txs };
}

function importOFX(raw, filename) {
  var parsed = parseOFX(raw);

  var bancoId = typeof BekaFinanceiro !== 'undefined' ? BekaFinanceiro.bancoParaImportar(parsed.bankId) : null;
  if (typeof BekaFinanceiro !== 'undefined' && !bancoId) return;

  var conta = contasBancarias.find(function(c) {
    return c.acctId === parsed.acctId && c.bankId === parsed.bankId;
  });
  if (!conta) {
    conta = {
      id: (contasBancarias.length ? Math.max.apply(null, contasBancarias.map(function(c){ return c.id; })) + 1 : 1),
      nome:    parsed.bankName + (parsed.isCreditCard ? ' (Crédito)' : ''),
      bankId:  parsed.bankId,
      acctId:  parsed.acctId,
      tipo:    parsed.acctType,
      saldo:   null,
      saldoData: ''
    };
    contasBancarias.push(conta);
  }
  if (bancoId && !conta.bancoId) conta.bancoId = bancoId;
  bancoId = conta.bancoId || bancoId;
  conta.ultimaImportacao = (typeof bekaHojeISO === 'function' ? bekaHojeISO() : new Date().toISOString().slice(0, 10));

  function _aaaammdd(d) { var p = String(d || '').split('/'); return p.length === 3 ? p[2] + p[1] + p[0] : ''; }
  if (parsed.saldo !== null && (!conta.saldoData || _aaaammdd(parsed.saldoData) >= _aaaammdd(conta.saldoData))) {
    conta.saldo     = parsed.saldo;
    conta.saldoData = parsed.saldoData;
    conta.saldoManual = false;
  }
  saveContas();

  var novas = 0, duplicadas = 0, juntadas = 0, pendentes = [];
  function chaveDe(t) {

    return t.fitid ? (parsed.isCreditCard ? (bancoId || '') + ':cc:' + t.fitid : (!bancoId || bancoId === 'c6' ? t.fitid : bancoId + ':' + t.fitid)) : '';
  }
  function adicionar(t, chave) {
    transacoes.push({
      id:        finNextId(),
      tipo:      t.tipo,
      titulo:    t.titulo,
      valor:     t.valor,
      categoria: (typeof BekaFinanceiro !== 'undefined' ? BekaFinanceiro.sugerir(t.titulo, t.tipo, { cartao: parsed.isCreditCard, bancoId: bancoId }) : ''),
      catAuto:   true,
      data:      t.data,
      banco:     conta.nome,
      contaId:   conta.id,
      bancoId:   bancoId || undefined,
      fitid:     t.fitid || null
    });
    if (chave) fitidsImportados.push(chave);
  }

  function juntar(m, t, chave) {
    m.fitid = t.fitid || null; m.contaId = conta.id; m.banco = conta.nome; m.data = t.data;
    if (bancoId) m.bancoId = bancoId;
    if (chave) fitidsImportados.push(chave);
  }
  var lista = [], reclamados = {};
  parsed.txs.forEach(function(t) {
    var chave = chaveDe(t);
    if (chave && fitidsImportados.indexOf(chave) !== -1) { duplicadas++; return; }
    var cand = finLancamentosManuais(t, bancoId);
    cand.forEach(function(c) { reclamados[c.id] = (reclamados[c.id] || 0) + 1; });
    lista.push({ t: t, chave: chave, cand: cand });
  });
  lista.forEach(function(x) {
    if (x.cand.length === 1 && reclamados[x.cand[0].id] === 1) { juntar(x.cand[0], x.t, x.chave); juntadas++; }
    else if (x.cand.length) pendentes.push(x);
    else { adicionar(x.t, x.chave); novas++; }
  });
  var recemChegadas = transacoes.slice(transacoes.length - novas);
  saveFin();
  saveFitids();

  var msg = novas + ' transações importadas de ' + parsed.bankName;
  if (duplicadas) msg += ' (' + duplicadas + ' já existiam)';
  if (juntadas) msg += ' · ' + juntadas + (juntadas === 1 ? ' juntada com um lançamento seu' : ' juntadas com lançamentos seus');
  if (pendentes.length) msg += ' · ' + pendentes.length + ' para você confirmar';
  showToast(msg, 'success');
  renderFin();

  if (novas && typeof BekaFinanceiro !== 'undefined') BekaFinanceiro.refinarComBeka(recemChegadas);

  if (parsed.isCreditCard && typeof BekaFinanceiro !== 'undefined' && BekaFinanceiro.preencherFatura) {
    var devido = parsed.saldo ? Math.abs(parsed.saldo) : parsed.txs.reduce(function(s, t) { return s + (t.tipo === 'despesa' ? 1 : -1) * (parseFloat(t.valor) || 0); }, 0);
    BekaFinanceiro.preencherFatura(bancoId, devido);
  }

  var NAO = 'Não, é outra transação';
  (function perguntar(i) {
    if (i >= pendentes.length) return;
    var x = pendentes[i], livres = x.cand.filter(function(c) { return !c.fitid; });
    function seguir() { saveFin(); saveFitids(); renderFin(); perguntar(i + 1); }
    if (!livres.length || typeof openFormModal !== 'function') { adicionar(x.t, x.chave); seguir(); return; }
    var opcoes = livres.map(function(c, k) { return (k + 1) + ' · ' + (c.titulo || 'sem descrição') + ' · ' + c.data; });
    openFormModal('Você já lançou esta à mão?', [
      { id: 'qual', label: 'No extrato: ' + (x.t.titulo || '') + ' · R$ ' + String(x.t.valor).replace('.', ',') + ' · ' + x.t.data + '. É o mesmo que qual lançamento seu?', type: 'select', options: opcoes.concat([NAO]), defaultValue: opcoes[0] }
    ], function(v) {
      var k = opcoes.indexOf(v.qual);
      if (k >= 0) juntar(livres[k], x.t, x.chave); else adicionar(x.t, x.chave);
      seguir();
    });
  })(0);
}

function finLancamentosManuais(t, bancoId) {
  function dia(d) { var p = String(d || '').split('/'); return p.length === 3 ? Date.UTC(+p[2], +p[1] - 1, +p[0]) / 86400000 : NaN; }
  var alvo = Math.round((parseFloat(t.valor) || 0) * 100), d0 = dia(t.data);
  return transacoes.filter(function(m) {
    return !m.fitid && !m.contaId && m.tipo === t.tipo && Math.round((parseFloat(m.valor) || 0) * 100) === alvo &&
      (!m.bancoId || !bancoId || m.bancoId === bancoId) && Math.abs(dia(m.data) - d0) <= 3;
  });
}

function pedirRevisaoBeka() {
  if (!getKey()) { showToast('Configure a chave Claude primeiro', 'error'); return; }

  var now = new Date();
  var ano = now.getFullYear();
  var mes = now.getMonth();
  var MESES_NOME = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

  var doMes = transacoes.filter(function(t) {
    if (!t.data) return false;
    var p = t.data.split('/');
    return p.length === 3 && parseInt(p[2]) === ano && parseInt(p[1]) - 1 === mes;
  });

  var totalRec  = doMes.filter(function(t){ return t.tipo === 'receita'; })
                       .reduce(function(s,t){ return s + (parseFloat(t.valor)||0); }, 0);
  var totalDesp = doMes.filter(function(t){ return t.tipo === 'despesa'; })
                       .reduce(function(s,t){ return s + (parseFloat(t.valor)||0); }, 0);

  var porCat = {};
  doMes.filter(function(t){ return t.tipo === 'despesa'; }).forEach(function(t) {
    var cat = t.categoria || t.banco || 'Outros';
    porCat[cat] = (porCat[cat] || 0) + (parseFloat(t.valor)||0);
  });
  var catStr = Object.keys(porCat).sort(function(a,b){ return porCat[b]-porCat[a]; })
    .slice(0, 8).map(function(k){ return k + ' R$' + porCat[k].toFixed(2); }).join(', ')
    || 'nenhuma categorizada';

  var saldosStr = contasBancarias.length
    ? contasBancarias.map(function(c){ return c.nome + ' R$' + (c.saldo !== null ? c.saldo.toFixed(2) : '?'); }).join(', ')
    : 'sem contas importadas ainda';

  var prompt = 'Revisão financeira de ' + MESES_NOME[mes] + '/' + ano + ':\n'
    + '- Receitas: R$' + totalRec.toFixed(2) + '\n'
    + '- Despesas: R$' + totalDesp.toFixed(2) + '\n'
    + '- Saldo do mês: R$' + (totalRec - totalDesp).toFixed(2) + '\n'
    + '- Top gastos: ' + catStr + '\n'
    + '- Saldos bancários: ' + saldosStr + '\n\n'
    + 'Me dê uma análise direta: o que está indo bem, o que precisa de atenção, e 3 ações práticas para esta semana. '
    + 'Seja específica com os valores. Pode usar bullet points. Máximo 10 linhas.';

  var sys = 'Você é a Becca, assistente financeira pessoal de ' + getUserName() + '. '
    + 'Fale de forma amigável mas direta. Use os dados reais fornecidos. '
    + 'Dê dicas práticas e gentis.';

  var box = document.getElementById('bekaFinBox');
  if (!box) {

    renderFin();
    box = document.getElementById('bekaFinBox');
  }
  if (box) {
    box.style.display = 'block';
    box.innerHTML = '<div class="beka-fin-loading">💭 Beka está analisando...</div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  _bekaClienteAPI().messages.create({

    model: 'claude-haiku-5-5',
    max_tokens: 2000,
    output_config: { effort: 'low' },
    system: sys,
    messages: [{ role: 'user', content: prompt }]
  }, { funcao: 'financeiro' }).then(function(data) {
    try {
      if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(data, 'financeiro', 'claude-haiku-5-5');

      var resp = (data.content || []).filter(function(b) { return b && b.type === 'text'; })
        .map(function(b) { return b.text; }).join('\n').trim() || 'Sem resposta.';
      if (box) {
        var dataStr = now.toLocaleDateString('pt-BR', { weekday:'long', day:'2-digit', month:'long' });
        box.innerHTML = '<div class="beka-fin-header">'
          + '<span class="beka-fin-ico">💬</span>'
          + '<span class="beka-fin-title">Orientação da Beka</span>'
          + '<span class="beka-fin-date">' + dataStr + '</span>'
          + '</div>'
          + '<div class="beka-fin-text">' + _escHtml(resp).replace(/\n/g, '<br>') + '</div>';

        localStorage.setItem('ap_beka_fin', JSON.stringify({ text: resp, date: dataStr }));
      }
    } catch(e) {
      if (box) box.innerHTML = '<div class="beka-fin-error">Erro ao processar resposta.</div>';
    }
  }).catch(function(e) {
    if (box) box.innerHTML = '<div class="beka-fin-error">Erro de conexão: ' + _escHtml(e.message) + '</div>';
  });
}

function renderFin() {

  if (typeof BekaFinanceiro !== 'undefined') { BekaFinanceiro.redesenhar(); return; }
  var el = document.getElementById('finView');
  if (!el) return;

  var h = '<div class="fin-tabs">'
    + '<button class="fin-tab' + (finTab === 'dash' ? ' fin-tab-act' : '') + '"' + Acoes.html('finSetTab', ['dash']) + '>Visão Geral</button>'
    + '<button class="fin-tab' + (finTab === 'tx'   ? ' fin-tab-act' : '') + '"' + Acoes.html('finSetTab', ['tx']) + '>Transações</button>'
    + '</div>';

  h += finTab === 'dash' ? renderDash() : renderTx();
  el.innerHTML = h;
}

function finSetTab(t) { finTab = t; renderFin(); }

function renderDash() {
  var now  = new Date();
  var mes  = now.getMonth() + 1;
  var hoje = now.getDate();
  var h    = '';

  var saved = (function() { try { return JSON.parse(localStorage.getItem('ap_beka_fin')); } catch(e) { return null; } })();
  h += '<div id="bekaFinBox" class="beka-fin-box"' + (saved ? '' : ' style="display:none"') + '>';
  if (saved) {
    h += '<div class="beka-fin-header">'
      + '<span class="beka-fin-ico">💬</span>'
      + '<span class="beka-fin-title">Orientação da Beka</span>'
      + '<span class="beka-fin-date">' + _escHtml(saved.date || '') + '</span>'
      + '</div>'
      + '<div class="beka-fin-text">' + _escHtml(saved.text || '').replace(/\n/g, '<br>') + '</div>';
  }
  h += '</div>';

  if (contasBancarias.length) {
    h += '<div class="dash-section">'
      + '<div class="dash-sec-title">🏦 Saldos bancários</div>'
      + '<div class="dash-contas">';
    contasBancarias.forEach(function(c) {
      var isNeg = c.saldo !== null && c.saldo < 0;
      var isCred = c.tipo === 'CREDITCARD';
      h += '<div class="dash-conta' + (isNeg && !isCred ? ' dash-conta-neg' : '') + '">'
        + '<div class="dash-conta-left">'
        +   '<div class="dash-conta-ico">' + (isCred ? '💳' : '🏦') + '</div>'
        +   '<div>'
        +     '<div class="dash-conta-nome">' + c.nome + '</div>'
        +     (c.saldoData ? '<div class="dash-conta-data">atualizado ' + c.saldoData + '</div>' : '')
        +   '</div>'
        + '</div>'
        + '<div class="dash-conta-saldo' + (isNeg ? ' dash-conta-saldo-neg' : (isCred && c.saldo !== null && c.saldo > 0 ? ' dash-conta-saldo-deb' : ' dash-conta-saldo-pos')) + '">'
        +   (c.saldo !== null ? finFmt(c.saldo) : '—')
        + '</div>'
        + '</div>';
    });
    h += '</div>'
      + '<div class="dash-conta-hint">💡 Importe um novo OFX para atualizar o saldo</div>'
      + '</div>';
  } else {
    h += '<div class="dash-section">'
      + '<div class="dash-sec-title">🏦 Saldos bancários</div>'
      + '<div class="dash-alert dash-info">Importe um arquivo OFX do seu banco para ver o saldo aqui.</div>'
      + '</div>';
  }

  var proxPag = hoje < 5 ? { dia: 5, val: FIN.pagDia05 } : hoje < 20 ? { dia: 20, val: FIN.pagDia20 } : null;
  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">💰 Renda mensal</div>'
    + '<div class="dash-row">'
    + dashMiniCard('Renda total', finFmt(FIN.rendaTotal), 'pos')
    + dashMiniCard('Líquida real', finFmt(FIN.rendaLiquida), 'neu')
    + dashMiniCard('Vale combust.', 'R$ 200,00', 'neu')
    + '</div>'
    + (proxPag ? '<div class="dash-alert dash-info" style="margin-top:8px">📅 Próx. pagamento: dia ' + proxPag.dia + ' — ' + finFmt(proxPag.val) + '</div>' : '')
    + '</div>';

  var totalMes = FIN.cartoes.reduce(function(s, c) { return s + (c.meses[mes] || 0); }, 0);
  var urgente  = mes === 4;
  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">💳 Cartões — vencimento dia 10</div>'
    + (urgente ? '<div class="dash-alert dash-danger">⚠️ Pagar AGORA! Total abril: ' + finFmt(totalMes) + '</div>' : '')
    + '<div class="dash-cards-list">';
  FIN.cartoes.forEach(function(c) {
    h += '<div class="dash-cc">'
      + '<span class="dash-cc-name">' + c.nome + '</span>'
      + '<div class="dash-cc-vals">';
    [mes, mes+1, mes+2].forEach(function(m, i) {
      var v = c.meses[m] || 0;
      var MESES_S = ['','Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
      h += '<div class="dash-cc-col' + (i === 0 ? ' dash-cc-cur' : '') + '">'
        + '<div class="dash-cc-ml">' + (MESES_S[m] || '') + '</div>'
        + '<div class="dash-cc-mv' + (v === 0 ? ' dash-cc-zero' : '') + '">' + finFmt(v) + '</div>'
        + '</div>';
    });
    h += '</div></div>';
  });
  h += '</div></div>';

  var pctInv = Math.min(100, Math.round((FIN.investAtual / FIN.investMeta) * 100));
  var faltaInv = FIN.investMeta - FIN.investAtual;
  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">📈 Reserva de emergência</div>'
    + '<div class="dash-invest-row">'
    +   '<div class="dash-invest-vals">'
    +     '<span class="dash-invest-cur">' + finFmt(FIN.investAtual) + '</span>'
    +     '<span class="dash-invest-meta">meta: ' + finFmt(FIN.investMeta) + '</span>'
    +   '</div>'
    +   '<span class="dash-invest-pct">' + pctInv + '%</span>'
    + '</div>'
    + '<div class="fin-bar-track" style="margin:6px 0 4px">'
    +   '<div class="fin-bar-fill" style="width:' + pctInv + '%"></div>'
    + '</div>'
    + '<div class="dash-invest-sub">Aporte mensal · falta ' + finFmt(faltaInv) + ' (~' + Math.ceil(faltaInv/FIN.investAporte) + ' meses)</div>'
    + '</div>';

  var gastosMes = transacoes.filter(function(t) {
    if (t.tipo !== 'despesa' || !t.data) return false;
    var p = t.data.split('/');
    return p.length === 3 && parseInt(p[2]) === now.getFullYear() && parseInt(p[1]) - 1 === now.getMonth();
  });

  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">📊 Limites de gasto — ' + ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][now.getMonth()] + '</div>'
    + '<div class="dash-limits">';
  FIN.limites.forEach(function(l) {
    var gasto = gastosMes.filter(function(t) {
      var cat = (t.categoria || t.titulo || '').toLowerCase();
      return cat.indexOf(l.catKey) !== -1;
    }).reduce(function(s,t){ return s + (parseFloat(t.valor)||0); }, 0);
    var pct = Math.min(100, Math.round((gasto / l.teto) * 100));
    var cls = pct > 90 ? 'fin-bar-danger' : pct > 70 ? 'fin-bar-warn' : '';
    h += '<div class="dash-limit-row">'
      + '<div class="dash-limit-top">'
      +   '<span>' + l.icon + ' ' + l.cat + '</span>'
      +   '<span class="dash-limit-vals' + (pct > 90 ? ' dash-red' : '') + '">'
      +     finFmt(gasto) + ' / ' + finFmt(l.teto)
      +   '</span>'
      + '</div>'
      + '<div class="fin-bar-track"><div class="fin-bar-fill ' + cls + '" style="width:' + pct + '%"></div></div>'
      + '</div>';
  });
  h += '</div></div>';

  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">🗂 Parcelas em aberto</div>'
    + '<div class="dash-parcelas">';
  FIN.parcelas.forEach(function(p) {
    var enc = p.encerra.split('/');
    var encDate = new Date(parseInt(enc[1]), parseInt(enc[0]) - 1, 1);
    var diff = (encDate.getFullYear() - now.getFullYear()) * 12 + (encDate.getMonth() - now.getMonth());
    h += '<div class="dash-parc' + (diff <= 1 ? ' dash-parc-soon' : '') + '">'
      + '<div class="dash-parc-body">'
      +   '<div class="dash-parc-t">' + p.titulo + '</div>'
      +   '<div class="dash-parc-sub">' + p.cartao + ' · encerra ' + p.encerra + '</div>'
      + '</div>'
      + '<div class="dash-parc-val">- ' + finFmt(p.valor) + '/mês</div>'
      + '</div>';
  });
  h += '</div></div>';

  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">🔮 Projeção de cartões</div>'
    + '<div class="dash-proj">';
  FIN.projMeses.forEach(function(pm) {
    h += '<div class="dash-proj-row">'
      + '<span class="dash-proj-label">' + pm.label + '</span>'
      + '<span class="dash-proj-val">' + finFmt(pm.cartoes) + '</span>'
      + '<span class="dash-proj-obs">' + pm.obs + '</span>'
      + '</div>';
  });
  h += '</div></div>';

  var totalFixo = FIN.fixos.reduce(function(s,f){ return s + f.valor; }, 0);
  h += '<div class="dash-section">'
    + '<div class="dash-sec-title">📌 Gastos fixos <span class="dash-sec-total">' + finFmt(totalFixo) + '/mês</span></div>'
    + '<div class="dash-fixos">';
  FIN.fixos.forEach(function(f) {
    h += '<div class="dash-fixo' + (f.alerta ? ' dash-fixo-warn' : '') + '">'
      + '<span class="dash-fixo-ico">' + f.ico + '</span>'
      + '<span class="dash-fixo-t">' + f.titulo + (f.alerta ? ' <span class="dash-fixo-tag">' + f.alerta + '</span>' : '') + '</span>'
      + '<span class="dash-fixo-v">' + finFmt(f.valor) + '</span>'
      + '</div>';
  });
  h += '</div></div>';

  return h;
}

function renderTx() {
  var ano = finMes.getFullYear();
  var mes = finMes.getMonth();
  var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
               'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  var doMes = transacoes.filter(function(t) {
    if (!t.data) return false;
    var p = t.data.split('/');
    return p.length === 3 && parseInt(p[2]) === ano && parseInt(p[1]) - 1 === mes;
  });

  var receitas = doMes.filter(function(t){ return t.tipo === 'receita'; })
                      .reduce(function(s,t){ return s + (parseFloat(t.valor)||0); }, 0);
  var despesas = doMes.filter(function(t){ return t.tipo === 'despesa'; })
                      .reduce(function(s,t){ return s + (parseFloat(t.valor)||0); }, 0);

  var h = '<div class="fin-nav">'
    + '<button class="fin-nav-btn" data-acao="finPrevMes">‹</button>'
    + '<span class="fin-nav-label">' + MESES[mes] + ' ' + ano + '</span>'
    + '<button class="fin-nav-btn" data-acao="finNextMes">›</button>'
    + '</div>';

  h += '<div class="fin-summary">'
    + finSummaryCard('Saldo', receitas - despesas, (receitas - despesas) >= 0 ? 'pos' : 'neg', '💰')
    + finSummaryCard('Receitas', receitas, 'pos', '↑')
    + finSummaryCard('Despesas', despesas, 'neg', '↓')
    + '</div>';

  if (receitas > 0 || despesas > 0) {
    var base = receitas || despesas;
    var pct  = Math.min(100, Math.round((despesas / base) * 100));
    h += '<div class="fin-bar-wrap">'
      + '<div class="fin-bar-label"><span>Gasto do mês</span><span>' + pct + '%</span></div>'
      + '<div class="fin-bar-track"><div class="fin-bar-fill' + (pct > 90 ? ' fin-bar-danger' : pct > 70 ? ' fin-bar-warn' : '') + '" style="width:' + pct + '%"></div></div>'
      + '</div>';
  }

  if (!doMes.length) {
    h += '<div class="fin-empty"><div class="fin-empty-ico">💸</div><div>Nenhuma transação em ' + MESES[mes] + '.</div>'
      + '<div style="font-size:.72rem;opacity:.6;margin-top:4px">Importe um OFX ou adicione manualmente.</div></div>';
  } else {
    var sorted = doMes.slice().sort(function(a, b) { return (b.data||'') > (a.data||'') ? 1 : -1; });
    var byDate = {}, dateOrder = [];
    sorted.forEach(function(t) {
      var key = t.data || 'Sem data';
      if (!byDate[key]) { byDate[key] = []; dateOrder.push(key); }
      byDate[key].push(t);
    });
    h += '<div class="fin-list">';
    dateOrder.forEach(function(d) {
      h += '<div class="fin-date-sep">' + finFormatDate(d) + '</div>';
      byDate[d].forEach(function(t) { h += finTxCard(t); });
    });
    h += '</div>';
  }
  return h;
}

function finSummaryCard(label, valor, cls, ico) {
  return '<div class="fin-card fin-card-' + cls + '">'
    + '<div class="fin-card-ico">' + ico + '</div>'
    + '<div class="fin-card-body">'
    +   '<div class="fin-card-label">' + label + '</div>'
    +   '<div class="fin-card-val">' + finFmt(valor) + '</div>'
    + '</div></div>';
}

function dashMiniCard(label, val, cls) {
  return '<div class="dash-mini dash-mini-' + cls + '">'
    + '<div class="dash-mini-label">' + label + '</div>'
    + '<div class="dash-mini-val">' + val + '</div>'
    + '</div>';
}

function finTxCard(t) {
  var isRec = t.tipo === 'receita';
  return '<div class="fin-tx fin-tx-' + t.tipo + '"' + Acoes.html('editTransacao', [Number(t.id)]) + ' style="cursor:pointer">'
    + '<div class="fin-tx-ico">' + finIco(t.categoria || t.titulo, isRec) + '</div>'
    + '<div class="fin-tx-body">'
    +   '<div class="fin-tx-title">' + (t.titulo || '(sem descrição)') + '</div>'
    +   '<div class="fin-tx-cat">' + [t.categoria, t.banco].filter(Boolean).join(' · ') + '</div>'
    + '</div>'
    + '<div class="fin-tx-right">'
    +   '<div class="fin-tx-val fin-tx-val-' + t.tipo + '">' + (isRec ? '+' : '-') + ' ' + finFmt(t.valor) + '</div>'
    +   '<button class="fin-tx-del"' + Acoes.html('removeTransacao', [Number(t.id)]) + ' data-parar title="Remover">✕</button>'
    + '</div></div>';
}

function finIco(str, isRec) {
  if (!str) return isRec ? '💚' : '🔴';
  var c = str.toLowerCase();
  if (c.indexOf('alimenta') !== -1 || c.indexOf('mercado') !== -1 || c.indexOf('supermerc') !== -1) return '🛒';
  if (c.indexOf('transporte') !== -1 || c.indexOf('uber') !== -1 || c.indexOf('combustiv') !== -1)  return '🚗';
  if (c.indexOf('saude') !== -1 || c.indexOf('saúde') !== -1 || c.indexOf('farmac') !== -1)         return '💊';
  if (c.indexOf('lazer') !== -1 || c.indexOf('entrete') !== -1 || c.indexOf('cinema') !== -1)       return '🎬';
  if (c.indexOf('salario') !== -1 || c.indexOf('salário') !== -1 || c.indexOf('renda') !== -1)      return '💼';
  if (c.indexOf('invest') !== -1 || c.indexOf('poupan') !== -1 || c.indexOf('cdb') !== -1)          return '📈';
  if (c.indexOf('pet') !== -1 || c.indexOf('cobasi') !== -1 || c.indexOf('petlove') !== -1)         return '🐾';
  if (c.indexOf('shopee') !== -1 || c.indexOf('roupa') !== -1 || c.indexOf('calcado') !== -1)       return '👗';
  if (c.indexOf('restaur') !== -1 || c.indexOf('ifood') !== -1 || c.indexOf('delivery') !== -1)     return '🍽️';
  if (c.indexOf('academia') !== -1 || c.indexOf('gym') !== -1)                                      return '💪';
  return isRec ? '💚' : '🔴';
}

function finFmt(val) {
  var n = parseFloat(val) || 0;
  return 'R$ ' + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function finFormatDate(d) {
  if (!d || d === 'Sem data') return 'Sem data';
  var p = d.split('/');
  if (p.length < 3) return d;
  var dt = new Date(p[2], p[1]-1, p[0]);
  var today = new Date(); today.setHours(0,0,0,0);
  var dtC   = new Date(dt); dtC.setHours(0,0,0,0);
  var diff  = (today - dtC) / 86400000;
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  return dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
}

function finPrevMes() { finMes = new Date(finMes.getFullYear(), finMes.getMonth() - 1, 1); renderFin(); }
function finNextMes() { finMes = new Date(finMes.getFullYear(), finMes.getMonth() + 1, 1); renderFin(); }

function finAdicionarTransacao(d) {
  var t = { id: finNextId(), tipo: d.tipo || 'despesa', titulo: d.titulo, valor: d.valor, categoria: d.categoria, data: d.data || '', bancoId: d.bancoId || undefined };
  transacoes.push(t);
  saveFin();
  return t;
}
function finAtualizarTransacao(id, campos) {
  var t = transacoes.find(function(x){ return x.id === id; });
  if (!t) return null;
  Object.assign(t, campos);
  saveFin();
  return t;
}
function finRemoverTransacao(id) {
  var t = transacoes.find(function(x){ return x.id === id; });
  transacoes = transacoes.filter(function(x){ return x.id !== id; });
  saveFin();
  return t || null;
}

function _finEscHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function _finCampoCategoria(atual) {
  var cats = (typeof BekaFinanceiro !== 'undefined' && BekaFinanceiro.categorias) ? BekaFinanceiro.categorias().slice() : [];
  if (atual && cats.indexOf(atual) < 0) cats.push(atual);
  var opcoes = [{ value: '', label: 'Sem categoria' }].concat(cats.map(function (c) { return { value: _finEscHtml(c), label: _finEscHtml(c) }; }));
  return { id: 'categoria', label: 'Categoria', type: 'select', options: opcoes, defaultValue: _finEscHtml(atual || '') };
}

function _finCampoBanco(atualId) {
  if (typeof BekaFinanceiro === 'undefined' || !BekaFinanceiro.bancos) return null;
  var bs = BekaFinanceiro.bancos();
  if (!bs.length) return null;
  var padrao = (atualId && bs.find(function (b) { return b.id === atualId; })) || BekaFinanceiro.bancoPadrao() || bs[0];
  return { id: 'banco', label: 'Banco', type: 'select', options: bs.map(function (b) { return { value: _finEscHtml(b.id), label: _finEscHtml(b.nome) }; }), defaultValue: _finEscHtml(padrao.id) };
}
function _finBancoEscolhido(v) {
  if (typeof BekaFinanceiro === 'undefined' || !BekaFinanceiro.bancos) return undefined;
  var b = BekaFinanceiro.bancos().find(function (x) { return x.id === v.banco; });
  return b ? b.id : undefined;
}
function _finValor(txt) { var n = parseFloat(String(txt || '').replace(',', '.')); return isFinite(n) && n > 0 ? n : null; }

function openNovaTransacao() {
  var hoje = bekaHojeISO();
  var campoBanco = _finCampoBanco((typeof BekaFinanceiro !== 'undefined' ? BekaFinanceiro.bancoSelecionado() : null));
  openFormModal('Nova Transação', [
    { id: 'tipo',      label: 'Tipo',       type: 'select', options: ['despesa','receita'], defaultValue: 'despesa' },
    { id: 'titulo',    label: 'Descrição',  placeholder: 'Ex: Almoço, Salário...' },
    { id: 'valor',     label: 'Valor (R$)', type: 'number', placeholder: '0,00' },
    _finCampoCategoria(''),
    campoBanco,
    { id: 'data',      label: 'Data',       type: 'date', defaultValue: hoje }
  ].filter(Boolean), function(v) {
    var valor = _finValor(v.valor);
    if (!valor) { showToast('Coloque o valor da transação', 'error'); return; }
    finAdicionarTransacao({
      tipo: v.tipo || 'despesa',
      titulo: v.titulo, valor: valor,
      categoria: v.categoria, data: v.data ? v.data.split('-').reverse().join('/') : '',
      bancoId: (campoBanco ? _finBancoEscolhido(v) : null) || (typeof BekaFinanceiro !== 'undefined' ? BekaFinanceiro.bancoSelecionado() : null) || undefined
    });
    renderFin();
    showToast('Transação adicionada!', 'success');
  });
}

function editTransacao(id) {
  id = Number(id);
  var t = transacoes.find(function(x){ return x.id === id; });
  if (!t) return;
  var di = '';
  if (t.data) { var p = t.data.split('/'); if (p.length === 3) di = p[2] + '-' + p[1].padStart(2,'0') + '-' + p[0].padStart(2,'0'); }

  var campoBanco = (t.fitid || t.contaId) ? null : _finCampoBanco(t.bancoId);
  openFormModal('Editar Transação', [
    { id: 'tipo',      label: 'Tipo',       type: 'select', options: ['despesa','receita'], defaultValue: t.tipo },
    { id: 'titulo',    label: 'Descrição',  defaultValue: _finEscHtml(t.titulo || '') },
    { id: 'valor',     label: 'Valor (R$)', type: 'number', defaultValue: t.valor || '' },
    _finCampoCategoria(t.categoria || ''),
    campoBanco,
    { id: 'data',      label: 'Data',       type: 'date', defaultValue: di }
  ].filter(Boolean), function(v) {
    var valor = _finValor(v.valor);
    if (!valor) { showToast('Coloque o valor da transação', 'error'); return; }
    var catAntes = t.categoria || '';
    var mud = {
      tipo: v.tipo || t.tipo, titulo: v.titulo, valor: valor,
      data: v.data ? v.data.split('-').reverse().join('/') : t.data
    };
    if (campoBanco && _finBancoEscolhido(v)) mud.bancoId = _finBancoEscolhido(v);
    finAtualizarTransacao(id, mud);

    if (v.categoria !== catAntes) {
      if (v.categoria && typeof BekaFinanceiro !== 'undefined') BekaFinanceiro.trocarCategoria(id, v.categoria);
      else finAtualizarTransacao(id, { categoria: v.categoria, catAuto: false });
    }
    renderFin();
    showToast('Atualizado!', 'success');
  });
}

function removeTransacao(id) {
  finRemoverTransacao(id);
  renderFin();
  showToast('Removido', 'success');
}

function finOfxAtrasados(hojeISO, dias) {
  dias = dias || 5;
  var hoje = Date.parse(hojeISO + 'T12:00:00'), out = [];
  contasBancarias.forEach(function(c) {
    var ult = c.ultimaImportacao;
    if (!ult) {
      transacoes.forEach(function(t) {
        var p = String(t.data || '').split('/');
        if (t.contaId !== c.id || p.length !== 3) return;
        var iso = p[2] + '-' + p[1] + '-' + p[0];
        if (iso > (ult || '')) ult = iso;
      });
    }
    if (!ult) return;
    var d = Math.round((hoje - Date.parse(ult + 'T12:00:00')) / 86400000);
    if (d >= dias) out.push({ nome: String(c.nome || 'Banco').replace(' (Crédito)', ' (cartão)'), dias: d });
  });
  return out.sort(function(a, b) { return b.dias - a.dias; });
}

(function() {
  var mudou = false;
  transacoes.forEach(function(t) { var n = textoOFX(t.titulo); if (n !== t.titulo) { t.titulo = n; mudou = true; } });
  if (mudou) { try { localStorage.setItem('ap_fin', JSON.stringify(transacoes)); } catch (e) {} }
})();

Acoes.permitir('finSetTab', 'finPrevMes', 'finNextMes', 'editTransacao', 'removeTransacao');
