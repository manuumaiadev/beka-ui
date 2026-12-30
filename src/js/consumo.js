

(function () {
  var API = window.bekaUsageAPI || null;

  function num(v, casas) {
    return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function usd(v) {
    v = Number(v) || 0;
    return 'US$ ' + num(v, v > 0 && v < 0.1 ? 3 : 2);
  }
  function brl(v) { return 'R$ ' + num(v, 2); }
  function tokens(n) {
    n = Number(n) || 0;
    if (n >= 1e6) return num(n / 1e6, 1) + ' mi';
    if (n >= 1e3) return num(n / 1e3, 1) + ' mil';
    return String(n);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function dataBR(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }
  var NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function nomeMes(m) { var p = m.split('-'); return NOMES_MES[+p[1] - 1] + ' de ' + p[0]; }
  function corPct(pct) { return pct > 90 ? 'vermelho' : (pct >= 70 ? 'amarelo' : 'verde'); }

  function registrar(r) {
    if (!API) return;
    API.registrar(r).then(function (ok) { if (ok) agendarAtualizacao(); }).catch(function () {});
  }

  window.bekaRegistrarUsoClaude = function (resp, origem, modeloPedido, conversa) {
    if (!resp || !resp.usage) return;
    var u = resp.usage, cc = u.cache_creation || null;
    var total = u.cache_creation_input_tokens || 0;
    var c5 = cc ? (cc.ephemeral_5m_input_tokens || 0) : 0;
    var c1 = cc ? (cc.ephemeral_1h_input_tokens || 0) : total;
    if (c5 + c1 < total) c1 += total - c5 - c1;
    registrar({
      servico: 'claude', modelo: resp.model || modeloPedido || '?', origem: origem || 'outro', conversa: conversa || null,
      entrada: u.input_tokens || 0, cache_5m: c5, cache_1h: c1, cache_lido: u.cache_read_input_tokens || 0, saida: u.output_tokens || 0
    });
  };
  window.bekaRegistrarUsoGnews = function () { registrar({ servico: 'gnews' }); };

  window.bekaRegistrarUsoGroq = function (segundos) {
    if (segundos > 0) registrar({ servico: 'groq', modelo: 'whisper-large-v3', segundos: segundos });
  };

  window.bekaRegistrarUsoEscuta = function (segundos, modo, conta) {
    if (segundos > 0) registrar({ servico: 'elevenlabs_escuta', segundos: segundos, modo: modo === 'lote' ? 'lote' : 'ao_vivo',
                                  conta: conta === 'reserva' || conta === 'principal' ? conta : undefined });
  };

  var ultimo = null;
  var timerAtualizar = null;
  var CIRC = 2 * Math.PI * 15;

  function corRestante(p) { return p < 10 ? 'vermelho' : (p < 30 ? 'amarelo' : 'verde'); }

  function anelMenu(r) {
    if (!r) return { pct: 0, cor: 'neutro', texto: 'Consumo da Beka' };
    var s = r.claude_saldo;
    if (s && s.recargas_usd > 0) {
      var p = Math.max(0, s.saldo_usd) / s.recargas_usd * 100;
      return { pct: p, cor: corRestante(p),
        texto: 'Claude: ' + usd(Math.max(0, s.saldo_usd)) + ' de saldo (estimativa) · ' + usd(r.total_usd) + ' gastos este mês' };
    }

    return { pct: 0, cor: 'neutro',
      texto: usd(r.total_usd) + ' gastos este mês' + (r.cotacao_brl ? ' (≈ ' + brl(r.total_usd * r.cotacao_brl) + ')' : '') };
  }
  function svgAnel(pct, tam, classeExtra) {
    var arco = Math.max(0, Math.min(100, pct || 0)) / 100 * CIRC;
    return '<svg class="cons-anel ' + (classeExtra || '') + '" width="' + tam + '" height="' + tam + '" viewBox="0 0 36 36" aria-hidden="true">' +
      '<circle class="cons-anel-fundo" cx="18" cy="18" r="15"/>' +
      '<circle class="cons-anel-arco" cx="18" cy="18" r="15" transform="rotate(-90 18 18)" stroke-dasharray="' + arco.toFixed(2) + ' ' + CIRC.toFixed(2) + '"/>' +
    '</svg>';
  }

  window._consumoAnelHTML = function () {
    if (!API) return '';
    var a = anelMenu(ultimo);
    return '<button class="hm-consumo cons-' + a.cor + '" id="hmConsumo" title="' + esc(a.texto) + '" aria-label="' + esc(a.texto) + '" data-acao="bekaConsumoAbrir">' +
      svgAnel(a.pct, 22) + '</button>';
  };
  function desenharAnel() {
    var b = document.getElementById('hmConsumo');
    var dot = document.querySelector('#homeMenu .hm-dot');
    if (!b && !dot) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = window._consumoAnelHTML();
    if (!tmp.firstChild) return;
    if (b) b.replaceWith(tmp.firstChild);
    else dot.replaceWith(tmp.firstChild);
  }

  function atualizar() {
    timerAtualizar = null;
    if (!API) return Promise.resolve(null);
    return API.resumo(null).then(function (r) {
      ultimo = r;
      desenharAnel();
      return r;
    }).catch(function (e) { console.warn('[consumo]', e); return null; });
  }
  function agendarAtualizacao() {
    if (timerAtualizar) clearTimeout(timerAtualizar);
    timerAtualizar = setTimeout(atualizar, 400);
  }
  window.bekaConsumoAtualizar = agendarAtualizacao;

  function verificarAvisos(r) {
    if (!r || !r.atual || !API) return;
    var dados = r.avisos_dados || [];
    var nivel = r.pct >= 100 ? 100 : (r.pct >= 80 ? 80 : 0);
    if (!nivel || dados.indexOf(nivel) !== -1) return;

    var marcas = nivel === 100 && dados.indexOf(80) === -1 ? [API.marcarAviso(r.mes, 80), API.marcarAviso(r.mes, 100)] : [API.marcarAviso(r.mes, nivel)];
    Promise.all(marcas).then(function (res) {
      if (!res[res.length - 1]) return;
      var txt = nivel === 100
        ? 'Passei do orçamento do mês: ' + usd(r.total_usd) + ' de ' + usd(r.orcamento_usd) + '. Nada foi bloqueado.'
        : 'Já usei ' + Math.floor(r.pct) + '% do orçamento do mês: ' + usd(r.total_usd) + ' de ' + usd(r.orcamento_usd) + '.';
      avisarQuandoLivre(txt, nivel);
    });
  }

  function avisarQuandoLivre(txt, nivel) {
    var tentativas = 0;
    (function tentar() {
      var ocupada = document.getElementById('typmsg') || document.body.classList.contains('state-speaking');
      if (ocupada && tentativas++ < 90) { setTimeout(tentar, 1000); return; }
      mostrarSelo(txt, nivel);
      if (typeof bekaVoiceEnabled === 'function' && bekaVoiceEnabled() && typeof speak === 'function') {
        try { speak(txt); } catch (e) {}
      }
    })();
  }
  function mostrarSelo(txt, nivel) {
    var box = document.getElementById('chatBox');
    if (!box) return;
    var chips = document.createElement('div');
    chips.className = 'bk-chips cons-aviso';
    var c = document.createElement('span');
    c.className = 'bk-chip bk-chip-consumo cons-' + (nivel === 100 ? 'vermelho' : 'amarelo');
    c.textContent = txt;
    c.title = txt + ' (clique para ver o consumo)';
    c.style.cursor = 'pointer';
    c.onclick = function () { window.bekaConsumoAbrir(); };
    chips.appendChild(c);
    var msgs = box.querySelectorAll('.msg.assistant');
    var alvo = msgs.length ? msgs[msgs.length - 1] : null;
    if (alvo) alvo.appendChild(chips); else box.appendChild(chips);
    if (typeof bekaChatAoFim === 'function') bekaChatAoFim(box); else box.scrollTop = box.scrollHeight;
  }

  function ic(caminho, tam) {
    return '<svg class="cons-ic" width="' + (tam || 16) + '" height="' + (tam || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + caminho + '</svg>';
  }
  var IC = {
    consumo: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    claude:  '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    voz:     '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    escuta:  '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0M12 17v5M8 22h8"/>',
    noticias:'<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9h4"/><path d="M10 6h8M10 10h8M10 14h5"/>',
    fechar:  '<path d="M18 6 6 18M6 6l12 12"/>'
  };

  var NOMES_ORIGEM = {
    chat: 'Conversas com você', briefing: 'Briefing do dia', email: 'Resumo de e-mails', comunicacao: 'Comunicação',
    financeiro: 'Orientação do Financeiro', resumo: 'Resumo da conversa', memoria: 'Organizar memória',
    personalidade: 'Prévia da personalidade', outro: 'Outros'
  };

  function barrasHTML(r) {
    var dias = r.por_dia || [];
    var max = dias.reduce(function (m, d) { return Math.max(m, d.usd); }, 0);
    var hoje = (typeof bekaHojeISO === 'function') ? bekaHojeISO() : '';
    var W = 100 / Math.max(1, dias.length);
    var barras = dias.map(function (d, i) {
      var h = max > 0 ? Math.max(d.usd > 0 ? 2 : 0, d.usd / max * 100) : 0;
      var dia = +d.dia.slice(8);
      return '<div class="cons-barra' + (d.dia === hoje ? ' cons-hoje' : '') + '" style="left:' + (i * W) + '%;width:' + W + '%" title="' +
        esc(dia + '/' + d.dia.slice(5, 7) + ': ' + usd(d.usd)) + '"><span style="height:' + h.toFixed(1) + '%"></span></div>';
    }).join('');
    var rotulos = dias.map(function (d, i) {
      var dia = +d.dia.slice(8);
      if (dia !== 1 && dia % 5 !== 0) return '';
      return '<span style="left:' + ((i + 0.5) * W) + '%">' + dia + '</span>';
    }).join('');
    return '<div class="cons-grafico"><div class="cons-grafico-t">Gasto por dia</div><div class="cons-barras">' + barras + '</div><div class="cons-eixo">' + rotulos + '</div>' +
      '<div class="cons-grafico-max">' + (max > 0 ? 'dia mais caro: ' + usd(max) : 'nenhum gasto ainda') + '</div></div>';
  }
  function linha(rot, val) { return '<div class="cons-linha"><span>' + rot + '</span><b>' + val + '</b></div>'; }
  function detalhes(conteudo) {
    return '<details class="cons-det"><summary>Ver detalhes</summary><div class="cons-det-corpo">' + conteudo + '</div></details>';
  }
  function cartao(icone, titulo, valor, sub, corpo) {
    return '<div class="cons-card">' +
      '<div class="cons-card-t">' + ic(icone) + '<span>' + titulo + '</span><b>' + valor + '</b></div>' +
      (sub ? '<div class="cons-card-sub">' + sub + '</div>' : '') + corpo + '</div>';
  }

  function anelHTML(nome, pct, cor, centro, sub, extra) {
    return '<div class="cons-anel-item cons-' + cor + '" title="' + esc(nome + ': ' + (sub || '')) + '">' +
      '<div class="cons-anel-caixa">' + svgAnel(pct, 52, 'cons-anel-grande') + '<span class="cons-anel-centro">' + centro + '</span></div>' +
      '<div class="cons-anel-txt"><div class="cons-anel-nome">' + nome + '</div>' +
      (sub ? '<div class="cons-anel-sub">' + sub + '</div>' : '') + (extra || '') + '</div>' +
    '</div>';
  }
  function curto(n) {
    n = Number(n) || 0;
    if (n >= 1e6) return num(n / 1e6, 1) + 'mi';
    if (n >= 1e3) return num(n / 1e3, n >= 1e4 ? 0 : 1) + 'mil';
    return String(Math.round(n));
  }
  function usdCurto(v) { v = Number(v) || 0; return '$' + num(v, Math.abs(v) >= 100 ? 0 : 2); }
  function aneisCartao(itens) { return itens ? '<div class="cons-card-aneis">' + itens + '</div>' : ''; }

  function anelClaude(r) {
    var s = r.claude_saldo;
    if (!s || !(s.recargas_usd > 0)) {
      return anelHTML('Saldo', 0, 'neutro', '?', 'registre suas recargas',
        '<button class="cons-anel-btn" data-acao="_consumoAbrirRecargas">Registrar</button>');
    }
    var resta = Math.max(0, s.saldo_usd), p = resta / s.recargas_usd * 100;
    return anelHTML('Saldo', p, corRestante(p), usdCurto(resta), 'estimativa');
  }

  var MOTIVOS_ELEVEN = { sem_permissao: 'sem permissão de leitura', sem_chave: 'sem chave', chave_recusada: 'chave recusada',
                         recusada: 'recusada pela ElevenLabs', rede: 'sem conexão' };
  function motivoEleven(c) { return MOTIVOS_ELEVEN[c.motivo] || 'sem resposta'; }
  function anelConta(nome, c, emUso) {
    if (!c) return anelHTML(nome, 0, 'neutro', '…', 'consultando');
    if (!c.ok) return anelHTML(nome, 0, 'neutro', '—', motivoEleven(c));
    var resta = Math.max(0, c.limite - c.usados), p = c.limite ? resta / c.limite * 100 : 0;
    var sub2 = emUso ? 'falando agora' : (resta <= 0 && c.renova_em ? 'volta ' + dataBR(c.renova_em).slice(0, 5) : 'créditos');
    return anelHTML(nome, p, resta <= 0 ? 'vermelho' : corRestante(p), curto(resta), sub2);
  }

  function anelGroq(r) {
    var tot = r.total_usd || 0, p = tot > 0 ? (r.groq.usd || 0) / tot * 100 : 0;
    var centro = p > 0 && p < 1 ? '&lt;1%' : num(p, 0) + '%';
    return anelHTML('Parte do gasto', p, 'azul', centro, 'do total do mês');
  }
  function anelGnews(r) {
    var gn = r.gnews;
    if (!r.atual || gn.hoje == null || !gn.limite_dia) return '';
    var resta = Math.max(0, gn.limite_dia - gn.hoje), p = resta / gn.limite_dia * 100;
    return anelHTML('Buscas hoje', p, corRestante(p), String(resta), 'restantes');
  }

  function servicoTopo(icone, nome, valor, sub, cor) {
    return '<div class="cons-serv' + (cor ? ' cons-' + cor : '') + '">' +
      '<div class="cons-serv-nome">' + ic(icone, 13) + '<span>' + nome + '</span></div>' +
      '<div class="cons-serv-val">' + valor + '</div>' +
      (sub ? '<div class="cons-serv-sub">' + sub + '</div>' : '') +
    '</div>';
  }
  function topoHTML(r) {
    var reais = r.cotacao_brl ? '<div class="cons-sub">≈ ' + brl(r.total_usd * r.cotacao_brl) + '</div>' : '';
    return '<div class="cons-topo">' +
        '<div class="cons-topo-esq">' +
          '<div class="cons-rotulo">Gasto em ' + esc(nomeMes(r.mes).split(' de ')[0]) + '</div>' +
          '<div class="cons-big">' + usd(r.total_usd) + '</div>' + reais +
          (r.previsao_usd != null ? '<div class="cons-sub">fecha em <b>' + usd(r.previsao_usd) + '</b></div>' : '') +
        '</div>' +
        '<div class="cons-servicos" id="consServicos">' +
          servicoTopo(IC.claude, 'Claude', usd(r.claude.usd)) +
          servicoTopo(IC.voz, 'ElevenLabs', usd(assinaturaEleven(r))) +
          servicoTopo(IC.escuta, 'Groq', usd(r.groq.usd)) +
          servicoTopo(IC.noticias, 'GNews', 'grátis') +
        '</div>' +
      '</div>';
  }

  function claudeHTML(r) {
    var cl = r.claude;
    var usos = Object.keys(cl.por_origem || {}).map(function (k) { return { k: k, v: cl.por_origem[k] }; })
      .sort(function (a, b) { return b.v - a.v; });

    var porUso = usos.length
      ? usos.map(function (u) { return linha(esc(NOMES_ORIGEM[u.k] || u.k), usd(u.v)); }).join('')
      : '<div class="cons-vazio">Nenhum uso neste mês.</div>';
    if (cl.custo_medio_conversa_usd != null) {
      porUso += '<div class="cons-nota">' + cl.conversas + ' pedidos respondidos, em média ' + usd(cl.custo_medio_conversa_usd) + ' cada.</div>';
    }
    var semPreco = cl.modelos_sem_preco && cl.modelos_sem_preco.length
      ? '<div class="cons-aviso-box">Sem preço na tabela (contado como US$ 0): ' + esc(cl.modelos_sem_preco.join(', ')) + '. Adicione em Configurações, Consumo.</div>' : '';
    var modelos = Object.keys(cl.por_modelo || {}).map(function (m) { return linha(esc(NOMES_MODELO[m] || m), usd(cl.por_modelo[m])); }).join('');
    var tec =
      '<div class="cons-det-t cons-det-t1">Por uso</div>' + porUso +
      '<div class="cons-det-t">Técnico</div>' +
      linha('Chamadas ao Claude', cl.chamadas) +
      linha('Texto lido (tokens de entrada)', tokens(cl.tokens.entrada)) +
      linha('Texto escrito (tokens de saída)', tokens(cl.tokens.saida)) +
      linha('Memória rápida gravada (cache)', tokens(cl.tokens.cache_5m + cl.tokens.cache_1h)) +
      linha('Memória rápida reaproveitada', tokens(cl.tokens.cache_lido)) +
      linha('Economia com a memória rápida', (cl.economia_cache_usd < 0 ? '− ' : '') + usd(Math.abs(cl.economia_cache_usd))) +
      (modelos ? '<div class="cons-det-t">Por modelo</div>' + modelos : '') +
      '<div class="cons-nota">O Claude cobra pelo texto que lê e escreve. A memória rápida guarda a parte que se repete em todo pedido e sai mais barata.</div>';
    return cartao(IC.claude, 'Claude', usd(cl.usd), 'Texto e conversa (estimativa)', aneisCartao(anelClaude(r)) + semPreco + detalhes(tec));
  }

  function groqHTML(r) {
    var g = r.groq;
    var corpo = aneisCartao(anelGroq(r)) + linha('Áudio que ela ouviu', num(g.minutos, 1) + ' min') +
      detalhes(linha('Transcrições', g.chamadas) + linha('Minutos cobrados', num(g.minutos_cobrados, 1) + ' min') +
        '<div class="cons-nota">A Groq cobra no mínimo 10 segundos por transcrição, por isso os minutos cobrados passam dos ouvidos.</div>');
    return cartao(IC.escuta, 'Groq', usd(g.usd), 'Escuta: transforma sua fala em texto. Uma chave.', corpo);
  }

  function gnewsHTML(r) {
    var gn = r.gnews;
    var anel = anelGnews(r);
    var corpo = aneisCartao(anel) + (!anel && gn.hoje != null ? linha('Buscas hoje', gn.hoje + ' de ' + gn.limite_dia) : '') + linha('Buscas no mês', gn.mes) +
      '<div class="cons-nota">Plano grátis. Zera às 21h.</div>';
    return cartao(IC.noticias, 'GNews', 'grátis', '', corpo);
  }

  function assinaturaEleven(r) { return (r.elevenlabs && r.elevenlabs.assinatura_usd) || 0; }

  function avisoConta(nome, c) {
    if (!c || c.ok || c.motivo === 'sem_chave') return '';
    var chave = 'A chave da ' + nome.toLowerCase() + (c.final_chave ? ' (final ' + esc(c.final_chave) + ')' : '');
    var t;
    if (c.motivo === 'sem_permissao') {
      t = chave + ' está sem a permissão de leitura de usuário' + (c.permissao ? ' (' + esc(c.permissao) + ')' : '') +
        ' na ElevenLabs. No site, em API Keys, deixe "User" como leitura nessa chave, ou crie uma nova com essa permissão e cole em Configurações, Voz e escuta.';
    } else if (c.motivo === 'chave_recusada') {
      t = 'A ElevenLabs não reconhece a chave da ' + nome.toLowerCase() + (c.final_chave ? ' (final ' + esc(c.final_chave) + ')' : '') +
        ': ela foi apagada ou trocada no site. Cole a chave atual em Configurações, Voz e escuta.';
    } else if (c.motivo === 'recusada') {
      t = 'A ElevenLabs recusou a consulta da ' + nome.toLowerCase() + (c.codigo ? ' (' + esc(c.codigo) + ')' : '') + '.';
    } else return '';
    if (c.fonte_chave === 'env') t += ' Essa chave vem do arquivo .env, não das Configurações.';
    return '<div class="cons-nota">' + t + '</div>';
  }

  function contaLinha(nome, c, emUso) {
    var val;
    if (!c) val = 'consultando…';
    else if (!c.ok) val = motivoEleven(c) + (c.codigo ? ' · ' + esc(c.codigo) : '');
    else {
      var resta = Math.max(0, c.limite - c.usados);
      val = (resta <= 0 ? 'esgotada' : tokens(resta) + ' restantes') + (c.renova_em ? ' · ' + (resta <= 0 ? 'volta ' : 'renova ') + dataBR(c.renova_em) : '');
    }
    return linha(nome + (emUso ? ' <span class="cons-selo">falando agora</span>' : ''), val);
  }
  function elevenHTML(e, r) {
    var el = r.elevenlabs, pc = el.por_conta || {};
    var contas, linhasContas = '';
    if (!r.atual) contas = '<div class="cons-nota">Créditos das contas só no mês atual.</div>';
    else {
      var temReserva = e && e.reserva;
      linhasContas = contaLinha('Principal', e ? e.principal : null, temReserva && e.em_uso === 'principal') +
        (temReserva ? contaLinha('Reserva', e.reserva, e.em_uso === 'reserva') : '');
      contas = aneisCartao(
          anelConta(temReserva ? 'Principal' : 'Créditos', e ? e.principal : null, temReserva && e.em_uso === 'principal') +
          (temReserva ? anelConta('Reserva', e.reserva, e.em_uso === 'reserva') : '')) +
        (temReserva && e.em_uso === 'nenhuma' ? '<div class="cons-aviso-box">As duas contas estão sem créditos. A Beka segue só no texto até renovar.</div>' : '') +
        (e && !e.reserva ? '<div class="cons-nota">Sem conta reserva (Configurações, Voz e escuta).</div>' : '') +
        (e ? avisoConta('Principal', e.principal) + (temReserva ? avisoConta('Reserva', e.reserva) : '') : '');

      if (e) [['principal', 'Principal'], ['reserva', 'Reserva']].forEach(function (k) {
        var c = e[k[0]];
        if (c && c.final_chave) linhasContas += linha('Chave da ' + k[1].toLowerCase(), 'final ' + esc(c.final_chave) +
          (c.fonte_chave === 'env' ? ' · arquivo .env' : (c.fonte_chave === 'settings' ? ' · Configurações' : '')));
      });
    }
    var ap = (el.assinatura_por_conta || {});
    var assinaturas = '<div class="cons-det-t">Assinatura no mês</div>' +
      linha('Principal', usd(ap.principal || 0)) + linha('Reserva', usd(ap.reserva || 0)) +
      '<div class="cons-nota">Valor fixo de cada conta, em Configurações, Consumo. Entra no total do mês.</div>';
    var porConta = (pc.principal && pc.principal.falas) || (pc.reserva && pc.reserva.falas)
      ? linha('Falas pela principal', pc.principal.falas + ' · ' + tokens(pc.principal.caracteres) + ' caracteres') +
        linha('Falas pela reserva', pc.reserva.falas + ' · ' + tokens(pc.reserva.caracteres) + ' caracteres') +
        (pc.sem_conta && pc.sem_conta.falas ? linha('Falas antes de separar por conta', pc.sem_conta.falas + ' · ' + tokens(pc.sem_conta.caracteres) + ' caracteres') : '')
      : '';
    var tec = linhasContas + assinaturas + '<div class="cons-det-t">Uso no mês</div>' +
      linha('Voz (falas da Beka)', el.falas + ' · ' + tokens(el.caracteres_local) + ' caracteres') +
      linha('Escuta ao vivo (Scribe)', num(el.escuta_minutos || 0, 1) + ' min · ' + (el.escutas || 0) + ' vez' + ((el.escutas || 0) === 1 ? '' : 'es')) +
      porConta +
      '<div class="cons-nota">Contagem do próprio app. Os créditos somam a voz e a escuta; a escuta usa sempre a principal. Quando a principal acaba, a reserva fala até virar o mês.</div>';
    return contas + detalhes(tec);
  }

  function painelHTML(r) {
    var opcoes = (r.meses || []).map(function (m) {
      return '<option value="' + m + '"' + (m === r.mes ? ' selected' : '') + '>' + nomeMes(m) + '</option>';
    }).join('');
    return '' +
      '<div class="kb-modal-header cons-header">' +
        '<span class="kb-modal-label cons-titulo">' + ic(IC.consumo, 15) + 'Consumo da Beka</span>' +
        '<select class="kb-modal-title-input cons-mes" id="consMes"' + Acoes.html('bekaConsumoAbrir', [Acoes.VALOR], 'change') + ' aria-label="Mês">' + opcoes + '</select>' +
        '<button class="kb-modal-close" data-acao="bekaConsumoFechar" aria-label="Fechar">' + ic(IC.fechar, 16) + '</button>' +
      '</div>' +
      '<div class="cons-corpo">' +
        topoHTML(r) +
        barrasHTML(r) +

        '<div class="cons-grade">' +
          '<div class="cons-col">' + claudeHTML(r) + groqHTML(r) + '</div>' +
          '<div class="cons-col">' +
            '<div class="cons-card"><div class="cons-card-t">' + ic(IC.voz) + '<span>ElevenLabs</span><b>' + usd(assinaturaEleven(r)) + '</b></div>' +
              '<div class="cons-card-sub">Voz e escuta ao vivo. Assinatura das duas contas.</div>' +
              '<div id="consEleven">' + elevenHTML(null, r) + '</div></div>' +
            gnewsHTML(r) +
          '</div>' +
        '</div>' +
        '<div class="cons-rodape">Os anéis mostram o que falta; o da Groq, a parte dela no gasto. O total soma Claude, Groq e a assinatura das contas da ElevenLabs. Valores em dólar são estimativa' + (r.precos_consultados_em ? ' (preços de ' + dataBR(r.precos_consultados_em + 'T12:00:00') + ')' : '') +
          '; a conta oficial é a do site de cada serviço.</div>' +
      '</div>';
  }

  window.bekaConsumoAbrir = function (mes) {
    if (!API) return;
    API.resumo(typeof mes === 'string' ? mes : null).then(function (r) {
      var ov = document.getElementById('consumoOv');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'consumoOv';
        ov.className = 'kb-modal-ov cons-ov';
        ov.addEventListener('click', function (e) { if (e.target === ov) window.bekaConsumoFechar(); });
        document.body.appendChild(ov);
        document.addEventListener('keydown', escFecha);
      }
      ov.innerHTML = '<div class="kb-modal cons-modal" role="dialog" aria-label="Consumo da Beka">' + painelHTML(r) + '</div>';
      ov.style.display = 'flex';
      if (r.atual) {
        ultimo = r; desenharAnel();
        var mostrarEleven = function (e) {
          var box = document.getElementById('consEleven');
          if (box) box.innerHTML = elevenHTML(e, r);
        };
        API.elevenlabs(false).then(function (e) {
          mostrarEleven(e || { principal: { ok: false, motivo: 'erro' }, reserva: null });
        }).catch(function () { mostrarEleven({ principal: { ok: false, motivo: 'rede' }, reserva: null }); });
      }
    });
  };
  function escFecha(e) { if (e.key === 'Escape') window.bekaConsumoFechar(); }
  window.bekaConsumoFechar = function () {
    var ov = document.getElementById('consumoOv');
    if (ov) ov.remove();
    document.removeEventListener('keydown', escFecha);
  };

  var CAMPOS = [['entrada', 'Entrada'], ['cache_5m', 'Grava cache 5 min'], ['cache_1h', 'Grava cache 1 h'], ['cache_lido', 'Lê cache'], ['saida', 'Saída']];
  var NOMES_MODELO = { 'claude-haiku-5-5': 'Haiku 5.5', 'claude-sonnet-5-5': 'Sonnet 5.5', 'claude-opus-5-5': 'Opus 5.5', 'claude-haiku-4-5': 'Haiku 4.5' };

  function linhaPreco(id, rotulo, p) {
    return '<tr data-modelo="' + esc(id) + '"><th>' + esc(rotulo) + '</th>' + CAMPOS.map(function (c) {
      return '<td><input type="number" step="0.001" min="0" class="kb-modal-title-input cons-preco" data-campo="' + c[0] + '" value="' + esc(p[c[0]]) + '" aria-label="' + esc(rotulo + ' — ' + c[1]) + '"></td>';
    }).join('') + '</tr>';
  }
  function configHTML(c) {
    var pr = c.precos || {};
    var linhas = Object.keys(pr.claude || {}).map(function (m) {
      var p = pr.claude[m];
      var h = linhaPreco(m, (NOMES_MODELO[m] || m) + (p.acima_100k ? ' (até 100 mil tokens)' : ''), p);
      if (p.acima_100k) h += linhaPreco(m + '|acima_100k', (NOMES_MODELO[m] || m) + ' (acima de 100 mil)', p.acima_100k);
      return h;
    }).join('');
    var g = (pr.groq || {})['whisper-large-v3'] || { por_hora: 0, minimo_seg: 10 };
    return '' +
      '<div class="sk-section-title">Ajustes</div>' +
      '<div class="cons-cfg-linha">' +
        '<label><span class="kb-modal-label">Cotação do dólar (R$) — opcional</span><input type="number" min="0" step="0.01" class="kb-modal-title-input" id="consCotacao" placeholder="ex.: 5,40" value="' + esc(c.cotacao_brl == null ? '' : c.cotacao_brl) + '"></label>' +
        '<label><span class="kb-modal-label">Limite diário do GNews</span><input type="number" min="1" step="1" class="kb-modal-title-input" id="consGnews" value="' + esc(c.gnews_limite_dia) + '"></label>' +
      '</div>' +
      '<div class="sk-hint">Os anéis mostram o que falta: verde acima de 30%, amarelo até 10% e vermelho abaixo. GNews: plano grátis = 100 por dia.</div>' +
      recargasHTML(c) +
      assinaturasHTML(c) +
      '<div class="sk-section-title">Preços do Claude (US$ por milhão de tokens)</div>' +
      '<div class="cons-tabela-wrap"><table class="cons-tabela"><thead><tr><th>Modelo</th>' +
        CAMPOS.map(function (x) { return '<th>' + x[1] + '</th>'; }).join('') + '</tr></thead><tbody id="consPrecos">' + linhas + '</tbody></table></div>' +
      '<div class="sk-section-title">Preço da Groq (escuta)</div>' +
      '<div class="cons-cfg-linha">' +
        '<label><span class="kb-modal-label">whisper-large-v3: US$ por hora de áudio</span><input type="number" min="0" step="0.001" class="kb-modal-title-input" id="consGroqHora" value="' + esc(g.por_hora) + '"></label>' +
        '<label><span class="kb-modal-label">Mínimo cobrado por pedido (s)</span><input type="number" min="0" step="1" class="kb-modal-title-input" id="consGroqMin" value="' + esc(g.minimo_seg) + '"></label>' +
      '</div>' +
      '<div class="sk-hint">Preços oficiais consultados em ' + esc(dataBR(((c.precos_oficiais || {}).consultado_em || '') + 'T12:00:00')) +
        ' em platform.claude.com/docs/en/about-claude/pricing e console.groq.com/docs/speech-to-text. Se mudarem, corrija aqui: o mês inteiro é recalculado.</div>' +
      '<div class="cons-cfg-botoes">' +
        '<button class="kb-modal-save"' + Acoes.html('_consumoSalvarConfig', [false]) + '>Salvar</button>' +
        '<button class="kb-modal-save cons-btn-sec"' + Acoes.html('_consumoSalvarConfig', [true]) + '>Restaurar preços oficiais</button>' +
      '</div>' +
      '<div class="sk-hint" id="consCfgStatus" role="status"></div>';
  }

  function assinaturasHTML(c) {
    var a = c.assinaturas_elevenlabs || {}, st = c.elevenlabs_starter || {};
    return '<div class="sk-section-title">Assinatura da ElevenLabs (US$ por mês)</div>' +
      '<div class="cons-cfg-linha">' +
        '<label><span class="kb-modal-label">Conta principal</span><input type="number" min="0" step="0.01" class="kb-modal-title-input" id="consElevenPrincipal" value="' + esc(a.principal == null ? '' : a.principal) + '"></label>' +
        '<label><span class="kb-modal-label">Conta reserva</span><input type="number" min="0" step="0.01" class="kb-modal-title-input" id="consElevenReserva" value="' + esc(a.reserva == null ? '' : a.reserva) + '"></label>' +
      '</div>' +
      '<div class="sk-hint">Plano Starter: US$ ' + esc(num(st.usd || 6, 2)) + ' por mês no site da ElevenLabs' +
        (st.consultado_em ? ' em ' + esc(dataBR(st.consultado_em + 'T12:00:00')) : '') + '. Se uma conta não for paga, coloque 0.</div>';
  }

  function hojeISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function recargasHTML(c) {
    var rc = c.recargas_claude || [];
    var lista = rc.length
      ? rc.map(function (r, i) {
          return '<div class="cons-recarga"><span>' + dataBR(r.data + 'T12:00:00') + '</span><b>' + usd(r.usd) + '</b>' +
            '<button class="cons-recarga-x"' + Acoes.html('_consumoRemoverRecarga', [i]) + ' aria-label="Apagar a recarga de ' + esc(dataBR(r.data + 'T12:00:00')) + '">' + ic(IC.fechar, 13) + '</button></div>';
        }).join('')
      : '<div class="sk-hint">Nenhuma recarga registrada ainda.</div>';
    return '<div class="sk-section-title" id="consRecargasTitulo">Créditos do Claude</div>' +
      '<div class="cons-recargas">' + lista + '</div>' +
      '<div class="cons-cfg-linha">' +
        '<label><span class="kb-modal-label">Data da recarga</span><input type="date" class="kb-modal-title-input" id="consRecargaData" max="' + hojeISO() + '" value="' + hojeISO() + '"></label>' +
        '<label><span class="kb-modal-label">Valor (US$)</span><input type="number" min="0.01" step="0.01" class="kb-modal-title-input" id="consRecargaValor" placeholder="ex.: 20"></label>' +
      '</div>' +
      '<div class="cons-cfg-botoes"><button class="kb-modal-save"' + Acoes.html('_consumoAdicionarRecarga', []) + '>Adicionar recarga</button></div>' +
      '<div class="sk-hint">Cada vez que você comprar crédito no Claude, registre aqui. O anel mostra o saldo estimado: recargas menos o gasto desde a primeira. Se ficar diferente do site, apague tudo e registre o saldo que o site mostra hoje.</div>' +
      '<div class="sk-hint" id="consRecargaStatus" role="status"></div>';
  }
  function salvarRecargas(lista, msg) {
    return API.saveConfig({ recargas_claude: lista }).then(function (res) {
      if (!res.ok) { var st = document.getElementById('consRecargaStatus'); if (st) st.textContent = res.erros.join(' '); return; }
      preencherConfig().then(function () {
        var st2 = document.getElementById('consRecargaStatus');
        if (st2) st2.textContent = msg;
      });
      atualizar();
    });
  }
  window._consumoAdicionarRecarga = function () {
    if (!API) return;
    var data = (document.getElementById('consRecargaData') || {}).value || '';
    var valor = lerNumero('consRecargaValor');
    API.getConfig().then(function (c) {
      var lista = (c.recargas_claude || []).slice();
      lista.push({ data: data, usd: valor });
      salvarRecargas(lista, 'Recarga registrada.');
    });
  };
  window._consumoRemoverRecarga = function (i) {
    if (!API) return;
    API.getConfig().then(function (c) {
      var lista = (c.recargas_claude || []).slice();
      if (i < 0 || i >= lista.length) return;
      lista.splice(i, 1);
      salvarRecargas(lista, 'Recarga apagada.');
    });
  };

  window._consumoAbrirRecargas = function () {
    window.bekaConsumoFechar();
    if (typeof openSettings === 'function') openSettings();
    if (typeof window._switchSettingsTab === 'function') window._switchSettingsTab('consumo');
    setTimeout(function () {
      var t = document.getElementById('consRecargasTitulo');
      if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
      var v = document.getElementById('consRecargaValor');
      if (v) v.focus();
    }, 300);
  };

  function preencherConfig() {
    var box = document.getElementById('consumoSettings');
    if (!box || !API) return Promise.resolve();
    return API.getConfig().then(function (c) { box.innerHTML = configHTML(c); });
  }
  function lerNumero(id) {
    var el = document.getElementById(id);
    var v = el ? String(el.value).trim().replace(',', '.') : '';
    return v === '' ? null : Number(v);
  }
  window._consumoSalvarConfig = function (restaurar) {
    if (!API) return;
    var p = { cotacao_brl: lerNumero('consCotacao'), gnews_limite_dia: lerNumero('consGnews'),
              assinaturas_elevenlabs: { principal: lerNumero('consElevenPrincipal'), reserva: lerNumero('consElevenReserva') } };
    if (restaurar) p.restaurar_precos = true;
    else {
      var precos = { claude: {}, groq: { 'whisper-large-v3': { por_hora: lerNumero('consGroqHora'), minimo_seg: lerNumero('consGroqMin') } } };
      document.querySelectorAll('#consPrecos tr').forEach(function (tr) {
        var partes = tr.getAttribute('data-modelo').split('|');
        var bloco = {};
        tr.querySelectorAll('.cons-preco').forEach(function (inp) {
          var v = String(inp.value).trim().replace(',', '.');
          bloco[inp.getAttribute('data-campo')] = v === '' ? null : Number(v);
        });
        if (partes[1]) { precos.claude[partes[0]] = precos.claude[partes[0]] || {}; precos.claude[partes[0]].acima_100k = bloco; }
        else precos.claude[partes[0]] = Object.assign(bloco, (precos.claude[partes[0]] || {}).acima_100k ? { acima_100k: precos.claude[partes[0]].acima_100k } : {});
      });
      p.precos = precos;
    }
    API.saveConfig(p).then(function (res) {
      var st = document.getElementById('consCfgStatus');
      if (!res.ok) { if (st) st.textContent = res.erros.join(' '); return; }

      (restaurar ? preencherConfig() : Promise.resolve()).then(function () {
        var st2 = document.getElementById('consCfgStatus');
        if (st2) st2.textContent = restaurar ? '✓ Preços oficiais restaurados.' : '✓ Salvo.';
      });
      if (typeof showToast === 'function') showToast('Consumo: configurações salvas', 'success');
      atualizar();
    });
  };
  if (typeof window._switchSettingsTab === 'function') {
    var trocarAbaOriginal = window._switchSettingsTab;
    window._switchSettingsTab = function (tab) {
      var r = trocarAbaOriginal.apply(this, arguments);
      if (tab === 'consumo') preencherConfig();
      return r;
    };
  }

  window.bekaConsumoResumo = function (mes) {
    if (!API) return Promise.resolve(null);
    return Promise.all([API.resumo(mes || null), API.elevenlabs(false).catch(function () { return null; })]);
  };

  setTimeout(atualizar, 1200);
})();

Acoes.permitir('bekaConsumoAbrir', 'bekaConsumoFechar', '_consumoSalvarConfig', '_consumoAdicionarRecarga', '_consumoRemoverRecarga', '_consumoAbrirRecargas');
