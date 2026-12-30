

var BekaFormato = (function () {
  'use strict';
  function escapar(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var ANTES = '(^|[\\s(\\[{>"\'“‘—–-])', DEPOIS = '(?=$|[\\s)\\]}.,;:!?…"\'”’—–-])';
  function par(m) { return new RegExp(ANTES + '\\' + m + '(?=\\S)([^' + '\\' + m + '\\n]*?\\S)\\' + m + DEPOIS, 'g'); }
  var NEGRITO = par('*'), ITALICO = par('_'), TACHADO = par('~');

  function aplicar(esc) {
    var guardado = [];
    var s = String(esc)
      .replace(/```([\s\S]+?)```/g, function (_m, c) { guardado.push('<code>' + c + '</code>'); return '\u0000' + (guardado.length - 1) + '\u0000'; })
      .replace(/(^|[^`])`([^`\n]+)`(?!`)/g, function (_m, a, c) { guardado.push('<code>' + c + '</code>'); return a + '\u0000' + (guardado.length - 1) + '\u0000'; });
    s = s.replace(NEGRITO, '$1<strong>$2</strong>').replace(ITALICO, '$1<em>$2</em>').replace(TACHADO, '$1<s>$2</s>');
    return s.replace(/\u0000(\d+)\u0000/g, function (_m, i) { return guardado[+i]; });
  }
  function html(texto) { return aplicar(escapar(texto)).replace(/\r?\n/g, '<br>'); }

  function poe(el, texto) { if (el) el.innerHTML = html(texto); return el; }
  return { escapar: escapar, aplicar: aplicar, html: html, poe: poe, TAGS: ['strong', 'em', 's', 'code', 'br'] };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaFormato;
