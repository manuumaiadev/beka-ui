// vitrine.js — faixa de prévia, tela "Entrar como visitante" e atalhos da conversa simulada.
(function () {
  'use strict';
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var faixa = el('div', 'vt-faixa');
  var a = el('span'); a.appendChild(el('b', '', 'Prévia da interface com dados fictícios')); a.appendChild(document.createTextNode(' · nada é salvo'));
  faixa.appendChild(a);
  faixa.appendChild(el('span', '', 'A Beka em uso hoje tem voz, IA e mais recursos.'));
  document.body.appendChild(faixa);

  var tela = el('div', 'vt-entrada');
  tela.setAttribute('role', 'dialog');
  tela.setAttribute('aria-label', 'Entrar na prévia da Beka');
  var c = el('div', 'vt-cartao');
  var logo = document.createElement('img'); logo.src = 'assets/bekaicone.png'; logo.alt = '';
  c.appendChild(logo);
  c.appendChild(el('h1', '', 'Beka'));
  c.appendChild(el('p', '', 'Assistente pessoal de desktop: conversa por voz, agenda, e-mails, saúde, financeiro e projetos numa tela só.'));
  var botao = el('button', 'vt-botao', 'Entrar como visitante'); botao.type = 'button';
  c.appendChild(botao);
  c.appendChild(el('div', 'vt-nota', 'Veja as telas com dados fictícios. Nada é salvo.'));
  tela.appendChild(c);
  document.body.appendChild(tela);
  setTimeout(function () { try { botao.focus(); } catch (e) {} }, 50);
  botao.addEventListener('click', function () {
    tela.classList.add('vt-saindo');
    setTimeout(function () { if (tela.parentNode) tela.parentNode.removeChild(tela); }, 400);
  });

  // A conversa simulada (ai.js) pode abrir a área do assunto.
  window.bekaDemoAbrirArea = function (area) {
    if (typeof window.goView === 'function') { try { window.goView(area); } catch (e) {} }
  };
})();
