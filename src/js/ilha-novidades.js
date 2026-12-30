

var BekaIlhaNovidades = (function () {
  'use strict';

  var JUNTAR_MS = 4000;
  var EMAIL_MS = 60000;
  var MAX_NOTIFS = 60;
  var NOMES = { linkedin: 'LinkedIn', github: 'GitHub', instagram: 'Instagram', claude: 'Claude' };

  function criar(g) {
    var visivel = false;
    var notifs = {}, ordemNotifs = [];
    var waConectado = { pessoal: false, trabalho: false };
    var emailsVistos = { pessoal: null, trabalho: null };
    var relogioEmail = null, olhandoEmail = false;
    var fila = [], relogioFala = null;

    function C() { return g.BekaComunicacao && g.BekaComunicacao._; }
    function avisar(a) { if (g.BekaIlha && g.BekaIlha.avisar) g.BekaIlha.avisar(a); }
    function rotuloConta(c) { return c === 'trabalho' ? 'Trabalho' : 'Pessoal'; }

    function podeFalar() {
      if (g.BekaIlha && typeof g.BekaIlha.avisosVoz === 'function' && !g.BekaIlha.avisosVoz()) return false;
      if (typeof g.bekaVoiceEnabled === 'function' && !g.bekaVoiceEnabled()) return false;
      if (typeof g.bekaQuieta === 'function' && g.bekaQuieta()) return false;
      if (g.BekaProativa && typeof g.BekaProativa.naoPerturbeAte === 'function' && g.BekaProativa.naoPerturbeAte()) return false;
      return typeof g.speak === 'function';
    }
    function ocupada() { return g.isSpeak === true || !!g._rec || g._convMode === true; }

    function deOnde(x) {
      if (x.quem) return 'de ' + x.quem;
      var n = x.fonte;
      if (/^(e-mail)/.test(n)) return 'de ' + n;
      return ({ 'GitHub': 'do GitHub', 'LinkedIn': 'do LinkedIn', 'Instagram': 'do Instagram', 'Claude': 'do Claude', 'WhatsApp': 'do WhatsApp' })[n] || ('do ' + n);
    }
    function frase(lista) {
      if (lista.length === 1) {
        var x = lista[0];
        if (x.email) return 'Você tem um e-mail novo ' + (x.quem ? 'de ' + x.quem : '') + (x.conta ? ', ' + (x.conta === 'trabalho' ? 'no trabalho' : 'no pessoal') : '') + '.';
        return 'Você tem uma notificação nova ' + deOnde(x) + '.';
      }
      var fontes = [];
      lista.forEach(function (x) { var f = x.email ? 'e-mail' : x.fonte; if (fontes.indexOf(f) === -1) fontes.push(f); });
      var nomes = fontes.length > 1 ? fontes.slice(0, -1).join(', ') + ' e ' + fontes[fontes.length - 1] : fontes[0];
      return 'Você tem ' + lista.length + ' notificações novas: ' + nomes + '.';
    }
    function anotacao(lista) {
      var pre = typeof g.BEKA_REGISTRO === 'string' ? g.BEKA_REGISTRO : '[registro do app:';
      return pre + ' notificações novas mostradas na ilha (Beka minimizada) → ' + lista.map(function (x) {
        return (x.email ? 'e-mail ' : '') + x.fonte + (x.conta ? ' (' + rotuloConta(x.conta) + ')' : '') + (x.quem ? ' de ' + x.quem : '') + ': "' + String(x.texto || '').slice(0, 200) + '"';
      }).join(' | ') + '. Falei só de onde veio. Se ela pedir para ler, leia o que está aqui; nunca responda nada por ela.]';
    }
    function agendarFala() {
      clearTimeout(relogioFala);
      relogioFala = g.setTimeout(falar, JUNTAR_MS);
    }
    function falar() {
      relogioFala = null;
      if (!fila.length) return;
      if (!visivel) { fila = []; return; }
      if (ocupada()) { relogioFala = g.setTimeout(falar, 3000); return; }
      var lista = fila; fila = [];
      var texto = frase(lista);
      if (g.BekaConversas && typeof g.BekaConversas.registrarBeka === 'function') {
        try { g.BekaConversas.registrarBeka(texto, anotacao(lista)); } catch (e) {}
      }
      if (podeFalar()) { try { g.speak(texto); } catch (e) {} }
    }
    function novidade(aviso, fala) {
      avisar(aviso);
      fila.push(fala);
      agendarFala();
    }

    function midiaOuTexto(t) { var M = g.BekaWhatsMidia; var cru = String(t == null ? '' : t).trim(); return M ? M.descrever(cru).texto : (cru || '(foto, áudio ou arquivo)'); }

    function midiaDoEvento(ev) {
      var M = g.BekaWhatsMidia, p = M && M.porTipoWhatsApp(ev.tipo, ev.body);
      return p ? p.texto : midiaOuTexto(ev.body);
    }
    function ehWhatsDesktop(n) { return /whatsapp/i.test(String(n.app || '') + ' ' + String(n.appId || '')); }
    function aoNotif(n) {
      if (!visivel || !n || typeof n !== 'object' || !n.id || notifs[n.id]) return;
      if (n.emFoco === true) return;
      var c = C();
      var fonte = c && c.fonteDaNotif ? c.fonteDaNotif(n) : 'outros';
      var whatsDesk = !fonte && ehWhatsDesktop(n) && !waConectado.pessoal && !waConectado.trabalho;
      if (!fonte && !whatsDesk) return;
      notifs[n.id] = n; ordemNotifs.push(n.id);
      if (ordemNotifs.length > MAX_NOTIFS) delete notifs[ordemNotifs.shift()];
      var linhas = (n.linhas || []).map(String).filter(Boolean);
      var quem, texto, nome;
      if (whatsDesk) {
        nome = 'WhatsApp'; quem = linhas[0] || String(n.titulo || ''); texto = linhas.slice(1).join(' · ') || String(n.texto || '');
      } else {
        var it = c && c.itemDaNotif ? c.itemDaNotif(n) : null;
        nome = NOMES[fonte] || String(n.app || 'Notificação');
        quem = it ? it.quem : (linhas[0] || String(n.titulo || ''));
        texto = it ? it.preview : (linhas.slice(1).join(' · ') || String(n.texto || ''));
      }
      novidade({ origem: whatsDesk ? 'whatsapp' : 'app', app: whatsDesk ? 'whatsapp' : fonte, titulo: nome + (quem ? ' · ' + quem : ''), texto: whatsDesk ? midiaOuTexto(texto) : (texto || quem || nome), abrir: 'notif', ref: String(n.id) },
               { fonte: nome, quem: whatsDesk ? quem : '', texto: texto });
    }

    function avisarWhats(ev) {
      var quem = String(ev.from || 'Alguém');
      var titulo = ev.isGroup && ev.chatName ? String(ev.chatName) + ' · ' + quem : quem;

      var mNum = !ev.isGroup && /^(\d{8,15})@c\.us$/.exec(String(ev.chatId || ''));
      novidade({ origem: 'whatsapp', app: 'whatsapp', conta: ev.conta, titulo: 'WhatsApp · ' + titulo, foto: typeof ev.foto === 'string' ? ev.foto : '', texto: midiaDoEvento(ev), abrir: 'whatsapp', ref: ev.conta, numero: mNum ? mNum[1] : '' },
               { fonte: 'WhatsApp', quem: ev.isGroup && ev.chatName ? String(ev.chatName) : quem, conta: ev.conta, texto: String(ev.body || '') });
    }
    function aoWhats(ev) {
      if (!ev || (ev.conta !== 'pessoal' && ev.conta !== 'trabalho')) return;
      if (ev.type === 'WA_READY') waConectado[ev.conta] = true;
      else if (ev.type === 'WA_DISCONNECTED') waConectado[ev.conta] = false;
      else if (ev.type === 'WA_STATUS') waConectado[ev.conta] = ev.status === 'conectado';
      else if (ev.type === 'WA_MESSAGE' && visivel) {

        var nt = g.bekaNotificacoes;
        if (nt && typeof nt.emFoco === 'function') {
          Promise.resolve(nt.emFoco('WhatsApp')).then(function (em) { if (em !== true) avisarWhats(ev); }, function () { avisarWhats(ev); });
        } else avisarWhats(ev);
      }
    }

    function cab(hs, nome) { var h = (hs || []).filter(function (x) { return String(x.name).toLowerCase() === nome.toLowerCase(); })[0]; return h ? String(h.value || '') : ''; }
    function nomeDoFrom(f) { var m = /^\s*"?([^"<]+?)"?\s*<[^>]+>\s*$/.exec(f); return (m ? m[1] : f.replace(/[<>]/g, '')).trim(); }
    async function olharEmails() {
      if (!visivel || olhandoEmail || typeof g._gFetch !== 'function') return;
      var c = C();
      if (!c || typeof c.contaDoPapel !== 'function') return;
      olhandoEmail = true;
      try {
        for (var papel of ['pessoal', 'trabalho']) {
          var conta = c.contaDoPapel(papel);
          if (!conta || !conta.id) continue;
          var r = await g._gFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?q=' + encodeURIComponent('in:inbox is:unread newer_than:2d') + '&maxResults=15', { conta: conta.id });
          if (!r || !r.ok) continue;
          var j = await r.json();
          var ids = ((j && j.messages) || []).map(function (m) { return m.id; });
          if (!emailsVistos[papel]) { emailsVistos[papel] = {}; ids.forEach(function (id) { emailsVistos[papel][id] = true; }); continue; }
          var novos = ids.filter(function (id) { return !emailsVistos[papel][id]; });
          novos.forEach(function (id) { emailsVistos[papel][id] = true; });
          for (var id of novos.slice(0, 3)) {
            var rr = await g._gFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(id) + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject', { conta: conta.id });
            if (!rr || !rr.ok) continue;
            var m = await rr.json();
            var hs = m && m.payload && m.payload.headers;
            var quem = nomeDoFrom(cab(hs, 'From')) || 'Alguém';
            var assunto = cab(hs, 'Subject') || String((m && m.snippet) || '').slice(0, 140) || '(sem assunto)';
            if (!visivel) return;
            novidade({ origem: 'gmail', app: 'gmail', conta: papel, titulo: 'Gmail · ' + quem, texto: assunto, abrir: 'email', ref: papel },
                     { email: true, fonte: 'e-mail', quem: quem, conta: papel, texto: assunto });
          }
        }
      } catch (e) {
        if (g.console) g.console.warn('[Beka ilha] e-mails novos:', e && e.message);
      } finally { olhandoEmail = false; }
    }

    function setVisivel(v) {
      visivel = v === true;
      g.clearInterval(relogioEmail); relogioEmail = null;
      if (visivel) {
        emailsVistos = { pessoal: null, trabalho: null };
        olharEmails();
        relogioEmail = g.setInterval(olharEmails, EMAIL_MS);
      } else {
        fila = []; clearTimeout(relogioFala); relogioFala = null;
      }
    }

    function abrir(tipo, ref) {

      if (tipo === 'notif') {
        var nb = notifs[ref];
        if (!nb || !g.BekaComunicacao || typeof g.BekaComunicacao.mostrarNotificacao !== 'function') return false;
        try { if (typeof g.goView === 'function') g.goView('social'); } catch (e) {}
        return g.BekaComunicacao.mostrarNotificacao(nb);
      }
      if (tipo === 'origem-notif') {
        var n = notifs[ref];
        if (!n || !g.BekaComunicacao || typeof g.BekaComunicacao.abrirNotificacao !== 'function') return false;
        return g.BekaComunicacao.abrirNotificacao(n);
      }
      if (tipo === 'origem-email') {
        var abrirLink = g._openInPreferredBrowser || g.open;
        if (typeof abrirLink === 'function') abrirLink('https://mail.google.com/');
        return true;
      }
      if (tipo === 'email' || tipo === 'whatsapp') {
        try {
          if (typeof g.goView === 'function') g.goView('social');
          if (g.BekaComunicacao) {
            g.BekaComunicacao.aba(ref === 'trabalho' ? 'pro' : 'pes');
            g.BekaComunicacao.fonte(tipo === 'email' ? 'gmail' : 'whatsapp');
          }
        } catch (e) {}
        return true;
      }
      return false;
    }

    function iniciar() {
      var nt = g.bekaNotificacoes;
      if (nt && typeof nt.aoChegar === 'function') nt.aoChegar(aoNotif);
      var wa = g.bekaWhatsApp;
      if (wa && typeof wa.aoEvento === 'function') wa.aoEvento(aoWhats);
      if (wa && typeof wa.estado === 'function') {
        Promise.resolve(wa.estado()).then(function (e) {
          if (!e) return;
          ['pessoal', 'trabalho'].forEach(function (k) { if (e[k]) waConectado[k] = e[k].status === 'conectado'; });
        }).catch(function () {});
      }
    }

    return { iniciar: iniciar, visivel: setVisivel, abrir: abrir, aoNotif: aoNotif, aoWhats: aoWhats, olharEmails: olharEmails,
             _frase: frase, _falar: falar, _fila: function () { return fila; } };
  }

  var api = { criar: criar };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    var inst = criar(window);
    api.visivel = inst.visivel; api.abrir = inst.abrir;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inst.iniciar); else inst.iniciar();
  }
  return api;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaIlhaNovidades;
