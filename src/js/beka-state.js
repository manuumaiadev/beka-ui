

var BekaState = (function () {
  function _load(key, fallback) {
    try {
      var raw = localStorage.getItem('bs_' + key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function _save(key, val) {
    try { localStorage.setItem('bs_' + key, JSON.stringify(val)); } catch (e) {}
  }

  function _initWeekly() {
    return {
      labels:     ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      hydration:  [1.2, 1.8, 1.5, 2.0, 1.3, 1.7, 0.9],
      workouts:   [1,   0,   1,   0,   1,   1,   1  ],
      focusHours: [2.5, 1.0, 2.0, 0.5, 1.5, 2.0, 1.0],
      health:     [0.8, 1.2, 0.9, 1.5, 1.1, 1.8, 1.3],

      scoresSaude:      [0.85, 0.70, 0.80, 0.90, 0.75, 0.88, 0.82],
      scoresTrabalho:   [0.70, 0.60, 0.75, 0.40, 0.65, 0.78, 0.72],
      scoresPessoal:    [0.60, 0.65, 0.70, 0.80, 0.72, 0.68, 0.65],
      scoresSocial:     [0.50, 0.55, 0.45, 0.70, 0.80, 0.52, 0.58],
      scoresFinanceiro: [0.65, 0.65, 0.65, 0.68, 0.65, 0.70, 0.70]
    };
  }

  var _state = {
    hydration:   _load('hydration',   { current: 900, goal: 2000 }),
    medications: _load('medications', []),
    weeklyData:  _load('weeklyData',  null) || _initWeekly(),
    sleep:       _load('sleep',       { hours: 7, quality: 0.75 }),
    projects:    _load('projects',    [
      {
        id: 'p1', titulo: 'Beka App', descricao: 'Desenvolvimento do assistente pessoal', cor: '#E74C3C',
        colunas: ['Issues', 'Programando', 'PR aberto', 'Na main'],
        cards: [
          { id: 'c1', titulo: 'Implementar Kanban',       descricao: '', coluna: 'Programando', prioridade: 'alta',  prazo: null },
          { id: 'c2', titulo: 'Testar navegação por scroll', descricao: '', coluna: 'Issues',      prioridade: 'média', prazo: null },
          { id: 'c3', titulo: 'Ajustar tipografia',       descricao: '', coluna: 'Na main',     prioridade: 'baixa', prazo: null }
        ]
      }
    ])
  };

  var _subs = {};

  function _notify(key, val) {
    (_subs[key] || []).forEach(function (fn) { try { fn(val); } catch (e) {} });
    (_subs['*']  || []).forEach(function (fn) { try { fn(key, val); } catch (e) {} });
  }

  return {
    get: function (key) { return key ? _state[key] : _state; },

    set: function (key, val, silent) {
      _state[key] = val;
      _save(key, val);
      if (!silent) _notify(key, val);
    },

    patch: function (key, partial) {
      var merged = Object.assign({}, _state[key] || {}, partial);
      this.set(key, merged);
    },

    on: function (key, fn) {
      _subs[key] = _subs[key] || [];
      _subs[key].push(fn);
      return fn;
    },

    off: function (key, fn) {
      if (!_subs[key]) return;
      _subs[key] = _subs[key].filter(function (f) { return f !== fn; });
    },

    emit: function (event, data) {
      (_subs[event] || []).forEach(function (fn) { try { fn(data); } catch (e) {} });
    }
  };
})();
