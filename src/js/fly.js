

(function () {
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE_OUT = 'cubic-bezier(.2,.85,.25,1)';
  var EASE_IN  = 'cubic-bezier(.55,0,.75,.2)';
  var OPEN_MS = 460, CLOSE_MS = 320;

  var lastSrc = null, lastT = 0;
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[onclick],[data-acao]');
    if (el) { lastSrc = el; lastT = Date.now(); }
  }, true);

  var DEFAULT_SNIPPET = { agenda: 'spAgendaSnippet',
                          email: 'spEmailSnippet', news: 'spNewsSnippet' };
  function defaultSrc(kind) {
    if (kind && kind.indexOf('sec:') === 0) return document.getElementById('hr-' + kind.slice(4));
    var n = document.getElementById(DEFAULT_SNIPPET[kind] || '');
    return n ? n.closest('.sp-widget') : null;
  }
  function pickSrc(kind) {
    if (lastSrc && Date.now() - lastT < 1000 && document.contains(lastSrc)) {
      var s = lastSrc; lastSrc = null; return s;
    }
    return defaultSrc(kind);
  }
  function rectOf(el) {
    if (!el || !document.contains(el)) return null;
    var r = el.getBoundingClientRect();
    return (r.width < 4 || r.height < 4) ? null : r;
  }

  function delta(target, src) {
    var to = target.getBoundingClientRect();
    if (!src || !to.width) return null;
    return {
      dx: (src.left + src.width / 2) - (to.left + to.width / 2),
      dy: (src.top + src.height / 2) - (to.top + to.height / 2),
      s: Math.max(0.12, Math.min(1, src.width / to.width))
    };
  }
  function openFrames(target, src) {
    var d = delta(target, src);
    if (!d) return [{ scale: '0.94', filter: 'opacity(0)' }, { scale: '1', filter: 'opacity(1)' }];
    return [
      { translate: d.dx + 'px ' + d.dy + 'px', scale: String(d.s), filter: 'opacity(0)' },
      { offset: 0.35, filter: 'opacity(1)' },
      { translate: '0px 0px', scale: '1', filter: 'opacity(1)' }
    ];
  }
  function closeFrames(target, src) {
    var d = delta(target, src);
    if (!d) return [{ scale: '1', filter: 'opacity(1)' }, { scale: '0.94', filter: 'opacity(0)' }];
    return [
      { translate: '0px 0px', scale: '1', filter: 'opacity(1)' },
      { offset: 0.6, filter: 'opacity(1)' },
      { translate: d.dx + 'px ' + d.dy + 'px', scale: String(d.s), filter: 'opacity(0)' }
    ];
  }
  function stopFly(el) {
    if (!el || !el.getAnimations) return;
    el.getAnimations().forEach(function (a) { if (a.id === 'bk-fly') a.cancel(); });
  }

  function fadeIn(el, ms) {
    if (!el || !el.getClientRects().length) return;
    stopFly(el);
    var a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms || 260, easing: 'ease-out' });
    a.id = 'bk-fly';
  }
  function fadeOut(el, ms) {
    if (!el || !el.getClientRects().length) return null;
    stopFly(el);
    var a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms || CLOSE_MS, easing: 'ease-in', fill: 'forwards' });
    a.id = 'bk-fly';
    return a;
  }
  function backdrop() { return document.getElementById('areaModalBackdrop'); }
  function secClose() { return document.getElementById('areaModalClose'); }

  function wrapCentral() {
    var origOpen = window.openCentralView, origClose = window.closeCentralView;
    if (typeof origOpen !== 'function' || typeof origClose !== 'function') return;
    var src = null, closing = false;

    window.openCentralView = function (view) {
      var wasOpen = document.body.classList.contains('cv-open');
      var from = wasOpen ? null : pickSrc(view);
      var res = origOpen.apply(this, arguments);
      if (wasOpen || REDUCED) return res;
      var col = document.getElementById('chatCol');
      if (!col) return res;
      src = from;
      stopFly(col);
      var a = col.animate(openFrames(col, rectOf(from)), { duration: OPEN_MS, easing: EASE_OUT });
      a.id = 'bk-fly';
      if (document.body.getAttribute('data-view') === 'pessoal') fadeIn(backdrop());
      return res;
    };

    window.closeCentralView = function () {
      var col = document.getElementById('chatCol');
      if (!document.body.classList.contains('cv-open') || REDUCED || !col) {
        return origClose.apply(this, arguments);
      }
      if (closing) return;
      closing = true;
      var self = this, args = arguments;
      var to = rectOf(src) || rectOf(defaultSrc(window._centralView));
      stopFly(col);
      var a = col.animate(closeFrames(col, to), { duration: CLOSE_MS, easing: EASE_IN, fill: 'forwards' });
      a.id = 'bk-fly';
      var bd = document.body.getAttribute('data-view') === 'pessoal' ? fadeOut(backdrop()) : null;
      a.onfinish = function () {
        origClose.apply(self, args);
        if (bd) bd.cancel();
        closing = false;
        src = null;

        var chatOpen = col.classList.contains('open');
        setTimeout(function () { a.cancel(); }, chatOpen ? 0 : 450);
      };
    };
  }

  var openModals = {};
  function syncOrbClass() {
    document.body.classList.toggle('bk-fly-open', Object.keys(openModals).length > 0);
  }

  function wrapModal(openName, closeName, ovId, kind) {
    var origOpen = window[openName], origClose = window[closeName];
    if (typeof origOpen !== 'function' || typeof origClose !== 'function') return;
    var src = null, closing = false;

    window[openName] = function () {
      var ov = document.getElementById(ovId);
      var wasOpen = ov && ov.style.display !== 'none' && !closing;
      var from = pickSrc(kind);
      var res = origOpen.apply(this, arguments);
      if (!ov || ov.style.display === 'none' || wasOpen) return res;
      src = from;
      openModals[ovId] = true;
      syncOrbClass();
      if (REDUCED) return res;
      var box = ov.querySelector('.kb-modal');
      stopFly(ov);
      var fade = ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      fade.id = 'bk-fly';
      if (box) {
        stopFly(box);
        var a = box.animate(openFrames(box, rectOf(from)), { duration: OPEN_MS, easing: EASE_OUT });
        a.id = 'bk-fly';
      }
      return res;
    };

    window[closeName] = function () {
      var ov = document.getElementById(ovId);
      if (!ov || ov.style.display === 'none') return origClose.apply(this, arguments);
      if (closing) return;
      delete openModals[ovId];
      syncOrbClass();
      var box = ov.querySelector('.kb-modal');
      if (REDUCED || !box) { src = null; return origClose.apply(this, arguments); }
      closing = true;
      var self = this, args = arguments;
      var to = rectOf(src) || rectOf(defaultSrc(kind));
      stopFly(box); stopFly(ov);
      var a = box.animate(closeFrames(box, to), { duration: CLOSE_MS, easing: EASE_IN, fill: 'forwards' });
      var b = ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE_MS, easing: 'ease-in', fill: 'forwards' });
      a.id = b.id = 'bk-fly';
      a.onfinish = function () {
        origClose.apply(self, args);
        a.cancel(); b.cancel();
        closing = false;
        src = null;
      };
    };
  }

  var SEC_OPEN_MS = 620, SEC_CLOSE_MS = 420;

  function secSrcRect(el) { return rectOf(el); }

  function secFrames(main, b, opening) {
    var m = main.getBoundingClientRect();
    if (!b || !m.width || !m.height) return null;
    var sx = Math.max(0.01, b.width / m.width), sy = Math.max(0.01, b.height / m.height);
    var small = { translate: (b.left - m.left).toFixed(1) + 'px ' + (b.top - m.top).toFixed(1) + 'px',
                  scale: sx.toFixed(4) + ' ' + sy.toFixed(4), filter: 'opacity(0.4)' };
    var big   = { translate: '0px 0px', scale: '1 1', filter: 'opacity(1)' };
    main.style.transformOrigin = '0 0';
    return opening
      ? [small, { offset: 0.25, filter: 'opacity(1)' }, big]
      : [big, { offset: 0.75, filter: 'opacity(1)' }, small];
  }

  function secCleanup(main) {
    var rodando = main.getAnimations().some(function (x) { return x.id === 'bk-fly' && x.playState === 'running'; });
    if (!rodando) main.style.transformOrigin = '';
  }

  function wrapSections() {
    var orig = window.updatePanels;
    if (typeof orig !== 'function') return;
    var closing = false, srcRects = {};
    function isSec(v) { return !!v && v !== 'pessoal'; }

    window.updatePanels = function (view) {
      var prev = document.body.getAttribute('data-view');
      var main = document.querySelector('.main-area');
      if (REDUCED || !main) return orig.apply(this, arguments);

      if (!isSec(prev) && prev && isSec(view)) {
        var from = pickSrc('sec:' + view);
        var fromRect = secSrcRect(from);
        srcRects[view] = fromRect;
        var res = orig.apply(this, arguments);
        stopFly(main);
        var frames = secFrames(main, fromRect, true);
        var a = frames
          ? main.animate(frames, { duration: SEC_OPEN_MS, easing: 'cubic-bezier(.5,.05,.2,1)' })
          : main.animate(openFrames(main, fromRect), { duration: OPEN_MS, easing: EASE_OUT });
        a.id = 'bk-fly';
        a.onfinish = a.oncancel = function () { secCleanup(main); };
        fadeIn(backdrop()); fadeIn(secClose());
        return res;
      }

      if (isSec(prev) && view === 'pessoal') {
        if (closing) return;
        closing = true;
        var self = this, args = arguments;
        var to = srcRects[prev] || secSrcRect(document.getElementById('hr-' + prev));

        var titleEl = document.getElementById('mainViewTitle');
        var homeTitle = titleEl ? titleEl.textContent : null;
        if (titleEl && window.viewTitles) titleEl.textContent = window.viewTitles[prev] || prev;
        stopFly(main);
        var cf = secFrames(main, to, false);
        var c = cf
          ? main.animate(cf, { duration: SEC_CLOSE_MS, easing: 'cubic-bezier(.64,0,.78,0)', fill: 'forwards' })
          : main.animate(closeFrames(main, to), { duration: CLOSE_MS, easing: EASE_IN, fill: 'forwards' });
        c.id = 'bk-fly';
        var bd = fadeOut(backdrop(), cf ? SEC_CLOSE_MS : CLOSE_MS), bx = fadeOut(secClose());
        c.onfinish = function () {
          closing = false;
          if (titleEl && homeTitle !== null) titleEl.textContent = homeTitle;
          orig.apply(self, args);
          c.cancel();
          secCleanup(main);
          delete srcRects[prev];
          if (bd) bd.cancel();
          if (bx) bx.cancel();
        };
        return;
      }

      return orig.apply(this, arguments);
    };
  }

  wrapSections();
  wrapCentral();
  wrapModal('openEmailModal',   'closeEmailModal',   'emailModalOv',   'email');
  wrapModal('openNewsOverview', 'closeNewsOverview', 'newsOverviewOv', 'news');
  wrapModal('openNewsModal',    'closeNewsModal',    'newsModalOv',    'news');
})();
