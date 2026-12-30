

(function () {
  'use strict';

  var TIPOS = ['click', 'change', 'input', 'keydown', 'keyup', 'mousedown', 'submit',
               'blur', 'focus', 'error', 'load'];
  var registradas = Object.create(null);
  var permitidas = Object.create(null);
  var ligados = new WeakMap();

  function atributo(tipo) { return tipo === 'click' ? 'data-acao' : 'data-acao-' + tipo; }

  var ESPECIAIS = {
    ev: function (el, ev) { return ev; },
    el: function (el) { return el; },
    valor: function (el) { return el.value; },
    marcado: function (el) { return el.checked; },
    numero: function (el) { return parseFloat(el.value); }
  };

  function lerArgs(el, ev, tipo) {
    var cru = el.getAttribute('data-args-' + tipo);
    if (cru === null) cru = el.getAttribute('data-args');
    if (!cru) return [];
    var lista;
    try { lista = JSON.parse(cru); } catch (e) {
      console.error('[acoes] data-args inválido em', el, cru);
      return [];
    }
    if (!Array.isArray(lista)) lista = [lista];
    return lista.map(function (a) {
      if (a && typeof a === 'object' && !Array.isArray(a) && typeof a.$ === 'string' && ESPECIAIS[a.$]) {
        return ESPECIAIS[a.$](el, ev);
      }
      return a;
    });
  }

  function resolver(nome) {
    var partes = nome.split('.');
    var dono = window, fn = window;
    for (var i = 0; i < partes.length; i++) {
      dono = fn;
      fn = fn == null ? undefined : fn[partes[i]];
    }
    return { fn: fn, dono: partes.length > 1 ? dono : undefined };
  }

  function chamar(nome, el, ev, args) {
    if (registradas[nome]) return registradas[nome].apply(el, [el, ev].concat(args));
    if (!permitidas[nome]) {
      console.error('[acoes] ação não registrada: "' + nome + '"');
      return;
    }
    var r = resolver(nome);
    if (typeof r.fn !== 'function') {
      console.error('[acoes] função não encontrada: "' + nome + '"');
      return;
    }
    return r.fn.apply(r.dono, args);
  }

  function executar(el, ev, tipo) {
    var nome = el.getAttribute(atributo(tipo));
    if (!nome) return;
    if (tipo === 'click' && el.hasAttribute('data-so-fundo') && ev.target !== el) return;
    var tecla = el.getAttribute('data-tecla');
    if (tecla && (tipo === 'keydown' || tipo === 'keyup') && ev.key !== tecla) return;
    if (el.hasAttribute('data-parar')) ev.stopPropagation();

    if (tipo === 'click' && el.tagName === 'A' && el.getAttribute('href') === '#') ev.preventDefault();
    chamar(nome, el, ev, lerArgs(el, ev, tipo));
    var depois = el.getAttribute('data-depois');
    if (depois && tipo === 'click') chamar(depois, el, ev, []);
  }

  function ligar(el, tipo) {
    var feitos = ligados.get(el);
    if (!feitos) { feitos = {}; ligados.set(el, feitos); }
    if (feitos[tipo]) return;
    feitos[tipo] = true;
    el.addEventListener(tipo, function (ev) { executar(el, ev, tipo); });
  }

  function ligarEm(raiz) {
    TIPOS.forEach(function (tipo) {
      var at = atributo(tipo);
      if (raiz.nodeType === 1 && raiz.hasAttribute(at)) ligar(raiz, tipo);
      raiz.querySelectorAll('[' + at + ']').forEach(function (el) { ligar(el, tipo); });
    });
  }

  TIPOS.forEach(function (tipo) {
    var at = atributo(tipo);
    document.addEventListener(tipo, function (ev) {
      var caminho = ev.composedPath();
      for (var i = 0; i < caminho.length; i++) {
        var n = caminho[i];
        if (n.nodeType === 1 && n.hasAttribute(at)) ligar(n, tipo);
      }
    }, true);
  });

  function escAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  window.Acoes = {

    registrar: function (nome, fn) {
      if (typeof nome === 'object') { Object.keys(nome).forEach(function (k) { registradas[k] = nome[k]; }); return; }
      registradas[nome] = fn;
    },

    permitir: function () {
      for (var i = 0; i < arguments.length; i++) permitidas[arguments[i]] = true;
    },

    html: function (nome, args, tipo) {
      tipo = tipo || 'click';
      var s = ' ' + atributo(tipo) + '="' + escAttr(nome) + '"';
      if (args && args.length) {
        s += ' ' + (tipo === 'click' ? 'data-args' : 'data-args-' + tipo) + '="' + escAttr(JSON.stringify(args)) + '"';
      }
      return s;
    },

    args: function (args, tipo) {
      return ' ' + (!tipo || tipo === 'click' ? 'data-args' : 'data-args-' + tipo) + '="' + escAttr(JSON.stringify(args)) + '"';
    },
    esc: escAttr,
    ligarEm: ligarEm,

    existe: function (nome) {
      if (registradas[nome]) return true;
      return !!permitidas[nome] && typeof resolver(nome).fn === 'function';
    },
    EV: { $: 'ev' }, EL: { $: 'el' }, VALOR: { $: 'valor' }, MARCADO: { $: 'marcado' }, NUMERO: { $: 'numero' },

    SELETOR_CLICAVEL: '[onclick],[data-acao]'
  };

  window.Acoes.registrar({

    prevenirPadrao: function (el, ev) { ev.preventDefault(); },

    clicarNoElemento: function (el, ev, id) { var alvo = document.getElementById(id); if (alvo) alvo.click(); },

    removerAncestral: function (el, ev, seletor) { var alvo = el.closest(seletor); if (alvo) alvo.remove(); },

    removerPorId: function (el, ev, id) { var alvo = document.getElementById(id); if (alvo) alvo.remove(); },

    esconderElemento: function (el) { el.style.display = 'none'; }
  });

  ligarEm(document);
})();
