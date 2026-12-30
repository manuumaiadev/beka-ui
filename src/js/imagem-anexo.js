

'use strict';

var BekaImagem = (function () {
  var TIPOS = { 'image/jpeg': 1, 'image/png': 1, 'image/gif': 1, 'image/webp': 1 };
  var EXT = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };
  var LADO = 1568;
  var MAX_BYTES = 3.5 * 1024 * 1024;

  function tipoDe(file) {
    if (file && /^image\//.test(file.type || '')) return file.type;
    var m = /\.(\w+)$/.exec((file && file.name) || '');
    return (m && EXT[m[1].toLowerCase()]) || '';
  }
  function ehImagem(file) { return !!tipoDe(file); }

  function abrir(file) {
    if (typeof createImageBitmap === 'function') return createImageBitmap(file);
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('imagem')); };
      img.src = url;
    });
  }
  function dataUrl(file) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result)); };
      r.onerror = function () { erro(new Error('leitura')); };
      r.readAsDataURL(file);
    });
  }
  function bytesDe(url) { return Math.floor((url.length - url.indexOf(',') - 1) * 3 / 4); }

  function preparar(file) {
    var tipo = tipoDe(file), nome = (file && file.name) || '';
    var base = (nome.replace(/\.\w+$/, '') || 'print');
    return abrir(file).then(function (img) {
      var w = img.width, h = img.height, maior = Math.max(w, h);
      if (TIPOS[tipo] && file.size <= MAX_BYTES && maior <= LADO) {
        return dataUrl(file).then(function (u) { return { base64: u.split(',')[1], mediaType: tipo, nome: nome || base + '.png' }; });
      }
      var escala = Math.min(1, LADO / maior), url = '';
      for (var volta = 0; volta < 4; volta++) {
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * escala)); cv.height = Math.max(1, Math.round(h * escala));
        var cx = cv.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        for (var q = 0.85; q >= 0.5; q -= 0.175) {
          url = cv.toDataURL('image/jpeg', q);
          if (bytesDe(url) <= MAX_BYTES) return { base64: url.split(',')[1], mediaType: 'image/jpeg', nome: base + '.jpg' };
        }
        escala *= 0.7;
      }
      throw new Error('A imagem é grande demais, mesmo reduzida.');
    }, function () { throw new Error('Não consegui abrir essa imagem.'); });
  }

  function ligar(aoArquivo) {
    document.addEventListener('paste', function (e) {
      var itens = (e.clipboardData && e.clipboardData.items) || [], achou = null;
      for (var i = 0; i < itens.length; i++) {
        if (itens[i].kind === 'file') { var f = itens[i].getAsFile(); if (f && ehImagem(f)) { achou = f; break; } }
      }
      if (!achou) return;
      e.preventDefault();
      aoArquivo(achou);
    });
    function comArquivo(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1; }
    document.addEventListener('dragover', function (e) { if (comArquivo(e)) e.preventDefault(); });
    document.addEventListener('drop', function (e) {
      if (!comArquivo(e)) return;
      e.preventDefault();
      var l = e.dataTransfer.files || [];
      for (var i = 0; i < l.length; i++) { if (ehImagem(l[i]) || l[i].type === 'application/pdf') { aoArquivo(l[i]); return; } }
    });
  }

  return { preparar: preparar, ligar: ligar, ehImagem: ehImagem, LADO: LADO, MAX_BYTES: MAX_BYTES };
})();
if (typeof window !== 'undefined') window.BekaImagem = BekaImagem;
