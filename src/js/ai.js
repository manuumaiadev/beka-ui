
var wCache = null;
var pendingFile = null;

function openAttach() {
  document.getElementById('fileInput').click();
}

function handleFile(input) {
  var file = input.files[0];
  input.value = '';
  anexarArquivo(file);
}

function anexarArquivo(file) {
  if (!file) return;
  var ehImg = typeof BekaImagem !== 'undefined' && BekaImagem.ehImagem(file), ehPdf = file.type === 'application/pdf';
  if (!ehImg && !ehPdf) { showToast('Só consigo ler imagens e PDF.', 'error'); return; }
  if (ehPdf && file.size > 30 * 1024 * 1024) { showToast('Esse PDF passa de 30 MB: é grande demais.', 'error'); return; }
  var pronto = ehImg ? BekaImagem.preparar(file) : new Promise(function (ok, erro) {
    var reader = new FileReader();
    reader.onload = function (e) { ok({ base64: String(e.target.result).split(',')[1], mediaType: 'application/pdf', nome: file.name }); };
    reader.onerror = function () { erro(new Error('Não consegui ler esse arquivo.')); };
    reader.readAsDataURL(file);
  });
  pronto.then(function (a) {
    pendingFile = { name: a.nome, base64: a.base64, mediaType: a.mediaType, isImage: ehImg, isPdf: ehPdf };
    var preview = document.getElementById('attachPreview');
    var nameEl  = document.getElementById('attachName');
    var btn     = document.getElementById('attachBtn');
    if (preview) preview.style.display = 'flex';
    var thumb   = document.getElementById('attachThumb');
    if (thumb) {
      if (ehImg) { thumb.src = 'data:' + a.mediaType + ';base64,' + a.base64; thumb.style.display = ''; }
      else { thumb.removeAttribute('src'); thumb.style.display = 'none'; }
    }
    if (nameEl)  nameEl.textContent = ehImg ? '' : (a.nome.length > 10 ? a.nome.substring(0, 10) + '...' : a.nome);
    if (btn)     btn.classList.add('has-file');
    inputHasText = true;
    updateActionBtn();
  }).catch(function (e) { showToast(e.message || 'Não consegui anexar.', 'error'); });
}
if (typeof BekaImagem !== 'undefined') BekaImagem.ligar(anexarArquivo);

function bekaFotoNaBolha(el, url) {
  var b = el && el.querySelector && el.querySelector('.mbub');
  if (!b || !/^data:image\/(jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)) return;
  var img = document.createElement('img');
  img.className = 'chat-foto';
  img.alt = 'Imagem que você mandou';
  img.src = url;
  img.addEventListener('click', function () {
    var fundo = document.createElement('div');
    fundo.className = 'chat-foto-tela';
    fundo.tabIndex = -1;
    var g = document.createElement('img');
    g.src = url; g.alt = img.alt;
    fundo.appendChild(g);
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'kb-modal-close'; x.textContent = '✕'; x.title = 'Fechar (Esc)'; x.setAttribute('aria-label', 'Fechar imagem');
    fundo.appendChild(x);
    function esc(ev) { if (ev.key === 'Escape') fechar(); }
    function fechar() { document.removeEventListener('keydown', esc); if (fundo.parentNode) fundo.parentNode.removeChild(fundo); }
    document.addEventListener('keydown', esc);
    fundo.addEventListener('click', fechar);
    document.body.appendChild(fundo);
    try { fundo.focus(); } catch (e) {}
  });
  b.insertBefore(img, b.firstChild);
  var box = document.getElementById('chatBox');
  if (box && typeof bekaChatAoFim === 'function') img.addEventListener('load', function () { bekaChatAoFim(box, true); });
}

function clearAttach() {
  pendingFile = null;
  var preview = document.getElementById('attachPreview');
  var btn     = document.getElementById('attachBtn');
  if (preview) preview.style.display = 'none';
  var thumb = document.getElementById('attachThumb');
  if (thumb) { thumb.removeAttribute('src'); thumb.style.display = 'none'; }
  if (btn)     btn.classList.remove('has-file');
  var ti = document.getElementById('ti');
  inputHasText = ti && ti.value.length > 0;
  updateActionBtn();
}

var BEKA_REGISTRO = '[registro do app:';
var _bekaCiclo = null;
function bekaModeloEscolhido() { return 'auto'; }
function _bekaTextoDoConteudo(c) {
  if (typeof c === 'string') return c;
  return (c || []).map(function (b) { return b && b.type === 'text' ? b.text : ''; }).join(' ');
}

var _BEKA_DEMO_RESPOSTAS = [
  { re: /(oi|olá|ola|bom dia|boa tarde|boa noite|e a[ií])/i,
    txt: 'Oi! Eu sou a Beka. Nesta prévia eu respondo com frases prontas, mas no app de verdade eu converso por voz, abro as telas e marco as coisas pra você.' },
  { re: /(água|agua|hidrata)/i,
    txt: 'Hoje você está em 1,2 L de 2 L. Quer que eu marque mais um copo? (Na prévia é só de mentirinha: nada é salvo.)', abrir: 'saude' },
  { re: /(gasto|dinheiro|financ|conta|saldo)/i,
    txt: 'Neste mês as maiores despesas foram mercado e transporte. Dá pra guardar um pouco mais se o delivery diminuir. Os números desta prévia são fictícios.', abrir: 'financeiro' },
  { re: /(agenda|reuni|compromisso|evento|hoje)/i,
    txt: 'Você tem 3 compromissos hoje: daily às 9h, academia às 18h30 e jantar com a família às 20h.' },
  { re: /(projeto|github|issue|código|codigo)/i,
    txt: 'Nos projetos, a tela de agenda nova saiu ontem e tem duas issues abertas esperando revisão.', abrir: 'projetos' },
  { re: /(treino|exerc|academia)/i,
    txt: 'Você treinou 4 vezes nesta semana. Hoje é dia de perna, às 18h30.', abrir: 'saude' },
  { re: /(not[ií]cia|news)/i,
    txt: 'As notícias de hoje estão no card do canto direito, separadas por assunto.' },
  { re: /(quem (é|e) voc|o que voc[eê] faz|como funciona)/i,
    txt: 'Sou uma assistente pessoal de desktop: escuto e falo por voz, cuido da agenda, dos e-mails, da saúde, do financeiro e dos projetos, e aviso quando algo precisa de atenção.' }
];
var _BEKA_DEMO_PADRAO = 'Nesta prévia eu só tenho algumas respostas prontas. Experimenta perguntar da agenda, da água, dos gastos ou dos projetos.';

function _bekaRespostaDemo(texto) {
  for (var i = 0; i < _BEKA_DEMO_RESPOSTAS.length; i++) {
    if (_BEKA_DEMO_RESPOSTAS[i].re.test(texto)) return _BEKA_DEMO_RESPOSTAS[i];
  }
  return { txt: _BEKA_DEMO_PADRAO };
}

var _bekaCliente = {
  messages: {
    create: function () {
      return new Promise(function (ok) {
        setTimeout(function () {
          ok({ content: [{ type: 'text', text: 'Exemplo de resposta da Beka nesta prévia. No app de verdade este texto é escrito pela IA.' }],
               usage: { input_tokens: 0, output_tokens: 0 }, stop_reason: 'end_turn' });
        }, 700);
      });
    }
  }
};
function _bekaClienteAPI() { return _bekaCliente; }

async function handleInput(text) {
  text = String(text || '').trim();
  var rotulo = text;
  if (pendingFile) { rotulo = pendingFile.isImage ? text : '📄 ' + pendingFile.name + (text ? '\n' + text : ''); clearAttach(); }
  if (!rotulo) return;
  addMsg(rotulo, 'user');
  _bekaCiclo = { id: 'demo' };
  showTyping();
  setSt('think', 'pensando');
  if (window.BekaRobot) window.BekaRobot.setState('thinking');
  var r = _bekaRespostaDemo(text);
  await new Promise(function (ok) { setTimeout(ok, 900); });
  hideTyping();
  _bekaCiclo = null;
  addMsg(r.txt, 'assistant');
  setSt('', 'online');
  if (window.BekaRobot) window.BekaRobot.setState('idle');
  if (r.abrir && typeof window.bekaDemoAbrirArea === 'function') window.bekaDemoAbrirArea(r.abrir);
}
