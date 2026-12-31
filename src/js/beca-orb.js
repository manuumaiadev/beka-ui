

(function () {
  'use strict';

  var TAU = Math.PI * 2;

  var NUM_KEYS = ['scale', 'rot', 'breath', 'breathRate', 'noise', 'noiseRate',
    'ripple', 'rippleK', 'rippleSpeed', 'glow', 'core', 'bright', 'rings',
    'waveRate', 'waveReach', 'waveAlpha', 'sparks', 'listenW', 'speakW'];
  var COLOR_KEYS = ['deep', 'mid', 'hi'];

  var STATES = {
    idle: {
      scale: 1.0, rot: 0.11, breath: 0.018, breathRate: 0.22, noise: 0.012, noiseRate: 0.55,
      ripple: 0.0, rippleK: 5, rippleSpeed: 1.2,
      glow: 0.60, core: 0.38, bright: 0.98,
      rings: 0.0, waveRate: 0.0, waveReach: 1.4, waveAlpha: 0.0, sparks: 0.0,
      listenW: 0, speakW: 0, fps: 30,
      deep: [22, 70, 190], mid: [40, 160, 255], hi: [165, 225, 255]
    },

    listening: {
      scale: 1.0, rot: 0.15, breath: 0.026, breathRate: 0.5, noise: 0.014, noiseRate: 0.9,
      ripple: 0.035, rippleK: 6, rippleSpeed: -3.4,
      glow: 0.78, core: 0.50, bright: 1.0,
      rings: 1.0, waveRate: 0.75, waveReach: 1.45, waveAlpha: 0.32, sparks: 0.0,
      listenW: 1, speakW: 0, fps: 60,
      deep: [20, 105, 255], mid: [0, 220, 255], hi: [215, 250, 255]
    },
    speaking: {
      scale: 1.12, rot: 0.30, breath: 0.018, breathRate: 0.9, noise: 0.028, noiseRate: 2.2,
      ripple: 0.045, rippleK: 4, rippleSpeed: 5.0,
      glow: 1.0, core: 0.95, bright: 1.15,
      rings: 0.35, waveRate: 1.5, waveReach: 1.75, waveAlpha: 0.6, sparks: 1.0,
      listenW: 0, speakW: 1, fps: 60,
      deep: [35, 95, 255], mid: [30, 232, 255], hi: [238, 252, 255]
    },

    thinking: {
      scale: 0.92, rot: 1.25, breath: 0.035, breathRate: 0.9, noise: 0.02, noiseRate: 1.6,
      ripple: 0.02, rippleK: 3, rippleSpeed: 2.0,
      glow: 0.72, core: 0.62, bright: 1.0,
      rings: 0.6, waveRate: 0.0, waveReach: 1.4, waveAlpha: 0.0, sparks: 0.0,
      listenW: 0, speakW: 0, fps: 60,
      deep: [70, 50, 200], mid: [140, 110, 255], hi: [225, 210, 255]
    }
  };

  var ALIASES = {
    normal: 'idle', tired: 'idle', sad: 'idle', confused: 'idle',
    sleeping: 'idle', error: 'idle',
    happy: 'speaking', surprised: 'speaking', recording: 'listening'
  };

  function resolveState(name) {
    if (name && STATES[name]) return name;
    return (name && ALIASES[name]) || 'idle';
  }

  function cloneParams(src) {
    var p = {};
    for (var i = 0; i < NUM_KEYS.length; i++) p[NUM_KEYS[i]] = src[NUM_KEYS[i]];
    for (var j = 0; j < COLOR_KEYS.length; j++) p[COLOR_KEYS[j]] = src[COLOR_KEYS[j]].slice();
    p.fps = src.fps;
    return p;
  }

  var QUALITY = {
    high:   { dpr: 1.5, particleMul: 1.0,  sparks: true,  maxFps: 60, budgetMs: 6 },
    medium: { dpr: 1.25, particleMul: 0.8, sparks: true,  maxFps: 60, budgetMs: 6 },
    low:    { dpr: 1.0, particleMul: 0.6,  sparks: false, maxFps: 30, budgetMs: 99 }
  };
  var QUALITY_ORDER = ['high', 'medium', 'low'];

  var reducedMotion = false;
  try { reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function makeCanvas(n) { var c = document.createElement('canvas'); c.width = n; c.height = n; return c; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function isLightTheme() {
    return !document.documentElement.classList.contains('dark') &&
           !(document.body && document.body.classList.contains('dark'));
  }
  // Tema claro: a esfera é um sol (amarelo/âmbar) sobre o céu azul. As cores da Beka (azul) só valem no escuro.
  var SOL = { deep: [188, 88, 0], mid: [245, 152, 0], hi: [255, 204, 28] };
  function lightTone(c, nome) { return SOL[nome] || c; }

  function paintDot(cv, col, whiteCore) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, whiteCore ? 'rgba(255,255,255,1)' : rgba(mix(col, [255, 255, 255], 0.45), 1));
    gr.addColorStop(0.22, rgba(col, 0.95));
    gr.addColorStop(0.5, rgba(col, 0.28));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }
  function paintHalo(cv, deep, mid) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, rgba(mid, 0.30));
    gr.addColorStop(0.32, rgba(mid, 0.16));
    gr.addColorStop(0.55, rgba(deep, 0.07));
    gr.addColorStop(1, rgba(deep, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }

  function paintBackdrop(cv, deep) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    var navy = [4 + deep[0] * 0.03, 8 + deep[1] * 0.04, 22 + deep[2] * 0.06];
    gr.addColorStop(0, rgba(navy, 0.94));
    gr.addColorStop(0.42, rgba(navy, 0.86));
    gr.addColorStop(0.62, rgba(navy, 0.5));
    gr.addColorStop(0.8, rgba(navy, 0.16));
    gr.addColorStop(1, rgba(navy, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }
  function paintCore(cv, mid, hi) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)');
    gr.addColorStop(0.12, rgba(hi, 0.55));
    gr.addColorStop(0.4, rgba(mid, 0.16));
    gr.addColorStop(1, rgba(mid, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }

  function paintBackdropLight(cv, mid) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    var tint = mix([255, 255, 255], mid, 0.3);   // sol: um disco quente atrás dos pontos
    gr.addColorStop(0, rgba(tint, 0.7));
    gr.addColorStop(0.45, rgba(tint, 0.5));
    gr.addColorStop(0.72, rgba(tint, 0.16));
    gr.addColorStop(1, rgba(tint, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }
  function paintHaloLight(cv, deep, mid) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, rgba(mid, 0.6));
    gr.addColorStop(0.32, rgba(mid, 0.34));
    gr.addColorStop(0.55, rgba(deep, 0.12));
    gr.addColorStop(1, rgba(deep, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }
  function paintCoreLight(cv, mid) {
    var n = cv.width, h = n / 2, g = cv.getContext('2d');
    g.clearRect(0, 0, n, n);
    var gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, rgba(mid, 1));
    gr.addColorStop(0.15, rgba(mid, 0.7));
    gr.addColorStop(0.45, rgba(mid, 0.06));
    gr.addColorStop(1, rgba(mid, 0));
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  }

  var instances = [];
  var rafId = 0, idleTimer = 0;
  var ro = null;
  var listenersOn = false;

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function tick(t) {
    rafId = 0;
    if (!instances.length || document.hidden) return;
    var anyVisible = false;
    for (var i = 0; i < instances.length; i++) {
      if (instances[i]._frame(t)) anyVisible = true;
    }
    if (anyVisible) rafId = requestAnimationFrame(tick);
    else idleTimer = setTimeout(function () { idleTimer = 0; ensureLoop(); }, 400);
  }
  function ensureLoop() {
    if (rafId || idleTimer || !instances.length || document.hidden) return;
    rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    if (idleTimer) clearTimeout(idleTimer);
    rafId = 0; idleTimer = 0;
  }
  function onVisibility() {
    if (document.hidden) { stopLoop(); return; }
    for (var i = 0; i < instances.length; i++) instances[i]._resume();
    ensureLoop();
  }
  function attachGlobal() {
    if (listenersOn) return;
    listenersOn = true;
    document.addEventListener('visibilitychange', onVisibility);
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var inst = entries[i].target.__becaOrb;
          if (inst) inst._resize();
        }
      });
    }
  }
  function detachGlobal() {
    if (!listenersOn) return;
    listenersOn = false;
    document.removeEventListener('visibilitychange', onVisibility);
    if (ro) { ro.disconnect(); ro = null; }
    stopLoop();
  }

  function Orb(container, opts) {
    opts = opts || {};
    this.size = opts.size || 130;
    this.speed = (opts.speed != null ? opts.speed : 1) * (reducedMotion ? 0.5 : 1);
    this.maxDpr = opts.pixelRatio != null ? opts.pixelRatio : 1.5;
    this.requestedCount = opts.particleCount || opts.particles || 400;
    this.quality = QUALITY[opts.quality] ? opts.quality : 'high';
    this.autoQuality = opts.autoQuality !== false;
    this.backdrop = opts.backdrop !== false;

    this.dotScale = opts.dotScale > 0 ? +opts.dotScale : 1;
    this.box = Math.round(this.size * 2.2);
    this.light = isLightTheme();

    var stage = document.createElement('div');
    stage.className = 'beca-orb-stage';
    stage.style.cssText = 'position:relative;margin:0 auto;width:' + this.box + 'px;height:' + this.box + 'px;';
    var canvas = document.createElement('canvas');
    canvas.className = 'beca-orb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    stage.appendChild(canvas);
    container.appendChild(stage);
    stage.__becaOrb = this;

    this.container = container;
    this.stage = stage;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cssW = 0; this.cssH = 0; this.dpr = 1;

    this.stateName = 'idle';
    this.target = STATES.idle;
    this.p = cloneParams(STATES.idle);
    this.transitionUntil = 0;

    this.audioTarget = 0; this.audio = 0; this.audioAt = -1e9;
    this.angle = Math.random() * TAU;
    this.time = 0;
    this.lastT = 0; this.lastDraw = 0;
    this.visible = true; this.visCheckAt = 0;
    this.waveAcc = 0; this.sparkAcc = 0;
    this.emaMs = 0; this.emaN = 0; this.perfCheckAt = 0;
    this.drawnFrames = 0;

    this.sprDeep = makeCanvas(24); this.sprMid = makeCanvas(24); this.sprHi = makeCanvas(32);
    this.sprHalo = makeCanvas(160); this.sprCore = makeCanvas(128);
    this.sprBack = makeCanvas(192);
    this.palKey = -1; this.palFrame = 0; this.ringColor = '#3cf';

    this.waves = []; for (var w = 0; w < 6; w++) this.waves.push({ on: false, u: 0, dur: 1.4 });
    this.sparks = []; for (var s = 0; s < 48; s++) this.sparks.push({ on: false, dx: 0, dy: 0, r: 0, v: 0, u: 0, dur: 1 });

    this._buildParticles();
    this._paintSprites(true);
    this._resize();

    attachGlobal();
    if (ro) ro.observe(stage);
    instances.push(this);
    ensureLoop();
  }

  Orb.prototype._buildParticles = function () {
    var q = QUALITY[this.quality];
    var n = Math.max(80, Math.round(this.requestedCount * q.particleMul));
    this.n = n;
    this.ux = new Float32Array(n); this.uy = new Float32Array(n); this.uz = new Float32Array(n);
    this.ph = new Float32Array(n); this.nf = new Float32Array(n);
    this.tw = new Float32Array(n); this.tph = new Float32Array(n);
    this.bs = new Float32Array(n); this.lum = new Float32Array(n);
    this.tier = new Uint8Array(n);
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {

      var y = 1 - ((i + 0.5) / n) * 2;
      var r = Math.sqrt(1 - y * y);
      var th = i * golden + (Math.random() - 0.5) * 0.25;
      var x = Math.cos(th) * r, z = Math.sin(th) * r;
      y += (Math.random() - 0.5) * 0.03;
      var len = Math.sqrt(x * x + y * y + z * z) || 1;
      this.ux[i] = x / len; this.uy[i] = y / len; this.uz[i] = z / len;
      this.ph[i] = Math.random() * TAU;
      this.nf[i] = 0.6 + Math.random() * 1.2;
      this.tw[i] = 0.5 + Math.random() * 2.2;
      this.tph[i] = Math.random() * TAU;
      var roll = Math.random();
      var tier = roll < 0.42 ? 0 : (roll < 0.86 ? 1 : 2);
      this.tier[i] = tier;
      this.bs[i] = tier === 2 ? 2.6 + Math.random() * 1.4 : 1.6 + Math.random() * 1.2;
      this.lum[i] = tier === 2 ? 1 : 0.55 + Math.random() * 0.45;
    }
  };

  Orb.prototype._paintSprites = function (force) {
    var p = this.p;
    var key = (p.deep[0] + p.deep[1] * 3 + p.deep[2] * 7 + p.mid[0] * 11 + p.mid[1] * 13 + p.mid[2] * 17 + p.hi[0] * 19 + p.hi[1] * 23 + p.hi[2] * 29) | 0;
    if (!force && Math.abs(key - this.palKey) < 40) return;
    this.palKey = key;
    if (this.light) {
      var deep = lightTone(p.deep, 'deep'), mid = lightTone(p.mid, 'mid'), hi = lightTone(p.hi, 'hi');
      paintDot(this.sprDeep, deep, false);
      paintDot(this.sprMid, mid, false);
      paintDot(this.sprHi, hi, false);
      paintHaloLight(this.sprHalo, deep, mid);
      paintCoreLight(this.sprCore, mid);
      paintBackdropLight(this.sprBack, mid);
      this.ringColor = rgba(mix(mid, deep, 0.3), 1);
      return;
    }
    paintDot(this.sprDeep, p.deep, false);
    paintDot(this.sprMid, p.mid, false);
    paintDot(this.sprHi, p.hi, true);
    paintHalo(this.sprHalo, p.deep, p.mid);
    paintCore(this.sprCore, p.mid, p.hi);
    paintBackdrop(this.sprBack, p.deep);
    this.ringColor = rgba(mix(p.mid, p.hi, 0.35), 1);
  };

  Orb.prototype._syncTheme = function () {
    var light = isLightTheme();
    if (light === this.light) return;
    this.light = light;
    this._paintSprites(true);
  };

  Orb.prototype._resize = function () {
    var w = this.stage.clientWidth || this.box, h = this.stage.clientHeight || this.box;
    var q = QUALITY[this.quality];
    var dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr, q.dpr);
    if (w === this.cssW && h === this.cssH && dpr === this.dpr) return;
    this.cssW = w; this.cssH = h; this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Orb.prototype._resume = function () { this.lastT = 0; this.lastDraw = 0; };

  Orb.prototype.setState = function (name, instant) {
    var key = resolveState(name);
    this.stateName = key;
    this.target = STATES[key];
    if (instant) { this.p = cloneParams(this.target); this._paintSprites(true); }
    else this.transitionUntil = now() + 900;
    ensureLoop();
  };

  Orb.prototype.setAudioLevel = function (v) {
    v = +v; if (!(v >= 0)) v = 0; if (v > 1) v = 1;
    this.audioTarget = v; this.audioAt = now();
  };

  Orb.prototype.setQuality = function (q) {
    if (!QUALITY[q] || q === this.quality) return;
    this.quality = q;
    this._buildParticles();
    this._resize();
  };

  Orb.prototype.stats = function () {
    return { state: this.stateName, quality: this.quality, particles: this.n,
      dpr: this.dpr, canvas: this.canvas.width + 'x' + this.canvas.height,
      avgFrameMs: +this.emaMs.toFixed(3), framesDrawn: this.drawnFrames, visible: this.visible };
  };

  Orb.prototype.destroy = function () {
    var idx = instances.indexOf(this);
    if (idx !== -1) instances.splice(idx, 1);
    if (ro) ro.unobserve(this.stage);
    this.stage.__becaOrb = null;
    if (this.stage.parentNode) this.stage.parentNode.removeChild(this.stage);
    this.canvas.width = this.canvas.height = 0;
    if (!instances.length) detachGlobal();
  };

  Orb.prototype._frame = function (t) {

    if (t - this.visCheckAt > 500) {
      this.visCheckAt = t;
      var vis = this.stage.getClientRects().length > 0 && this.cssW > 0;
      if (vis && !this.visible) this._resume();
      this.visible = vis;
      if (vis) this._resize();
      if (vis) this._syncTheme();
    }
    if (!this.visible) return false;

    var fps = Math.min(QUALITY[this.quality].maxFps,
      t < this.transitionUntil ? 60 : this.target.fps);
    if (reducedMotion) fps = Math.min(fps, 30);
    if (this.lastDraw && t - this.lastDraw < 1000 / fps - 2) return true;

    var dt = this.lastDraw ? (t - this.lastDraw) / 1000 : 1 / 60;
    if (dt > 0.1) dt = 0.1;
    this.lastDraw = t;

    var t0 = now();
    this._update(dt, t);
    this._draw();
    var ms = now() - t0;
    this.drawnFrames++;
    this.emaMs = this.emaN < 30 ? (this.emaMs * this.emaN + ms) / (++this.emaN) : this.emaMs * 0.95 + ms * 0.05;

    if (this.autoQuality && t - this.perfCheckAt > 3000) {
      this.perfCheckAt = t;
      var q = QUALITY[this.quality];
      if (this.emaN >= 30 && this.emaMs > q.budgetMs) {
        var next = QUALITY_ORDER[QUALITY_ORDER.indexOf(this.quality) + 1];
        if (next) {
          if (window.console) console.info('[BecaOrb] frame ' + this.emaMs.toFixed(1) + 'ms — qualidade → ' + next);
          this.setQuality(next); this.emaN = 0; this.emaMs = 0;
        }
      }
    }
    return true;
  };

  Orb.prototype._update = function (dt, t) {
    var p = this.p, tg = this.target;

    var k = 1 - Math.exp(-dt / 0.17);
    for (var i = 0; i < NUM_KEYS.length; i++) {
      var key = NUM_KEYS[i];
      p[key] += (tg[key] - p[key]) * k;
    }
    for (var j = 0; j < COLOR_KEYS.length; j++) {
      var a = p[COLOR_KEYS[j]], b = tg[COLOR_KEYS[j]];
      a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k;
    }
    if (++this.palFrame % 2 === 0) this._paintSprites(false);

    this.time += dt * this.speed;
    this.angle += p.rot * this.speed * dt;
    var tt = this.time;

    var ext = (now() - this.audioAt) < 400;
    var synth = p.speakW * (0.32 + 0.38 * Math.abs(Math.sin(tt * 5.3)) * (0.6 + 0.4 * Math.sin(tt * 1.7)))
              + p.listenW * (0.12 + 0.12 * Math.abs(Math.sin(tt * 3.1 + 1.2)));
    var target = ext ? this.audioTarget : synth;
    var rate = target > this.audio ? 0.05 : 0.22;
    this.audio += (target - this.audio) * (1 - Math.exp(-dt / rate));

    if (p.waveRate > 0.02) {
      this.waveAcc += dt * p.waveRate * (0.5 + this.audio);
      if (this.waveAcc >= 1) {
        this.waveAcc = 0;
        for (var w = 0; w < this.waves.length; w++) {
          if (!this.waves[w].on) {
            this.waves[w].on = true; this.waves[w].u = 0; this.waves[w].dur = 1.2 + p.speakW * 0.5;
            this.waves[w].inward = p.listenW > p.speakW;
            break;
          }
        }
      }
    }
    for (var w2 = 0; w2 < this.waves.length; w2++) {
      var wv = this.waves[w2];
      if (wv.on) { wv.u += dt / wv.dur; if (wv.u >= 1) wv.on = false; }
    }

    if (p.sparks > 0.03 && QUALITY[this.quality].sparks) {
      this.sparkAcc += dt * p.sparks * 34 * (0.4 + this.audio);
      while (this.sparkAcc >= 1) {
        this.sparkAcc -= 1;
        for (var s = 0; s < this.sparks.length; s++) {
          var sp = this.sparks[s];
          if (!sp.on) {
            var ang = Math.random() * TAU;
            sp.on = true; sp.dx = Math.cos(ang); sp.dy = Math.sin(ang);
            sp.r = 0.96; sp.v = 0.35 + Math.random() * 0.7; sp.u = 0; sp.dur = 0.6 + Math.random() * 0.6;
            break;
          }
        }
      }
    }
    for (var s2 = 0; s2 < this.sparks.length; s2++) {
      var sk = this.sparks[s2];
      if (sk.on) { sk.u += dt / sk.dur; sk.r += sk.v * dt; if (sk.u >= 1) sk.on = false; }
    }
  };

  Orb.prototype._draw = function () {
    var ctx = this.ctx, p = this.p, tt = this.time, au = this.audio;
    var W = this.cssW, H = this.cssH, cx = W / 2, cy = H / 2;
    var base = this.size / 2;
    var breathe = 1 + p.breath * Math.sin(tt * p.breathRate * TAU);

    var R = base * p.scale * breathe * (1 + au * (0.05 * p.speakW + 0.07 * p.listenW));

    ctx.clearRect(0, 0, W, H);
    if (this.backdrop) {
      var bsz = Math.min(W, base * 2 * 2.05);
      ctx.globalAlpha = 1;
      ctx.drawImage(this.sprBack, cx - bsz / 2, cy - bsz / 2, bsz, bsz);
    }
    ctx.globalCompositeOperation = this.light ? 'source-over' : 'lighter';

    var hs = R * 3.9;
    ctx.globalAlpha = Math.min(1, p.glow * (0.75 + 0.35 * au));
    ctx.drawImage(this.sprHalo, cx - hs / 2, cy - hs / 2, hs, hs);

    var cs = R * (1.5 + 0.35 * au * p.speakW);
    ctx.globalAlpha = Math.min(1, p.core * (0.65 + 0.5 * au));
    ctx.drawImage(this.sprCore, cx - cs / 2, cy - cs / 2, cs, cs);

    var ca = Math.cos(this.angle), sa = Math.sin(this.angle);
    var tilt = 0.38 + 0.08 * Math.sin(tt * 0.21);
    var cb = Math.cos(tilt), sb = Math.sin(tilt);
    var F = base * 3.4;
    var noise = p.noise * (1 + 2.5 * au * p.listenW), nRate = p.noiseRate * (1 + au * p.listenW),
        rip = p.ripple * (0.6 + au), rK = p.rippleK, rS = tt * p.rippleSpeed;
    var bright = p.bright * (0.9 + 0.25 * au);
    var sizeK = base / 170 * this.dotScale;
    var ux = this.ux, uy = this.uy, uz = this.uz, ph = this.ph, nf = this.nf, tw = this.tw, tph = this.tph,
        bs = this.bs, lum = this.lum, tier = this.tier;
    var spr0 = this.sprDeep, spr1 = this.sprMid, spr2 = this.sprHi;
    var n = this.n;
    for (var i = 0; i < n; i++) {
      var x = ux[i], y = uy[i], z = uz[i];

      var x1 = x * ca + z * sa;
      var z1 = z * ca - x * sa;
      var y2 = y * cb - z1 * sb;
      var z2 = y * sb + z1 * cb;
      var disp = 1 + noise * Math.sin(tt * nf[i] * nRate * 3 + ph[i]) + rip * Math.sin(y * rK - rS + ph[i] * 0.15);
      var pr = R * disp;
      var Z = z2 * pr;
      var persp = F / (F - Z);
      var sx = cx + x1 * pr * persp, sy = cy + y2 * pr * persp;
      var depth = (z2 + 1) * 0.5;
      var twk = 0.72 + 0.28 * Math.sin(tt * tw[i] + tph[i]);
      var a = (0.16 + 0.84 * depth * depth) * twk * lum[i] * bright;
      if (a < 0.03) continue;
      if (a > 1) a = 1;
      var d = bs[i] * sizeK * (0.6 + 0.6 * depth) * persp * 3.2;
      ctx.globalAlpha = a;
      var tr = tier[i];
      ctx.drawImage(tr === 0 ? spr0 : (tr === 1 ? spr1 : spr2), sx - d / 2, sy - d / 2, d, d);
    }

    if (p.rings > 0.02) {
      ctx.strokeStyle = this.ringColor;
      ctx.lineWidth = 1;
      for (var r = 0; r < 2; r++) {
        var rr = R * (1.17 + r * 0.13 + 0.015 * Math.sin(tt * 2.2 + r * 1.7) + au * (0.04 + 0.12 * p.listenW));
        ctx.globalAlpha = p.rings * (0.16 - r * 0.05) * (0.8 + 0.6 * au);
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke();

        var a0 = (r ? -1 : 1) * (tt * (0.6 + r * 0.25) + this.angle * 1.5) + r * 2.1;
        ctx.globalAlpha = p.rings * (0.5 - r * 0.15) * (0.7 + 0.6 * au);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, rr, a0, a0 + 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, rr, a0 + Math.PI, a0 + Math.PI + 0.45); ctx.stroke();
        ctx.lineWidth = 1;
      }
    }

    if (p.waveAlpha > 0.01) {
      ctx.strokeStyle = this.ringColor;
      for (var w = 0; w < this.waves.length; w++) {
        var wv = this.waves[w];
        if (!wv.on) continue;
        var u = wv.u, e = 1 - (1 - u) * (1 - u) * (1 - u);
        var wr, fade;
        if (wv.inward) { wr = R * (p.waveReach - (p.waveReach - 1.02) * e); fade = Math.sin(Math.PI * u) * 0.8; }
        else           { wr = R * (1.02 + (p.waveReach - 1.02) * e);        fade = (1 - u) * (1 - u); }
        ctx.globalAlpha = Math.min(1, p.waveAlpha * fade * (0.6 + 0.6 * au));
        ctx.lineWidth = 0.6 + 2.2 * (1 - u) * (0.5 + p.speakW * 0.5);
        ctx.beginPath(); ctx.arc(cx, cy, wr, 0, TAU); ctx.stroke();
      }
      ctx.lineWidth = 1;
    }

    if (p.sparks > 0.03) {
      var ss = 2.4 * sizeK * 3;
      for (var s = 0; s < this.sparks.length; s++) {
        var sp = this.sparks[s];
        if (!sp.on) continue;
        var srad = R * sp.r;
        ctx.globalAlpha = p.sparks * (1 - sp.u) * 0.9;
        ctx.drawImage(spr2, cx + sp.dx * srad - ss / 2, cy + sp.dy * srad - ss / 2, ss, ss);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  var byContainer = new Map();
  var globalState = 'idle';

  function handle(inst, container) {
    return {
      setState: function (s) { inst.setState(s); },
      setAudioLevel: function (v) { inst.setAudioLevel(v); },
      setQuality: function (q) { inst.setQuality(q); },
      setSection: function () {},
      stats: function () { return inst.stats(); },
      destroy: function () { unmount(container); },
      unmount: function () { unmount(container); }
    };
  }

  function mount(container, opts) {
    if (!container) return null;
    unmount(container);
    container.innerHTML = '';
    opts = opts || {};
    var inst = new Orb(container, opts);
    var initial = opts.state || opts.expression;
    inst.setState(initial ? initial : globalState, true);
    byContainer.set(container, inst);
    return handle(inst, container);
  }

  function unmount(container) {
    if (container) {
      var inst = byContainer.get(container);
      if (inst) { inst.destroy(); byContainer.delete(container); }
    } else {
      byContainer.forEach(function (i) { i.destroy(); });
      byContainer.clear();
    }
  }

  function setState(s) {
    globalState = resolveState(s);
    byContainer.forEach(function (i) { i.setState(s); });
  }

  function setAudioLevel(v) { byContainer.forEach(function (i) { i.setAudioLevel(v); }); }

  function defineState(name, params, baseName) {
    var base = STATES[baseName || 'idle'];
    var def = cloneParams(base); def.fps = base.fps;
    for (var k in params) {
      if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
      def[k] = Array.isArray(params[k]) ? params[k].slice() : params[k];
    }
    STATES[name] = def;
    delete ALIASES[name];
  }

  var api = {
    mount: mount,
    unmount: unmount,
    destroy: unmount,
    setState: setState,
    setAudioLevel: setAudioLevel,
    setSection: function () {},
    defineState: defineState,
    refreshTheme: function () { byContainer.forEach(function (i) { i._syncTheme(); }); },
    getState: function () { return globalState; },
    stats: function () {
      var out = [];
      byContainer.forEach(function (i) { out.push(i.stats()); });
      return { instances: out, loopActive: !!rafId, slowPing: !!idleTimer, hidden: document.hidden, listeners: listenersOn };
    },
    STATES: STATES
  };

  window.BecaOrb = api;
  window.BekaOrb = api;
  window.BekaRobot = api;
})();
