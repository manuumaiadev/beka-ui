

(function () {
  'use strict';
  var U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
    'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  var D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  var C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ORD = ['', 'primeir', 'segund', 'terceir', 'quart', 'quint', 'sext', 'sétim', 'oitav', 'non', 'décim'];

  var FEMININAS = /^(tarefas?|horas?|vez(es)?|páginas?|reuni(ão|ões)|semanas?|notícias?|mensage(m|ns)|notas?|calorias?|refeiç(ão|ões)|séries?|repetiç(ão|ões)|atividades?|contas?|pessoas?|xícaras?|garrafas?|noites?)(?!\p{L})/iu;
  var UNIDADES = { 'km/h': ['quilômetro por hora', 'quilômetros por hora'], km: ['quilômetro', 'quilômetros'], kg: ['quilo', 'quilos'],
    ml: ['mililitro', 'mililitros'], l: ['litro', 'litros'], mg: ['miligrama', 'miligramas'], g: ['grama', 'gramas'],
    cm: ['centímetro', 'centímetros'], min: ['minuto', 'minutos'], kcal: ['caloria', 'calorias'] };

  function ate999(n, fem) {
    if (n === 100) return 'cem';
    var p = [];
    if (n >= 100) { var c = C[Math.floor(n / 100)]; p.push(fem && n >= 200 ? c.replace(/os$/, 'as') : c); n %= 100; }
    if (n >= 20) { p.push(D[Math.floor(n / 10)]); n %= 10; }
    if (n) p.push(fem && n === 1 ? 'uma' : fem && n === 2 ? 'duas' : U[n]);
    return p.join(' e ');
  }
  function inteiro(n, fem) {
    if (n === 0) return 'zero';
    var mi = Math.floor(n / 1e6), mil = Math.floor(n % 1e6 / 1000), r = n % 1000, p = [];
    if (mi) p.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'));
    if (mil) p.push(mil === 1 ? 'mil' : ate999(mil, fem) + ' mil');
    if (r) {

      var liga = p.length && (r < 100 || r % 100 === 0) ? 'e ' : '';
      p.push(liga + ate999(r, fem));
    }
    return p.join(' ');
  }

  function numero(txt, fem) {
    var partes = txt.split(','), int = partes[0].replace(/\./g, '');
    if (int.length > 9 || /^0\d/.test(int)) return txt;
    var out = inteiro(+int, fem);
    if (partes[1]) out += ' vírgula ' + (/^0/.test(partes[1]) ? partes[1].split('').map(function (d) { return U[+d]; }).join(' ') : inteiro(+partes[1]));
    return out;
  }
  var NUM = '\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?';

  function dinheiro(valor, moeda) {
    var p = valor.split(','), int = +p[0].replace(/\./g, ''), cent = p[1] ? +(p[1] + '0').slice(0, 2) : 0;
    var real = moeda === 'US' ? ['dólar', 'dólares'] : ['real', 'reais'];
    var out = [];
    if (int || !cent) out.push(inteiro(int) + (int >= 1e6 && int % 1e6 === 0 ? ' de' : '') + ' ' + real[int === 1 ? 0 : 1]);
    if (cent) out.push(inteiro(cent) + (cent === 1 ? ' centavo' : ' centavos'));
    return out.join(' e ');
  }

  function data(d, m, a) {
    d = +d; m = +m;
    if (d < 1 || d > 31 || m < 1 || m > 12) return null;
    return (d === 1 ? 'primeiro' : inteiro(d)) + ' de ' + MESES[m - 1] + (a ? ' de ' + inteiro(a.length === 2 ? 2000 + +a : +a) : '');
  }

  function hora(h, m, duracao) {
    var min = m === 30 ? 'meia' : inteiro(m);
    if (!duracao && h === 12 && (m === 0 || m === 30)) return 'meio-dia' + (m ? ' e meia' : '');
    if (!duracao && h === 0 && (m === 0 || m === 30)) return 'meia-noite' + (m ? ' e meia' : '');
    var H = inteiro(h, true), horas = H + (h === 1 ? ' hora' : ' horas');
    if (!m) return horas;
    return (duracao ? horas : H) + ' e ' + min;
  }

  function horas(s) {
    return s.replace(/(^|[^\p{L}\d])((?:(?:à|às|as|das|da|até|desde|pelas|dormiu|durou|por) )?)([01]?\d|2[0-3])(?::([0-5]\d)|h([0-5]\d)?)(?![\p{L}\d:])( de (?!manhã|tarde|noite|madrugada|hoje))?/giu,
      function (tudo, antes, prep, h, m1, m2, de) {
        h = +h;
        var m = +(m1 || m2 || 0), p = prep.trim().toLowerCase();
        var relogio = m1 !== undefined || /^(à|às|as|das|da|até|desde|pelas)$/.test(p);
        var duracao = !relogio && (!!de || /^(dormiu|durou|por)$/.test(p));
        var fala = hora(h, m, duracao);

        if (/^meio-dia|^meia-noite/.test(fala)) {
          var f = /^meia/.test(fala), troca = { 'às': f ? 'à' : 'ao', as: f ? 'à' : 'ao', das: f ? 'da' : 'do', pelas: f ? 'pela' : 'pelo' };
          if (troca[p]) prep = troca[p] + ' ';
        }
        return antes + prep + fala + (de || '');
      });
  }

  function porExtenso(s) {
    s = String(s);
    s = s.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, function (t, a, m, d) { return data(d, m, a) || t; })
         .replace(/(^|[^\d/])(\d{1,2})\/(\d{2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g, function (t, x, d, m, a) { var f = data(d, m, a); return f ? x + f : t; });
    s = horas(s);
    s = s.replace(new RegExp('(US|R)\\$\\s*(' + NUM + ')( (?:milhões|milhão|mil))?', 'g'), function (t, moeda, v, escala) {
      if (escala) return numero(v) + escala + (/milh/.test(escala) ? ' de ' : ' ') + (moeda === 'US' ? 'dólares' : 'reais');
      return dinheiro(v, moeda);
    });
    s = s.replace(/(\d)\s*°\s*C\b/g, '$1 graus').replace(/(\d)\s*°/g, '$1 graus')
         .replace(/(\d)\s*%/g, '$1 por cento')
         .replace(/(^|[\s(])-(?=\d)/g, '$1menos ')
         .replace(/(\d)\s*\+\s*(?=\d)/g, '$1 mais ')
         .replace(/\s=\s/g, ' igual a ')
         .replace(/\s&\s/g, ' e ')
         .replace(/(\d)\s*\/\s*(?=\d)/g, '$1 de ')
         .replace(/\b([1-9]|10)\s*([ºª])/g, function (t, n, g) { return ORD[+n] + (g === 'º' ? 'o' : 'a'); });
    s = s.replace(new RegExp('(?<![\\p{L}\\d])(' + NUM + ')\\s?(km/h|km|kg|kcal|ml|mL|mg|cm|min|g|L|l)(?![\\p{L}\\d])', 'gu'), function (t, n, u) {
      return numero(n) + ' ' + UNIDADES[u.toLowerCase()][n === '1' ? 0 : 1];
    });
    s = s.replace(/(?<![\p{L}\d])(\d{1,3})x(?![\p{L}\d])/gu, function (t, n) { return inteiro(+n, true) + (n === '1' ? ' vez' : ' vezes'); });
    return s.replace(new RegExp('(?<![\\p{L}\\d])(' + NUM + ')(?![\\p{L}\\d])', 'gu'), function (t, n, at, tudo) {
      return numero(n, FEMININAS.test(tudo.slice(at + t.length).replace(/^\s+/, '')));
    });
  }

  window.bekaPorExtenso = porExtenso;
})();
