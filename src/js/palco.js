

(function () {
  'use strict';

  var LARG = 352, VAO = 16;
  var TAG_RE = /\[[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ ,'’\-]{1,39}\](?!\()/g;
  var palco = null, legenda = null, atual = null, pendentes = [];

  function h(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null && txt !== '') e.textContent = String(txt);
    return e;
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    return e;
  }
  function depois(fn, ms) { var t = setTimeout(fn, ms); pendentes.push(t); return t; }

  function num(n) { return Math.round(+n || 0).toLocaleString('pt-BR'); }
  function reais(n) {
    try { return (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
    catch (e) { return 'R$ ' + (+n || 0).toFixed(2); }
  }
  function dolares(n) { return 'US$ ' + (+n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hojeISO() {
    if (typeof bekaHojeISO === 'function') return bekaHojeISO();
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dataDe(iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return p ? new Date(+p[1], +p[2] - 1, +p[3], 12) : null;
  }
  function maiuscula(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
  function dataLonga(iso) {
    var d = dataDe(iso);
    return d ? maiuscula(d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })) : '';
  }
  function dataCurta(iso) {
    var d = dataDe(iso);
    return d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
  }
  function diaSemanaCurto(iso) {
    var d = dataDe(iso);
    return d ? maiuscula(d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')) : '';
  }

  function nomeDoDia(iso) {
    var d = dataDe(iso), h0 = dataDe(hojeISO());
    if (!d || !h0) return '';
    var dif = Math.round((d - h0) / 86400000);
    return dif === 0 ? 'Hoje' : dif === 1 ? 'Amanhã' : dif === -1 ? 'Ontem' : dataCurta(iso);
  }
  function minutos(hhmm) { var m = /(\d{1,2}):(\d{2})/.exec(String(hhmm || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function agoraMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function norm(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

  var GRADIENTES = [
    'linear-gradient(135deg,#7aa7ff,#9b8cff)', 'linear-gradient(135deg,#5fd3b5,#4aa3ff)',
    'linear-gradient(135deg,#ffb36b,#ff7b9c)', 'linear-gradient(135deg,#a3b1c6,#7b8aa6)',
    'linear-gradient(135deg,#8be0a0,#4cc38a)'
  ];
  function gradiente(semente) {
    var t = String(semente || ''), n = 0;
    for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) >>> 0;
    return GRADIENTES[n % GRADIENTES.length];
  }

  function cartao(rotulo, cls) {
    var el = h('div', 'bkp-cena' + (cls ? ' ' + cls : ''));
    if (rotulo) {
      var r = h('div', 'bkp-rotulo');
      r.appendChild(h('i'));
      r.appendChild(h('span', null, rotulo));
      el.appendChild(r);
    }
    return el;
  }

  function contar(de, ate, ms, escrever, reduz) {
    if (reduz || de === ate) { escrever(ate); return; }
    var t0 = performance.now();
    (function passo(t) {
      var p = Math.min(1, (t - t0) / ms);
      escrever(p < 1 ? de + (ate - de) * (1 - Math.pow(1 - p, 3)) : ate);
      if (p < 1) requestAnimationFrame(passo);
    })(t0);
  }
  function nota(el, txt) { if (txt) { el.appendChild(h('div', 'bkp-nota', txt)); el.classList.add('bkp-tem-nota'); } }

  function medida(rotulo, cls, c) {
    var el = cartao(rotulo, cls), numero = h('div', 'bkp-ag-num'), spans = [];
    if (c.prefixo) numero.appendChild(document.createTextNode(c.prefixo));
    c.nums.forEach(function (n, i) {
      if (i) numero.appendChild(document.createTextNode('/'));
      var sp = h('span', null, num(n.antes != null ? n.antes : n.v));
      spans.push(sp); numero.appendChild(sp);
    });
    if (c.unidade) numero.appendChild(h('small', null, c.unidade));
    el.appendChild(numero);
    if (c.sub) el.appendChild(h('div', 'bkp-ag-meta', c.sub));
    var enche = null;
    if (c.barra != null) {
      var barra = h('div', 'bkp-barra'); enche = h('div', 'bkp-barra-enche');
      if (c.barraAntes != null) enche.style.width = Math.round(c.barraAntes * 100) + '%';
      barra.appendChild(enche); el.appendChild(barra);
    }
    if (c.delta) el.appendChild(h('div', 'bkp-delta', c.delta));
    return { el: el, aoEntrar: function (reduz) {
      if (enche) enche.style.width = Math.round(c.barra * 100) + '%';
      c.nums.forEach(function (n, i) { contar(n.antes != null ? n.antes : n.v, n.v, 1200, function (v) { spans[i].textContent = num(v); }, reduz); });
    } };
  }

  var CENAS = {
    batimentos: function (d) {
      var bpm = Math.round(+d.bpm || 0), antes = d.antes == null ? null : Math.round(+d.antes || 0);
      return medida('Batimentos', 'bkp-medida', { nums: [{ v: bpm, antes: antes }], unidade: 'bpm', sub: (d.data === hojeISO() ? 'hoje' : dataCurta(d.data)) + (d.hora ? ' às ' + d.hora : '') + ' · ' + (bpm < 60 ? 'abaixo de 60' : bpm <= 100 ? 'faixa normal em repouso' : 'acima de 100'),
        delta: antes != null && antes !== bpm ? (bpm > antes ? '+' : '−') + Math.abs(bpm - antes) + ' bpm' : null });
    },
    pressao: function (d) {
      var s1 = Math.round(+d.sis || 0), s2 = Math.round(+d.dia || 0);
      return medida('Pressão arterial', 'bkp-medida', { nums: [{ v: s1, antes: d.antes_sis == null ? null : +d.antes_sis }, { v: s2, antes: d.antes_dia == null ? null : +d.antes_dia }], unidade: 'mmHg',
        sub: (d.data === hojeISO() ? 'hoje' : dataCurta(d.data)) + (d.hora ? ' às ' + d.hora : '') + (d.classe ? ' · ' + d.classe : '') });
    },
    calorias: function (d) {
      var k = Math.round(+d.kcal || 0), meta = Math.round(+d.meta || 0) > 0 ? Math.round(+d.meta) : 500, antes = d.antes == null ? null : Math.round(+d.antes || 0);
      return medida('Calorias de hoje', 'bkp-medida', { nums: [{ v: k, antes: antes }], unidade: 'kcal', sub: 'de ' + num(meta) + ' kcal',
        barra: Math.min(1, k / meta), barraAntes: antes == null ? null : Math.min(1, antes / meta), delta: antes != null && antes !== k ? (k > antes ? '+' : '−') + num(Math.abs(k - antes)) + ' kcal' : null });
    },
    meditacao: function (d) {
      var m = Math.round(+d.hoje || 0), antes = d.antes == null ? null : Math.round(+d.antes || 0);
      return medida('Meditação de hoje', 'bkp-medida', { nums: [{ v: m, antes: antes }], unidade: 'min', sub: num(d.semana) + ' min esta semana',
        delta: antes != null && antes !== m ? (m > antes ? '+' : '−') + Math.abs(m - antes) + ' min' : null });
    },
    ciclo: function (d) {
      var dia = Math.round(+d.dia || 0), ciclo = Math.round(+d.ciclo || 28), antes = d.antes_dia == null ? null : Math.round(+d.antes_dia);
      return medida('Ciclo · ' + (d.fase || ''), 'bkp-medida', { nums: [{ v: dia, antes: antes }], unidade: '/ ' + ciclo, prefixo: 'Dia ',
        sub: d.atraso ? d.atraso + ' dia' + (d.atraso > 1 ? 's' : '') + ' de atraso' : d.faltam === 1 ? 'próximo período amanhã' : 'próximo período em ' + d.faltam + ' dias', barra: Math.min(1, dia / ciclo), barraAntes: antes == null ? null : Math.min(1, antes / ciclo) });
    },

    clima: function (d) {
      var el = cartao('Clima' + (d.cidade ? ' · ' + d.cidade : ''), 'bkp-clima');
      var corpo = h('div', 'bkp-cl-corpo');
      corpo.appendChild(iconeDoClima(d.icone, 'bkp-cl-ico'));
      var numero = h('div', 'bkp-ag-num');
      numero.appendChild(h('span', null, String(Math.round(+d.temp || 0))));
      numero.appendChild(h('small', null, '°C'));
      corpo.appendChild(numero);
      var info = h('div', 'bkp-cl-info');
      info.appendChild(h('div', 'bkp-cl-desc', d.descricao || ''));
      var faixa = [];
      if (d.max != null) faixa.push('máx ' + d.max + '°');
      if (d.min != null) faixa.push('mín ' + d.min + '°');
      if (faixa.length) info.appendChild(h('div', 'bkp-pill-suave', faixa.join(' · ')));
      corpo.appendChild(info);
      el.appendChild(corpo);

      var det = h('div', 'bkp-cl-det');
      [['Sensação', d.sensacao != null ? d.sensacao + '°' : null], ['Umidade', d.umidade != null ? d.umidade + '%' : null],
       ['Vento', d.vento || null], ['Chuva', d.chuva != null ? d.chuva + '%' : null]].forEach(function (p) {
        if (p[1] == null) return;
        var c = h('div', 'bkp-cl-item');
        c.appendChild(h('span', null, p[0]));
        c.appendChild(h('b', null, p[1]));
        det.appendChild(c);
      });
      if (det.children.length) el.appendChild(det);

      var horas = Array.isArray(d.horas) ? d.horas.slice(0, 4) : [];
      if (horas.length) {
        var lh = h('div', 'bkp-cl-horas');
        horas.forEach(function (x) {
          var c = h('div', 'bkp-cl-hora');
          c.appendChild(h('span', 'bkp-cl-h', x.hora || ''));
          c.appendChild(iconeDoClima(x.icone, 'bkp-cl-ico-p'));
          c.appendChild(h('b', null, (x.temp != null ? x.temp : '–') + '°'));
          if (x.chuva != null && x.chuva >= 10) c.appendChild(h('span', 'bkp-cl-chuva', x.chuva + '%'));
          lh.appendChild(c);
        });
        el.appendChild(lh);
      }
      return { el: el };
    },

    agua: function (d) {
      var ml = Math.max(0, Math.round(+d.ml || 0)), meta = Math.round(+d.meta || 0) > 0 ? Math.round(+d.meta) : 2000;
      var antes = d.antes == null ? null : Math.max(0, Math.round(+d.antes || 0));
      var el = cartao('Água de hoje', 'bkp-agua');
      var corpo = h('div', 'bkp-ag-corpo'), copo = h('div', 'bkp-copo'), liq = h('div', 'bkp-liquido');
      if (antes != null) liq.style.height = Math.min(100, Math.round(antes / meta * 100)) + '%';
      copo.appendChild(liq);
      var info = h('div'), numero = h('div', 'bkp-ag-num'), valor = h('span', null, antes != null ? num(antes) : '0');
      numero.appendChild(valor); numero.appendChild(h('small', null, 'ml'));
      info.appendChild(numero);
      info.appendChild(h('div', 'bkp-ag-meta', 'de ' + num(meta) + ' ml'));
      info.appendChild(h('div', 'bkp-pill-suave', ml < meta ? 'faltam ' + num(meta - ml) + ' ml' : 'meta do dia cumprida'));
      if (antes != null && ml !== antes) info.appendChild(h('div', 'bkp-delta', (ml > antes ? '+' : '−') + num(Math.abs(ml - antes)) + ' ml'));
      corpo.appendChild(copo); corpo.appendChild(info);
      el.appendChild(corpo);
      return { el: el, aoEntrar: function (reduz) {
        liq.style.height = Math.min(100, Math.round(ml / meta * 100)) + '%';
        contar(antes != null ? antes : 0, ml, 1400, function (v) { valor.textContent = num(v); }, reduz);
      } };
    },

    treinos_semana: function (d) {
      var dias = Array.isArray(d.dias) ? d.dias.slice(-7) : [];
      if (!dias.length) return null;
      var feitos = dias.filter(function (x) { return x.treinou; });
      var el = cartao('Treinos · últimos 7 dias', 'bkp-treinos');

      var mu = d.mudou && dias.filter(function (x) { return x.data === d.mudou.data; })[0], bolaMu = null, diaMu = null;
      var totalAntes = mu ? feitos.length - (d.mudou.depois ? 1 : 0) + (d.mudou.antes ? 1 : 0) : feitos.length;
      var notaEl = h('div', 'bkp-nota', feitos.length + ' de ' + dias.length + ' dias');
      if (mu) notaEl.textContent = Math.max(0, totalAntes) + ' de ' + dias.length + ' dias';
      el.appendChild(notaEl); el.classList.add('bkp-tem-nota');
      var grade = h('div', 'bkp-tr-grade'), hoje = hojeISO();
      dias.forEach(function (x) {
        var inicial = mu && x === mu ? !!d.mudou.antes : x.treinou;
        var c = h('div', 'bkp-tr-dia' + (inicial ? ' on' : '') + (x.data === hoje ? ' hoje' : ''));
        var bola = h('div', 'bkp-tr-bola', inicial ? '✓' : '');
        if (mu && x === mu) { bolaMu = bola; diaMu = c; }
        c.appendChild(bola);
        c.appendChild(h('div', 'bkp-tr-nome', diaSemanaCurto(x.data) || String(x.dia || '').slice(0, 3)));
        grade.appendChild(c);
      });
      el.appendChild(grade);
      var lista = h('div', 'bkp-tr-lista');
      feitos.slice(-3).forEach(function (x) {
        var g = (x.grupos || []).join(', ');
        var l = h('div', 'bkp-tr-linha');
        l.appendChild(h('b', null, diaSemanaCurto(x.data) || x.dia));
        l.appendChild(document.createTextNode(g ? ' · ' + g : ' · treino marcado'));
        lista.appendChild(l);
      });
      if (!feitos.length) lista.appendChild(h('div', 'bkp-vazio', 'Nenhum treino marcado nesses dias.'));
      el.appendChild(lista);
      if (mu) return { el: el, temNota: true, aoEntrar: function (reduz) {
        diaMu.classList.toggle('on', !!d.mudou.depois); bolaMu.textContent = d.mudou.depois ? '✓' : '';
        if (!reduz) bolaMu.classList.add('bkp-pop');
        contar(Math.max(0, totalAntes), feitos.length, 600, function (v) { notaEl.textContent = Math.round(v) + ' de ' + dias.length + ' dias'; }, reduz);
      } };
      return { el: el, temNota: true };
    },

    sono: function (d) {
      var horas = Math.max(0, +d.horas || 0), hh = Math.floor(horas), mm = Math.round((horas - hh) * 60);
      if (mm === 60) { hh++; mm = 0; }
      var el = cartao('Sono · ' + (nomeDoDia(d.data) === 'Hoje' ? 'esta noite' : 'noite até ' + dataCurta(d.data)), 'bkp-sono');
      var numero = h('div', 'bkp-ag-num');
      var antesH = d.antes_horas == null ? null : Math.max(0, +d.antes_horas || 0);
      var nH = h('span'), nM = h('span');
      var escreverHoras = function (v) {
        var h2 = Math.floor(v), m2 = Math.round((v - h2) * 60);
        if (m2 === 60) { h2++; m2 = 0; }
        nH.textContent = String(h2);
        nM.textContent = '';
        if (m2) { nM.appendChild(document.createTextNode(' ' + String(m2).padStart(2, '0'))); nM.appendChild(h('small', null, 'min')); }
      };
      numero.appendChild(nH); numero.appendChild(h('small', null, 'h')); numero.appendChild(nM);
      escreverHoras(antesH != null ? antesH : horas);
      el.appendChild(numero);
      var partes = [];
      if (d.dormiu) partes.push('dormiu ' + String(d.dormiu).slice(0, 16));
      if (d.acordou) partes.push('acordou ' + String(d.acordou).slice(0, 16));
      if (partes.length) el.appendChild(h('div', 'bkp-ag-meta', partes.join(' · ')));
      var barra = h('div', 'bkp-barra'), enche = h('div', 'bkp-barra-enche');
      barra.appendChild(enche);
      el.appendChild(barra);
      el.appendChild(h('div', 'bkp-legenda-barra', horas >= 7 ? 'dentro das 7 a 9 horas recomendadas' : 'abaixo das 7 horas recomendadas'));
      return { el: el, aoEntrar: function (reduz) {
        enche.style.width = Math.min(100, Math.round(horas / 9 * 100)) + '%';
        if (antesH != null) contar(antesH, horas, 1200, escreverHoras, reduz);
      } };
    },

    noticia: function (d, deixa, a) {
      a.noticias++;
      var total = a.tipos.filter(function (t) { return t === 'noticia'; }).length || a.noticias;
      var el = cartao(null, 'bkp-noticia');
      var img = h('div', 'bkp-n-imagem');
      img.style.background = gradiente(d.titulo);
      if (d.imagem && /^https:\/\//i.test(String(d.imagem))) {
        var im = document.createElement('img');
        im.alt = '';
        im.referrerPolicy = 'no-referrer';
        im.addEventListener('error', function () { im.remove(); });
        im.src = String(d.imagem);
        img.appendChild(im);
      }
      img.appendChild(h('span', 'bkp-chip', total > 1 ? 'Notícia ' + Math.min(a.noticias, total) + ' de ' + total : 'Notícia'));
      el.appendChild(img);
      var txt = h('div', 'bkp-n-txt');
      var fonte = [d.fonte, d.data].filter(Boolean).join(' · ');
      if (fonte) txt.appendChild(h('div', 'bkp-n-fonte', fonte));
      txt.appendChild(h('h3', null, d.titulo || 'Notícia'));
      if (d.resumo) txt.appendChild(h('p', null, d.resumo));
      el.appendChild(txt);
      return { el: el };
    },

    agenda_evento: function (d) {
      var itens = (Array.isArray(d.dia) ? d.dia : typeof agendaItensDoDia === 'function' ? (agendaItensDoDia(d.data) || []) : []).map(itemDaAgenda);
      var achou = itens.filter(function (x) { return x.id === d.id; })[0];
      if (!achou) {
        achou = { id: d.id, titulo: d.titulo, hora: d.dia_inteiro ? '' : (d.hora || ''), fim: d.fim || '', tipo: 'evento' };
        itens.push(achou);
        itens.sort(function (x, y) { return (x.hora || '00:00') < (y.hora || '00:00') ? -1 : 1; });
      }
      return { el: cenaDoDia(d.data, itens, achou) };
    },

    agenda_dia: function (d) {
      var itens = (Array.isArray(d.itens) ? d.itens : []).map(itemDaAgenda);
      var hoje = d.data === hojeISO(), agora = agoraMin();

      var dest = hoje ? itens.filter(function (x) { var p = periodo(x); return p && p[0] <= agora && agora < p[1]; })[0] : null;
      return { el: cenaDoDia(d.data, itens, dest || null) };
    },

    agenda_semana: function (d) {
      var dias = Array.isArray(d.dias) ? d.dias.slice(0, 7) : [];
      if (!dias.length) return null;
      var el = cartao('Agenda · 7 dias', 'bkp-semana'), hoje = hojeISO();
      dias.forEach(function (x) {
        var l = h('div', 'bkp-se-dia' + (x.data === hoje ? ' hoje' : '') + (x.total ? '' : ' livre'));
        var q = h('div', 'bkp-se-qd');
        q.appendChild(h('b', null, diaSemanaCurto(x.data)));
        q.appendChild(h('span', null, (dataDe(x.data) || new Date()).getDate()));
        l.appendChild(q);
        var t = (x.titulos || []).slice(0, 2).join(' · ');
        l.appendChild(h('div', 'bkp-se-txt', x.total ? t : 'livre'));
        if (x.total) l.appendChild(h('span', 'bkp-se-n', x.total));
        el.appendChild(l);
      });
      return { el: el };
    },

    tarefa: function (d) {
      var el = cartao('Tarefa' + (d.data ? ' · ' + nomeDoDia(d.data) : ''), 'bkp-tarefa');
      var l = h('div', 'bkp-ta-linha' + (d.concluida ? ' feita' : ''));
      l.appendChild(h('span', 'bkp-ta-check', d.concluida ? '✓' : ''));
      var c = h('div');
      c.appendChild(h('div', 'bkp-ta-titulo', d.titulo || 'Tarefa'));
      var sub = [];
      if (d.data) sub.push(dataLonga(d.data));
      if (d.hora) sub.push('às ' + d.hora);
      if (sub.length) c.appendChild(h('div', 'bkp-sub', sub.join(' · ')));
      l.appendChild(c);
      el.appendChild(l);
      el.appendChild(h('div', d.concluida ? 'bkp-pill-verde' : 'bkp-pill-suave', d.concluida ? 'Concluída' : 'Pendente'));
      return { el: el };
    },

    tarefas_dia: function (d) {
      var el = cartao('Tarefas · Hoje', 'bkp-tarefas');
      var itens = Array.isArray(d.itens) ? d.itens : [];
      var lista = h('div', 'bkp-tl-lista');
      var viram = [];
      itens.slice(0, 5).forEach(function (t) {
        var inicial = t.antes_feita == null ? !!t.feita : !!t.antes_feita;
        var l = h('div', 'bkp-tl-linha' + (inicial ? ' feita' : ''));
        var chk = h('span', 'bkp-ta-check', inicial ? '✓' : '');
        l.appendChild(chk);
        if ('antes_feita' in t && (t.antes_feita == null || !!t.antes_feita !== !!t.feita)) viram.push({ l: l, chk: chk, feita: !!t.feita, nova: t.antes_feita == null });
        var c = h('div');
        c.appendChild(h('div', 'bkp-tl-titulo', t.titulo || 'Tarefa'));
        var sub = [];
        if (t.atrasada) sub.push('atrasada');
        if (t.hora) sub.push('às ' + t.hora);
        if (t.origem === 'trabalho') sub.push('trabalho');
        if (sub.length) c.appendChild(h('div', 'bkp-sub', sub.join(' · ')));
        l.appendChild(c);
        lista.appendChild(l);
      });
      if (!itens.length) lista.appendChild(h('div', 'bkp-vazio', 'Nenhuma tarefa para hoje.'));
      el.appendChild(lista);
      var total = +d.total || itens.length;
      var pilula = null;
      if (total) {
        pilula = h('div', +d.feitas === total ? 'bkp-pill-verde' : 'bkp-pill-suave',
          (+d.feitas || 0) + ' de ' + total + ' feitas' + (total > 5 ? ' · + ' + (total - 5) + ' na lista' : ''));
        el.appendChild(pilula);
      }
      if (viram.length) return { el: el, aoEntrar: function (reduz) {
        viram.forEach(function (v) {
          v.l.classList.toggle('feita', v.feita); v.chk.textContent = v.feita ? '✓' : '';
          if (!reduz) (v.nova ? v.l : v.chk).classList.add('bkp-pop');
        });
      } };
      return { el: el };
    },

    email_resumo: function (d) {
      var el = cartao('E-mail · Prioridade', 'bkp-email-resumo');
      var corpo = h('div', 'bkp-er-corpo'), numero = h('div', 'bkp-ag-num');
      numero.appendChild(h('span', null, String(+d.importantes || 0)));
      numero.appendChild(h('small', null, (+d.importantes === 1) ? 'importante' : 'importantes'));
      corpo.appendChild(numero);
      el.appendChild(corpo);
      el.appendChild(h('div', 'bkp-sub', +d.importantes ? '' : 'Nada pedindo atenção agora.'));
      if (+d.nao_lidos) el.appendChild(h('div', 'bkp-pill-suave', d.nao_lidos + (+d.nao_lidos === 1 ? ' não lido comum' : ' não lidos comuns')));
      return { el: el };
    },

    email: function (d) {
      var el = cartao('E-mail' + (d.nao_lido ? ' · não lido' : ''), 'bkp-email');
      var conta = String(d.conta || '');
      if (conta) {
        el.appendChild(h('div', 'bkp-nota' + (/prof/i.test(conta) ? ' roxa' : ''), /prof/i.test(conta) ? 'Profissional' : /pess/i.test(conta) ? 'Pessoal' : conta));
        el.classList.add('bkp-tem-nota');
      }
      var nome = String(d.remetente || '').replace(/<[^>]*>/g, '').replace(/"/g, '').trim() || String(d.remetente || '');
      var topo = h('div', 'bkp-em-topo');
      topo.appendChild(h('div', 'bkp-em-avatar', (nome.match(/[A-Za-zÀ-ÿ0-9]/) || ['?'])[0].toUpperCase()));
      var quem = h('div');
      quem.appendChild(h('div', 'bkp-em-nome', nome || 'Remetente'));
      if (d.data) quem.appendChild(h('div', 'bkp-sub', d.data));
      topo.appendChild(quem);
      el.appendChild(topo);
      el.appendChild(h('div', 'bkp-em-assunto', d.assunto || '(sem assunto)'));
      if (d.trecho) el.appendChild(h('p', 'bkp-em-trecho', d.trecho));
      return { el: el, temNota: !!conta };
    },

    whatsapp: function (d) {
      var el = cartao('WhatsApp · sem resposta', 'bkp-email bkp-wa');
      var conta = d.conta === 'trabalho' ? 'Trabalho' : 'Pessoal';
      el.appendChild(h('div', 'bkp-nota' + (d.conta === 'trabalho' ? ' roxa' : ''), conta));
      el.classList.add('bkp-tem-nota');
      var nome = String(d.nome || '').trim() || 'Contato';
      var topo = h('div', 'bkp-em-topo');
      topo.appendChild(h('div', 'bkp-em-avatar', (nome.match(/[A-Za-zÀ-ÿ0-9]/) || ['?'])[0].toUpperCase()));
      var quem = h('div');
      quem.appendChild(h('div', 'bkp-em-nome', nome));
      quem.appendChild(h('div', 'bkp-sub', (d.grupo ? 'Grupo · ' : '') + 'há ' + (d.quando || '?') + (+d.nao_lidas > 1 ? ' · ' + d.nao_lidas + ' mensagens' : '')));
      topo.appendChild(quem);
      el.appendChild(topo);
      el.appendChild(h('p', 'bkp-em-trecho', d.texto || '(mensagem sem texto: foto, áudio ou figurinha)'));
      var selos = h('div', 'bkp-wa-selos');
      selos.appendChild(h('span', 'bkp-pill-suave', 'Sem visualizar'));
      selos.appendChild(h('span', 'bkp-pill-suave', 'Sem responder'));
      el.appendChild(selos);
      return { el: el, temNota: true };
    },

    financeiro: function (d) {
      var p = /^(\d{4})-(\d{2})$/.exec(String(d.mes || ''));
      var mes = p ? new Date(+p[1], +p[2] - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : '';
      var el = cartao('Financeiro' + (mes ? ' · ' + mes : ''), 'bkp-fin');
      var grade = h('div', 'bkp-fi-grade');
      [['Entradas', d.receitas, 'ent'], ['Saídas', d.despesas, 'sai'], ['Saldo', d.saldo, (+d.saldo || 0) < 0 ? 'neg' : 'sal']].forEach(function (x) {
        var c = h('div', 'bkp-fi-item ' + x[2]);
        c.appendChild(h('div', 'bkp-sub', x[0]));
        c.appendChild(h('div', 'bkp-fi-valor', reais(x[1])));
        grade.appendChild(c);
      });
      el.appendChild(grade);
      var cats = Array.isArray(d.categorias) ? d.categorias.slice(0, 4) : [];
      var barras = [];
      cats.forEach(function (c) {
        var l = h('div', 'bkp-fi-cat');
        var t = h('div', 'bkp-fi-cat-t');
        t.appendChild(h('span', null, c.nome));
        t.appendChild(h('span', null, reais(c.total) + ' · ' + Math.round(+c.pct || 0) + '%'));
        l.appendChild(t);
        var b = h('div', 'bkp-barra'), e = h('div', 'bkp-barra-enche');
        b.appendChild(e); l.appendChild(b);
        barras.push([e, Math.max(2, Math.min(100, Math.round(+c.pct || 0)))]);
        el.appendChild(l);
      });
      return { el: el, aoEntrar: function () { barras.forEach(function (x) { x[0].style.width = x[1] + '%'; }); } };
    },

    consumo: function (d) {
      var el = cartao('Consumo do mês', 'bkp-consumo');
      var temSaldo = d.recargas_usd > 0;
      var pct = temSaldo ? Math.max(0, Math.min(100, (+d.saldo_usd || 0) / d.recargas_usd * 100)) : 0;
      var corpo = h('div', 'bkp-co-corpo' + (temSaldo ? '' : ' sem-anel'));
      var R = 46, C = 2 * Math.PI * R;
      var svg = s('svg', { width: 120, height: 120, viewBox: '0 0 120 120', 'aria-hidden': 'true' });
      svg.appendChild(s('circle', { cx: 60, cy: 60, r: R, 'class': 'bkp-co-trilho' }));
      var arco = s('circle', { cx: 60, cy: 60, r: R, 'class': 'bkp-co-arco ' + (pct < 10 ? 'alto' : pct < 30 ? 'medio' : 'ok'),
        'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': C.toFixed(1), transform: 'rotate(-90 60 60)' });
      svg.appendChild(arco);
      var anel = h('div', 'bkp-co-anel');
      anel.appendChild(svg);
      anel.appendChild(h('div', 'bkp-co-pct', Math.round(pct) + '%'));
      if (temSaldo) corpo.appendChild(anel);
      var info = h('div');
      info.appendChild(h('div', 'bkp-co-valor', dolares(d.gasto_usd)));
      info.appendChild(h('div', 'bkp-ag-meta', temSaldo ? 'gastos no mês · saldo do Claude: ' + dolares(Math.max(0, +d.saldo_usd || 0)) : 'gastos no mês'));
      if (d.previsao_usd) info.appendChild(h('div', 'bkp-pill-suave', 'previsão: ' + dolares(d.previsao_usd)));
      corpo.appendChild(info);
      el.appendChild(corpo);
      return { el: el, aoEntrar: function () { arco.style.strokeDashoffset = (C * (1 - Math.min(100, pct) / 100)).toFixed(1); } };
    },

    trabalho_horario: function (d) {
      var per = (Array.isArray(d.periodos) ? d.periodos : []).map(function (p) {
        return { ini: minutos(p.inicio), fim: minutos(p.fim), inicio: p.inicio, final: p.fim, pausa: p.tipo === 'intervalo' };
      }).filter(function (p) { return p.ini != null && p.fim != null && p.fim > p.ini; });
      if (!per.length) return null;
      var el = cartao('Expediente · ' + (d.empresa || 'trabalho'), 'bkp-trab');
      if (d.horas) nota(el, d.horas + ' por dia');
      var ini = Math.min.apply(null, per.map(function (p) { return p.ini; }));
      var fim = Math.max.apply(null, per.map(function (p) { return p.fim; }));
      var agora = agoraMin(), linha = h('div', 'bkp-tb-linha');
      per.forEach(function (p) {
        var seg = h('div', 'bkp-tb-seg' + (p.pausa ? ' pausa' : '') + (agora >= p.ini && agora < p.fim ? ' agora' : ''));
        seg.style.left = ((p.ini - ini) / (fim - ini) * 100).toFixed(2) + '%';
        seg.style.width = ((p.fim - p.ini) / (fim - ini) * 100).toFixed(2) + '%';
        linha.appendChild(seg);
      });
      if (agora > ini && agora < fim) {
        var mk = h('div', 'bkp-tb-agora');
        mk.style.left = ((agora - ini) / (fim - ini) * 100).toFixed(2) + '%';
        linha.appendChild(mk);
      }
      el.appendChild(linha);
      var horas = h('div', 'bkp-tb-horas');
      horas.appendChild(h('span', null, per[0].inicio));
      horas.appendChild(h('span', null, per[per.length - 1].final));
      el.appendChild(horas);
      var lista = h('div', 'bkp-tb-lista');
      per.slice(0, 5).forEach(function (p) {
        var l = h('div', 'bkp-tb-item' + (p.pausa ? ' pausa' : ''));
        l.appendChild(h('i'));
        l.appendChild(h('span', null, p.inicio + ' – ' + p.final));
        l.appendChild(h('span', 'bkp-sub', p.pausa ? 'intervalo' : 'trabalho'));
        lista.appendChild(l);
      });
      el.appendChild(lista);
      return { el: el, temNota: true };
    },

    projetos_concluido: function (d) {
      var el = cartao('Projetos · Concluído', 'bkp-tarefas'), lista = h('div', 'bkp-tl-lista'), itens = Array.isArray(d.itens) ? d.itens : [];
      itens.forEach(function (t) {
        var l = h('div', 'bkp-tl-linha feita'), c = h('div');
        l.appendChild(h('span', 'bkp-ta-check', '✓'));
        c.appendChild(h('div', 'bkp-tl-titulo', t.titulo || 'Card'));
        if (t.projeto) c.appendChild(h('div', 'bkp-sub', t.projeto));
        l.appendChild(c); lista.appendChild(l);
      });
      el.appendChild(lista);
      if (+d.total > itens.length) el.appendChild(h('div', 'bkp-pill-suave', '+ ' + (d.total - itens.length) + ' concluídos'));
      return { el: el };
    },

    card_projeto: function (d) {
      var el = cartao('Projeto' + (d.projeto ? ' · ' + d.projeto : ''), 'bkp-projeto');
      if (d.coluna) nota(el, d.coluna);
      el.appendChild(h('div', 'bkp-pj-titulo', d.titulo || 'Card'));
      var linha = h('div', 'bkp-pj-linha');
      var pr = norm(d.prioridade);
      if (pr) linha.appendChild(h('span', 'bkp-pj-prio ' + (/alt|urg/.test(pr) ? 'alta' : /baix/.test(pr) ? 'baixa' : 'media'), 'Prioridade ' + String(d.prioridade).toLowerCase()));
      if (d.prazo) linha.appendChild(h('span', 'bkp-pill-suave', 'prazo ' + (dataDe(d.prazo) ? nomeDoDia(d.prazo) : String(d.prazo).slice(0, 20))));
      if (linha.childNodes.length) el.appendChild(linha);
      return { el: el, temNota: !!d.coluna };
    }
  };

  function iconeDoClima(nome, classe) {
    var s = h('span', classe);
    s.setAttribute('aria-hidden', 'true');
    if (typeof bekaClimaIcone === 'function') s.innerHTML = bekaClimaIcone(String(nome || 'nuvem'), 'bkp-cl-svg');
    return s;
  }

  function itemDaAgenda(x) {
    return { id: x.id || null, titulo: x.titulo || '(sem título)', hora: x.hora || '', fim: x.fim || '',
             tipo: x.tipo === 'tarefa' ? 'tarefa' : 'evento', concluida: !!x.concluida, local: x.local || '',

             cor: x.origem === 'google' && typeof _agContaDe === 'function' ? (_agContaDe(x.conta) || {}).cor || '' : '' };
  }
  function periodo(x) {
    var a = minutos(x.hora), b = minutos(x.fim);
    if (a == null) return null;
    return [a, b != null && b > a ? b : a + 60];
  }

  function cenaDoDia(iso, itens, destaque, marcavel) {
    var hoje = iso === hojeISO(), agora = agoraMin();
    var el = cartao('Agenda · ' + nomeDoDia(iso), 'bkp-agenda');
    el.appendChild(h('div', 'bkp-a-dia', dataLonga(iso)));
    var k = destaque ? itens.indexOf(destaque) : -1, i0 = 0;
    if (itens.length > 5 && k >= 0) i0 = Math.max(0, Math.min(k - 2, itens.length - 5));
    var lista = h('div', 'bkp-a-lista');
    itens.slice(i0, i0 + 5).forEach(function (it) {
      var p = periodo(it), dest = it === destaque;
      var passou = hoje && p && p[1] <= agora, rolando = hoje && p && p[0] <= agora && agora < p[1];
      var l = h('div', 'bkp-ev' + (dest ? ' dest' : passou ? ' passou' : '') + (it.concluida ? ' feita' : ''));
      var hr = h('div', 'bkp-ev-h', it.hora || (it.tipo === 'tarefa' ? 'tarefa' : 'dia todo'));
      if (it.cor) hr.style.color = it.cor;
      l.appendChild(hr);
      var c = h('div');
      var n = h('div', 'bkp-ev-n', it.titulo);
      if (dest && rolando) n.appendChild(h('span', 'bkp-pilula', 'AGORA'));
      c.appendChild(n);
      var sub = [];
      if (it.fim) sub.push('até ' + it.fim);
      if (it.local) sub.push(it.local);
      if (it.tipo === 'tarefa' && it.hora) sub.push(it.concluida ? 'tarefa feita' : 'tarefa');
      if (sub.length) c.appendChild(h('div', 'bkp-sub', sub.join(' · ')));
      l.appendChild(c);
      if (marcavel && it.tipo === 'tarefa' && it.id) {
        var b = h('button', 'bkp-ta-check', it.concluida ? '✓' : '');
        b.type = 'button';
        [['data-ag-acao', 'tarefa'], ['data-id', it.id], ['role', 'checkbox'], ['aria-checked', String(it.concluida)],
         ['aria-label', (it.concluida ? 'Desmarcar: ' : 'Concluir: ') + it.titulo]].forEach(function (a) { b.setAttribute(a[0], a[1]); });
        l.classList.add('marcavel');
        l.appendChild(b);
      }
      lista.appendChild(l);
    });
    if (!itens.length) lista.appendChild(h('div', 'bkp-vazio', hoje ? 'Nada na agenda hoje.' : 'Nada marcado neste dia.'));
    el.appendChild(lista);
    if (itens.length > 5) el.appendChild(h('div', 'bkp-mais', '+ ' + (itens.length - 5) + ' no dia'));
    return el;
  }

  window.bekaCartaoAgenda = function (iso, brutos, marcavel) {
    var itens = (brutos || []).map(itemDaAgenda), agora = agoraMin();
    var dest = iso === hojeISO() ? itens.filter(function (x) { var p = periodo(x); return p && p[0] <= agora && agora < p[1]; })[0] : null;
    return cenaDoDia(iso, itens, dest || null, marcavel);
  };

  function montar() {
    if (palco) return;
    palco = h('div', 'bk-palco');
    palco.id = 'bkPalco';
    palco.setAttribute('role', 'region');
    palco.setAttribute('aria-label', 'O que a Beka está mostrando');
    palco.setAttribute('aria-live', 'polite');
    legenda = h('div', 'bk-palco-legenda');
    legenda.id = 'bkPalcoLegenda';
    legenda.setAttribute('aria-hidden', 'true');
    document.body.appendChild(palco);
    document.body.appendChild(legenda);
  }

  function modo() {
    var b = document.body;
    if (b.getAttribute('data-view') === 'pessoal' && !b.classList.contains('cv-open') && !b.classList.contains('bk-fly-open')) {
      var col = document.getElementById('chatCol');
      if (col && col.classList.contains('open')) return 'home_chat';
      return b.classList.contains('bk-conv-live') ? 'conversa' : 'home';
    }
    return 'sobre';
  }

  function medir(m) {
    var W = window.innerWidth, H = window.innerHeight;
    var g = { modo: m, W: W, H: H, esfera: false, legenda: false };

    var amb = document.getElementById('beka-orb-ambient'), home = m === 'home';
    g.esfera = true;
    g.cx = W / 2; g.cy = H / 2 + 66;
    g.R = amb && amb.offsetWidth ? amb.offsetWidth * 0.25 : 170;
    var clock = document.querySelector('.ambient-header-fixed .cam-clock-block');
    g.topo = home && clock ? clock.getBoundingClientRect().bottom + 16 : 70;
    g.baixo = H - (home ? 112 : m === 'conversa' ? 160 : 40);
    g.margE = home || m === 'conversa' ? 104 : 24;
    g.margD = 24;
    if (m === 'home') {
      g.legenda = true;
      g.legLarg = Math.min(720, W - 48);
      g.legLeft = Math.round(Math.max(24, Math.min(g.cx - g.legLarg / 2, W - 24 - g.legLarg)));
    }
    return g;
  }

  function posicionar() {
    var a = atual;
    if (!a) return;
    var m = modo();
    a.modo = m; a.geo = medir(m);
    palco.className = 'bk-palco bk-palco--' + m + (a.reduzir ? ' bk-palco--reduzir' : '');
    if (a.geo.legenda) {
      legenda.style.left = a.geo.legLeft + 'px';
      legenda.style.width = a.geo.legLarg + 'px';
    } else legenda.classList.remove('ativa');
    arrumar();
  }

  window.bekaCopoAguaHTML = function (ml, meta) {
    var r = CENAS.agua({ ml: ml, meta: meta });
    r.aoEntrar(true);
    return r.el.querySelector('.bkp-ag-corpo').outerHTML;
  };

  var EM_LINHA = { noticia: 1, email: 1, tarefa: 1, card_projeto: 1 };
  var ESCALA_MIN = 0.68, MINI = 0.34, MINI_MIN = 0.2, VAO_MINI = 8;

  function raioLivre(g) { return g.R * 1.12 + 18; }

  function lugares(g, rx) {
    var L = [];
    var col = function (lado, x0, x1) {
      var c = { tipo: 'coluna', lado: lado, x0: x0, x1: x1, y0: g.topo, y1: g.baixo };
      c.w = x1 - x0; c.h = c.y1 - c.y0; c.s = Math.min(1, c.w / LARG);
      if (c.s >= ESCALA_MIN && c.h > 120) L.push(c);
    };
    col('dir', g.cx + rx, g.W - g.margD);
    col('esq', g.margE, g.cx - rx);
    var faixa = function (lado, y0, y1) {
      var f = { tipo: 'faixa', lado: lado, x0: g.margE, x1: g.W - g.margD, y0: y0, y1: y1 };
      f.w = f.x1 - f.x0; f.h = y1 - y0;
      if (f.h > 90 && f.w > LARG * ESCALA_MIN) L.push(f);
    };
    if (g.esfera) { faixa('cima', g.topo, g.cy - rx); faixa('baixo', g.cy + rx, g.baixo); }
    return L;
  }

  function distribuir(cartoes, L) {
    var escalaFaixa = function (f, c) { return Math.min(1, f.w / LARG, f.h / c.el.offsetHeight); };
    var alturaCol = function (lg, lista) {
      return lista.reduce(function (t, c) { return t + c.el.offsetHeight * lg.s; }, 0) + VAO * Math.max(0, lista.length - 1);
    };
    var cabe = function (ocup) {
      for (var i = 0; i < L.length; i++) {
        var lg = L[i], lista = ocup[i];
        if (!lista.length) continue;
        if (lg.tipo === 'coluna' ? alturaCol(lg, lista) > lg.h : (lista.length > 1 || escalaFaixa(lg, lista[0]) < 0.6)) return false;
      }
      return true;
    };
    var melhor = null, melhorNota = Infinity, escolha = [];
    (function tentar(k) {
      if (k === cartoes.length) {
        var ocup = L.map(function () { return []; });
        escolha.forEach(function (i, n) { ocup[i].push(cartoes[n]); });
        if (!cabe(ocup)) return;
        var nota = 0;
        escolha.forEach(function (i, n) {
          if (cartoes[n].lado && L[i].lado !== cartoes[n].lado) nota += 10;
          if (L[i].tipo === 'faixa') nota += 3;
        });
        var alturas = L.map(function (lg, i) { return lg.tipo === 'coluna' ? alturaCol(lg, ocup[i]) : 0; });
        nota += Math.abs((alturas[0] || 0) - (alturas[1] || 0)) / 1000;
        if (nota < melhorNota) { melhorNota = nota; melhor = ocup; }
        return;
      }
      for (var i = 0; i < L.length; i++) { escolha[k] = i; tentar(k + 1); }
    })(0);
    if (!melhor) return false;
    melhor.forEach(function (lista, i) {
      var lg = L[i];
      if (!lista.length) return;
      if (lg.tipo === 'faixa') {
        var c = lista[0], sf = escalaFaixa(lg, c), hf = c.el.offsetHeight * sf;
        c.lado = lg.lado;
        colocar(c, (lg.x0 + lg.x1) / 2 - LARG * sf / 2, lg.lado === 'cima' ? lg.y1 - hf : lg.y0, sf, 10);
        return;
      }
      var tot = alturaCol(lg, lista), y = Math.max(lg.y0, Math.min(atual.geo.cy - tot / 2, lg.y1 - tot));
      var x = lg.lado === 'dir' ? lg.x0 : lg.x1 - LARG * lg.s;
      lista.forEach(function (c, n) {
        c.lado = lg.lado;
        colocar(c, x, y, lg.s, 10 + n);
        y += c.el.offsetHeight * lg.s + VAO;
      });
    });
    return true;
  }

  function arrumarLista(g, cs, L) {
    var atualC = cs[cs.length - 1], minis = cs.slice(0, -1);
    var col = L.filter(function (x) { return x.tipo === 'coluna' && x.lado === (cs[0].lado || 'dir'); })[0] ||
              L.filter(function (x) { return x.tipo === 'coluna'; })[0];
    if (!col) return false;
    var s = col.s, h = atualC.el.offsetHeight;
    var n = minis.length;
    var ms = n ? Math.min(MINI, (col.w - VAO_MINI * (n - 1)) / (n * LARG)) : 0;
    var hm = n ? Math.max.apply(null, minis.map(function (c) { return c.el.offsetHeight; })) : 0;
    var alt = function () { return h * s + (n ? VAO + hm * ms : 0); };
    while (alt() > col.h && s > ESCALA_MIN) s = Math.max(ESCALA_MIN, s - 0.04);
    while (n && alt() > col.h && ms > MINI_MIN) ms = Math.max(MINI_MIN, ms - 0.02);
    if (alt() > col.h || (n && ms < MINI_MIN)) return false;
    var y = Math.max(col.y0, Math.min(g.cy - alt() / 2, col.y1 - alt()));
    var x = col.lado === 'dir' ? col.x0 : col.x1 - LARG * s;
    cs.forEach(function (c) { c.lado = col.lado; });
    colocar(atualC, x, y, s, 20);
    if (n) {
      var largFila = n * LARG * ms + (n - 1) * VAO_MINI;
      var xf = col.lado === 'dir' ? x : x + LARG * s - largFila;
      var yf = y + h * s + VAO;
      minis.forEach(function (c, i) { colocar(c, xf + i * (LARG * ms + VAO_MINI), yf, ms, 10 + i); c.el.classList.add('bkp-mini'); });
    }
    atualC.el.classList.remove('bkp-mini');
    a_centro(g, x, y, LARG * s, alt());
    return true;
  }
  function a_centro(g, x, y, w, hh) { if (atual) atual.centroLinha = { x: x + w / 2, y: y + hh / 2 }; }

  function arrumar() {
    var a = atual;
    if (!a || !a.geo) return;
    var g = a.geo, grupos = [];
    a.cenas.forEach(function (c) {
      var u = grupos[grupos.length - 1];
      if (u && u.tipo === c.tipo) u.cenas.push(c); else grupos.push({ tipo: c.tipo, cenas: [c] });
    });
    grupos.forEach(function (x) { x.linha = !!EM_LINHA[x.tipo] && x.cenas.length > 1; });
    var sair = [], ultimo = grupos[grupos.length - 1];
    if (ultimo) {
      if (ultimo.linha) { grupos.slice(0, -1).forEach(function (x) { sair = sair.concat(x.cenas); }); grupos = [ultimo]; }
      else {
        grupos = grupos.filter(function (x) { if (x.linha) { sair = sair.concat(x.cenas); return false; } return true; });
        grupos.forEach(function (x) { while (x.cenas.length > 1) sair.push(x.cenas.shift()); });
        while (grupos.length > 3) sair = sair.concat(grupos.shift().cenas);
      }
    }
    var tirar = function () { if (sair.length) { a.cenas = a.cenas.filter(function (c) { return sair.indexOf(c) === -1; }); sair.forEach(function (c, i) { voltar(c, i * 80); }); sair = []; } };

    var L = lugares(g, raioLivre(g));
    if (ultimo && ultimo.linha) {
      var cs = ultimo.cenas;

      while (cs.length > 1 && !arrumarLista(g, cs, L)) sair.push(cs.shift());
      if (cs.length === 1 || !arrumarLista(g, cs, L)) {
        cs[cs.length - 1].el.classList.remove('bkp-mini');
        if (!(L.length && distribuir([cs[cs.length - 1]], L))) ultimoRecurso(g, [cs[cs.length - 1]]);
        a.centroLinha = null;
      }
      tirar();
      return;
    }
    a.cenas.forEach(function (c) { c.el.classList.remove('bkp-mini'); });
    var cartoes = grupos.map(function (x) { return x.cenas[0]; });

    if (!g.esfera && cartoes.length === 1) {
      var c0 = cartoes[0], h0 = c0.el.offsetHeight;
      colocar(c0, Math.max(g.margE, g.cx - LARG / 2), Math.max(g.topo, Math.min(g.cy - h0 / 2, g.baixo - h0)), 1, 10);
      tirar();
      return;
    }

    while (cartoes.length > 1 && !distribuir(cartoes, L)) { var velho = cartoes.shift(); sair.push(velho); }
    if (cartoes.length === 1 && !(L.length && distribuir(cartoes, L))) ultimoRecurso(g, cartoes);
    tirar();
  }

  function ultimoRecurso(g, cartoes) {
    cartoes.forEach(function (c, i) {
      if (!c.lado || (c.lado !== 'dir' && c.lado !== 'esq')) c.lado = i === 0 ? 'dir' : 'esq';
      var hc = c.el.offsetHeight;
      var xl = c.lado === 'dir' ? g.W - g.margD - LARG : g.margE;
      var yl = Math.max(g.topo, Math.min(g.cy - hc / 2, Math.max(g.topo, g.baixo - hc)));
      colocar(c, xl, yl, 1, 10 + i);
    });
  }

  function colocar(c, x, y, sc, z) {
    c.alvo = { x: x, y: y, s: sc };
    c.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
    c.el.style.zIndex = String(z);
  }

  function retanguloDaEsfera() {
    var amb = document.getElementById('beka-orb-ambient');
    var r = amb ? amb.getBoundingClientRect() : null;
    if (!r || !r.width || r.bottom < 0 || r.top > window.innerHeight) {
      var W = window.innerWidth, H = window.innerHeight;
      return { left: W / 2 - 20, top: H / 2 - 20, width: 40, height: 40 };
    }

    return { left: r.left + r.width * 0.415, top: r.top + r.height * 0.415, width: r.width * 0.17, height: r.height * 0.17 };
  }

  function sobre(el, o) {
    var w = el.offsetWidth, hh = el.offsetHeight;
    var k = Math.max(0.06, Math.min(o.width / w, o.height / hh));
    return 'translate(' + (o.left + o.width / 2 - w * k / 2).toFixed(1) + 'px,' + (o.top + o.height / 2 - hh * k / 2).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
  }

  function entrar(c) {
    var el = c.el, a = atual;
    el.getBoundingClientRect();
    el.style.visibility = '';
    if (a.reduzir) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    else {
      el.animate([
        { transform: sobre(el, retanguloDaEsfera()), opacity: 0, filter: 'blur(6px)' },
        { transform: el.style.transform, opacity: 1, filter: 'blur(0px)' }
      ], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    requestAnimationFrame(function () { el.classList.remove('bkp-sem-transicao'); });
    if (c.aoEntrar) depois(function () { if (el.isConnected) c.aoEntrar(a.reduzir); }, a.reduzir ? 120 : 360);
  }

  function voltar(c, atraso, junto) {
    return new Promise(function (ok) {
      depois(function () {
        var el = c.el;
        if (!el.isConnected || el._saindo) return ok();
        el._saindo = true;
        var cs = getComputedStyle(el), de = cs.transform === 'none' ? 'none' : cs.transform, an;
        el.getAnimations().forEach(function (x) { try { x.cancel(); } catch (e) {} });
        if (c.reduzir) an = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
        else if (junto) {
          var s0 = (c.alvo && c.alvo.s) || 1, w = el.offsetWidth * s0 * 0.92, hh = el.offsetHeight * s0 * 0.92;
          an = el.animate([
            { transform: de, opacity: 1 },
            { transform: 'translate(' + (junto.x - w / 2).toFixed(1) + 'px,' + (junto.y - hh / 2).toFixed(1) + 'px) scale(' + (s0 * 0.92).toFixed(3) + ')', opacity: 1, offset: 0.45 },
            { transform: sobre(el, retanguloDaEsfera()), opacity: 0 }
          ], { duration: 940, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
        } else {
          an = el.animate([{ transform: de, opacity: 1 }, { transform: sobre(el, retanguloDaEsfera()), opacity: 0 }],
            { duration: 520, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
        }
        var feito = function () { el.remove(); ok(); };
        an.onfinish = feito;
        an.oncancel = feito;
      }, atraso || 0);
    });
  }

  function desenharFrase(texto) {
    legenda.textContent = '';
    var tags = [];
    texto.replace(TAG_RE, function (t, at) { tags.push([at, at + t.length]); return t; });
    var spans = [], re = /\S+/g, m;
    while ((m = re.exec(texto))) {
      var at = m.index;
      if (tags.some(function (r) { return at >= r[0] && at < r[1]; })) continue;
      var sp = h('span', null, m[0] + ' ');
      legenda.appendChild(sp);
      spans.push({ el: sp, ini: at, dita: false });
    }
    return spans;
  }
  function atualizarLegenda() {
    var a = atual;
    if (!a || !a.frases.length || typeof BekaApresentacao === 'undefined' || !BekaApresentacao.posicao) return;
    var pos = BekaApresentacao.posicao();
    if (pos < 0) return;
    var i = 0;
    while (i + 1 < a.frases.length && a.frases[i + 1].pos <= pos) i++;
    if (i !== a.fraseIdx) { a.fraseIdx = i; a.spans = desenharFrase(a.frases[i].texto); }
    if (!legenda.classList.contains('ativa')) legenda.classList.add('ativa');
    var rel = pos - a.frases[i].pos;
    a.spans.forEach(function (sp) { if (!sp.dita && sp.ini <= rel) { sp.dita = true; sp.el.classList.add('dita'); } });
  }

  function tique() {
    var a = atual;
    if (!a) return;
    if (++a.n % 6 === 0 && modo() !== a.modo) posicionar();
    if (a.geo && a.geo.legenda) atualizarLegenda();
  }

  function comecar(d) {
    montar();
    limparNaHora(true);
    atual = { id: d.id, cenas: [], frases: Array.isArray(d.frases) ? d.frases : [], tipos: Array.isArray(d.tipos) ? d.tipos : [],
              reduzir: !!d.reduzir, noticias: 0, modo: null, geo: null, fraseIdx: -1, spans: [], n: 0, centroLinha: null };
    document.body.classList.add('bk-palco-on');
    posicionar();
    atual.tique = setInterval(tique, 80);
  }

  function mostrar(d) {
    var a = atual, dx = d.deixa || {};
    var fab = Object.prototype.hasOwnProperty.call(CENAS, dx.tipo) ? CENAS[dx.tipo] : null;
    var diag = typeof BekaDiag !== 'undefined' && BekaDiag.ligado();

    if (dx.exclusivo) {
      a.cenas.splice(0).forEach(function (c) { voltar(c, 0); });
      if (typeof BekaFoco !== 'undefined') BekaFoco.soltar();
    }

    if (!dx.mudanca && typeof BekaFoco !== 'undefined' && BekaFoco.focarCena(dx)) return;
    if (!fab) { if (diag && dx.tipo !== 'limpar') BekaDiag.log('palco: cena ' + dx.tipo + ' não tem cartão'); return; }
    var r = null, tipo = dx.tipo;

    var nomes = typeof bekaWidgetDaCena === 'function' && !dx.mudanca ? bekaWidgetDaCena(dx.tipo, dx.dados || {}) : null;
    if (nomes) {

      if (typeof BekaFoco !== 'undefined' && nomes.some(function (n) { return BekaFoco.focarWidget(n); })) return;
      var postos = nomes.filter(function (n) { return porWidget(a, n); });
      if (postos.length) return;
    }
    try { r = fab(dx.dados || {}, dx, a); } catch (e) { console.warn('[Beka palco] cena ' + dx.tipo + ':', e); if (diag) BekaDiag.log('palco: erro ao montar ' + dx.tipo + ': ' + (e && e.message)); }
    if (!r || !r.el) { if (diag) BekaDiag.log('palco: cartão ' + dx.tipo + ' não foi criado'); return; }
    if (dx.destaque && !r.temNota) nota(r.el, dx.destaque);
    var c = por(a, r, tipo);
    if (dx.mudanca) r.el.classList.add('bkp-atualizado');
    if (diag) setTimeout(function () {
      var el = r.el, b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      BekaDiag.log('palco: cartão ' + dx.tipo + ' · no palco: ' + palco.contains(el) + ' · visível: ' + (cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05) +
        ' (opacidade ' + (+cs.opacity).toFixed(2) + ') · posição ' + Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + '×' + Math.round(b.height) +
        ' · tela ' + innerWidth + '×' + innerHeight + ' · modo ' + a.modo);
    }, 900);
  }

  function por(a, r, tipo) {
    var c = { el: r.el, tipo: tipo, aoEntrar: r.aoEntrar || null, reduzir: a.reduzir, lado: null, alvo: null };
    r.el.classList.add('bkp-sem-transicao');
    r.el.style.visibility = 'hidden';
    palco.appendChild(r.el);
    a.cenas.push(c);
    arrumar();
    entrar(c);
    return c;
  }

  function porWidget(a, nome) {
    if (a.cenas.some(function (c) { return c.tipo === 'wg:' + nome; })) return true;
    var w = null;
    try { w = bekaWidgetExistente(nome); } catch (e) { console.warn('[Beka palco] widget ' + nome + ':', e); }
    if (!w) return false;
    var el = w;
    if (!w.classList.contains('bkp-cena')) { el = h('div', 'bkp-cena bkp-widget'); el.appendChild(w); }
    por(a, { el: el }, 'wg:' + nome);
    return true;
  }

  function encerrar() {
    var a = atual;
    atual = null;
    clearInterval(a.tique);
    legenda.classList.remove('ativa');
    var linha = a.cenas.length > 1 && EM_LINHA[a.cenas[0].tipo] && a.cenas.every(function (c) { return c.tipo === a.cenas[0].tipo; });
    var cenas = a.cenas.slice().reverse();
    Promise.all(cenas.map(function (c, i) {
      return linha && a.centroLinha ? voltar(c, 0, a.centroLinha) : voltar(c, i * 110);
    })).then(function () { if (!atual) document.body.classList.remove('bk-palco-on'); });
  }

  function limparNaHora(silencioso) {
    var a = atual;
    atual = null;
    if (a) clearInterval(a.tique);
    pendentes.forEach(clearTimeout);
    pendentes = [];
    if (legenda) legenda.classList.remove('ativa');
    if (palco) {
      Array.prototype.slice.call(palco.children).forEach(function (el) {
        el._saindo = true;
        var op = getComputedStyle(el).opacity;
        el.getAnimations().forEach(function (x) { try { x.cancel(); } catch (e) {} });
        el.animate([{ opacity: op }, { opacity: 0 }], { duration: silencioso ? 80 : 160, fill: 'forwards' })
          .onfinish = function () { el.remove(); };
      });
    }
    document.body.classList.remove('bk-palco-on');
  }

  window.addEventListener('beka-apresentacao', function (ev) {
    var d = ev.detail || {};
    try {
      if (d.fase === 'inicio') comecar(d);
      else if (d.fase === 'deixa') { if (atual && atual.id === d.id) mostrar(d); }
      else if (d.fase === 'fim') {
        if (!atual || atual.id !== d.id) return;
        if (d.motivo === 'terminou') encerrar(); else limparNaHora(false);
      }
    } catch (e) { console.warn('[Beka palco]', e); }
  });
  window.addEventListener('resize', function () { if (atual) posicionar(); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !atual) return;
    if (typeof stopSpeaking === 'function') stopSpeaking();
    if (typeof BekaApresentacao !== 'undefined') BekaApresentacao.parar('interrompida');
  });
})();
