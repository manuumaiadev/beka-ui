

var BekaWhatsMidia = (function () {
  'use strict';
  var TIPOS = {
    foto:        { icone: '📷', rotulo: 'Foto' },
    video:       { icone: '🎬', rotulo: 'Vídeo' },
    voz:         { icone: '🎤', rotulo: 'Mensagem de voz' },
    audio:       { icone: '🎵', rotulo: 'Áudio' },
    figurinha:   { icone: '🏷️', rotulo: 'Figurinha' },
    gif:         { icone: '🎞️', rotulo: 'GIF' },
    documento:   { icone: '📄', rotulo: 'Documento' },
    localizacao: { icone: '📍', rotulo: 'Localização' },
    contato:     { icone: '👤', rotulo: 'Contato' },
    enquete:     { icone: '📊', rotulo: 'Enquete' },
    midia:       { icone: '📎', rotulo: 'Mídia' }
  };

  var DO_WHATSAPP = { image: 'foto', video: 'video', ptt: 'voz', audio: 'audio', document: 'documento', sticker: 'figurinha',
                      location: 'localizacao', live_location: 'localizacao', vcard: 'contato', multi_vcard: 'contato', poll_creation: 'enquete' };
  var PALAVRAS = [
    ['voz', /^(mensagem de voz|voice message|ptt)$/], ['audio', /^(audio|audio message)$/], ['foto', /^(foto|imagem|photo|image)$/],
    ['video', /^(video)$/], ['figurinha', /^(figurinha|sticker|adesivo)$/], ['gif', /^gif$/],
    ['localizacao', /^(localizacao|location|localizacao em tempo real|live location)$/], ['contato', /^(contato|contact)$/],
    ['enquete', /^(enquete|poll)$/], ['documento', /^(documento|document|arquivo|file)$/], ['midia', /^(midia|media)$/]
  ];
  var EXT = /^\S[^\n]{0,118}\.(pdf|docx?|xlsx?|pptx?|txt|csv|zip|rar|7z|apk|odt|ods|epub|json|xml|html?|png|jpe?g|mp3|mp4|ogg|opus|wav|m4a)$/i;
  function sa(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function tipoDe(texto) {
    var cru = String(texto == null ? '' : texto).trim();
    if (!cru || cru.length > 120) return null;
    var colchetes = /^\[[^\]]+\]$/.test(cru);
    var comEmoji = /^[^\p{L}\p{N}\s\[\(]/u.test(cru);
    if (EXT.test(cru) && !/\s{2,}/.test(cru)) return 'documento';
    if (!colchetes && !comEmoji) return null;
    var miolo = sa(cru).replace(/^[^a-z0-9]+/, '').replace(/[\[\]]/g, '').replace(/\s*\(\d{1,2}:\d{2}(:\d{2})?\)\s*$/, '').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    for (var i = 0; i < PALAVRAS.length; i++) if (PALAVRAS[i][1].test(miolo)) return PALAVRAS[i][0];
    if (comEmoji && EXT.test(cru.replace(/^[^\p{L}\p{N}]+/u, '').trim())) return 'documento';
    return null;
  }

  function descrever(texto) {
    var cru = String(texto == null ? '' : texto).trim();
    if (!cru) return { tipo: 'midia', midia: true, texto: TIPOS.midia.icone + ' ' + TIPOS.midia.rotulo + ' (abra o WhatsApp para ver)' };
    var tipo = tipoDe(cru);
    if (!tipo) return { tipo: '', midia: false, texto: cru };
    var info = TIPOS[tipo];
    var sobra = cru.replace(/^[^\p{L}\p{N}]+/u, '').trim();
    if (tipo === 'documento' && sobra.indexOf('.') > 0) return { tipo: tipo, midia: true, texto: info.icone + ' ' + sobra.replace(/^\[|\]$/g, '') };
    var m = /\((\d{1,2}:\d{2}(?::\d{2})?)\)\s*$/.exec(sobra);
    return { tipo: tipo, midia: true, texto: info.icone + ' ' + info.rotulo + (m ? ' (' + m[1] + ')' : '') };
  }

  function porTipoWhatsApp(tipoWa, legenda) {
    var chave = DO_WHATSAPP[String(tipoWa || '').toLowerCase()];
    if (!chave) return null;
    var leg = String(legenda == null ? '' : legenda).trim();
    if (leg.length > 400 || /^[A-Za-z0-9+\/=]{120,}$/.test(leg.replace(/\s/g, ''))) leg = '';
    var info = TIPOS[chave];
    return { tipo: chave, midia: true, texto: info.icone + ' ' + info.rotulo + (leg ? ': ' + leg : '') };
  }

  return { tipoDe: tipoDe, descrever: descrever, porTipoWhatsApp: porTipoWhatsApp, TIPOS: TIPOS };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaWhatsMidia;
