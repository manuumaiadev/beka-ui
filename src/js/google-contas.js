

(function () {
  'use strict';

  var CORES = [
    { cor: '#3b82f6', nome: 'Azul' },     { cor: '#8b5cf6', nome: 'Roxo' },
    { cor: '#10b981', nome: 'Verde' },    { cor: '#f59e0b', nome: 'Laranja' },
    { cor: '#ef4444', nome: 'Vermelho' }, { cor: '#ec4899', nome: 'Rosa' },
    { cor: '#14b8a6', nome: 'Turquesa' }, { cor: '#64748b', nome: 'Cinza' }
  ];

  var MOTIVOS = {
    cancelado: 'A janela do Google foi fechada antes de terminar.',
    sem_client_id: 'Falta o Client ID do Google (campo acima).',
    sem_client_secret: 'O Google pediu o Client Secret (campo acima).',
    mesma_conta: 'Essa conta já está conectada no outro papel (pessoal/trabalho).',
    conta_diferente: 'Na janela do Google foi escolhida outra conta. Escolha a conta certa.',
    conta_desconhecida: 'Essa conta não está mais na lista.',
    limite: 'Dá para conectar até 8 contas.',
    apelido: 'O apelido precisa ter de 1 a 30 letras.',
    apelido_repetido: 'Já existe uma conta com esse apelido.',
    apelido_reservado: '"Todas" é usado no filtro; escolha outro apelido.',
    cor: 'Essa cor não vale.',
    sem_email: 'O Google não informou o e-mail da conta. Tente de novo.',
    state: 'A resposta do Google não conferiu. Tente de novo.',
    timeout: 'O Google demorou demais. Tente de novo.',
    access_denied: 'O acesso não foi permitido na janela do Google.'
  };
  function motivo(m) {
    m = String(m || '');
    if (MOTIVOS[m]) return MOTIVOS[m];
    if (/^cofre_/.test(m)) return 'O cofre do app não conseguiu guardar o login.';
    return 'Não deu certo (' + m.slice(0, 60) + ').';
  }

  function api() { return window.bekaGoogleAPI || null; }
  function contas() { try { return api() ? api().contas() : []; } catch (e) { return []; } }
  function toast(t, tipo) { if (typeof showToast === 'function') showToast(t, tipo); }

  function aviso(texto, tipo) {
    var el = document.getElementById('googleStatus');
    if (!el) return;
    el.textContent = texto || '';
    el.className = 'gc-status' + (tipo ? ' gc-status--' + tipo : '');
  }

  function avisarApp() {
    try { document.dispatchEvent(new CustomEvent('beka:google-contas')); } catch (e) {}
  }

  function el(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function botao(cls, texto, titulo) {
    var b = el('button', cls, texto);
    b.type = 'button';
    if (titulo) { b.title = titulo; b.setAttribute('aria-label', titulo); }
    return b;
  }

  function linha(c, total) {
    var li = el('li', 'gc-conta');
    li.dataset.id = c.id;

    var bola = botao('gc-bola', '', 'Trocar a cor da conta ' + c.apelido);
    bola.style.background = c.cor;
    bola.setAttribute('aria-expanded', 'false');

    var meio = el('div', 'gc-meio');
    var nome = el('input', 'gc-apelido');
    nome.type = 'text'; nome.maxLength = 30; nome.value = c.apelido;
    nome.spellcheck = false; nome.autocomplete = 'off';
    nome.setAttribute('aria-label', 'Apelido da conta ' + (c.email || c.apelido));
    var email = el('div', 'gc-email', c.email || 'o e-mail aparece depois do primeiro uso');
    meio.appendChild(nome); meio.appendChild(email);

    var lado = el('div', 'gc-lado');
    if (c.padrao) {
      var selo = el('span', 'gc-padrao', 'Padrão');
      selo.title = 'Eventos e tarefas novos vão para esta conta quando você não disser qual';
      lado.appendChild(selo);
    } else {
      var tornar = botao('gc-link', 'Tornar padrão');
      tornar.addEventListener('click', function () { editar(c.id, { padrao: true }, 'Agora "' + c.apelido + '" é a conta padrão.'); });
      lado.appendChild(tornar);
    }

    var acoes = el('div', 'gc-acoes');
    var renovar = botao('gc-link', 'Renovar permissões');
    renovar.title = 'Abre a janela do Google para aceitar as permissões de novo';
    renovar.addEventListener('click', function () { renovarPermissoes(c, renovar); });
    var sair = botao('gc-link gc-link--perigo', 'Desconectar');
    sair.addEventListener('click', function () { confirmarSaida(c, acoes); });
    acoes.appendChild(renovar); acoes.appendChild(sair);

    var paleta = el('div', 'gc-paleta');
    paleta.hidden = true;
    paleta.setAttribute('role', 'group');
    paleta.setAttribute('aria-label', 'Cor da conta ' + c.apelido);
    CORES.forEach(function (k) {
      var p = botao('gc-cor' + (k.cor === c.cor ? ' is-on' : ''), '', k.nome);
      p.style.background = k.cor;
      p.setAttribute('aria-pressed', k.cor === c.cor ? 'true' : 'false');
      p.addEventListener('click', function () { editar(c.id, { cor: k.cor }, ''); });
      paleta.appendChild(p);
    });
    bola.addEventListener('click', function () {
      paleta.hidden = !paleta.hidden;
      bola.setAttribute('aria-expanded', paleta.hidden ? 'false' : 'true');
    });

    nome.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); nome.blur(); }
      if (ev.key === 'Escape') { nome.value = c.apelido; nome.blur(); }
    });
    nome.addEventListener('change', function () {
      var novo = nome.value.replace(/\s+/g, ' ').trim();
      if (novo === c.apelido) { nome.value = c.apelido; return; }
      editar(c.id, { apelido: novo }, 'Apelido salvo: ' + novo + '.', function () { nome.value = c.apelido; });
    });

    li.appendChild(bola); li.appendChild(meio); li.appendChild(lado);
    li.appendChild(acoes); li.appendChild(paleta);
    return li;
  }

  function confirmarSaida(c, acoes) {
    var antes = Array.prototype.slice.call(acoes.childNodes);
    acoes.textContent = '';
    acoes.classList.add('gc-acoes--confirma');
    var pergunta = el('span', 'gc-pergunta', 'Desconectar "' + c.apelido + '"? A Beka deixa de ver os e-mails e a agenda dessa conta.');
    var sim = botao('gc-btn gc-btn--perigo', 'Sim, desconectar');
    var nao = botao('gc-btn', 'Cancelar');
    nao.addEventListener('click', function () {
      acoes.textContent = '';
      acoes.classList.remove('gc-acoes--confirma');
      antes.forEach(function (n) { acoes.appendChild(n); });
    });
    sim.addEventListener('click', async function () {
      sim.disabled = true; nao.disabled = true;
      var r = null;
      try { r = await api().desconectar(c.id); } catch (e) {}
      if (r && r.ok) {
        toast('Conta "' + c.apelido + '" desconectada.', 'success');
        aviso('');
        render(); avisarApp();
      } else {
        aviso(motivo(r && r.motivo), 'erro');
        render();
      }
    });
    acoes.appendChild(pergunta); acoes.appendChild(sim); acoes.appendChild(nao);
    nao.focus();
  }

  async function editar(id, mudancas, ok, seFalhar) {
    var r = null;
    try { r = await api().editar(id, mudancas); } catch (e) {}
    if (r && r.ok) {
      aviso(ok || '', ok ? 'ok' : '');
      render(); avisarApp();
    } else {
      aviso(motivo(r && r.motivo), 'erro');
      if (seFalhar) seFalhar();
    }
  }

  async function renovarPermissoes(c, btn) {
    btn.disabled = true;
    aviso('Abrindo a janela do Google para "' + c.apelido + '"…');
    var r = null;
    try { r = await api().reconectar(c.id); } catch (e) {}
    btn.disabled = false;
    if (r && r.ok) { aviso('Permissões de "' + c.apelido + '" renovadas.', 'ok'); render(); avisarApp(); }
    else aviso(motivo(r && r.motivo), 'erro');
  }

  async function adicionar() {
    var btn = document.getElementById('googleAddBtn');
    if (!api()) { aviso('A ponte do Google não está disponível.', 'erro'); return; }
    if (btn) btn.disabled = true;
    aviso('Abrindo a janela do Google… escolha a conta que quer conectar.');
    var r = null;
    try { r = await api().adicionar(); } catch (e) {}
    if (btn) btn.disabled = false;
    if (r && r.ok) {
      var c = contas().find(function (x) { return x.id === r.id; }) || {};
      var nome = c.apelido || 'Conta';
      aviso(r.nova ? 'Conta "' + nome + '" conectada.' : 'A conta "' + nome + '" já estava na lista; o login dela foi renovado.', 'ok');
      toast(r.nova ? 'Google conectado: ' + nome : 'Login renovado: ' + nome, 'success');
      if (r.nova && contas().length === 1 && typeof fetchGoogleUserInfo === 'function') fetchGoogleUserInfo();
      render(); avisarApp();
    } else {
      aviso(motivo(r && r.motivo), 'erro');
    }
  }

  function render() {
    var ul = document.getElementById('googleContasLista');
    var btn = document.getElementById('googleAddBtn');
    if (!ul) return;
    var l = contas();
    ul.textContent = '';
    l.forEach(function (c) { ul.appendChild(linha(c, l.length)); });
    ul.hidden = !l.length;
    if (btn) btn.textContent = l.length ? '+ Adicionar conta Google' : 'Conectar conta Google';
  }

  function ligar() {
    var btn = document.getElementById('googleAddBtn');
    if (btn && !btn.dataset.ligado) {
      btn.dataset.ligado = '1';
      btn.addEventListener('click', adicionar);
    }
  }

  window.bekaGoogleContasRender = function () { ligar(); render(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
