

var BekaComunicacao = (function () {
  'use strict';

  var CACHE_MS = 3 * 60 * 1000;
  var UM_DIA = 24 * 60 * 60 * 1000;
  var PAGINA = 25;
  var MOSTRAR = 2;
  var TEMPO_EMAIL = 25000, TEMPO_WHATS = 15000;

  var EMAIL_Q = 'in:inbox';
  var AUTOMATICO_RE = /(no-?reply|nao-?responda|naoresponda|notifica|newsletter|mailer-daemon|postmaster|bounce)/i;

  var FONTES = [
    { id: 'gmail', nome: 'Gmail', ico: 'email' },
    { id: 'whatsapp', nome: 'WhatsApp', ico: 'whatsapp' },
    { id: 'linkedin', nome: 'LinkedIn', ico: 'linkedin', notif: true, site: 'https://www.linkedin.com/notifications/' },
    { id: 'github', nome: 'GitHub', ico: 'github', notif: true, site: 'https://github.com/notifications' },
    { id: 'instagram', nome: 'Instagram', ico: 'instagram', notif: true, site: 'https://www.instagram.com/' },
    { id: 'claude', nome: 'Claude', ico: 'claude', notif: true, site: 'https://claude.ai/' },
    { id: 'outros', nome: 'Outros', ico: 'outros', notif: true }
  ];
  function fonteInfo(id) { return FONTES.filter(function (f) { return f.id === id; })[0] || FONTES[0]; }
  var MAX_NOTIF = 100;

  var dados = { pro: null, pes: null };
  var lembrados = {};
  var lidosAgora = {};
  var ui = { aba: null, sel: { pro: null, pes: null }, fonte: 'gmail', busca: '', verTudo: false };
  var raiz = null;

  function h(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined && texto !== null) e.textContent = String(texto);
    return e;
  }

  function hz(tag, cls, texto, ehWhats) {
    var e = h(tag, cls);
    if (ehWhats && window.BekaFormato) window.BekaFormato.poe(e, texto == null ? '' : texto); else e.textContent = String(texto == null ? '' : texto);
    return e;
  }
  function textoWhats(t) { return window.BekaWhatsMidia ? window.BekaWhatsMidia.descrever(t).texto : String(t == null ? '' : t); }
  function botao(cls, texto, titulo) {
    var b = h('button', cls, texto);
    b.type = 'button';
    if (titulo) b.title = titulo;
    return b;
  }
  function agora() { return Date.now(); }
  function comTempo(p, ms) {
    return new Promise(function (ok, erro) {
      var t = setTimeout(function () { erro(new Error('tempo')); }, ms);
      Promise.resolve(p).then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); erro(e); });
    });
  }

  function decodificar(s) {
    return String(s == null ? '' : s)
      .replace(/&#(\d+);/g, function (_, n) { try { return String.fromCodePoint(+n); } catch (e) { return ''; } })
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) { try { return String.fromCodePoint(parseInt(n, 16)); } catch (e) { return ''; } })
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&');
  }
  function cabecalho(headers, nome) {
    var x = (headers || []).find(function (k) { return k && String(k.name).toLowerCase() === nome.toLowerCase(); });
    return x ? String(x.value || '') : '';
  }
  function nomeDe(from) {
    var n = String(from || '').replace(/\s*<[^>]*>\s*$/, '').replace(/^"|"$/g, '').trim();
    return n || String(from || '').replace(/[<>]/g, '').trim() || 'Alguém';
  }
  function enderecoDe(from) {
    var m = String(from || '').match(/<([^>]+)>/);
    return (m ? m[1] : String(from || '')).trim().toLowerCase();
  }

  function origemDe(endereco) {
    var dom = String(endereco || '').split('@')[1] || '';
    if (/(^|\.)linkedin\.com$/.test(dom)) return 'linkedin';
    if (/(^|\.)github\.com$/.test(dom)) return 'github';
    return '';
  }

  function quandoTexto(ms, ref) {
    if (!ms) return '';
    var d = (ref || agora()) - ms;
    if (d < 60 * 1000) return 'agora';
    if (d < 60 * 60 * 1000) return 'há ' + Math.max(1, Math.round(d / 60000)) + ' min';
    if (d < UM_DIA) return 'há ' + Math.round(d / 3600000) + ' h';
    var dias = Math.floor(d / UM_DIA);
    return dias === 1 ? 'ontem' : 'há ' + dias + ' dias';
  }
  function horaTexto(ms) {
    if (!ms) return '';
    try {
      return new Date(ms).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  var NS = 'http://www.w3.org/2000/svg';
  var ICONES = {
    linkedin: { d: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
    github: { d: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.921.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12' },
    whatsapp: { d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' },
    email: { d: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-.5 1.2 9.5 6.3 9.5-6.3', traco: true },
    instagram: { d: 'M7.5 2.5h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.4 6.4h.01', traco: true },
    claude: { d: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9', traco: true },
    outros: { d: 'M18 8.5a6 6 0 0 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 15 18 8.5zM13.7 20.5a2 2 0 0 1-3.4 0', traco: true }
  };

  var GMAIL = [['#4285F4', 'M3 19h3.5v-8.2L2 7.4V18a1 1 0 0 0 1 1z'], ['#34A853', 'M17.5 19H21a1 1 0 0 0 1-1V7.4l-4.5 3.4z'],
    ['#FBBC04', 'M17.5 5.9v4.9L22 7.4V6.2c0-1.5-1.7-2.3-2.9-1.4z'], ['#EA4335', 'M6.5 10.8V5.9L12 10l5.5-4.1v4.9L12 14.9z'],
    ['#C5221F', 'M2 6.2v1.2l4.5 3.4V5.9L4.9 4.8C3.7 3.9 2 4.7 2 6.2z']];
  function icone(qual, tam) {
    if (qual === 'email') {
      var g = document.createElementNS(NS, 'svg');
      g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('width', String(tam || 18)); g.setAttribute('height', String(tam || 18));
      g.setAttribute('aria-hidden', 'true'); g.setAttribute('class', 'cm-ico cm-ico-email');
      GMAIL.forEach(function (x) { var q = document.createElementNS(NS, 'path'); q.setAttribute('fill', x[0]); q.setAttribute('d', x[1]); g.appendChild(q); });
      return g;
    }
    var i = ICONES[qual], s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(tam || 18)); s.setAttribute('height', String(tam || 18));
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'cm-ico cm-ico-' + qual);
    p.setAttribute('d', i.d);
    if (i.traco) { p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linejoin', 'round'); }
    else p.setAttribute('fill', 'currentColor');
    s.appendChild(p);
    return s;
  }

  function contas() { return typeof googleContas === 'function' ? googleContas() : []; }

  function contaDoPapel(papel) {
    var l = contas();
    var c = l.find(function (x) { return x.papel === papel; });
    if (c) return c;
    var re = papel === 'trabalho' ? /^(profissional|trabalho)$/i : /^pessoal$/i;
    c = l.find(function (x) { return re.test(x.apelido || ''); });
    if (c) return c;
    var sobra = l.filter(function (x) { return !x.papel && !/^(profissional|trabalho|pessoal)$/i.test(x.apelido || ''); });
    sobra.sort(function (a, b) { return (b.padrao ? 1 : 0) - (a.padrao ? 1 : 0); });
    return (papel === 'pessoal' ? sobra[0] : sobra[sobra.length > 1 ? 1 : 0]) || null;
  }

  function itemDoEmail(thread, conta) {
    var msgs = (thread && thread.messages) || [];
    if (!msgs.length) return null;
    var meu = String((conta && conta.email) || '').toLowerCase();
    var lista = msgs.map(function (m) {
      var hs = (m.payload && m.payload.headers) || [];
      var from = cabecalho(hs, 'From');
      var deMim = (m.labelIds || []).indexOf('SENT') !== -1 || (!!meu && enderecoDe(from) === meu);
      return {
        deMim: deMim,
        quem: nomeDe(from),
        endereco: enderecoDe(from),
        assunto: cabecalho(hs, 'Subject'),
        texto: decodificar(m.snippet || '').trim() || '(sem texto)',
        quando: Number(m.internalDate) || 0,
        naoLida: (m.labelIds || []).indexOf('UNREAD') !== -1
      };
    });
    var ultima = lista[lista.length - 1];
    var outro = lista.slice().reverse().find(function (m) { return !m.deMim; }) || lista[0];
    var automatico = !ultima.deMim && AUTOMATICO_RE.test(ultima.endereco) && !origemDe(ultima.endereco);
    var esperando = !ultima.deMim && !automatico;
    var origem = '';
    lista.forEach(function (m) { if (!m.deMim && !origem) origem = origemDe(m.endereco); });
    return {
      id: 'em:' + (conta ? conta.id : '') + ':' + thread.id,
      canal: 'email',
      canalNome: 'E-mail',
      origem: origem,
      conta: conta ? conta.id : '',
      contaEmail: conta ? (conta.email || '') : '',
      threadId: thread.id,
      quem: outro.deMim ? 'Você' : outro.quem,
      assunto: lista[0].assunto || '(sem assunto)',
      preview: ultima.texto,
      quando: ultima.quando,
      naoLido: lista.some(function (m) { return m.naoLida; }),
      naoLidas: lista.filter(function (m) { return m.naoLida; }).length,
      esperando: esperando,
      info: ultima.deMim ? 'Você respondeu por último. Nada pendente aqui.'
        : automatico ? 'Mensagem automática. Nada para responder.' : '',
      mensagens: lista.map(function (m) { return { deMim: m.deMim, texto: m.texto, quando: m.quando, quem: m.quem, endereco: m.endereco }; })
    };
  }

  async function lerEmails(conta, pagina) {
    var url = 'https://gmail.googleapis.com/gmail/v1/users/me/threads?q=' + encodeURIComponent(EMAIL_Q) + '&maxResults=' + PAGINA +
      (pagina ? '&pageToken=' + encodeURIComponent(pagina) : '');
    var r = await _gFetch(url, { conta: conta.id });
    var d = await r.json();
    if (!r.ok || (d && d.error)) throw new Error((d && d.error && d.error.message) || 'Erro Gmail');
    var threads = (d && d.threads) || [];
    var completas = await Promise.all(threads.map(async function (t) {
      try {
        var rr = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/threads/' + encodeURIComponent(t.id) +
          '?format=metadata&metadataHeaders=From&metadataHeaders=Subject', { conta: conta.id });
        var dd = await rr.json();
        return rr.ok && dd && !dd.error ? dd : null;
      } catch (e) { return null; }
    }));
    return { itens: completas.filter(Boolean).map(function (t) { return itemDoEmail(t, conta); }).filter(Boolean), proxima: (d && d.nextPageToken) || '' };
  }

  function b64(s) {
    var bin = '';
    try { bin = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return ''; }
    try { return decodeURIComponent(escape(bin)); } catch (e) { return bin; }
  }
  function corpoDe(payload) {
    var plano = '', html = '';
    (function andar(p) {
      if (!p) return;
      var tipo = String(p.mimeType || '').toLowerCase(), dado = p.body && p.body.data;
      if (dado && tipo === 'text/plain' && !plano) plano = b64(dado);
      else if (dado && tipo === 'text/html' && !html) html = b64(dado);
      (p.parts || []).forEach(andar);
    })(payload);
    var t = plano || decodificar(html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ''));

    return t.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 20000);
  }
  async function carregarCompleto(item) {
    if (!item || item.canal !== 'email' || item.completo || item.carregandoMsgs || typeof _gFetch !== 'function') return;
    item.carregandoMsgs = true; item.erroMsgs = '';
    redesenhar();
    try {
      var r = await comTempo(_gFetch('https://gmail.googleapis.com/gmail/v1/users/me/threads/' + encodeURIComponent(item.threadId) + '?format=full', { conta: item.conta }), TEMPO_EMAIL);
      var t = await r.json();
      if (!r.ok || (t && t.error)) throw new Error('Erro Gmail');
      var meu = String(item.contaEmail || '').toLowerCase();
      var lista = ((t && t.messages) || []).map(function (m) {
        var hs = (m.payload && m.payload.headers) || [], from = cabecalho(hs, 'From');
        return { deMim: (m.labelIds || []).indexOf('SENT') !== -1 || (!!meu && enderecoDe(from) === meu), quem: nomeDe(from), endereco: enderecoDe(from),
                 texto: corpoDe(m.payload) || decodificar(m.snippet || '').trim() || '(sem texto)', quando: Number(m.internalDate) || 0 };
      });
      if (!lista.length) throw new Error('vazio');
      item.mensagens = lista; item.completo = true;
    } catch (e) { item.erroMsgs = 'Não consegui abrir o e-mail inteiro agora.'; }
    item.carregandoMsgs = false;
    redesenhar();
  }

  async function prepararAba(contaId) {
    var c = contas().find(function (x) { return x.id === contaId; });
    if (!c) return null;
    var pro = contaDoPapel('trabalho'), aba = pro && pro.id === c.id ? 'pro' : 'pes';
    ui.fonte = 'gmail'; ui.busca = ''; ui.verTudo = false;
    if (abaAtual() !== aba) trocarAba(aba); else carregar(aba, false);
    for (var i = 0; i < 260 && dados[aba] && dados[aba].carregando; i++) await new Promise(function (r) { setTimeout(r, 100); });
    return dados[aba] ? { aba: aba, c: c, d: dados[aba] } : null;
  }
  async function mostrarEmail(r) {
    var p = r && r.threadId ? await prepararAba(r.conta) : null;
    if (!p) return false;
    var id = 'em:' + p.c.id + ':' + r.threadId, item = p.d.itens.find(function (i) { return i.id === id; });
    if (!item) {
      try {
        var rr = await comTempo(_gFetch('https://gmail.googleapis.com/gmail/v1/users/me/threads/' + encodeURIComponent(r.threadId) +
          '?format=metadata&metadataHeaders=From&metadataHeaders=Subject', { conta: p.c.id }), TEMPO_EMAIL);
        var dd = await rr.json();
        item = rr.ok && dd && !dd.error ? itemDoEmail(dd, p.c) : null;
      } catch (e) { item = null; }
      if (!item) return false;
      p.d.fontes.email.unshift(item); juntar(p.d);
    }
    ui.sel[p.aba] = id; ui.verTudo = false;
    redesenhar();
    await carregarCompleto(item);
    await marcarLido(p.aba, item);
    var sel = raiz && raiz.querySelector('.cm-linha.is-sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
    return true;
  }

  async function lerFonte(fonte) {
    ouvirNotificacoes();
    if (fonte !== 'gmail' && fonte !== 'whatsapp') return filtrar(itensNotif(), fonte);
    var abas = ['pes', 'pro'];
    abas.forEach(function (a) { carregar(a, false); });
    for (var i = 0; i < 260 && abas.some(function (a) { return dados[a] && dados[a].carregando; }); i++) await new Promise(function (r) { setTimeout(r, 100); });
    var pro = contaDoPapel('trabalho'), itens = [];
    abas.forEach(function (a) {
      ((dados[a] && dados[a].itens) || []).forEach(function (it) { if (passa(it, fonte)) { it.perfil = a === 'pro' ? 'Trabalho' : 'Pessoal'; itens.push(it); } });
    });
    return ordenar(itens);
  }

  async function abrirItem(item) {
    if (!item) return false;
    if (item.canal === 'notificacao') { abrirNotif(item); return true; }
    if (item.canal === 'email') return abrirNaTela({ conta: item.conta, threadId: item.threadId });
    if (item.canal !== 'whatsapp') return false;
    if (typeof goView === 'function' && window._bekaCurrentView !== 'social') goView('social');
    for (var i = 0; i < 20 && (!raiz || !raiz.isConnected); i++) await new Promise(function (r) { setTimeout(r, 100); });
    var aba = abaDaConta(item.conta);
    ui.fonte = 'whatsapp'; ui.busca = ''; ui.verTudo = false; ui.sel[aba] = item.id;
    if (abaAtual() !== aba) trocarAba(aba); else redesenhar();
    if (!item.mensagens && !item.carregandoMsgs) carregarMensagensWhats(item);
    marcarLido(aba, item);
    return true;
  }

  async function abrirLista(contaId) {
    if (typeof goView === 'function' && window._bekaCurrentView !== 'social') goView('social');
    for (var i = 0; i < 20 && (!raiz || !raiz.isConnected); i++) await new Promise(function (r) { setTimeout(r, 100); });
    return !!(await prepararAba(contaId));
  }
  async function abrirNaTela(r) {
    if (typeof goView === 'function' && window._bekaCurrentView !== 'social') goView('social');
    for (var i = 0; i < 20 && (!raiz || !raiz.isConnected); i++) await new Promise(function (r2) { setTimeout(r2, 100); });
    return mostrarEmail(r);
  }

  async function contarNaoLidos(conta) {
    var n = { email: 0, linkedin: 0, github: 0 };
    var r = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX', { conta: conta.id });
    var d = await r.json();
    if (r.ok && d && !d.error) n.email = Number(d.threadsUnread) || 0;
    await Promise.all([['linkedin', 'linkedin.com'], ['github', 'github.com']].map(async function (x) {
      try {
        var rr = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/threads?q=' + encodeURIComponent('in:inbox is:unread from:' + x[1]) + '&maxResults=100', { conta: conta.id });
        var dd = await rr.json();
        if (rr.ok && dd && !dd.error) n[x[0]] = ((dd && dd.threads) || []).length;
      } catch (e) {}
    }));
    return n;
  }

  function itemDoWhats(c, conta) {
    conta = conta === 'trabalho' ? 'trabalho' : 'pessoal';
    if (!c || !c.id || /status@broadcast/.test(c.id) || !c.lastMessage) return null;
    var lm = c.lastMessage;
    var quando = (Number(lm.timestamp) || 0) * 1000;

    var esperando = !lm.fromMe && (!c.isGroup || (c.unreadCount || 0) > 0);
    return {
      id: 'wa:' + conta + ':' + c.id,
      conta: conta,
      canal: 'whatsapp',
      canalNome: 'WhatsApp',
      origem: '',
      chatId: c.id,
      quem: c.name || 'Contato',
      grupo: !!c.isGroup,
      preview: String(lm.body || '').trim() || '[mídia]',
      quando: quando,
      naoLido: (c.unreadCount || 0) > 0,
      naoLidas: (c.unreadCount || 0) > 0 ? c.unreadCount : 0,
      esperando: esperando,
      info: lm.fromMe ? 'Você respondeu por último. Nada pendente aqui.' : (esperando ? '' : 'Grupo sem mensagem nova pra você.'),
      mensagens: null
    };
  }

  async function lerWhats(conta) {
    var api = window.bekaWhatsApp;
    if (!api || typeof api.conversas !== 'function') throw new Error('sem_whatsapp');
    var l = await api.conversas(conta);
    return (l || []).map(function (c) { return itemDoWhats(c, conta); }).filter(Boolean);
  }

  var waEstado = { pessoal: { status: 'desligado', qr: null }, trabalho: { status: 'desligado', qr: null } };
  var waOuvindo = false, _qrLib = false;
  function contaDaAba(aba) { return aba === 'pro' ? 'trabalho' : 'pessoal'; }
  function abaDaConta(conta) { return conta === 'trabalho' ? 'pro' : 'pes'; }
  function nomeConta(conta) { return conta === 'trabalho' ? 'WhatsApp de trabalho' : 'WhatsApp pessoal'; }

  async function lerEstadoWa() {
    var api = window.bekaWhatsApp;
    if (!api || typeof api.estado !== 'function') return null;
    try { var e = await api.estado(); if (e) { waEstado.pessoal = e.pessoal || waEstado.pessoal; waEstado.trabalho = e.trabalho || waEstado.trabalho; } } catch (x) {}
    return waEstado;
  }

  function ouvirWa() {
    var api = window.bekaWhatsApp;
    if (waOuvindo || !api || typeof api.aoEvento !== 'function') return;
    waOuvindo = true;
    api.aoEvento(function (ev) {
      if (!ev || (ev.conta !== 'pessoal' && ev.conta !== 'trabalho')) return;
      var st = waEstado[ev.conta];
      if (ev.type === 'WA_QR') { st.status = 'qr'; st.qr = ev.qr; redesenhar(); }
      else if (ev.type === 'WA_STATUS') { st.status = ev.status; st.detalhe = ev.detalhe || ''; if (ev.status !== 'qr') st.qr = null; redesenhar(); }
      else if (ev.type === 'WA_READY') { st.status = 'conectado'; st.qr = null; carregar(abaDaConta(ev.conta), true); redesenhar(); }
      else if (ev.type === 'WA_DISCONNECTED') { st.status = 'desligado'; st.qr = null; redesenhar(); }
      else if (ev.type === 'WA_MESSAGE') { var d = dados[abaDaConta(ev.conta)]; if (d) d.carregadoEm = 0; }
    });
  }

  function desenharQr(box, qr) {
    function pintar() {
      box.textContent = '';
      if (typeof QRCode !== 'function') return;
      new QRCode(box, { text: qr, width: 180, height: 180, colorDark: '#000', colorLight: '#fff' });
    }
    if (typeof QRCode === 'function') { pintar(); return; }
    if (_qrLib || typeof document === 'undefined') return;
    _qrLib = true;
    var s = document.createElement('script');
    s.src = 'assets/vendor/qrcode.min.js';
    s.onload = function () { redesenhar(); };
    document.head.appendChild(s);
  }

  function desenharConexaoWhats(conta) {
    var aba = abaDaConta(conta), st = waEstado[conta], api = window.bekaWhatsApp;
    var box = h('div', 'sp-widget cm-wa');
    box.dataset.conta = conta;
    var texto = st.status === 'conectado' ? nomeConta(conta) + ' conectado'
      : st.status === 'iniciando' ? 'Conectando o ' + nomeConta(conta) + (st.detalhe ? ': ' + st.detalhe : '…') + ' (pode levar um minuto)'
      : st.status === 'erro' ? nomeConta(conta) + ' não conectou. ' + (st.detalhe || '') + ' O login salvo não foi apagado.'
      : st.status === 'qr' ? 'No celular: WhatsApp → Dispositivos conectados → Conectar dispositivo, e aponte para o QR code.'
      : nomeConta(conta) + ' não conectado.';
    box.appendChild(h('span', 'cm-wa-txt', texto));
    if (st.status === 'qr' && st.qr) { var q = h('div', 'cm-wa-qr'); box.appendChild(q); desenharQr(q, st.qr); }
    if (api && (st.status === 'desligado' || st.status === 'erro') && typeof api.conectar === 'function') {
      var c = botao('cm-btn cm-btn-mini', st.status === 'erro' ? 'Tentar de novo' : 'Conectar', 'Ligar o ' + nomeConta(conta) + ' (mostra um QR code para ler no celular, se precisar)');
      c.addEventListener('click', function () { st.status = 'iniciando'; redesenhar(); Promise.resolve(api.conectar(conta)).catch(function () { st.status = 'desligado'; redesenhar(); }); });
      box.appendChild(c);
    }
    if (api && (st.status === 'conectado' || st.status === 'qr' || st.status === 'iniciando' || st.status === 'erro') && typeof api.desconectar === 'function') {
      var rot = st.status === 'conectado' ? 'Desconectar' : st.status === 'erro' ? 'Refazer login' : 'Cancelar';
      var x = botao('cm-btn cm-btn-mini', rot, st.status === 'conectado' ? 'Desvincular o ' + nomeConta(conta) + ' (apaga o login salvo neste computador)' : st.status === 'erro' ? 'Apagar o login salvo deste WhatsApp neste computador e ler o QR code de novo' : 'Parar de conectar');
      x.addEventListener('click', async function () {
        if ((st.status === 'conectado' || st.status === 'erro') && !(await bekaConfirmar((st.status === 'erro' ? 'Isso APAGA o login salvo do ' : 'Desconectar o ') + nomeConta(conta) + '?\n\nPara voltar, será preciso ler o QR code de novo.', { ok: st.status === 'erro' ? 'Apagar login' : 'Desconectar', perigo: true }))) return;
        Promise.resolve(api.desconectar(conta)).then(function () { st.status = 'desligado'; st.qr = null; var d = dados[aba]; if (d) { d.fontes.whats = []; juntar(d); } redesenhar(); }).catch(function () {});
      });
      box.appendChild(x);
    }
    return box;
  }

  var B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
  function msgDoWhats(m) {
    var foto = !!m.foto;
    var mini = foto && typeof m.mini === 'string' && B64_RE.test(m.mini) && /^image\/(jpeg|png|webp)$/.test(m.miniTipo || 'image/jpeg')
      ? 'data:' + (m.miniTipo || 'image/jpeg') + ';base64,' + m.mini : '';
    var texto = String(m.body || '').trim();
    return { id: typeof m.id === 'string' ? m.id : '', deMim: !!m.fromMe, foto: foto, mini: mini,
             texto: texto || (foto ? '' : '[mídia]'), quando: (Number(m.timestamp) || 0) * 1000 };
  }

  async function carregarMensagensWhats(item) {
    var api = window.bekaWhatsApp;
    if (!api || typeof api.mensagens !== 'function') return;
    item.carregandoMsgs = true;
    redesenhar();
    try {
      var l = await comTempo(api.mensagens(item.conta, item.chatId), TEMPO_WHATS);
      item.mensagens = (l || []).map(msgDoWhats);
    } catch (e) {
      item.erroMsgs = 'Não consegui ler essa conversa agora.';
    }
    item.carregandoMsgs = false;
    redesenhar();
  }

  var notifs = [], notifVistas = {}, notifStatus = 'desligado', notifOuvindo = false, notifLido = false;
  var notifLeituraEm = 0, notifFalhou = false, notifAberta = '';
  var SITE_RE = /^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})\/?$/i;
  function siteDaNotif(n) {
    var l = (n && n.linhas) || [];
    for (var i = 0; i < l.length; i++) { var m = SITE_RE.exec(String(l[i]).trim()); if (m) return m[1].toLowerCase(); }
    return '';
  }

  function fonteDaNotif(n) {
    if (!n) return '';
    var quem = String(n.app || '') + ' ' + String(n.appId || '');
    if (/\bbe(k|cc?)a\b|com\.manu\.becca/i.test(quem)) return '';
    var site = n.navegador ? siteDaNotif(n) : '';

    if (n.navegador ? /(^|\.)claude\.(ai|com)$/.test(site) : /\bclaude\b|anthropic/i.test(quem)) return 'claude';
    if (/electron/i.test(quem)) return '';
    var alvo = n.navegador ? site : quem;
    if (/(^|\.)mail\.google\.com$/.test(site) || /whatsapp/i.test(n.navegador ? site : quem)) return '';
    if (/linkedin/i.test(alvo)) return 'linkedin';
    if (/github/i.test(alvo)) return 'github';
    if (/instagram/i.test(alvo)) return 'instagram';
    return 'outros';
  }
  function itemDaNotif(n) {
    var fonte = fonteDaNotif(n);
    if (!fonte || !n.id) return null;
    var quando = Date.parse(n.quando) || Number(n.chegouEm) || agora();
    var site = n.navegador ? siteDaNotif(n) : '';
    var texto = (n.linhas || []).filter(function (l) { return String(l).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '') !== site; }).slice(1).join(' · ');
    return {
      id: 'nt:' + n.id, canal: 'notificacao', canalNome: 'Notificação', origem: fonte, fonte: fonte,
      quem: String((n.linhas && n.linhas[0]) || n.titulo || n.app || 'Notificação'),
      app: String(n.app || ''), appId: String(n.appId || ''), navegador: !!n.navegador, site: site,
      preview: texto || String(n.texto || ''), quando: quando,
      naoLido: !notifVistas[n.id], naoLidas: notifVistas[n.id] ? 0 : 1, esperando: false, notifId: n.id
    };
  }
  function itensNotif() {
    return notifs.map(itemDaNotif).filter(Boolean);
  }

  function todos(d) { return ((d && d.itens) || []).concat(itensNotif()); }
  function guardarNotif(n) {
    if (!n || typeof n !== 'object' || !n.id || notifs.some(function (x) { return x.id === n.id; })) return false;
    notifs.unshift(n);
    if (notifs.length > MAX_NOTIF) notifs.length = MAX_NOTIF;
    if (n.emFoco) notifVistas[n.id] = true;
    return true;
  }
  function ouvirNotificacoes() {
    var api = window.bekaNotificacoes;
    if (!api) return;
    if (!notifOuvindo) {
      notifOuvindo = true;
      if (typeof api.aoChegar === 'function') api.aoChegar(function (n) { if (guardarNotif(n)) redesenhar(); });
      if (typeof api.aoStatus === 'function') api.aoStatus(function (st) { notifStatus = String(st || ''); redesenhar(); });
    }
    if (!notifLido && typeof api.listar === 'function') {
      notifLido = true;
      Promise.resolve(api.listar(MAX_NOTIF)).then(function (r) {
        if (r && r.status) notifStatus = String(r.status);
        notifLeituraEm = agora(); notifFalhou = false;
        ((r && r.itens) || []).slice().reverse().forEach(guardarNotif);
        redesenhar();
      }).catch(function () { notifLido = false; notifFalhou = true; redesenhar(); });
    }
  }

  function abrirNotif(item) {
    var api = window.bekaNotificacoes, f = fonteInfo(item.fonte);
    notifVistas[item.notifId] = true;
    redesenhar();
    if (f.site && (item.navegador || !item.appId)) { abrirLink(f.site); return; }
    if (item.navegador && item.site) { abrirLink('https://' + item.site + '/'); return; }
    if (item.appId && api && typeof api.abrirApp === 'function') {
      Promise.resolve(api.abrirApp(item.appId)).then(function (r) {
        if (r && r.ok === false) { item.erro = 'Não consegui abrir o app.'; redesenhar(); }
      }).catch(function () {});
    } else if (f.site) abrirLink(f.site);
  }

  function ordenar(itens) {
    return itens.slice().sort(function (a, b) { return b.quando - a.quando; });
  }

  function passa(item, fonte) {
    if (!fonte) return true;
    if (fonte === 'gmail' || fonte === 'email') return item.canal === 'email' && !item.origem;
    if (fonte === 'whatsapp') return item.canal === 'whatsapp';
    if (item.canal === 'notificacao') return item.fonte === fonte;
    return item.canal === 'email' && item.origem === fonte;
  }
  function filtrar(itens, fonte) { return ordenar(itens.filter(function (i) { return passa(i, fonte); })); }
  function normal(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function buscar(itens, termo) {
    var t = normal(termo).trim();
    if (!t) return itens;
    return ordenar(itens.filter(function (i) { return normal([i.quem, i.assunto, i.preview, i.app].join(' ')).indexOf(t) !== -1; }));
  }

  function naoLidas(d) {
    var itens = todos(d), n = (d && d.naoLidos) || {};
    function conta(f, canal) { return itens.filter(function (i) { return i.naoLido && passa(i, f) && (!canal || i.canal === canal); }).length; }

    var gmail = Math.max(0, (Number(n.email) || 0) - (Number(n.linkedin) || 0) - (Number(n.github) || 0));
    return {
      gmail: Math.max(gmail, conta('gmail')),
      email: Math.max(gmail, conta('gmail')),
      whatsapp: conta('whatsapp'),
      linkedin: Math.max(Number(n.linkedin) || 0, conta('linkedin', 'email')) + conta('linkedin', 'notificacao'),
      github: Math.max(Number(n.github) || 0, conta('github', 'email')) + conta('github', 'notificacao'),
      instagram: conta('instagram'),
      claude: conta('claude'),
      outros: conta('outros')
    };
  }

  function resumo(itens, ref) {
    var esp = itens.filter(function (i) { return i.esperando; });
    var parados = esp.filter(function (i) { return i.quando && (ref || agora()) - i.quando > UM_DIA; }).length;
    return { semResposta: esp.length, parados: parados };
  }

  function fraseDoDia(itens, ref) {
    var r = ref || agora(), ini = new Date(r); ini.setHours(0, 0, 0, 0);
    var hoje = itens.filter(function (i) { return i.naoLido && i.quando >= ini.getTime(); });
    var novas = hoje.length, acao = hoje.filter(function (i) { return i.esperando; }).length;
    if (!novas) return 'Nada novo hoje.';
    return novas + (novas === 1 ? ' nova hoje' : ' novas hoje') + (acao ? ', ' + acao + (acao === 1 ? ' pede ação' : ' pedem ação') : '') + '.';
  }

  function totalNaoLidas(d) {
    var n = naoLidas(d);
    return FONTES.reduce(function (t, f) { return t + (n[f.id] || 0); }, 0);
  }

  function juntar(d) {
    d.itens = d.fontes.email.concat(d.fontes.whats);
    d.itens.forEach(function (i) {
      if (i.naoLido && lidosAgora[i.id] && lidosAgora[i.id] >= i.quando) { i.naoLido = false; i.naoLidas = 0; }
      var a = lembrados[i.id];
      if (a && a.quando === i.quando) {
        if (a.resposta) i.resposta = a.resposta;
        if (i.canal === 'whatsapp' && a.mensagens) i.mensagens = a.mensagens;
      }
    });
  }
  function lembrar(item) {
    lembrados[item.id] = { resposta: item.resposta || '', mensagens: item.canal === 'whatsapp' ? item.mensagens : null, quando: item.quando };
  }

  async function carregar(aba, forcar) {
    var atual = dados[aba];
    if (atual && atual.carregando) return;
    if (!forcar && atual && agora() - atual.carregadoEm < CACHE_MS) return;
    var d = { fontes: { email: atual ? atual.fontes.email : [], whats: atual ? atual.fontes.whats : [] }, itens: [], naoLidos: atual ? atual.naoLidos : {},
              falhas: [], proxima: '', carregadoEm: agora(), carregando: true };
    dados[aba] = d;
    juntar(d);
    redesenhar();

    var conta = contaDoPapel(aba === 'pro' ? 'trabalho' : 'pessoal'), tarefas = [];
    function falha(onde) { return function (e) { d.falhas.push({ onde: onde, conta: conta ? conta.id : '', motivo: String((e && e.message) || 'erro') }); }; }
    if (conta && typeof _gFetch === 'function') {
      tarefas.push(comTempo(lerEmails(conta, ''), TEMPO_EMAIL).then(function (r) { d.fontes.email = r.itens; d.proxima = r.proxima; juntar(d); redesenhar(); }).catch(falha('email')));
      tarefas.push(comTempo(contarNaoLidos(conta), TEMPO_EMAIL).then(function (n) { d.naoLidos = n; redesenhar(); }).catch(function () {}));
    } else {
      d.falhas.push({ onde: 'sem_conta' });
    }

    var contaWa = contaDaAba(aba);
    tarefas.push(comTempo(lerEstadoWa().then(function () {
      if (waEstado[contaWa].status !== 'conectado' && window.bekaWhatsApp && typeof window.bekaWhatsApp.estado === 'function') { d.fontes.whats = []; return null; }
      return lerWhats(contaWa);
    }), TEMPO_WHATS).then(function (l) { if (l) d.fontes.whats = l; juntar(d); redesenhar(); }).catch(falha('whatsapp')));
    await Promise.all(tarefas);
    d.carregando = false;
    d.carregadoEm = agora();
    redesenhar();
  }

  async function maisEmails(aba) {
    var d = dados[aba], conta = contaDoPapel(aba === 'pro' ? 'trabalho' : 'pessoal');
    if (!d || !d.proxima || d.carregandoMais || !conta) return;
    d.carregandoMais = true; redesenhar();
    try {
      var r = await comTempo(lerEmails(conta, d.proxima), TEMPO_EMAIL);
      d.fontes.email = d.fontes.email.concat(r.itens); d.proxima = r.proxima; juntar(d);
    } catch (e) {
      d.falhas.push({ onde: 'email', conta: conta.id, motivo: String((e && e.message) || 'erro') });
    }
    d.carregandoMais = false; redesenhar();
  }

  function ajustarContagem(d, item, delta) {
    if (!d || item.canal !== 'email') return;
    d.naoLidos = d.naoLidos || {};
    ['email', item.origem].forEach(function (k) { if (k) d.naoLidos[k] = Math.max(0, (Number(d.naoLidos[k]) || 0) + delta); });
  }
  async function marcarEmailLido(item) {
    var r = await _gFetch('https://gmail.googleapis.com/gmail/v1/users/me/threads/' + encodeURIComponent(item.threadId) + '/modify',
      { method: 'POST', body: { removeLabelIds: ['UNREAD'] }, conta: item.conta });
    if (!r.ok) {
      var dd = null; try { dd = await r.json(); } catch (e) {}
      var msg = (dd && dd.error && dd.error.message) || ('Erro ' + r.status);
      var e2 = new Error(msg);
      if (r.status === 403 && /insufficient|scope|permission/i.test(msg)) e2.code = 'GOOGLE_SCOPE';
      throw e2;
    }
  }
  async function marcarLido(aba, item) {
    if (!item || !item.naoLido || item.marcando) return;
    var api = window.bekaWhatsApp;
    if (item.canal === 'whatsapp' && (!api || typeof api.marcarLida !== 'function')) return;
    if (item.canal === 'email' && typeof _gFetch !== 'function') return;
    var d = dados[aba], antes = item.naoLidas;
    item.marcando = true; item.erroLido = '';
    item.naoLido = false; item.naoLidas = 0;
    lidosAgora[item.id] = item.quando || 1;
    ajustarContagem(d, item, -1);
    redesenhar();
    try {
      if (item.canal === 'whatsapp') await comTempo(api.marcarLida(item.conta, item.chatId), TEMPO_WHATS);
      else await comTempo(marcarEmailLido(item), TEMPO_EMAIL);
    } catch (e) {
      delete lidosAgora[item.id];
      item.naoLido = true; item.naoLidas = antes;
      ajustarContagem(d, item, +1);
      item.erroLido = e && e.code === 'GOOGLE_SCOPE'
        ? 'Não consegui marcar como lido: reconecte a conta Google em Configurações para dar a permissão.'
        : 'Não consegui marcar como lida agora' + (e && e.message && !/tempo/.test(e.message) ? ' (' + String(e.message).replace(/^Error invoking remote method '[^']*': (Error: )?/, '').slice(0, 80) + ')' : '') + '.';
    }
    item.marcando = false;
    redesenhar();
  }

  var marcandoTudo = false;
  function podeMarcarTudo(aba) {
    if (marcandoTudo) return false;
    return todos(dados[aba]).some(function (i) { return i.naoLido && i.canal !== 'whatsapp'; });
  }
  async function marcarTudo(aba) {
    if (!podeMarcarTudo(aba)) return;
    var lista = todos(dados[aba]).filter(function (i) { return i.naoLido; });
    var avisos = lista.filter(function (i) { return i.canal === 'notificacao'; });
    var emails = lista.filter(function (i) { return i.canal === 'email'; });
    if (emails.length &&
        !(await bekaConfirmar('Marcar como lido' + (emails.length === 1 ? ' 1 e-mail' : 's ' + emails.length + ' e-mails') + ' no Gmail?\n\nSó os que estão carregados na lista.' +
          (avisos.length ? ' As notificações são marcadas aqui na Beka de qualquer jeito.' : ''), { ok: 'Marcar como lido' }))) emails = [];
    if (!avisos.length && !emails.length) return;
    avisos.forEach(function (i) { notifVistas[i.notifId] = true; });
    marcandoTudo = true;
    redesenhar();
    for (var k = 0; k < emails.length; k++) await marcarLido(aba, emails[k]);
    marcandoTudo = false;
    redesenhar();
  }

  async function enviarWhats(item) {
    var api = window.bekaWhatsApp, texto = String(item.resposta || '').trim();
    if (!texto || item.enviando || !api || typeof api.enviar !== 'function') return;
    if (texto.length > 4000) { item.erroEnvio = 'A mensagem passou de 4.000 caracteres: encurte um pouco.'; redesenhar(); return; }
    item.enviando = true; item.erroEnvio = '';
    redesenhar();
    try {
      await comTempo(api.enviar(item.conta, item.chatId, texto), TEMPO_WHATS);
      var t = agora();
      item.mensagens = (item.mensagens || []).concat([{ id: '', deMim: true, texto: texto, quando: t }]);
      item.resposta = ''; item.rascunho = '';
      item.preview = texto; item.quando = t; item.esperando = false; item.naoLido = false; item.naoLidas = 0;
      item.info = 'Você respondeu por último. Nada pendente aqui.';
      lidosAgora[item.id] = t;
      lembrar(item);
    } catch (e) {
      item.erroEnvio = /tempo/.test((e && e.message) || '')
        ? 'O WhatsApp demorou para responder. Confira na conversa se a mensagem saiu antes de enviar de novo.'
        : 'Não consegui enviar: ' + String((e && e.message) || 'erro').replace(/^Error invoking remote method '[^']*': (Error: )?/, '').slice(0, 100) + '.';
    }
    item.enviando = false;
    redesenhar();
  }

  var fotoAberta = null;
  async function abrirFoto(item, m) {
    var api = window.bekaWhatsApp;
    if (!m.id || !api || typeof api.imagem !== 'function') { if (m.mini) { fotoAberta = { url: m.mini }; redesenhar(); } return; }
    fotoAberta = { url: m.mini || '', carregando: true };
    redesenhar();
    try {
      var url = await comTempo(api.imagem(item.conta, m.id), 30000);
      if (fotoAberta && typeof url === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)) fotoAberta = { url: url };
      else if (fotoAberta) fotoAberta = { url: m.mini || '', erro: 'Não consegui baixar a foto inteira; mostrando a miniatura.' };
    } catch (e) {
      if (fotoAberta) fotoAberta = { url: m.mini || '', erro: 'Não consegui baixar a foto inteira (' + String((e && e.message) || 'erro').replace(/^Error invoking remote method '[^']*': (Error: )?/, '').slice(0, 80) + ').' };
    }
    redesenhar();
  }
  function fecharFoto() { fotoAberta = null; redesenhar(); }
  function desenharFoto() {
    var fundo = h('div', 'cm-foto-tela');
    fundo.setAttribute('role', 'dialog');
    fundo.setAttribute('aria-label', 'Foto');
    fundo.tabIndex = -1;
    if (fotoAberta.url) { var img = h('img', 'cm-foto-grande'); img.src = fotoAberta.url; img.alt = 'Foto da conversa'; fundo.appendChild(img); }
    if (fotoAberta.carregando) fundo.appendChild(h('div', 'cm-foto-aviso', 'Baixando a foto…'));
    if (fotoAberta.erro) fundo.appendChild(h('div', 'cm-foto-aviso', fotoAberta.erro));
    var x = botao('cm-btn cm-btn-mini cm-foto-fechar', 'Fechar', 'Fechar a foto (Esc)');
    x.addEventListener('click', function (ev) { ev.stopPropagation(); fecharFoto(); });
    fundo.appendChild(x);
    fundo.addEventListener('click', function (ev) { if (ev.target === fundo) fecharFoto(); });
    fundo.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fecharFoto(); });
    return fundo;
  }

  async function pedirRascunho(item) {
    if (item.rascunhoCarregando) return;
    if (typeof _bekaClienteAPI !== 'function') { item.erroRascunho = 'A Beka não está pronta pra escrever agora.'; redesenhar(); return; }
    item.rascunhoCarregando = true; item.erroRascunho = '';
    redesenhar();
    var msgs = (item.mensagens && item.mensagens.length ? item.mensagens : [{ deMim: false, texto: item.preview }]).slice(-6).map(function (m) {
      return (m.deMim ? 'Você' : item.quem) + ': ' + String(m.texto).slice(0, 600);
    }).join('\n');
    var sys = 'Você é a Beka, assistente da usuária. Escreva um rascunho curto de resposta que a própria usuária vai enviar, ' +
      'em português do Brasil, na primeira pessoa do singular ("eu"), educado e direto, no tom do canal (' + item.canalNome + '). ' +
      'Não invente fatos, valores, datas nem compromissos: onde faltar uma informação, escreva [entre colchetes]. ' +
      'Responda só com o texto da mensagem, sem explicação e sem assinatura.';
    try {
      var data = await _bekaClienteAPI().messages.create({
        model: 'claude-haiku-5-5',
        max_tokens: 1500,
        output_config: { effort: 'low' },
        system: sys,
        messages: [{ role: 'user', content: (item.assunto ? 'Assunto: ' + item.assunto + '\n' : '') + 'Conversa (mais recente por último):\n' + msgs }]
      }, { funcao: 'comunicacao' });
      if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(data, 'comunicacao', 'claude-haiku-5-5');
      var texto = ((data && data.content) || []).filter(function (b) { return b && b.type === 'text'; })
        .map(function (b) { return b.text; }).join('\n').trim();
      if (!texto) throw new Error('vazio');
      item.rascunho = texto;
      item.resposta = texto;
      lembrar(item);
    } catch (e) {
      item.erroRascunho = 'Não consegui escrever o rascunho agora. Tenta de novo daqui a pouco.';
    }
    item.rascunhoCarregando = false;
    redesenhar();
  }

  function urlGmail(contaEmail, threadId) {
    var base = contaEmail
      ? 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(contaEmail)
      : 'https://mail.google.com/mail/u/0/';
    return base + '#inbox/' + encodeURIComponent(threadId || '');
  }
  function abrirLink(url) {
    if (typeof _openInPreferredBrowser === 'function') _openInPreferredBrowser(url);
  }

  function abaAtual() {
    if (ui.aba) return ui.aba;
    var a = '';
    try { a = localStorage.getItem('bk_com_aba') || ''; } catch (e) {}
    ui.aba = a === 'pro' ? 'pro' : 'pes';
    return ui.aba;
  }
  function trocarAba(a) {
    ui.aba = a === 'pro' ? 'pro' : 'pes';
    ui.verTudo = false;
    try { localStorage.setItem('bk_com_aba', ui.aba); } catch (e) {}
    redesenhar();
    carregar(ui.aba, false);
  }

  function itemSelecionado(aba, lista) {
    var id = ui.sel[aba];
    return lista.find(function (i) { return i.id === id && i.canal !== 'notificacao'; }) || null;
  }
  function fecharConversa(aba) {
    if (!ui.sel[aba]) return;
    ui.sel[aba] = null; ui.verTudo = false;
    redesenhar();
  }

  var ATUALIZAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12A9 9 0 0 1 18.5 5.8L21 8"/><path d="M21 3v5h-5"/><path d="M3 21v-5h5"/></svg>';

  var PERFIS = [['pes', 'Pessoal', 'PE'], ['pro', 'Profissional', 'PR']];
  function chaveFoto(aba) { return 'bk_com_foto_' + aba; }
  function fotoDoPerfil(aba) {
    var f = '';
    try { f = localStorage.getItem(chaveFoto(aba)) || ''; } catch (e) {}
    if (f) return f;
    var c = contaDoPapel(contaDaAba(aba));
    return c && c.foto ? c.foto : '';
  }
  function trocarFoto(aba) {
    if (typeof _pickPhoto !== 'function') return;
    _pickPhoto(function (url) { try { localStorage.setItem(chaveFoto(aba), url); } catch (e) {} redesenhar(); });
  }

  var BUSCA_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  function desenharCabecalho(aba, d) {
    var hd = h('header', 'cm-topo sp-widget');
    var perfil = PERFIS.filter(function (p) { return p[0] === aba; })[0];
    var esq = h('div', 'cm-esq');
    var foto = botao('in-avatar cm-foto', '', 'Trocar a foto do perfil ' + perfil[1]);
    var url = fotoDoPerfil(aba);
    if (url) { var im = h('img'); im.src = url; im.alt = ''; foto.appendChild(im); } else foto.appendChild(document.createTextNode(perfil[2]));
    foto.addEventListener('click', function () { trocarFoto(aba); });
    esq.appendChild(foto);
    var id = h('div', 'cm-id');
    id.innerHTML = BekaMenuLateral.cabecalho('social');
    var pick = h('div', 'pj-pick');
    var drop = botao('pj-pdrop cm-perfil', '', 'Trocar de perfil');
    drop.setAttribute('aria-haspopup', 'menu'); drop.setAttribute('aria-expanded', 'false');
    drop.appendChild(h('span', '', perfil[1]));
    drop.insertAdjacentHTML('beforeend', '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>');
    var menu = h('div', 'pj-menu'); menu.setAttribute('role', 'menu'); menu.hidden = true;
    PERFIS.forEach(function (p) {
      var it = botao('pj-mi' + (aba === p[0] ? ' on' : ''), '');
      it.setAttribute('role', 'menuitem'); it.dataset.aba = p[0];
      it.appendChild(h('span', 'pj-mn', p[1]));
      it.addEventListener('click', function () { if (aba !== p[0]) trocarAba(p[0]); else menu.hidden = true; });
      menu.appendChild(it);
    });
    drop.addEventListener('click', function () { menu.hidden = !menu.hidden; drop.setAttribute('aria-expanded', String(!menu.hidden)); });
    pick.appendChild(drop); pick.appendChild(menu);
    id.appendChild(pick);
    esq.appendChild(id);
    hd.appendChild(esq);

    var itens = todos(d);
    var busca = h('label', 'cm-busca');
    busca.insertAdjacentHTML('afterbegin', BUSCA_SVG);
    var campo = h('input', 'cm-busca-txt');
    campo.type = 'search'; campo.placeholder = 'Buscar nas mensagens e notificações'; campo.value = ui.busca;
    campo.setAttribute('aria-label', 'Buscar nas mensagens e notificações');
    campo.addEventListener('input', function () { ui.busca = campo.value; ui.verTudo = false; redesenhar(); });
    campo.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && campo.value) { campo.value = ''; ui.busca = ''; redesenhar(); } });
    busca.appendChild(campo);
    hd.appendChild(busca);

    var acoes = h('div', 'cm-topo-acoes');
    var total = totalNaoLidas(d);
    var frase = h('div', 'cm-frase' + (total ? ' tem-novas' : ''));
    frase.setAttribute('aria-live', 'polite');
    var sino = h('span', 'cm-sino');
    sino.appendChild(icone('outros', 18));
    if (total) sino.appendChild(h('span', 'cm-sino-n', total > 99 ? '99+' : total));
    sino.setAttribute('aria-label', total ? total + (total === 1 ? ' não lida no total' : ' não lidas no total') : 'nada não lido');
    sino.title = sino.getAttribute('aria-label');
    frase.appendChild(sino);
    frase.appendChild(h('span', 'cm-frase-txt', d && d.carregando && !itens.length ? 'Lendo suas mensagens…' : fraseDoDia(itens)));
    acoes.appendChild(frase);
    var pode = podeMarcarTudo(aba);
    var todosBtn = botao('cm-btn cm-btn-mini cm-marcar-tudo', marcandoTudo ? 'Marcando…' : 'Marcar tudo como lido',
      pode ? 'Marca como lido o que o resumo conta: as notificações (só aqui na Beka) e os e-mails carregados (pergunta antes). O WhatsApp fica de fora: cada conversa é marcada quando você abre, porque marcar várias de uma vez pode bloquear o número.'
        : 'Nada para marcar (o WhatsApp é marcado abrindo cada conversa)');
    todosBtn.disabled = !pode;
    todosBtn.addEventListener('click', function () { marcarTudo(aba); });
    acoes.appendChild(todosBtn);
    var at = botao('cm-atualizar' + (d && d.carregando ? ' is-girando' : ''), '', d && d.carregando ? 'Atualizando…' : 'Atualizar: ler de novo o Gmail, o WhatsApp e as notificações');
    at.setAttribute('aria-label', at.title);
    at.innerHTML = ATUALIZAR_SVG;
    at.disabled = !!(d && d.carregando);
    at.addEventListener('click', function () { notifLido = false; ouvirNotificacoes(); carregar(abaAtual(), true); });
    acoes.appendChild(at);
    hd.appendChild(acoes);
    return hd;
  }

  function conectado(fonte, aba) {
    if (fonte === 'whatsapp') return waEstado[contaDaAba(aba)].status === 'conectado';
    if (fonte === 'gmail') { var c = contaDoPapel(contaDaAba(aba)); return !!(c && c.valida !== false); }
    return notifStatus === 'Allowed' || notifs.length > 0;
  }

  function desenharFontes(aba, d) {
    var nav = h('nav', 'cm-fontes sp-widget');
    nav.setAttribute('aria-label', 'Escolher de onde ver');
    var n = naoLidas(d);
    FONTES.forEach(function (f) {
      var on = ui.fonte === f.id && !ui.busca, ok = conectado(f.id, aba), qtd = n[f.id] || 0;
      var b = botao('cm-fonte cm-fonte-' + f.id + (on ? ' is-on' : '') + (ok ? '' : ' is-apagada') + (qtd ? ' tem-novas' : ''));
      b.dataset.fonte = f.id;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', f.nome + (qtd ? ', ' + qtd + (qtd === 1 ? ' não lida' : ' não lidas') : ''));
      b.title = f.nome + (qtd ? ' · ' + qtd + (qtd === 1 ? ' não lida' : ' não lidas') : '') + (ok ? '' : f.id === 'whatsapp' ? ' · não conectado' : f.id === 'gmail' ? ' · sem conta Google' : ' · sem notificações do Windows');
      var ic = h('span', 'cm-fonte-ico'); ic.appendChild(icone(f.ico, 22));
      if (qtd) ic.appendChild(h('span', 'cm-fonte-n', qtd > 99 ? '99+' : qtd));
      b.appendChild(ic);
      b.appendChild(h('span', 'cm-fonte-nome', f.nome));
      b.addEventListener('click', function () { ui.fonte = f.id; ui.busca = ''; ui.sel[aba] = null; ui.verTudo = false; redesenhar(); });
      nav.appendChild(b);
    });
    return nav;
  }

  function desenharFalhas(aba, d) {
    var box = h('div', 'cm-falhas');
    (d ? d.falhas : []).forEach(function (f) {
      var t = f.onde === 'sem_conta'
        ? (aba === 'pro' ? 'Nenhuma conta Google de trabalho conectada. Conecte em Configurações → Conexões.' : 'Nenhuma conta Google pessoal conectada. Conecte em Configurações → Conexões.')
        : f.onde === 'whatsapp'
          ? (/sem_whatsapp/.test(f.motivo) ? 'WhatsApp indisponível neste app.' : /tempo/.test(f.motivo) ? 'O WhatsApp demorou demais para responder.' : 'Não consegui ler as conversas do WhatsApp agora (' + String(f.motivo).replace(/^Error invoking remote method '[^']*': (Error: )?/, '').slice(0, 100) + '). Toque em Atualizar.')
          : /tempo/.test(f.motivo) ? 'O Gmail demorou demais para responder. Toque em Atualizar.'
          : 'Não consegui ler o e-mail agora (' + String(f.motivo).slice(0, 80) + ').';
      box.appendChild(h('div', 'cm-falha', t));
    });
    return box;
  }

  function linhaConversa(aba, item, sel) {
    var b = botao('cm-linha' + (sel && sel.id === item.id ? ' is-sel' : '') + (item.naoLido ? ' is-nova' : ''));
    b.setAttribute('aria-pressed', sel && sel.id === item.id ? 'true' : 'false');
    var logo = h('span', 'cm-linha-logo' + (item.origem ? ' cm-logo-' + item.origem : ''));
    logo.appendChild(icone(item.origem || item.canal, item.origem ? 18 : 16));
    b.appendChild(logo);
    var col = h('span', 'cm-linha-col');
    var topo = h('span', 'cm-linha-topo');
    topo.appendChild(h('span', 'cm-linha-quem', item.quem));
    topo.appendChild(h('span', 'cm-linha-quando', quandoTexto(item.quando)));
    col.appendChild(topo);
    if (item.canal === 'email') col.appendChild(h('span', 'cm-linha-assunto', item.assunto));
    col.appendChild(item.canal === 'whatsapp' ? hz('span', 'cm-linha-prev', textoWhats(item.preview), true) : h('span', 'cm-linha-prev', item.preview));
    b.appendChild(col);

    if (item.naoLido) {
      var n = item.canal === 'whatsapp' ? (Number(item.naoLidas) || 0) : 0;
      var bol = h('span', 'cm-bolinha' + (n ? ' tem-n' : ''), n ? (n > 99 ? '99+' : n) : '');
      bol.setAttribute('aria-label', n ? n + (n === 1 ? ' mensagem não lida' : ' mensagens não lidas') : 'não lida');
      b.appendChild(bol);
    }
    b.addEventListener('click', function () {
      ui.sel[aba] = item.id;
      ui.verTudo = false;
      redesenhar();
      if (item.canal === 'whatsapp' && !item.mensagens && !item.carregandoMsgs) carregarMensagensWhats(item);
      if (item.canal === 'email') carregarCompleto(item);
      marcarLido(aba, item);
    });
    if (item.canal === 'whatsapp') return comBotaoAbrir(b, 'Abre o WhatsApp do computador' + (numeroDoChat(item) ? ' nesta conversa' : ''), function () { abrirWhatsDoComputador(numeroDoChat(item)); });
    return b;
  }

  function comBotaoAbrir(card, dica, aoAbrir) {
    var w = h('div', 'cm-linha-wrap');
    w.appendChild(card);
    var ab = botao('cm-btn cm-btn-mini cm-abrir', 'Abrir', dica);
    ab.addEventListener('click', function (e) { e.stopPropagation(); aoAbrir(); });
    w.appendChild(ab);
    return w;
  }
  function numeroDoChat(item) {
    var m = !item.grupo && /^(\d{8,15})@c\.us$/.exec(String(item.chatId || ''));
    return m ? m[1] : '';
  }

  function abrirWhatsDoComputador(numero) {
    var api = window.bekaNotificacoes;
    if (api && typeof api.abrirWhatsApp === 'function') Promise.resolve(api.abrirWhatsApp(numero || '')).catch(function () {});
  }
  function linhaNotif(item) {
    var b = botao('cm-linha cm-linha-notif' + (item.naoLido ? ' is-nova' : '') + (notifAberta === item.notifId ? ' is-aberta' : ''));
    var f = fonteInfo(item.fonte);
    var abre = f.site && (item.navegador || !item.appId) ? 'abre o site' : item.navegador && item.site ? 'abre ' + item.site : item.appId ? 'abre o app' : '';
    b.title = 'Clique: ver esta notificação aqui na Beka';
    b.setAttribute('aria-expanded', notifAberta === item.notifId ? 'true' : 'false');
    var logo = h('span', 'cm-linha-logo cm-logo-' + item.fonte);
    logo.appendChild(icone(f.ico, 18));
    b.appendChild(logo);
    var col = h('span', 'cm-linha-col');
    var topo = h('span', 'cm-linha-topo');
    topo.appendChild(h('span', 'cm-linha-quem', item.quem));
    topo.appendChild(h('span', 'cm-linha-quando', quandoTexto(item.quando)));
    col.appendChild(topo);
    if (item.preview) col.appendChild(h('span', 'cm-linha-prev', item.preview));
    col.appendChild(h('span', 'cm-linha-app', (item.navegador ? (item.site || item.app) : item.app || 'Windows')));
    if (item.erro) col.appendChild(h('span', 'cm-falha', item.erro));
    b.appendChild(col);
    if (item.naoLido) { var bol = h('span', 'cm-bolinha'); bol.setAttribute('aria-label', 'nova'); b.appendChild(bol); }
    b.addEventListener('click', function () {
      item.erro = '';
      notifAberta = notifAberta === item.notifId ? '' : item.notifId;
      notifVistas[item.notifId] = true;
      redesenhar();
    });
    return comBotaoAbrir(b, abre ? 'Leva ao app de origem (' + abre.replace(/^abre /, '') + ')' : 'Abre o app de origem', function () { item.erro = ''; abrirNotif(item); });
  }

  function abrirConexoes() {
    if (typeof openSettings === 'function') openSettings();
    if (typeof _switchSettingsTab === 'function') _switchSettingsTab('conexoes');
  }

  function avisoDaFonte(aba) {
    var f = fonteInfo(ui.fonte);
    if (ui.busca) return null;

    if (f.id === 'whatsapp' && !conectado('whatsapp', aba)) {
      var w = h('div', 'cm-aviso-fonte cm-aviso-wa');
      w.appendChild(desenharConexaoWhats(contaDaAba(aba)));
      return w;
    }

    if (f.id === 'gmail' && !contaDoPapel(contaDaAba(aba))) {
      var g = h('div', 'cm-aviso-fonte', aba === 'pro' ? 'Nenhuma conta Google de trabalho conectada.' : 'Nenhuma conta Google pessoal conectada.');
      if (typeof openSettings === 'function') {
        var cg = botao('cm-btn cm-btn-mini cm-conectar-google', 'Conectar conta Google');
        cg.title = 'Abre Configurações → Conexões, onde fica o login do Google';
        cg.addEventListener('click', abrirConexoes);
        g.appendChild(cg);
      }
      return g;
    }

    if (f.notif && (notifFalhou || notifStatus === 'Erro' || notifStatus === 'parado')) {
      var er = h('div', 'cm-aviso-fonte cm-aviso-erro', 'Não consegui ler as notificações do ' + f.nome + ' agora (a leitura das notificações do Windows falhou). O que aparece abaixo pode estar desatualizado.');
      var rt = botao('cm-btn cm-btn-mini', 'Tentar de novo', 'Lê as notificações do Windows outra vez');
      rt.addEventListener('click', function () { notifLido = false; notifFalhou = false; ouvirNotificacoes(); redesenhar(); });
      er.appendChild(rt);
      return er;
    }
    if (f.notif && notifStatus !== 'Allowed' && !notifs.length) {
      var t = notifStatus === 'Denied' || notifStatus === 'Unspecified'
        ? 'Para o ' + f.nome + ' aparecer aqui, deixe a Beka ler as notificações no Windows: Configurações → Privacidade e segurança → Notificações → Acesso às notificações.'
        : notifStatus === 'Indisponivel' || notifStatus === 'parado' || !window.bekaNotificacoes
          ? 'As notificações do Windows não estão disponíveis neste computador agora.'
          : 'Ligando a leitura das notificações do Windows…';
      return h('div', 'cm-aviso-fonte', t);
    }
    return null;
  }

  function desenharLista(aba, d, lista, sel) {
    var box = h('section', 'sp-widget cm-lista');
    var f = fonteInfo(ui.fonte);
    box.setAttribute('aria-label', ui.busca ? 'Resultado da busca' : f.nome);
    var hd = h('div', 'cm-lista-hd');
    hd.appendChild(h('span', 'cm-lista-titulo', ui.busca ? 'Busca: “' + ui.busca.trim() + '”' : f.nome));
    if (lista.length) hd.appendChild(h('span', 'cm-lista-qtd', lista.length + (lista.length === 1 ? ' item' : ' itens')));
    box.appendChild(hd);
    var aviso = avisoDaFonte(aba);
    if (aviso) box.appendChild(aviso);
    if (!lista.length && !aviso) {
      box.appendChild(h('div', 'cm-vazio', d && d.carregando && !f.notif ? 'Carregando…'
        : ui.busca ? 'Nada encontrado com essa busca.'
        : f.notif ? 'Sem novidades do ' + f.nome + '. Li as notificações do Windows' + (notifLeituraEm ? ' às ' + new Date(notifLeituraEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '') + ' e não tem nenhuma dele na central. As novas aparecem aqui sozinhas.'
        : 'Nenhuma conversa por aqui.'));
    }
    lista.forEach(function (i) { box.appendChild(i.canal === 'notificacao' ? linhaNotif(i) : linhaConversa(aba, i, sel)); });
    if (d && d.proxima && (ui.fonte === 'gmail' || ui.busca)) {
      var mais = botao('cm-btn cm-btn-mini cm-mais-emails', d.carregandoMais ? 'Carregando…' : 'Ver mais e-mails', 'Ler a próxima página da caixa de entrada');
      mais.disabled = !!d.carregandoMais;
      mais.addEventListener('click', function () { maisEmails(aba); });
      box.appendChild(mais);
    }
    return box;
  }

  function desenharResposta(item) {
    var api = window.bekaWhatsApp, env = null;
    var podeEnviar = item.canal === 'whatsapp' && !!api && typeof api.enviar === 'function' && waEstado[item.conta] && waEstado[item.conta].status === 'conectado';
    var box = h('div', 'cm-resposta');
    var caixa = h('div', 'cm-resposta-caixa');
    var campo = h('textarea', 'cm-resposta-txt');
    campo.value = item.resposta || '';
    campo.rows = 3;
    campo.placeholder = item.rascunhoCarregando ? 'A Beka está escrevendo…' : 'Escreva sua resposta…';
    campo.setAttribute('aria-label', 'Sua resposta');
    campo.disabled = !!item.rascunhoCarregando || !!item.enviando;
    campo.addEventListener('input', function () { item.resposta = campo.value; lembrar(item); if (env && podeEnviar) env.disabled = !campo.value.trim() || !!item.enviando; });
    caixa.appendChild(campo);
    var acoes = h('div', 'cm-resposta-acoes');
    if (item.canal === 'email') {
      var gm = botao('cm-btn cm-btn-mini', 'Abrir no Gmail', 'Abre a conversa no Gmail; cole a resposta lá');
      gm.addEventListener('click', function () { abrirLink(urlGmail(item.contaEmail, item.threadId)); });
      acoes.appendChild(gm);
    }
    var ger = botao('cm-btn cm-btn-mini cm-gerar', item.rascunhoCarregando ? 'Gerando…' : 'Gerar resposta',
      'A Beka escreve um rascunho aqui no campo, para você editar (nada é enviado)');
    ger.disabled = !!item.rascunhoCarregando;
    ger.addEventListener('click', function () { pedirRascunho(item); });
    acoes.appendChild(ger);
    if (podeEnviar) {
      env = botao('cm-btn cm-btn-mini cm-enviar', item.enviando ? 'Enviando…' : 'Enviar', 'Envia o que está no campo para ' + item.quem + ' pelo ' + nomeConta(item.conta));
      env.disabled = !String(item.resposta || '').trim() || !!item.enviando || !!item.rascunhoCarregando;
      env.addEventListener('click', function () { item.resposta = campo.value; enviarWhats(item); });
    } else {

      env = botao('cm-btn cm-btn-mini cm-enviar', item.canal === 'whatsapp' ? 'Enviar' : 'Enviar · em breve',
        item.canal === 'whatsapp' ? 'Conecte o ' + nomeConta(item.conta) + ' para enviar' : 'Enviar e-mail pela Beka ainda não existe: responda pelo Gmail');
      env.disabled = true;
      env.setAttribute('aria-disabled', 'true');
    }
    acoes.appendChild(env);
    caixa.appendChild(acoes);
    box.appendChild(caixa);
    if (item.erroRascunho) box.appendChild(h('div', 'cm-falha', item.erroRascunho));
    if (item.erroEnvio) box.appendChild(h('div', 'cm-falha', item.erroEnvio));
    return box;
  }

  function desenharConversa(aba, d, item) {
    var box = h('section', 'sp-widget cm-conversa');
    box.setAttribute('aria-label', 'Conversa aberta');
    if (!item) {
      box.appendChild(h('div', 'cm-vazio cm-vazio-grande', d && d.carregando ? 'Carregando conversas…' : 'Nenhuma conversa por aqui.'));
      return box;
    }
    var hd = h('div', 'cm-conv-hd');
    var logo = h('span', 'cm-linha-logo' + (item.origem ? ' cm-logo-' + item.origem : ''));
    logo.appendChild(icone(item.origem || item.canal, item.origem ? 18 : 16));
    hd.appendChild(logo);
    var nome = h('div', 'cm-conv-nomes');
    nome.appendChild(h('div', 'cm-conv-quem', item.quem));
    nome.appendChild(h('div', 'cm-conv-via', item.canal === 'email'
      ? 'via ' + (aba === 'pro' ? 'e-mail profissional' : 'e-mail pessoal') + ' · ' + item.assunto
      : 'via ' + nomeConta(item.conta) + (item.grupo ? ' · grupo' : '')));
    hd.appendChild(nome);
    var fechar = botao('cm-conv-fechar', '', 'Fechar a conversa e voltar pra lista (Esc)');
    fechar.setAttribute('aria-label', 'Fechar a conversa');
    fechar.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    fechar.addEventListener('click', function () { fecharConversa(aba); });
    hd.appendChild(fechar);
    box.appendChild(hd);

    if (item.erroLido) box.appendChild(h('div', 'cm-falha', item.erroLido));
    var corpo = h('div', 'cm-conv-msgs');
    if (item.carregandoMsgs) corpo.appendChild(h('div', 'cm-vazio', 'Lendo a conversa…'));
    else if (item.erroMsgs) corpo.appendChild(h('div', 'cm-falha', item.erroMsgs));
    var msgs = item.mensagens || [];
    if (!item.carregandoMsgs && !msgs.length && !item.erroMsgs) {
      msgs = [{ deMim: false, texto: item.preview, quando: item.quando }];
    }
    var escondidas = ui.verTudo ? 0 : Math.max(0, msgs.length - MOSTRAR);
    if (msgs.length > MOSTRAR) {
      var mais = botao('cm-btn cm-btn-mini cm-ver-mais', ui.verTudo ? 'Mostrar só as últimas' : 'Ver mais (' + escondidas + ' mensagens antes)');
      mais.addEventListener('click', function () { ui.verTudo = !ui.verTudo; redesenhar(); });
      corpo.appendChild(mais);
    }
    msgs.slice(escondidas).forEach(function (m) {
      var bal = h('div', 'cm-bal' + (m.deMim ? ' is-meu' : '') + (m.foto ? ' tem-foto' : '') + (item.canal === 'email' ? ' cm-bal-email' : ''));
      if (item.canal === 'email' && m.quem && !m.deMim) bal.appendChild(h('div', 'cm-bal-de', m.quem + (m.endereco ? ' <' + m.endereco + '>' : '')));
      if (m.foto) {
        var fb = botao('cm-bal-fotobtn', m.mini ? '' : 'Ver foto', 'Abrir a foto');
        if (m.mini) { var im = h('img', 'cm-bal-foto'); im.src = m.mini; im.alt = 'Foto'; fb.appendChild(im); }
        fb.addEventListener('click', function () { abrirFoto(item, m); });
        bal.appendChild(fb);
      }
      if (m.texto) bal.appendChild(hz('div', 'cm-bal-txt', item.canal === 'whatsapp' ? textoWhats(m.texto) : m.texto, item.canal === 'whatsapp'));
      bal.appendChild(h('div', 'cm-bal-hora', (m.deMim ? 'Você · ' : '') + horaTexto(m.quando)));
      corpo.appendChild(bal);
    });
    box.appendChild(corpo);
    box.appendChild(desenharResposta(item));
    return box;
  }

  function desenhar() {
    if (!raiz) return;
    var aba = abaAtual();
    var d = dados[aba];
    var lista = ui.busca ? buscar(todos(d), ui.busca) : filtrar(todos(d), ui.fonte);
    var sel = itemSelecionado(aba, lista);
    var comConversa = !!sel;

    var rolLista = raiz.querySelector('.cm-lista'), rolConv = raiz.querySelector('.cm-conv-msgs');
    var y1 = rolLista ? rolLista.scrollTop : 0, y2 = rolConv ? rolConv.scrollTop : null;
    var ativo = document.activeElement, cl = ativo && ativo.classList;
    var foco = cl && raiz.contains(ativo) ? (cl.contains('cm-resposta-txt') ? '.cm-resposta-txt' : cl.contains('cm-busca-txt') ? '.cm-busca-txt' : '') : '';
    var cursor = foco ? ativo.selectionStart : 0;
    raiz.textContent = '';
    raiz.dataset.aba = aba;
    raiz.dataset.fonte = ui.busca ? 'busca' : ui.fonte;
    raiz.appendChild(desenharCabecalho(aba, d));
    raiz.appendChild(desenharFalhas(aba, d));
    var grade = h('div', 'cm-grade so-lista');
    grade.appendChild(desenharFontes(aba, d));
    var app = h('div', 'cm-app');
    app.appendChild(desenharLista(aba, d, lista, sel));
    grade.appendChild(app);
    raiz.appendChild(grade);

    if (comConversa) {
      var fundo = h('div', 'cm-chat-tela');
      fundo.setAttribute('role', 'dialog');
      fundo.setAttribute('aria-modal', 'true');
      fundo.setAttribute('aria-label', 'Conversa com ' + sel.quem);
      fundo.appendChild(desenharConversa(aba, d, sel));
      fundo.addEventListener('click', function (ev) { if (ev.target === fundo) fecharConversa(aba); });
      raiz.appendChild(fundo);
      raiz.classList.add('com-chat');
    } else raiz.classList.remove('com-chat');
    if (fotoAberta) { var ft = desenharFoto(); raiz.appendChild(ft); try { ft.focus(); } catch (e) {} }
    var nl = raiz.querySelector('.cm-lista'), nc = raiz.querySelector('.cm-conv-msgs');
    if (nl) nl.scrollTop = y1;
    if (nc) nc.scrollTop = y2 == null ? (sel && sel.canal === 'email' ? 0 : nc.scrollHeight) : y2;
    if (foco) {
      var novo = raiz.querySelector(foco);
      if (novo && !novo.disabled) { novo.focus(); try { novo.setSelectionRange(cursor, cursor); } catch (e) {} }
    }

    if (sel && sel.canal === 'whatsapp' && !sel.mensagens && !sel.carregandoMsgs && !sel.erroMsgs) carregarMensagensWhats(sel);
  }

  var _pendente = false;

  var _conexoesEl = null;
  function desenharConexoes() {
    if (!_conexoesEl || !_conexoesEl.isConnected) return;
    _conexoesEl.textContent = '';
    ['pessoal', 'trabalho'].forEach(function (c) { _conexoesEl.appendChild(desenharConexaoWhats(c)); });
  }
  function montarConexoes(el) {
    if (!el) return;
    _conexoesEl = el;
    ouvirWa();
    desenharConexoes();
    lerEstadoWa().then(desenharConexoes);
  }
  function redesenhar() {
    desenharConexoes();
    if (!raiz || !raiz.isConnected) return;
    if (_pendente) return;
    _pendente = true;
    var fn = function () { _pendente = false; desenhar(); };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn); else setTimeout(fn, 0);
  }

  function montar(area) {
    if (!area) return;
    raiz = h('div', 'cm-tela');
    raiz.id = 'cmTela';

    raiz.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || fotoAberta || (ev.target && ev.target.classList && ev.target.classList.contains('cm-busca-txt'))) return;
      fecharConversa(abaAtual());
    });
    area.appendChild(raiz);
    ouvirWa();
    ouvirNotificacoes();
    lerEstadoWa().then(function () { redesenhar(); });
    desenhar();
    carregar(abaAtual(), false);
  }

  return {
    montar: montar, montarConexoes: montarConexoes,
    atualizar: function () { return carregar(abaAtual(), true); },
    aba: function (a) { if (a) trocarAba(a); return abaAtual(); },
    mostrarEmail: abrirNaTela, abrirLista: abrirLista,

    fontes: function () { return FONTES.map(function (f) { return { id: f.id, nome: f.nome, ico: f.ico }; }); },
    lerFonte: lerFonte, abrirItem: abrirItem, icone: icone,
    fonteDaNotificacao: fonteDaNotif,

    mostrarNotificacao: function (n) {
      var it = n && itemDaNotif(n);
      var fonte = it ? it.fonte : (n && /whatsapp/i.test(String(n.app || '') + ' ' + String(n.appId || '')) ? 'whatsapp' : '');
      if (!fonte) return false;
      if (it) { guardarNotif(n); notifVistas[n.id] = true; notifAberta = n.id; }
      ui.fonte = fonte; ui.busca = '';
      redesenhar();
      return true;
    },
    abrirNotificacao: function (n) {
      var it = itemDaNotif(n);
      if (it) { guardarNotif(n); abrirNotif(it); return true; }
      var api = window.bekaNotificacoes;
      if (n && n.appId && api && typeof api.abrirApp === 'function') { api.abrirApp(String(n.appId)); return true; }
      return false;
    },

    resumo: function (aba) { var d = dados[aba || abaAtual()]; return resumo(d ? d.itens : []); },
    fonte: function (f) { if (f && FONTES.some(function (x) { return x.id === f; })) { ui.fonte = f; ui.busca = ''; redesenhar(); } return ui.fonte; },
    _: { itemDoEmail: itemDoEmail, itemDoWhats: itemDoWhats, filtrar: filtrar, naoLidas: naoLidas, origemDe: origemDe,
         fonteDaNotif: fonteDaNotif, itemDaNotif: itemDaNotif, fraseDoDia: fraseDoDia, buscar: buscar,
         resumo: resumo, decodificar: decodificar, quandoTexto: quandoTexto, contaDoPapel: contaDoPapel, comTempo: comTempo,
         dados: function () { return dados; },
         marcarLido: marcarLido, carregarCompleto: carregarCompleto, enviarWhats: enviarWhats, msgDoWhats: msgDoWhats,
         limpar: function () { dados = { pro: null, pes: null }; lembrados = {}; lidosAgora = {}; fotoAberta = null; notifs = []; notifVistas = {}; notifStatus = 'desligado'; notifOuvindo = false; notifLido = false; notifLeituraEm = 0; notifFalhou = false; notifAberta = ''; marcandoTudo = false; ui = { aba: null, sel: { pro: null, pes: null }, fonte: 'gmail', busca: '', verTudo: false }; } }
  };
})();

if (typeof window !== 'undefined') window.bekaComunicacaoAoAbrir = function () {
  var el = document.getElementById('comunicacaoConexoes');
  if (el) BekaComunicacao.montarConexoes(el);
};

if (typeof module !== 'undefined' && module.exports) module.exports = BekaComunicacao;
