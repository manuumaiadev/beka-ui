

var BekaGithub = (function () {
  'use strict';
  var CHAVE_NOV = 'bk_gh_novidades', CHAVE_ST = 'bk_gh_status', CHAVE_PADRAO = 'bk_gh_padrao';
  var UM_DIA = 24 * 3600 * 1000, INTERVALO = 10 * 60 * 1000, MAX_NOV = 30;
  var REPO_OK = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;

  function lerJSON(k, padrao) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravarJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function normalizarRepo(txt) {
    var s = String(txt || '').trim().replace(/^https?:\/\//i, '').replace(/^(www\.)?github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
    s = s.split('/').slice(0, 2).join('/');
    return REPO_OK.test(s) ? s : '';
  }

  function colunasDe(p) {
    var c = p.colunas || [];
    return { inicio: c[0], meio: c.length >= 4 ? c[2] : c.length >= 3 ? c[1] : c[0], fim: c[c.length - 1] };
  }
  function idDe(repo, tipo, numero) { return 'gh-' + repo.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + tipo + '-' + numero; }

  function alvoIssue(issue, prs) {
    if (issue.estado === 'fechado') return 'fim';
    var ligados = prs.filter(function (pr) { return (pr.issues || []).indexOf(issue.numero) !== -1; });
    if (ligados.some(function (pr) { return pr.merged; })) return 'fim';
    if (ligados.some(function (pr) { return pr.estado === 'aberto'; })) return 'meio';
    return 'inicio';
  }
  function alvoPR(pr) { return pr.merged ? 'fim' : pr.estado === 'aberto' ? 'meio' : null; }

  function aplicar(p, repo, itens) {
    var cols = colunasDe(p);
    if (!cols.inicio) return { projeto: p, eventos: [], mudou: false };
    var issues = itens.filter(function (i) { return i.tipo === 'issue'; });
    var prs = itens.filter(function (i) { return i.tipo === 'pr'; });
    var numerosIssue = issues.map(function (i) { return i.numero; });
    var cards = (p.cards || []).slice();
    var primeira = p.ghRepo !== repo;
    var eventos = [], mudou = primeira;

    var nome = (typeof BekaProjetos !== 'undefined' && BekaProjetos.ehPropria && BekaProjetos.ehPropria({ titulo: p.titulo, ghRepo: repo })) ? 'meu sistema' : p.titulo;

    function acharCard(tipo, numero) {
      for (var k = 0; k < cards.length; k++) {
        var g = cards[k].gh;
        if (g && g.repo === repo && g.tipo === tipo && g.numero === numero) return k;
      }
      return -1;
    }
    function contar(item, alvo, novo) {
      var rotulo = item.tipo === 'pr' ? 'PR #' + item.numero : 'Issue #' + item.numero;
      if (item.tipo === 'pr') {
        if (alvo === 'meio') eventos.push(item.rascunho ? rotulo + ' do ' + nome + ' foi aberto como rascunho' : rotulo + ' do ' + nome + ' está pronto pra testar');
        else if (alvo === 'fim') eventos.push(rotulo + ' do ' + nome + ' entrou com merge');
      } else {
        if (novo && alvo === 'inicio') eventos.push('issue nova no ' + nome + ': ' + item.titulo);
        else if (alvo === 'meio') {
          var pr = prs.filter(function (x) { return x.estado === 'aberto' && (x.issues || []).indexOf(item.numero) !== -1; })[0];
          eventos.push(pr && !pr.rascunho ? 'PR #' + pr.numero + ' do ' + nome + ' (' + item.titulo + ') está pronto pra testar'
                                          : rotulo + ' do ' + nome + ' (' + item.titulo + ') está em andamento');
        }
        else if (alvo === 'fim') eventos.push(rotulo + ' do ' + nome + ' (' + item.titulo + ') foi concluída');
      }
    }
    function extras(gh, item) {
      if (item.fechado) gh.fechado = item.fechado; else delete gh.fechado;
      if (item.atualizado) gh.atualizado = item.atualizado;
      gh.rascunho = !!item.rascunho;
      if (item.resumo) gh.resumo = String(item.resumo).slice(0, 400);
      return gh;
    }
    function aplicarItem(item, alvo) {
      var k = acharCard(item.tipo, item.numero);
      if (k === -1) {
        if (alvo == null || (primeira && alvo === 'fim')) return;
        cards.push({
          id: idDe(repo, item.tipo, item.numero),
          titulo: item.tipo === 'pr' ? 'PR #' + item.numero + ': ' + item.titulo : item.titulo,
          descricao: item.url ? 'GitHub: ' + item.url : '',
          coluna: cols[alvo], prioridade: 'média', prazo: null,
          gh: extras({ repo: repo, tipo: item.tipo, numero: item.numero, url: item.url || '', marca: alvo }, item)
        });
        if (alvo !== 'fim' && item.atualizado) cards[cards.length - 1].colunaEm = Date.parse(item.atualizado) || Date.now();
        mudou = true;
        if (!primeira) contar(item, alvo, true);
        else if (item.tipo === 'pr' && alvo === 'meio') contar(item, alvo, true);
        return;
      }
      var c = cards[k];

      var novoGh = extras(Object.assign({}, c.gh), item);
      if (novoGh.fechado !== c.gh.fechado || novoGh.resumo !== c.gh.resumo || novoGh.atualizado !== c.gh.atualizado || novoGh.rascunho !== c.gh.rascunho) { c = cards[k] = Object.assign({}, c, { gh: novoGh }); mudou = true; }

      if (!c.colunaEm && c.coluna !== cols.fim && item.atualizado) { c = cards[k] = Object.assign({}, c, { colunaEm: Date.parse(item.atualizado) || Date.now() }); mudou = true; }
      if (alvo == null || c.gh.marca === alvo) return;
      cards[k] = Object.assign({}, c, { coluna: cols[alvo], colunaEm: Date.now(), gh: Object.assign({}, c.gh, { marca: alvo, url: item.url || c.gh.url }) });
      mudou = true;
      contar(item, alvo, false);
    }

    issues.forEach(function (i) {

      var abertos = prs.filter(function (pr) { return pr.estado === 'aberto' && (pr.issues || []).indexOf(i.numero) !== -1; });
      aplicarItem(abertos.length && abertos.every(function (pr) { return pr.rascunho; }) ? Object.assign({}, i, { rascunho: true }) : i, alvoIssue(i, prs));
    });

    prs.forEach(function (pr) {
      var temIssue = (pr.issues || []).some(function (n) { return numerosIssue.indexOf(n) !== -1; });
      if (!temIssue) aplicarItem(pr, alvoPR(pr));
    });

    var novo = Object.assign({}, p, { cards: cards, ghRepo: repo });
    return { projeto: novo, eventos: eventos, mudou: mudou };
  }

  function guardarNovidades(eventos, agora) {
    if (!eventos.length) return;
    var lista = lerJSON(CHAVE_NOV, []).filter(function (e) { return agora - e.quando < UM_DIA; });
    eventos.forEach(function (t) { lista.push({ quando: agora, texto: t }); });
    gravarJSON(CHAVE_NOV, lista.slice(-MAX_NOV));
  }

  function novidades(max, agora) {
    agora = agora || Date.now();
    var lista = lerJSON(CHAVE_NOV, []).filter(function (e) { return agora - e.quando < UM_DIA; });
    return lista.reverse().map(function (e) { return e.texto; }).slice(0, max || 3);
  }

  function status(projectId) { return lerJSON(CHAVE_ST, {})[projectId] || null; }
  function gravarStatus(projectId, st) { var o = lerJSON(CHAVE_ST, {}); o[projectId] = st; gravarJSON(CHAVE_ST, o); }

  var ERROS = {
    repo: 'o repositório não parece "dono/nome"',
    token: 'o token do GitHub foi recusado (Configurações → Chaves API)',
    nao_achei: 'não achei esse repositório com o token salvo',
    privado_sem_token: 'repositório privado ou inexistente: coloque o token em Configurações → Chaves API',
    limite: 'o GitHub pediu pra esperar (limite de leituras); tento de novo depois',
    limite_sem_token: 'sem token o GitHub libera poucas leituras por hora: coloque o token em Configurações → Chaves API',
    sem_permissao: 'o token não tem acesso a esse repositório (Issues: Read and write; Pull requests: Read-only)',
    tempo: 'o GitHub demorou demais', rede: 'sem internet agora', resposta: 'resposta estranha do GitHub',
    sem_token: 'falta o token do GitHub: crie um em github.com → Settings → Developer settings → Fine-grained tokens, com a permissão Issues em "Read and write", e cole em Configurações → Chaves API',
    sem_escrita: 'o token do GitHub é só de leitura: no GitHub, mude a permissão Issues do token para "Read and write" e cole o token de novo em Configurações → Chaves API',
    issues_desligadas: 'as issues estão desligadas nesse repositório (Settings → Features → Issues)',
    dados: 'o GitHub recusou o texto da issue', sem_titulo: 'a issue precisa de um título', nada: 'não tinha nada pra mudar',
    numero: 'número de issue inválido', sem_repo: 'o projeto não tem repositório do GitHub ligado (dá pra ligar no perfil do projeto)'
  };
  function textoErro(e) { return ERROS[e] || ('erro ' + e); }

  function projetos() { return (typeof BekaState !== 'undefined' && BekaState.get('projects')) || []; }

  async function sincronizar(projectId) {
    var p = projetos().find(function (x) { return x.id === projectId; });
    if (!p || !p.github || p.arquivado) return { ok: false, erro: 'sem_repo' };
    var api = window.bekaServicos && window.bekaServicos.github;
    if (!api) return { ok: false, erro: 'rede' };
    var r;
    try { r = await api(p.github); } catch (e) { r = { ok: false, erro: 'rede' }; }
    var agora = Date.now();
    if (!r || !r.ok) {
      gravarStatus(projectId, { quando: agora, erro: (r && r.erro) || 'rede' });
      return { ok: false, erro: (r && r.erro) || 'rede' };
    }

    var atual = projetos().find(function (x) { return x.id === projectId; });
    if (!atual || atual.github !== p.github) return { ok: false, erro: 'mudou' };
    var res = aplicar(atual, p.github, r.itens || []);
    if (res.mudou) BekaState.set('projects', projetos().map(function (x) { return x.id === projectId ? res.projeto : x; }));
    guardarNovidades(res.eventos, agora);
    gravarStatus(projectId, { quando: agora, erro: null, eventos: res.eventos.length });
    return { ok: true, mudou: res.mudou, eventos: res.eventos };
  }

  function temToken() {
    try { return !!(window.bekaCofre && window.bekaCofre.configuradas().github); } catch (e) { return false; }
  }

  var _rodando = false;
  async function sincronizarTodos(automatico) {
    if (automatico === true && !temToken()) return [];
    if (_rodando) return [];
    _rodando = true;
    var out = [];
    try {
      var ps = projetos().filter(function (p) { return p.github && !p.arquivado; });
      for (var i = 0; i < ps.length; i++) out.push(await sincronizar(ps[i].id));
    } finally { _rodando = false; }
    var mexeu = out.some(function (r) { return r.ok && r.mudou; });
    if (mexeu) {
      if (typeof _pjRedesenharSeVisivel === 'function') _pjRedesenharSeVisivel();
      if (typeof _renderHomeRail === 'function') _renderHomeRail();

      if (window._bekaCurrentView === 'projetos' && out.some(function (r) { return r.ok && r.eventos && r.eventos.length; }) &&
          typeof BekaSom !== 'undefined') BekaSom.tocar();
    }
    return out;
  }

  function ligar(projectId, texto) {
    var repo = texto ? normalizarRepo(texto) : '';
    if (texto && !repo) return { ok: false, erro: 'repo' };
    var achou = false;
    BekaState.set('projects', projetos().map(function (p) {
      if (p.id !== projectId) return p;
      achou = true;
      var n = Object.assign({}, p);
      if (repo) n.github = repo; else delete n.github;
      return n;
    }));
    return achou ? { ok: true, repo: repo } : { ok: false, erro: 'projeto' };
  }

  function ligarPadrao() {
    if (lerJSON(CHAVE_PADRAO, false)) return;
    var beka = projetos().find(function (p) { return !p.arquivado && !p.github && /^beka\b/i.test(String(p.titulo || '')); });
    if (beka) ligar(beka.id, 'exemplo/beka');
    gravarJSON(CHAVE_PADRAO, true);
  }

  function iniciar() {
    if (typeof BekaState === 'undefined' || !window.bekaServicos) return;
    ligarPadrao();
    setTimeout(function () { sincronizarTodos(true); }, 20000);
    setInterval(function () { sincronizarTodos(true); }, INTERVALO);
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else setTimeout(iniciar, 0);
  }

  var REPO_BEKA = 'exemplo/beka';

  function vincular(p, repo, issue, campos, cardId) {
    campos = campos || {};
    var cards = (p.cards || []).slice();
    var gh = { repo: repo, tipo: 'issue', numero: issue.numero, url: issue.url || '', marca: 'inicio' };
    var k = -1;
    for (var i = 0; i < cards.length; i++) {
      var g = cards[i].gh;
      if (g && g.repo === repo && g.tipo === 'issue' && g.numero === issue.numero) { k = i; break; }
    }
    if (k === -1 && cardId) k = cards.findIndex(function (c) { return c.id === cardId && !c.gh; });
    var card;
    if (k !== -1) {
      card = cards[k].gh ? cards[k] : Object.assign({}, cards[k], { gh: gh });
      cards[k] = card;
    } else {
      var cols = colunasDe(p);
      card = {
        id: idDe(repo, 'issue', issue.numero),
        titulo: String(campos.titulo || issue.titulo || '').slice(0, 80),
        descricao: String(campos.descricao || ''),
        coluna: cols.inicio, prioridade: campos.prioridade || 'média', prazo: campos.prazo || null, gh: gh
      };
      cards.push(card);
    }
    return { projeto: Object.assign({}, p, { cards: cards }), card: card };
  }

  var PALAVRAS_VAZIAS = ['para', 'pra', 'com', 'que', 'uma', 'umas', 'uns', 'dos', 'das', 'nos', 'nas', 'quando', 'como', 'mais', 'beka', 'issue', 'nao', 'sem', 'por', 'pelo', 'pela', 'ainda', 'consigo', 'consegue', 'fazer'];
  function palavras(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/)
      .filter(function (w) { return w.length >= 3 && PALAVRAS_VAZIAS.indexOf(w) === -1; })
      .map(function (w) { return w.length > 5 ? w.slice(0, 5) : w; });
  }
  function parecida(titulo, issues) {
    var a = palavras(titulo).filter(function (w, i, l) { return l.indexOf(w) === i; });
    if (!a.length) return null;
    var melhor = null, nota = 0;
    (issues || []).forEach(function (it) {
      if (it.tipo !== 'issue' || it.estado !== 'aberto') return;
      var b = palavras(it.titulo).filter(function (w, i, l) { return l.indexOf(w) === i; });
      if (!b.length) return;
      var comuns = a.filter(function (w) { return b.indexOf(w) !== -1; }).length;
      var n = comuns / Math.min(a.length, b.length);
      if (comuns >= 2 && n >= 0.5 && n > nota) { nota = n; melhor = it; }
    });
    return melhor ? { numero: melhor.numero, titulo: melhor.titulo, url: melhor.url || '' } : null;
  }

  function projetoPorId(id) { return projetos().find(function (x) { return x.id === id; }) || null; }

  function projetoDaBeka() {
    var ps = projetos().filter(function (p) { return !p.arquivado; });
    return ps.find(function (p) { return p.github === REPO_BEKA; }) ||
           ps.find(function (p) { return typeof BekaProjetos !== 'undefined' && BekaProjetos.ehPropria && BekaProjetos.ehPropria(p); }) || null;
  }
  function redesenhar() {
    if (typeof _pjRedesenharSeVisivel === 'function') _pjRedesenharSeVisivel();
    if (typeof _renderHomeRail === 'function') _renderHomeRail();
  }
  function api(nome) { return window.bekaServicos && window.bekaServicos[nome]; }

  async function criarIssue(projectId, dados, opcoes) {
    opcoes = opcoes || {};
    var p = projectId ? projetoPorId(projectId) : null;
    var repo = p ? p.github : opcoes.repo;
    if (!repo) return { ok: false, erro: 'sem_repo' };
    var f = api('githubCriarIssue');
    if (!f) return { ok: false, erro: 'rede' };
    var r;
    try { r = await f(repo, { titulo: dados.titulo, corpo: dados.corpo || '', labels: dados.labels || [] }); } catch (e) { r = { ok: false, erro: 'rede' }; }
    if (!r || !r.ok) return { ok: false, erro: (r && r.erro) || 'rede' };
    var out = { ok: true, repo: repo, numero: r.numero, url: r.url, titulo: r.titulo, aviso: r.aviso };
    var atual = p ? projetoPorId(p.id) : null;
    if (atual) {
      var v = vincular(atual, repo, r, Object.assign({ titulo: dados.titulo }, opcoes.campos || {}), opcoes.cardId);
      BekaState.set('projects', projetos().map(function (x) { return x.id === atual.id ? v.projeto : x; }));
      out.card = v.card;
      var nome = (typeof BekaProjetos !== 'undefined' && BekaProjetos.ehPropria && BekaProjetos.ehPropria(atual)) ? 'meu sistema' : atual.titulo;
      guardarNovidades(['issue nova no ' + nome + ': ' + r.titulo], Date.now());
      redesenhar();
    }
    return out;
  }

  async function editarIssue(repo, numero, dados) {
    var f = api('githubEditarIssue');
    if (!f) return { ok: false, erro: 'rede' };
    var r;
    try { r = await f(repo, numero, dados || {}); } catch (e) { r = { ok: false, erro: 'rede' }; }
    if (!r || !r.ok) return { ok: false, erro: (r && r.erro) || 'rede' };
    if (dados && typeof dados.titulo === 'string') {
      var mudou = false;
      var ps = projetos().map(function (p) {
        var aqui = false;
        var cards = (p.cards || []).map(function (c) {
          if (!c.gh || c.gh.repo !== repo || c.gh.tipo !== 'issue' || c.gh.numero !== numero) return c;
          aqui = mudou = true;
          return Object.assign({}, c, { titulo: String(r.titulo || dados.titulo).slice(0, 80) });
        });
        return aqui ? Object.assign({}, p, { cards: cards }) : p;
      });
      if (mudou) { BekaState.set('projects', ps); redesenhar(); }
    }
    return r;
  }

  async function comentarIssue(repo, numero, texto) {
    var f = api('githubComentarIssue');
    if (!f) return { ok: false, erro: 'rede' };
    var r;
    try { r = await f(repo, numero, texto); } catch (e) { r = { ok: false, erro: 'rede' }; }
    return r && r.ok ? r : { ok: false, erro: (r && r.erro) || 'rede' };
  }

  async function issuesAbertas(repo) {
    var f = api('github');
    if (!f) return { ok: false, erro: 'rede' };
    var r;
    try { r = await f(repo); } catch (e) { r = { ok: false, erro: 'rede' }; }
    if (!r || !r.ok) return { ok: false, erro: (r && r.erro) || 'rede' };
    return { ok: true, itens: (r.itens || []).filter(function (i) { return i.tipo === 'issue' && i.estado === 'aberto'; }) };
  }

  return {
    REPO_BEKA: REPO_BEKA, vincular: vincular, parecida: parecida, projetoDaBeka: projetoDaBeka,
    criarIssue: criarIssue, editarIssue: editarIssue, comentarIssue: comentarIssue, issuesAbertas: issuesAbertas,
    normalizarRepo: normalizarRepo, aplicar: aplicar, novidades: novidades, guardarNovidades: guardarNovidades,
    status: status, textoErro: textoErro, sincronizar: sincronizar, sincronizarTodos: sincronizarTodos, ligar: ligar
  };
})();
