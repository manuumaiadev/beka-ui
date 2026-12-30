

(function () {
  var _started = false;
  var _naTela = [];
  var _erros = {};
  var PASSOS = {
    pessoal: { titulo: 'Passo 1: sua conta pessoal', sobre: 'Agenda, tarefas e e-mails do dia a dia.', nome: 'pessoal' },
    trabalho: { titulo: 'Passo 2: sua conta de trabalho', sobre: 'É onde chegam as respostas das vagas.', nome: 'de trabalho' }
  };
  var MOTIVOS = {
    cancelado: 'A janela do Google foi fechada antes de terminar.',
    sem_client_id: 'Falta o Client ID do Google: cole em Configurações → Conexões ("Agora não" abre o app).',
    sem_client_secret: 'O Google pediu o Client Secret do app. Cole aqui embaixo e conecte de novo.',
    client_secret_errado: 'O Google não aceitou o Client Secret. Confira se é o do mesmo Client ID e cole de novo.',
    mesma_conta: 'Essa conta já está no outro passo. Na janela do Google, escolha a outra conta.',
    conta_diferente: 'Na janela do Google foi escolhida outra conta. Escolha a conta certa.',
    access_denied: 'O acesso não foi permitido na janela do Google.',
    timeout: 'O Google demorou demais. Tente de novo.',
    busy: 'Já tem uma janela do Google aberta. Termine ou feche aquela primeiro.'
  };
  var PEDE_SECRET = { sem_client_secret: true, client_secret_errado: true };

  function api() { return window.bekaGoogleAPI || null; }
  function estado() { try { return api() ? api().estado() : null; } catch (e) { return null; } }
  function toast(t, tipo) { if (typeof showToast === 'function') showToast(t, tipo); }

  function el(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto) e.textContent = texto;
    return e;
  }

  function cartaoConta(p) {
    var box = el('div', 'login-conta');
    var av = el('div', 'login-conta-foto');
    if (p.foto) {
      var img = document.createElement('img');
      img.alt = ''; img.referrerPolicy = 'no-referrer'; img.src = p.foto;
      img.addEventListener('error', function () { img.remove(); av.textContent = inicial(p); });
      av.appendChild(img);
    } else av.textContent = inicial(p);
    box.appendChild(av);
    var txt = el('div', 'login-conta-texto');
    txt.appendChild(el('div', 'login-conta-nome', p.nome || p.email || 'Conta Google'));
    if (p.nome && p.email) txt.appendChild(el('div', 'login-conta-email', p.email));
    box.appendChild(txt);
    var ok = el('div', 'login-conta-ok', '✓ Conectada');
    ok.setAttribute('aria-label', 'Conectada');
    box.appendChild(ok);
    return box;
  }
  function inicial(p) { return String(p.nome || p.email || '?').trim().charAt(0).toUpperCase(); }

  function montar(st) {
    var box = document.getElementById('loginPassos');
    if (!box || !st || !Array.isArray(st.passos)) return;
    box.textContent = '';
    var mostrar = st.passos.filter(function (p) { return _naTela.indexOf(p.papel) !== -1; });
    var falta = mostrar.filter(function (p) { return !p.ok; });
    var perdeu = falta.filter(function (p) { return p.perdeu; });
    var titulo = document.getElementById('loginTitulo'), sub = document.getElementById('loginSub');
    if (!falta.length) {
      if (titulo) titulo.textContent = 'Tudo conectado!';
      if (sub) sub.textContent = 'Não vou pedir de novo.';
    } else if (perdeu.length === falta.length) {
      if (titulo) titulo.textContent = 'Preciso que você entre de novo';
      if (sub) sub.textContent = perdeu.length > 1
        ? 'As duas contas Google perderam o acesso. Entre de novo em cada uma.'
        : 'Uma conta Google perdeu o acesso. O resto continua conectado.';
    } else {
      if (titulo) titulo.textContent = 'Bem-vinda à Beka';
      if (sub) sub.textContent = 'Conecte suas duas contas Google, na ordem que quiser. É uma vez só: depois eu mantenho o acesso sozinha.';
    }
    mostrar.forEach(function (p) {
      var d = PASSOS[p.papel];
      var card = el('div', 'login-passo' + (p.ok ? ' login-passo--ok' : ''));
      card.setAttribute('data-papel', p.papel);
      card.appendChild(el('div', 'login-passo-titulo', d.titulo));
      if (p.ok) { card.appendChild(cartaoConta(p)); box.appendChild(card); return; }
      card.appendChild(el('div', 'login-passo-sobre', p.perdeu
        ? 'Sua conta ' + d.nome + (p.email ? ' (' + p.email + ')' : '') + ' perdeu o acesso ao Google (senha trocada, acesso removido ou tempo vencido). Entre de novo nela.'
        : d.sobre));
      var b = el('button', 'login-google-btn', p.perdeu ? 'Entrar de novo na conta ' + d.nome : 'Conectar conta ' + d.nome);
      b.type = 'button';
      b.addEventListener('click', function () { conectar(p, b); });
      card.appendChild(b);
      var erro = _erros[p.papel];
      if (erro) {
        var e = el('div', 'login-passo-erro', erro.texto);
        e.setAttribute('role', 'alert');
        card.appendChild(e);
        if (erro.secret) card.appendChild(campoSecret(p.papel));
      }
      box.appendChild(card);
    });
  }

  function campoSecret(papel) {
    var f = el('div', 'login-secret');
    var inp = document.createElement('input');
    inp.type = 'password'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.placeholder = 'Client Secret (GOCSPX-…)';
    inp.setAttribute('aria-label', 'Client Secret do Google');
    var b = el('button', 'login-secret-btn', 'Salvar');
    b.type = 'button';
    b.addEventListener('click', async function () {
      var v = inp.value.trim();
      if (!v) return;
      var r;
      try { r = await window.bekaCofre.salvar('google_secret', v); } catch (e) { r = { ok: false }; }
      inp.value = '';
      _erros[papel] = r && r.ok
        ? { texto: 'Client Secret salvo no cofre. Agora clique em conectar de novo.', secret: false }
        : { texto: 'Esse Client Secret não parece certo (ele começa com GOCSPX-).', secret: true };
      montar(estado());
    });
    f.appendChild(inp); f.appendChild(b);
    return f;
  }

  async function conectar(p, btn) {
    var a = api();
    if (!a) return;
    btn.disabled = true;
    btn.textContent = 'Abrindo o Google…';
    delete _erros[p.papel];
    var r;
    try { r = p.conta ? await a.entrar(p.conta) : await a.adicionar(p.papel); }
    catch (e) { r = { ok: false, motivo: 'falhou' }; }
    if (!r || !r.ok) {
      var m = String((r && r.motivo) || 'falhou');
      _erros[p.papel] = { texto: MOTIVOS[m] || 'Não deu certo (' + m.slice(0, 50) + '). Tente de novo.', secret: !!PEDE_SECRET[m] };
      montar(estado());
      return;
    }
    try { document.dispatchEvent(new CustomEvent('beka:google-contas')); } catch (e) {}
    if (p.papel === 'pessoal' && typeof fetchGoogleUserInfo === 'function') fetchGoogleUserInfo();
    var st = estado();
    montar(st);
    if (st && st.pronto) setTimeout(function () { esconder(); toast('Tudo conectado! Não vou pedir de novo.', 'success'); }, 1800);
  }

  function mostrar(st) {
    var ov = document.getElementById('loginOv');
    if (!ov) return;

    var falta = st.passos.filter(function (p) { return !p.ok; });
    _naTela = (falta.length === st.passos.length ? st.passos : falta).map(function (p) { return p.papel; });
    _erros = {};
    montar(st);
    document.body.classList.add('app-locked');
    if (typeof stopSpeaking === 'function') stopSpeaking();
    ov.style.display = 'flex';
    setTimeout(function () { ov.classList.add('show'); }, 10);
    _mountLoginOrb();
  }

  function _mountLoginOrb() {
    var mount = document.getElementById('loginOrbMount');
    if (!mount || mount.childNodes.length) return;
    if (window.BekaRobot) window.BekaRobot.mount(mount, { expression: 'normal', size: 100, particleCount: 260 });
    else setTimeout(_mountLoginOrb, 100);
  }

  function esconder() {
    document.body.classList.remove('app-locked');
    var ov = document.getElementById('loginOv');
    if (ov) {
      ov.classList.remove('show');
      setTimeout(function () { ov.style.display = 'none'; }, 350);
    }
    if (!_started) {
      _started = true;
      if (typeof window.appInit === 'function') window.appInit();
    }
  }

  var _pulou = false;
  function conferir() {
    var st = estado();
    if (!st || st.pronto) return true;
    if (_pulou && _started) return false;
    mostrar(st);
    return false;
  }

  window.skipLogin = function () {
    _pulou = true;
    esconder();
    toast('Sem as duas contas, agenda e e-mails ficam parados. Dá para conectar em ⚙️ Configurações → Conexões.', 'warn');
  };

  window.BekaBoasVindas = { conferir: conferir };

  Promise.resolve(window.bekaCofreMigracao).catch(function () {}).then(function () {
    if (conferir()) {
      if (!localStorage.getItem('ap_nome') && typeof fetchGoogleUserInfo === 'function') fetchGoogleUserInfo();
      setTimeout(esconder, 150);
    }
  });
})();
