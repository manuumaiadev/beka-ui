

(function () {
  function _mountBeka() {
    var ambient = document.getElementById('beka-orb-ambient');
    if (!ambient || !window.BekaRobot) return;
    window.BekaRobot.mount(ambient, { expression: 'normal', size: 340, particleCount: 420, pixelRatio: 1.5, quality: 'high' });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _mountBeka);
  } else {
    _mountBeka();
  }

  window._chatDrawerOpen = false;

  function _setChatGrowOrigin(col) {
    var orb = document.getElementById('camOrbHero');
    if (!orb) return;
    var orbRect = orb.getBoundingClientRect();
    var orbCx = orbRect.left + orbRect.width / 2;
    var orbCy = orbRect.top + orbRect.height / 2;

    var cs      = getComputedStyle(col);
    var colW    = col.offsetWidth;
    var colTop  = parseFloat(cs.top) || 0;

    var colLeft = cs.left !== 'auto'
      ? (parseFloat(cs.left) || 0)
      : (window.innerWidth - (parseFloat(cs.right) || 0) - colW);

    col.style.transformOrigin = (orbCx - colLeft) + 'px ' + (orbCy - colTop) + 'px';
  }

  function _applyChatDockSide(col) {
    var corner = 'bottom-right';
    try { corner = localStorage.getItem(ORB_POS_KEY) || corner; } catch (err) {}
    col.classList.toggle('chat-col--left-dock', corner.indexOf('left') !== -1);
  }

  function _positionChatTail(col, open) {
    var tail = document.getElementById('chatColTail');
    var orb  = document.getElementById('camOrbHero');
    if (!tail) return;
    if (!open || !orb) { tail.classList.remove('show'); return; }

    var orbRect = orb.getBoundingClientRect();
    var orbCx   = orbRect.left + orbRect.width / 2;

    var cs      = getComputedStyle(col);
    var colW    = col.offsetWidth;
    var colTop  = parseFloat(cs.top) || 0;
    var colLeft = cs.left !== 'auto'
      ? (parseFloat(cs.left) || 0)
      : (window.innerWidth - (parseFloat(cs.right) || 0) - colW);

    var margin = 26;
    var cx = Math.max(colLeft + margin, Math.min(colLeft + colW - margin, orbCx));

    tail.style.left = (cx - 10) + 'px';
    tail.style.top  = (colTop - 10) + 'px';
    tail.classList.add('show');
  }

  function _mountHomeInput() {
    var bar = document.getElementById('homeInputBar');
    if (!bar || bar.parentNode === document.body) return;
    document.body.appendChild(bar);
    var ti  = document.getElementById('ti');
    var btn = document.getElementById('actionBtn');
    function openIfText() {

      if (window.isRec || window._convMode || window._rec) return;
      if (ti && ti.value.trim() && !window._chatDrawerOpen) window.toggleChatDrawer(true);
    }
    if (ti) ti.addEventListener('keydown', function (e) { if (e.key === 'Enter') openIfText(); }, true);
    if (btn) btn.addEventListener('click', openIfText, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _mountHomeInput);
  else _mountHomeInput();

  var CONVERSA_LADO_KEY = 'bk_conversa_lado';
  function _ladoConversa() {
    var lado = 'direita';
    try { if (localStorage.getItem(CONVERSA_LADO_KEY) === 'esquerda') lado = 'esquerda'; } catch (err) {}
    var ov = document.getElementById('kbColunaOv');
    if (ov && ov.style.display === 'flex' && ov.dataset.lado === lado) lado = lado === 'direita' ? 'esquerda' : 'direita';
    return lado;
  }
  function _chatAoLado(col) {
    var naHome = document.body.getAttribute('data-view') === 'pessoal';
    var larga = (window.innerWidth || 0) >= 960;
    var aoLado = naHome && larga;
    col.classList.toggle('chat-col--ao-lado', aoLado);
    if (aoLado) col.dataset.lado = _ladoConversa(); else delete col.dataset.lado;
    return aoLado;
  }
  window.bekaConversaAoLado = function () {
    var col = document.getElementById('chatCol');
    return !!(col && col.classList.contains('chat-col--ao-lado') && document.body.getAttribute('data-view') === 'pessoal');
  };

  function _campoNoPainel(col, dentro) {
    var bar = document.getElementById('homeInputBar');
    if (!bar) return;
    if (dentro) { if (bar.parentNode !== col) col.appendChild(bar); }
    else if (bar.parentNode !== document.body) document.body.appendChild(bar);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !window._chatDrawerOpen) return;
    if (document.body.getAttribute('data-view') !== 'pessoal' || document.body.classList.contains('cv-open')) return;
    window.toggleChatDrawer(false);
  });
  window.addEventListener('resize', function () {
    var col = document.getElementById('chatCol');
    if (!col || !window._chatDrawerOpen) return;
    var aoLado = _chatAoLado(col);
    _campoNoPainel(col, aoLado);
    var dim = document.getElementById('chatColDim');
    if (dim) dim.classList.toggle('on', !aoLado);
  });

  window.toggleChatDrawer = function (force) {
    var col = document.getElementById('chatCol');
    var dim = document.getElementById('chatColDim');
    if (!col) return;
    var open = (typeof force === 'boolean') ? force : !window._chatDrawerOpen;
    window._chatDrawerOpen = open;
    var aoLado = _chatAoLado(col);
    _applyChatDockSide(col);
    _setChatGrowOrigin(col);
    _positionChatTail(col, open);
    col.classList.toggle('open', open);
    if (dim) dim.classList.toggle('on', open && !aoLado);
    _campoNoPainel(col, open && aoLado);
    if (open) {
      setTimeout(function () {
        var ti = document.getElementById('ti');
        if (ti) ti.focus();
        var box = document.getElementById('chatBox');
        if (box) box.scrollTop = box.scrollHeight;
      }, 260);
    }
  };

  var ORB_POS_KEY    = 'beka_orb_corner';
  var ORB_MARGIN      = 24;
  var ORB_TOP_MARGIN  = 56;

  function _applyOrbCorner(hero, corner) {
    hero.style.left = hero.style.right = hero.style.top = hero.style.bottom = 'auto';
    hero.style.transform = 'none';
    if (corner.indexOf('left')   !== -1) hero.style.left   = ORB_MARGIN + 'px';
    if (corner.indexOf('right')  !== -1) hero.style.right  = ORB_MARGIN + 'px';
    if (corner.indexOf('top')    !== -1) hero.style.top    = ORB_TOP_MARGIN + 'px';
    if (corner.indexOf('bottom') !== -1) hero.style.bottom = ORB_MARGIN + 'px';
  }

  function _nearestCorner(x, y) {
    var vw = window.innerWidth, vh = window.innerHeight;
    return (y < vh / 2 ? 'top' : 'bottom') + '-' + (x < vw / 2 ? 'left' : 'right');
  }

  function _wireOrbClick() {

    var hero = document.getElementById('camOrbHero');
    if (!hero) return;
    hero.style.pointerEvents = 'auto';
    hero.style.cursor = 'pointer';
    try { localStorage.removeItem(ORB_POS_KEY); } catch (err) {}

    hero.addEventListener('click', function (e) {
      e.stopPropagation();

      if ((window.isRec || window._convMode) && typeof bekaStopListening === 'function') { bekaStopListening(); return; }
      window.toggleChatDrawer();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _wireOrbClick);
  } else {
    _wireOrbClick();
  }
})();
