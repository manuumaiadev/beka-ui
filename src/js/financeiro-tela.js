

var BekaFinanceiro = (function () {
  'use strict';

  var CARTAO = 'Cartão de crédito';
  var CATS = ['Alimentação', 'Restaurantes', 'Transporte', 'Moradia', 'Casa', 'Saúde', 'Lazer', 'Compras', 'Assinaturas', 'Educação', 'Pet',
    'Contas e taxas', CARTAO, 'Investimentos', 'Transferências', 'Renda', 'Outros'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var POR_PAGINA = 5;

  function ehCartaoCat(c) { return c === CARTAO || String(c || '').indexOf(CARTAO + ' · ') === 0 || c === 'Fatura do cartão'; }
  function foraDosGastos(c) { return ehCartaoCat(c) || c === 'Investimentos'; }

  var REGRAS = [
    [/\bfatura\b|pagamento de cartao|pgto cartao|pagto cartao|pag fatura|nu pagamentos/, CARTAO],
    [/\b(salario|folha de pagamento|proventos|13o)\b/, 'Renda'],
    [/\b(cdb|rdb|tesouro|aplicacao|aplic|resgate|poupanca|rendimento|invest\w*|corretora)\b/, 'Investimentos'],
    [/netflix|spotify|disney|hbo|prime video|youtube|apple|icloud|google one|canva|claude|openai|chatgpt|deezer|globoplay|assinatura|petlove|paramount|max\b|crunchyroll|dropbox|microsoft|adobe|duolingo/, 'Assinaturas'],
    [/mercado ?livre|mercadolivre/, 'Compras'],
    [/\b(pet|petz|cobasi|veterin\w*|racao)\b/, 'Pet'],
    [/ifood|rappi|restaur\w*|lanchon\w*|pizz\w*|burger|hamburg\w*|sorvet\w*|\bcafe\b|cafeteria|mc ?donald|subway|outback|churrasc\w*|sushi|espeto|lanche|marmit\w*|acai|doceria|confeitaria|bk brasil|giraffas|spoleto|madero|cantina|boteco/, 'Restaurantes'],
    [/mercado|supermerc\w*|atacad\w*|padaria|acougue|hortifruti|sacolao|assai|carrefour|\bextra\b|pao de acucar|big bompreco|sams club|\bfeira\b|quitanda|emporio/, 'Alimentação'],
    [/\buber\b|\b99\b|99pop|cabify|taxi|\bposto\b|combustiv\w*|ipiranga|\bshell\b|estacion\w*|estapar|pedagio|sem parar|conectcar|onibus|metro\b|bilhete unico|passagem|oficina|mecanic\w*|lavagem|lava ?jato/, 'Transporte'],
    [/aluguel|condominio|\b(luz|energia|enel|cemig|agua|sabesp|gas|comgas|internet|vivo|claro|tim|net)\b|saneamento|iptu/, 'Moradia'],
    [/leroy|tok ?stok|casas bahia|ponto frio|telhanorte|\bikea\b|mobly|utilidades|colchao|movel|moveis|eletrodomest\w*|decora\w*|reforma|material de construcao|chaveiro|marcenaria/, 'Casa'],
    [/farmac\w*|drogar\w*|droga\b|raia|pacheco|drogasil|ultrafarma|pague menos|panvel|hospital|clinica|medic\w*|unimed|dentist\w*|odonto\w*|laborat\w*|consulta|exame|psicolog\w*|terapia|fisio\w*|plano de saude|amil|sulamerica|academia|gym|smart ?fit|bluefit/, 'Saúde'],
    [/cinema|ingresso|show\b|viagem|hotel|airbnb|steam|playstation|xbox|\bbar\b|balada|parque|teatro|livelo|decolar|cvc|latam|\bgol\b|azul linhas/, 'Lazer'],
    [/curso|faculdade|escola|udemy|alura|livraria|mensalidade escolar|coursera|universidade|\bfiap\b/, 'Educação'],
    [/shopee|amazon|magalu|magazine|shein|americanas|aliexpress|renner|c&a|zara|riachuelo|loja|calce|netshoes|centauro|dafiti|natura|boticario|sephora|farm\b|hering/, 'Compras'],
    [/tarifa|\biof\b|anuidade|juros|multa|seguro|imposto|darf|ipva|\btaxa\b|inss|cartorio|detran/, 'Contas e taxas'],
    [/\b(pix|ted|doc|transf\w*)\b/, 'Transferências']
  ];

  var estado = { mes: null, tudo: false, cat: null, semCat: false, foco: null, leitura: {}, banco: (function () { try { return localStorage.getItem('bk_fin_banco') || 'geral'; } catch (e) { return 'geral'; } })() };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function lista() { return Array.isArray(window.transacoes) ? window.transacoes : []; }

  function visiveis() { return estado.banco === 'geral' ? lista() : lista().filter(function (t) { return t.bancoId === estado.banco; }); }

  var PALETA = ['#22D3EE', '#A78BFA', '#F472B6', '#4ADE80', '#FB923C', '#60A5FA', '#FACC15', '#F87171'];
  function bancos() { return ler('ap_bancos', []); }
  function salvarBancos(l) { gravar('ap_bancos', l); }

  function migrarBancos() {
    if (localStorage.getItem('ap_bancos') !== null) return;
    var bankId = ((window.contasBancarias || [])[0] || {}).bankId || '336';
    salvarBancos([{ id: 'azul', nome: 'Banco Azul', sigla: 'BA', cor: '#60A5FA', bankId: '' }]);
    lista().forEach(function (t) { if (!t.bancoId) t.bancoId = 'azul'; });
    contas().forEach(function (c) { if (!c.bancoId) c.bancoId = 'azul'; });
    gravar('ap_fin', lista()); gravar('ap_contas', contas());
  }

  function garantirBancoExtra() {}

  function bancoAtual() { return bancos().find(function (b) { return b.id === estado.banco; }) || null; }
  function escolherBanco(id) {
    estado.banco = id !== 'geral' && bancos().some(function (b) { return b.id === id; }) ? id : 'geral';
    try { localStorage.setItem('bk_fin_banco', estado.banco); } catch (e) {}
    estado.cat = null; estado.tudo = false; estado.mes = null;
    redesenhar();
  }
  function novoBanco() {
    if (typeof openFormModal !== 'function') return;
    openFormModal('Adicionar banco', [{ id: 'nome', label: 'Nome do banco', placeholder: 'Ex: Banco Azul, Banco Roxo…' }], function (v) {
      var nome = String(v.nome || '').trim().slice(0, 30);
      if (!nome) return;
      migrarBancos();
      var l = bancos();
      if (l.some(function (b) { return b.nome.toLowerCase() === nome.toLowerCase(); })) { if (typeof showToast === 'function') showToast('Esse banco já está na lista', 'error'); return; }
      var palavras = nome.split(/\s+/), sigla = (palavras.length > 1 ? palavras[0][0] + palavras[1][0] : nome.slice(0, 2)).toUpperCase();
      var b = { id: 'b' + Date.now().toString(36), nome: nome, sigla: sigla, cor: PALETA[l.length % PALETA.length], bankId: '' };
      l.push(b); salvarBancos(l);
      escolherBanco(b.id);
      if (typeof showToast === 'function') showToast(nome + ' adicionado. Agora importe o extrato OFX dele (botão "Importar OFX").', 'success');
    });
  }

  function bancoParaImportar(bankId) {
    migrarBancos();
    var l = bancos(), b = bancoAtual() || (l.length === 1 ? l[0] : l.find(function (x) { return x.bankId && x.bankId === String(bankId); }));
    if (!b) { if (typeof showToast === 'function') showToast('Escolha o banco (a bolinha dele) antes de importar o extrato.', 'error'); return null; }
    var guardado = l.find(function (x) { return x.id === b.id; });
    if (guardado && !guardado.bankId && bankId) { guardado.bankId = String(bankId); salvarBancos(l); }
    return b.id;
  }
  function ler(chave, padrao) { try { var v = JSON.parse(localStorage.getItem(chave)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravar(chave, v) { try { localStorage.setItem(chave, JSON.stringify(v)); } catch (e) {} }
  function reais(v, comSinal) {
    var n = parseFloat(v) || 0;
    var t = 'R$ ' + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return comSinal && n < 0 ? '− ' + t : t;
  }

  function mesDe(data) { var p = String(data || '').split('/'); return p.length === 3 && p[2].length === 4 ? p[2] + '-' + p[1].padStart(2, '0') : ''; }
  function mesAtual() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function nomeDoMes(m) { var p = m.split('-'); return MESES[parseInt(p[1], 10) - 1] + ' de ' + p[0]; }
  function somaMes(m, n) { var p = m.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function ordemData(t) { var p = String(t.data || '').split('/'); return p.length === 3 ? p[2] + p[1] + p[0] : '0'; }

  var GENERICAS = /^(pix|ted|doc|transf|transfer\w*|enviad\w*|recebid\w*|pagamento|pgto|pagto|pag|compra|compras|debito|credito|no|na|em|de|do|da|dos|das|para|pelo|pela|via|cartao|c|e|a|o|com|ltda|me|sa|s)$/;
  function palavras(titulo) { return semAcento(titulo).replace(/[0-9]+/g, ' ').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean); }
  function recebedor(titulo) { var w = palavras(titulo); while (w.length && GENERICAS.test(w[0])) w.shift(); return w.slice(0, 3).join(' '); }
  function chave(titulo) { return recebedor(titulo) || palavras(titulo).slice(0, 3).join(' '); }
  function chaveAntiga(titulo) { return palavras(titulo).slice(0, 3).join(' '); }
  function nomesCartao() { return bancos().map(function (b) { return b.nome; }); }
  function rotuloCartao(nome) { return nome ? CARTAO + ' · ' + nome : CARTAO; }
  function todasCats() {
    var l = CATS.slice();
    nomesCartao().forEach(function (n) { l.push(rotuloCartao(n)); });
    lista().forEach(function (t) { if (t.categoria && l.indexOf(t.categoria) < 0) l.push(t.categoria); });
    return l;
  }
  function categoriaValida(c) { var s = semAcento(c).trim(); return todasCats().filter(function (x) { return semAcento(x) === s; })[0] || ''; }

  function sugerir(titulo, tipo, ctx) {
    var aprendidas = ler('ap_fin_regras', {}), k = chave(titulo), ant = chaveAntiga(titulo);
    var txt = semAcento(titulo), nomeCtx = ctx && ctx.bancoId ? (bancos().find(function (b) { return b.id === ctx.bancoId; }) || {}).nome : '';
    if (ctx && ctx.cartao && tipo === 'receita') return rotuloCartao(nomeCtx);
    if (k && aprendidas[k]) return aprendidas[k];
    if (ant && ant !== k && recebedor(ant) && aprendidas[ant]) return aprendidas[ant];
    for (var i = 0; i < REGRAS.length; i++) if (REGRAS[i][0].test(txt)) {
      if (REGRAS[i][1] !== CARTAO) return REGRAS[i][1];

      var outro = nomeCtx;
      var b = bancos().find(function (x) { return outro && semAcento(x.nome).indexOf(semAcento(outro).split(' ')[0]) === 0; });
      return rotuloCartao(b ? b.nome : (ctx && ctx.cartao ? nomeCtx : outro));
    }
    return tipo === 'receita' ? 'Renda' : '';
  }
  function generica(t) { return !t.categoria || t.categoria === 'Transferências'; }

  async function refinarComBeka(txs) {
    var sobrou = (txs || []).filter(function (t) { return t.catAuto !== false && generica(t); });
    if (!sobrou.length) return;
    var cats = todasCats().filter(function (c) { return !ehCartaoCat(c); });
    try {
      if (typeof _bekaClienteAPI !== 'function') throw new Error('sem_api');
      var pedido = sobrou.slice(0, 80).map(function (t, i) { return i + ': ' + String(t.titulo || '').slice(0, 80) + ' (' + t.tipo + ')'; }).join('\n');
      var r = await _bekaClienteAPI().messages.create({
        model: 'claude-haiku-5-5', max_tokens: 1500, output_config: { effort: 'low' },
        system: 'Você classifica lançamentos de extrato bancário pessoal brasileiro pelo NOME de quem recebeu ou pela descrição. Categorias permitidas: ' + cats.join(', ') +
          '. Pessoa física (nome de gente) sem outra pista = "Transferências". Responda SÓ com um JSON de lista, um item por linha recebida: [{"i":0,"c":"Categoria"}]. Na dúvida, "Outros".',
        messages: [{ role: 'user', content: pedido }]
      }, { funcao: 'financeiro' });
      if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(r, 'financeiro', 'claude-haiku-5-5');
      var texto = ((r && r.content) || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('');
      var arr = JSON.parse((texto.match(/\[[\s\S]*\]/) || ['[]'])[0]);
      arr.forEach(function (x) { var t = sobrou[x && x.i]; if (t && cats.indexOf(x.c) >= 0) t.categoria = x.c; });
    } catch (e) {   }
    sobrou.forEach(function (t) { if (!t.categoria) t.categoria = 'Outros'; t.catAuto = true; });
    if (typeof saveFin === 'function') saveFin(); else redesenhar();
  }

  function trocarCategoria(id, cat) {
    var t = lista().find(function (x) { return x.id === Number(id); });
    cat = String(cat || '').slice(0, 40);
    if (!t || !cat) return;
    t.categoria = cat; t.catAuto = false;
    if (estado.foco === t.id) estado.foco = null;
    var k = chave(t.titulo);
    if (k) {
      var r = ler('ap_fin_regras', {}); r[k] = cat; gravar('ap_fin_regras', r);
      lista().forEach(function (o) { if (o !== t && o.catAuto !== false && chave(o.titulo) === k && o.tipo === t.tipo) { o.categoria = cat; o.catAuto = false; } });
      var p = ler('ap_fin_duvida_pulada', {}); if (p[k]) { delete p[k]; gravar('ap_fin_duvida_pulada', p); }
    }
    if (typeof saveFin === 'function') saveFin(); else redesenhar();
  }

  function ehDuvida(t) { return t.catAuto !== false && generica(t) || (t.catAuto !== false && t.categoria === 'Outros'); }
  function duvidas() {
    var puladas = ler('ap_fin_duvida_pulada', {}), hoje = hojeISO(), por = {};
    lista().forEach(function (t) {
      if (!ehDuvida(t)) return;
      var k = chave(t.titulo);
      if (!k || puladas[k] === hoje) return;
      var g = por[k] = por[k] || { chave: k, n: 0, total: 0, id: t.id, titulo: t.titulo, valor: 0, data: t.data, tipo: t.tipo };
      var v = parseFloat(t.valor) || 0;
      g.n++; g.total += v;
      if (v > g.valor) { g.valor = v; g.id = t.id; g.titulo = t.titulo; g.data = t.data; g.tipo = t.tipo; }
    });
    return Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.total - a.total; });
  }

  function semCategoria(t) { return !t.categoria || ehDuvida(t); }
  function mostrarSemCategoria(on) { estado.semCat = on !== false; estado.tudo = false; estado.cat = null; if (!estado.semCat) estado.foco = null; redesenhar(); }
  function focar(id) {
    var t = lista().find(function (x) { return x.id === Number(id); });
    if (!t) return false;
    if (estado.banco !== 'geral' && t.bancoId !== estado.banco) estado.banco = 'geral';
    estado.mes = mesDe(t.data) || estado.mes; estado.cat = null; estado.foco = t.id;
    redesenhar();
    var el = document.querySelector('.fn-tx.is-foco');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return true;
  }
  function pularDuvida(id) {
    var t = lista().find(function (x) { return x.id === Number(id); }), k = t && chave(t.titulo);
    if (!k) return false;
    var p = ler('ap_fin_duvida_pulada', {}); p[k] = hojeISO(); gravar('ap_fin_duvida_pulada', p);
    return true;
  }

  async function melhorarCategorias() {
    var alvo = lista().filter(ehDuvida), mudou = 0;
    alvo.forEach(function (t) { var n = sugerir(t.titulo, t.tipo, null); if (n && n !== t.categoria && n !== 'Transferências') { t.categoria = n; mudou++; } });
    if (mudou && typeof saveFin === 'function') saveFin();
    await refinarComBeka(alvo.filter(generica));
    var falta = duvidas().length;
    if (typeof showToast === 'function') showToast(mudou + ' recategorizado' + (mudou === 1 ? '' : 's') + (falta ? '; ' + falta + ' recebedor' + (falta === 1 ? '' : 'es') + ' para a Beka perguntar a você.' : '.'), 'success');
    redesenhar();
  }

  function migrarCategorias() {
    var mudou = false;
    lista().forEach(function (t) { if (t.categoria === 'Fatura do cartão') { t.categoria = CARTAO; mudou = true; } });
    var r = ler('ap_fin_regras', {}), r2 = false;
    Object.keys(r).forEach(function (k) { if (r[k] === 'Fatura do cartão') { r[k] = CARTAO; r2 = true; } });
    if (r2) gravar('ap_fin_regras', r);
    if (mudou) gravar('ap_fin', lista());
  }

  function contasAPagar() { return ler('ap_contas_pagar', []); }
  function salvarContas(l) { gravar('ap_contas_pagar', l); redesenhar(); }
  function hojeISO() { return typeof bekaHojeISO === 'function' ? bekaHojeISO() : new Date().toISOString().slice(0, 10); }
  function diasAte(iso) { return Math.round((new Date(iso + 'T12:00:00') - new Date(hojeISO() + 'T12:00:00')) / 86400000); }
  function proximoMes(iso) {
    var p = iso.split('-'), d = new Date(+p[0], +p[1], 1), ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(+p[2], ultimo));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function proxId(l) { return l.length ? Math.max.apply(null, l.map(function (c) { return c.id; })) + 1 : 1; }
  function novaConta() {
    if (typeof openFormModal !== 'function') return;
    openFormModal('Conta a pagar', [
      { id: 'titulo', label: 'O que é', placeholder: 'Ex: Aluguel, Internet, Luz…' },
      { id: 'valor', label: 'Valor (R$)', type: 'number', placeholder: '0,00' },
      { id: 'venc', label: 'Vence em', type: 'date', defaultValue: hojeISO() },
      { id: 'mensal', label: 'Repete', type: 'select', options: ['não', 'todo mês'], defaultValue: 'não' }
    ], function (v) {
      var valor = parseFloat(String(v.valor || '').replace(',', '.'));
      if (!v.titulo || !v.venc || !(valor >= 0)) return;
      var l = contasAPagar();
      l.push({ id: proxId(l), titulo: String(v.titulo).slice(0, 80), valor: valor, venc: v.venc, paga: false, mensal: v.mensal === 'todo mês' });
      salvarContas(l);
    });
  }

  function novaFatura() {
    if (typeof openFormModal !== 'function') return;
    var b = bancoAtual();
    openFormModal('Fatura do cartão', [
      { id: 'cartao', label: 'Cartão', placeholder: 'Ex: Banco Roxo…', defaultValue: b ? b.nome : '' },
      { id: 'venc', label: 'Vence em', type: 'date', defaultValue: hojeISO() },
      { id: 'valor', label: 'Valor (R$), se já souber', type: 'number', placeholder: 'a definir' },
      { id: 'mensal', label: 'Repete', type: 'select', options: ['todo mês', 'não'], defaultValue: 'todo mês' }
    ], function (v) {
      if (!v.venc) return;
      var texto = String(v.valor == null ? '' : v.valor).trim(), valor = texto === '' ? null : parseFloat(texto.replace(',', '.'));
      if (valor !== null && !(valor >= 0)) return;
      var cartao = String(v.cartao || '').trim().slice(0, 40), l = contasAPagar();
      var bk = bancos().find(function (x) { return semAcento(x.nome) === semAcento(cartao) || semAcento(x.sigla) === semAcento(cartao); });
      l.push({ id: proxId(l), titulo: 'Fatura' + (cartao ? ' ' + cartao : ' do cartão'), valor: valor, venc: v.venc, paga: false, mensal: v.mensal !== 'não', fatura: true, bancoId: bk ? bk.id : (b && !cartao ? b.id : undefined) });
      salvarContas(l);
    });
  }

  function definirValor(id) {
    var l = contasAPagar(), c = l.find(function (x) { return x.id === Number(id); });
    if (!c || typeof openFormModal !== 'function') return;
    openFormModal('Valor da ' + c.titulo.toLowerCase(), [
      { id: 'valor', label: 'Valor (R$)', type: 'number', placeholder: '0,00', defaultValue: c.valor == null ? '' : String(c.valor) }
    ], function (v) {
      var valor = parseFloat(String(v.valor == null ? '' : v.valor).replace(',', '.'));
      if (!(valor >= 0)) return;
      c.valor = valor; salvarContas(l);
    });
  }

  function preencherFatura(bancoId, valor) {
    if (!(valor > 0)) return false;
    var l = contasAPagar(), nome = (bancos().find(function (b) { return b.id === bancoId; }) || {}).nome;
    var alvo = l.filter(function (c) { return c.fatura && !c.paga && c.valor == null && ((bancoId && c.bancoId === bancoId) || (nome && semAcento(c.titulo).indexOf(semAcento(nome)) >= 0)); })
      .sort(function (a, b) { return a.venc < b.venc ? -1 : 1; })[0];
    if (!alvo) return false;
    alvo.valor = Math.round(valor * 100) / 100;
    salvarContas(l);
    if (typeof showToast === 'function') showToast(alvo.titulo + ': valor preenchido (' + reais(alvo.valor) + ')', 'success');
    return true;
  }
  function pagarConta(id) {
    var l = contasAPagar(), c = l.find(function (x) { return x.id === Number(id); });
    if (!c) return;
    c.paga = !c.paga;

    if (c.paga && c.mensal && !l.some(function (x) { return !x.paga && x.titulo === c.titulo && x.venc === proximoMes(c.venc); })) {
      l.push({ id: proxId(l), titulo: c.titulo, valor: c.fatura ? null : c.valor, venc: proximoMes(c.venc), paga: false, mensal: true, fatura: !!c.fatura, bancoId: c.bancoId });
    }
    salvarContas(l);
  }
  function removerConta(id) { salvarContas(contasAPagar().filter(function (c) { return c.id !== Number(id); })); }

  function contas() { return Array.isArray(window.contasBancarias) ? window.contasBancarias : []; }
  function contasDeSaldo() { return contas().filter(function (c) { return c.tipo !== 'CREDITCARD' && (estado.banco === 'geral' || c.bancoId === estado.banco); }); }
  function contaDe(t) {
    return contas().find(function (c) { return t.contaId != null && c.id === t.contaId; }) || contas().find(function (c) { return c.nome === t.banco; }) || null;
  }
  function aaaammdd(data) { var p = String(data || '').split('/'); return p.length === 3 && p[2].length === 4 ? p[2] + p[1].padStart(2, '0') + p[0].padStart(2, '0') : ''; }
  function liquido(t) { var v = parseFloat(t.valor) || 0; return t.tipo === 'receita' ? v : -v; }
  function txsDaConta(c) { return lista().filter(function (t) { var x = contaDe(t); return x && x.id === c.id && aaaammdd(t.data); }); }

  function saldoEm(c, fim8) {
    var txs = txsDaConta(c), soma = function (de, ate) { return txs.reduce(function (s, t) { var d = aaaammdd(t.data); return d > de && d <= ate ? s + liquido(t) : s; }, 0); };
    if (c.saldo != null && !isNaN(c.saldo)) {
      var ref = aaaammdd(c.saldoData) || txs.reduce(function (m, t) { return Math.max(m, +aaaammdd(t.data)); }, 0).toString();
      return fim8 >= ref ? c.saldo + soma(ref, fim8) : c.saldo - soma(fim8, ref);
    }
    if (c.saldoInicial != null && !isNaN(c.saldoInicial)) return c.saldoInicial + soma('0', fim8);
    return null;
  }

  function manuaisAposSaldo(fim8, bancoId, cs) {
    var refs = cs.filter(function (c) { return c.saldo != null && !isNaN(c.saldo) && aaaammdd(c.saldoData); }).map(function (c) { return aaaammdd(c.saldoData); }).sort();
    if (!refs.length || !bancoId) return 0;
    var ref = refs[refs.length - 1];
    var s = lista().filter(function (t) {
      if (t.fitid || t.contaId || contaDe(t)) return false;
      if (t.bancoId !== bancoId) return false;
      var d8 = aaaammdd(t.data);
      return d8 && d8 > ref && d8 <= fim8;
    }).reduce(function (x, t) { return x + liquido(t); }, 0);
    return Math.round(s * 100) / 100;
  }

  function saldoDoBanco(bancoId, fim8) {
    var cs = contas().filter(function (c) { return c.tipo !== 'CREDITCARD' && (c.bancoId || '') === bancoId; });
    var total = 0, achou = false;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (!txsDaConta(c).length && (c.saldo == null)) continue;
      var s = saldoEm(c, fim8);
      if (s === null) return null;
      total += s; achou = true;
    }
    return achou ? Math.round((total + manuaisAposSaldo(fim8, bancoId, cs)) * 100) / 100 : undefined;
  }

  function saldoTotal(fim8) {
    if (estado.banco !== 'geral') { var um = saldoDoBanco(estado.banco, fim8); return um === undefined ? null : um; }
    var ids = [], total = 0, achou = false;
    contasDeSaldo().forEach(function (c) { var id = c.bancoId || ''; if (ids.indexOf(id) < 0) ids.push(id); });
    for (var i = 0; i < ids.length; i++) {
      var s = saldoDoBanco(ids[i], fim8);
      if (s === null) return null;
      if (s === undefined) continue;
      total += s; achou = true;
    }
    return achou ? Math.round(total * 100) / 100 : null;
  }

  function semBanco() { return lista().filter(function (t) { return !t.bancoId && !t.contaId && !t.fitid; }); }
  function bancoPorNome(v) {
    var s = semAcento(v).trim();
    if (!s) return null;
    var l = bancos();
    var exato = l.find(function (b) { return b.id === v || semAcento(b.nome) === s || semAcento(b.sigla) === s; });
    if (exato) return exato;
    var parecidos = l.filter(function (b) { return semAcento(b.nome).indexOf(s) >= 0; });
    return parecidos.length === 1 ? parecidos[0] : null;
  }

  function bancoPadrao() {
    migrarBancos();
    var l = bancos();
    if (bancoAtual()) return bancoAtual();
    var comConta = contas().filter(function (c) { return c.tipo !== 'CREDITCARD' && c.bancoId; }).map(function (c) { return c.bancoId; });
    return l.find(function (b) { return comConta.indexOf(b.id) >= 0; }) || l[0] || null;
  }

  function moverSemBanco(bancoId, ids) {
    var b = bancos().find(function (x) { return x.id === bancoId; });
    if (!b) return null;
    var alvo = semBanco().filter(function (t) { return !ids || !ids.length || ids.indexOf(t.id) >= 0; });
    alvo.forEach(function (t) { t.bancoId = b.id; });
    var soma = Math.round(alvo.reduce(function (x, t) { return x + liquido(t); }, 0) * 100) / 100;
    if (alvo.length) { if (typeof saveFin === 'function') saveFin(); else gravar('ap_fin', lista()); }
    redesenhar();
    return { n: alvo.length, soma: soma, banco: b.nome };
  }
  function escolherBancoSemBanco() {
    var l = semBanco();
    if (!l.length || typeof openFormModal !== 'function') return;
    var bs = bancos(), padrao = bancoPadrao(), soma = l.reduce(function (x, t) { return x + liquido(t); }, 0);
    openFormModal('Banco dos ' + l.length + (l.length === 1 ? ' lançamento sem banco' : ' lançamentos sem banco') + ' (' + reais(soma, true) + ')', [
      { id: 'banco', label: 'Mover para', type: 'select', options: bs.map(function (b) { return b.nome; }), defaultValue: padrao ? padrao.nome : '' }
    ], function (v) {
      var b = bancos().find(function (x) { return x.nome === v.banco; });
      if (!b) return;
      var r = moverSemBanco(b.id);
      if (r && typeof showToast === 'function') showToast(r.n + (r.n === 1 ? ' lançamento foi' : ' lançamentos foram') + ' para o ' + r.banco, 'success');
    });
  }
  function contasSemSaldo() {
    return contasDeSaldo().filter(function (c) { return txsDaConta(c).length && saldoEm(c, '99999999') === null; });
  }
  function ultimaData(c) { var d = txsDaConta(c).map(function (t) { return aaaammdd(t.data); }).sort().pop() || ''; return d ? d.slice(6) + '/' + d.slice(4, 6) : ''; }
  function fimDoMes(m) { var p = m.split('-'); return p[0] + p[1] + String(new Date(+p[0], +p[1], 0).getDate()).padStart(2, '0'); }
  function hojeBR() { return dataBR(hojeISO()); }

  function saldoAtual(id, valor) {
    var c = contas().find(function (x) { return x.id === Number(id); });
    var n = parseFloat(String(valor == null ? '' : valor).replace(/\./g, '').replace(',', '.'));
    if (!c || isNaN(n)) return;
    c.saldo = n; c.saldoData = hojeBR(); c.saldoManual = true; estado.ajustando = null;
    if (typeof saveContas === 'function') saveContas(); else { gravar('ap_contas', contas()); redesenhar(); }
    redesenhar();
  }
  function ajustarSaldo(id) { estado.ajustando = Number(id); redesenhar(); }

  function mesEscolhido() {
    if (estado.mes) return estado.mes;
    var meses = visiveis().map(function (t) { return mesDe(t.data); }).filter(Boolean).sort();
    var atual = mesAtual();
    return meses.indexOf(atual) >= 0 || !meses.length ? atual : meses[meses.length - 1];
  }
  function doMes(m) { return visiveis().filter(function (t) { return mesDe(t.data) === m; }); }

  function cartaoCoberto(cat) {
    var cc = contas().filter(function (c) { return c.tipo === 'CREDITCARD'; });
    if (!cc.length) return false;
    var nome = String(cat || '').split(' · ')[1];
    if (!nome) return true;
    var ok = cc.some(function (c) { var b = bancos().find(function (x) { return x.id === c.bancoId; }); return b && semAcento(b.nome) === semAcento(nome); });
    return ok || !cc.some(function (c) { return c.bancoId; });
  }
  function totais(txs) {
    var rec = 0, des = 0;
    txs.forEach(function (t) {
      var v = parseFloat(t.valor) || 0;
      if (ehCartaoCat(t.categoria) && (t.tipo === 'receita' || cartaoCoberto(t.categoria))) return;
      if (t.tipo === 'receita') rec += v; else des += v;
    });
    return { rec: rec, des: des, saldo: rec - des };
  }
  function gastosPorCategoria(txs) {
    var por = {}, total = 0;
    txs.forEach(function (t) {
      if (t.tipo !== 'despesa' || foraDosGastos(t.categoria)) return;
      var c = t.categoria || 'Outros', v = parseFloat(t.valor) || 0;
      por[c] = (por[c] || 0) + v; total += v;
    });
    return { total: total, itens: Object.keys(por).map(function (c) { return { cat: c, valor: por[c] }; }).sort(function (a, b) { return b.valor - a.valor; }) };
  }

  var ICONE_GERAL = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/></svg>';
  function menuBancos() {
    var h = '<div class="pj-menu" role="menu" hidden>';
    h += '<button type="button" role="menuitem" class="pj-mi' + (estado.banco === 'geral' ? ' on' : '') + '" style="--pc:#FACC15" title="Todos os bancos juntos"' + Acoes.html('BekaFinanceiro.banco', ['geral']) + '><i></i><span class="pj-mn">Geral</span></button>';
    bancos().forEach(function (b) {
      h += '<button type="button" role="menuitem" class="pj-mi' + (estado.banco === b.id ? ' on' : '') + '" style="--pc:' + esc(b.cor) + '"' + Acoes.html('BekaFinanceiro.banco', [b.id]) + '><i></i><span class="pj-mn">' + esc(b.nome) + '</span></button>';
    });
    return h + '<button type="button" role="menuitem" class="pj-mi pj-mi-new" title="Cadastrar outro banco e importar o extrato dele"' + Acoes.html('BekaFinanceiro.novoBanco', []) + '>+ adicionar banco</button></div>';
  }
  function menuBanco(el) {
    var box = el && el.closest('.pj-pick'), m = box && box.querySelector('.pj-menu');
    if (!m) return;
    m.hidden = !m.hidden;
    el.setAttribute('aria-expanded', String(!m.hidden));
  }

  function logoBanco(b) {
    return b ? '<span class="fn-logo-sim">' + esc(b.sigla) + '</span>'
      : ICONE_GERAL;
  }
  function cabecalho(m, tot, semDados) {
    var cab = typeof BekaMenuLateral !== 'undefined' ? BekaMenuLateral.cabecalho('financeiro') : '';
    var banco = bancoAtual();
    var fim = saldoTotal(fimDoMes(m));
    var temConta = contasDeSaldo().length > 0, faltam = contasSemSaldo();
    var ajustar = estado.ajustando != null ? contasDeSaldo().filter(function (c) { return c.id === estado.ajustando && faltam.indexOf(c) < 0; }) : [];
    var valor = temConta ? fim : tot.saldo;
    var rotulo = temConta ? 'Saldo no fim de ' : 'Resultado de ';
    var pedir = faltam.concat(ajustar).map(function (c) {
      var ate = ultimaData(c);
      return '<label class="fn-sem-saldo">' + (faltam.indexOf(c) >= 0 ? 'O banco não mandou o saldo de <b>' + esc(c.nome) + '</b>. ' : 'Saldo de <b>' + esc(c.nome) + '</b>. ') +
        'Digite o saldo <b>ATUAL</b> da conta (hoje, ' + esc(hojeBR().slice(0, 5)) + '): a Beka calcula para trás pelos lançamentos importados. ' +
        '<input type="text" inputmode="decimal" placeholder="0,00" aria-label="Saldo atual de ' + esc(c.nome) + '"' + Acoes.html('BekaFinanceiro.saldoAtual', [c.id, { $: 'valor' }], 'change') + '> <small>Enter para salvar</small>' +
        '<span class="fn-sem-saldo-aviso">⚠ Só bate se o extrato importado for até hoje' + (ate ? ' (o último lançamento é de ' + esc(ate) + ')' : '') + '.</span></label>';
    }).join('');
    var informados = contasDeSaldo().filter(function (c) { return c.saldoManual; });
    var ajusteLink = informados.length && estado.ajustando == null ? '<button type="button" class="fn-link fn-ajuste" title="Digitar o saldo atual de novo"' + Acoes.html('BekaFinanceiro.ajustarSaldo', [informados[0].id]) + '>saldo informado em ' + esc(String(informados[0].saldoData || '').slice(0, 5)) + ' · ajustar</button>' : '';

    var sb = estado.banco === 'geral' ? semBanco() : [];
    var avisoSemBanco = sb.length ? '<div class="fn-sem-banco"><b>' + sb.length + (sb.length === 1 ? ' lançamento está' : ' lançamentos estão') + ' sem banco</b> (' +
      reais(sb.reduce(function (x, t) { return x + liquido(t); }, 0), true) + ') e não ' + (sb.length === 1 ? 'entra' : 'entram') + ' no saldo. O Geral é a soma dos bancos. ' +
      '<button type="button" class="fn-link"' + Acoes.html('BekaFinanceiro.escolherBancoSemBanco', []) + '>Escolher o banco</button></div>' : '';
    var mesNome = nomeDoMes(m).replace(/^./, function (c) { return c.toUpperCase(); }).replace(' de ', ' ');
    return '<header class="sp-widget fn-topo fn-perfil" style="--pc:' + esc(banco ? banco.cor : '#FACC15') + '">' +

      '<div class="fn-esq"><div class="fn-logo" title="' + esc(banco ? banco.nome : 'Todos os bancos juntos') + '">' + logoBanco(banco) + '</div>' +
        '<div class="fn-pinfo">' + cab +
          '<div class="pj-pick"><button type="button" class="pj-pdrop fn-titulo" id="fnTitulo"' + Acoes.html('BekaFinanceiro.menuBanco', [Acoes.EL]) + ' aria-haspopup="menu" aria-expanded="false" title="Trocar de banco">' +
            '<span>' + esc(banco ? banco.nome : 'Geral') + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>' + menuBancos() + '</div></div></div>' +

      '<div class="fn-centro"><span class="fn-saldo-tx" title="' + esc(rotulo + nomeDoMes(m)) + '"><b class="' + (valor !== null && valor < 0 ? 'neg' : 'pos') + '" id="fnSaldo">' + (valor === null ? '—' : reais(valor, true)) + '</b>' + ajusteLink + '</span></div>' +

      '<div class="fn-acoes">' +
        '<div class="fn-mes-nav">' +
          '<button type="button" class="fn-link" aria-label="Mês anterior"' + Acoes.html('BekaFinanceiro.mes', [-1]) + '>‹</button>' +
          '<span class="fn-mes" id="fnMes">' + esc(mesNome) + '</span>' +
          '<button type="button" class="fn-link" aria-label="Próximo mês"' + Acoes.html('BekaFinanceiro.mes', [1]) + '>›</button>' +
        '</div>' +
        '<div class="fn-botoes">' +
          '<button type="button" class="fn-link fn-importar" title="Importar o extrato do banco ou a fatura do cartão (arquivo OFX)"' + Acoes.html('triggerOFXImport', []) + '>Importar OFX</button>' +
          '<button type="button" class="fn-link" title="Lançar uma transação à mão"' + Acoes.html('openNovaTransacao', []) + '>+ Transação</button>' +
        '</div>' +
      '</div>' + pedir + avisoSemBanco + '</header>';
  }

  function widgetContas() {
    var l = contasAPagar().slice().sort(function (a, b) { return (a.paga - b.paga) || (a.venc < b.venc ? -1 : 1); });
    var abertas = l.filter(function (c) { return !c.paga; });
    var total = abertas.reduce(function (s, c) { return s + (c.valor || 0); }, 0);
    var h = '<section class="sp-widget fn-w" id="fnContas"><div class="sp-widget-hd">Contas a pagar</div>';
    if (!l.length) h += '<div class="fn-vazio">Nenhuma conta ainda. Anote o que vence para a Beka não deixar passar.</div>';
    else {
      h += '<ul class="fn-lista">';
      l.slice(0, 8).forEach(function (c) {
        var d = diasAte(c.venc), rotulo, cls = '';
        if (c.paga) { rotulo = 'paga'; cls = ' is-paga'; }
        else if (d < 0) { rotulo = 'venceu há ' + (-d) + (d === -1 ? ' dia' : ' dias'); cls = ' is-atrasada'; }
        else if (d === 0) { rotulo = 'vence hoje'; cls = ' is-hoje'; }
        else rotulo = d === 1 ? 'vence amanhã' : 'em ' + d + ' dias';
        h += '<li class="fn-conta' + cls + '"><button type="button" class="fn-check" aria-label="' + (c.paga ? 'Desmarcar como paga' : 'Marcar como paga') + '"' + Acoes.html('BekaFinanceiro.pagarConta', [c.id]) + '>' + (c.paga ? '✓' : '') + '</button>' +
          '<span class="fn-conta-tit">' + esc(c.titulo) + (c.fatura ? ' <small>cartão</small>' : '') + (c.mensal ? ' <small>todo mês</small>' : '') + '</span>' +
          '<span class="fn-conta-venc">' + esc(c.venc.split('-').reverse().slice(0, 2).join('/')) + ' · ' + esc(rotulo) + '</span>' +
          (c.fatura && !c.paga
            ? '<button type="button" class="fn-valor fn-def-valor" title="Informar ou corrigir o valor da fatura"' + Acoes.html('BekaFinanceiro.definirValor', [c.id]) + '>' + (c.valor == null ? 'a definir' : reais(c.valor)) + '</button>'
            : '<span class="fn-valor">' + (c.valor == null ? 'a definir' : reais(c.valor)) + '</span>') +
          '<button type="button" class="fn-x" aria-label="Remover"' + Acoes.html('BekaFinanceiro.removerConta', [c.id]) + '>✕</button></li>';
      });
      h += '</ul>';
      if (abertas.length) h += '<div class="fn-total">A pagar: <b>' + reais(total) + '</b></div>';
    }
    return h + '<div class="fn-add-linha"><button type="button" class="fn-link fn-add"' + Acoes.html('BekaFinanceiro.novaConta', []) + '>+ Conta a pagar</button>' +
      '<button type="button" class="fn-link fn-add fn-add-fatura" title="Anotar a fatura do cartão de crédito"' + Acoes.html('BekaFinanceiro.novaFatura', []) + '>+ Fatura do cartão</button></div></section>';
  }

  var CORES = ['#FACC15', '#22D3EE', '#A78BFA', '#F472B6', '#4ADE80', '#FB923C', '#60A5FA', '#F87171', '#2DD4BF', '#C084FC', '#A3E635', '#FDBA74', '#94A3B8', '#E879F9', '#FCA5A5'];
  function corDe(cat) { var i = CATS.indexOf(cat); return CORES[(i < 0 ? CATS.length + (cat.length % 3) : i) % CORES.length]; }
  function pct(v, total) { return total ? Math.round(v / total * 100) : 0; }

  function rosca(g, sel) {
    var R = 84, C = 2 * Math.PI * R, ini = 0, fatias = '';
    g.itens.forEach(function (i) {
      var len = g.total ? i.valor / g.total * C : 0, ativa = sel === i.cat;
      fatias += '<circle class="fn-fatia' + (ativa ? ' is-sel' : '') + (sel && !ativa ? ' is-fraca' : '') + '" cx="110" cy="110" r="' + R + '" fill="none" stroke="' + corDe(i.cat) + '" stroke-width="' + (ativa ? 34 : 28) + '"' +
        ' stroke-dasharray="' + Math.max(len - (g.itens.length > 1 ? 2 : 0), 0.5).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-ini).toFixed(2) + '" transform="rotate(-90 110 110)"' +
        ' data-cat="' + esc(i.cat) + '"' + Acoes.html('BekaFinanceiro.cat', [i.cat]) + '><title>' + esc(i.cat) + ': ' + reais(i.valor) + ' (' + pct(i.valor, g.total) + '%)</title></circle>';
      ini += len;
    });
    var s = g.itens.find(function (i) { return i.cat === sel; });
    var centro = s ? '<text x="110" y="100" class="fn-r-cat">' + esc(s.cat) + '</text><text x="110" y="124" class="fn-r-val">' + reais(s.valor) + '</text><text x="110" y="144" class="fn-r-pct">' + pct(s.valor, g.total) + '% do mês</text>'
      : '<text x="110" y="102" class="fn-r-cat">Gastos do mês</text><text x="110" y="128" class="fn-r-val">' + reais(g.total) + '</text>';
    return '<svg class="fn-rosca" viewBox="0 0 220 220" role="img" aria-label="Gastos do mês por categoria"><circle cx="110" cy="110" r="' + R + '" fill="none" stroke="rgba(127,140,170,.14)" stroke-width="28"/>' + fatias + centro + '</svg>';
  }

  function widgetGastos(txs) {
    var g = gastosPorCategoria(txs), sel = estado.cat;
    if (sel && !g.itens.some(function (i) { return i.cat === sel; })) sel = estado.cat = null;
    var h = '<section class="sp-widget fn-w fn-destaque" id="fnGastos"><div class="sp-widget-hd">Gastos por categoria</div>';
    var tot = totais(txs), semDados = !txs.length;
    var entrouSaiu = '<div class="fn-mini"><span>Entrou <b>' + (semDados ? '—' : reais(tot.rec)) + '</b></span><span>Saiu <b>' + (semDados ? '—' : reais(tot.des)) + '</b></span></div>';
    if (!g.itens.length) return h + '<div class="fn-vazio">Sem gastos neste mês.</div>' + entrouSaiu + '</section>';
    h += '<div class="fn-rosca-box">' + rosca(g, sel) + '<ul class="fn-legenda">';
    g.itens.forEach(function (i) {
      h += '<li><button type="button" class="fn-leg' + (sel === i.cat ? ' is-sel' : '') + '" aria-pressed="' + (sel === i.cat) + '"' + Acoes.html('BekaFinanceiro.cat', [i.cat]) + '>' +
        '<i style="background:' + corDe(i.cat) + '"></i><span class="fn-leg-cat">' + esc(i.cat) + '</span><span class="fn-leg-pct">' + pct(i.valor, g.total) + '%</span><span class="fn-valor">' + reais(i.valor) + '</span></button></li>';
    });
    h += '</ul></div>';
    return h + '<div class="fn-total">Total de gastos: <b>' + reais(g.total) + '</b> <small>(sem fatura do cartão nem investimentos)</small></div>' + entrouSaiu + '</section>';
  }

  function caixinhas() { return ler('ap_caixinhas', []); }
  function salvarCaixinhas(l) { gravar('ap_caixinhas', l); redesenhar(); }
  function nomeBanco(id) { var b = bancos().find(function (x) { return x.id === id; }); return b ? b.nome : ''; }
  function novaCaixinha() {
    if (typeof openFormModal !== 'function') return;
    migrarBancos();
    var bs = bancos(), padrao = bancoAtual() || bs[0];
    openFormModal('Nova caixinha (dinheiro separado)', [
      { id: 'nome', label: 'Nome', placeholder: 'Ex: Caixinha, Reserva, CDB…' },
      { id: 'banco', label: 'Banco', type: 'select', options: bs.map(function (b) { return b.nome; }), defaultValue: padrao ? padrao.nome : '' },
      { id: 'saldo', label: 'Saldo agora (R$)', type: 'number', placeholder: '0,00' }
    ], function (v) {
      var nome = String(v.nome || '').trim().slice(0, 40), b = bancos().find(function (x) { return x.nome === v.banco; }), saldo = parseFloat(String(v.saldo || '0').replace(',', '.'));
      if (!nome || !b || isNaN(saldo)) return;
      var l = caixinhas();
      l.push({ id: 'c' + Date.now().toString(36) + l.length, nome: nome, bancoId: b.id, saldo: saldo, desde: hojeISO(), auto: true });
      salvarCaixinhas(l);
    });
  }

  function ajustarCaixinha(id, valor) {
    var l = caixinhas(), c = l.find(function (x) { return x.id === id; });
    var n = parseFloat(String(valor == null ? '' : valor).replace(/\./g, '').replace(',', '.'));
    if (!c || isNaN(n)) return;
    c.saldo = n; c.desde = hojeISO();
    salvarCaixinhas(l);
  }
  function removerCaixinha(id) { salvarCaixinhas(caixinhas().filter(function (c) { return c.id !== id; })); }
  function dataBR(iso) { return String(iso || '').split('-').reverse().join('/'); }

  function separadoCompacto(m) {
    if (typeof BekaFinanceiroAnalise === 'undefined') return '';
    var a = BekaFinanceiroAnalise.doApp(m, hojeISO(), estado.banco), r$ = BekaFinanceiroAnalise.r$, sp = a.separado || { caixinhas: [], total: 0 };
    var h = '<div class="fn-separado" id="fnSeparado">';
    if (!sp.caixinhas.length) {
      h += '<div class="fn-vazio">Crie uma caixinha (reserva, CDB, aplicação) para o dinheiro separado entrar na análise.</div>';
    } else {
      h += '<ul class="fn-lista">' + sp.caixinhas.map(function (c) {
        var temLinha = lista().some(function (t) { return t.bancoId === c.bancoId && t.categoria === 'Investimentos'; });
        return '<li class="fn-caixa"><div class="fn-caixa-topo"><span class="fn-caixa-nome">' + esc(c.nome) + ' <small>' + esc(nomeBanco(c.bancoId)) + '</small></span>' +
          '<span class="fn-valor">' + r$(c.saldo) + '</span>' +
          '<button type="button" class="fn-x" aria-label="Remover a caixinha"' + Acoes.html('BekaFinanceiro.removerCaixinha', [c.id]) + '>✕</button></div>' +
          '<details class="fn-caixa-mais"><summary>ajustar</summary><div class="fn-caixa-base"><label>Ajustar o saldo à mão: <input type="text" inputmode="decimal" value="' + esc(c.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + '" aria-label="Saldo de ' + esc(c.nome) + '"' + Acoes.html('BekaFinanceiro.ajustarCaixinha', [c.id, { $: 'valor' }], 'change') + '></label>' +
          '<small>' + (c.doExtrato !== 0 || c.saldoInformado !== c.saldo ? 'Saldo informado ' + r$(c.saldoInformado) + (c.desde ? ' em ' + esc(dataBR(c.desde)) : '') + (c.doExtrato >= 0 ? ' + ' : ' − ') + r$(c.doExtrato) + ' do extrato.' :
            temLinha ? 'Aplicações e resgates do extrato (Investimentos) entram sozinhos a partir de ' + esc(dataBR(c.desde)) + '.' : 'Não achei aplicação/resgate no extrato deste banco: ajuste o saldo à mão.') + '</small></div></details></li>';
      }).join('') + '</ul><div class="fn-total">Total separado: <b>' + r$(sp.total) + '</b>' + (sp.aplicadoNoMes || sp.resgatadoNoMes ? ' <small>· neste mês: ' + r$(sp.aplicadoNoMes) + ' aplicados, ' + r$(sp.resgatadoNoMes) + ' resgatados (não é gasto)</small>' : '') + '</div>';
    }
    return h + '<button type="button" class="fn-link fn-add"' + Acoes.html('BekaFinanceiro.novaCaixinha', []) + '>+ caixinha</button></div>';
  }

  function corpoAnalise(m) {
    if (typeof BekaFinanceiroAnalise === 'undefined') return '';
    var a = BekaFinanceiroAnalise.doApp(m, hojeISO(), estado.banco), r$ = BekaFinanceiroAnalise.r$, h = '<div class="fn-analise" id="fnAnalise">';
    if (a.escopo && a.escopo.id !== 'geral') h += '<div class="fn-escopo">' + esc(a.escopo.nome) + '</div>';
    if (a.avisos.length) h += '<div class="fn-aviso">' + esc(a.avisos[0]) + '</div>';
    if (!a.porMes.length) return h + '<div class="fn-vazio">Importe o extrato do banco (OFX) para a Beka analisar.</div></div>';
    h += '<ul class="fn-frases">' + BekaFinanceiroAnalise.curtas(a).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    h += '<details class="fn-mais"><summary>ver detalhes</summary>';

    if (a.bancos && a.bancos.length > 1) {
      h += '<div class="fn-sub">Banco a banco</div><table class="fn-meses"><thead><tr><th>Banco</th><th>Entrou</th><th>Gastos</th><th>Sobra</th><th>Investiu</th></tr></thead><tbody>' +
        a.bancos.map(function (b) {
          return '<tr><td>' + esc(b.nome) + '</td><td>' + r$(b.atual.rec) + '</td><td>' + r$(b.atual.gastos) + '</td><td class="' + (b.atual.sobra < 0 ? 'neg' : 'pos') + '">' + (b.atual.sobra < 0 ? '− ' : '') + r$(b.atual.sobra) + '</td><td>' + r$(b.atual.aportes) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    if (a.cartoes && a.cartoes.length) {
      h += '<div class="fn-sub">Cartões de crédito</div><table class="fn-meses fn-cartoes"><thead><tr><th>Cartão</th><th>Compras no mês</th><th>Pago da conta</th></tr></thead><tbody>' +
        a.cartoes.map(function (c) { return '<tr><td>' + esc(c.nome) + '</td><td>' + r$(c.compras) + '</td><td>' + r$(c.pago) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="fn-vazio">Pagar a fatura não entra nos gastos (as compras já estão nas categorias), então nada é contado duas vezes.</div>';
    }

    h += '<div class="fn-sub">Quanto sobra por mês</div><table class="fn-meses"><thead><tr><th>Mês</th><th>Entrou</th><th>Gastos</th><th>Sobra</th><th>Investiu</th></tr></thead><tbody>' +
      a.porMes.map(function (x) {
        return '<tr><td>' + esc(nomeDoMes(x.mes).replace(/ de (\d{4})/, '/$1')) + (x.parcial ? ' <small>(até hoje)</small>' : '') + (x.incompleto ? ' <small>(incompleto)</small>' : '') + '</td><td>' + r$(x.rec) + '</td><td>' + r$(x.gastos) + '</td>' +
          '<td class="' + (x.sobra < 0 ? 'neg' : 'pos') + '">' + (x.sobra < 0 ? '− ' : '') + r$(x.sobra) + '</td><td>' + r$(x.aportes) + '</td></tr>';
      }).join('') + '</tbody></table>';
    if (a.guardar.podeGuardar !== null) h += '<div class="fn-guardar">Dá pra guardar por mês: <b>' + r$(a.guardar.podeGuardar) + '</b> <small>(média da sobra dos ' + a.historico.n + (a.historico.n === 1 ? ' mês anterior' : ' meses anteriores') + ')</small></div>';

    if (a.historico.n >= 1) {
      h += '<div class="fn-sub">Acima do seu normal</div>';
      h += a.acima.length ? '<ul class="fn-lista">' + a.acima.map(function (c) {
        return '<li class="fn-cmp"><span>' + esc(c.cat) + '</span><span class="fn-cmp-n">' + r$(c.atual) + ' <small>média ' + r$(c.media) + '</small></span><span class="fn-valor neg">+ ' + r$(c.dif) + (c.pct !== null ? ' <small>(+' + c.pct + '%)</small>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<div class="fn-vazio">Nenhuma categoria acima do normal.</div>';
      if (a.folga.length) h += '<div class="fn-sub">Com folga</div><ul class="fn-lista">' + a.folga.map(function (c) {
        return '<li class="fn-cmp"><span>' + esc(c.cat) + '</span><span class="fn-cmp-n">' + r$(c.atual) + ' <small>média ' + r$(c.media) + '</small></span><span class="fn-valor pos">− ' + r$(-c.dif) + '</span></li>';
      }).join('') + '</ul>';
    }
    h += '</details>';

    var chave = estado.banco + '|' + m + '|' + JSON.stringify(a.atual) + a.historico.n, l = estado.leitura[chave];
    h += '<div class="fn-leitura">' + (l && l.texto ? '<p>' + esc(l.texto) + '</p>' : '') + (l && l.erro ? '<div class="fn-falha">' + esc(l.erro) + '</div>' : '') +
      '<button type="button" class="fn-link"' + Acoes.html('BekaFinanceiro.lerAnalise', []) + '>' + (l && l.carregando ? 'A Beka está lendo…' : l && l.texto ? 'Pedir de novo' : 'Pedir a leitura da Beka') + '</button></div>';
    return h + '</div>';
  }
  async function lerAnalise() {
    var m = mesEscolhido(), a = BekaFinanceiroAnalise.doApp(m, hojeISO(), estado.banco), chave = estado.banco + '|' + m + '|' + JSON.stringify(a.atual) + a.historico.n;
    if (estado.leitura[chave] && estado.leitura[chave].carregando) return;
    estado.leitura[chave] = { carregando: true }; redesenhar();
    try { estado.leitura[chave] = { texto: await BekaFinanceiroAnalise.leituraDaBeka(a) }; }
    catch (e) { estado.leitura[chave] = { erro: e && e.message === 'produto' ? 'A leitura citava produtos de investimento, e isso é decisão sua. Descartei; use as frases acima.' : 'Não consegui pedir a leitura agora. As frases acima já trazem os números.' }; }
    redesenhar();
  }

  function seletor(t, cats) {
    var opcoes = cats.slice();
    if (t.categoria && opcoes.indexOf(t.categoria) < 0) opcoes.push(t.categoria);
    return '<select class="fn-cat' + (t.catAuto ? ' is-auto' : '') + '" aria-label="Categoria"' + (t.catAuto ? ' title="Sugestão da Beka: troque se estiver errada"' : '') +
      Acoes.html('BekaFinanceiro.trocarCategoria', [t.id, { $: 'valor' }], 'change') + '>' +
      (t.categoria ? '' : '<option value="" selected>Sem categoria</option>') +
      opcoes.map(function (c) { return '<option' + (c === t.categoria ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>';
  }

  function widgetTransacoes(txs) {

    var sel = estado.cat;
    if (sel) txs = txs.filter(function (t) { return t.tipo === 'despesa' && (t.categoria || 'Outros') === sel; });
    if (estado.semCat) txs = txs.filter(function (t) { return semCategoria(t) || t.id === estado.foco; });
    var ord = txs.slice().sort(function (a, b) { return ordemData(b) < ordemData(a) ? -1 : ordemData(b) > ordemData(a) ? 1 : b.id - a.id; });
    var h = '<section class="sp-widget fn-w fn-coluna" id="fnTransacoes"><div class="sp-widget-hd">Últimas transações</div>';
    if (sel) h += '<div class="fn-sel-hd"><b>' + esc(sel) + '</b> · ' + ord.length + (ord.length === 1 ? ' gasto' : ' gastos') +
      '<button type="button" class="fn-link"' + Acoes.html('BekaFinanceiro.cat', [sel]) + '>Mostrar todas</button></div>';
    if (estado.semCat) h += '<div class="fn-sel-hd"><b>Sem categoria</b> · ' + ord.length + ' neste mês' +
      '<button type="button" class="fn-link"' + Acoes.html('BekaFinanceiro.mostrarSemCategoria', [false]) + '>Mostrar todas</button></div>';
    if (!ord.length) return h + (estado.semCat ? '<div class="fn-vazio">Nenhum lançamento sem categoria neste mês.</div></section>' : '<div class="fn-vazio">Nada neste mês. Importe o extrato do seu banco (arquivo OFX) pelo botão lá em cima.</div></section>');
    var cats = todasCats(), geral = estado.banco === 'geral', bs = bancos();
    var tagBanco = function (t) {
      if (!geral) return '';
      var b = bs.find(function (x) { return x.id === t.bancoId; });
      return b ? '<small class="fn-tx-banco" style="--bc:' + esc(b.cor) + '" title="' + esc(b.nome) + '">' + esc(b.sigla) + '</small>'
        : '<small class="fn-tx-banco is-sem" title="Sem banco: não entra no saldo. Toque em ✎ para escolher o banco.">sem banco</small>';
    };
    var mostrar = estado.tudo ? ord : ord.slice(0, POR_PAGINA);
    var iFoco = ord.findIndex(function (t) { return t.id === estado.foco; });
    if (iFoco >= POR_PAGINA) mostrar = ord;
    h += '<ul class="fn-lista">';
    mostrar.forEach(function (t) {
      var rec = t.tipo === 'receita';
      h += '<li class="fn-tx' + (t.id === estado.foco ? ' is-foco' : '') + '"><span class="fn-tx-data">' + esc(String(t.data || '').slice(0, 5)) + '</span>' +
        '<span class="fn-tx-tit" title="' + esc(t.titulo || '') + '">' + tagBanco(t) + esc(t.titulo || '(sem descrição)') + '</span>' +
        '<span class="fn-valor ' + (rec ? 'pos' : 'neg') + '">' + (rec ? '+ ' : '− ') + reais(t.valor) + '</span>' +
        '<span class="fn-tx-baixo">' + seletor(t, cats) +
        '<button type="button" class="fn-x" aria-label="Editar" title="Editar"' + Acoes.html('editTransacao', [Number(t.id)]) + '>✎</button>' +
        '<button type="button" class="fn-x" aria-label="Remover" title="Remover"' + Acoes.html('removeTransacao', [Number(t.id)]) + '>✕</button></span></li>';
    });
    h += '</ul>';
    if (ord.length > POR_PAGINA) h += '<button type="button" class="fn-link fn-add fn-ver-todas"' + Acoes.html('BekaFinanceiro.verTudo', []) + '>' + (estado.tudo ? 'mostrar menos' : 'ver todas (' + ord.length + ')') + '</button>';
    var n = duvidas().length;
    if (n) h += '<div class="fn-duvidas">' + n + (n === 1 ? ' recebedor sem categoria certa' : ' recebedores sem categoria certa') + '. A Beka pode perguntar a você: diga "vamos organizar o financeiro".' +
      ' <button type="button" class="fn-link"' + Acoes.html('BekaFinanceiro.melhorarCategorias', []) + '>melhorar sozinha</button></div>';
    return h + '</section>';
  }

  var FinBoard = AreaBoard.create({
    id: 'financeiro',
    orderKey:   'ap_fin_card_order',
    layoutKey:  'ap_fin_card_layout',
    hiddenKey:  'fin_cards_hidden',
    widgetsKey: 'ap_fin_widgets',
    defaultOrder: ['transacoes', 'contas', 'gastos'],
    cards: { transacoes: { nome: 'Últimas transações', cor: '#FACC15' }, contas: { nome: 'Contas a pagar', cor: '#FACC15' }, gastos: { nome: 'Gastos por categoria', cor: '#FACC15' } },
    catalog: [
      { id: 'analise',  nome: 'Análise da Beka',    cor: '#A78BFA', icone: '', descricao: 'Quanto sobrou, o que está acima do normal e quanto dá pra guardar.' },
      { id: 'separado', nome: 'Dinheiro separado',  cor: '#22D3EE', icone: '', descricao: 'Caixinhas: reserva, CDB e aplicações.' }
    ],
    widgetBody: function (w) { return w.id === 'analise' ? corpoAnalise(mesEscolhido()) : w.id === 'separado' ? separadoCompacto(mesEscolhido()) : null; },
    rerender: function () { redesenhar(); }
  });
  function quadro() {
    var el = document.getElementById('fnQuadro');
    if (!el) return;
    var txs = doMes(mesEscolhido());
    FinBoard.render(el, { transacoes: widgetTransacoes(txs), contas: widgetContas(), gastos: widgetGastos(txs) });
  }
  function html() {
    var m = mesEscolhido(), txs = doMes(m);
    return '<div class="fn-tela" id="fnTela">' + cabecalho(m, totais(txs), !txs.length) + '<div id="fnQuadro"></div></div>';
  }

  function redesenhar() {
    var el = document.getElementById('fnTela');
    if (!el) return;
    var y = el.parentNode ? el.parentNode.scrollTop : 0;
    var box = document.createElement('div');
    box.innerHTML = html();
    el.replaceWith(box.firstChild);
    quadro();
    var novo = document.getElementById('fnTela');
    if (novo && novo.parentNode) novo.parentNode.scrollTop = y;
  }
  function montar(area) {
    if (!area) return;
    migrarBancos(); garantirBancoExtra(); migrarCategorias();
    if (estado.banco !== 'geral' && !bancoAtual()) estado.banco = 'geral';
    area.innerHTML = html();
    quadro();
    if (typeof AreaBoard !== 'undefined') AreaBoard.syncButton('financeiro');
  }

  Acoes.permitir('BekaFinanceiro.mes', 'BekaFinanceiro.pagarConta', 'BekaFinanceiro.removerConta', 'BekaFinanceiro.novaConta', 'BekaFinanceiro.novaFatura', 'BekaFinanceiro.definirValor',
    'BekaFinanceiro.trocarCategoria', 'BekaFinanceiro.verTudo', 'BekaFinanceiro.cat', 'BekaFinanceiro.mostrarSemCategoria', 'BekaFinanceiro.saldoAtual', 'BekaFinanceiro.ajustarSaldo', 'BekaFinanceiro.melhorarCategorias', 'BekaFinanceiro.lerAnalise', 'BekaFinanceiro.banco', 'BekaFinanceiro.menuBanco', 'BekaFinanceiro.novoBanco', 'BekaFinanceiro.novaCaixinha', 'BekaFinanceiro.ajustarCaixinha', 'BekaFinanceiro.removerCaixinha', 'BekaFinanceiro.escolherBancoSemBanco');

  return {
    montar: montar, redesenhar: redesenhar,
    mes: function (n) { estado.mes = somaMes(mesEscolhido(), Number(n) || 0); estado.tudo = false; estado.cat = null; redesenhar(); },
    novaCaixinha: novaCaixinha, ajustarCaixinha: ajustarCaixinha, removerCaixinha: removerCaixinha,
    banco: escolherBanco, menuBanco: menuBanco, novoBanco: novoBanco, bancoParaImportar: bancoParaImportar, bancoSelecionado: function () { return estado.banco === 'geral' ? null : estado.banco; },
    bancos: function () { migrarBancos(); return bancos(); }, bancoPadrao: bancoPadrao, bancoPorNome: bancoPorNome,
    semBanco: semBanco, moverSemBanco: moverSemBanco, escolherBancoSemBanco: escolherBancoSemBanco,
    cat: function (c) { estado.cat = estado.cat === c ? null : c; redesenhar(); },
    saldoAtual: saldoAtual, ajustarSaldo: ajustarSaldo, lerAnalise: lerAnalise, melhorarCategorias: melhorarCategorias,
    duvidas: duvidas, pularDuvida: pularDuvida, categoriaValida: categoriaValida, categorias: todasCats, rotuloCartao: rotuloCartao,
    mostrarSemCategoria: mostrarSemCategoria, focar: focar, semCategoria: semCategoria,
    verTudo: function () { estado.tudo = !estado.tudo; redesenhar(); },
    sugerir: sugerir, refinarComBeka: refinarComBeka, trocarCategoria: trocarCategoria,
    novaConta: novaConta, novaFatura: novaFatura, definirValor: definirValor, preencherFatura: preencherFatura, pagarConta: pagarConta, removerConta: removerConta,
    _: { chave: chave, totais: totais, gastosPorCategoria: gastosPorCategoria, mesDe: mesDe, mesEscolhido: mesEscolhido, reset: function () { estado = { mes: null, tudo: false, cat: null, leitura: {}, banco: 'geral' }; }, saldoTotal: saldoTotal, saldoEm: saldoEm, saldoDoBanco: saldoDoBanco, fimDoMes: fimDoMes }
  };
})();
