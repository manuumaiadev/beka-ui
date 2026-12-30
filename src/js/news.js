

function _sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

function _gnewsContar(res) {
  if (res && res.status !== 429 && typeof bekaRegistrarUsoGnews === 'function') bekaRegistrarUsoGnews();
  return res;
}

async function _gnewsPedir(caminho, filtros) {
  if (!window.bekaServicos) throw new Error('GNews: ponte indisponível');
  var r = await window.bekaServicos.gnews(caminho, filtros);
  if (!r || !r.status) throw new Error('GNews: ' + ((r && r.erro) === 'tempo' ? 'demorou demais' : 'sem conexão'));
  return _gnewsContar(r);
}

async function _gnewsFetchJson(caminho, filtros) {
  var res = await _gnewsPedir(caminho, filtros);
  if (res.status === 429) {
    await _sleep(2500);
    res = await _gnewsPedir(caminho, filtros);
  }
  if (res.status < 200 || res.status >= 300) throw new Error('GNews ' + res.status + ': ' + String(res.corpo || '').slice(0, 300));
  return JSON.parse(res.corpo || '{}');
}

var _bekaLastNews = [];

var NEWS_SECTION_LABEL = { tech: '💻 Tecnologia', economia: '💰 Economia' };

async function fetchBekaNews() {
  if (!getGnewsKey()) throw new Error('Chave do GNews não configurada (Configurações > Notícias).');

  var queries = [
    { cat: 'tech',     q: 'tecnologia OR "inteligência artificial" OR IA OR startup OR software' },
    { cat: 'economia', q: 'economia OR mercado OR "Banco Central" OR Pix OR inflação OR investimentos' }
  ];

  var all = [];
  for (var i = 0; i < queries.length; i++) {
    if (i > 0) await _sleep(2000);
    var params = { q: queries[i].q, lang: 'pt', country: 'br', max: 6, sortby: 'publishedAt' };
    var data = await _gnewsFetchJson('/search', params);
    var cat = queries[i].cat;
    var arts = (data.articles || []).map(function (a) { a._cat = cat; return a; });
    all = all.concat(arts);
  }
  return all;
}

function _fmtNewsDate(iso) {
  if (!iso) return '';
  try {
    var d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

var NEWS_CACHE_KEY = 'bekaNewsCache';
var NEWS_CACHE_TTL_MS = 60 * 60 * 1000;

function _readNewsCache() {
  try {
    var c = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY) || 'null');
    if (c && Array.isArray(c.articles) && c.articles.length) return c;
  } catch (e) {}
  return null;
}

function _writeNewsCache(articles) {
  try {
    localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({ ts: Date.now(), articles: articles }));
  } catch (e) {}
}

function _fmtNewsCacheTime(ts) {
  var d = new Date(ts);
  var hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? 'hoje às ' + hm : d.toLocaleDateString('pt-BR') + ' às ' + hm;
}

async function _loadNewsSnippet(force, alvo) {
  var el = alvo || document.getElementById('spNewsSnippet');
  if (!el) return;

  var cache = _readNewsCache();
  if (cache) {
    _bekaLastNews = cache.articles;
    _renderNewsSnippet(el, cache.articles);
  }

  var key = getGnewsKey();
  if (!key) {
    if (!cache) el.innerHTML = '<div class="sp-empty-sm">Configure a chave do GNews em Configurações (⚙️) para ver notícias reais.</div>';
    return;
  }

  if (cache && !force && (Date.now() - (cache.ts || 0)) < NEWS_CACHE_TTL_MS) return;

  if (!cache) el.innerHTML = '<div class="sp-empty-sm">Carregando notícias...</div>';
  try {
    var articles = await fetchBekaNews();
    if (!articles.length) {
      if (!cache) el.innerHTML = '<div class="sp-empty-sm">Nenhuma notícia encontrada agora.</div>';
      return;
    }
    _writeNewsCache(articles);
    _bekaLastNews = articles;
    _renderNewsSnippet(el, articles);
  } catch (e) {
    console.warn('[news] falha ao atualizar notícias:', e.message);
    if (cache) {

      _renderNewsSnippet(el, cache.articles,
        'Não deu pra atualizar agora · mostrando as de ' + _fmtNewsCacheTime(cache.ts));
    } else {
      var msg = /\b(403|429)\b/.test(e.message)
        ? 'Limite diário de notícias atingido. Volto a buscar mais tarde.'
        : 'Erro ao buscar notícias: ' + e.message;
      el.innerHTML = '<div class="sp-empty-sm">' + _escHtml(msg) + '</div>';
    }
  }
}

function _newsUrlSegura(u) {
  if (typeof u !== 'string' || !u) return '';
  try {
    var p = new URL(u);
    return (p.protocol === 'http:' || p.protocol === 'https:') ? p.href : '';
  } catch (e) { return ''; }
}

function bekaImagemDaNoticia(titulo, listas) {
  var n = function (s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  var alvo = n(titulo);
  if (!alvo) return null;
  for (var i = 0; i < (listas || []).length; i++) {
    var l = listas[i] || [];
    for (var k = 0; k < l.length; k++) {
      if (!l[k] || n(l[k].title) !== alvo) continue;
      var u = _newsUrlSegura(l[k].image);
      if (u) return u.replace(/^http:\/\//i, 'https://');
    }
  }
  return null;
}

function _renderNewsSnippet(el, articles, note) {
  var byCat = {};
  articles.forEach(function (a, idx) {
    a._idx = idx;
    if (!byCat[a._cat]) byCat[a._cat] = [];
    if (byCat[a._cat].length < 3) byCat[a._cat].push(a);
  });

  var html = '';
  ['tech', 'economia'].forEach(function (cat) {
    var list = byCat[cat];
    if (!list || !list.length) return;
    html += '<div style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;' +
              'letter-spacing:.4px;margin:8px 0 4px">' + NEWS_SECTION_LABEL[cat] + '</div>';
    list.forEach(function (a) {
      var title = _escHtml(a.title || '');
      var source = a.source && a.source.name ? _escHtml(a.source.name) : '';
      var imagem = _newsUrlSegura(a.image);
      var thumb = imagem
        ? '<img src="' + _escHtml(imagem) + '" data-acao-error="esconderElemento" ' +
          'style="width:44px;height:44px;border-radius:8px;object-fit:cover;flex-shrink:0">'
        : '<div style="width:44px;height:44px;border-radius:8px;flex-shrink:0;background:rgba(255,255,255,0.06);' +
          'display:flex;align-items:center;justify-content:center;font-size:16px">📰</div>';
      html += '<div' + Acoes.html('openNewsModal', [Number(a._idx)]) + ' ' +
                'style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;' +
                'border-bottom:1px solid rgba(255,255,255,0.06);cursor:pointer">' +
                thumb +
                '<div style="min-width:0;flex:1">' +
                  '<div style="font-size:12px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;' +
                  '-webkit-box-orient:vertical;overflow:hidden">' + title + '</div>' +
                  (source ? '<div style="font-size:10px;color:var(--muted);margin-top:2px">' + source + '</div>' : '') +
                '</div>' +
              '</div>';
    });
  });

  if (note && html) {
    html = '<div style="font-size:10px;color:var(--muted);opacity:.8;margin-bottom:2px">⚠ ' + _escHtml(note) + '</div>' + html;
  }
  el.innerHTML = html || '<div class="sp-empty-sm">Nenhuma notícia encontrada agora.</div>';
}

function openNewsModal(idx) {
  var a = _bekaLastNews[idx];
  if (!a) return;

  var img = document.getElementById('newsModalImage');
  var imagem = _newsUrlSegura(a.image);
  if (imagem) {
    img.src = imagem;
    img.style.display = 'block';
    img.onerror = function () { img.style.display = 'none'; };
  } else {
    img.style.display = 'none';
    img.removeAttribute('src');
  }

  document.getElementById('newsModalSource').textContent =
    (NEWS_SECTION_LABEL[a._cat] ? NEWS_SECTION_LABEL[a._cat] + ' · ' : '📰 ') +
    (a.source && a.source.name ? a.source.name : 'Notícia');
  document.getElementById('newsModalTitle').textContent = a.title || '';
  document.getElementById('newsModalMeta').textContent = _fmtNewsDate(a.publishedAt);
  document.getElementById('newsModalDesc').textContent = a.description || a.content || '';
  document.getElementById('newsModalLink').href = _newsUrlSegura(a.url) || '#';

  document.getElementById('newsModalOv').style.display = 'flex';
}

function closeNewsModal() {
  var ov = document.getElementById('newsModalOv');
  if (ov) ov.style.display = 'none';
}

function _newsOverviewArticleHTML(a) {
  var imagem = _newsUrlSegura(a.image);
  var thumb = imagem
    ? '<img src="' + _escHtml(imagem) + '" data-acao-error="esconderElemento" ' +
      'style="width:92px;height:68px;border-radius:8px;object-fit:cover;flex-shrink:0">'
    : '<div style="width:92px;height:68px;border-radius:8px;flex-shrink:0;background:rgba(255,255,255,0.06);' +
      'display:flex;align-items:center;justify-content:center;font-size:22px">📰</div>';
  var meta = [];
  if (a.source && a.source.name) meta.push(_escHtml(a.source.name));
  if (a.publishedAt) meta.push(_escHtml(_fmtNewsDate(a.publishedAt)));
  return '<div class="news-ov-item"' + Acoes.html('openNewsModal', [Number(a._idx)]) + '>' +
      thumb +
      '<div style="min-width:0;flex:1">' +
        '<div class="news-ov-title">' + _escHtml(a.title || '') + '</div>' +
        (a.description ? '<div class="news-ov-desc">' + _escHtml(a.description) + '</div>' : '') +
        (meta.length ? '<div style="font-size:10.5px;color:var(--muted);margin-top:4px">' + meta.join(' · ') + '</div>' : '') +
      '</div>' +
    '</div>';
}

function _renderNewsOverview() {
  var body = document.getElementById('newsOverviewBody');
  var metaEl = document.getElementById('newsOverviewMeta');
  if (!body) return;

  var articles = _bekaLastNews || [];
  if (!articles.length) {
    if (metaEl) metaEl.textContent = '';
    body.innerHTML = '<div class="sp-empty-sm">' +
      (getGnewsKey() ? 'Ainda carregando as notícias...' : 'Configure a chave do GNews em Configurações (⚙️) para ver notícias reais.') +
      '</div>';
    return;
  }

  if (metaEl) metaEl.textContent = articles.length + ' notícia' + (articles.length > 1 ? 's' : '') + ' · Tecnologia e Economia';

  var html = '';

  var byCat = {};
  articles.forEach(function (a) { (byCat[a._cat] = byCat[a._cat] || []).push(a); });
  ['tech', 'economia'].forEach(function (cat) {
    var list = byCat[cat];
    if (!list || !list.length) return;
    html += '<div class="news-ov-sec">' +
              '<div class="news-ov-sec-hd">' + NEWS_SECTION_LABEL[cat] +
                ' <span style="font-weight:400;opacity:.7">(' + list.length + ')</span></div>' +
              '<div style="display:flex;flex-direction:column;gap:6px">' +
                list.map(_newsOverviewArticleHTML).join('') +
              '</div>' +
            '</div>';
  });

  body.innerHTML = html;
}

function openNewsOverview() {
  var ov = document.getElementById('newsOverviewOv');
  if (!ov) return;
  _renderNewsOverview();
  ov.style.display = 'flex';
}

function closeNewsOverview() {
  var ov = document.getElementById('newsOverviewOv');
  if (ov) ov.style.display = 'none';
}

async function testGnewsConnection() {
  var inputEl = document.getElementById('gnewsApiKeyVisible');
  var digitada = inputEl ? inputEl.value.trim() : '';
  if (!digitada && !getGnewsKey()) { showToast('Cole a chave do GNews antes de testar.', 'warn'); return; }

  var btn = document.getElementById('gnewsTestBtn');
  var statusEl = document.getElementById('gnewsStatus');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Testando...'; }

  try {
    if (!window.bekaCofre) throw new Error('cofre do app indisponível');
    var r = await window.bekaCofre.testar('gnews', digitada);

    if (r && r.http && r.http !== 429 && typeof bekaRegistrarUsoGnews === 'function') bekaRegistrarUsoGnews();
    if (!r || r.status !== 'ok') {
      var httpErr = new Error((r && r.http ? r.http : 'sem conexão') + (r && r.detalhe ? ': ' + r.detalhe : ''));
      httpErr.status = r && r.http;
      throw httpErr;
    }
    if (r.salvar) throw new Error('a chave funciona, mas não consegui guardar no cofre');
    var data = { totalArticles: r.totalArticles };
    if (inputEl) inputEl.value = '';
    if (typeof bekaKeyStatusSet === 'function') bekaKeyStatusSet('gnews', 'ok', r.estado);
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✓ Conectado';
      btn.style.background = 'rgba(24,201,138,0.15)';
      btn.style.color = '#0a8a5c';
    }
    if (statusEl) {
      statusEl.textContent = data.totalArticles != null
        ? 'Chave válida — ' + data.totalArticles + ' artigos disponíveis'
        : 'Chave válida';
    }
    showToast('GNews conectado!', 'success');
  } catch (e) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔗 Testar conexão';
      btn.style.background = 'var(--surface)';
      btn.style.color = 'var(--text)';
    }
    if (statusEl) statusEl.textContent = 'Falha: ' + e.message;

    if (e.status === 401 && !digitada && typeof bekaKeyStatusSet === 'function') bekaKeyStatusSet('gnews', 'rejected');
    showToast('Erro ao conectar com o GNews', 'error');
  }
}

Acoes.permitir('openNewsModal');
