

var AreaBoard = (function () {
  var boards = {};
  var BTN_ID = 'abEditBtn';
  var ADD = '__add';

  var DOTS9 = '<svg class="ab-dots9" viewBox="0 0 12 12" width="14" height="14" aria-hidden="true">' +
    [2, 6, 10].map(function (y) { return [2, 6, 10].map(function (x) {
      return '<circle cx="' + x + '" cy="' + y + '" r="1.35" fill="currentColor"/>'; }).join(''); }).join('') +
    '</svg>';

  function load(key, fb) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fb : v; } catch (e) { return fb; }
  }
  function save(key, v) { localStorage.setItem(key, JSON.stringify(v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function colCount() {
    var w = window.innerWidth;
    return w > 1180 ? 3 : w > 720 ? 2 : 1;
  }

  function rowWise(cols) {
    var out = [], max = 0;
    cols.forEach(function (c) { max = Math.max(max, c.length); });
    for (var r = 0; r < max; r++) cols.forEach(function (c) { if (c[r] != null) out.push(c[r]); });
    return out;
  }

  function create(cfg) {
    var b = {
      cfg: cfg,
      editing: false,
      _el: null,
      _cols: 0,
      _items: null,

      widgets: function () {
        var ids = cfg.catalog.map(function (c) { return c.id; });
        var a = load(cfg.widgetsKey, []);
        return (Array.isArray(a) ? a : []).filter(function (id) { return ids.indexOf(id) !== -1; });
      },
      hidden: function () { var h = load(cfg.hiddenKey, []); return Array.isArray(h) ? h : []; },

      pinned: function () { var p = load(cfg.hiddenKey + '_pinned', []); return Array.isArray(p) ? p : []; },
      isPinned: function (id) { return b.pinned().indexOf(id) !== -1; },

      order: function (ids) {
        var def = cfg.defaultOrder;
        function rank(id) { var i = def.indexOf(id); return i === -1 ? def.length + ids.indexOf(id) : i; }
        var saved = load(cfg.orderKey, []);
        saved = (Array.isArray(saved) ? saved : []).filter(function (id) { return ids.indexOf(id) !== -1; });
        ids.slice().sort(function (x, y) { return rank(x) - rank(y); }).forEach(function (id) {
          if (saved.indexOf(id) !== -1) return;
          var at = saved.length;
          for (var k = 0; k < saved.length; k++) { if (rank(saved[k]) > rank(id)) { at = k; break; } }
          saved.splice(at, 0, id);
        });
        return saved;
      },

      widgetHTML: function (w) {

        var corpo = typeof cfg.widgetBody === 'function' ? cfg.widgetBody(w) : null;
        if (corpo != null) {
          return '<div class="sp-widget ab-widget ab-widget--live" style="--abw:' + w.cor + '">' +
            '<div class="sp-widget-hd"><span class="ab-wdot"></span>' + esc(w.nome) + '</div>' +
            corpo +
          '</div>';
        }
        return '<div class="sp-widget ab-widget" style="--abw:' + w.cor + '">' +
          '<div class="sp-widget-hd"><span class="ab-wdot"></span>' + esc(w.nome) + '</div>' +
          '<div class="ab-wbody">' +
            '<div class="ab-wicon">' + (w.icone || '') + '</div>' +
            '<div class="ab-wtxt">' + esc(w.descricao || 'Em breve: registros e histórico aqui.') + '</div>' +
          '</div>' +
          '<button class="sp-add-btn ab-wremove"' + Acoes.html('quadroRemover', [String(cfg.id), 'w:' + w.id]) + '>Remover widget</button>' +
        '</div>';
      },

      addCardHTML: function () {
        var ativos = b.widgets();

        var fixos = b._offered || [];
        var sug = cfg.catalog.filter(function (c) { return ativos.indexOf(c.id) === -1; });
        var chips =
          fixos.map(function (id) {
            var m = cfg.cards[id] || {};
            return '<button class="ab-chip" style="--abw:' + (m.cor || '#22CC44') + '"' + Acoes.html('quadroRestaurar', [String(cfg.id), String(id)]) + '>' +
              '<span class="ab-wdot"></span>' + esc(m.nome || id) + '</button>';
          }).join('') +
          sug.map(function (c) {
            return '<button class="ab-chip" style="--abw:' + c.cor + '"' + Acoes.html('quadroAdicionarWidget', [String(cfg.id), String(c.id)]) + '>' +
              '<span class="ab-wdot"></span>' + esc(c.nome) + '</button>';
          }).join('');
        return '<div class="sp-widget ab-addcard">' +
          (chips
            ? '<div class="ab-add-sub">Sugestões pra esta área</div><div class="ab-chips">' + chips + '</div>'
            : '<div class="sp-empty-sm">Todos os widgets disponíveis já estão na área.</div>') +
        '</div>';
      },

      render: function (el, cards) {
        b._el = el;
        var hidden = b.hidden();
        var byId = {};

        b._offered = [];
        Object.keys(cards).forEach(function (id) {
          if (hidden.indexOf(id) === -1 && cards[id] != null) byId[id] = cards[id];
          else b._offered.push(id);
        });
        b.widgets().forEach(function (wid) {
          var w = cfg.catalog.find(function (c) { return c.id === wid; });
          byId['w:' + wid] = b.widgetHTML(w);
        });
        b._ids = Object.keys(byId);
        el.className = 'ab-board' + (b.editing ? ' ab-editing' : '');
        var frag = document.createElement('div');
        frag.innerHTML = b._ids.map(function (id) {
          var isW = id.indexOf('w:') === 0;
          return '<div class="ab-card" data-ab="' + esc(id) + '"' + (b.editing ? ' draggable="true"' : '') + '>' +
            (b.editing
              ? '<div class="ab-tools">' +
                  '<span class="ab-handle" title="Arraste pra mudar de lugar">' + DOTS9 + '</span>' +
                  '<button class="ab-x" title="' + (isW ? 'Remover widget' : 'Remover card (volta em “Adicionar widget”)') + '" ' +
                    Acoes.html('quadroRemover', [String(cfg.id), String(id)]) + ' data-parar>✕</button>' +
                '</div>'
              : '') +
            byId[id] +
          '</div>';
        }).join('') +
        (b.editing ? '<div class="ab-card ab-card-add" data-ab="' + ADD + '">' + b.addCardHTML() + '</div>' : '');
        b._items = {};
        Array.prototype.forEach.call(frag.children, function (n) { b._items[n.dataset.ab] = n; });
        b.layout(true);
        if (!el._abBound) b.bindDnD(el);
      },

      layout: function (force) {
        var el = b._el;
        if (!el || !b._items) return;
        var n = colCount();
        if (!force && n === b._cols) return;
        b._cols = n;
        el.innerHTML = '';
        var cols = [];
        for (var i = 0; i < n; i++) {
          var c = document.createElement('div');
          c.className = 'ab-col';
          c.dataset.col = i;
          el.appendChild(c); cols.push(c);
        }
        function shortest() {
          var m = cols[0];
          cols.forEach(function (c) { if (c.offsetHeight < m.offsetHeight) m = c; });
          return m;
        }
        var placed = {};
        var saved = b._layoutFor(n);
        if (saved) {
          saved.forEach(function (ids, ci) {
            if (!cols[ci] || !Array.isArray(ids)) return;
            ids.forEach(function (id) {
              if (b._items[id] && !placed[id] && id !== ADD) { cols[ci].appendChild(b._items[id]); placed[id] = 1; }
            });
          });
        }
        var novos = false;
        b.order(b._ids).forEach(function (id) {
          if (!placed[id]) { shortest().appendChild(b._items[id]); placed[id] = 1; novos = true; }
        });
        if (b._items[ADD]) shortest().appendChild(b._items[ADD]);

        if (!saved || novos) b._storeLayout(n, b._readCols(), !saved);
      },

      _layoutFor: function (n) {
        var lay = load(cfg.layoutKey, null);
        if (!lay || typeof lay !== 'object') return null;
        if (lay.n && Array.isArray(lay.cols)) return lay.n === n ? lay.cols : null;
        return Array.isArray(lay[n]) ? lay[n] : null;
      },
      _storeLayout: function (n, cols, keepOthers) {
        var lay = keepOthers ? load(cfg.layoutKey, {}) : {};
        if (!lay || typeof lay !== 'object' || Array.isArray(lay) || lay.cols) lay = {};
        lay[n] = cols;
        save(cfg.layoutKey, lay);
      },
      _readCols: function () {
        return Array.prototype.map.call(b._el.querySelectorAll('.ab-col'), function (c) {
          return Array.prototype.map.call(c.querySelectorAll(':scope > .ab-card'), function (x) { return x.dataset.ab; })
            .filter(function (id) { return id !== ADD; });
        });
      },

      saveFromDOM: function () {
        var cols = b._readCols();
        b._storeLayout(cols.length, cols, false);
        save(cfg.orderKey, rowWise(cols));
      },

      bindDnD: function (el) {
        el._abBound = true;
        var drag = null, ph = null;
        function colOf(node) { return node && node.closest ? node.closest('.ab-col') : null; }
        function cleanup() {
          if (ph && ph.parentNode) ph.parentNode.removeChild(ph);
          if (drag) drag.classList.remove('ab-dragging');
          el.classList.remove('ab-is-dragging');
          drag = null; ph = null;
        }
        el.addEventListener('dragstart', function (e) {
          var card = e.target.closest && e.target.closest('.ab-card');

          if (!b.editing || !card || card.dataset.ab === ADD || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
          drag = card;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', card.dataset.ab);
          ph = document.createElement('div');
          ph.className = 'ab-ph';
          ph.style.height = Math.min(card.offsetHeight, 180) + 'px';

          setTimeout(function () {
            if (!drag) return;
            card.parentNode.insertBefore(ph, card);
            card.classList.add('ab-dragging');
            el.classList.add('ab-is-dragging');
          }, 0);
        });
        el.addEventListener('dragover', function (e) {
          if (!drag || !ph) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          var t = e.target;
          if (t === ph || (t.closest && t.closest('.ab-ph'))) return;
          var card = t.closest && t.closest('.ab-card');
          if (card && card !== drag && card.dataset.ab !== ADD) {

            if (card.previousSibling !== ph) card.parentNode.insertBefore(ph, card);
            return;
          }

          var col = colOf(card) || colOf(t) || (t.classList && t.classList.contains('ab-col') ? t : null);
          if (col) {
            var add = col.querySelector(':scope > .ab-card-add');
            var ref = add || null;
            if (ph.parentNode !== col || ph.nextSibling !== ref) col.insertBefore(ph, ref);
          }
        });
        el.addEventListener('drop', function (e) {
          if (!drag || !ph) return;
          e.preventDefault();
          if (ph.parentNode) ph.parentNode.insertBefore(drag, ph);
          cleanup();
          b.saveFromDOM();
          cfg.rerender();
        });
        el.addEventListener('dragend', function () { if (drag) cleanup(); });
      },

      temWidget: function (wid) { return cfg.catalog.some(function (c) { return c.id === wid; }); },
      remove: function (id) {
        if (id.indexOf('w:') === 0) {
          var wid = id.slice(2);
          save(cfg.widgetsKey, b.widgets().filter(function (x) { return x !== wid; }));
        } else {
          var h = b.hidden();
          if (h.indexOf(id) === -1) h.push(id);
          save(cfg.hiddenKey, h);
          save(cfg.hiddenKey + '_pinned', b.pinned().filter(function (x) { return x !== id; }));
          if (typeof showToast === 'function') showToast('Card removido — dá pra trazer de volta em “Adicionar widget”', 'info');
        }
        b._forget(id);
        cfg.rerender();
      },
      restore: function (id) {
        save(cfg.hiddenKey, b.hidden().filter(function (x) { return x !== id; }));
        var p = b.pinned(); if (p.indexOf(id) === -1) p.push(id);
        save(cfg.hiddenKey + '_pinned', p);
        b._forget(id);
        cfg.rerender();
      },
      addWidget: function (wid) {
        var a = b.widgets();
        if (a.indexOf(wid) === -1) a.push(wid);
        save(cfg.widgetsKey, a);
        b._forget('w:' + wid);
        cfg.rerender();
      },

      _forget: function (id) {
        var lay = load(cfg.layoutKey, null);
        if (lay && typeof lay === 'object' && !lay.cols) {
          Object.keys(lay).forEach(function (k) {
            if (Array.isArray(lay[k])) lay[k] = lay[k].map(function (c) { return (c || []).filter(function (x) { return x !== id; }); });
          });
          save(cfg.layoutKey, lay);
        }
        var o = load(cfg.orderKey, []);
        if (Array.isArray(o)) save(cfg.orderKey, o.filter(function (x) { return x !== id; }));
      },
      toggleEdit: function (on) {
        b.editing = typeof on === 'boolean' ? on : !b.editing;
        AreaBoard.syncButton(cfg.id);
        cfg.rerender();
      }
    };
    boards[cfg.id] = b;
    return b;
  }

  function syncButton(view) {
    var row = document.querySelector('.section-title-row');
    if (!row) return;
    Object.keys(boards).forEach(function (k) { if (k !== view) boards[k].editing = false; });
    var b = boards[view];
    var btn = document.getElementById(BTN_ID);
    if (!b) { if (btn) btn.style.display = 'none'; return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = BTN_ID;
      btn.className = 'ab-edit-btn';
      row.appendChild(btn);
    }
    btn.style.display = '';
    btn.onclick = function (e) { e.stopPropagation(); b.toggleEdit(); };
    btn.classList.toggle('on', b.editing);
    btn.innerHTML = DOTS9;
    btn.title = b.editing ? 'Concluir edição da área' : 'Editar área (arrastar e remover cards)';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', b.editing ? 'true' : 'false');
  }

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      Object.keys(boards).forEach(function (k) {
        var b = boards[k];
        if (b._el && document.contains(b._el)) b.layout(false);
      });
    }, 120);
  });

  if (typeof BekaTela !== 'undefined') BekaTela.registrar('quadro', function () {
    var b = boards[window._bekaCurrentView];
    if (!b || !b._el) return [];
    return (b._ids || []).map(function (id) {
      var el = b._el.querySelector('.ab-card[data-ab="' + id + '"]');
      return el && { id: id, titulo: BekaTela.titulo(el, id), el: el };
    });
  });

  return { create: create, get: function (id) { return boards[id]; }, syncButton: syncButton, DOTS9: DOTS9 };
})();

Acoes.registrar({
  quadroRemover: function (el, ev, quadro, card) { AreaBoard.get(quadro).remove(card); },
  quadroRestaurar: function (el, ev, quadro, card) { AreaBoard.get(quadro).restore(card); },
  quadroAdicionarWidget: function (el, ev, quadro, widget) { AreaBoard.get(quadro).addWidget(widget); }
});
