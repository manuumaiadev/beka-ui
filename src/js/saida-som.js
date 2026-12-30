

(function (raiz) {
  'use strict';

  var CHAVE = 'bk_saida_som';

  function sem(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }

  function nomeLimpo(label) { return String(label || '').replace(/^(padr[aã]o|default|comunica[cç](?:[oõ]es|ao)|communications)\s*-\s*/i, '').trim(); }

  function aparelho(nome) { var m = /\(([^()]*)\)\s*$/.exec(String(nome || '')); return m ? m[1].trim() : String(nome || '').trim(); }

  var INTERNA = /realtek|high definition|\bhd audio\b|intel|nvidia|\bamd\b|hdmi|displayport|smart sound|conexant|synaptics|\bidt\b|virtual|vb-audio|voicemeeter|\bcable\b|steam|nahimic|monitor|digital output|spdif|s\/pdif/;

  var CAIXA_NOME = /\b(echo|alexa|flip|charge|clip|xtreme|boombox|partybox|go ?\d|soundcore|motion|tribit|stormbox|xsound|ue boom|wonderboom|megaboom|soundlink|srs-\w+|speakers?|caixas?|caixinhas?|soundbar|homepod|nest)\b/;
  var FONE_NOME = /\b(fones?|headphones?|headsets?|earbuds?|earphones?|buds\d*|airpods?|wh-\w+|wf-\w+|quietcomfort|qc ?\d+|auriculares?|tune|live ?\d+)\b/;
  var CAT = {
    fone:     { ok: function (n) { return FONE_NOME.test(n) && !CAIXA_NOME.test(sem(aparelho(n))); } },
    alexa:    { ok: function (n) { return /\b(echo|alexa)\b/.test(n); } },
    caixinha: { ok: function (n) { return CAIXA_NOME.test(sem(aparelho(n))) || /\b(caixas?|speakers?|alto-?falantes?|soundbar)\b/.test(n); } }
  };

  var VAZIAS = /\b(no|na|nos|nas|o|a|os|as|pelo|pela|pro|pra|para|por|meu|minha|meus|minhas|de|do|da|em|um|uma|toca|tocar|toque|fala|falar|fale|bota|bote|poe|coloca|coloque|muda|mudar|troca|trocar|passa|passar|manda|mandar|joga|som|saida|audio|musica|voz|ai|agora|aqui|ali|esse|essa|isso|bluetooth|dispositivo|aparelho|beka|beca)\b/g;
  var PC = /\b(pc|computador|notebook|note|laptop|padrao|normal|caixas? do (pc|computador|notebook)|alto-?falantes? do (pc|computador|notebook)|som do (pc|computador|notebook))\b/;

  function categoria(t) {
    if (/\b(echo|alexa)\b/.test(t)) return 'alexa';
    if (/\b(caixas?|caixinhas?|speakers?|soundbar)\b/.test(t)) return 'caixinha';
    if (/\b(fones?|headphones?|headsets?|earbuds?|earphones?|airpods?)\b/.test(t)) return 'fone';
    return null;
  }
  function externa(s) { return !INTERNA.test(sem(s.nome)); }

  function umaPorAparelho(lista) {
    var por = {}, ordem = [];
    lista.forEach(function (s) {
      var k = sem(aparelho(s.nome)).replace(/\b(hands-?free|ag audio|stereo)\b/g, '').replace(/\s+/g, ' ').trim();
      var maoLivre = /hands-?free|\bheadset\b|ag audio/.test(sem(s.nome));
      if (!por[k]) { por[k] = { s: s, ml: maoLivre }; ordem.push(k); }
      else if (por[k].ml && !maoLivre) por[k] = { s: s, ml: false };
    });
    return ordem.map(function (k) { return por[k].s; });
  }

  function achar(pedido, lista) {
    lista = (lista || []).filter(function (s) { return s && s.nome; });
    var t = sem(pedido);
    if (!t) return { nenhuma: true };

    var palavras = t.replace(VAZIAS, ' ').replace(/[^\w\s-]/g, ' ').split(/\s+/).filter(function (p) {
      return p.length >= 2 && !/^(fones?|ouvido|caixas?|caixinhas?|headphones?|headsets?|alto-?falantes?|speakers?|alexa)$/.test(p);
    });
    if (palavras.length) {
      var porNome = umaPorAparelho(lista.filter(function (s) {
        var n = sem(s.nome);
        return palavras.every(function (p) { return n.indexOf(p) !== -1; });
      }));
      if (porNome.length === 1) return { saida: porNome[0] };
      if (porNome.length > 1) return { varias: porNome };
    }
    if (PC.test(t)) return { pc: true };

    var cat = categoria(t);
    if (!cat) return { nenhuma: true };
    var achadas = umaPorAparelho(lista.filter(function (s) { return externa(s) && CAT[cat].ok(sem(s.nome)); }));
    if (cat === 'caixinha' && !achadas.length) {

      achadas = umaPorAparelho(lista.filter(function (s) { return externa(s) && !FONE_NOME.test(sem(aparelho(s.nome))); }));
    }
    if (achadas.length === 1) return { saida: achadas[0] };
    if (achadas.length > 1) return { varias: achadas };
    return { nenhuma: true };
  }

  function saidaDoPC(lista) { return (lista || []).filter(function (s) { return s && s.nome && !externa(s); })[0] || null; }

  var Core = { achar: achar, nomeLimpo: nomeLimpo, aparelho: aparelho, saidaDoPC: saidaDoPC, umaPorAparelho: umaPorAparelho, sem: sem };

  var doc = raiz.document;
  var md = raiz.navigator && raiz.navigator.mediaDevices;
  var alvos = [];
  var ultimaLista = null;
  var aplicadoId = null;

  function lerEscolha() {
    try { var j = JSON.parse(raiz.localStorage.getItem(CHAVE) || 'null'); return j && typeof j === 'object' ? { id: String(j.id || ''), nome: String(j.nome || '') } : null; }
    catch (e) { return null; }
  }
  function guardarEscolha(s) {
    try {
      if (!s || !s.id) raiz.localStorage.removeItem(CHAVE);
      else raiz.localStorage.setItem(CHAVE, JSON.stringify({ id: s.id, nome: s.nome }));
    } catch (e) {}
  }

  async function listar() {
    if (!md || !md.enumerateDevices) return [];
    var ds = [];
    try { ds = await md.enumerateDevices(); } catch (e) { return []; }
    var vistos = {};
    var lista = ds.filter(function (d) { return d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'; })
      .map(function (d) { return { id: d.deviceId, nome: nomeLimpo(d.label) || 'Saída sem nome' }; })
      .filter(function (s) { if (vistos[s.id]) return false; vistos[s.id] = true; return true; });
    ultimaLista = lista;
    return lista;
  }

  function idAtual(lista) {
    var e = lerEscolha();
    if (!e) return '';
    lista = lista || ultimaLista || [];
    var s = lista.find(function (x) { return x.id === e.id; }) || lista.find(function (x) { return sem(x.nome) === sem(e.nome); });
    if (s && s.id !== e.id) guardarEscolha(s);
    return s ? s.id : '';
  }

  function avisarErro(e) { if (raiz.console) raiz.console.warn('[Beka saída de som] setSinkId:', e && (e.name || e.message)); }
  function vivo(a) { return a && (a.tipo === 'bus' ? a.ctx.state !== 'closed' : a.state !== 'closed'); }

  function aplicarEm(alvo, id) {
    try {
      if (alvo && alvo.tipo === 'bus') { rotear(alvo, id); return; }
      if (!alvo || typeof alvo.setSinkId !== 'function' || alvo.state === 'closed') return;
      var atual = typeof alvo.sinkId === 'string' ? alvo.sinkId : (alvo.sinkId && alvo.sinkId.type === 'none' ? null : '');
      if (atual === id) return;
      var p = alvo.setSinkId(id);
      if (p && typeof p.catch === 'function') p.catch(avisarErro);
    } catch (e) {}
  }

  function rotear(a, id) {
    if (a.ctx.state === 'closed' || a.id === id) return;
    try { a.bus.disconnect(); } catch (e) {}
    var direto = function () {
      try { a.bus.disconnect(); } catch (e) {}
      a.bus.connect(a.ctx.destination);
      if (a.el) { try { a.el.pause(); } catch (e) {} }
    };
    a.id = id;
    if (!id) { direto(); return; }
    try {
      if (!a.msd) {
        a.msd = a.ctx.createMediaStreamDestination();
        a.el = new raiz.Audio();
        a.el.srcObject = a.msd.stream;
      }
      a.bus.connect(a.msd);
      var p = a.el.setSinkId(id);
      if (p && typeof p.catch === 'function') p.catch(function (e) { avisarErro(e); if (a.id === id) { a.id = ''; direto(); } });
      var t = a.el.play();
      if (t && typeof t.catch === 'function') t.catch(function (e) { avisarErro(e); if (a.id === id) { a.id = ''; direto(); } });
    } catch (e) { avisarErro(e); a.id = ''; direto(); }
  }

  function idVigente() { return aplicadoId != null ? aplicadoId : idAtual(); }

  async function aplicar(lista) {
    if (!lista) lista = await listar();
    var id = idAtual(lista);
    alvos = alvos.filter(vivo);
    alvos.forEach(function (a) { aplicarEm(a, id); });
    aplicadoId = id;
    return id;
  }

  function registrar(alvo) {
    if (!alvo || alvos.indexOf(alvo) !== -1) return alvo;
    alvos = alvos.filter(vivo);
    alvos.push(alvo);
    var id = idVigente();
    if (id) aplicarEm(alvo, id);
    return alvo;
  }

  function saidaDe(ctx) {
    if (!ctx) return null;
    if (typeof ctx.setSinkId === 'function') { registrar(ctx); return ctx.destination; }
    if (typeof ctx.createGain !== 'function' || typeof ctx.createMediaStreamDestination !== 'function' || !raiz.Audio) return ctx.destination;
    var a = { tipo: 'bus', ctx: ctx, bus: ctx.createGain(), msd: null, el: null, id: null };
    alvos = alvos.filter(vivo);
    alvos.push(a);
    rotear(a, idVigente());
    return a.bus;
  }

  function toast(msg, tipo) { if (typeof raiz.showToast === 'function') raiz.showToast(msg, tipo || 'success'); }
  function avisarIlha(texto) { try { if (raiz.BekaIlha && raiz.BekaIlha.avisar) raiz.BekaIlha.avisar({ origem: 'beka', titulo: 'Som', texto: texto }); } catch (e) {} }

  async function musicaPara(pedido, saida, pc, lista, soSpotify) {

    var sp = raiz.SpotifyPlayer;
    if (sp && sp.status && sp.status().connected && typeof sp.dispositivos === 'function') {
      var devs = [];
      try { devs = await sp.dispositivos(); } catch (e) { devs = []; }
      if (pc) {
        var comp = devs.find(function (d) { return d && d.type === 'Computer' && !d.is_restricted; });
        var ativo = devs.find(function (d) { return d && d.is_active; });
        if (comp && ativo && ativo.id !== comp.id && typeof sp.transferir === 'function') await sp.transferir(comp.id);
      }
      var t = sem(pedido);
      var nomeSaida = saida ? sem(aparelho(saida.nome)) : '';
      var dev = pc ? null : devs.find(function (d) {
        if (!d || d.type === 'Computer' || d.is_restricted) return false;
        var n = sem(d.name);
        if (nomeSaida && (n.indexOf(nomeSaida) !== -1 || nomeSaida.indexOf(n) !== -1)) return true;
        if (/\b(alexa|echo)\b/.test(t) && /\becho\b|alexa/.test(n)) return true;
        var ps = t.replace(VAZIAS, ' ').split(/\s+/).filter(function (p) { return p.length >= 3 && !/^(fones?|caixas?|caixinhas?)$/.test(p); });
        return ps.length > 0 && ps.every(function (p) { return n.indexOf(p) !== -1; });
      });
      if (dev && typeof sp.transferir === 'function') {
        var foi = await sp.transferir(dev.id);
        if (foi) return { como: 'spotify', nome: dev.name };
      }
    }
    if (soSpotify) return { como: null, erro: 'nao_achei' };

    var api = raiz.bekaSaidaSom;
    if (!api || typeof api.definirPadrao !== 'function') return { como: null, erro: 'sem_windows' };
    var alvo = pc ? saidaDoPC(lista) : saida;
    if (!alvo) return { como: null, erro: 'sem_saida_pc' };
    var r = null;
    try { r = await api.definirPadrao(alvo.nome); } catch (e) { r = null; }
    if (r && r.ok) return { como: 'windows', nome: r.nome || alvo.nome };
    return { como: null, erro: (r && r.erro) || 'windows' };
  }

  async function escolher(pedido, oque) {
    oque = oque === 'voz' || oque === 'musica' ? oque : 'tudo';
    var lista = await listar();
    var r = achar(pedido, lista);
    var nomes = umaPorAparelho(lista).map(function (s) { return s.nome; });
    if (r.nenhuma || r.varias) {

      var so = r.nenhuma && oque !== 'voz' ? await musicaPara(pedido, null, false, lista, true) : null;
      if (so && so.como) return { ok: true, voz: null, musica: so, voz_ficou: 'a voz continua onde estava: esse aparelho não está conectado no Bluetooth do PC' };
      if (r.nenhuma) return { ok: false, erro: 'nao_achei', disponiveis: nomes };
      return { ok: false, erro: 'varias', varias: r.varias.map(function (s) { return s.nome; }), disponiveis: nomes };
    }
    var res = { ok: true, voz: null, musica: null };
    if (oque !== 'musica') {
      guardarEscolha(r.pc ? null : r.saida);
      await aplicar(lista);
      res.voz = r.pc ? 'som do PC' : r.saida.nome;
      sincronizarTela();
    }
    if (oque !== 'voz') {
      var m = await musicaPara(pedido, r.saida || null, !!r.pc, lista);
      res.musica = m.como ? m : null;
      if (!m.como) { res.erro_musica = m.erro; if (oque === 'musica') res.ok = false; }
    }
    return res;
  }

  var antes = null, relogio = null;
  function mudouAparelho() {
    clearTimeout(relogio);
    relogio = setTimeout(async function () {
      var lista = await listar();
      var agora = umaPorAparelho(lista.filter(externa));
      if (antes) {
        var chave = function (s) { return sem(aparelho(s.nome)); };
        var ks = antes.map(chave), kn = agora.map(chave);
        var e = lerEscolha();
        var escolhido = e ? sem(aparelho(e.nome)) : null;
        agora.forEach(function (s) {
          if (ks.indexOf(chave(s)) !== -1) return;
          var msg = chave(s) === escolhido ? aparelho(s.nome) + ' conectou. Voltei a falar por ele.'
                                           : aparelho(s.nome) + ' conectou. Se quiser que eu fale ou toque por ele, é só pedir.';
          toast(msg); avisarIlha(msg);
        });
        antes.forEach(function (s) {
          if (kn.indexOf(chave(s)) !== -1) return;
          var msg = chave(s) === escolhido ? aparelho(s.nome) + ' desconectou. Voltei a falar pelo som do PC.'
                                           : aparelho(s.nome) + ' desconectou.';
          toast(msg, 'info'); avisarIlha(msg);
        });
      }
      antes = agora;
      await aplicar(lista);
      sincronizarTela();
    }, 1500);
  }

  async function sincronizarTela() {
    if (!doc) return;
    var sel = doc.getElementById('saidaSomSelect');
    if (!sel) return;
    var lista = ultimaLista || await listar();
    var id = idAtual(lista);
    var opcoes = [{ id: '', nome: 'Som do PC' }].concat(umaPorAparelho(lista));
    sel.textContent = '';
    opcoes.forEach(function (s) {
      var o = doc.createElement('option');
      o.value = s.id; o.textContent = s.nome;
      if (s.id === id) o.selected = true;
      sel.appendChild(o);
    });
    desenharAba(lista, id);
  }

  function item(nome, tag) {
    var d = doc.createElement('div'); d.className = 'bt-item';
    var n = doc.createElement('span'); n.textContent = nome; d.appendChild(n);
    if (tag) { var t = doc.createElement('span'); t.className = 'bt-tag'; t.textContent = tag; d.appendChild(t); }
    return d;
  }
  async function desenharAba(lista, id) {
    var box = doc.getElementById('btLista');
    if (!box) return;
    box.textContent = '';
    var ext = umaPorAparelho(lista.filter(externa));
    if (!ext.length) box.appendChild(item('Nenhum fone ou caixinha conectado', ''));
    ext.forEach(function (s) { box.appendChild(item(aparelho(s.nome), s.id === id ? 'a Beka fala aqui' : '')); });
    var tit = doc.getElementById('btSpotifyTitulo'), sp = doc.getElementById('btSpotify');
    if (!tit || !sp) return;
    var P = raiz.SpotifyPlayer, devs = [];
    if (P && P.status && P.status().connected && typeof P.dispositivos === 'function') { try { devs = await P.dispositivos(); } catch (e) { devs = []; } }
    sp.textContent = '';
    devs.forEach(function (d) { if (d && d.name) sp.appendChild(item(d.name, d.is_active ? 'tocando' : '')); });
    tit.hidden = sp.hidden = !devs.length;
  }
  raiz.bekaAbrirBluetoothWindows = function () {
    var api = raiz.bekaSaidaSom;
    if (api && typeof api.abrirBluetooth === 'function') api.abrirBluetooth();
  };
  raiz.bekaAtualizarSaidasSom = function () { listar().then(sincronizarTela); };
  raiz.bekaSetSaidaSom = function (id) {
    var lista = ultimaLista || [];
    var s = lista.find(function (x) { return x.id === id; }) || null;
    guardarEscolha(s);
    aplicar().then(function () { toast(s ? 'A Beka agora fala por ' + aparelho(s.nome) + '.' : 'A Beka agora fala pelo som do PC.'); });
  };
  if (raiz.Acoes && raiz.Acoes.permitir) { raiz.Acoes.permitir('bekaSetSaidaSom'); raiz.Acoes.permitir('bekaAtualizarSaidasSom'); raiz.Acoes.permitir('bekaAbrirBluetoothWindows'); }

  function iniciar() {
    if (!md) return;
    listar().then(function (lista) { antes = umaPorAparelho(lista.filter(externa)); return aplicar(lista); }).then(sincronizarTela);
    try { md.addEventListener('devicechange', mudouAparelho); } catch (e) {}
  }

  raiz.BekaSaidaSom = Object.assign({}, Core, {
    listar: listar, escolher: escolher, registrar: registrar, saidaDe: saidaDe, aplicar: aplicar,
    escolhida: lerEscolha, iniciar: iniciar, sincronizarTela: sincronizarTela,
    _alvos: function () { return alvos.slice(); }
  });
  if (doc && md) iniciar();
})(typeof window !== 'undefined' ? window : globalThis);
