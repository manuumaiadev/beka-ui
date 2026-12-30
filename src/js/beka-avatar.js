

var BekaAvatar = (function () {
  var _instances = [];
  var _rafId = null;
  var _glowColor = null;

  function _startLoop() {
    if (_rafId) return;
    function tick() {
      _instances = _instances.filter(function (inst) {
        return inst.canvas.isConnected;
      });
      if (_instances.length === 0) {
        _rafId = null;
        return;
      }
      _instances.forEach(function (inst) {
        inst.rot += inst.speed;
        _drawCrystal(inst.canvas, inst.size, inst.rot);
      });
      _rafId = requestAnimationFrame(tick);
    }
    _rafId = requestAnimationFrame(tick);
  }

  function _drawCrystal(canvas, size, rot) {
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2;
    var cy = size / 2;
    var isSmall = size < 50;
    var blobA = isSmall ? 0.13 : 0.19;

    var bands = [
      { phase: 0,    hue: 280 },
      { phase: 1.26, hue: 200 },
      { phase: 2.51, hue: 155 },
      { phase: 3.77, hue: 42  },
      { phase: 5.03, hue: 330 },
    ];
    for (var bi = 0; bi < bands.length; bi++) {
      var b = bands[bi];
      var angle = rot * 0.8 + b.phase;
      var dist  = size * 0.17;
      var bx    = cx + Math.cos(angle) * dist;
      var by    = cy + Math.sin(angle) * dist;
      var br    = size * 0.27;
      var hue   = (b.hue + rot * 18) % 360;
      var g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0,   'hsla(' + hue + ',82%,74%,' + blobA + ')');
      g.addColorStop(0.5, 'hsla(' + ((hue + 45) % 360) + ',72%,64%,' + (blobA * 0.42) + ')');
      g.addColorStop(1,   'transparent');
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }

    if (!isSmall) {
      var sparks = [
        { p: 0.8,  r: 0.052, d: 0.22 },
        { p: 2.3,  r: 0.037, d: 0.18 },
        { p: 4.1,  r: 0.046, d: 0.25 },
        { p: 5.5,  r: 0.030, d: 0.14 },
      ];
      for (var si = 0; si < sparks.length; si++) {
        var sp = sparks[si];
        var sa = rot * 1.6 + sp.p;
        var sd = size * sp.d;
        var sx = cx + Math.cos(sa) * sd;
        var sy = cy + Math.sin(sa) * sd;
        var sr = size * sp.r;
        var sh = (si * 90 + rot * 28) % 360;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
        sg.addColorStop(0,   'hsla(' + sh + ',100%,97%,0.52)');
        sg.addColorStop(0.4, 'hsla(' + sh + ',88%,82%,0.15)');
        sg.addColorStop(1,   'transparent');
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = sg;
        ctx.fill();
      }
    }
  }

  function _speed(state) {
    if (state === 'speaking')  return 0.016;
    if (state === 'listening') return 0.008;
    return 0.003;
  }

  function create(size, state) {
    size  = size  || 36;
    state = state || 'idle';

    var wrap = document.createElement('div');
    wrap.className = 'beka-avatar beka-avatar--' + state;
    wrap.style.width  = size + 'px';
    wrap.style.height = size + 'px';

    var halo = document.createElement('div');
    halo.className = 'beka-halo';

    var accent = document.createElement('div');
    accent.className = 'beka-halo-accent';
    if (_glowColor) {
      accent.style.background =
        'radial-gradient(circle, ' + _glowColor + ' 0%, transparent 70%)';
    }

    var sphere = document.createElement('div');
    sphere.className = 'beka-sphere';

    var canvas = document.createElement('canvas');
    canvas.width  = size;
    canvas.height = size;
    canvas.className = 'beka-canvas';
    sphere.appendChild(canvas);

    var refl = document.createElement('div');
    refl.className = 'beka-reflection';
    sphere.appendChild(refl);

    wrap.appendChild(halo);
    wrap.appendChild(accent);
    wrap.appendChild(sphere);

    var inst = {
      canvas: canvas,
      size:   size,
      rot:    Math.random() * Math.PI * 2,
      speed:  _speed(state)
    };
    wrap._bekaInst = inst;
    _instances.push(inst);
    _startLoop();

    return wrap;
  }

  function setState(el, state) {
    if (!el || !el.classList) return;
    el.classList.remove(
      'beka-avatar--idle',
      'beka-avatar--speaking',
      'beka-avatar--listening'
    );
    el.classList.add('beka-avatar--' + state);
    if (el._bekaInst) el._bekaInst.speed = _speed(state);
  }

  function setGlow(hexColor) {

    var r = parseInt(hexColor.slice(1, 3), 16);
    var g = parseInt(hexColor.slice(3, 5), 16);
    var b = parseInt(hexColor.slice(5, 7), 16);
    _glowColor = 'rgba(' + r + ',' + g + ',' + b + ',0.55)';

    var bg = 'radial-gradient(circle, ' + _glowColor + ' 0%, transparent 70%)';
    document.querySelectorAll('.beka-halo-accent').forEach(function (el) {
      el.style.background = bg;
    });
  }

  return {
    create:   create,
    setState: setState,
    setGlow:  setGlow
  };
})();
