

var _bekaLastEmailOverview = null;
var _bekaLastEmailSummary = null;
var _emailModalSelectedGroups = {};

(function () {
  'use strict';

  function h(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined && texto !== null) e.textContent = String(texto);
    return e;
  }
  function botao(cls, texto, titulo) {
    var b = h('button', cls, texto);
    b.type = 'button';
    if (titulo) b.title = titulo;
    return b;
  }
  function corSegura(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#64748b'; }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  function contas() { return typeof googleContas === 'function' ? googleContas() : []; }
  function conta(id) { return contas().find(function (c) { return c.id === id; }) || null; }
  function variasContas() { return contas().length > 1; }

  function filtro() {
    var f = '';
    try { f = localStorage.getItem('ap_email_filtro') || 'todas'; } catch (e) {}
    if (f !== 'todas' && !conta(f)) f = 'todas';
    return variasContas() ? f : 'todas';
  }
  function passa(idConta) { var f = filtro(); return f === 'todas' || f === idConta; }
  function mudarFiltro(f) {
    try { localStorage.setItem('ap_email_filtro', f); } catch (e) {}
    renderCard();
    var ov = document.getElementById('emailModalOv');
    if (ov && ov.style.display === 'flex') renderModal();
  }

  function etiqueta(idConta) {
    if (!variasContas()) return null;
    var c = conta(idConta);
    var t = h('span', 'em-tag', c ? c.apelido : 'conta removida');
    t.style.setProperty('--em-cor', corSegura(c && c.cor));
    return t;
  }

  function urlGmail(e) {
    var c = conta(e.conta);
    var base = c && c.email
      ? 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(c.email)
      : 'https://mail.google.com/mail/u/0/';
    return base + '#inbox/' + encodeURIComponent(e.threadId || e.id || '');
  }
  function abrir(e) {
    if (typeof _openInPreferredBrowser === 'function') _openInPreferredBrowser(urlGmail(e));
  }

  function chips(onde) {
    if (!variasContas()) return null;
    var f = filtro();
    var box = h('div', 'em-filtro');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Mostrar e-mails de');
    function chip(valor, texto, cor) {
      var b = botao('em-chip' + (f === valor ? ' is-on' : ''), '');
      b.setAttribute('aria-pressed', f === valor ? 'true' : 'false');
      if (cor) {
        var bola = h('span', 'em-chip-bola');
        bola.style.background = corSegura(cor);
        b.appendChild(bola);
      }
      b.appendChild(document.createTextNode(texto));
      b.addEventListener('click', function (ev) { ev.stopPropagation(); mudarFiltro(valor); });
      box.appendChild(b);
    }
    chip('todas', 'Todas');
    contas().forEach(function (c) { chip(c.id, c.apelido, c.cor); });
    box.dataset.onde = onde;
    return box;
  }

  function avisosFalha(summary, cls) {
    var frag = document.createDocumentFragment();
    (summary.falhas || []).forEach(function (f) {
      if (!passa(f.conta)) return;
      var c = conta(f.conta);
      var linha = h('div', cls);

      var auth = f.code === 'GOOGLE_AUTH' ||
        /credenc|login|auth|access_denied|cancelado|conta_diferente|sem_login|timeout|interaction_required/i.test(f.motivo || '');
      linha.appendChild(h('span', '', '⚠️ ' + (c ? c.apelido : 'Conta') + ': ' +
        (auth ? 'precisa entrar de novo na conta.' : 'não deu para ler agora (' + (f.motivo || 'erro') + ').')));
      var b = botao('em-link', auth ? 'Entrar de novo' : 'Tentar de novo');
      b.addEventListener('click', async function (ev) {
        ev.stopPropagation();
        b.disabled = true;
        try { if (auth && window.bekaGoogleAPI) await window.bekaGoogleAPI.entrar(f.conta); } catch (e) {}
        _loadEmailSnippet(true);
      });
      linha.appendChild(b);
      frag.appendChild(linha);
    });
    return frag;
  }

  window.bekaMontarEmailSocial = function (area) {
    if (!area) return;
    var card = h('div', 'sp-widget sp-widget-click');
    card.id = 'homeEmailCard';
    card.title = 'Ver todos os e-mails';
    var hd = h('div', 'sp-widget-hd', '✉️ E-mail · Prioridade');
    var ref = botao('em-refresh', '↻', 'Atualizar e-mails');
    ref.id = 'homeEmailRefresh';
    ref.setAttribute('aria-label', 'Atualizar e-mails');
    hd.appendChild(ref);
    var corpo = h('div', 'em-snippet');
    corpo.id = 'spEmailSnippet';
    corpo.appendChild(h('div', 'sp-empty-sm', 'Carregando e-mails...'));
    card.appendChild(hd); card.appendChild(corpo);
    area.appendChild(card);
    _loadEmailSnippet();
  };

  function listaContas() {
    var box = h('div', 'em-contas');
    contas().forEach(function (c) {
      var linha = h('div', 'em-visao-linha');
      var tag = h('span', 'em-tag', c.apelido);
      tag.style.setProperty('--em-cor', corSegura(c.cor));
      linha.appendChild(tag);
      var o = (_bekaLastEmailOverview || []).find(function (x) { return x.conta === c.id; });
      linha.appendChild(document.createTextNode((c.email || '') + (o ? ' · ' + o.naoLidos.toLocaleString('pt-BR') + ' não lidos' : '')));
      box.appendChild(linha);
    });
    return box;
  }

  function ligarCard() {
    var card = document.getElementById('homeEmailCard');
    if (card && !card.dataset.ligado) {
      card.dataset.ligado = '1';
      card.addEventListener('click', function (ev) {
        if (typeof _wCardClick === 'function') _wCardClick(ev, card, openEmailModal);
        else openEmailModal();
      });
    }
    var ref = document.getElementById('homeEmailRefresh');
    if (ref && !ref.dataset.ligado) {
      ref.dataset.ligado = '1';
      ref.addEventListener('click', function (ev) { ev.stopPropagation(); _loadEmailSnippet(true); });
    }
  }

  function vazio(el, texto) {
    if (!el) return;
    el.textContent = '';
    el.appendChild(h('div', 'sp-empty-sm', texto));
  }

  function renderCard() {
    var el = document.getElementById('spEmailSnippet');
    var summary = _bekaLastEmailSummary;
    if (!el || !summary) return;
    el.textContent = '';
    el.appendChild(listaContas());

    var ch = chips('card');
    if (ch) el.appendChild(ch);
    el.appendChild(avisosFalha(summary, 'em-falha'));

    var atencao = (summary.atencao || []).filter(function (a) {
      var e = summary.emails[a.indice];
      return e && passa(e.conta);
    });
    atencao.forEach(function (a) {
      var e = summary.emails[a.indice];
      var item = h('a', 'em-item');
      item.href = '#';
      item.title = 'Abrir no Gmail';
      var t = h('div', 'em-item-assunto');
      t.appendChild(h('span', '', '⚠️ '));
      t.appendChild(document.createTextNode(e.subject || '(sem assunto)'));
      var meta = h('div', 'em-item-meta');
      var tag = etiqueta(e.conta);
      if (tag) meta.appendChild(tag);
      meta.appendChild(document.createTextNode((e.from || '') + (a.motivo ? ' — ' + a.motivo : '')));
      item.appendChild(t); item.appendChild(meta);
      item.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); abrir(e); });
      el.appendChild(item);
    });

    var visiveis = summary.emails.filter(function (e) { return passa(e.conta); });
    var grupos = (summary.grupos || []).filter(function (g) { return passa(g.conta); });
    var texto = '';
    if (visiveis.length) {
      texto = '📬 ' + plural(visiveis.length, 'não lido', 'não lidos') + ' de ' + plural(grupos.length, 'remetente', 'remetentes');
    } else if (!atencao.length) {
      texto = '🎉 Nenhum e-mail não lido';
    }
    if (texto) {
      var cont = h('div', 'em-contagem' + (atencao.length ? ' em-contagem--abaixo' : ''), texto);
      el.appendChild(cont);
    }
  }

  window._loadEmailSnippet = async function (forceRefresh) {

    var el = document.getElementById('spEmailSnippet');
    ligarCard();

    if (typeof googleConectado !== 'function' || !googleConectado()) {
      vazio(el, 'Conecte sua conta Google em Configurações (⚙️) para ver e-mails reais.');
      return;
    }

    vazio(el, 'Lendo e classificando e-mails...');
    try {
      var overview = null;

      try { overview = await gmailInboxOverviewTodas(true); } catch (e) {   }
      var summary = await gmailSummarizeUnread(forceRefresh, true);
      _bekaLastEmailOverview = overview;
      _bekaLastEmailSummary = summary;
      renderCard();
    } catch (e) {
      vazio(el, 'Erro ao resumir e-mails: ' + (e && e.message ? e.message : 'desconhecido'));
    }
  };

  function renderModal() {
    var body = document.getElementById('emailModalBody');
    if (!body) return;
    var summary = _bekaLastEmailSummary;
    var overview = _bekaLastEmailOverview || [];
    _emailModalSelectedGroups = {};

    var acct = document.getElementById('emailModalAccount');
    if (acct) {
      var l = contas();
      var f = filtro();
      acct.textContent = !l.length ? 'nenhuma conta conectada'
        : f !== 'todas' ? (conta(f).apelido + (conta(f).email ? ' · ' + conta(f).email : ''))
        : l.length === 1 ? (l[0].email || l[0].apelido)
        : 'Todas as contas · ' + l.map(function (c) { return c.apelido; }).join(' + ');
    }

    body.textContent = '';
    if (!summary) { body.appendChild(h('div', 'sp-empty-sm', 'Ainda carregando os e-mails...')); return; }

    var ch = chips('modal');
    if (ch) body.appendChild(ch);
    body.appendChild(avisosFalha(summary, 'em-falha em-falha--modal'));

    var ov = overview.filter(function (o) { return passa(o.conta); });
    if (ov.length) {
      var box = h('div', 'em-visao');
      ov.forEach(function (o) {
        var linha = h('div', 'em-visao-linha');
        var tag = etiqueta(o.conta);
        if (tag) linha.appendChild(tag);
        linha.appendChild(document.createTextNode(
          o.total.toLocaleString('pt-BR') + ' e-mails na caixa · ' + o.naoLidos.toLocaleString('pt-BR') + ' não lidos'));
        box.appendChild(linha);
      });
      body.appendChild(box);
    }

    var atencao = (summary.atencao || []).filter(function (a) {
      var e = summary.emails[a.indice];
      return e && passa(e.conta);
    });
    if (atencao.length) {
      body.appendChild(h('div', 'em-titulo em-titulo--atencao', '⚠️ Precisa de atenção'));
      var lista = h('div', 'em-atencao');
      atencao.forEach(function (a) {
        var e = summary.emails[a.indice];
        var item = h('a', 'em-atencao-item');
        item.href = '#';
        item.title = 'Abrir no Gmail';
        item.appendChild(h('div', 'em-atencao-assunto', e.subject || '(sem assunto)'));
        var meta = h('div', 'em-atencao-meta');
        var tag = etiqueta(e.conta);
        if (tag) meta.appendChild(tag);
        meta.appendChild(document.createTextNode((e.from || '') + (a.motivo ? ' — ' + a.motivo : '')));
        item.appendChild(meta);
        item.addEventListener('click', function (ev) { ev.preventDefault(); abrir(e); });
        lista.appendChild(item);
      });
      body.appendChild(lista);
    }

    var visiveis = summary.emails.filter(function (e) { return passa(e.conta); });
    var grupos = [];
    (summary.grupos || []).forEach(function (g, gi) { if (passa(g.conta)) grupos.push({ g: g, gi: gi }); });

    if (grupos.length) {
      var topo = h('div', 'em-grupos-topo');
      topo.appendChild(h('div', 'em-titulo', '📬 ' + visiveis.length + ' não lidos · ' + plural(grupos.length, 'remetente', 'remetentes')));
      var sel = botao('kb-modal-save em-btn-sec', '☑️ Selecionar');
      var todosWrap = h('label', 'em-todos');
      todosWrap.hidden = true;
      var todos = h('input');
      todos.type = 'checkbox';
      todosWrap.appendChild(todos);
      todosWrap.appendChild(document.createTextNode('Selecionar todos'));
      topo.appendChild(sel); topo.appendChild(todosWrap);
      body.appendChild(topo);

      var grade = h('div', 'em-grade');
      var caixas = [];
      grupos.forEach(function (x) {
        var g = x.g;
        var card = h('div', 'em-grupo');
        var temIds = g.ids && g.ids.length;
        if (temIds) {
          var cb = h('input', 'email-group-chk');
          cb.type = 'checkbox';
          cb.hidden = true;
          cb.setAttribute('aria-label', 'Selecionar ' + (g.remetente || 'remetente'));
          cb.addEventListener('change', function () {
            if (cb.checked) _emailModalSelectedGroups[x.gi] = true; else delete _emailModalSelectedGroups[x.gi];
            atualizarBarra();
          });
          caixas.push({ cb: cb, gi: x.gi });
          card.appendChild(cb);
        }
        var txt = h('div', 'em-grupo-txt');
        var nome = h('div', 'em-grupo-nome', g.remetente || '');
        nome.appendChild(h('span', 'em-grupo-qtd', ' (' + (parseInt(g.quantidade, 10) || 0) + ')'));
        txt.appendChild(nome);
        var tag = etiqueta(g.conta);
        var res = h('div', 'em-grupo-resumo');
        if (tag) res.appendChild(tag);
        if (g.resumo) res.appendChild(document.createTextNode(g.resumo));
        if (tag || g.resumo) txt.appendChild(res);
        card.appendChild(txt);
        grade.appendChild(card);
      });
      body.appendChild(grade);

      var barra = h('div', 'em-barra');
      barra.hidden = true;
      var cont = h('span', 'em-barra-cont');
      var marcar = botao('kb-modal-save em-btn-marcar', '✓ Marcar como lido');
      marcar.disabled = true;
      barra.appendChild(cont); barra.appendChild(marcar);
      body.appendChild(barra);

      var atualizarBarra = function () {
        var total = 0;
        Object.keys(_emailModalSelectedGroups).forEach(function (i) {
          var g = summary.grupos[i];
          if (g && g.ids) total += g.ids.length;
        });
        cont.textContent = total ? plural(total, 'e-mail selecionado', 'e-mails selecionados') : '';
        marcar.disabled = total === 0;
      };

      sel.addEventListener('click', function () {
        sel.hidden = true;
        todosWrap.hidden = false;
        barra.hidden = false;
        caixas.forEach(function (c) { c.cb.hidden = false; });
      });
      todos.addEventListener('change', function () {
        caixas.forEach(function (c) {
          c.cb.checked = todos.checked;
          if (todos.checked) _emailModalSelectedGroups[c.gi] = true; else delete _emailModalSelectedGroups[c.gi];
        });
        atualizarBarra();
      });
      marcar.addEventListener('click', function () { marcarSelecionados(marcar); });
    }

    if (!body.querySelector('.em-atencao, .em-grade')) {
      body.appendChild(h('div', 'sp-empty-sm', 'Nenhum e-mail não lido. 🎉'));
    }
  }

  async function marcarSelecionados(btn) {
    var summary = _bekaLastEmailSummary;
    if (!summary) return;
    var itens = [];
    Object.keys(_emailModalSelectedGroups).forEach(function (i) {
      var g = summary.grupos[i];
      if (g && g.ids) g.ids.forEach(function (id) { itens.push({ id: id, conta: g.conta }); });
    });
    if (!itens.length) return;
    btn.disabled = true; btn.textContent = 'Marcando...';
    var r = await gmailMarcarItens(itens, true);
    if (r.ok && typeof showToast === 'function') {
      showToast(plural(r.ok, 'e-mail marcado', 'e-mails marcados') + ' como lido' + (r.ok > 1 ? 's' : '') + '!', 'success');
    }
    if (r.falhas.length && typeof showToast === 'function') {
      r.falhas.forEach(function (f) {
        var c = conta(f.conta);
        showToast('Não deu para marcar na conta ' + (c ? c.apelido : '') + ': ' + (f.erro && f.erro.message || 'erro'), 'error');
      });
    }
    _emailModalSelectedGroups = {};
    await _loadEmailSnippet(true);
    renderModal();
  }

  window.openEmailModal = function () {
    var ov = document.getElementById('emailModalOv');
    if (!ov) return;
    renderModal();
    ov.style.display = 'flex';
  };
  window.closeEmailModal = function () {
    var ov = document.getElementById('emailModalOv');
    if (ov) ov.style.display = 'none';
  };

  var _idsAntes = contas().map(function (c) { return c.id; }).sort().join(',');
  document.addEventListener('beka:google-contas', function () {
    var agora = contas().map(function (c) { return c.id; }).sort().join(',');
    if (agora !== _idsAntes) { _idsAntes = agora; _loadEmailSnippet(false); return; }
    renderCard();
    var ov = document.getElementById('emailModalOv');
    if (ov && ov.style.display === 'flex') renderModal();
  });
})();
