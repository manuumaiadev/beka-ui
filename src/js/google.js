

async function _gFetch(url, opts) {
  opts = opts || {};
  if (!window.bekaGoogleAPI) throw new Error('ponte do Google indisponível');
  var corpo = opts.body == null ? null : (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body));
  var r = await window.bekaGoogleAPI.pedido({ url: String(url), metodo: opts.method || 'GET', corpo: corpo, conta: opts.conta || '' });
  if (!r || !r.status) throw new Error(r && r.erro === 'tempo' ? 'O Google demorou demais para responder.' : 'Sem conexão com o Google.');

  if (r.status === 401 && window.BekaBoasVindas) window.BekaBoasVindas.conferir();
  var txt = r.corpo || '';
  return {
    ok: r.status >= 200 && r.status < 300,
    status: r.status,
    text: function () { return Promise.resolve(txt); },
    json: function () { return Promise.resolve(txt ? JSON.parse(txt) : null); }
  };
}

async function gRequest(options, body, conta) {
  var res = await _gFetch('https://' + options.hostname + options.path, { method: options.method || 'GET', body: body || null, conta: conta || options.conta || '' });
  if (res.status === 204) return null;
  var parsed = await res.json();
  if (res.status >= 400) throw new Error(parsed && parsed.error && parsed.error.message ? parsed.error.message : 'Erro ' + res.status);
  return parsed;
}

function googleContas() {
  try { return window.bekaGoogleAPI ? window.bekaGoogleAPI.contas() : []; } catch (e) { return []; }
}
function googleContaPadrao() {
  var l = googleContas();
  return l.find(function (c) { return c.padrao; }) || l[0] || null;
}
function googleContaPorId(id) {
  return googleContas().find(function (c) { return c.id === id; }) || null;
}

function googleContaPorNome(nome) {
  var n = String(nome || '').trim().toLowerCase();
  if (!n || /^todas?$/.test(n)) return null;
  var l = googleContas();
  return l.find(function (c) { return c.id === n || String(c.apelido).toLowerCase() === n || String(c.email).toLowerCase() === n; }) || null;
}

async function googleLogin(conta, semJanela) {
  var r = window.bekaGoogleAPI ? await window.bekaGoogleAPI.garantir(conta || '') : { ok: false, motivo: 'ponte indisponível' };
  if (!r || !r.ok) {
    var motivo = (r && r.motivo) || 'falhou';
    if (motivo === 'sem_login' && window.BekaBoasVindas) window.BekaBoasVindas.conferir();
    throw new Error(motivo);
  }

  var p = googleContaPadrao();
  if (r.novo && p && r.conta === p.id) fetchGoogleUserInfo();
  return true;
}

function googleValido() {
  try { return !!(window.bekaGoogleAPI && window.bekaGoogleAPI.estado().valido); } catch (e) { return false; }
}

async function fetchGoogleUserInfo() {
  try {
    var res = await _gFetch('https://www.googleapis.com/oauth2/v3/userinfo');
    var data = await res.json();

    if (data.given_name && !localStorage.getItem('ap_nome')) localStorage.setItem('ap_nome', data.given_name);
    if (data.name)       localStorage.setItem('ap_fullname', data.name);
    if (data.email)      localStorage.setItem('ap_email',   data.email);
    if (data.picture)    localStorage.setItem('ap_picture', data.picture);
    return data;
  } catch(e) { return null; }
}

function googleLogout() {
  if (window.bekaGoogleAPI) window.bekaGoogleAPI.desconectar();
  localStorage.removeItem('ap_nome');
  localStorage.removeItem('ap_fullname');
  localStorage.removeItem('ap_email');
  localStorage.removeItem('ap_picture');
}

function _gContaId(conta) {
  if (conta) return conta;
  var p = googleContaPadrao();
  return p ? p.id : '';
}
function _gMarcarConta(itens, conta) {
  var id = _gContaId(conta);
  (itens || []).forEach(function (e) { if (e) e._conta = id; });
  return itens || [];
}
function _gInicioEvento(e) {
  var st = e && e.start ? (e.start.dateTime || e.start.date || '') : '';
  var t = new Date(st.length === 10 ? st + 'T00:00:00' : st).getTime();
  return isNaN(t) ? 0 : t;
}

function _gJuntarEventos(listas) {
  var vistos = {}, out = [];
  listas.forEach(function (l) {
    (l || []).forEach(function (e) {
      var k = e.iCalUID || (e._conta + ':' + e.id);
      if (vistos[k]) return;
      vistos[k] = true;
      out.push(e);
    });
  });
  return out.sort(function (a, b) { return _gInicioEvento(a) - _gInicioEvento(b); });
}
async function _gEmTodas(fn, opcoes) {
  opcoes = opcoes || {};
  var l = googleContas();
  if (opcoes.soValidas) l = l.filter(function (c) { return c.valida; });
  return Promise.all(l.map(function (c) {
    return fn(c.id).catch(function (e) { console.warn('[Google] agenda de ' + c.apelido + ':', e && e.message); return []; });
  }));
}

async function gcalCreateEvent(titulo, data, hora, duracao, descricao, conta) {
  await googleLogin(conta);
  if (!data) return null;

  var parts   = data.split('/');
  var dateStr = parts[2] + '-' + parts[1].padStart(2,'0') + '-' + parts[0].padStart(2,'0');

  function _pad(n) { return String(n).padStart(2, '0'); }
  function _localIso(d) {
    return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()) +
      'T' + _pad(d.getHours()) + ':' + _pad(d.getMinutes()) + ':00';
  }

  var body;
  if (hora) {
    var tp    = hora.split(':');
    var stDt  = new Date(+parts[2], +parts[1] - 1, +parts[0], +tp[0], +(tp[1] || 0));
    var endDt = new Date(stDt.getTime() + (parseInt(duracao, 10) || 60) * 60000);

    body = {
      summary: titulo, description: descricao || '',
      start: { dateTime: _localIso(stDt),  timeZone: 'America/Sao_Paulo' },
      end:   { dateTime: _localIso(endDt), timeZone: 'America/Sao_Paulo' }
    };
  } else {

    var nx = new Date(+parts[2], +parts[1] - 1, +parts[0] + 1);
    body = {
      summary: titulo, description: descricao || '',
      start: { date: dateStr },
      end:   { date: nx.getFullYear() + '-' + _pad(nx.getMonth() + 1) + '-' + _pad(nx.getDate()) }
    };
  }

  var criado = await gRequest({
    hostname: 'www.googleapis.com',
    path: '/calendar/v3/calendars/primary/events',
    method: 'POST'
  }, body, conta);
  if (criado) criado._conta = _gContaId(conta);
  return criado;
}

async function gcalListEvents(days, from, conta, semJanela) {
  await googleLogin(conta, semJanela);

  var start  = from || (function() { var d = new Date(); d.setHours(0,0,0,0); return d.toISOString(); })();
  var future = new Date();
  future.setDate(future.getDate() + (days || 30));

  return gRequest({
    hostname: 'www.googleapis.com',
    path: '/calendar/v3/calendars/primary/events'
      + '?timeMin=' + encodeURIComponent(start)
      + '&timeMax=' + encodeURIComponent(future.toISOString())
      + '&singleEvents=true&orderBy=startTime&maxResults=50',
    method: 'GET'
  }, null, conta).then(function(d) { return _gMarcarConta(d.items || [], conta); });
}

async function gcalListEventsTodas(days, from, semJanela) {
  return _gJuntarEventos(await _gEmTodas(function (c) { return gcalListEvents(days, from, c, semJanela); }));
}

async function gcalDeleteEvent(titulo, data, conta) {
  var items  = conta ? await gcalListEvents(30, null, conta) : await gcalListEventsTodas(30);
  var isoDia = '';
  if (data) {
    var sd = String(data).trim();
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(sd)) {
      var dp = sd.split('/');
      isoDia = dp[2] + '-' + dp[1].padStart(2, '0') + '-' + dp[0].padStart(2, '0');
    } else if (/^\d{4}-\d{2}-\d{2}/.test(sd)) isoDia = sd.slice(0, 10);
  }
  var alvo   = titulo.toLowerCase();
  var match  = items.find(function(e) {
    if (!e.summary || e.summary.toLowerCase().indexOf(alvo) === -1) return false;
    if (!isoDia) return true;
    var st = e.start && (e.start.dateTime || e.start.date) || '';
    return st.slice(0, 10) === isoDia;
  });
  if (!match) throw new Error('Evento não encontrado: ' + titulo + (data ? ' (' + data + ')' : ''));

  await gcalDeleteEventById(match.id, match._conta);
  return match.summary;
}

async function gcalListRange(timeMinISO, timeMaxISO, conta, semJanela) {
  if (!semJanela) await googleLogin(conta);
  return gRequest({
    hostname: 'www.googleapis.com',
    path: '/calendar/v3/calendars/primary/events'
      + '?timeMin=' + encodeURIComponent(timeMinISO)
      + '&timeMax=' + encodeURIComponent(timeMaxISO)
      + '&singleEvents=true&orderBy=startTime&maxResults=100',
    method: 'GET'
  }, null, conta).then(function(d) { return _gMarcarConta(d.items || [], conta); });
}

async function gcalListRangeTodas(timeMinISO, timeMaxISO, semJanela) {
  return _gJuntarEventos(await _gEmTodas(function (c) {
    return gcalListRange(timeMinISO, timeMaxISO, c, semJanela);
  }, { soValidas: !!semJanela }));
}

async function gcalDeleteEventById(eventId, conta) {
  await googleLogin(conta);
  await gRequest({
    hostname: 'www.googleapis.com',
    path: '/calendar/v3/calendars/primary/events/' + encodeURIComponent(eventId),
    method: 'DELETE'
  }, null, conta);
}

async function gtasksCreate(titulo, descricao, data) {
  await googleLogin();
  var body  = { title: titulo, notes: descricao || '' };
  if (data) {
    var parts = data.split('/');
    body.due = parts[2] + '-' + parts[1].padStart(2,'0') + '-' + parts[0].padStart(2,'0') + 'T00:00:00.000Z';
  }
  return gRequest({
    hostname: 'tasks.googleapis.com',
    path: '/tasks/v1/lists/@default/tasks',
    method: 'POST'
  }, body);
}

function _gmailHeader(headers, name) {
  var h = (headers || []).find(function(x) { return x.name === name; });
  return h ? h.value : '';
}

async function gmailInboxOverview(conta, semJanela) {
  await googleLogin(conta, semJanela);
  var res = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX', { conta: conta });
  var data = await res.json();
  if (data.error) throw new Error(data.error.message || 'Erro Gmail');
  return {
    conta: conta || '',
    total: data.messagesTotal || 0,
    naoLidos: data.messagesUnread || 0
  };
}

async function gmailInboxOverviewTodas(semJanela) {
  var l = await Promise.all(googleContas().map(function (c) {
    return gmailInboxOverview(c.id, semJanela).catch(function () { return null; });
  }));
  return l.filter(Boolean);
}

async function gmailListUnreadIds(maxResults, conta, semJanela) {
  await googleLogin(conta, semJanela);
  var res = await _gFetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages'
      + '?q=' + encodeURIComponent('in:inbox is:unread')
      + '&maxResults=' + (maxResults || 30),
    { conta: conta }
  );
  var data = await res.json();
  if (!res.ok || data.error) throw _gError(res.status, data, 'Erro Gmail', conta);
  return (data.messages || []).map(function (m) { return m.id; });
}

async function gmailFetchDetails(ids, conta, semJanela) {
  await googleLogin(conta, semJanela);
  var results = await Promise.all(ids.map(async function (id) {
    var res = await _gFetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(id)
        + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject',
      { conta: conta }
    );
    var data = await res.json();
    if (data.error) return null;
    var headers = (data.payload && data.payload.headers) || [];
    var from = _gmailHeader(headers, 'From');
    var fromName = from.replace(/\s*<[^>]*>\s*$/, '').replace(/^"|"$/g, '').trim() || from;
    return {
      id: id,
      threadId: data.threadId,
      conta: conta || '',
      data: Number(data.internalDate) || 0,
      from: fromName,
      subject: _gmailHeader(headers, 'Subject') || '(sem assunto)',
      snippet: data.snippet || ''
    };
  }));
  return results.filter(Boolean);
}

function _gmailSafeText(s, maxChars) {
  s = String(s || '');
  if (maxChars) s = Array.from(s).slice(0, maxChars).join('');
  return s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
}

var GMAIL_REGRAS_PRIORIDADE =
  'PRIORIDADE (vale a atenção dela): dinheiro (boletos, faturas, cobranças, pagamentos que falharam); '
  + 'segurança da conta (novo acesso, senha, verificação); sistemas fora do ar ou com falha (ex.: Render, Neon, deploys, bancos de dados); '
  + 'recrutadores e vagas que combinem com IA ou desenvolvimento; pessoas reais escrevendo para ela (perguntas, convites, pedidos de resposta). '
  + 'IGNORAR (nunca é prioridade): marketing, promoções, newsletters, notificações de redes sociais e alertas genéricos de vaga.';

async function gmailClassifyWithClaude(emails) {
  if (!getKey()) throw new Error('Chave Claude não configurada (Configurações > Chaves API).');

  var nomesConta = {};
  googleContas().forEach(function (c) { nomesConta[c.id] = c.apelido; });
  var variasContas = Object.keys(nomesConta).length > 1;
  var listText = emails.map(function (e, i) {
    return '[' + i + '] ' + (variasContas ? 'Conta: ' + _gmailSafeText(nomesConta[e.conta] || 'padrão', 30) + ' | ' : '') +
           'De: ' + _gmailSafeText(e.from) + ' | Assunto: ' + _gmailSafeText(e.subject) +
           ' | Prévia: "' + _gmailSafeText(e.snippet, 160) + '"';
  }).join('\n');

  var sys = 'Você é a Beca, assistente pessoal da usuária. Ela recebeu uma lista numerada de e-mails não '
    + 'lidos (remetente, assunto e uma prévia curta)'
    + (variasContas ? ', vindos de mais de uma conta dela (a conta aparece em cada linha)' : '') + '. Sua tarefa:\n'
    + '1) Agrupar por remetente/empresa, contando quantos e-mails cada um tem e um resumo de 1 frase '
    + 'do que eles tratam no geral.\n'
    + '2) Apontar, dentre todos os e-mails, quais precisam da atenção pessoal da usuária agora, seguindo '
    + 'estas regras (iguais para todas as contas):\n' + GMAIL_REGRAS_PRIORIDADE + '\n'
    + 'Mantenha "resumo" e "motivo" curtos (no máximo 15 palavras cada). Em "indices", liste TODOS os '
    + 'índices (da lista numerada) que pertencem àquele grupo — cada e-mail deve aparecer em exatamente '
    + 'um grupo.\n'
    + 'Responda SOMENTE com um JSON válido, sem nenhum texto antes ou depois e sem usar blocos de código, '
    + 'neste formato exato:\n'
    + '{"grupos":[{"remetente":"nome ou empresa","quantidade":N,"resumo":"...","indices":[0,2]}],'
    + '"atencao":[{"indice":N,"motivo":"..."}]}';

  var data = await _bekaClienteAPI().messages.create({

    model: 'claude-haiku-5-5',
    max_tokens: 8000,
    output_config: { effort: 'low' },
    system: sys,
    messages: [{ role: 'user', content: 'Lista de e-mails:\n' + listText }]
  }, { funcao: 'email' });
  if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(data, 'email', 'claude-haiku-5-5');

  var text = (data.content || []).filter(function (b) { return b && b.type === 'text'; })
    .map(function (b) { return b.text; }).join('\n');
  var match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  var jsonStr = match ? match[1] : text;

  var first = jsonStr.indexOf('{');
  var last  = jsonStr.lastIndexOf('}');
  if (first >= 0 && last > first) jsonStr = jsonStr.slice(first, last + 1);

  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.warn('Beca: resposta da Claude não veio em JSON válido, usando agrupamento simples. Texto bruto:', text);
    return null;
  }
}

function _gmailFallbackGroup(emails) {
  var map = {};
  var order = [];
  emails.forEach(function (e, i) {
    var key = e.from || '(remetente desconhecido)';
    if (!map[key]) { map[key] = { quantidade: 0, indices: [] }; order.push(key); }
    map[key].quantidade++;
    map[key].indices.push(i);
  });
  return order.map(function (key) {
    return { remetente: key, quantidade: map[key].quantidade, resumo: '', indices: map[key].indices };
  });
}

function _gError(status, data, fallback, conta) {
  var msg = (data && data.error && data.error.message) || fallback || ('Erro ' + status);
  var err = new Error(msg);
  err.conta = conta || '';
  if (status === 403 && /insufficient|scope|permission/i.test(msg)) err.code = 'GOOGLE_SCOPE';
  if (status === 401) err.code = 'GOOGLE_AUTH';
  return err;
}

async function _gmailBatchModify(ids, body, fallbackMsg, conta) {
  if (!ids || !ids.length) return;
  await googleLogin(conta);
  var res = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/batchModify', {
    method: 'POST',
    body: JSON.stringify(Object.assign({ ids: ids }, body)),
    conta: conta
  });
  if (!res.ok) {
    var data = null;
    try { data = await res.json(); } catch (e) {}
    throw _gError(res.status, data, fallbackMsg, conta);
  }
}

async function gmailMarkAsRead(ids, conta) {
  return _gmailBatchModify(ids, { removeLabelIds: ['UNREAD'] }, 'Erro ao marcar e-mails como lidos.', conta);
}

async function gmailMarkAsUnread(ids, conta) {
  return _gmailBatchModify(ids, { addLabelIds: ['UNREAD'] }, 'Erro ao marcar e-mails como não lidos.', conta);
}

async function gmailMarcarItens(itens, lido) {
  var porConta = {};
  (itens || []).forEach(function (it) {
    if (!it || !it.id) return;
    (porConta[it.conta || ''] = porConta[it.conta || ''] || []).push(it.id);
  });
  var out = { ok: 0, falhas: [] };
  await Promise.all(Object.keys(porConta).map(async function (conta) {
    try {
      if (lido === false) await gmailMarkAsUnread(porConta[conta], conta);
      else await gmailMarkAsRead(porConta[conta], conta);
      out.ok += porConta[conta].length;
    } catch (e) { out.falhas.push({ conta: conta, erro: e }); }
  }));
  return out;
}

function googleConectado() {
  try { return !!(window.bekaGoogleAPI && window.bekaGoogleAPI.estado().conectado); } catch (e) { return false; }
}

async function gmailListMessages(q, maxResults, conta) {
  await googleLogin(conta);
  var res = await _gFetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages'
      + '?q=' + encodeURIComponent(q || 'in:inbox')
      + '&maxResults=' + Math.max(1, Math.min(30, maxResults || 15)),
    { conta: conta }
  );
  var data = await res.json();
  if (!res.ok || data.error) throw _gError(res.status, data, 'Erro Gmail', conta);
  var ids = (data.messages || []).map(function (m) { return m.id; });
  var out = await Promise.all(ids.map(async function (id) {
    var r = await _gFetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(id)
        + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date',
      { conta: conta }
    );
    var m = await r.json();
    if (!r.ok || m.error) return null;
    var headers = (m.payload && m.payload.headers) || [];
    var from = _gmailHeader(headers, 'From');
    var fromName = from.replace(/\s*<[^>]*>\s*$/, '').replace(/^"|"$/g, '').trim() || from;
    var addr = (from.match(/<([^>]+)>/) || [])[1] || (from.indexOf('@') !== -1 ? from : '');
    return {
      id: id,
      conta: conta || '',
      quando: Number(m.internalDate) || 0,
      remetente: _gmailSafeText(fromName, 80),
      email_remetente: _gmailSafeText(addr, 120),
      assunto: _gmailSafeText(_gmailHeader(headers, 'Subject') || '(sem assunto)', 200),
      data: m.internalDate ? new Date(+m.internalDate).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '',
      trecho: _gmailSafeText(m.snippet || '', 220),
      nao_lido: (m.labelIds || []).indexOf('UNREAD') !== -1
    };
  }));
  return out.filter(Boolean);
}

async function gmailUnreadState(ids, conta) {
  await googleLogin(conta);
  var map = {};
  await Promise.all(ids.map(async function (id) {
    var r = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(id) + '?format=minimal', { conta: conta });
    var m = null;
    try { m = await r.json(); } catch (e) {}
    map[id] = (r.ok && m && !m.error) ? (m.labelIds || []).indexOf('UNREAD') !== -1 : null;
  }));
  return map;
}

async function gmailSummarizeUnread(forceRefresh, semJanela) {
  var contas = googleContas();
  if (!contas.length) throw new Error('Google não conectado.');
  var lidas = await Promise.all(contas.map(async function (c) {
    try { return { conta: c, ids: await gmailListUnreadIds(30, c.id, semJanela) }; }
    catch (e) { return { conta: c, erro: e }; }
  }));
  var boas = lidas.filter(function (x) { return !x.erro; });
  var falhas = lidas.filter(function (x) { return x.erro; }).map(function (x) {
    return { conta: x.conta.id, motivo: String(x.erro.message || 'falhou').slice(0, 160), code: x.erro.code || '' };
  });
  if (!boas.length) throw lidas[0].erro;

  var sig = 'v2|' + boas.map(function (x) { return x.conta.id + ':' + x.ids.slice().sort().join(','); }).join('|');

  if (!forceRefresh) {
    var cachedSig = localStorage.getItem('ap_email_summary_sig');
    var cachedRaw = localStorage.getItem('ap_email_summary');
    if (cachedSig === sig && cachedRaw) {
      try { var c0 = JSON.parse(cachedRaw); c0.falhas = falhas; return c0; } catch (e) {   }
    }
  }

  var emails = [];
  var detalhes = await Promise.all(boas.map(function (x) { return x.ids.length ? gmailFetchDetails(x.ids, x.conta.id, semJanela) : []; }));
  detalhes.forEach(function (l) { emails = emails.concat(l); });
  emails.sort(function (a, b) { return (b.data || 0) - (a.data || 0); });

  if (!emails.length) {
    var empty = { versao: 2, emails: [], grupos: [], atencao: [], falhas: falhas };
    localStorage.setItem('ap_email_summary_sig', sig);
    localStorage.setItem('ap_email_summary', JSON.stringify(empty));
    return empty;
  }

  var classified = await gmailClassifyWithClaude(emails);
  var grupos = classified ? (classified.grupos || []) : _gmailFallbackGroup(emails);

  var noGrupo = {};
  grupos.forEach(function (g) { (g.indices || []).forEach(function (i) { noGrupo[i] = true; }); });
  var sobra = [];
  emails.forEach(function (e, i) { if (!noGrupo[i]) sobra.push(i); });
  if (sobra.length) {
    _gmailFallbackGroup(sobra.map(function (i) { return emails[i]; })).forEach(function (g) {
      g.indices = g.indices.map(function (k) { return sobra[k]; });
      grupos.push(g);
    });
  }

  var atencao = ((classified && classified.atencao) || []).filter(function (a) {
    return a && emails[a.indice];
  });
  var attentionIdx = {};
  atencao.forEach(function (a) { attentionIdx[a.indice] = true; });

  var porConta = [];
  grupos.forEach(function (g) {
    var mapa = {}, ordem = [];
    (g.indices || []).forEach(function (i) {
      var e = emails[i];
      if (!e) return;
      if (!mapa[e.conta]) { mapa[e.conta] = []; ordem.push(e.conta); }
      if (mapa[e.conta].indexOf(i) === -1) mapa[e.conta].push(i);
    });
    ordem.forEach(function (conta) {
      var idx = mapa[conta];
      porConta.push({
        remetente: g.remetente, resumo: g.resumo || '', conta: conta,
        quantidade: idx.length, indices: idx,
        ids: idx.filter(function (i) { return !attentionIdx[i]; }).map(function (i) { return emails[i].id; })
      });
    });
  });

  var result = { versao: 2, emails: emails, grupos: porConta, atencao: atencao, falhas: falhas };
  localStorage.setItem('ap_email_summary_sig', sig);
  localStorage.setItem('ap_email_summary', JSON.stringify(result));
  return result;
}

var _GOOGLE_ID_FONTE = {
  configuracoes: function (f) { return '✓ Salvo nas Configurações (…' + f + ')'; },
  env:           function (f) { return 'Vindo do .env.local (…' + f + ')'; },
  nenhum:        function ()  { return 'Não configurado: sem ele, o login do Google não funciona.'; }
};

function _googleIdMostrar(st) {
  var el = document.getElementById('googleClientIdStatus');
  if (el && st) {
    el.textContent = (_GOOGLE_ID_FONTE[st.fonte] || _GOOGLE_ID_FONTE.nenhum)(st.final || '');
    el.style.color = '';
  }
  var inp = document.getElementById('settGoogleClientId');
  if (inp && st) {
    inp.placeholder = st.fonte === 'configuracoes'
      ? 'Salvo: …' + st.final + ' — cole outro para trocar'
      : 'Client ID do Google (….apps.googleusercontent.com)';
  }
}
function _googleIdAviso(texto, ok) {
  var el = document.getElementById('googleClientIdStatus');
  if (!el) return;
  el.textContent = texto;
  el.style.color = ok ? '#0a8a5c' : 'var(--danger, #e5484d)';
}

async function _googleSecretSave() {
  var inp = document.getElementById('settGoogleClientSecret');
  var v = inp ? inp.value.trim() : '';
  if (!v) return true;
  var r;
  try { r = await window.bekaCofre.salvar('google_secret', v); } catch (e) { r = { ok: false }; }
  var el = document.getElementById('googleClientSecretStatus');
  if (!r || !r.ok) {
    if (el) el.textContent = '✗ Esse Client Secret não parece certo (ele começa com GOCSPX-).';
    showToast('Não consegui salvar o Client Secret do Google.', 'error');
    return false;
  }
  inp.value = '';
  _googleSecretMostrar();
  return true;
}
function _googleSecretMostrar() {
  var inp = document.getElementById('settGoogleClientSecret');
  var tem = false;
  try { tem = !!(window.bekaCofre && window.bekaCofre.configuradas().google_secret); } catch (e) {}
  if (inp) inp.placeholder = tem ? 'Client Secret salvo no cofre — cole outro para trocar' : 'Client Secret do Google (GOCSPX-…)';
}
function bekaGoogleIdOnOpen() {
  _googleSecretMostrar();
  var inp = document.getElementById('settGoogleClientId');
  if (inp) inp.value = '';
  if (!window.electronAPI || !window.electronAPI.googleClientIdStatus) return;
  window.electronAPI.googleClientIdStatus().then(_googleIdMostrar).catch(function () {});
}

async function bekaGoogleIdSave() {
  if (!(await _googleSecretSave())) return false;
  var inp = document.getElementById('settGoogleClientId');
  var id = inp ? inp.value.trim() : '';
  if (!id) return true;
  if (!window.electronAPI || !window.electronAPI.saveGoogleClientId) {
    _googleIdAviso('✗ Não consegui falar com o app para salvar o Client ID.', false);
    showToast('Não consegui salvar o Client ID do Google.', 'error');
    return false;
  }
  _googleIdAviso('Salvando o Client ID…', true);
  var r;
  try { r = await window.electronAPI.saveGoogleClientId(id); }
  catch (e) { r = { ok: false, motivo: 'erro', mensagem: e && e.message }; }
  if (!r || !r.ok) {
    var motivo = r && r.motivo === 'formato'
      ? 'Esse Client ID não parece certo: ele tem só números, um traço, letras minúsculas e termina em .apps.googleusercontent.com'
      : 'Não consegui salvar o Client ID do Google' + (r && r.mensagem ? ' (' + r.mensagem + ')' : '') + '.';
    _googleIdAviso('✗ ' + motivo, false);
    showToast(motivo, 'error');
    return false;
  }
  _googleIdMostrar(r);
  if (inp) inp.value = '';
  if (r.trocou) {

    _googleIdAviso('✓ Client ID salvo (…' + r.final + '). Agora clique em "Conectar conta Google" para entrar com ele.', true);
    if (typeof window._settingsMostrarGoogle === 'function') window._settingsMostrarGoogle();
    showToast('Client ID do Google salvo. Clique em "Conectar conta Google" para entrar com o ID novo.', 'success');
  } else {
    _googleIdAviso('✓ Client ID salvo (…' + r.final + '). Era o mesmo que já estava valendo.', true);
    showToast('Client ID do Google salvo.', 'success');
  }
  return true;
}
