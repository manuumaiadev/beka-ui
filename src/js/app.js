

function _bekaChatVigiar(box) {
  if (!box || box._bkVigiado) return;
  box._bkVigiado = true;
  box._bkNoFim = true;
  box.addEventListener('scroll', function () {
    box._bkNoFim = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  }, { passive: true });
}
function bekaChatAoFim(box, forcar) {
  box = box || document.getElementById('chatBox');
  if (!box) return;
  _bekaChatVigiar(box);
  if (forcar || box._bkNoFim !== false) { box.scrollTop = box.scrollHeight; box._bkNoFim = true; }
}

var _WA_NOME = { pessoal: 'WhatsApp pessoal', trabalho: 'WhatsApp de trabalho' };
window.bekaWhatsApp.aoEvento(function(data) {
  if (!data || !data.type) return;
  var conta = _WA_NOME[data.conta] || 'WhatsApp';

  if (data.type === 'WA_READY') showToast(conta + ' conectado!', 'success');

});

function connectWhatsApp() {
  closeSettings();
  goView('social');
}

function pad(n) { return String(n).padStart(2, '0'); }

function setEl(id, val) { var e = document.getElementById(id); if (e) e.textContent = val; }

function updateClock() {
  var now = new Date();
  setEl('ch', pad(now.getHours()));
  setEl('cm', pad(now.getMinutes()));
  setEl('cs', pad(now.getSeconds()));

  var days = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  var months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  setEl('cd', days[now.getDay()] + ', ' + now.getDate() + ' de ' + months[now.getMonth()]);

  if (typeof updateAmbientWeather === 'function') updateAmbientWeather();

  checkSchAlarms(now);
}

setInterval(updateClock, 1000);
updateClock();

var _chatCollapsed       = false;
var _chatCollapseTimer   = null;
var _CHAT_AUTO_COLLAPSE  = 10 * 60 * 1000;

function toggleChatCollapse(force) {
  var box  = document.getElementById('chatBox');
  var icon = document.getElementById('chatCollapseIcon');
  if (typeof force === 'boolean') _chatCollapsed = !force;
  _chatCollapsed = !_chatCollapsed;
  if (box)  box.classList.toggle('chat-collapsed', _chatCollapsed);
  if (icon) icon.innerHTML = _chatCollapsed
    ? '<polyline points="6 9 12 15 18 9"/>'
    : '<polyline points="18 15 12 9 6 15"/>';
  if (!_chatCollapsed && box) {
    setTimeout(function() { box.scrollTop = box.scrollHeight; }, 320);
  }
  _schedChatCollapse();
}

function _schedChatCollapse() {
  clearTimeout(_chatCollapseTimer);
  if (!_chatCollapsed) {
    _chatCollapseTimer = setTimeout(function() {
      if (!_chatCollapsed) toggleChatCollapse();
    }, _CHAT_AUTO_COLLAPSE);
  }
}

var _idleTimer  = null;
var _bekaAsleep = false;

function _bekaWakeUp() {
  if (!_bekaAsleep) return;
  _bekaAsleep = false;
  if (_chatCollapsed) toggleChatCollapse();

  if (window.BekaOrb)   window.BekaOrb.setState('surprised');
  if (window.BekaRobot) window.BekaRobot.setState('surprised');
  setTimeout(function() {
    if (window.bekaIsSpeak) return;
    if (window.BekaOrb)   window.BekaOrb.setState('happy');
    if (window.BekaRobot) window.BekaRobot.setState('happy');
  }, 1200);
  setTimeout(function() {
    if (window.bekaIsSpeak) return;
    if (window.BekaOrb)   window.BekaOrb.setState('normal');
    if (window.BekaRobot) window.BekaRobot.setState('normal');
  }, 2800);
}

function _schedIdle() {
  _bekaWakeUp();
  clearTimeout(_idleTimer);
  _idleTimer = setTimeout(function() {
    _bekaAsleep = true;
    if (window.BekaOrb)   window.BekaOrb.setState('tired');
    if (window.BekaRobot) window.BekaRobot.setState('tired');
    if (!_chatCollapsed)  toggleChatCollapse();
  }, 60000);
}
document.addEventListener('keydown', _schedIdle);
document.addEventListener('click',   _schedIdle);
_schedIdle();

var _bekaPurify = window.DOMPurify || null;
if (!_bekaPurify) console.warn('DOMPurify indisponível');

function bekaSafeChatHTML(text) {
  var s = String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  if (typeof BekaFormato !== 'undefined') s = BekaFormato.aplicar(s);
  s = s.replace(/\r?\n/g, '<br>');
  if (_bekaPurify && _bekaPurify.isSupported && typeof _bekaPurify.sanitize === 'function') {
    s = _bekaPurify.sanitize(s, { ALLOWED_TAGS: ['br', 'strong', 'em', 's', 'code'], ALLOWED_ATTR: [] });
  }
  return s;
}

function addMsg(text, role) {

  if (role === 'assistant' && typeof toDisplayText === 'function') text = toDisplayText(text);
  var box = document.getElementById('chatBox');
  var now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  var d = document.createElement('div');
  d.className = 'msg ' + role;
  var wrap = document.createElement('div');
  wrap.innerHTML = '<div class="mbub">' + bekaSafeChatHTML(text) + '</div><span class="mtime">' + now + '</span>';
  d.appendChild(wrap);
  box.appendChild(d);

  if (role === 'assistant' && typeof bekaConvAfterReply === 'function') bekaConvAfterReply();

  if (_chatCollapsed) toggleChatCollapse();
  bekaChatAoFim(box, role === 'user');
  _schedChatCollapse();
  if (role === 'assistant' && typeof showBekaBubble === 'function') {
    if (localStorage.getItem('voiceOut') !== 'on' && !(typeof _convMode !== 'undefined' && _convMode)) showBekaBubble(text);
  }
  bekaGuardarMsgs();
  return d;
}

function bekaGuardarMsgs() {
  localStorage.setItem('ap_msgs', JSON.stringify(
    Array.from(document.getElementById('chatBox').children).map(function(el) {
      return {
        role: el.classList.contains('user') ? 'user' : 'assistant',

        text: el.querySelector('.mbub') ? (el.querySelector('.mbub').textContent || (el.querySelector('.chat-foto') ? '🖼️ Imagem' : '')) : '',
        time: el.querySelector('.mtime') ? el.querySelector('.mtime').textContent : ''
      };
    }).slice(-50)
  ));
}

function bekaAtualizarMsg(el, texto) {
  if (!el || !el.parentNode) return;
  var b = el.querySelector('.mbub');
  if (!texto) el.parentNode.removeChild(el);
  else if (b) b.innerHTML = bekaSafeChatHTML(typeof toDisplayText === 'function' ? toDisplayText(texto) : texto);
  bekaGuardarMsgs();
}

function showTyping() {
  var box = document.getElementById('chatBox');
  var d = document.createElement('div');
  d.className = 'msg assistant'; d.id = 'typmsg';
  var dots = document.createElement('div');
  dots.className = 'typing-b';
  dots.innerHTML = '<div class="td"></div><div class="td"></div><div class="td"></div>';
  d.appendChild(dots);
  box.appendChild(d);
  bekaChatAoFim(box);
}

function hideTyping() {
  var e = document.getElementById('typmsg');
  if (e) e.remove();
}

function sendTxt() {
  var v = document.getElementById('ti').value.trim();
  if (!v) return;
  document.getElementById('ti').value = '';
  document.getElementById('ti').blur();
  inputHasText = false;
  updateActionBtn();
  handleInput(v);
}

function setSt(cls, lbl) {
  var v = document.getElementById('vs');
  if (v) { v.className = 'vstatus ' + cls; v.textContent = lbl; }
  var b = document.getElementById('bst');
  if (b) b.textContent = lbl || 'online';
}

var tT;
function showToast(msg, type) {
  var t = document.getElementById('toast'), d = document.getElementById('tdot'), m = document.getElementById('tmsg');
  d.style.background = type === 'error' ? 'var(--danger)' : type === 'warn' ? 'var(--warn)' : 'var(--ok)';
  m.textContent = msg;
  t.classList.add('show');
  clearTimeout(tT);
  tT = setTimeout(function() { t.classList.remove('show'); }, 3000);

  if ((type === 'error' || type === 'warn') && typeof BekaIlha !== 'undefined' && BekaIlha.avisar) BekaIlha.avisar({ origem: 'sistema', texto: msg });
}

function textoAbertura(nome) {
  nome = String(nome == null ? '' : nome).trim();
  return nome && nome.toLowerCase() !== 'você' ? 'Oi, ' + nome : 'Oi';
}

async function boasVindas() {

  window._gcalHolidayNotified = true;
  var msg = textoAbertura(getUserName());
  addMsg(msg, 'assistant');
  if (getKey()) speak(msg);
}

window.appInit = function() {
  _schedChatCollapse();

  setTimeout(function() {
    var orbHero = document.getElementById('camOrbHero');
    if (orbHero) orbHero.classList.add('beka-wakeup');
    if (window.BekaOrb)   window.BekaOrb.setState('surprised');
    if (window.BekaRobot) window.BekaRobot.setState('surprised');
    setTimeout(function() {
      if (window.BekaOrb)   window.BekaOrb.setState('happy');
      if (window.BekaRobot) window.BekaRobot.setState('happy');
    }, 1800);
    setTimeout(function() {
      if (orbHero) orbHero.classList.remove('beka-wakeup');
      if (window.bekaIsSpeak) return;
      if (window.BekaOrb)   window.BekaOrb.setState('normal');
      if (window.BekaRobot) window.BekaRobot.setState('normal');
    }, 3200);
  }, 600);

  updateBadges();

  fetchW();
  setInterval(fetchW, 5 * 60 * 1000);
  syncGoogleCalendar();
  setInterval(syncGoogleCalendar, 5 * 60 * 1000);

  setTimeout(function() { boasVindas(); }, 2000);

  setTimeout(function() { if (typeof goView === 'function') goView('pessoal'); }, 400);

  _initStarfield();
  _initDailyReset();
};

function _initDailyReset() {
  function _runResets() {
    if (typeof _hvCheckDailyReset  === 'function') _hvCheckDailyReset();
    if (typeof _medCheckDailyReset === 'function') _medCheckDailyReset();
  }

  setTimeout(_runResets, 1500);

  setInterval(_runResets, 60 * 1000);
}

function _initStarfield() {
  var canvas = document.getElementById('star-canvas');
  if (!canvas) return;
  var ctx    = canvas.getContext('2d');
  var stars  = [];
  var raf;
  var lastT  = 0;

  var boost  = 0;

  var LAYER = [
    { rMin: 0.18, rMax: 0.45, aMin: 0.18, aMax: 0.45, drift: 0.18, twinkle: 0.18 },
    { rMin: 0.45, rMax: 0.80, aMin: 0.35, aMax: 0.65, drift: 0.45, twinkle: 0.35 },
    { rMin: 0.80, rMax: 1.40, aMin: 0.55, aMax: 0.90, drift: 1.00, twinkle: 0.60 }
  ];

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    buildStars();
  }

  function buildStars() {
    stars = [];
    var counts = [160, 130, 60];
    for (var l = 0; l < 3; l++) {
      var L = LAYER[l];
      for (var i = 0; i < counts[l]; i++) {
        stars.push({
          x:       Math.random() * canvas.width,
          y:       Math.random() * canvas.height,
          r:       L.rMin + Math.random() * (L.rMax - L.rMin),
          base:    L.aMin + Math.random() * (L.aMax - L.aMin),
          drift:   L.drift,
          twinkle: L.twinkle,
          phase:   Math.random() * Math.PI * 2
        });
      }
    }
  }

  function draw(t) {
    var dt  = lastT ? Math.min(t - lastT, 50) : 16;
    lastT   = t;
    var now = t * 0.001;

    boost *= 0.90;
    if (Math.abs(boost) < 0.0002) boost = 0;

    var spd = boost * dt;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];

      s.y += spd * s.drift;

      if (s.y < -s.r - 1) {
        s.y   = canvas.height + s.r + 1;
        s.x   = Math.random() * canvas.width;
        s.phase = Math.random() * Math.PI * 2;
      } else if (s.y > canvas.height + s.r + 1) {
        s.y   = -s.r - 1;
        s.x   = Math.random() * canvas.width;
        s.phase = Math.random() * Math.PI * 2;
      }

      var alpha = s.base * (0.55 + 0.45 * Math.sin(now * s.twinkle + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      ctx.fill();
    }

    raf = requestAnimationFrame(draw);
  }

  var _lastTouchY = null;
  function onWheel(e) {
    var dir    = e.deltaY > 0 ? -1 : 1;
    var amount = Math.abs(e.deltaY) * 0.0007;

    if (dir !== Math.sign(boost) && Math.abs(boost) > 0.04) {
      boost *= 0.5;
    }
    boost = Math.max(-0.55, Math.min(0.55, boost + dir * amount));
  }
  function onTouchStart(e) {
    if (e.touches[0]) _lastTouchY = e.touches[0].clientY;
  }
  function onTouchMove(e) {
    if (!e.touches[0] || _lastTouchY === null) return;
    var dy  = _lastTouchY - e.touches[0].clientY;
    _lastTouchY = e.touches[0].clientY;
    var dir = dy > 0 ? -1 : 1;
    boost = Math.max(-0.55, Math.min(0.55, boost + dir * Math.abs(dy) * 0.004));
  }

  document.addEventListener('wheel',      onWheel,      { passive: true });
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove',  onTouchMove,  { passive: true });
  window.addEventListener('resize', resize);

  resize();
  raf = requestAnimationFrame(draw);
}
