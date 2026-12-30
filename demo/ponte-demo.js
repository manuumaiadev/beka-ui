// ponte-demo.js — Vitrine da Beka.
// No app de verdade (Electron) a página conversa com o processo principal por
// pontes (window.bekaXxx). Aqui cada ponte responde com dados fictícios, sem
// rede, sem chave e sem arquivo. Tudo é refeito a cada abertura: nada é salvo.
(function () {
  'use strict';

  // ── Datas relativas a hoje ────────────────────────────────────────────
  var HOJE = new Date();
  function dia(offset) { var d = new Date(HOJE); d.setDate(d.getDate() + offset); return d; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function br(d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); }
  function horario(offsetDia, h, m) { var d = dia(offsetDia); d.setHours(h, m || 0, 0, 0); return d; }

  // ── Dados guardados (localStorage) refeitos a cada abertura ───────────
  try { localStorage.clear(); } catch (e) {}
  function guardar(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} }

  guardar('ap_nome', 'Visitante');
  guardar('ap_fullname', 'Visitante');
  guardar('ap_email', 'visitante@example.com');
  guardar('ap_cidade', 'São Paulo');
  guardar('theme', 'dark');
  guardar('voiceOut', 'off');
  guardar('bk_som', 'off');
  guardar('bk_escuta', 'off');

  // Saúde
  var agua = [], peso = [], sono = [], treino = [], med = [], bat = [];
  for (var i = 13; i >= 0; i--) {
    var d = dia(-i), s = iso(d);
    agua.push({ date: s, amount: i === 0 ? 1200 : 1400 + ((i * 370) % 900), goal: 2000 });
    if (i % 2 === 0) peso.push({ date: s, peso: +(68.4 - (13 - i) * 0.08).toFixed(1), altura: 1.68 });
    if (i > 0) sono.push({ data: s, inicio: i % 3 ? '23:15' : '00:10', fim: i % 2 ? '07:00' : '06:40', horas: i % 3 ? 7.7 : 6.5 });
    if ([1, 2, 4, 6, 8, 9, 11, 13].indexOf(i) !== -1) treino.push({ date: s, tags: [['Perna'], ['Cardio'], ['Costas'], ['Core']][i % 4], intensidade: 2 + (i % 3), minutos: 30 + (i % 4) * 10, kcal: 180 + (i % 5) * 40 });
    if (i % 2) med.push({ data: s, minutos: 10 });
    bat.push({ date: s, hora: '08:00', bpm: 64 + (i % 6) });
  }
  guardar('hydration_hist', agua);
  guardar('hidrat_hist', agua.map(function (a) { return { date: a.date, ml: a.amount }; }));
  guardar('hydration_last_date', iso(HOJE));
  guardar('bs_hydration', { current: 1200, goal: 2000 });
  guardar('peso_hist', peso);
  guardar('sono_hist', sono);
  guardar('treino_hist', treino);
  guardar('treino_meta', '4');
  guardar('meditacao_hist', med);
  guardar('batimentos_hist', bat);
  guardar('pressao_hist', [{ date: iso(dia(-3)), hora: '08:10', sis: 118, dia: 76 }, { date: iso(dia(-1)), hora: '08:05', sis: 121, dia: 78 }]);
  guardar('calorias_hist', [{ date: iso(dia(-1)), kcal: 220, nota: 'caminhada' }]);
  guardar('mens_data', { last: iso(dia(-9)), ciclo: 28, dur: 5 });
  guardar('bs_sleep', { hours: 7.5, quality: 0.8 });

  // Tarefas do dia
  var tarefas = {};
  tarefas[iso(HOJE)] = [
    { id: 't1', text: 'Revisar a tela de agenda', done: true },
    { id: 't2', text: 'Responder os e-mails da manhã', done: false },
    { id: 't3', text: 'Estudar 30 minutos de inglês', done: false },
    { id: 't4', text: 'Separar a roupa da academia', done: true }
  ];
  guardar('daily_tasks', tarefas);

  // Financeiro (valores fictícios)
  var AA = HOJE.getFullYear(), MM = String(HOJE.getMonth() + 1).padStart(2, '0');
  function dt(dd) { return String(Math.min(dd, HOJE.getDate() || 1)).padStart(2, '0') + '/' + MM + '/' + AA; }
  guardar('ap_bancos', [
    { id: 'azul', nome: 'Banco Azul', sigla: 'BA', cor: '#60A5FA' },
    { id: 'roxo', nome: 'Banco Roxo', sigla: 'BR', cor: '#A78BFA' }
  ]);
  guardar('ap_fin', [
    { id: 1, tipo: 'receita', titulo: 'Salário', valor: 3500, categoria: 'Salário', data: dt(5), bancoId: 'azul' },
    { id: 2, tipo: 'receita', titulo: 'Projeto freelance', valor: 800, categoria: 'Freelance', data: dt(12), bancoId: 'roxo' },
    { id: 3, tipo: 'despesa', titulo: 'Aluguel', valor: 1300, categoria: 'Moradia', data: dt(6), bancoId: 'azul' },
    { id: 4, tipo: 'despesa', titulo: 'Mercado', valor: 420.5, categoria: 'Alimentação', data: dt(7), bancoId: 'roxo' },
    { id: 5, tipo: 'despesa', titulo: 'Internet', valor: 99.9, categoria: 'Contas', data: dt(10), bancoId: 'azul' },
    { id: 6, tipo: 'despesa', titulo: 'Delivery', valor: 86.4, categoria: 'Alimentação', data: dt(14), bancoId: 'roxo' },
    { id: 7, tipo: 'despesa', titulo: 'Transporte por app', valor: 64.2, categoria: 'Transporte', data: dt(15), bancoId: 'roxo' },
    { id: 8, tipo: 'despesa', titulo: 'Academia', valor: 110, categoria: 'Saúde', data: dt(3), bancoId: 'azul' },
    { id: 9, tipo: 'despesa', titulo: 'Cinema', valor: 48, categoria: 'Lazer', data: dt(18), bancoId: 'roxo' },
    { id: 10, tipo: 'despesa', titulo: 'Curso online', valor: 79.9, categoria: 'Educação', data: dt(20), bancoId: 'azul' }
  ]);
  guardar('ap_contas_pagar', [
    { id: 1, titulo: 'Conta de luz', valor: 132.4, venc: iso(dia(4)), paga: false, mensal: true },
    { id: 2, titulo: 'Fatura Banco Roxo', valor: null, venc: iso(dia(9)), paga: false, mensal: true, fatura: true, bancoId: 'roxo' }
  ]);

  // Projetos (quadro)
  guardar('bs_projects', [
    { id: 'p1', titulo: 'Beka', descricao: 'Assistente pessoal de desktop', cor: '#8B5CF6',
      colunas: ['A fazer', 'Em andamento', 'Concluído'],
      cards: [
        { id: 'c1', titulo: 'Tela de comunicação', descricao: '', coluna: 'Em andamento', prioridade: 'alta', prazo: null },
        { id: 'c2', titulo: 'Widgets em vidro', descricao: '', coluna: 'Concluído', prioridade: 'média', prazo: null },
        { id: 'c3', titulo: 'Resumo do dia por voz', descricao: '', coluna: 'A fazer', prioridade: 'média', prazo: null }
      ] },
    { id: 'p2', titulo: 'Portfólio', descricao: 'Site pessoal', cor: '#22C55E',
      colunas: ['A fazer', 'Em andamento', 'Concluído'],
      cards: [
        { id: 'c4', titulo: 'Linha do tempo', descricao: '', coluna: 'Concluído', prioridade: 'média', prazo: null },
        { id: 'c5', titulo: 'Cards dos projetos', descricao: '', coluna: 'Em andamento', prioridade: 'alta', prazo: null }
      ] },
    { id: 'p3', titulo: 'App de treinos', descricao: 'App para personal trainers', cor: '#F97316',
      colunas: ['A fazer', 'Em andamento', 'Concluído'],
      cards: [{ id: 'c6', titulo: 'Fichas de treino', descricao: '', coluna: 'A fazer', prioridade: 'baixa', prazo: null }] }
  ]);

  // Trabalho
  guardar('ap_work_companies', [{ id: 'emp-1', nome: 'Empresa Exemplo', horario: '09:00–12:00 · 13:00–18:00', salario: '' }]);

  // Notícias (cache do card, já "buscado agora")
  var NOTICIAS = [
    { _cat: 'tech', title: 'Startups brasileiras apostam em assistentes de IA para pequenas empresas', description: 'Ferramentas que entendem voz e texto ganham espaço no dia a dia do comércio.', source: { name: 'Portal Exemplo' } },
    { _cat: 'tech', title: 'Novo padrão para apps de desktop promete abrir mais rápido', description: 'Projetos em Electron e similares discutem formas de reduzir o consumo de memória.', source: { name: 'Tech Exemplo' } },
    { _cat: 'tech', title: 'Cursos de programação crescem entre quem muda de carreira', description: 'Escolas relatam mais alunos vindos de outras áreas.', source: { name: 'Jornal Exemplo' } },
    { _cat: 'economia', title: 'Pix bate recorde de transações em um único dia', description: 'Movimento de fim de ano puxou o volume de pagamentos instantâneos.', source: { name: 'Economia Exemplo' } },
    { _cat: 'economia', title: 'Inflação desacelera e alimentos ficam mais estáveis', description: 'Índice do mês veio abaixo do esperado pelo mercado.', source: { name: 'Portal Exemplo' } }
  ].map(function (a, n) { a.url = ''; a.image = null; a.publishedAt = new Date(HOJE.getTime() - (n + 1) * 3600000).toISOString(); return a; });
  guardar('bekaNewsCache', { ts: Date.now(), articles: NOTICIAS });

  // Conversa inicial no chat
  guardar('ap_msgs', [
    { role: 'assistant', text: 'Oi! Eu sou a Beka. Esta é uma prévia com dados fictícios: pode clicar nas áreas e me mandar uma mensagem.', time: '' }
  ]);

  // ── Ajudantes ─────────────────────────────────────────────────────────
  function ok(v) { return Promise.resolve(v); }
  function texto(v) { return typeof v === 'string' ? v : ''; }
  function b64url(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function nadaFeito() { return ok({ ok: false, demo: true, motivo: 'Modo visitante: nada é salvo nem enviado.' }); }

  // Qualquer função que a página chame e não esteja aqui responde "não disponível na prévia".
  function ponte(nome, api) {
    var alvo = Object.assign({}, api);
    var p = typeof Proxy === 'function' ? new Proxy(alvo, {
      get: function (o, k) {
        if (k in o) return o[k];
        if (typeof k !== 'string') return undefined;
        return function () { return nadaFeito(); };
      }
    }) : alvo;
    window[nome] = p;
  }

  // ── Google (agenda e e-mail fictícios) ────────────────────────────────
  var CONTAS = [
    { id: 'pes', email: 'visitante@example.com', apelido: 'Pessoal', cor: '#60A5FA', padrao: true, valida: true, papel: 'pessoal', nome: 'Visitante' },
    { id: 'tra', email: 'visitante.trabalho@example.com', apelido: 'Trabalho', cor: '#F59E0B', padrao: false, valida: true, papel: 'trabalho', nome: 'Visitante' }
  ];
  var EVENTOS = {
    pes: [
      { id: 'e1', summary: 'Academia', start: horario(0, 18, 30), end: horario(0, 19, 30) },
      { id: 'e2', summary: 'Jantar com a família', start: horario(0, 20, 0), end: horario(0, 21, 30) },
      { id: 'e3', summary: 'Dentista', start: horario(2, 10, 0), end: horario(2, 11, 0) },
      { id: 'e4', summary: 'Cinema com amigos', start: horario(3, 19, 0), end: horario(3, 22, 0) },
      { id: 'e5', summary: 'Feira no parque', start: horario(5, 9, 0), end: horario(5, 11, 0) }
    ],
    tra: [
      { id: 'e6', summary: 'Daily do time', start: horario(0, 9, 0), end: horario(0, 9, 15) },
      { id: 'e7', summary: 'Revisão de código', start: horario(1, 14, 0), end: horario(1, 15, 0) },
      { id: 'e8', summary: 'Entrevista técnica', start: horario(4, 15, 0), end: horario(4, 16, 0) }
    ]
  };
  function eventoGoogle(e) {
    return { id: e.id, summary: e.summary, status: 'confirmed', start: { dateTime: e.start.toISOString() }, end: { dateTime: e.end.toISOString() } };
  }
  var EMAILS = {
    pes: [
      { id: 'm1', de: 'Loja Exemplo <pedidos@loja.example.com>', assunto: 'Seu pedido saiu para entrega', texto: 'Seu pedido está a caminho e deve chegar hoje até as 18h.', h: 2, lida: false },
      { id: 'm2', de: 'Ana Souza <ana.souza@example.com>', assunto: 'Fotos do fim de semana', texto: 'Separei as fotos do passeio, te mando o link mais tarde!', h: 5, lida: false },
      { id: 'm3', de: 'Biblioteca Municipal <avisos@biblioteca.example.com>', assunto: 'Devolução do livro', texto: 'Lembrete: o prazo para devolver o livro termina na sexta-feira.', h: 26, lida: true }
    ],
    tra: [
      { id: 'm4', de: 'Recrutamento Exemplo <vagas@empresa.example.com>', assunto: 'Próxima etapa do processo', texto: 'Gostaríamos de agendar a entrevista técnica para quinta-feira às 15h.', h: 1, lida: false },
      { id: 'm5', de: 'GitHub <noreply@github.example.com>', assunto: 'Nova revisão no seu pull request', texto: 'Um revisor comentou no seu pull request "tela de agenda".', h: 4, lida: false },
      { id: 'm6', de: 'Carlos Lima <carlos.lima@example.com>', assunto: 'Ajuste no relatório', texto: 'Consegue revisar a tabela da página 2 até amanhã?', h: 30, lida: true }
    ]
  };
  function msgGmail(m) {
    return {
      id: m.id, threadId: 't' + m.id, labelIds: m.lida ? ['INBOX'] : ['INBOX', 'UNREAD'], snippet: m.texto,
      internalDate: String(HOJE.getTime() - m.h * 3600000),
      payload: { mimeType: 'text/plain', headers: [{ name: 'From', value: m.de }, { name: 'Subject', value: m.assunto }, { name: 'Date', value: new Date(HOJE.getTime() - m.h * 3600000).toUTCString() }], body: { data: b64url(m.texto) } }
    };
  }
  function contaDoPedido(id) { return id === 'tra' ? 'tra' : 'pes'; }
  function respostaGoogle(status, obj) { return ok({ status: status, corpo: obj == null ? '' : JSON.stringify(obj) }); }

  function pedidoGoogle(p) {
    p = p || {};
    var url = texto(p.url), metodo = texto(p.metodo) || 'GET', conta = contaDoPedido(p.conta);
    var u; try { u = new URL(url); } catch (e) { return respostaGoogle(400, { error: { message: 'endereço inválido' } }); }
    var caminho = u.pathname, q = u.searchParams;
    if (/\/oauth2\/v3\/userinfo$/.test(caminho)) return respostaGoogle(200, { given_name: 'Visitante', name: 'Visitante', email: CONTAS[0].email });
    if (/\/calendar\/v3\/calendars\/[^/]+\/events/.test(caminho)) {
      if (metodo === 'DELETE') return respostaGoogle(204, null);
      if (metodo !== 'GET') {
        var corpo = {}; try { corpo = JSON.parse(p.corpo || '{}'); } catch (e) {}
        return respostaGoogle(200, Object.assign({ id: 'novo-' + Date.now() }, corpo));
      }
      var de = q.get('timeMin') ? Date.parse(q.get('timeMin')) : 0, ate = q.get('timeMax') ? Date.parse(q.get('timeMax')) : Infinity;
      var itens = (EVENTOS[conta] || []).filter(function (e) { return e.end.getTime() >= de && e.start.getTime() <= ate; }).map(eventoGoogle);
      return respostaGoogle(200, { items: itens });
    }
    if (/tasks\/v1\//.test(caminho)) return respostaGoogle(200, metodo === 'GET' ? { items: [] } : { id: 'tarefa-' + Date.now() });
    if (/\/gmail\/v1\/users\/me\/labels\//.test(caminho)) {
      var naoLidas = EMAILS[conta].filter(function (m) { return !m.lida; }).length;
      return respostaGoogle(200, { id: 'INBOX', messagesTotal: 42, messagesUnread: naoLidas, threadsTotal: 40, threadsUnread: naoLidas });
    }
    if (/\/(modify|batchModify)$/.test(caminho)) return respostaGoogle(200, {});
    var mt = caminho.match(/\/gmail\/v1\/users\/me\/(messages|threads)(?:\/([^/]+))?$/);
    if (mt) {
      var lista = EMAILS[conta], busca = q.get('q') || '';
      if (/is:unread/.test(busca)) lista = lista.filter(function (m) { return !m.lida; });
      if (!mt[2]) {
        return respostaGoogle(200, mt[1] === 'messages'
          ? { messages: lista.map(function (m) { return { id: m.id, threadId: 't' + m.id }; }), resultSizeEstimate: lista.length }
          : { threads: lista.map(function (m) { return { id: 't' + m.id, snippet: m.texto }; }), resultSizeEstimate: lista.length });
      }
      var id = decodeURIComponent(mt[2]).replace(/^t/, '');
      var m = EMAILS.pes.concat(EMAILS.tra).find(function (x) { return x.id === id; });
      if (!m) return respostaGoogle(404, { error: { message: 'não encontrado' } });
      return respostaGoogle(200, mt[1] === 'messages' ? msgGmail(m) : { id: 't' + m.id, messages: [msgGmail(m)] });
    }
    return respostaGoogle(404, { error: { message: 'não disponível na prévia' } });
  }

  ponte('bekaGoogleAPI', {
    estado: function () {
      return { conectado: true, valido: true, pronto: true,
               passos: CONTAS.map(function (c) { return { papel: c.papel, ok: true, conta: c.id, email: c.email, nome: c.nome }; }) };
    },
    contas: function () { return CONTAS.map(function (c) { return Object.assign({}, c); }); },
    garantir: function (conta) { return ok({ ok: true, conta: conta || 'pes' }); },
    entrar: function () { return nadaFeito(); },
    adicionar: function () { return nadaFeito(); },
    reconectar: function () { return nadaFeito(); },
    editar: function () { return nadaFeito(); },
    desconectar: function () { return nadaFeito(); },
    pedido: pedidoGoogle
  });

  // ── Chaves: a prévia finge que as chaves estão configuradas (nenhuma existe) ──
  ponte('bekaCofre', {
    estado: function () { return ok({}); },
    configuradas: function () { return { claude: true, gnews: true }; },
    salvar: function () { return nadaFeito(); },
    apagar: function () { return nadaFeito(); },
    testar: function () { return nadaFeito(); },
    migrar: function () { return ok({ ok: true, migrados: [] }); }
  });

  ponte('electronAPI', {
    googleClientIdStatus: function () { return ok({ configurado: false }); }
  });
  ponte('bekaNewsAPI', {
    fetchArticle: function () { return ok({ ok: false, erro: 'Na prévia as notícias são de exemplo e não têm matéria completa.' }); }
  });
  ponte('bekaVoiceAPI', {
    getSettings: function () { return ok({ provider: 'elevenlabs', voiceId: '', configurada: false, final: '' }); },
    getTtsEndpoint: function () { return ok(null); },
    frasePensando: function () { return ok(null); },
    getLiveSttToken: function () { return ok(null); }
  });
  ponte('bekaClaudeAPI', {
    criar: function () { return ok({ content: [{ type: 'text', text: 'Exemplo de resposta da Beka nesta prévia.' }], usage: {} }); },
    cancelar: function () { return ok(true); }
  });
  ponte('bekaServicos', {
    gnews: function () { return ok({ status: 200, corpo: JSON.stringify({ totalArticles: NOTICIAS.length, articles: NOTICIAS }) }); },
    github: function () { return ok({ ok: false, erro: 'rede' }); },
    githubAtualizacoes: function () {
      return ok({ ok: true, itens: [
        { titulo: 'Tela de agenda com visão da semana', quando: new Date(HOJE.getTime() - 20 * 3600000).toISOString() },
        { titulo: 'Correção no cálculo do resumo do mês', quando: new Date(HOJE.getTime() - 50 * 3600000).toISOString() },
        { titulo: 'Novo filtro na lista de pedidos', quando: new Date(HOJE.getTime() - 90 * 3600000).toISOString() }
      ] });
    },
    claudeAoEvento: function () {}
  });
  ponte('bekaSpotifyAPI', {
    estado: function () { return { conectado: false }; },
    tokenAcesso: function () { return ok(null); }
  });

  // Arquivos da Beka: só na memória desta aba.
  var ARQ = {}, PASTAS = {};
  var RAIZ = 'BEKA';
  function erroArq(code) { var e = new Error(code); e.code = code; return e; }
  function norm(p) { return String(p || '').replace(/[\\/]+/g, '\\'); }
  function juntar() {
    var partes = [];
    for (var i = 0; i < arguments.length; i++) { var s = arguments[i]; if (typeof s === 'string' && s) partes.push(s); }
    return norm(partes.join('\\'));
  }
  ponte('bekaArquivos', {
    raiz: RAIZ,
    fs: {
      existsSync: function (p) { p = norm(p); return p in ARQ || p in PASTAS || p === RAIZ; },
      readFileSync: function (p) { p = norm(p); if (!(p in ARQ)) throw erroArq('ENOENT'); return ARQ[p]; },
      writeFileSync: function (p, t) { ARQ[norm(p)] = String(t == null ? '' : t); },
      appendFileSync: function (p, t) { p = norm(p); ARQ[p] = (ARQ[p] || '') + String(t == null ? '' : t); },
      renameSync: function (a, b) { a = norm(a); b = norm(b); if (!(a in ARQ)) throw erroArq('ENOENT'); ARQ[b] = ARQ[a]; delete ARQ[a]; },
      copyFileSync: function (a, b) { a = norm(a); if (!(a in ARQ)) throw erroArq('ENOENT'); ARQ[norm(b)] = ARQ[a]; },
      unlinkSync: function (p) { delete ARQ[norm(p)]; },
      mkdirSync: function (p) { PASTAS[norm(p)] = true; },
      readdirSync: function (p) {
        p = norm(p) + '\\';
        var nomes = {};
        Object.keys(ARQ).concat(Object.keys(PASTAS)).forEach(function (k) { if (k.indexOf(p) === 0) nomes[k.slice(p.length).split('\\')[0]] = true; });
        return Object.keys(nomes);
      },
      statSync: function (p) { p = norm(p); var t = ARQ[p]; if (t === undefined && !(p in PASTAS)) throw erroArq('ENOENT'); return { size: t ? t.length : 0, mtimeMs: Date.now(), isDirectory: p in PASTAS }; }
    },
    path: {
      join: juntar,
      dirname: function (p) { p = String(p || ''); var i = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/')); return i > 0 ? p.slice(0, i) : p; }
    }
  });

  ponte('bekaMemoria', { exportar: function () { return { ok: false }; } });
  ponte('bekaLinks', { abrir: function (url) { return ok({ ok: false }); } });
  ponte('bekaJanela', {
    minimizar: function () {}, trazerJanela: function () {}, maximizar: function () {}, fechar: function () {},
    estaMaximizada: function () { return ok(false); }, capturarTela: function () { return ok({ ok: false }); },
    aoMudarEstado: function () {}, aoAtalhoMic: function () {}
  });
  ponte('bekaIlhaPonte', { estado: function () {}, avisar: function () {}, aoComando: function () {}, aoPedirEstado: function () {}, aoVisivel: function () {} });
  ponte('bekaVadAPI', { arquivos: function () { return ok(null); } });
  ponte('bekaAtivacao', {
    estado: function () { return ok({ instalado: false, ligado: false }); },
    palmas: function () {}, audio: function () {}, aoEvento: function () {}
  });

  // WhatsApp fictício (só leitura)
  var agoraSeg = Math.floor(HOJE.getTime() / 1000);
  var WA = {
    pessoal: [
      { id: 'c1@c.us', name: 'Mãe', unreadCount: 2, isGroup: false, lastMessage: { body: 'Você vem no domingo?', fromMe: false, timestamp: agoraSeg - 1800 } },
      { id: 'c2@c.us', name: 'Ana Souza', unreadCount: 0, isGroup: false, lastMessage: { body: 'Combinado, até sábado!', fromMe: true, timestamp: agoraSeg - 7200 } },
      { id: 'g1@g.us', name: 'Amigos do curso', unreadCount: 5, isGroup: true, lastMessage: { body: 'Alguém já fez o exercício 3?', fromMe: false, timestamp: agoraSeg - 3600 } }
    ],
    trabalho: [
      { id: 'c3@c.us', name: 'Carlos Lima', unreadCount: 1, isGroup: false, lastMessage: { body: 'Conseguiu ver o relatório?', fromMe: false, timestamp: agoraSeg - 2400 } }
    ]
  };
  var WA_MSGS = {
    'c1@c.us': [{ id: 'w1', body: 'Oi, filha!', fromMe: false, timestamp: agoraSeg - 2000 }, { id: 'w2', body: 'Você vem no domingo?', fromMe: false, timestamp: agoraSeg - 1800 }],
    'c2@c.us': [{ id: 'w3', body: 'Bora no cinema sábado?', fromMe: false, timestamp: agoraSeg - 8000 }, { id: 'w4', body: 'Combinado, até sábado!', fromMe: true, timestamp: agoraSeg - 7200 }],
    'g1@g.us': [{ id: 'w5', body: 'Alguém já fez o exercício 3?', fromMe: false, timestamp: agoraSeg - 3600 }],
    'c3@c.us': [{ id: 'w6', body: 'Conseguiu ver o relatório?', fromMe: false, timestamp: agoraSeg - 2400 }]
  };
  function conta(c) { return c === 'trabalho' ? 'trabalho' : 'pessoal'; }
  ponte('bekaWhatsApp', {
    aoEvento: function () {},
    estado: function () { return ok({ pessoal: { status: 'conectado', qr: null }, trabalho: { status: 'conectado', qr: null } }); },
    conversas: function (c) { return ok(JSON.parse(JSON.stringify(WA[conta(c)]))); },
    mensagens: function (c, chatId) { return ok(JSON.parse(JSON.stringify(WA_MSGS[texto(chatId)] || []))); },
    marcarLida: function () { return ok({ ok: true }); },
    enviar: function () { return ok({ ok: false, erro: 'Modo visitante: nenhuma mensagem é enviada.' }); }
  });

  // Consumo (valores de exemplo)
  function resumoConsumo() {
    var mes = AA + '-' + MM, dias = [], n = new Date(AA, HOJE.getMonth() + 1, 0).getDate();
    for (var k = 1; k <= n; k++) dias.push({ dia: mes + '-' + String(k).padStart(2, '0'), usd: k <= HOJE.getDate() ? +(0.12 + (k % 5) * 0.04).toFixed(2) : 0 });
    return {
      mes: mes, atual: true, meses: [mes], orcamento_usd: 20, cotacao_brl: 5.5, total_usd: 6.4, pct: 32, previsao_usd: 9.8,
      claude: { usd: 4.1, chamadas: 180, conversas: 46, custo_medio_conversa_usd: 0.09, tokens: { entrada: 0, cache_5m: 0, cache_1h: 0, cache_lido: 0, saida: 0 }, economia_cache_usd: 1.2, por_modelo: {}, por_origem: {}, modelos_sem_preco: [] },
      groq: { usd: 0.3, chamadas: 120, minutos: 38, minutos_cobrados: 40 },
      elevenlabs: { caracteres_local: 21000, falas: 150, por_conta: { principal: { caracteres: 21000, falas: 150 }, reserva: { caracteres: 0, falas: 0 }, sem_conta: { caracteres: 0, falas: 0 } },
                    escuta_minutos: 0, escutas: 0, escuta_por_conta: {}, assinatura_usd: 2, assinatura_por_conta: { principal: 2, reserva: 0 } },
      gnews: { hoje: 4, limite_dia: 100, mes: 60 }, por_dia: dias, claude_saldo: null, avisos_dados: [], precos_consultados_em: null
    };
  }
  ponte('bekaUsageAPI', {
    registrar: function () { return ok(true); },
    resumo: function () { return ok(resumoConsumo()); },
    getConfig: function () { return ok({ orcamento_usd: 20, cotacao_brl: 5.5 }); },
    marcarAviso: function () { return ok(true); },
    elevenlabs: function () { return ok(null); }
  });
  ponte('bekaAbrirApps', { lista: function () { return ok([]); } });
  ponte('bekaSaidaSom', { listar: function () { return ok({ ok: true, saidas: [] }); } });
  ponte('bekaNotificacoes', {
    listar: function () {
      var t = HOJE.getTime();
      return ok({ status: 'Allowed', itens: [
        { id: 'n1', app: 'LinkedIn', appId: 'linkedin', linhas: ['LinkedIn', 'Sua publicação teve 12 novas reações'], quando: new Date(t - 3000000).toISOString() },
        { id: 'n2', app: 'GitHub', appId: 'github', linhas: ['GitHub', 'Pull request aprovado: tela de agenda'], quando: new Date(t - 6000000).toISOString() }
      ] });
    },
    aoChegar: function () {}, aoIniciais: function () {}, aoStatus: function () {}
  });
})();
