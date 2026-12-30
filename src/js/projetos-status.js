

var BekaProjetos = (function () {
  'use strict';
  var STATUS = { a_fazer: 'A fazer', em_andamento: 'Em andamento', concluido: 'Concluído' };
  var CHAVE = 'bk_proj_retrato', MAX = 3;

  function ativos() { return (BekaState.get('projects') || []).filter(function (p) { return !p.arquivado; }); }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function ehPropria(p) {
    return !!p && (/\bbeka\b|\bbeca\b/.test(norm(p.titulo)) || /beka/.test(norm(p.ghRepo || p.repo || '')));
  }
  var APELIDOS_FIXOS = [
    { teste: function (p) { return /sistema/.test(norm(p.titulo)); },
      apelidos: ['o sistema', 'sistema', 'sistema da empresa'] },
    { teste: ehPropria,
      apelidos: ['beka', 'beca', 'voce', 'voce mesma', 'seu sistema', 'teu sistema', 'o seu sistema', 'sua', 'seu app', 'seu codigo', 'a assistente', 'assistente', 'beka app'] },
    { teste: function (p) { return /portf|site/.test(norm(p.titulo)) || /portf/.test(norm(p.ghRepo || p.repo || '')); },
      apelidos: ['portfolio', 'portifolio', 'site', 'meu site', 'o site', 'site pessoal'] }
  ];
  function apelidos(p) {
    var out = [];
    APELIDOS_FIXOS.forEach(function (a) { if (a.teste(p)) out = out.concat(a.apelidos); });
    (Array.isArray(p.apelidos) ? p.apelidos : []).forEach(function (x) { out.push(x); });
    var vistos = {};
    return out.map(norm).filter(function (x) { if (!x || vistos[x]) return false; vistos[x] = true; return true; });
  }
  var VAZIAS = { o: 1, a: 1, os: 1, as: 1, do: 1, da: 1, de: 1, no: 1, na: 1, meu: 1, minha: 1, projeto: 1, quadro: 1, app: 1 };
  function palavras(t) { return norm(t).split(' ').filter(function (w) { return w && !VAZIAS[w]; }); }
  function parecidas(a, b) {
    if (a === b) return true;
    if (a.length >= 4 && b.length >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return true;
    if (Math.min(a.length, b.length) < 5) return false;
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) { m[i] = [i]; }
    for (j = 0; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length] <= 2;
  }

  function achar(lista, v) {
    lista = lista || ativos();
    if (v == null || String(v).trim() === '') return {};
    var bruto = String(v).replace(/^\s*projeto\s*:\s*/i, '');
    var porId = lista.filter(function (p) { return String(p.id) === bruto; });
    if (porId.length) return { projeto: porId[0] };
    var s = norm(bruto), so = palavras(bruto).join(' ');
    var um = function (l) { return l.length === 1 ? { projeto: l[0] } : l.length > 1 ? { duvida: l } : null; };
    var r = um(lista.filter(function (p) { return norm(p.titulo) === s || (so && palavras(p.titulo).join(' ') === so); }));
    if (r) return r;
    r = um(lista.filter(function (p) { var a = apelidos(p); return a.indexOf(s) !== -1 || (so && a.indexOf(so) !== -1); }));
    if (r) return r;
    if (!so) return {};
    r = um(lista.filter(function (p) { return norm(p.titulo).indexOf(so) !== -1; }));
    if (r) return r;

    var ditas = so.split(' '), melhor = 0, empatados = [];
    lista.forEach(function (p) {
      var dele = palavras(p.titulo).concat(apelidos(p).join(' ').split(' ')).filter(function (w) { return w && !VAZIAS[w]; });
      var pts = ditas.filter(function (w) { return dele.some(function (d) { return parecidas(w, d); }); }).length;
      if (pts > melhor) { melhor = pts; empatados = [p]; } else if (pts && pts === melhor) empatados.push(p);
    });
    return um(empatados) || {};
  }

  function listaParaPrompt() {
    return ativos().map(function (p) {
      var a = apelidos(p).slice(0, 6);
      return '"' + p.titulo + '"' + (ehPropria(p) ? ' (é VOCÊ, o seu próprio sistema)' : '') + ' [' + STATUS[statusDe(p)].toLowerCase() + ']' +
        (a.length ? ' (ela também chama de: ' + a.join(', ') + ')' : '');
    }).join('; ');
  }

  function statusDe(p) {
    if (STATUS[p.status]) return p.status;
    var fim = p.colunas && p.colunas[p.colunas.length - 1], cards = p.cards || [];
    var feitos = cards.filter(function (c) { return c.coluna === fim; }).length;
    var andando = cards.some(function (c) { return c.coluna !== (p.colunas || [])[0]; });
    return cards.length && feitos === cards.length ? 'concluido' : andando ? 'em_andamento' : 'a_fazer';
  }

  function mudar(id, status) {
    if (!STATUS[status]) return false;
    var achou = false;
    BekaState.set('projects', (BekaState.get('projects') || []).map(function (p) {
      if (p.id !== id) return p;
      achou = true;
      return Object.assign({}, p, { status: status });
    }));
    return achou;
  }

  function retrato() {
    var o = {};
    ativos().forEach(function (p) {
      var cards = {};
      (p.cards || []).forEach(function (c) { cards[c.id] = c.coluna; });
      o[p.id] = { status: statusDe(p), cards: cards };
    });
    return o;
  }

  function diferencas(antes) {
    var status = [], feitos = [], novos = [];
    ativos().forEach(function (p) {
      var a = antes[p.id];
      if (!a) return;
      var eu = ehPropria(p), nome = eu ? 'meu sistema' : p.titulo;
      if (a.status !== statusDe(p)) status.push(nome + ' passou para ' + STATUS[statusDe(p)].toLowerCase());
      var fim = p.colunas[p.colunas.length - 1];
      (p.cards || []).forEach(function (c) {
        if (c.gh) return;
        if (c.coluna === fim && a.cards[c.id] !== fim) feitos.push(c.titulo + ' ficou pronto no ' + nome);
        else if (!(c.id in a.cards)) novos.push(c.titulo + ' entrou no ' + nome);
      });
    });
    return status.concat(feitos, novos).slice(0, MAX);
  }

  function mudancasDoDia(hoje) {
    var g = null;
    try { g = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) {}
    if (!g || g.data !== hoje) {
      g = { data: hoje, anterior: g ? g.atual : null, atual: retrato() };
      try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch (e) {}
    } else {
      g.atual = retrato();
      try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch (e) {}
    }
    return g.anterior ? diferencas(g.anterior) : [];
  }

  function esc(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function nomesProprios() {
    var n = ativos().filter(ehPropria).map(function (p) { return p.titulo; }).concat(['Beka App', 'Beka', 'Beca']);
    return n.filter(function (x, i) { return x && n.indexOf(x) === i; }).sort(function (a, b) { return b.length - a.length; });
  }
  function ehMinha(t, nomes) {
    return /meu sistema/i.test(t) || nomes.some(function (n) {
      return new RegExp('(^|\\s)(do|no|da|na) ' + esc(n) + '(?=$|[\\s:(,;.])', 'i').test(t) || new RegExp('^' + esc(n) + ' passou para ', 'i').test(t);
    });
  }
  function emPrimeiraPessoa(t, nomes) {
    t = t.replace(/^meu sistema passou para /i, 'passei para ');
    nomes.forEach(function (n) {
      t = t.replace(new RegExp('^' + esc(n) + ' passou para ', 'i'), 'passei para ')
           .replace(new RegExp(' (do|no|da|na) ' + esc(n) + '(?=$|[\\s:(,;.])', 'gi'), '');
    });
    return t.replace(/ (do|no) meu sistema/gi, '');
  }

  function quando(c) {
    var t = c.colunaEm || (c.gh && c.gh.fechado ? Date.parse(c.gh.fechado) : 0) || 0;
    return isNaN(t) ? 0 : t;
  }
  function maisNovosPrimeiro(cards) {
    return (cards || []).map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) {
      return (quando(b.c) - quando(a.c)) || (((b.c.gh && b.c.gh.numero) || 0) - ((a.c.gh && a.c.gh.numero) || 0)) || (b.i - a.i);
    }).map(function (o) { return o.c; });
  }

  function emMeuSistema(t) {
    var nomes = nomesProprios();
    if (!ehMinha(t, nomes)) return t;
    nomes.forEach(function (n) {
      t = t.replace(new RegExp('^' + esc(n) + ' passou para ', 'i'), 'meu sistema passou para ')
           .replace(new RegExp(' (do|no|da|na) ' + esc(n) + '(?=$|[\\s:(,;.])', 'gi'), function (m, p) { return ' ' + (p === 'da' ? 'do' : p === 'na' ? 'no' : p) + ' meu sistema'; });
    });
    return t;
  }
  function fraseDoBriefing(novidades) {
    var nomes = nomesProprios();
    var minhas = novidades.filter(function (t) { return ehMinha(t, nomes); });
    var outras = novidades.filter(function (t) { return !ehMinha(t, nomes); });
    var partes = [];
    if (minhas.length) {
      partes.push('Tive ' + minhas.length + (minhas.length === 1 ? ' atualização' : ' atualizações') + ' no meu sistema: ' +
        minhas.map(function (t) { return emPrimeiraPessoa(t, nomes); }).join('; ') + '.');
    }
    if (outras.length) partes.push((minhas.length ? 'Nos outros projetos: ' : 'Nos projetos: ') + outras.join('; ') + '.');
    return partes.join(' ');
  }

  return { STATUS: STATUS, ativos: ativos, statusDe: statusDe, mudar: mudar, mudancasDoDia: mudancasDoDia,
           ehPropria: ehPropria, apelidos: apelidos, maisNovosPrimeiro: maisNovosPrimeiro, emMeuSistema: emMeuSistema, achar: achar, listaParaPrompt: listaParaPrompt, fraseDoBriefing: fraseDoBriefing };
})();
