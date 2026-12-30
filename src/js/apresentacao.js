

var BekaApresentacao = (function () {
  'use strict';

  var MAX_CENAS = 5, MAX_ITENS = 12, MAX_TEXTO_ITEM = 600;
  var LETRAS_POR_SEG = 15;
  var SEGURA_NO_FIM_MS = 1200;

  function lsv(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ligado() { return lsv('bk_apresentacao') !== 'off'; }

  function reduzirMovimento() {
    var v = lsv('bk_reduzir_movimento');
    if (v === 'on' || v === 'off') return v === 'on';
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  }
  function hoje() { return typeof bekaHojeISO === 'function' ? bekaHojeISO() : new Date().toISOString().slice(0, 10); }
  function somaDias(iso, n) {
    var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12);
    return typeof bekaDataISO === 'function' ? bekaDataISO(d) : d.toISOString().slice(0, 10);
  }
  function dataValida(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : null; }
  function texto(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 200); }

  function doCiclo(ctx, nome, achar) {
    var feitos = (ctx && ctx.feitos) || [];
    for (var i = feitos.length - 1; i >= 0; i--) {
      var f = feitos[i];
      if (f.nome === nome && f.res && f.res.ok) { var r = achar(f.res); if (r) return r; }
    }
    return null;
  }
  async function buscar(ctx, nome, input, achar) {
    var r0 = doCiclo(ctx, nome, achar);
    if (r0) return r0;
    if (typeof BekaTools === 'undefined' || BekaTools.tipo(nome) !== 'leitura') return null;
    ctx.cache = ctx.cache || {};
    var chave = nome + JSON.stringify(input || {});
    if (!ctx.cache[chave]) {
      try { ctx.cache[chave] = await BekaTools.executar(nome, input || {}, {}); } catch (e) { ctx.cache[chave] = { ok: false }; }
    }
    return ctx.cache[chave].ok ? achar(ctx.cache[chave]) : null;
  }
  function porId(lista, alvo, campo) {
    if (!Array.isArray(lista)) return null;
    var a = String(alvo || '');
    var x = lista.filter(function (i) { return String(i.id) === a; })[0];
    if (x) return x;
    var n = norm(a);
    if (!n) return null;
    var parecidos = lista.filter(function (i) { return norm(i[campo || 'titulo']).indexOf(n) !== -1; });
    return parecidos.length === 1 ? parecidos[0] : null;
  }

  var CATALOGO = {
    batimentos: { alvo: 'nenhum', descricao: 'a última medida de batimentos cardíacos (bpm)',
      validar: async function () {
        var h = (typeof _loadJson === 'function' ? _loadJson('batimentos_hist', []) : []).slice().sort(function (a, b) { return (a.date + (a.hora || '')) < (b.date + (b.hora || '')) ? -1 : 1; });
        var u = h[h.length - 1];
        if (!u) return null;
        return { dados: { bpm: Math.round(u.bpm), data: u.date, hora: texto(u.hora, 5) } };
      } },
    pressao: { alvo: 'nenhum', descricao: 'última medida de pressão arterial (máxima/mínima)',
      validar: async function () {
        var h = (typeof _loadJson === 'function' ? _loadJson('pressao_hist', []) : []).slice().sort(function (a, b) { return (a.date + (a.hora || '')) < (b.date + (b.hora || '')) ? -1 : 1; });
        var u = h[h.length - 1];
        if (!u) return null;
        var c = typeof _pressaoClasse === 'function' ? _pressaoClasse(u.sis, u.dia).nome : '';
        return { dados: { sis: Math.round(u.sis), dia: Math.round(u.dia), data: u.date, hora: texto(u.hora, 5), classe: c } };
      } },
    calorias: { alvo: 'nenhum', descricao: 'calorias de hoje (treino + avulsas) e a meta',
      validar: async function () {
        if (typeof _caloriasDoDia !== 'function') return null;
        var d = _caloriasDoDia(hoje());
        return { dados: { kcal: d.total, meta: typeof _caloriasMeta === 'function' ? _caloriasMeta() : 500 } };
      } },
    meditacao: { alvo: 'nenhum', descricao: 'minutos de meditação de hoje e da semana',
      validar: async function () {
        var hist = typeof _medLoadHist === 'function' ? _medLoadHist() : [];
        var sem = typeof _scSemana === 'function' ? _scSemana() : [], h0 = hoje();
        var por = function (d) { var r = hist.filter(function (x) { return x.data === d; })[0]; return r ? +r.minutos || 0 : 0; };
        return { dados: { hoje: por(h0), semana: sem.filter(function (d) { return d <= h0; }).reduce(function (a, d) { return a + por(d); }, 0) } };
      } },
    ciclo: { alvo: 'nenhum', descricao: 'o dia do ciclo menstrual, a fase e quantos dias faltam para o próximo período',
      validar: async function () {
        var c = typeof _cicloCalc === 'function' ? _cicloCalc() : null;
        if (!c) return null;
        return { dados: { dia: c.dia, ciclo: c.ciclo, fase: c.fase, faltam: c.faltam, atraso: c.atraso, estimado: c.estimado, cor: c.cor } };
      } },
    clima: { alvo: 'nenhum', descricao: 'o tempo na cidade dela: ícone, temperatura, sensação, máxima e mínima, umidade, vento, chance de chuva e as próximas horas (use em "como está o tempo?", "vai chover?" e na abertura do briefing)',
      validar: async function (alvo, ctx) {

        var w = (ctx && ctx.clima) || (typeof wCache !== 'undefined' ? wCache : null);
        if (!w || w.temp == null) return null;
        var num = function (v) { return v == null || v === '' || !isFinite(+v) ? null : Math.round(+v); };

        var agora = new Date(), proxima = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), agora.getHours() + 1);
        var chave = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0'); };
        var porHora = {};
        (Array.isArray(w.horas) ? w.horas : []).forEach(function (x) { if (x && x.t) porHora[String(x.t).slice(0, 13)] = x; });
        var horas = [];
        for (var k = 0; k < 4; k++) {
          var dt = new Date(proxima.getTime() + k * 3 * 3600000), x = porHora[chave(dt)];
          if (!x || num(x.temp) == null) continue;
          horas.push({ hora: String(dt.getHours()).padStart(2, '0') + 'h', temp: num(x.temp), chuva: num(x.chuva), icone: texto(x.icone, 20) });
        }
        return { dados: { cidade: texto(w.city, 60), temp: num(w.temp), descricao: texto(w.desc, 60), icone: texto(w.icone, 20),
                          max: num(w.max), min: num(w.min), sensacao: num(w.feel), umidade: num(w.humidity),
                          vento: texto(w.wind, 20), chuva: num(w.chuva), horas: horas } };
      } },
    agua: { alvo: 'nenhum', descricao: 'copo de água de hoje (bebido e meta)',
      validar: async function () {
        var h = (typeof BekaState !== 'undefined' && BekaState.get('hydration')) || null;
        if (!h) return null;
        return { dados: { ml: Math.round(h.current || 0), meta: Math.round(h.goal || 2000) } };
      } },
    treinos_semana: { alvo: 'nenhum', descricao: 'os últimos 7 dias com os treinos marcados',
      validar: async function (alvo, ctx) {
        var dias = await buscar(ctx, 'listar_treinos', {}, function (r) { return Array.isArray(r.dias) && r.dias.length ? r.dias.slice(-7) : null; });
        if (!dias) return null;
        return { dados: { dias: dias.map(function (d) { return { data: d.data, dia: texto(d.dia_semana, 20), treinou: !!d.treinou, grupos: (d.grupos || []).slice(0, 6) }; }) } };
      } },
    sono: { alvo: 'opcional', descricao: 'horas de sono; alvo = data AAAA-MM-DD do dia em que acordou (padrão: a última noite registrada)',
      validar: async function (alvo) {
        var hist = typeof _loadJson === 'function' ? _loadJson('sono_hist', []) : [];
        if (!Array.isArray(hist) || !hist.length) return null;
        var d = dataValida(alvo);
        if (alvo && !d) return null;
        var s = d ? _sonoDoDia(hist, d)
                  : hist.slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; })[hist.length - 1];
        if (!s) return null;
        var acordou = new Date(s.data + 'T12:00:00'); acordou.setDate(acordou.getDate() + 1);
        var dia = acordou.getFullYear() + '-' + String(acordou.getMonth() + 1).padStart(2, '0') + '-' + String(acordou.getDate()).padStart(2, '0');
        return { alvo: dia, dados: { data: dia, horas: +s.horas || 0, dormiu: s.inicio || null, acordou: s.fim || null } };
      } },
    noticia: { alvo: 'obrigatorio', descricao: 'card de uma notícia; alvo = id (n1, n2…) de listar_noticias',
      validar: async function (alvo, ctx) {
        var n = await buscar(ctx, 'listar_noticias', {}, function (r) { return porId(r.noticias, alvo); });
        if (!n) return null;

        var cache = (typeof _readNewsCache === 'function' && _readNewsCache()) || {};
        var listas = [typeof BekaTools !== 'undefined' && BekaTools.noticiasVistas ? BekaTools.noticiasVistas() : [], window._bekaLastNews || [], cache.articles || []];
        var img = typeof bekaImagemDaNoticia === 'function' ? bekaImagemDaNoticia(n.titulo, listas) : null;
        return { alvo: n.id, dados: { id: n.id, titulo: texto(n.titulo, 200), fonte: texto(n.fonte, 60), assunto: texto(n.assunto, 40),
                                      data: texto(n.data, 20), resumo: texto(n.descricao, 320), imagem: img } };
      } },
    agenda_evento: { alvo: 'obrigatorio', descricao: 'um evento da agenda em destaque; alvo = id (g:… ou l:…) de listar_eventos',
      validar: async function (alvo, ctx) {
        var e = await buscar(ctx, 'listar_eventos', { de: somaDias(hoje(), -7), ate: somaDias(hoje(), 60) }, function (r) { return porId(r.eventos, alvo); });
        if (!e) return null;
        var dia = null;
        try { var vd = await CATALOGO.agenda_dia.validar(e.data, ctx); dia = vd ? vd.dados.itens : null; } catch (x) {}
        return { alvo: e.id, dados: { id: e.id, titulo: texto(e.titulo, 120), data: e.data, hora: e.hora || null, fim: e.fim || null,
                                      dia_inteiro: !!e.dia_inteiro, conta: e.conta || null, dia: dia } };
      } },
    agenda_dia: { alvo: 'opcional', descricao: 'a agenda de um dia; alvo = data AAAA-MM-DD (padrão: hoje)',
      validar: async function (alvo, ctx) {
        var d = alvo ? dataValida(alvo) : hoje();
        if (!d || typeof agendaItensDoDia !== 'function') return null;

        var vivos = await buscar(ctx || {}, 'listar_eventos', { de: d, ate: d }, function (r) {
          var l = (r.eventos || []).filter(function (e) { return e && e.data === d; });
          return l.length ? l : null;
        }) || [];
        var lista = vivos.map(function (e) {
          return { id: e.id, titulo: e.titulo, hora: e.dia_inteiro ? '' : (e.hora || ''), fim: e.fim || '', tipo: 'evento', concluida: false };
        });
        var ids = {}, nomes = {};
        lista.forEach(function (x) { ids[x.id] = true; nomes[norm(x.titulo) + '|' + x.hora] = true; });
        (agendaItensDoDia(d) || []).forEach(function (x) {
          if (ids[x.id] || (x.tipo !== 'tarefa' && nomes[norm(x.titulo) + '|' + (x.hora || '')])) return;
          lista.push(x);
        });
        lista.sort(function (a, b) {
          var ta = a.tipo === 'tarefa' ? 1 : 0, tb = b.tipo === 'tarefa' ? 1 : 0;
          if (ta !== tb) return ta - tb;
          return (a.hora || '99:99') < (b.hora || '99:99') ? -1 : (a.hora || '99:99') > (b.hora || '99:99') ? 1 : 0;
        });
        var itens = lista.slice(0, 8).map(function (x) {
          return { id: x.id ? String(x.id).slice(0, 160) : null, titulo: texto(x.titulo, 100), hora: x.hora || '', fim: x.fim || '', tipo: x.tipo === 'tarefa' ? 'tarefa' : 'evento', concluida: !!x.concluida };
        });
        return { alvo: d, dados: { data: d, itens: itens } };
      } },
    agenda_semana: { alvo: 'opcional', descricao: '7 dias da agenda; alvo = data AAAA-MM-DD do primeiro dia (padrão: hoje)',
      validar: async function (alvo) {
        var d0 = alvo ? dataValida(alvo) : hoje();
        if (!d0 || typeof agendaItensDoDia !== 'function') return null;
        var dias = [];
        for (var i = 0; i < 7; i++) {
          var d = somaDias(d0, i), it = agendaItensDoDia(d) || [];
          dias.push({ data: d, total: it.length, titulos: it.slice(0, 3).map(function (x) { return (x.hora ? x.hora + ' ' : '') + texto(x.titulo, 60); }) });
        }
        return { alvo: d0, dados: { dias: dias } };
      } },
    tarefa: { alvo: 'obrigatorio', descricao: 'uma tarefa da Agenda; alvo = id de listar_tarefas',
      validar: async function (alvo, ctx) {
        var t = await buscar(ctx, 'listar_tarefas', { filtro: 'todas' }, function (r) { return porId(r.tarefas, alvo); });
        if (!t) return null;
        return { alvo: t.id, dados: { id: t.id, titulo: texto(t.titulo, 120), data: t.data || null, hora: t.hora || null, concluida: !!t.concluida } };
      } },
    tarefas_dia: { alvo: 'nenhum', descricao: 'as tarefas de hoje numa lista (Agenda e Tarefas do Dia do trabalho), com as feitas riscadas; sem nada, mostra "Nenhuma tarefa para hoje"',
      validar: async function (alvo, ctx) {
        var d = hoje(), itens = [];
        (typeof agendaItensDoDia === 'function' ? (agendaItensDoDia(d) || []) : []).forEach(function (x) {
          if (x.tipo === 'tarefa') itens.push({ titulo: texto(x.titulo, 100), feita: !!x.concluida, hora: x.hora || '', origem: 'agenda' });
        });

        var atr = await buscar(ctx || {}, 'listar_tarefas', { filtro: 'pendentes' }, function (r) { return r.tarefas || null; }) || [];
        atr.forEach(function (t) {
          if (t.data && t.data < d && !t.concluida) itens.unshift({ titulo: texto(t.titulo, 100), feita: false, hora: '', origem: 'agenda', atrasada: true });
        });
        var w = await buscar(ctx || {}, 'listar_tarefas_do_dia', { data: d }, function (r) { return r.tarefas || null; }) || [];
        w.forEach(function (t) { itens.push({ titulo: texto(t.titulo, 100), feita: !!t.feita, hora: '', origem: 'trabalho' }); });
        itens.sort(function (a, b) { return (a.feita ? 1 : 0) - (b.feita ? 1 : 0); });
        return { dados: { itens: itens.slice(0, 8), total: itens.length, feitas: itens.filter(function (x) { return x.feita; }).length } };
      } },

    comunicacao_lista: { alvo: 'obrigatorio', descricao: 'abre a tela Comunicação na lista de e-mails; alvo = id da conta (só o briefing usa)',
      validar: async function (alvo, ctx) { return ctx && ctx.emailsBriefing ? { dados: { conta: String(alvo) } } : null; } },
    comunicacao_email: { alvo: 'obrigatorio', descricao: 'abre um e-mail inteiro na tela Comunicação; alvo = id do e-mail (só o briefing usa)',
      validar: async function (alvo, ctx) {
        var e = ((ctx && ctx.emailsBriefing) || []).filter(function (x) { return x.id === String(alvo); })[0];
        return e && e.threadId && e.contaId ? { alvo: e.id, dados: { id: e.id, conta: e.contaId, threadId: e.threadId } } : null;
      } },

    limpar: { alvo: 'nenhum', descricao: 'tira os cartões da tela (só o briefing usa)', validar: async function () { return { dados: {} }; } },
    projetos_concluido: { alvo: 'nenhum', descricao: 'a coluna Na main (a última) do quadro de Projetos, os mais novos primeiro (só o briefing usa)',
      validar: async function () {
        if (typeof BekaProjetos === 'undefined') return null;
        var ps = BekaProjetos.ativos(), proprios = ps.filter(BekaProjetos.ehPropria), usar = proprios.length ? proprios : ps, itens = [];
        usar.forEach(function (p) {
          var fim = (p.colunas || [])[(p.colunas || []).length - 1];
          BekaProjetos.maisNovosPrimeiro((p.cards || []).filter(function (c) { return c.coluna === fim; })).forEach(function (c) {
            itens.push({ titulo: texto(c.titulo, 90), projeto: usar.length > 1 ? texto(p.titulo, 40) : '' });
          });
        });
        return itens.length ? { dados: { itens: itens.slice(0, 5), total: itens.length } } : null;
      } },
    email_resumo: { alvo: 'nenhum', descricao: 'quantos e-mails importantes e não lidos há (só o briefing usa)',
      validar: async function (alvo, ctx) {
        var r = ctx && ctx.emailResumo;
        if (!r) return null;
        return { dados: { importantes: Math.max(0, +r.importantes || 0), nao_lidos: Math.max(0, +r.nao_lidos || 0) } };
      } },
    whatsapp: { alvo: 'obrigatorio', descricao: 'cartão da última mensagem de uma conversa do WhatsApp sem resposta (só na cobrança por conta própria; alvo = chave "conta|id" da cobrança). Não abre a conversa nem marca como vista',
      validar: async function (alvo) {
        var c = typeof BekaWhatsCobranca !== 'undefined' ? BekaWhatsCobranca.cartao(alvo) : null;
        if (!c) return null;
        return { alvo: c.chave, dados: { nome: texto(c.nome, 80), grupo: !!c.grupo, conta: c.conta, quando: texto(c.quando, 30),
                                         texto: texto(c.texto, 300), nao_lidas: Math.max(1, +c.nao_lidas || 1) } };
      } },
    email: { alvo: 'obrigatorio', descricao: 'card de um e-mail; alvo = id de listar_emails',
      validar: async function (alvo, ctx) {
        var m = await buscar(ctx, 'listar_emails', {}, function (r) { return porId(r.emails, alvo, 'assunto'); });
        if (!m) return null;
        return { alvo: m.id, dados: { id: m.id, remetente: texto(m.remetente, 80), assunto: texto(m.assunto, 160), trecho: texto(m.trecho, 220),
                                      data: texto(m.data, 20), conta: m.conta || null, nao_lido: !!m.nao_lido } };
      } },
    financeiro: { alvo: 'opcional', descricao: 'resumo do mês (entradas, saídas, saldo); alvo = mês AAAA-MM (padrão: o atual)',
      validar: async function (alvo, ctx) {
        if (alvo && !/^\d{4}-\d{2}$/.test(String(alvo))) return null;
        var inp = alvo ? { mes: String(alvo) } : {};
        var r = await buscar(ctx, 'ver_resumo_financeiro', inp, function (x) { return (!alvo || x.mes === String(alvo)) ? x : null; });
        if (!r) return null;
        return { alvo: r.mes, dados: { mes: r.mes, receitas: +r.receitas || 0, despesas: +r.despesas || 0, saldo: +r.saldo || 0,
          categorias: (r.maiores_categorias_de_despesa || []).slice(0, 4).map(function (c) { return { nome: texto(c.categoria, 40), total: +c.total || 0, pct: +c.pct || 0 }; }) } };
      } },
    consumo: { alvo: 'nenhum', descricao: 'consumo do mês: gasto, previsão e saldo estimado do Claude',
      validar: async function (alvo, ctx) {
        var r = await buscar(ctx, 'ver_consumo', {}, function (x) { return x; });
        if (!r) return null;
        var sd = r.claude_saldo_estimado && typeof r.claude_saldo_estimado === 'object' ? r.claude_saldo_estimado : null;
        return { dados: { mes: r.mes, gasto_usd: +r.gasto_estimado_usd || 0, previsao_usd: +r.previsao_fim_do_mes_usd || 0,
                          saldo_usd: sd ? +sd.saldo_usd || 0 : null, recargas_usd: sd ? +sd.recargas_usd || 0 : null } };
      } },
    trabalho_horario: { alvo: 'opcional', descricao: 'barra do expediente com os intervalos; alvo = nome da empresa (padrão: a primeira)',
      validar: async function (alvo) {
        if (typeof BekaRegistro === 'undefined') return null;
        var r = BekaRegistro.lerArea('trabalho', 'ap_work_companies');
        var lista = r && r.dados && r.dados.ap_work_companies && r.dados.ap_work_companies.valor;
        if (!Array.isArray(lista) || !lista.length) return null;
        var e = alvo ? lista.filter(function (x) { return norm(x.empresa).indexOf(norm(alvo)) !== -1; })[0] : lista[0];
        if (!e || !e.horario || !e.horario.length) return null;
        return { alvo: e.empresa, dados: { empresa: texto(e.empresa, 80), periodos: e.horario.slice(0, 8), horas: e.horas_de_trabalho_por_dia } };
      } },
    card_projeto: { alvo: 'obrigatorio', descricao: 'um card de projeto; alvo = id do card (de listar_cards)',
      validar: async function (alvo, ctx) {
        var achar = function (r) { var c = porId(r.cards, alvo); return c ? Object.assign({ _quadro: r.nome }, c) : null; };
        var c = doCiclo(ctx, 'listar_cards', achar);
        if (!c) {
          var qs = await buscar(ctx, 'listar_quadros', {}, function (r) { return r.quadros; });
          for (var i = 0; !c && qs && i < qs.length && i < 12; i++) c = await buscar(ctx, 'listar_cards', { quadro: qs[i].quadro }, achar);
        }
        if (!c) return null;
        return { alvo: c.id, dados: { id: c.id, titulo: texto(c.titulo, 120), coluna: texto(c.coluna, 40), projeto: texto(c._quadro, 60),
                                      prioridade: c.prioridade || null, prazo: c.prazo || null } };
      } }
  };

  async function validarItem(it, i, ctx, est, maxCenas) {
    it = it || {};
    var t = String(it.texto == null ? '' : it.texto).replace(/\r\n?/g, '\n').trim().slice(0, MAX_TEXTO_ITEM);
    if (!t) { if (it.mostrar) est.ignoradas.push({ item: i + 1, motivo: 'item sem texto' }); return null; }
    var deixa = null, m = it.mostrar;
    if (m && typeof m === 'object') {
      var tipo = String(m.tipo || '');
      var cat = Object.prototype.hasOwnProperty.call(CATALOGO, tipo) ? CATALOGO[tipo] : null;
      var alvo = m.alvo == null || m.alvo === '' ? null : String(m.alvo).slice(0, 160);
      if (!cat) est.ignoradas.push({ item: i + 1, motivo: 'tipo "' + tipo + '" não existe' });
      else if (est.cenas >= maxCenas) est.ignoradas.push({ item: i + 1, motivo: 'mais de ' + maxCenas + ' cenas' });
      else if (cat.alvo === 'obrigatorio' && !alvo) est.ignoradas.push({ item: i + 1, motivo: tipo + ' precisa de alvo' });
      else {
        est.cenas++;
        var v = null;
        try { v = await cat.validar(cat.alvo === 'nenhum' ? null : alvo, ctx); } catch (e) { v = null; }
        if (!v) { est.cenas--; est.ignoradas.push({ item: i + 1, motivo: tipo + ': alvo "' + (alvo || '-') + '" não existe ou está sem dados' }); }
        else deixa = { tipo: tipo, alvo: v.alvo === undefined ? alvo : v.alvo, destaque: m.destaque == null ? null : texto(m.destaque, 60), exclusivo: !!m.exclusivo, dados: v.dados };
      }
    }
    return { texto: t, deixa: deixa };
  }

  async function validar(roteiro, ctx) {
    ctx = ctx || {};
    var out = { itens: [], texto: '', cenas: 0, ignoradas: [] };
    if (!Array.isArray(roteiro)) return out;
    var maxCenas = Math.min(16, ctx.maxCenas || MAX_CENAS);
    var lista = roteiro.slice(0, Math.min(20, ctx.maxItens || MAX_ITENS));
    for (var i = 0; i < lista.length; i++) {
      var r = await validarItem(lista[i], i, ctx, out, maxCenas);
      if (r) out.itens.push(r);
    }
    out.texto = out.itens.map(function (x) { return x.texto; }).join(' ');
    if (typeof BekaDiag !== 'undefined' && BekaDiag.ligado()) {
      BekaDiag.log('roteiro recebido: ' + roteiro.length + ' frase(s); pedidos de cena: ' + (roteiro.filter(function (x) { return x && x.mostrar; })
        .map(function (x) { return (x.mostrar.tipo || '?') + '(' + BekaDiag.id(x.mostrar.alvo) + ')'; }).join(', ') || 'nenhum'));
      BekaDiag.log('  aceitas: ' + (out.itens.filter(function (x) { return x.deixa; }).map(function (x) { return x.deixa.tipo + '(' + BekaDiag.id(x.deixa.alvo) + ')'; }).join(', ') || 'nenhuma'));
      out.ignoradas.forEach(function (g) { BekaDiag.log('  recusada: frase ' + g.item + ' → ' + g.motivo); });
    }
    if (out.ignoradas.length) console.warn('[Beka apresentação] cenas ignoradas:', JSON.stringify(out.ignoradas));
    return out;
  }

  var _seq = 0, _atual = null;

  function emitir(detalhe) {
    try { window.dispatchEvent(new CustomEvent('beka-apresentacao', { detail: detalhe })); } catch (e) {}
  }

  function montarMarcas(rv) {
    var limpa = function (t) { return typeof toSpeakableText === 'function' ? toSpeakableText(t) : t; };
    var partes = rv.itens.map(function (it) { return limpa(it.texto); });
    var pos = 0, marcas = [], frases = [];
    partes.forEach(function (p, i) {
      if (rv.itens[i].deixa) marcas.push({ pos: pos, indice: marcas.length, item: i, deixa: rv.itens[i].deixa, texto: rv.itens[i].texto });
      if (p) { frases.push({ texto: p, pos: pos }); pos += p.length + 1; }
    });
    return { falado: partes.filter(Boolean).join(' '), marcas: marcas, frases: frases };
  }

  function tique() {
    var a = _atual;
    if (!a || a.parado) return;

    if (a.sinc && a.sinc.interrompida) { parar('fala_parada'); return; }
    var pos = a.relogio();
    while (a.proxima < a.marcas.length && a.marcas[a.proxima].pos <= pos) {
      var mk = a.marcas[a.proxima++];
      emitir({ fase: 'deixa', id: a.id, indice: mk.indice, deixa: mk.deixa, texto: mk.texto });
    }
    var s = a.sinc;
    var fimDaFala = (s && !s.falhou) ? s.terminou : pos >= a.falado.length;
    if (fimDaFala && a.proxima >= a.marcas.length && !a.fimAgendado) {
      a.fimAgendado = setTimeout(function () { if (_atual === a) parar('terminou'); }, SEGURA_NO_FIM_MS);
    }
  }

  var _avisos = {};
  function avisarModo(modo, motivo) {
    var diagModo = modo + (motivo ? ' (' + motivo + ')' : '');
    if (typeof BekaDiag !== 'undefined' && _atual && _atual.diagModo !== diagModo) { _atual.diagModo = diagModo; BekaDiag.log('sincronização: ' + diagModo); }
    var chave = modo + '|' + (motivo || '');
    if (_avisos[chave]) return;
    _avisos[chave] = true;
    console.info('[Beka apresentação] sincronização: ' + (modo === 'marcacao'
      ? 'marcação de tempo da ElevenLabs (cada cena entra na letra exata da fala).'
      : 'estimativa de ' + LETRAS_POR_SEG + ' letras por segundo' + (motivo ? ' (' + motivo + ').' : '.')));
  }

  var TAG_RE = /\[[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ ,'’\-]{1,39}\](?!\()/g;

  function mapasDoTexto(falado) {
    var semTag = [], i;
    for (i = 0; i < falado.length; i++) semTag.push(false);
    falado.replace(TAG_RE, function (t, at) { for (var k = at; k < at + t.length; k++) semTag[k] = true; return t; });
    var com = { txt: '', pos: [] }, sem = { txt: '', pos: [] };
    for (i = 0; i < falado.length; i++) {
      var c = falado[i];
      if (/\s/.test(c)) continue;
      com.txt += c.toLowerCase(); com.pos.push(i);
      if (!semTag[i]) { sem.txt += c.toLowerCase(); sem.pos.push(i); }
    }
    return { com: com, sem: sem };
  }

  function escolherMapa(a) {
    var s = a.sinc, letras = '', n = 0;
    for (var i = 0; i < s.letras.length; i++) if (!/\s/.test(s.letras[i])) letras += s.letras[i].toLowerCase();
    n = Math.min(16, letras.length);
    if (n < 16 && !s.terminou && letras.length < a.mapas.com.txt.length) return null;
    var p = letras.slice(0, n);
    if (a.mapas.com.txt.indexOf(p) === 0) return a.mapas.com;
    if (a.mapas.sem.txt.indexOf(p) === 0) return a.mapas.sem;
    return 'nao_bateu';
  }

  function letrasAte(s, t) {
    if (!s._ns) { s._ns = []; s._nsDe = 0; }
    for (; s._nsDe < s.letras.length; s._nsDe++) if (!/\s/.test(s.letras[s._nsDe])) s._ns.push(s.inicios[s._nsDe]);
    var lo = 0, hi = s._ns.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (s._ns[mid] <= t) lo = mid + 1; else hi = mid; }
    return lo;
  }

  function relogioDaVoz(a) {
    var estimado = function () { return a.t0 ? ((performance.now() - a.t0) / 1000) * LETRAS_POR_SEG : 0; };
    return function () {
      var s = a.sinc;
      if (s.falhou) {
        if (!a.t0) { a.t0 = performance.now(); avisarModo('estimativa', 'a voz falhou; seguindo no ritmo de leitura'); }
        return estimado();
      }
      var t = typeof bekaFalaTempo === 'function' ? bekaFalaTempo(s.seq) : null;

      if (t == null) return s.terminou ? Infinity : (a.t0 ? estimado() : -1);
      if (s.modo === 'marcacao' && a.mapa !== 'nao_bateu') {
        if (!a.mapa) a.mapa = escolherMapa(a);
        if (a.mapa === 'nao_bateu') avisarModo('estimativa', 'a marcação de tempo não bateu com o texto');
        else if (a.mapa) {
          avisarModo('marcacao');

          var k = letrasAte(s, t);
          return k === 0 ? -1 : k > a.mapa.pos.length ? Infinity : a.mapa.pos[k - 1];
        }
      }
      if (s.modo === 'estimativa') avisarModo('estimativa', s.motivo);
      return t * LETRAS_POR_SEG;
    };
  }

  function iniciar(rv, opts) {
    opts = opts || {};
    parar('nova_mensagem');
    if (!rv || !rv.cenas || !ligado()) return null;
    var m = montarMarcas(rv);
    var a = { id: ++_seq, marcas: m.marcas, falado: m.falado, proxima: 0, t0: 0, parado: false, fimAgendado: 0 };
    _atual = a;
    emitir({ fase: 'inicio', id: a.id, cenas: a.marcas.length, reduzir: reduzirMovimento(),
             tipos: a.marcas.map(function (mk) { return mk.deixa.tipo; }), frases: m.frases });

    var vaiFalar = opts.falar !== false && typeof speak === 'function' &&
      ((typeof bekaVoiceEnabled === 'function' && bekaVoiceEnabled()) || (typeof _convMode !== 'undefined' && _convMode));
    if (!vaiFalar) {
      a.t0 = performance.now();
      a.relogio = function () { return ((performance.now() - a.t0) / 1000) * LETRAS_POR_SEG; };
      avisarModo('estimativa', 'voz desligada; ritmo de leitura');
    } else {
      a.sinc = novoSinc();
      a.mapas = mapasDoTexto(m.falado);
      a.relogio = relogioDaVoz(a);

      a.reserva = setTimeout(function () { if (_atual === a && !a.t0) a.t0 = performance.now(); }, 8000);
    }
    a.timer = setInterval(tique, 80);
    if (vaiFalar) speak(m.falado, a.sinc);
    return a.id;
  }

  var SEGURA_MUDANCA_MS = 8000;

  function novoSinc() {
    return { seq: 0, modo: null, motivo: '', letras: '', inicios: [], deslocamento: 0, ultimo: 0, fim: 0, terminou: false, interrompida: false, falhou: false };
  }

  function criarSessao() {
    parar('nova_mensagem');
    var a = { id: ++_seq, fluxo: true, marcas: [], proxima: 0, falado: '', t0: 0, parado: false, fimAgendado: 0,
              cues: [], itens: [], n: 0, pos: 0, frases: [], tipos: [], fala: null, sinc: null, completo: false, falaFim: false,
              est: { cenas: 0, ignoradas: [] }, validacoes: [], ctx: {}, fecharEm: 0, reserva: 0 };
    _atual = a;
    a.relogio = function () { return posicaoDoFluxo(a); };
    emitir({ fase: 'inicio', id: a.id, cenas: 0, reduzir: reduzirMovimento(), tipos: a.tipos, frases: a.frases });
    a.timer = setInterval(function () { tiqueFluxo(a); }, 80);
    return a;
  }

  function segurarMudanca(a) {
    clearTimeout(a.fecharEm);
    a.fecharEm = setTimeout(function () { if (_atual === a && !a.fala) parar('terminou'); }, SEGURA_MUDANCA_MS);
  }

  function posicaoDoFluxo(a) {
    var t = a.sinc && typeof bekaFalaTempo === 'function' ? bekaFalaTempo(a.sinc.seq) : null;
    if (t == null || !a.fala) return -1;
    var j = -1;
    for (var i = 0; i < a.frases.length; i++) {
      var T = a.fala.inicioDe(a.frases[i].k);
      if (T != null && t >= T - 0.05) j = i; else break;
    }
    if (j < 0) return -1;
    var f = a.frases[j], T0 = a.fala.inicioDe(f.k);
    return f.pos + Math.min(f.texto.length, Math.max(0, (t - T0) * LETRAS_POR_SEG));
  }

  function tiqueFluxo(a) {
    if (_atual !== a || a.parado) return;
    if (a.sinc && a.sinc.interrompida) { parar('fala_parada'); return; }
    var t = a.sinc && typeof bekaFalaTempo === 'function' ? bekaFalaTempo(a.sinc.seq) : null;
    var semVoz = !a.fala || (a.sinc && a.sinc.falhou) || (a.sinc && a.sinc.terminou && t == null) || (a.t0 && t == null && performance.now() - a.t0 > 8000);
    var pendentes = 0;
    a.cues.forEach(function (c) {
      if (c.disparada || c.descartada) return;
      if (!c.pronto) { pendentes++; return; }
      var T = c.k < 0 || semVoz ? 0 : a.fala.inicioDe(c.k);
      if (c.k < 0 || semVoz || (t != null && T != null && t >= T - 0.05)) {
        c.disparada = true;
        emitir({ fase: 'deixa', id: a.id, indice: c.indice, deixa: c.deixa, texto: c.texto });
      } else pendentes++;
    });
    if (a.fala && !a.t0 && a.cues.some(function (c) { return !c.disparada && c.pronto && !c.descartada; })) a.t0 = performance.now();
    if (a.completo && a.falaFim && !pendentes && !a.fimAgendado) {
      a.fimAgendado = setTimeout(function () { if (_atual === a) parar('terminou'); }, SEGURA_NO_FIM_MS);
    }
  }

  function novaMarca(a, k, texto, promessa) {
    var c = { k: k, indice: a.cues.length, texto: texto, deixa: null, pronto: false, disparada: false, descartada: false };
    a.cues.push(c);
    return promessa.then(function (deixa) {
      if (deixa) { c.deixa = deixa; a.tipos.push(deixa.tipo); } else c.descartada = true;
      c.pronto = true;
    });
  }

  function abrirFluxo(fala, ctx) {
    var a = _atual && _atual.fluxo && !_atual.fala ? _atual : criarSessao();
    clearTimeout(a.fecharEm); a.fecharEm = 0;
    a.fala = fala || null; a.sinc = fala && fala.sinc ? fala.sinc : null; a.ctx = ctx || {};
    return {
      id: a.id,
      falou: function () { return !!(a.fala && a.fala.comecou()); },
      item: function (it) {
        var i = a.n++;
        if (i >= MAX_ITENS) return;
        var t = String((it && it.texto) == null ? '' : it.texto).replace(/\r\n?/g, '\n').trim().slice(0, MAX_TEXTO_ITEM);

        if (_atual !== a || a.parado) { if (t) a.validacoes[i] = Promise.resolve({ texto: t, deixa: null }); return; }
        var falada = typeof toSpeakableText === 'function' ? toSpeakableText(t) : t;
        var k = a.fala && t ? a.fala.frase(t) : -1;
        if (falada && k >= 0) { a.frases.push({ texto: falada, pos: a.pos, k: k }); a.pos += falada.length + 1; }
        var v = validarItem(it, i, a.ctx, a.est, Math.min(16, MAX_CENAS));
        a.validacoes[i] = v;
        if (t && it && it.mostrar) novaMarca(a, k >= 0 ? k : -1, t, v.then(function (r) { return r && r.deixa; }));
      },
      fimDoRoteiro: function () { a.completo = true; },
      resultado: async function () {
        var rs = await Promise.all(a.validacoes);
        var out = { itens: rs.filter(Boolean), texto: '', cenas: a.est.cenas, ignoradas: a.est.ignoradas };
        out.texto = out.itens.map(function (x) { return x.texto; }).join(' ');
        return out;
      },
      fimDaFala: function (promessa) {
        a.completo = true;
        Promise.resolve(promessa).then(function () { a.falaFim = true; }, function () { a.falaFim = true; });
      },
      cancelar: function () { if (_atual === a) parar('erro'); }
    };
  }

  function noiteDoSono(inp) {
    var h = new Date().getHours(), noite = dataValida(inp && inp.data);
    return noite || (h < 14 ? somaDias(hoje(), -1) : hoje());
  }
  var TAREFAS = { tipo: 'tarefas_dia' };
  var MUDANCAS = {
    registrar_agua:       { tipo: 'agua' },
    marcar_treino:        { tipo: 'treinos_semana', dia: true, depois: true },
    desmarcar_treino:     { tipo: 'treinos_semana', dia: true, depois: false },
    registrar_sono:       { tipo: 'sono', alvo: function (inp) { return somaDias(noiteDoSono(inp), 1); } },
    criar_tarefa: TAREFAS, concluir_tarefa: TAREFAS, reabrir_tarefa: TAREFAS,
    criar_tarefa_do_dia: TAREFAS, concluir_tarefa_do_dia: TAREFAS, reabrir_tarefa_do_dia: TAREFAS,
    criar_evento:         { tipo: 'agenda_dia', alvo: function (inp) { return dataValida(inp && inp.data) || hoje(); } },
    registrar_transacao:  { tipo: 'financeiro' },
    editar_transacao:     { tipo: 'financeiro' },
    financeiro_mover_sem_banco: { tipo: 'financeiro' },
    registrar_batimentos: { tipo: 'batimentos' },
    registrar_pressao:    { tipo: 'pressao' },
    registrar_calorias:   { tipo: 'calorias' },
    registrar_meditacao:  { tipo: 'meditacao' },
    registrar_inicio_periodo: { tipo: 'ciclo' }
  };

  async function lerCena(m, inp) {
    var cat = CATALOGO[m.tipo], alvo = m.alvo ? m.alvo(inp) : null;
    if (!cat) return null;
    var v = await cat.validar(cat.alvo === 'nenhum' ? null : alvo, { cache: {}, feitos: [] });
    return v ? { alvo: v.alvo === undefined ? alvo : v.alvo, dados: v.dados } : null;
  }

  async function mudancaAntes(nome, inp) {
    var m = MUDANCAS[nome];
    if (!m) return null;
    try { return { cena: await lerCena(m, inp) }; } catch (e) { return null; }
  }

  function marcarMudanca(m, inp, antes, dep) {
    var d = dep.dados, a = antes && antes.cena && antes.cena.dados;
    if (m.tipo === 'agua') d.antes = a ? a.ml : 0;
    else if (m.tipo === 'sono') d.antes_horas = a ? a.horas : 0;
    else if (m.tipo === 'batimentos') d.antes = a ? a.bpm : null;
    else if (m.tipo === 'pressao') { d.antes_sis = a ? a.sis : null; d.antes_dia = a ? a.dia : null; }
    else if (m.tipo === 'calorias') d.antes = a ? a.kcal : 0;
    else if (m.tipo === 'meditacao') d.antes = a ? a.hoje : 0;
    else if (m.tipo === 'ciclo') d.antes_dia = a ? a.dia : null;
    else if (m.tipo === 'treinos_semana') {
      var dia = dataValida(inp && inp.data) || hoje();
      var tre = function (dd) { var x = dd && (dd.dias || []).filter(function (y) { return y.data === dia; })[0]; return !!(x && x.treinou); };
      d.mudou = { data: dia, antes: tre(a), depois: tre(d) };
    }
    else if (m.tipo === 'tarefas_dia') {
      var mapa = {};
      (a && a.itens || []).forEach(function (x) { mapa[x.titulo] = !!x.feita; });
      d.itens.forEach(function (x) { x.antes_feita = Object.prototype.hasOwnProperty.call(mapa, x.titulo) ? mapa[x.titulo] : null; });
    } else if (m.tipo === 'financeiro') d.antes = a ? { receitas: a.receitas, despesas: a.despesas, saldo: a.saldo } : null;
  }

  async function mudancaDepois(nome, inp, res, antes) {
    var m = MUDANCAS[nome];
    if (!m || !res || !res.ok) return false;
    var dep = await lerCena(m, inp);
    if (!dep) return false;
    marcarMudanca(m, inp, antes, dep);
    return mostrarMudanca({ tipo: m.tipo, alvo: dep.alvo, destaque: null, dados: dep.dados, mudanca: true });
  }

  function segurar(ms) { if (_atual && _atual.fluxo && !_atual.fala) { clearTimeout(_atual.fecharEm); var a = _atual; a.fecharEm = setTimeout(function () { if (_atual === a && !a.fala) parar('terminou'); }, ms); } }

  function mostrarMudanca(deixa) {
    if (_atual && !_atual.fluxo) return false;
    var a = _atual || criarSessao();
    var c = { k: -1, indice: a.cues.length, texto: '', deixa: deixa, pronto: true, disparada: false, descartada: false };
    a.cues.push(c);
    a.tipos.push(deixa.tipo);
    if (!a.fala) segurarMudanca(a);
    return true;
  }

  function parar(motivo) {
    var a = _atual;
    if (!a) return;

    if (motivo === 'fala_parada' && a.sinc && a.sinc.terminou && !a.sinc.interrompida && !a.sinc.falhou) return;
    _atual = null;
    a.parado = true;
    clearInterval(a.timer); clearTimeout(a.fimAgendado); clearTimeout(a.reserva); clearTimeout(a.fecharEm);
    emitir({ fase: 'fim', id: a.id, motivo: motivo || 'interrompida' });
  }

  async function apresentar(roteiro, opts) {
    opts = opts || {};
    var rv = await validar(roteiro, {});
    if (!rv.texto) return null;
    if (typeof addMsg === 'function' && !opts.semChat) addMsg(rv.texto, 'assistant');
    if (rv.cenas && ligado()) return iniciar(rv, opts);
    if (opts.falar !== false && typeof speak === 'function') speak(rv.texto);
    return null;
  }

  function posicao() {
    var a = _atual;
    if (!a || !a.relogio) return -1;
    try { return a.relogio(); } catch (e) { return -1; }
  }

  var _vigiada = null;
  function cortou(m, porQue) {
    if (!m || m.cortada) return;
    m.cortada = true;
    var motivo = window._bekaMotivoParada || porQue || 'mensagem ou comando da usuária';
    window._bekaMotivoParada = '';
    var seg = Math.round((Date.now() - m.ts) / 1000);
    if (typeof BekaConversas !== 'undefined' && BekaConversas.marcarCortada) BekaConversas.marcarCortada(m.texto, motivo, m.origem);
    if (typeof BekaDiag !== 'undefined') BekaDiag.log('fala própria (' + m.origem + ') interrompida: ' + motivo + ', ' + seg + ' s depois de começar; o resto foi descartado');
    console.info('[Beka] fala própria (' + m.origem + ') interrompida: ' + motivo + '; o resto foi descartado.');
    emitir({ fase: 'propria_interrompida', origem: m.origem, motivo: motivo, segundos: seg });
  }
  function vigiarFalaPropria(origem, texto, fonte) {
    var m = { origem: origem, texto: String(texto || ''), ts: Date.now(), cortada: false, id: typeof fonte === 'number' ? fonte : null };
    _vigiada = m;
    window._bekaMotivoParada = '';
    if (fonte && typeof fonte.then === 'function') fonte.then(function (r) { if (r && r.interrupted) cortou(m); }, function () {});
    return m;
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('beka-apresentacao', function (ev) {
    var d = (ev && ev.detail) || {};
    if (d.fase === 'fim' && _vigiada && _vigiada.id != null && d.id === _vigiada.id && d.motivo !== 'terminou') cortou(_vigiada, 'fala parada (' + d.motivo + ')');
  });

  function salvar(chave, on) { try { localStorage.setItem(chave, on ? 'on' : 'off'); } catch (e) {} }
  function sincronizarTela() {
    var a = document.getElementById('apresentacaoToggle'), r = document.getElementById('reduzirMovimentoToggle');
    if (a) a.checked = ligado();
    if (r) r.checked = reduzirMovimento();
    var s = document.getElementById('somToggle');
    if (s && typeof BekaSom !== 'undefined') s.checked = BekaSom.ligado();
  }
  window.bekaSetApresentacao = function (on) {
    salvar('bk_apresentacao', !!on);
    if (!on) parar('desligado');
    sincronizarTela();
  };
  window.bekaSetReduzirMovimento = function (on) {
    salvar('bk_reduzir_movimento', !!on);
    sincronizarTela();
  };
  window.bekaApresentacaoAoAbrir = sincronizarTela;
  if (typeof Acoes !== 'undefined') Acoes.permitir('bekaSetApresentacao', 'bekaSetReduzirMovimento');

  return {
    CATALOGO_TIPOS: Object.keys(CATALOGO), MAX_CENAS: MAX_CENAS,
    catalogoParaPrompt: function () {
      return Object.keys(CATALOGO).map(function (k) { return k + ' (' + CATALOGO[k].descricao + ')'; }).join('; ');
    },
    ligado: ligado, reduzirMovimento: reduzirMovimento,
    validar: validar, iniciar: iniciar, parar: parar, apresentar: apresentar, posicao: posicao,
    novoSinc: novoSinc, abrirFluxo: abrirFluxo, mudancaAntes: mudancaAntes, mudancaDepois: mudancaDepois, mostrarMudanca: mostrarMudanca, segurar: segurar, vigiarFalaPropria: vigiarFalaPropria,
    ativa: function () { return !!_atual; }
  };
})();
