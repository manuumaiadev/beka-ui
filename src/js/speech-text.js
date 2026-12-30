

(function () {
  'use strict';

  var CODE_PHRASE = 'deixei o código na tela';
  var LINK_PHRASE = 'o link tá na tela';

  var L = 'A-Za-zÀ-ÖØ-öø-ÿ';
  var TAG_SRC = '\\[[' + L + '][' + L + " ,'’\\-]{1,39}\\](?!\\()";
  var TAG_RE = new RegExp(TAG_SRC, 'g');
  var HAS_TAG_RE = new RegExp(TAG_SRC);

  var EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}‍︎️⃣]/gu;

  function toDisplayText(text) {
    if (text == null) return '';
    var s = String(text);
    if (!HAS_TAG_RE.test(s)) return s;
    return s
      .replace(TAG_RE, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+([,.!?;:…])/g, '$1')
      .replace(/^[ \t]+|[ \t]+$/gm, '')
      .trim();
  }

  function toSpeakableText(text) {
    if (text == null) return '';
    var s = String(text).replace(/\r\n?/g, '\n');

    s = s.replace(/<(ACTION|MEMORY)>[\s\S]*?<\/\1>/gi, ' ');

    if (window.BekaPersonalidade) s = window.BekaPersonalidade.filtrarTagsParaVoz(s);

    s = s.replace(/(```|~~~)[\s\S]*?(\1|$)/g, '\n' + CODE_PHRASE + '.\n');

    s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
    s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    s = s.replace(/\bhttps?:\/\/[^\s)<>]+/gi, LINK_PHRASE);
    s = s.replace(/\bwww\.[^\s)<>]+/gi, LINK_PHRASE);

    s = s.replace(/<\/?[a-z][^>]*>/gi, ' ');
    s = s.replace(/`([^`\n]+)`/g, '$1');

    s = s.replace(EMOJI_RE, '');

    var lines = s.split('\n').map(function (line) {
      if (/^\s*([-*_=])(\s*\1){2,}\s*$/.test(line)) return '';
      if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)) return '';
      line = line
        .replace(/^\s{0,3}#{1,6}\s+/, '')
        .replace(/^\s*>+\s?/, '')
        .replace(/^\s*(?:[-*+•▪◦‣⁃–]|\d{1,3}[.)])\s+/, '')
        .replace(/^\s*\[[ xX]\]\s+/, '');
      if (line.indexOf('|') !== -1) line = line.replace(/^\s*\||\|\s*$/g, '').replace(/\s*\|\s*/g, ', ');
      return line.trim();
    }).filter(Boolean);

    s = lines.map(function (l) {
      return /[.!?…:;,]$/.test(l) || /\]$/.test(l) ? l : l + '.';
    }).join(' ');

    s = s.replace(/\*\*([^*]+)\*\*/g, '$1')
         .replace(/__([^_]+)__/g, '$1')
         .replace(/~~([^~]+)~~/g, '$1')
         .replace(/\*([^*\n]+)\*/g, '$1')
         .replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, '$1$2')
         .replace(/[*~`#]/g, '');

    s = s.replace(/[→←↑↓⇒•·▸▹◦‣⁃]/g, ', ');

    if (window.bekaPorExtenso && (!window.bekaVaiFalar || window.bekaVaiFalar())) s = window.bekaPorExtenso(s);

    var NB = '(?![' + L + '])';
    s = s.replace(/(\d)\s*°\s*C\b/g, '$1 graus')
         .replace(/(\d)\s*°/g, '$1 graus')
         .replace(/(\d)\s*%/g, '$1 por cento')
         .replace(/R\$\s*(\d+(?:[.,]\d+)*)/g, '$1 reais')
         .replace(new RegExp('\\bmáx\\.?' + NB, 'gi'), 'máxima')
         .replace(new RegExp('\\bmín\\.?' + NB, 'gi'), 'mínima')
         .replace(new RegExp('\\bqtd\\.?' + NB, 'gi'), 'quantidade')
         .replace(new RegExp('\\bobs\\.?' + NB, 'gi'), 'observação')
         .replace(new RegExp('\\baprox\\.?' + NB, 'gi'), 'aproximadamente');

    s = s.replace(/\s{2,}/g, ' ')
         .replace(/\s+([,.!?;:…])/g, '$1')
         .replace(/([,;:])\s*([.!?])/g, '$2')
         .replace(/(^|[^.])\.\.(?!\.)/g, '$1.')
         .replace(/,\s*,+/g, ',')
         .replace(/^[\s,.;:]+/, '')
         .trim();

    if (!/[\p{L}\p{N}]/u.test(s.replace(TAG_RE, ''))) return '';
    return s;
  }

  window.toSpeakableText = toSpeakableText;
  window.toDisplayText = toDisplayText;
  window.BekaSpeechText = { toSpeakableText: toSpeakableText, toDisplayText: toDisplayText };
})();
