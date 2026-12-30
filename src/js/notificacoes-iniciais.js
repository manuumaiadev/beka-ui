

var BekaNotifIniciais = (function () {
  'use strict';
  var NOMES = { instagram: 'Instagram', github: 'GitHub', linkedin: 'LinkedIn', claude: 'Claude' };

  function resumir(lista, fonteDe) {
    var por = {}, total = 0, maisAntiga = 0;
    (lista || []).forEach(function (n) {
      var f = fonteDe ? fonteDe(n) : '';
      if (!NOMES[f]) return;
      por[f] = (por[f] || 0) + 1; total++;
      var t = Date.parse(n.quando) || 0;
      if (t && (!maisAntiga || t < maisAntiga)) maisAntiga = t;
    });
    var partes = Object.keys(por).sort(function (a, b) { return por[b] - por[a]; }).map(function (f) { return { fonte: f, nome: NOMES[f], n: por[f] }; });
    return { total: total, partes: partes, maisAntiga: maisAntiga };
  }

  function quando(ms, agora) {
    var d = new Date(agora), h0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var dias = Math.max(0, Math.round((h0 - new Date(new Date(ms).getFullYear(), new Date(ms).getMonth(), new Date(ms).getDate()).getTime()) / 86400000));
    return dias === 0 ? 'de hoje' : dias === 1 ? 'de ontem' : 'de ' + dias + ' dias atrás';
  }
  function frase(r, agora) {
    if (!r || !r.total) return '';
    var itens = r.partes.map(function (p) { return p.n + ' do ' + p.nome; });
    var lista = itens.length > 1 ? itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1] : itens[0];
    return 'Enquanto a Beka estava fechada, ' + (r.total === 1 ? 'chegou 1 notificação' : 'chegaram ' + r.total + ' notificações') + ' que você ainda não viu: ' + lista +
      (r.maisAntiga ? ' (a mais antiga é ' + quando(r.maisAntiga, agora || Date.now()) + ')' : '') + '. Estão na tela Comunicação.';
  }

  return { resumir: resumir, frase: frase, NOMES: NOMES };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BekaNotifIniciais;

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  (function () {
    var avisou = false;
    function avisar(lista) {
      if (avisou || !lista || !lista.length) return;
      var fonteDe = window.BekaComunicacao && window.BekaComunicacao.fonteDaNotificacao;
      var f = BekaNotifIniciais.frase(BekaNotifIniciais.resumir(lista, fonteDe), Date.now());
      if (!f) return;
      avisou = true;
      if (typeof addMsg === 'function') addMsg(f, 'assistant');
      if (typeof showToast === 'function') showToast('Notificações novas esperando: veja na tela Comunicação', 'info');
    }
    function ligar() {
      var api = window.bekaNotificacoes;
      if (!api) return;
      if (typeof api.aoIniciais === 'function') api.aoIniciais(avisar);

      setTimeout(function () {
        if (avisou || typeof api.listar !== 'function') return;
        Promise.resolve(api.listar(50)).then(function (r) { avisar(((r && r.itens) || []).filter(function (n) { return n && n.antiga; })); }).catch(function () {});
      }, 12000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
    window.BekaNotifIniciaisAvisar = avisar;
  })();
}
