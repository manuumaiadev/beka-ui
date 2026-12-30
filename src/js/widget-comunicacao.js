

var BekaWidgetComunicacao = (function () {
  'use strict';
  var MAX = 12;
  var el = null, estado = { app: 'gmail', destacar: [], itens: [], carregando: false, vez: 0 };

  function C() { return typeof BekaComunicacao !== 'undefined' ? BekaComunicacao : null; }
  function h(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined && texto !== null && texto !== '') e.textContent = String(texto);
    return e;
  }
  function ehDestaque(i, ids) {
    return ids.some(function (x) { return x === i.id || x === i.threadId || x === i.chatId || x === i.notifId; });
  }

  function escolher(itens, ids) {
    var dest = itens.filter(function (i) { return ehDestaque(i, ids); });
    var resto = itens.filter(function (i) { return dest.indexOf(i) === -1; });
    return { dest: dest.length, lista: dest.concat(resto).slice(0, Math.max(MAX, dest.length)) };
  }

  function linha(i, dest) {
    var c = C(), b = h('button', 'cm-linha wc-linha' + (i.naoLido ? ' is-nova' : '') + (dest ? ' wc-dest' : ''));
    b.type = 'button';
    var logo = h('span', 'cm-linha-logo' + (i.origem ? ' cm-logo-' + i.origem : (i.fonte ? ' cm-logo-' + i.fonte : '')));
    var ico = i.origem || i.fonte || i.canal;
    if (c && c.icone) { try { logo.appendChild(c.icone(ico === 'email' ? 'email' : ico, 16)); } catch (e) {} }
    b.appendChild(logo);
    var col = h('span', 'cm-linha-col'), topo = h('span', 'cm-linha-topo');
    topo.appendChild(h('span', 'cm-linha-quem', i.quem));
    topo.appendChild(h('span', 'cm-linha-quando', c && c._ ? c._.quandoTexto(i.quando) : ''));
    col.appendChild(topo);
    if (i.canal === 'email' && i.assunto) col.appendChild(h('span', 'cm-linha-assunto', i.assunto));
    if (i.preview) col.appendChild(h('span', 'cm-linha-prev', i.preview));
    if (i.perfil) col.appendChild(h('span', 'cm-linha-app', i.perfil));
    b.appendChild(col);
    if (i.naoLido) { var bol = h('span', 'cm-bolinha'); bol.setAttribute('aria-label', 'não lida'); b.appendChild(bol); }
    b.addEventListener('click', function () { if (c) c.abrirItem(i); });
    return b;
  }

  function desenhar() {
    if (!el) return;
    var c = C(), fontes = c ? c.fontes() : [], atual = fontes.filter(function (f) { return f.id === estado.app; })[0];
    el.textContent = '';
    var hd = h('div', 'wc-hd');

    var abas = h('div', 'wc-apps'); abas.setAttribute('role', 'tablist');
    fontes.forEach(function (f) {
      var b = h('button', 'wc-app' + (f.id === estado.app ? ' is-on' : ''));
      b.type = 'button'; b.title = f.nome; b.setAttribute('aria-label', f.nome); b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', f.id === estado.app ? 'true' : 'false');
      b.appendChild(c.icone(f.ico, 16));
      b.addEventListener('click', function () { abrir(f.id, []); });
      abas.appendChild(b);
    });
    hd.appendChild(abas);
    var x = h('button', 'wc-x', '×'); x.type = 'button'; x.title = 'Fechar'; x.setAttribute('aria-label', 'Fechar o widget de Comunicação');
    x.addEventListener('click', fechar);
    hd.appendChild(x);
    el.appendChild(hd);
    var nao = estado.itens.filter(function (i) { return i.naoLido; }).length;
    el.appendChild(h('div', 'wc-tit', (atual ? atual.nome : '') + (nao ? ' · ' + nao + (nao === 1 ? ' nova' : ' novas') : '')));

    var corpo = h('div', 'wc-lista');
    if (estado.carregando && !estado.itens.length) corpo.appendChild(h('div', 'wc-vazio', 'Buscando…'));
    else if (!estado.itens.length) corpo.appendChild(h('div', 'wc-vazio', 'Nada por aqui agora.'));
    else {
      var ids = estado.destacar, esc = escolher(estado.itens, ids);
      esc.lista.forEach(function (i) { corpo.appendChild(linha(i, ehDestaque(i, ids))); });
    }
    el.appendChild(corpo);
    var rod = h('button', 'wc-tela', 'Abrir a tela de Comunicação'); rod.type = 'button';
    rod.addEventListener('click', function () {
      if (typeof goView === 'function') goView('social');
      if (c && c.fonte) c.fonte(estado.app);
    });
    el.appendChild(rod);
  }

  function montar() {
    if (el && el.isConnected) return el;
    el = h('div', 'sp-widget wc-widget'); el.id = 'wcWidget';
    el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Comunicação');
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fechar(); });
    document.body.appendChild(el);
    return el;
  }

  async function abrir(app, ids) {
    var c = C();
    if (!c || typeof document === 'undefined') return { app: app, destacados: 0 };
    var fontes = c.fontes();
    if (!fontes.some(function (f) { return f.id === app; })) app = app === 'email' ? 'gmail' : 'outros';
    montar();
    var vez = ++estado.vez;
    estado.app = app; estado.destacar = (ids || []).map(String); estado.itens = []; estado.carregando = true;
    el.classList.add('is-aberto');
    desenhar();
    var itens = [];
    try { itens = await c.lerFonte(app); } catch (e) { itens = []; }
    if (vez !== estado.vez) return { app: app, destacados: 0 };
    estado.itens = itens || []; estado.carregando = false;
    desenhar();
    var n = estado.itens.filter(function (i) { return ehDestaque(i, estado.destacar); }).length;
    return { app: app, destacados: n };
  }
  function fechar() {
    estado.vez++;
    if (el) { el.classList.remove('is-aberto'); el.textContent = ''; }
  }

  return { abrir: abrir, fechar: fechar, aberto: function () { return !!(el && el.classList.contains('is-aberto')); }, app: function () { return estado.app; },
           _: { escolher: escolher, ehDestaque: ehDestaque } };
})();
if (typeof window !== 'undefined') {
  window.abrirWidgetComunicacao = function (app, ids) { return BekaWidgetComunicacao.abrir(app, ids); };
  window.fecharWidgetComunicacao = function () { return BekaWidgetComunicacao.fechar(); };
}
if (typeof module !== 'undefined' && module.exports) module.exports = BekaWidgetComunicacao;
