

var BekaInicio = (function () {
  'use strict';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function saudacao(h) { return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

  function iniciais(nome) {
    var p = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'B';
    return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : p[0].slice(0, 2)).toUpperCase();
  }
  function dataLonga(d) { return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function hora(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  function climaHTML(w) {
    if (!w || w.temp == null) return '<div>Clima indisponível agora</div>';
    var ico = typeof bekaClimaIcone === 'function' ? bekaClimaIcone(w) : '';
    return ico + '<div><b>' + Math.round(w.temp) + '°</b>' + esc((w.city || '') + (w.desc ? ' · ' + w.desc : '')) + '</div>';
  }

  function fotoDela() { try { return (JSON.parse(localStorage.getItem('ap_health_profile') || '{}') || {}).foto || ''; } catch (e) { return ''; } }
  function topoHTML(d, nome, w) {
    var foto = fotoDela();
    var sau = saudacao(d.getHours()) + (nome ? ', ' + esc(nome) : '');
    return '<div class="in-card in-topo">' +
      '<div class="in-avatar">' + (foto ? '<img src="' + esc(foto) + '" alt="">' : esc(iniciais(nome))) + '</div>' +
      '<div class="in-id"><div class="in-kicker">01 Início <span>· Visão geral do dia</span></div>' +
      '<div class="in-saudacao" id="inSaudacao">' + sau + '</div></div>' +
      '<div class="in-clima" id="inClima">' + climaHTML(w) + '</div><div class="in-hora" id="inHora">' + hora(d) + '</div></div>';
  }

  function tarefasHTML(tf) {
    return tf.length
      ? '<ul class="in-lista">' + tf.map(function (t) {
          return '<li class="in-tf' + (t.concluida ? ' feita' : '') + '"><button type="button" class="in-check" role="checkbox" aria-checked="' + !!t.concluida + '" aria-label="' +
            (t.concluida ? 'Desmarcar' : 'Concluir') + ': ' + esc(t.titulo) + '"' + Acoes.html('inicioTarefa', [String(t.id), !t.concluida]) + '>' + (t.concluida ? CHECK : '') + '</button>' +
            '<span class="in-tit">' + esc(t.titulo) + '</span>' + (t.data ? '<span class="in-data-tf">' + esc(t.data.slice(8) + '/' + t.data.slice(5, 7)) + '</span>' : '') + '</li>';
        }).join('') + '</ul>'
      : '<div class="in-vazio"><b>Nenhuma tarefa neste mês</b>Anote uma abaixo.</div>';
  }
  function contador(tf) {
    return tf.filter(function (t) { return t.concluida; }).length + '/' + tf.length;
  }

  function todasTarefas() {
    if (typeof agendaTarefasDoMes !== 'function') return [];
    var d = new Date(), tf = agendaTarefasDoMes(d.getFullYear(), d.getMonth());
    return tf.filter(function (t) { return !t.concluida; }).concat(tf.filter(function (t) { return t.concluida; }));
  }
  function nomeDela() { var n = localStorage.getItem('ap_nome'); return n ? n.trim() : ''; }
  function wAtual() { return typeof wCache !== 'undefined' ? wCache : null; }

  function listas() {
    var tf = todasTarefas(), t = document.getElementById('inTarefas'), c = document.getElementById('inContador');
    if (t) t.innerHTML = tarefasHTML(tf);
    if (c) c.textContent = contador(tf);
  }

  var _tick = 0;
  function andar() {
    var h = document.getElementById('inHora');
    if (!h) { clearInterval(_tick); _tick = 0; return; }
    var d = new Date(), antes = h.textContent;
    h.textContent = hora(d);
    if (antes !== h.textContent) {
      document.getElementById('inSaudacao').textContent = saudacao(d.getHours()) + (nomeDela() ? ', ' + nomeDela() : '');
      document.getElementById('inClima').innerHTML = climaHTML(wAtual());
    }
  }

  function montar(body) {
    var d = new Date(), tf = todasTarefas(), nome = nomeDela();
    body.innerHTML = '<div class="in-wrap">' + topoHTML(d, nome, wAtual()) + '<div class="in-grade">' +
      '<div class="in-agenda">' + (typeof BekaWidgets !== 'undefined' ? BekaWidgets.cartaoAgenda(false) : '') +
        '<button type="button" class="in-btn in-ver"' + Acoes.html('inicioVerAgenda', []) + '>Ver agenda</button></div>' +
      '<div class="in-card"><div class="in-hd"><h3>Tarefas Prioritárias</h3><small id="inContador">' + contador(tf) + '</small></div><div id="inTarefas">' + tarefasHTML(tf) + '</div>' +
        '<input class="in-nova" id="inNova" type="text" maxlength="120" placeholder="Tarefa rápida… (Enter)" aria-label="Nova tarefa" data-acao-keydown="inicioTarefaAdd" data-tecla="Enter" data-args=\'[{"$":"el"}]\'></div>' +
      '<div class="in-card"><div class="in-hd"><h3>Notícias</h3><small>Feed</small></div><div id="inNoticias"><div class="sp-empty-sm">Carregando notícias…</div></div></div>' +
      '</div></div>';
    if (typeof agendaRenderCardHoje === 'function') agendaRenderCardHoje();
    if (!_tick) _tick = setInterval(andar, 1000);
    if (typeof _loadNewsSnippet === 'function') _loadNewsSnippet(false, document.getElementById('inNoticias'));
  }

  return { montar: montar, listas: listas, saudacao: saudacao, iniciais: iniciais, dataLonga: dataLonga, topoHTML: topoHTML, tarefasHTML: tarefasHTML, contador: contador };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaInicio;
function bekaInicioRedesenhar() { if (window._bekaCurrentView === 'inicio') BekaInicio.listas(); }
Acoes.registrar({
  inicioTarefa: function (el, ev, id, feita) { if (typeof agendaDefinirTarefa === 'function') agendaDefinirTarefa(id, feita); },
  inicioVerAgenda: function () { if (typeof agendaAbrirTela === 'function') agendaAbrirTela(); },
  inicioTarefaAdd: async function (el, ev, campo) {
    var titulo = String((campo || el).value || '').trim().slice(0, 120);
    if (!titulo) return;
    (campo || el).value = '';
    await execAction({ acao: 'criar_tarefa', titulo: titulo, data: '', hora: '', descricao: null }, { semLoginGoogle: true });
    if (typeof agendaRedesenhar === 'function') agendaRedesenhar();
  }
});
