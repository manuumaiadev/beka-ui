

var BekaMemoria = (function () {
  'use strict';

  var SECOES = [
    { id: 'sobre',       titulo: 'Sobre você' },
    { id: 'preferencias', titulo: 'Preferências' },
    { id: 'rotina',      titulo: 'Rotina' },
    { id: 'pessoas',     titulo: 'Pessoas' },
    { id: 'projetos',    titulo: 'Projetos' },
    { id: 'decisoes',    titulo: 'Decisões' }
  ];
  var MAX_ITEM = 500;
  var MODELO_CLASSIFICAR = 'claude-haiku-5-5';

  var fs = null, path = null, DIR = null;
  try {

    fs = window.bekaArquivos.fs; path = window.bekaArquivos.path;
    DIR = window.bekaArquivos.raiz || null;
  } catch (e) { console.warn('[Memória] sem acesso a arquivos:', e); }
  var ARQ = DIR && path.join(DIR, 'memoria.md');
  var ARQ_ANTIGO = DIR && path.join(DIR, 'memoria.json');
  var ARQ_MIGRACAO = DIR && path.join(DIR, 'memoria-migracao.json');

  var secoes = [];
  var mtimeLido = 0;

  function pad(n) { return String(n).padStart(2, '0'); }
  function hojeBR() { var d = new Date(); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function limpar(t) { return String(t || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function vazias() { return SECOES.map(function (s) { return { id: s.id, titulo: s.titulo, itens: [] }; }); }

  function acharSecao(ref) {
    var r = semAcento(ref);
    if (!r) return null;
    for (var i = 0; i < secoes.length; i++) {
      var s = secoes[i];
      if (s.id === r || semAcento(s.titulo) === r) return s;
    }

    for (var j = 0; j < secoes.length; j++) {
      var t = semAcento(secoes[j].titulo);
      if (t.indexOf(r) === 0 || r.indexOf(secoes[j].id.slice(0, 5)) === 0) return secoes[j];
    }
    return null;
  }

  function luhn(num) {
    var soma = 0, dobra = false;
    for (var i = num.length - 1; i >= 0; i--) {
      var d = +num[i];
      if (dobra) { d *= 2; if (d > 9) d -= 9; }
      soma += d; dobra = !dobra;
    }
    return soma % 10 === 0;
  }
  function dadoSensivel(texto) {
    var t = String(texto || ''), n = semAcento(t);
    if (/\b(senha|senhas|password|passcode|pin|cvv|cvc|codigo de seguranca)\b/.test(n)) return 'senha';
    if (/\b(sk-[a-z0-9_-]{6,}|sk_[a-z0-9]{6,}|gsk_[a-z0-9]{6,}|xai-[a-z0-9]{6,}|aiza[0-9a-z_-]{20,}|ghp_[a-z0-9]{10,}|xox[abprs]-[a-z0-9-]{6,}|eyj[a-z0-9_-]{20,})/i.test(t)) return 'chave';
    if (/\b(chave|api ?key|token|secret|segredo)\b/.test(n) && /[A-Za-z0-9_\-]{20,}/.test(t)) return 'chave';
    if (/[A-Za-z0-9_\-]{32,}/.test(t)) return 'chave';
    var m, reCartao = /(?:\d[ .-]?){13,19}/g;
    while ((m = reCartao.exec(t))) { var dig = m[0].replace(/\D/g, ''); if (dig.length >= 13 && dig.length <= 19 && luhn(dig)) return 'cartão'; }
    if (/\b(cartao|cartão)\b/.test(n) && /\d{4}[ .-]?\d{4}/.test(t)) return 'cartão';
    if (/\b(conta corrente|conta poupanca|conta bancaria|agencia|ag\.|chave pix|pix)\b/.test(n) && /\d{4,}/.test(t)) return 'conta bancária';
    if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(t)) return 'documento';
    if (/\b(cpf|rg|cnh|passaporte|titulo de eleitor|pis|nis|cnpj)\b/.test(n) && /\d{4,}/.test(t)) return 'documento';
    return null;
  }
  function recusa(tipo) {
    return 'Não guardo isso na memória: parece ' + (tipo === 'senha' ? 'uma senha' : tipo === 'chave' ? 'uma chave ou token'
      : tipo === 'cartão' ? 'um número de cartão' : tipo === 'conta bancária' ? 'um dado de conta bancária' : 'um número de documento')
      + '. Senhas, chaves, cartão, conta bancária e documentos ficam fora da memória.';
  }

  function parse(md) {
    var out = [], atual = null;
    String(md || '').split(/\r?\n/).forEach(function (l) {
      var h = /^##\s+(.+?)\s*$/.exec(l);
      if (h) {
        var conhecida = SECOES.filter(function (s) { return semAcento(s.titulo) === semAcento(h[1]); })[0];
        atual = { id: conhecida ? conhecida.id : 'extra-' + semAcento(h[1]).replace(/[^a-z0-9]+/g, '-'), titulo: conhecida ? conhecida.titulo : h[1].trim(), itens: [] };
        out.push(atual);
        return;
      }
      if (/^#\s/.test(l) || !l.trim() || !atual) return;
      var txt = l.replace(/^\s*[-*•]\s*/, '').trim();
      var d = /\s*\((\d{2}\/\d{2}\/\d{4})\)\s*$/.exec(txt);
      atual.itens.push({ texto: d ? txt.slice(0, d.index).trim() : txt, data: d ? d[1] : '' });
    });

    var fixas = SECOES.map(function (s) {
      var achada = out.filter(function (x) { return x.id === s.id; });
      var itens = [];
      achada.forEach(function (x) { itens = itens.concat(x.itens); });
      return { id: s.id, titulo: s.titulo, itens: itens };
    });
    return fixas.concat(out.filter(function (x) { return x.id.indexOf('extra-') === 0; }));
  }
  function paraMarkdown() {
    var l = ['# Memória da Beka', ''];
    secoes.forEach(function (s) {
      l.push('## ' + s.titulo);
      s.itens.forEach(function (i) { l.push('- ' + i.texto + (i.data ? ' (' + i.data + ')' : '')); });
      l.push('');
    });
    return l.join('\n');
  }
  function carregar() {
    secoes = vazias();
    if (!DIR) return;
    try {
      if (fs.existsSync(ARQ)) {
        secoes = parse(fs.readFileSync(ARQ, 'utf8'));
        mtimeLido = fs.statSync(ARQ).mtimeMs;
      }
    } catch (e) { console.warn('[Memória] não li o memoria.md:', e); }
  }

  function recarregarSeMudou() {
    if (!DIR) return;
    try { if (fs.existsSync(ARQ) && fs.statSync(ARQ).mtimeMs !== mtimeLido) carregar(); } catch (e) {}
  }
  function salvar() {
    if (!DIR) return false;
    try {
      fs.mkdirSync(DIR, { recursive: true });
      var tmp = ARQ + '.tmp';
      fs.writeFileSync(tmp, paraMarkdown(), 'utf8');
      fs.renameSync(tmp, ARQ);
      mtimeLido = fs.statSync(ARQ).mtimeMs;
      return true;
    } catch (e) { console.error('[Memória] não salvei:', e); return false; }
  }

  function fatosAntigos() {
    var dados = null;
    try { if (fs.existsSync(ARQ_ANTIGO)) dados = JSON.parse(fs.readFileSync(ARQ_ANTIGO, 'utf8')); } catch (e) {}
    if (!dados) { try { dados = JSON.parse(localStorage.getItem('beka_memoria') || 'null'); } catch (e) {} }
    return { bruto: dados, fatos: ((dados && dados.fatos) || []).filter(function (f) { return f && limpar(f.texto); }) };
  }
  function dataBR(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function migrar() {
    if (!DIR || fs.existsSync(ARQ)) return null;
    var antigo = fatosAntigos();
    if (!antigo.fatos.length) { salvar(); return { migrados: 0 }; }

    var dia = bekaHojeISO(), nome = 'backup-memoria-antiga-' + dia + '.json', n = 2;
    while (fs.existsSync(path.join(DIR, nome))) nome = 'backup-memoria-antiga-' + dia + '-' + (n++) + '.json';
    var destino = path.join(DIR, nome), texto = JSON.stringify(antigo.bruto, null, 2);
    try {
      fs.writeFileSync(destino, texto, 'utf8');
      if (fs.readFileSync(destino, 'utf8') !== texto) throw new Error('backup não confere');
    } catch (e) { console.error('[Memória] backup falhou, não migrei:', e); return null; }

    var fora = [];
    secoes = vazias();
    antigo.fatos.forEach(function (f) {
      var t = limpar(f.texto);
      if (dadoSensivel(t)) { fora.push(t.slice(0, 3) + '…'); return; }
      secoes[0].itens.push({ texto: t, data: dataBR(f.data) });
    });
    if (!salvar()) return null;

    var lido = parse(fs.readFileSync(ARQ, 'utf8'));
    if (lido[0].itens.length !== secoes[0].itens.length) { console.error('[Memória] conferência falhou'); return null; }
    var info = { backup: nome, migrados: secoes[0].itens.length, fora_por_seguranca: fora.length, em: new Date().toISOString(), classificado: false };
    try { fs.writeFileSync(ARQ_MIGRACAO, JSON.stringify(info, null, 2), 'utf8'); } catch (e) {}
    console.info('[Memória] memória antiga migrada:', info);
    return info;
  }

  async function classificarMigrados() {
    if (!DIR || !fs.existsSync(ARQ_MIGRACAO)) return;
    var info;
    try { info = JSON.parse(fs.readFileSync(ARQ_MIGRACAO, 'utf8')); } catch (e) { return; }
    if (!info || info.classificado) return;
    if (typeof getKey !== 'function' || !getKey() || typeof _bekaClienteAPI !== 'function') return;
    recarregarSeMudou();
    var itens = secoes[0].itens.slice();
    if (!itens.length) { info.classificado = true; fs.writeFileSync(ARQ_MIGRACAO, JSON.stringify(info, null, 2), 'utf8'); return; }
    var lista = itens.map(function (it, i) { return (i + 1) + '. ' + it.texto; }).join('\n');
    try {
      var resp = await _bekaClienteAPI().messages.create({
        model: MODELO_CLASSIFICAR,
        max_tokens: 1000,
        output_config: { effort: 'low' },
        system: 'Você organiza fatos que uma assistente sabe sobre a usuária em seções. Seções: sobre (quem ela é, fatos pessoais), preferencias (gostos, jeito de querer as coisas), rotina (horários, hábitos, o que faz em cada dia), pessoas (família, amigos, colegas, pets), projetos (trabalho, estudos, metas em andamento), decisoes (coisas que ela decidiu ou combinou). Responda só com um objeto JSON que liga o número de cada fato à seção, por exemplo {"1":"rotina","2":"pessoas"}. Não reescreva os fatos.',
        messages: [{ role: 'user', content: lista }]
      }, { funcao: 'memoria' });
      if (typeof bekaRegistrarUsoClaude === 'function') bekaRegistrarUsoClaude(resp, 'memoria', MODELO_CLASSIFICAR, null);
      var txt = (resp.content || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('');
      var m = /\{[\s\S]*\}/.exec(txt);
      var mapa = m ? JSON.parse(m[0]) : null;
      if (!mapa) throw new Error('resposta sem JSON');
      recarregarSeMudou();
      var movidos = 0;
      itens.forEach(function (it, i) {
        var alvo = acharSecao(String(mapa[String(i + 1)] || ''));
        if (!alvo || alvo.id === 'sobre') return;

        var idx = secoes[0].itens.findIndex(function (x) { return x.texto === it.texto; });
        if (idx === -1) return;
        alvo.itens.push(secoes[0].itens.splice(idx, 1)[0]);
        movidos++;
      });
      salvar();
      info.classificado = true; info.movidos = movidos; info.classificado_em = new Date().toISOString();
      fs.writeFileSync(ARQ_MIGRACAO, JSON.stringify(info, null, 2), 'utf8');
      console.info('[Memória] seções escolhidas para os fatos antigos:', movidos, 'saíram de "Sobre você"');
      if (document.querySelector('#settingsOv .settings-pane[data-pane="memoria"]') && _abaAberta()) desenharAba();
    } catch (e) {
      console.warn('[Memória] não separei os fatos antigos em seções agora (tento na próxima abertura):', e && e.message);
    }
  }

  function buscarItens(trecho) {
    var alvo = semAcento(trecho), achados = [];
    if (!alvo) return achados;
    secoes.forEach(function (s) {
      s.itens.forEach(function (it, i) {
        if (semAcento(it.texto).indexOf(alvo) !== -1) achados.push({ secao: s, indice: i, item: it });
      });
    });

    var iguais = achados.filter(function (a) { return semAcento(a.item.texto) === alvo; });
    return iguais.length ? iguais : achados;
  }

  function lembrar(fato, secaoRef) {
    recarregarSeMudou();
    var t = limpar(fato);
    if (!t) return { ok: false, erro: 'Faltou o que lembrar.' };
    if (t.length > MAX_ITEM) return { ok: false, erro: 'Ficou longo demais para uma lembrança (máximo ' + MAX_ITEM + ' letras). Resuma em uma frase.' };
    var sens = dadoSensivel(t);
    if (sens) return { ok: false, erro: recusa(sens), sensivel: true };
    var s = acharSecao(secaoRef || 'sobre');
    if (!s) return { ok: false, erro: 'Seção desconhecida. Use: ' + SECOES.map(function (x) { return x.id; }).join(', ') + '.' };
    var igual = null;
    secoes.forEach(function (x) { x.itens.forEach(function (it) { if (semAcento(it.texto) === semAcento(t)) igual = { s: x, it: it }; }); });
    if (igual) return { ok: true, ja_estava: true, resumo: '🧠 Já sabia: ' + igual.it.texto, secao: igual.s.titulo };
    s.itens.push({ texto: t, data: hojeBR() });
    if (!salvar()) return { ok: false, erro: 'Não consegui gravar a memória.' };
    desenharSeAberta();
    return { ok: true, resumo: '🧠 Anotei: ' + t, secao: s.titulo };
  }

  function atualizar(antigo, novo) {
    recarregarSeMudou();
    var n = limpar(novo);
    if (!limpar(antigo) || !n) return { ok: false, erro: 'Faltou o trecho antigo ou o novo.' };
    if (n.length > MAX_ITEM) return { ok: false, erro: 'O texto novo ficou longo demais (máximo ' + MAX_ITEM + ' letras).' };
    var sens = dadoSensivel(n);
    if (sens) return { ok: false, erro: recusa(sens), sensivel: true };
    var achados = buscarItens(antigo);
    if (!achados.length) return { ok: false, erro: 'Não achei "' + limpar(antigo) + '" na memória. Use ver_memoria para ver o que está guardado.' };
    if (achados.length > 1) return { ok: false, erro: 'Achei mais de uma lembrança com esse trecho. Mande um trecho mais específico.', opcoes: achados.slice(0, 8).map(function (a) { return a.item.texto; }) };
    var a = achados[0], velho = a.item.texto;

    var pos = velho.toLowerCase().indexOf(limpar(antigo).toLowerCase());
    var resultado = (pos !== -1 && semAcento(velho) !== semAcento(antigo))
      ? velho.slice(0, pos) + n + velho.slice(pos + limpar(antigo).length)
      : n;
    resultado = limpar(resultado);
    var sens2 = dadoSensivel(resultado);
    if (sens2) return { ok: false, erro: recusa(sens2), sensivel: true };
    a.item.texto = resultado;
    a.item.data = hojeBR();
    if (!salvar()) return { ok: false, erro: 'Não consegui gravar a memória.' };
    desenharSeAberta();
    return { ok: true, resumo: '🧠 Atualizei: ' + resultado, antes: velho, secao: a.secao.titulo };
  }

  function esquecer(trecho) {
    recarregarSeMudou();
    if (!limpar(trecho)) return { ok: false, erro: 'Faltou o que esquecer.' };
    var achados = buscarItens(trecho);
    if (!achados.length) return { ok: false, erro: 'Não achei "' + limpar(trecho) + '" na memória.' };
    if (achados.length > 1) return { ok: false, erro: 'Achei mais de uma lembrança com esse trecho. Mande um trecho mais específico.', opcoes: achados.slice(0, 8).map(function (a) { return a.item.texto; }) };
    var a = achados[0];
    a.secao.itens.splice(a.indice, 1);
    if (!salvar()) return { ok: false, erro: 'Não consegui gravar a memória.' };
    desenharSeAberta();
    return { ok: true, resumo: '🧠 Esqueci: ' + a.item.texto, secao: a.secao.titulo };
  }

  function ver(secaoRef) {
    recarregarSeMudou();
    var lista = secoes;
    if (secaoRef) {
      var s = acharSecao(secaoRef);
      if (!s) return { ok: false, erro: 'Seção desconhecida. Use: ' + SECOES.map(function (x) { return x.id; }).join(', ') + '.' };
      lista = [s];
    }
    var total = 0;
    var out = lista.map(function (s) {
      total += s.itens.length;
      return { secao: s.titulo, id: s.id, itens: s.itens.map(function (i) { return i.texto + (i.data ? ' (' + i.data + ')' : ''); }) };
    });
    return { ok: true, total: total, secoes: out };
  }

  function contexto() {
    recarregarSeMudou();
    var partes = [];
    secoes.forEach(function (s) {
      if (!s.itens.length) return;
      partes.push(s.titulo + ':\n' + s.itens.map(function (i) { return '- ' + i.texto + (i.data ? ' (' + i.data + ')' : ''); }).join('\n'));
    });
    var txt = partes.join('\n\n');
    if (txt.length > 12000) txt = txt.slice(0, 12000) + '\n(…memória longa: o resto está em ver_memoria)';
    return txt;
  }

  function _abaAberta() {
    var p = document.querySelector('#settingsOv .settings-pane[data-pane="memoria"]');
    var ov = document.getElementById('settingsOv');
    return !!(p && p.style.display !== 'none' && ov && ov.style.display !== 'none' && getComputedStyle(ov).display !== 'none');
  }
  function desenharSeAberta() { try { if (_abaAberta()) desenharAba(); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function desenharAba() {
    var box = document.getElementById('memoriaSettings');
    if (!box) return;
    recarregarSeMudou();
    var total = secoes.reduce(function (n, s) { return n + s.itens.length; }, 0);
    var h = '<div class="mem-topo">' +
      '<div class="mem-intro">O que a Beka sabe sobre você. Ela só guarda o que você conta ou deixa claro, quando você pede ("lembra que…", "anota que…") ou quando é algo importante. Senhas, chaves, cartão, conta bancária e documentos nunca entram.</div>' +
      '<div class="mem-acoes"><span class="mem-total">' + total + (total === 1 ? ' lembrança' : ' lembranças') + '</span>' +
      '<button class="kb-modal-save mem-btn-sec" data-acao="BekaMemoria.exportar">Exportar</button></div>' +
      '</div>';
    secoes.forEach(function (s, si) {
      h += '<div class="mem-secao"><div class="mem-secao-hd"><span>' + esc(s.titulo) + '</span><span class="mem-qtd">' + s.itens.length + '</span>' +
        '<button class="mem-add" title="Adicionar em ' + esc(s.titulo) + '"' + Acoes.html('BekaMemoria._uiNovo', [Number(si)]) + '>+</button></div>';
      if (!s.itens.length) h += '<div class="mem-vazio">Nada aqui ainda.</div>';
      s.itens.forEach(function (it, ii) {
        h += '<div class="mem-item" data-s="' + si + '" data-i="' + ii + '">' +
          '<div class="mem-txt">' + esc(it.texto) + (it.data ? ' <span class="mem-data">' + esc(it.data) + '</span>' : '') + '</div>' +
          '<div class="mem-item-btns">' +
          '<button title="Editar" aria-label="Editar"' + Acoes.html('BekaMemoria._uiEditar', [Number(si), Number(ii)]) + '>✎</button>' +
          '<button title="Apagar" aria-label="Apagar"' + Acoes.html('BekaMemoria._uiApagar', [Number(si), Number(ii)]) + '><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>' +
          '</div></div>';
      });
      h += '</div>';
    });
    h += '<div class="mem-rodape">Arquivo: ' + esc(ARQ || '(indisponível)') + '</div>';
    box.innerHTML = h;
  }

  function _editor(el, valor, aoSalvar) {
    el.innerHTML = '<textarea class="mem-edit" rows="2"></textarea><div class="mem-edit-btns">' +
      '<button class="kb-modal-save">Salvar</button><button class="kb-modal-save mem-btn-sec">Cancelar</button></div>';
    var ta = el.querySelector('textarea'), bts = el.querySelectorAll('button');
    ta.value = valor || '';
    ta.focus();
    bts[0].onclick = function () { aoSalvar(ta.value); };
    bts[1].onclick = function () { desenharAba(); };
    ta.onkeydown = function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); aoSalvar(ta.value); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); desenharAba(); }
    };
  }
  function toast(m, t) { if (typeof showToast === 'function') showToast(m, t); }

  function _uiEditar(si, ii) {
    var it = secoes[si] && secoes[si].itens[ii];
    var el = document.querySelector('#memoriaSettings .mem-item[data-s="' + si + '"][data-i="' + ii + '"]');
    if (!it || !el) return;
    _editor(el, it.texto, function (v) {
      var t = limpar(v);
      if (!t) return _uiApagar(si, ii);
      var sens = dadoSensivel(t);
      if (sens) { toast(recusa(sens), 'error'); return; }
      it.texto = t.slice(0, MAX_ITEM);
      it.data = hojeBR();
      salvar(); desenharAba(); toast('Lembrança atualizada', 'success');
    });
  }
  async function _uiApagar(si, ii) {
    var it = secoes[si] && secoes[si].itens[ii];
    if (!it) return;
    if (!(await bekaConfirmar('Apagar esta lembrança?\n\n"' + it.texto + '"', { ok: 'Apagar', perigo: true }))) return;
    if (secoes[si].itens[ii] !== it) return;
    secoes[si].itens.splice(ii, 1);
    salvar(); desenharAba(); toast('Lembrança apagada', 'success');
  }
  function _uiNovo(si) {
    var s = secoes[si];
    if (!s) return;
    var sec = document.querySelectorAll('#memoriaSettings .mem-secao')[si];
    if (!sec) return;
    var el = document.createElement('div');
    el.className = 'mem-item';
    sec.appendChild(el);
    var v = sec.querySelector('.mem-vazio'); if (v) v.remove();
    _editor(el, '', function (val) {
      var r = lembrar(val, s.id);
      if (!r.ok) { toast(r.erro, 'error'); return; }
      desenharAba(); toast(r.ja_estava ? 'Isso já estava na memória' : 'Lembrança adicionada', 'success');
    });
  }

  function exportar() {
    try {
      recarregarSeMudou();

      var r = window.bekaMemoria.exportar(paraMarkdown());
      if (!r || !r.ok) throw new Error((r && r.mensagem) || 'falhou');
      toast('Memória exportada para Downloads: ' + r.nome, 'success');
      return r.destino;
    } catch (e) {
      toast('Não consegui exportar: ' + e.message, 'error');
      return null;
    }
  }

  carregar();
  try { if (DIR && !fs.existsSync(ARQ)) { migrar(); carregar(); } } catch (e) { console.error('[Memória] migração:', e); }

  document.addEventListener('DOMContentLoaded', function () {

    if (typeof window._switchSettingsTab === 'function') {
      var trocar = window._switchSettingsTab;
      window._switchSettingsTab = function (tab) {
        var r = trocar.apply(this, arguments);
        if (tab === 'memoria') desenharAba();
        return r;
      };
    }
  });

  window.addEventListener('load', function () { setTimeout(classificarMigrados, 4000); });

  return {
    SECOES: SECOES,
    lembrar: lembrar,
    atualizar: atualizar,
    esquecer: esquecer,
    ver: ver,
    contexto: contexto,
    exportar: exportar,
    desenharAba: desenharAba,
    dadoSensivel: dadoSensivel,
    classificarMigrados: classificarMigrados,
    _uiEditar: _uiEditar, _uiApagar: _uiApagar, _uiNovo: _uiNovo,
    _arquivo: function () { return ARQ; }
  };
})();

function getMemoryContext() {
  var t = BekaMemoria.contexto();
  if (!t) return '';
  var nome = (typeof getUserName === 'function' && getUserName() && getUserName() !== 'você') ? getUserName() : 'ela';
  return '\n\nMEMÓRIA DE LONGO PRAZO (o que ' + nome + ' te contou; use quando ajudar, sem citar à toa):\n' + t;
}

Acoes.permitir('BekaMemoria.exportar', 'BekaMemoria._uiNovo', 'BekaMemoria._uiEditar', 'BekaMemoria._uiApagar');
