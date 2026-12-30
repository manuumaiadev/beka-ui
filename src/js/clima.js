

(function () {
  'use strict';

  var FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
  var GEO_URL      = 'https://geocoding-api.open-meteo.com/v1/search';
  var FUSO         = 'America/Sao_Paulo';
  var VALIDADE_MS  = 30 * 60 * 1000;
  var NAO_ACHOU_MS = 6 * 60 * 60 * 1000;
  var TIMEOUT_MS   = 10000;
  var K_GEO        = 'bk_clima_geo';
  var K_CACHE      = 'bk_clima_cache';

  var PADRAO = { nome: 'São Paulo', uf: 'SP', lat: -23.5505, lon: -46.6333 };

  var UFS = {
    AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará',
    DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão',
    MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará',
    PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro',
    RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima',
    SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins'
  };

  var WMO = {
    0:  { desc: 'Céu limpo',                    icone: 'sol',       noite: 'lua' },
    1:  { desc: 'Predominantemente limpo',      icone: 'sol',       noite: 'lua' },
    2:  { desc: 'Parcialmente nublado',         icone: 'sol-nuvem', noite: 'lua-nuvem' },
    3:  { desc: 'Nublado',                      icone: 'nuvem' },
    45: { desc: 'Neblina',                      icone: 'neblina' },
    48: { desc: 'Neblina com geada',            icone: 'neblina' },
    51: { desc: 'Garoa fraca',                  icone: 'garoa' },
    53: { desc: 'Garoa',                        icone: 'garoa' },
    55: { desc: 'Garoa forte',                  icone: 'garoa' },
    56: { desc: 'Garoa congelante fraca',       icone: 'garoa' },
    57: { desc: 'Garoa congelante forte',       icone: 'garoa' },
    61: { desc: 'Chuva fraca',                  icone: 'chuva' },
    63: { desc: 'Chuva',                        icone: 'chuva' },
    65: { desc: 'Chuva forte',                  icone: 'chuva' },
    66: { desc: 'Chuva congelante fraca',       icone: 'chuva' },
    67: { desc: 'Chuva congelante forte',       icone: 'chuva' },
    71: { desc: 'Neve fraca',                   icone: 'neve' },
    73: { desc: 'Neve',                         icone: 'neve' },
    75: { desc: 'Neve forte',                   icone: 'neve' },
    77: { desc: 'Grãos de neve',                icone: 'neve' },
    80: { desc: 'Pancadas de chuva fracas',     icone: 'chuva' },
    81: { desc: 'Pancadas de chuva',            icone: 'chuva' },
    82: { desc: 'Pancadas de chuva fortes',     icone: 'chuva' },
    85: { desc: 'Pancadas de neve fracas',      icone: 'neve' },
    86: { desc: 'Pancadas de neve fortes',      icone: 'neve' },
    95: { desc: 'Tempestade',                   icone: 'tempestade' },
    96: { desc: 'Tempestade com granizo',       icone: 'tempestade' },
    97: { desc: 'Tempestade forte',             icone: 'tempestade' },
    99: { desc: 'Tempestade com granizo forte', icone: 'tempestade' }
  };

  var NUVEM       = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 6.9 10.6 3.75 3.75 0 0 0 7 18z"/>';
  var NUVEM_ALTA  = '<path d="M7 14h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7.3 7.5 3.25 3.25 0 0 0 7 14z"/>';
  var SVG = {
    'sol': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    'lua': '<path d="M19.5 14.6A7.5 7.5 0 1 1 9.4 4.5a6 6 0 0 0 10.1 10.1z"/>',
    'sol-nuvem': '<path d="M8.5 3v1.2M3.6 8.5h1.2M5 5l.85.85M12 5l-.85.85"/><path d="M5.6 11.6a3.2 3.2 0 1 1 5.8-2.3"/>'
               + '<path d="M9 20h8.5a3.5 3.5 0 0 0 .5-6.96A4.8 4.8 0 0 0 9 13.4 3.3 3.3 0 0 0 9 20z"/>',
    'lua-nuvem': '<path d="M11.8 8.6A3.6 3.6 0 0 1 6.6 3.4a4.4 4.4 0 1 0 5.2 5.2z"/>'
               + '<path d="M9 20h8.5a3.5 3.5 0 0 0 .5-6.96A4.8 4.8 0 0 0 9 13.4 3.3 3.3 0 0 0 9 20z"/>',
    'nuvem': NUVEM,
    'neblina': '<path d="M6 6.5h12M3.5 10.5h17M5 14.5h14M7.5 18.5h9"/>',
    'garoa': NUVEM_ALTA + '<path d="M8 17.5v.5M12 19v.5M16 17.5v.5M10 21v.5M14 21v.5"/>',
    'chuva': NUVEM_ALTA + '<path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"/>',
    'tempestade': NUVEM_ALTA + '<path d="M13 15.5l-2.2 3.3h3.2L11.8 22"/>',
    'neve': NUVEM_ALTA + '<path d="M8 17.2v2.6M6.7 18.5h2.6M16 17.2v2.6M14.7 18.5h2.6M12 19.7v2.6M10.7 21h2.6"/>'
  };

  function nomeDoIcone(w) {
    if (!w) return 'nuvem';
    if (w.icone && SVG[w.icone]) return w.icone;
    var info = WMO[w.codigo];
    return (info && info.icone) || 'nuvem';
  }

  window.bekaClimaIcone = function (w, classe) {
    var nome = typeof w === 'string' ? (SVG[w] ? w : 'nuvem') : nomeDoIcone(w);
    return '<svg class="' + (classe || 'bk-wx-ico') + '" width="1em" height="1em" viewBox="0 0 24 24" fill="none"'
      + ' stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + SVG[nome] + '</svg>';
  };

  function semAcento(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {}
  }
  function arred(n) { return (typeof n === 'number' && isFinite(n)) ? Math.round(n) : null; }

  async function buscarJSON(url) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    try {
      var res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      var json = await res.json().catch(function () { return null; });
      if (!res.ok || !json || json.error) {
        throw new Error('HTTP ' + res.status + (json && json.reason ? ' — ' + json.reason : ''));
      }
      return json;
    } finally {
      if (t) clearTimeout(t);
    }
  }

  function separarCidade(texto) {
    var partes = String(texto || '').split(/\s*[,/]\s*|\s+-\s+/).filter(Boolean);
    return { nome: (partes[0] || '').trim(), estado: (partes[1] || '').trim() };
  }

  async function coordenadas() {
    var cidade = (typeof getUserCity === 'function' ? getUserCity() : '') || '';
    cidade = cidade.trim();
    if (!cidade) return PADRAO;

    var chave = semAcento(cidade);
    var salvo = ler(K_GEO);
    if (salvo && salvo.chave === chave) {
      if (!salvo.naoAchou) return salvo;
      if (Date.now() - (salvo.em || 0) < NAO_ACHOU_MS) throw new Error('cidade não encontrada: ' + cidade);
    }

    var alvo = separarCidade(cidade);
    if (alvo.nome.length < 2) throw new Error('cidade curta demais: ' + cidade);

    var base = GEO_URL + '?name=' + encodeURIComponent(alvo.nome) + '&count=10&language=pt&format=json';
    var r = await buscarJSON(base + '&countryCode=BR');
    var lista = (r && r.results) || [];
    if (!lista.length) {
      r = await buscarJSON(base);
      lista = (r && r.results) || [];
    }
    if (!lista.length) {
      gravar(K_GEO, { chave: chave, naoAchou: true, em: Date.now() });
      throw new Error('cidade não encontrada: ' + cidade);
    }

    var escolhido = lista[0];
    if (alvo.estado) {
      var est = semAcento(UFS[alvo.estado.toUpperCase()] || alvo.estado);
      var achou = lista.find(function (x) { return semAcento(x.admin1) === est; });
      if (achou) escolhido = achou;
    }

    var uf = '';
    Object.keys(UFS).forEach(function (s) { if (semAcento(UFS[s]) === semAcento(escolhido.admin1)) uf = s; });
    var geo = {
      chave: chave,
      nome: escolhido.name || alvo.nome,
      uf: escolhido.country_code === 'BR' ? uf : '',
      lat: escolhido.latitude,
      lon: escolhido.longitude,
      em: Date.now()
    };
    gravar(K_GEO, geo);
    return geo;
  }

  function montarCache(data, geo) {
    var c = data.current || {};
    var d = data.daily || {};
    var codigo = (typeof c.weather_code === 'number') ? c.weather_code : (d.weather_code || [])[0];
    var info = WMO[codigo] || { desc: 'Tempo variado', icone: 'nuvem' };
    var noite = c.is_day === 0;
    var vento = arred(c.wind_speed_10m);

    var hr = data.hourly || {}, horas = [];
    var agoraH = String(c.time || '').slice(0, 13);
    (hr.time || []).forEach(function (t, i) {
      if (horas.length >= 28 || !agoraH || String(t).slice(0, 13) < agoraH) return;
      var inf = WMO[(hr.weather_code || [])[i]] || { icone: 'nuvem' };
      horas.push({ t: String(t).slice(0, 16), temp: arred((hr.temperature_2m || [])[i]),
                   chuva: arred((hr.precipitation_probability || [])[i]),
                   icone: ((hr.is_day || [])[i] === 0 && inf.noite) || inf.icone });
    });
    return {
      temp: arred(c.temperature_2m),
      feel: arred(c.apparent_temperature),
      max: arred((d.temperature_2m_max || [])[0]),
      min: arred((d.temperature_2m_min || [])[0]),
      humidity: arred(c.relative_humidity_2m),
      wind: vento != null ? vento + ' km/h' : null,
      desc: info.desc,
      icone: (noite && info.noite) || info.icone,
      codigo: codigo,
      chuva: arred((d.precipitation_probability_max || [])[0]),
      horas: horas,
      city: geo.nome,
      fonte: 'Open-Meteo',
      at: Date.now()
    };
  }

  function aplicar(novo) {
    wCache = novo;
    var wt = document.getElementById('wtxt');
    if (wt) wt.textContent = novo ? (novo.temp + '°C · ' + novo.desc) : 'clima indisponível';

    if (typeof updateAmbientWeather === 'function') updateAmbientWeather();
  }

  var _emAndamento = null;

  async function atualizar() {
    try {
      var geo = await coordenadas();
      var cache = ler(K_CACHE);
      var mesmoLugar = cache && cache.lat === geo.lat && cache.lon === geo.lon;
      if (mesmoLugar && cache.dados && Date.now() - (cache.em || 0) < VALIDADE_MS) {
        if (wCache !== cache.dados && JSON.stringify(wCache) !== JSON.stringify(cache.dados)) aplicar(cache.dados);
        return wCache;
      }

      var url = FORECAST_URL
        + '?latitude=' + encodeURIComponent(geo.lat)
        + '&longitude=' + encodeURIComponent(geo.lon)
        + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m'
        + '&hourly=temperature_2m,precipitation_probability,weather_code,is_day'
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
        + '&timezone=' + encodeURIComponent(FUSO)
        + '&forecast_days=2';
      var data = await buscarJSON(url);
      if (!data.current || typeof data.current.temperature_2m !== 'number') throw new Error('resposta sem dados atuais');

      var novo = montarCache(data, geo);
      gravar(K_CACHE, { lat: geo.lat, lon: geo.lon, em: novo.at, dados: novo });
      aplicar(novo);
      return novo;
    } catch (e) {
      console.warn('[Clima] Open-Meteo indisponível:', e && e.message ? e.message : e);
      aplicar(null);
      return null;
    }
  }

  window.fetchW = function () {
    if (!_emAndamento) {
      _emAndamento = atualizar().finally(function () { _emAndamento = null; });
    }
    return _emAndamento;
  };

  window.fetchW._montar = montarCache;

  try { localStorage.removeItem('hgWeatherKey'); } catch (e) {}
})();
