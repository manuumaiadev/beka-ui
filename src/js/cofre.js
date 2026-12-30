

(function () {
  'use strict';

  var ANTIGAS = {
    claude:     ['claudeApiKey'],
    groq:       ['groqVoiceKey', 'groqApiKey'],
    gnews:      ['gnewsApiKey'],
    elevenlabs: ['elevenlabsApiKey']
  };

  var RESTOS = ['bk_key_status'];

  var LOGINS = {
    google_token: {
      apagar: ['g_token', 'g_token_exp'],
      montar: function () {
        var tok = lerLS('g_token').trim();
        if (!tok) return '';
        return JSON.stringify({ token: tok, exp: Number(lerLS('g_token_exp')) || 0 });
      }
    },
    spotify_tokens: {
      apagar: ['sp_tokens'],
      montar: function () {
        var raw = lerLS('sp_tokens');
        if (!raw) return '';
        try {
          var o = JSON.parse(raw);
          if (!o || !o.access_token) return '';
          return JSON.stringify({
            access_token: String(o.access_token), refresh_token: String(o.refresh_token || ''),
            expiry: Number(o.expiry) || 0, client_id: lerLS('sp_client_id').trim()
          });
        } catch (e) { return ''; }
      }
    }
  };

  window.bekaChaveConfigurada = function (nome) {
    try { return !!(window.bekaCofre && window.bekaCofre.configuradas()[nome]); } catch (e) { return false; }
  };

  function lerLS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function apagarLS(k) { try { localStorage.removeItem(k); } catch (e) {} }

  async function migrar() {
    if (!window.bekaCofre) return;
    var enviar = {}, achou = false;
    Object.keys(ANTIGAS).forEach(function (nome) {
      for (var i = 0; i < ANTIGAS[nome].length; i++) {
        var v = lerLS(ANTIGAS[nome][i]).trim();
        if (v) { enviar[nome] = v; achou = true; break; }
      }
    });
    Object.keys(LOGINS).forEach(function (nome) {
      var v = LOGINS[nome].montar();
      if (v) { enviar[nome] = v; achou = true; }
    });
    if (!achou) { RESTOS.forEach(apagarLS); return; }

    var r;
    try { r = await window.bekaCofre.migrar(enviar); }
    catch (e) { console.warn('[Beka cofre] migração adiada:', e && e.message); return; }
    if (!r || !r.ok) {
      console.warn('[Beka cofre] migração não feita (' + (r && r.motivo) + '); as chaves ficam onde estão por enquanto.');
      return;
    }
    (r.conferidos || []).forEach(function (nome) {
      (ANTIGAS[nome] || (LOGINS[nome] && LOGINS[nome].apagar) || []).forEach(apagarLS);
    });
    if ((r.conferidos || []).length === Object.keys(enviar).length) RESTOS.forEach(apagarLS);
    console.info('[Beka cofre] levados para o cofre: ' + (r.conferidos || []).join(', ') + (r.backup ? ' (backup criptografado: ' + r.backup + ')' : ''));
  }

  window.bekaCofreMigracao = migrar();
})();
