

var BekaIlha = (function () {
  'use strict';

  function criar(g) {
    var ultimo = '';
    var agendado = false;
    var orb = 'idle';

    function ponte() { return g.bekaIlhaPonte; }

    function avisosVoz() { try { return g.localStorage.getItem('bk_ilha_avisos_voz') !== 'off'; } catch (e) { return true; } }
    function novidades() { return g.BekaIlhaNovidades; }
    function fn(nome) { return typeof g[nome] === 'function' ? g[nome] : null; }

    function coletar() {
      var desl = fn('bekaEscutaDesligada');
      var vozOn = fn('bekaVoiceEnabled');
      var cf = g.BekaClaudeFundo;
      var fila = cf && typeof cf._fila === 'function' ? cf._fila() : [];
      var pedidos = (fila || []).map(function (p) {
        return { tipo: 'permissao', id: p.id, nome: p.nome, liberaveis: !!p.liberaveis,
                 linhas: (p.linhas || []).map(function (l) { return { texto: String(l.texto || ''), alerta: !!l.alerta }; }) };
      });
      var rasc = cf && typeof cf.rascunho === 'function' ? cf.rascunho() : null;
      if (rasc) pedidos.push({ tipo: 'missao', id: rasc.rid, nome: rasc.nome, texto: rasc.texto, merge: !!rasc.merge });
      var vs = g.BekaMissao && typeof g.BekaMissao.aberta === 'function' ? g.BekaMissao.aberta() : null;
      if (vs) pedidos.push({ tipo: 'vscode', id: vs.id, nome: vs.nome, texto: vs.texto, temPasta: !!vs.temPasta });
      return {
        escuta: !(desl && desl()),
        voz: !!(vozOn && vozOn()),
        conversa: g._convMode === true,
        orb: orb,
        avisosVoz: avisosVoz(),
        permissoes: pedidos
      };
    }

    function enviarAgora(forcar) {
      var p = ponte();
      if (!p) return;
      var e = coletar(), j = JSON.stringify(e);
      if (!forcar && j === ultimo) return;
      ultimo = j;
      p.estado(e);
    }
    function atualizar() {
      if (agendado) return;
      agendado = true;

      Promise.resolve().then(function () { agendado = false; enviarAgora(false); });
    }

    var COMANDOS = {
      'conversa':        function () { var f = fn('toggleConvMode'); if (f) f(); },
      'escuta':          function () { var f = fn('_hmToggleEscuta'); if (f) f(); else { var s = fn('bekaSetEscuta'), d = fn('bekaEscutaDesligada'); if (s) s(!!(d && d())); } },
      'voz':             function () { var f = fn('_hmToggleVoice') || fn('toggleVoiceOut'); if (f) f(); },
      'musica-tocar':    function () { if (g.SpotifyPlayer) g.SpotifyPlayer.pauseOrResume(); },
      'musica-proxima':  function () { if (g.SpotifyPlayer) g.SpotifyPlayer.skipNext(); },
      'musica-anterior': function () { if (g.SpotifyPlayer) g.SpotifyPlayer.skipPrev(); },
      'permitir':        function (id) { if (g.BekaClaudeFundo) return g.BekaClaudeFundo.decidir(id, true); },
      'recusar':         function (id) { if (g.BekaClaudeFundo) return g.BekaClaudeFundo.decidir(id, false); },
      'missao-mandar':   function (id) { if (g.BekaClaudeFundo) return g.BekaClaudeFundo.mandarRascunho(id); },
      'missao-cancelar': function (id) { if (g.BekaClaudeFundo) return g.BekaClaudeFundo.cancelarRascunho(id); },
      'vscode-mandar':   function (id) { if (g.BekaMissao) return g.BekaMissao.responder(id, 'mandar'); },
      'vscode-copiar':   function (id) { if (g.BekaMissao) return g.BekaMissao.responder(id, 'copiar'); },
      'vscode-cancelar': function (id) { if (g.BekaMissao) return g.BekaMissao.responder(id, 'cancelar'); },
      'avisos-voz':      function () { try { g.localStorage.setItem('bk_ilha_avisos_voz', avisosVoz() ? 'off' : 'on'); } catch (e) {} },

      'abrir-notif':     function (id) { var n = novidades(); if (n) return n.abrir('notif', id); },
      'abrir-origem-notif': function (id) { var n = novidades(); if (n) return n.abrir('origem-notif', id); },
      'abrir-origem-email': function (id) { var n = novidades(); if (n) return n.abrir('origem-email', id); },
      'abrir-email':     function (id) { var n = novidades(); if (n) return n.abrir('email', id); },
      'abrir-whatsapp':  function (id) { var n = novidades(); if (n) return n.abrir('whatsapp', id); }
    };
    function executar(c) {
      c = c && typeof c === 'object' ? c : {};
      var f = Object.prototype.hasOwnProperty.call(COMANDOS, c.tipo) ? COMANDOS[c.tipo] : null;
      if (!f) return false;
      try { var r = f(typeof c.id === 'string' ? c.id : ''); if (r && typeof r.catch === 'function') r.catch(function () {}); }
      catch (e) { if (g.console) g.console.warn('[Beka ilha] comando', c.tipo, e && e.message); }
      atualizar();
      return true;
    }

    function avisar(a) {
      var p = ponte();
      if (!p || !a) return;
      var t = String(a.texto || '').trim();
      if (!t) return;
      p.avisar({ origem: String(a.origem || 'beka'), titulo: String(a.titulo || ''), texto: t,
                 conta: String(a.conta || ''), app: String(a.app || ''), foto: String(a.foto || ''), abrir: String(a.abrir || ''), ref: String(a.ref || ''), numero: String(a.numero || '') });
    }

    function embrulhar(nome) {
      var orig = g[nome];
      if (typeof orig !== 'function' || orig._ilha) return;
      var novo = function () { var r = orig.apply(this, arguments); atualizar(); return r; };
      novo._ilha = true;
      g[nome] = novo;
    }
    function iniciar() {
      ['_hmRefresh', 'bekaSetEscuta', 'setBekaVoiceEnabled', '_updateConvModeUI', 'toggleConvMode'].forEach(embrulhar);
      var o = g.BekaOrb;
      if (o && typeof o.setState === 'function' && !o.setState._ilha) {
        var setOrig = o.setState;
        var setNovo = function (s) { orb = ['listening', 'thinking', 'speaking'].indexOf(s) !== -1 ? s : 'idle'; var r = setOrig.apply(this, arguments); atualizar(); return r; };
        setNovo._ilha = true;
        o.setState = setNovo;
      }
      var p = ponte();
      if (p) {
        p.aoComando(executar);
        p.aoPedirEstado(function () { enviarAgora(true); });
        if (typeof p.aoVisivel === 'function') p.aoVisivel(function (v) { var n = novidades(); if (n) n.visivel(v); });
      }
      enviarAgora(true);
    }

    return { iniciar: iniciar, atualizar: atualizar, avisar: avisar, executar: executar, coletar: coletar, avisosVoz: avisosVoz };
  }

  var api = { criar: criar };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    var inst = criar(window);
    api.atualizar = inst.atualizar; api.avisar = inst.avisar; api.executar = inst.executar; api.avisosVoz = inst.avisosVoz;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inst.iniciar); else inst.iniciar();
  }
  return api;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaIlha;
