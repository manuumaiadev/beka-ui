

var BekaFinanceiroAnalise = (function () {
  'use strict';

  function ehCartao(cat) { return cat === 'Cartão de crédito' || String(cat || '').indexOf('Cartão de crédito · ') === 0 || cat === 'Fatura do cartão'; }
  function cartaoDe(cat) { return String(cat || '').split(' · ')[1] || ''; }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  var JANELA = 3;
  var ACIMA = 1.2, ABAIXO = 0.8, MINIMO = 50;

  function arred(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function mesDe(data) { var p = String(data || '').split('/'); return p.length === 3 && p[2].length === 4 ? p[2] + '-' + p[1].padStart(2, '0') : ''; }
  function diaDe(data) { return parseInt(String(data || '').split('/')[0], 10) || 0; }
  function somaMes(m, n) { var p = m.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function valor(t) { return parseFloat(t.valor) || 0; }

  function coberto(cat, cartoes) {
    var c = norm(cartaoDe(cat));
    return c ? cartoes.nomes.indexOf(c) >= 0 || (cartoes.algum && !cartoes.nomes.length) : cartoes.algum;
  }
  function numeros(txs, m, ate, cartoes) {
    var r = { rec: 0, gastos: 0, fatura: 0, faturaSemExtrato: 0, aportes: 0, resgates: 0, porCat: {}, n: 0 };
    txs.forEach(function (t) {
      if (mesDe(t.data) !== m || diaDe(t.data) > ate) return;
      r.n++;
      var v = valor(t);
      if (ehCartao(t.categoria)) {
        if (t.tipo === 'despesa') { r.fatura += v; if (!coberto(t.categoria, cartoes)) r.faturaSemExtrato += v; }
        return;
      }
      if (t.tipo === 'receita') {
        if (t.categoria === 'Investimentos') r.resgates += v; else r.rec += v;
      } else if (t.categoria === 'Investimentos') r.aportes += v;
      else { r.gastos += v; var c = t.categoria || 'Outros'; r.porCat[c] = (r.porCat[c] || 0) + v; }
    });

    r.sobra = arred(r.rec - r.gastos - r.faturaSemExtrato);
    r.rec = arred(r.rec); r.gastos = arred(r.gastos); r.aportes = arred(r.aportes); r.resgates = arred(r.resgates); r.fatura = arred(r.fatura); r.faturaSemExtrato = arred(r.faturaSemExtrato);
    return r;
  }

  var RENDIMENTO_RE = /rendiment|rend\.? pago|juros sobre|rendimentos/i;
  function aaaammdd(data) { var p = String(data || '').split('/'); return p.length === 3 && p[2].length === 4 ? p[2] + p[1].padStart(2, '0') + p[0].padStart(2, '0') : ''; }
  function alvoAuto(c, caixinhas) {
    return caixinhas.find(function (x) { return x.bancoId === c.bancoId && x.auto !== false; });
  }

  function saldoCaixinha(c, txs, caixinhas, mes, ate) {
    var r = { aplicado: 0, resgatado: 0, aplicadoNoMes: 0, resgatadoNoMes: 0, doExtrato: 0 };
    var alvo = alvoAuto(c, caixinhas);
    if (c.auto !== false && alvo && alvo.id === c.id) {
      var desde = String(c.desde || '').replace(/-/g, '');
      txs.forEach(function (t) {
        if (t.bancoId !== c.bancoId || t.categoria !== 'Investimentos') return;
        var d = aaaammdd(t.data), v = valor(t);
        if (t.tipo === 'despesa') { if (d > desde) r.aplicado += v; if (mesDe(t.data) === mes && diaDe(t.data) <= ate) r.aplicadoNoMes += v; }
        else if (!RENDIMENTO_RE.test(t.titulo || '')) { if (d > desde) r.resgatado += v; if (mesDe(t.data) === mes && diaDe(t.data) <= ate) r.resgatadoNoMes += v; }
      });
    }
    r.doExtrato = arred(r.aplicado - r.resgatado);
    r.saldo = arred((parseFloat(c.saldo) || 0) + r.aplicado - r.resgatado);
    r.aplicado = arred(r.aplicado); r.resgatado = arred(r.resgatado); r.aplicadoNoMes = arred(r.aplicadoNoMes); r.resgatadoNoMes = arred(r.resgatadoNoMes);
    return r;
  }

  function calcular(d) {
    var txs = (d.transacoes || []).filter(function (t) { return mesDe(t.data); });
    var mes = d.mes, hoje = d.hoje || new Date().toISOString().slice(0, 10);
    var cc = (d.contas || []).filter(function (c) { return c.tipo === 'CREDITCARD'; }), bancos = d.bancos || [];
    var temCartao = {
      algum: cc.length > 0,
      nomes: cc.map(function (c) { var b = bancos.filter(function (x) { return x.id === c.bancoId; })[0]; return b ? norm(b.nome) : ''; }).filter(Boolean)
    };
    var parcial = mes === hoje.slice(0, 7);
    var refDia = parcial ? parseInt(hoje.slice(8), 10) : 31;
    var comDados = {};
    txs.forEach(function (t) { var m = mesDe(t.data); (comDados[m] = comDados[m] || []).push(diaDe(t.data)); });
    var todos = Object.keys(comDados).sort();

    var incompleto = null;
    if (todos.length && todos[0] < mes && Math.min.apply(null, comDados[todos[0]]) > 7) incompleto = todos[0];

    var base = [], lacunas = [];
    for (var i = 1; i <= JANELA; i++) {
      var m = somaMes(mes, -i);
      if (comDados[m] && m !== incompleto) base.push(m);
      else if (todos.some(function (x) { return x < m; }) && !comDados[m]) lacunas.push(m);
    }
    var n = base.length;
    var nivel = n === 0 ? 'nenhum' : n < JANELA ? 'curto' : 'ok';
    var avisos = [];
    if (n === 0) avisos.push('Ainda não dá pra comparar: preciso de pelo menos 1 mês anterior importado (o ideal são ' + JANELA + '). Importe o OFX dos meses anteriores.');
    else if (n < JANELA) avisos.push('Comparando com só ' + n + (n === 1 ? ' mês anterior' : ' meses anteriores') + ': com ' + JANELA + ' a comparação fica mais confiável.');
    if (lacunas.length) avisos.push('Faltam lançamentos em ' + lacunas.length + (lacunas.length === 1 ? ' mês' : ' meses') + ' do período (' + lacunas.join(', ') + '); eles não entram na média.');
    if (incompleto) avisos.push('O primeiro mês importado (' + incompleto + ') parece começar no meio, então ficou de fora da comparação.');

    var atual = numeros(txs, mes, refDia, temCartao);
    if (!atual.n) avisos.push('Não há lançamentos em ' + mes + '.');
    if (atual.faturaSemExtrato > 0) avisos.push('Falta importar a fatura do cartão (OFX): a fatura paga (R$ ' + atual.faturaSemExtrato.toFixed(2).replace('.', ',') + ') entra na sobra, mas não dá pra ver as categorias das compras.');

    var prev = base.map(function (m) { return numeros(txs, m, refDia, temCartao); });
    var cats = {};
    Object.keys(atual.porCat).forEach(function (c) { cats[c] = 1; });
    prev.forEach(function (p) { Object.keys(p.porCat).forEach(function (c) { cats[c] = 1; }); });
    var categorias = [];
    if (n >= 1) Object.keys(cats).forEach(function (c) {
      var a = atual.porCat[c] || 0, media = prev.reduce(function (s, p) { return s + (p.porCat[c] || 0); }, 0) / n, dif = a - media;
      var status = 'normal';
      if (media === 0 && a >= MINIMO && n >= 2) status = 'nova';
      else if (media > 0 && a > media * ACIMA && dif >= MINIMO) status = 'acima';
      else if (media > 0 && a < media * ABAIXO && -dif >= MINIMO) status = 'folga';
      categorias.push({ cat: c, atual: arred(a), media: arred(media), dif: arred(dif), pct: media > 0 ? Math.round(dif / media * 100) : null, status: status });
    });
    categorias.sort(function (x, y) { return y.dif - x.dif; });
    var acima = categorias.filter(function (c) { return c.status === 'acima' || c.status === 'nova'; });
    var folga = categorias.filter(function (c) { return c.status === 'folga'; }).reverse();
    var excesso = arred(acima.reduce(function (s, c) { return s + c.dif; }, 0));

    var porMes = todos.filter(function (m) { return m <= mes; }).slice(-6).map(function (m) {
      var x = numeros(txs, m, parcial && m === mes ? refDia : 31, temCartao);
      return { mes: m, rec: x.rec, gastos: x.gastos, sobra: x.sobra, aportes: x.aportes, resgates: x.resgates, parcial: m === hoje.slice(0, 7), incompleto: m === incompleto };
    });

    var cheios = base.map(function (m) { return numeros(txs, m, 31, temCartao); });
    var sobraMedia = n ? arred(cheios.reduce(function (s, x) { return s + x.sobra; }, 0) / n) : null;
    var aportesMedia = n ? arred(cheios.reduce(function (s, x) { return s + x.aportes; }, 0) / n) : null;
    var emAberto = (d.contasPagar || []).filter(function (c) { return !c.paga && !(c.fatura && temCartao.algum) && mesDe(String(c.venc || '').split('-').reverse().join('/')) === mes; });
    var aPagar = arred(emAberto.reduce(function (s, c) { return s + (parseFloat(c.valor) || 0); }, 0));
    var guardar = {
      sobraMedia: sobraMedia,
      podeGuardar: sobraMedia === null ? null : Math.max(0, sobraMedia),
      sobraAteAgora: atual.sobra,
      contasEmAberto: parcial ? aPagar : null,
      sobraPrevista: parcial ? arred(atual.sobra - aPagar) : null,
      comCorte: n && excesso > 0 ? arred(atual.sobra + excesso) : null
    };
    var invest = { aportes: atual.aportes, resgates: atual.resgates, liquido: arred(atual.aportes - atual.resgates), aportesMedia: aportesMedia,
      pctDaRenda: atual.rec > 0 ? Math.round(atual.aportes / atual.rec * 100) : null };

    var caixinhas = d.caixinhas || [];
    var separado = { total: 0, aplicadoNoMes: 0, resgatadoNoMes: 0, caixinhas: [] };
    caixinhas.forEach(function (c) {
      var x = saldoCaixinha(c, d.transacoes || [], caixinhas, mes, refDia);
      separado.caixinhas.push({ id: c.id, nome: c.nome, bancoId: c.bancoId, saldo: x.saldo, saldoInformado: arred(parseFloat(c.saldo) || 0), desde: c.desde || '', doExtrato: x.doExtrato,
        aplicadoNoMes: x.aplicadoNoMes, resgatadoNoMes: x.resgatadoNoMes, automatico: c.auto !== false });
      separado.total += x.saldo; separado.aplicadoNoMes += x.aplicadoNoMes; separado.resgatadoNoMes += x.resgatadoNoMes;
    });
    separado.total = arred(separado.total); separado.aplicadoNoMes = arred(separado.aplicadoNoMes); separado.resgatadoNoMes = arred(separado.resgatadoNoMes);

    var ccIds = {}; cc.forEach(function (c) { ccIds[c.id] = c; });
    var porCartao = {};
    function linhaCartao(nome) { var k = norm(nome) || 'sem'; return porCartao[k] = porCartao[k] || { nome: nome || 'Cartão sem nome definido', compras: 0, pago: 0 }; }
    txs.forEach(function (t) {
      if (mesDe(t.data) !== mes || diaDe(t.data) > refDia || t.tipo !== 'despesa') return;
      if (ehCartao(t.categoria)) linhaCartao(cartaoDe(t.categoria)).pago += valor(t);
      else if (t.contaId != null && ccIds[t.contaId]) { var b = bancos.filter(function (x) { return x.id === ccIds[t.contaId].bancoId; })[0]; linhaCartao(b ? b.nome : String(ccIds[t.contaId].nome || '').replace(' (Crédito)', '')).compras += valor(t); }
    });
    var cartoesAnalise = Object.keys(porCartao).map(function (k) { var x = porCartao[k]; return { nome: x.nome, compras: arred(x.compras), pago: arred(x.pago) }; })
      .sort(function (a, b) { return (b.compras + b.pago) - (a.compras + a.pago); });
    var pagoTotal = arred(cartoesAnalise.reduce(function (s, x) { return s + x.pago; }, 0));

    return { mes: mes, parcial: parcial, refDia: refDia, temCartao: temCartao.algum, cartoes: cartoesAnalise, pagoCartoes: pagoTotal, separado: separado,
      historico: { n: n, meses: base, lacunas: lacunas, incompleto: incompleto, nivel: nivel },
      atual: { rec: atual.rec, gastos: atual.gastos, sobra: atual.sobra, aportes: atual.aportes, resgates: atual.resgates },
      porMes: porMes, categorias: categorias, acima: acima, folga: folga, excesso: excesso, invest: invest, guardar: guardar, avisos: avisos };
  }

  function r$(v) { return 'R$ ' + Math.abs(Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function frases(a) {
    var f = [], n = a.historico.n, onde = a.escopo && a.escopo.id !== 'geral' ? ' (' + a.escopo.nome + ')' : '', quando = a.parcial ? 'Até agora' : 'No mês';
    if (a.atual.sobra >= 0) f.push(quando + onde + ': sobrou ' + r$(a.atual.sobra) + ' (entrou ' + r$(a.atual.rec) + ', saiu ' + r$(a.atual.gastos) + ').');
    else f.push(quando + onde + ': saiu ' + r$(-a.atual.sobra) + ' a mais do que entrou.');
    if (n >= 1) {
      a.acima.slice(0, 2).forEach(function (c) {
        f.push(c.status === 'nova' ? c.cat + ': ' + r$(c.atual) + ', nada nos meses anteriores.' : c.cat + ': ' + r$(c.atual) + ', ' + r$(c.dif) + ' acima da média.');
      });
      if (!a.acima.length) f.push('Nada acima do seu normal.');
    }
    if (a.guardar.podeGuardar !== null) f.push(a.guardar.sobraMedia > 0 ? 'Dá pra guardar cerca de ' + r$(a.guardar.sobraMedia) + ' por mês.' : 'Nos meses anteriores não sobrou para guardar.');
    if (a.guardar.sobraPrevista !== null && a.guardar.contasEmAberto > 0) f.push('Faltam ' + r$(a.guardar.contasEmAberto) + ' em contas a pagar; a sobra vai a ' + (a.guardar.sobraPrevista < 0 ? '− ' : '') + r$(a.guardar.sobraPrevista) + '.');
    if (a.cartoes && a.cartoes.length) f.push('Cartões: ' + a.cartoes.map(function (c) { return c.nome + ' ' + r$(c.compras) + ' em compras' + (c.pago ? ', ' + r$(c.pago) + ' pagos da conta' : ''); }).join('; ') + '. Pagar fatura não é gasto.');
    if (a.separado && a.separado.caixinhas.length) f.push('Dinheiro separado: ' + r$(a.separado.total) + ' em ' + a.separado.caixinhas.length + (a.separado.caixinhas.length === 1 ? ' caixinha' : ' caixinhas') + '. Isso não é gasto.');
    if (a.invest.aportes > 0) f.push('Investido: ' + r$(a.invest.aportes) + (a.invest.pctDaRenda !== null ? ' (' + a.invest.pctDaRenda + '% do que entrou)' : '') + '.');
    else f.push('Nada investido neste mês.');
    f.push('Onde investir é decisão sua.');
    return f;
  }

  function curtas(a) {
    var f = [], quando = a.parcial ? 'Até agora' : 'No mês';
    f.push(a.atual.sobra >= 0 ? quando + ': sobrou ' + r$(a.atual.sobra) + '.' : quando + ': saiu ' + r$(-a.atual.sobra) + ' a mais do que entrou.');
    if (a.historico.n >= 1 && a.acima.length) {
      var c = a.acima[0];
      f.push(c.status === 'nova' ? 'Gasto novo: ' + c.cat + ' (' + r$(c.atual) + ').' : 'Acima do normal: ' + c.cat + ' (' + r$(c.dif) + ' a mais).');
    }
    if (a.guardar.sobraMedia > 0) f.push('Dá pra guardar cerca de ' + r$(a.guardar.sobraMedia) + ' por mês.');
    return f;
  }

  function bancosDoApp() { try { return JSON.parse(localStorage.getItem('ap_bancos') || '[]'); } catch (e) { return []; } }
  function acharBanco(q) {
    var s = String(q == null ? '' : q).trim().toLowerCase();
    return bancosDoApp().find(function (b) { return b.id === q || b.nome.toLowerCase() === s || b.sigla.toLowerCase() === s; }) || null;
  }
  function doApp(mes, hoje, banco) {
    var cp = []; try { cp = JSON.parse(localStorage.getItem('ap_contas_pagar') || '[]'); } catch (e) {}
    var todas = window.transacoes || [], contas = window.contasBancarias || [];
    var b = banco && banco !== 'geral' ? acharBanco(banco) : null;
    if (banco && banco !== 'geral' && !b) return { erro: 'banco_desconhecido', bancos: bancosDoApp().map(function (x) { return x.nome; }) };
    var caixas = [];
    try { caixas = JSON.parse(localStorage.getItem('ap_caixinhas') || '[]'); } catch (e) {}
    var a;
    if (b) {

      a = calcular({ bancos: bancosDoApp(), transacoes: todas.filter(function (t) { return t.bancoId === b.id; }), contas: contas.filter(function (c) { return c.bancoId === b.id; }), contasPagar: [], caixinhas: caixas.filter(function (c) { return c.bancoId === b.id; }), mes: mes, hoje: hoje });
      a.escopo = { id: b.id, nome: b.nome };
    } else {
      a = calcular({ bancos: bancosDoApp(), transacoes: todas, contas: contas, contasPagar: cp, caixinhas: caixas, mes: mes, hoje: hoje });
      a.escopo = { id: 'geral', nome: 'Geral' };
      var lista = bancosDoApp();
      if (lista.length > 1) a.bancos = lista.map(function (x) {
        var r = calcular({ bancos: bancosDoApp(), transacoes: todas.filter(function (t) { return t.bancoId === x.id; }), contas: contas.filter(function (c) { return c.bancoId === x.id; }), contasPagar: [], mes: mes, hoje: hoje });
        return { id: x.id, nome: x.nome, atual: r.atual, sobraMedia: r.guardar.sobraMedia, historico: r.historico.nivel };
      });
    }
    return a;
  }

  var PRODUTO_RE = /\b(tesouro|cdb|lci|lca|fiis?|a[cç][oõ]es da bolsa|bitcoin|cripto\w*|etf|fundos? de investimento|renda fixa|renda vari[aá]vel|poupan[cç]a|compre|invista em|aplique em)\b/i;
  async function leituraDaBeka(a) {
    if (typeof _bekaClienteAPI !== 'function') throw new Error('sem_api');
    var r = await _bekaClienteAPI().messages.create({
      model: 'claude-haiku-5-5', max_tokens: 700, output_config: { effort: 'low' },
      system: 'Você é a Beka, assistente financeira pessoal da usuária. Com os números em JSON, escreva em português do Brasil, em NO MÁXIMO 3 frases curtas (até 15 palavras cada), diretas, sem introdução nem elogio: ' +
        'a primeira com o principal (quanto sobrou ou faltou), depois só o que mais pesa (categoria acima do normal, quanto dá pra guardar). Use SÓ os números recebidos, sem inventar valores. ' +
        'Se "historico.nivel" não for "ok", diga com clareza que falta histórico. NUNCA diga onde investir, nem cite produtos de investimento, nem recomende comprar ou vender: ' +
        'essa decisão é da usuária (pode citar quanto ela já investiu e quanto sobra).',
      messages: [{ role: 'user', content: JSON.stringify(a) }]
    }, { funcao: 'financeiro' });
    if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(r, 'financeiro', 'claude-haiku-5-5');
    var t = ((r && r.content) || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('\n').trim();
    if (!t) throw new Error('vazio');
    if (PRODUTO_RE.test(t)) throw new Error('produto');
    return t;
  }

  return { calcular: calcular, saldoCaixinha: saldoCaixinha, frases: frases, curtas: curtas, doApp: doApp, bancosDoApp: bancosDoApp, leituraDaBeka: leituraDaBeka, r$: r$ };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaFinanceiroAnalise;
