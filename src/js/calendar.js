

var activeAlm    = null;
var gcalEvents   = [];
var snoozeTimers = {};
var cobrancaCnt  = {};

async function syncGoogleCalendar() {
  try {
    if (typeof googleConectado !== 'function' || !googleConectado()) return;

    gcalEvents = await gcalListEventsTodas(30, null, true);

    if (typeof agendaGoogleMudou === 'function') agendaGoogleMudou();

    if (!window._gcalHolidayNotified && !window._boasVindasHoliday) {
      var _n = new Date();
      var _todayIso = _n.getFullYear() + '-' + String(_n.getMonth()+1).padStart(2,'0') + '-' + String(_n.getDate()).padStart(2,'0');
      for (var _gi = 0; _gi < gcalEvents.length; _gi++) {
        var _ge = gcalEvents[_gi];
        if (_ge.start && _ge.start.date && !_ge.start.dateTime && _ge.start.date.slice(0,10) === _todayIso && _ge.summary) {
          window._gcalHolidayNotified = true;
          var _em = (typeof _gcalHolidayEmoji === 'function') ? _gcalHolidayEmoji(_ge.summary) : '📅';
          var _hMsg = 'Ah, e hoje é ' + _ge.summary + ' ' + _em + '! Tem algo especial planejado para hoje?';
          (function(m) { setTimeout(function() { if (typeof addMsg === 'function') addMsg(m, 'assistant'); }, 1500); })(_hMsg);
          break;
        }
      }
    }
  } catch(e) {
    console.warn('Sync Google Calendar:', e);
  }
}

function _bekaDateToISO(datePt) {
  if (!datePt) return bekaHojeISO();
  var s = (datePt + '').trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    var p = s.split('/');
    return p[2] + '-' + p[1].padStart(2,'0') + '-' + p[0].padStart(2,'0');
  }
  return bekaHojeISO();
}

async function agendaCriarEvento(d, opts) {
  opts = opts || {};
  var dataBr = d.data.split('-').reverse().join('/');
  if (typeof googleConectado === 'function' && googleConectado()) {
    try {
      await execAction({ acao: 'criar_evento', titulo: d.titulo, data: dataBr, hora: d.hora || null,
        duracao: d.duracao || 60, descricao: d.descricao || null, conta: d.conta || '' }, { lancarErro: true });
      return { onde: 'google', conta: d.conta || (googleContaPadrao() || {}).id || '' };
    } catch (e) {
      if (!opts.salvarLocalSeFalhar) throw e;
      var r = _agendaSalvarLocal(d);
      r.aviso = 'Não consegui falar com o Google Agenda, então o evento ficou salvo só no app.';
      r.erro = e;
      return r;
    }
  }
  var r2 = _agendaSalvarLocal(d);
  r2.aviso = 'Google não conectado: o evento ficou salvo só no app.';
  return r2;
}
function _agendaSalvarLocal(d) {
  var fim = d.fim || '';
  if (!fim && d.hora && d.duracao) {
    var p = d.hora.split(':'), m = (+p[0]) * 60 + (+p[1]) + (+d.duracao);
    if (m < 1440) fim = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  var ev = { id: Date.now(), titulo: d.titulo, data: d.data, hora: d.hora || '', inicio: d.hora || '', fim: fim, descricao: d.descricao || '' };
  events.push(ev);
  saveData();
  return { onde: 'app', ev: ev };
}

async function execAction(p, opts) {
  opts = opts || {};
  var id = Date.now();

  try {
    if (p.acao === 'criar_evento') {

      var criado = await gcalCreateEvent(p.titulo, p.data, p.hora, p.duracao, p.descricao, p.conta || '');
      events.push({
        id: id, tipo: 'evento', titulo: p.titulo,
        data: p.data, hora: p.hora, descricao: p.descricao,
        duracao: p.duracao, datetime: parseDT(p.data, p.hora),
        conta: (criado && criado._conta) || p.conta || '',
        done: false, createdAt: new Date().toISOString()
      });
      saveData(); updateBadges();
      var contaEv = typeof googleContaPorId === 'function' ? googleContaPorId((criado && criado._conta) || p.conta) : null;
      showToast(contaEv && googleContas().length > 1 ? 'Evento criado na agenda ' + contaEv.apelido + '!' : 'Evento criado no Google Calendar!', 'success');

      syncGoogleCalendar();

    } else if (p.acao === 'criar_tarefa') {
      if (!(opts.semLoginGoogle && !googleConectado())) {
        try { await gtasksCreate(p.titulo, p.descricao, p.data); } catch(e) { console.warn('Google Tasks:', e); }
      }
      var lembrete = {
        id: id, tipo: 'lembrete', titulo: p.titulo,
        data: p.data, hora: p.hora, descricao: p.descricao,

        datetime: (p.hora || p.repeticao) ? parseDT(p.data, p.hora) : null,
        done: false, alarmFired: false,
        createdAt: new Date().toISOString()
      };
      if (p.repeticao)  lembrete.repeticao  = p.repeticao;
      if (p.categoria)  lembrete.categoria  = p.categoria;
      if (p.fixo)       lembrete.fixo       = true;
      reminders.push(lembrete);
      saveData(); updateBadges();
      showToast('Tarefa criada!', 'success');

    } else if (p.acao === 'cancelar_evento') {
      var removed = await gcalDeleteEvent(p.titulo, p.data, p.conta || '');
      var isoDel = p.data ? _bekaDateToISO(p.data) : '';
      events = events.filter(function(e) {
        if (e.titulo.toLowerCase().indexOf(p.titulo.toLowerCase()) === -1) return true;
        return isoDel && _bekaDateToISO(e.data || e.date) !== isoDel;
      });
      saveData(); updateBadges();
      showToast('Evento "' + removed + '" removido!', 'success');

      syncGoogleCalendar();

    } else if (p.acao === 'consultar_agenda') {
      var items = await gcalListEventsTodas(7);
      if (!items.length) {
        addMsg('Você não tem nada agendado nos próximos 7 dias!', 'assistant');
        speak('Você não tem nada agendado nos próximos 7 dias!');
        return;
      }
      var lista = items.map(function(e) {
        var quando = e.start.dateTime
          ? new Date(e.start.dateTime).toLocaleString('pt-BR', {
              day:'2-digit', month:'2-digit',
              hour:'2-digit', minute:'2-digit'
            })
          : new Date(e.start.date).toLocaleDateString('pt-BR');
        return quando + ' — ' + e.summary;
      }).join('\n');
      addMsg('Sua agenda dos próximos 7 dias:\n' + lista, 'assistant');
      speak('Você tem ' + items.length + ' evento' + (items.length > 1 ? 's' : '') + ' nos próximos 7 dias.');
      return;

    } else if (p.acao === 'tocar_musica') {
      if (typeof SpotifyPlayer !== 'undefined') {
        SpotifyPlayer.play(p.titulo || '', p.tipo || 'musica');
      } else {
        showToast('Spotify não disponível.', 'error');
      }

    } else if (p.acao === 'controlar_musica') {
      if (typeof SpotifyPlayer !== 'undefined') {
        SpotifyPlayer.control(p.comando || p.titulo || '', p.valor);
      } else {
        showToast('Spotify não disponível.', 'error');
      }

    } else if (p.acao === 'registrar_despesa' || p.acao === 'registrar_receita') {
      if (typeof transacoes !== 'undefined') {
        var tipo = p.acao === 'registrar_receita' ? 'receita' : 'despesa';
        var nextId = transacoes.length ? Math.max.apply(null, transacoes.map(function(t){ return t.id; })) + 1 : 1;
        transacoes.push({
          id: nextId, tipo: tipo,
          titulo: p.titulo, valor: parseFloat(p.valor) || 0,
          categoria: p.categoria || '', data: p.data || ''
        });
        saveFin();
        showToast((tipo === 'receita' ? 'Receita' : 'Despesa') + ' registrada!', 'success');
      }

    } else if (p.acao === 'registrar_treino') {
      if (typeof _loadJson === 'function' && typeof _saveJson === 'function') {
        var dateStr = _bekaDateToISO(p.data);
        var hist = _loadJson('treino_hist', []);
        var idx  = hist.findIndex(function(h) { return h.date === dateStr; });
        var grupos = (p.grupos && p.grupos.length) ? p.grupos : [];
        if (idx !== -1) {
          if (grupos.length) hist[idx].tags = grupos;
          if (p.intensidade) hist[idx].intensidade = p.intensidade;
          if (p.nota)        hist[idx].nota = p.nota;
        } else {
          hist.push({ date: dateStr, tags: grupos, intensidade: p.intensidade || 0, nota: p.nota || '' });
        }
        _saveJson('treino_hist', hist);
        showToast('Treino registrado em ' + (p.data || 'hoje') + '!', 'success');
        if (typeof renderSaude          === 'function') renderSaude();
        if (typeof _renderSaudeLeft     === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));
        if (typeof _renderSaudeRight    === 'function') _renderSaudeRight(document.getElementById('spRightBody'));
      }

    } else if (p.acao === 'registrar_hidratacao') {
      if (typeof _loadJson === 'function' && typeof _saveJson === 'function') {
        var dateStr = _bekaDateToISO(p.data);
        var todayStr = bekaHojeISO();
        var ml = parseInt(p.ml) || 0;
        if (dateStr === todayStr) {

          var hNow = (typeof BekaState !== 'undefined' ? BekaState.get('hydration') : null) || { current: 0, goal: 2000 };
          var newAmt = Math.max(0, hNow.current + ml);
          if (typeof BekaState !== 'undefined') BekaState.set('hydration', { current: newAmt, goal: hNow.goal });
          var hHist = _loadJson('hydration_hist', []);
          var hi = hHist.findIndex(function(h) { return h.date === dateStr; });
          if (hi !== -1) hHist[hi].amount = newAmt; else hHist.push({ date: dateStr, amount: newAmt, goal: hNow.goal });
          _saveJson('hydration_hist', hHist);
          var hHist2 = _loadJson('hidrat_hist', []);
          var hi2 = hHist2.findIndex(function(h) { return h.date === dateStr; });
          if (hi2 !== -1) hHist2[hi2].ml = newAmt; else hHist2.push({ date: dateStr, ml: newAmt });
          _saveJson('hidrat_hist', hHist2);
          showToast('Hidratação atualizada: ' + newAmt + 'ml!', 'success');
        } else {

          var hHist = _loadJson('hydration_hist', []);
          var hi = hHist.findIndex(function(h) { return h.date === dateStr; });
          var goal = (typeof BekaState !== 'undefined' ? (BekaState.get('hydration') || {}).goal : null) || 2000;
          if (hi !== -1) hHist[hi].amount = ml; else hHist.push({ date: dateStr, amount: ml, goal: goal });
          _saveJson('hydration_hist', hHist);
          var hHist2 = _loadJson('hidrat_hist', []);
          var hi2 = hHist2.findIndex(function(h) { return h.date === dateStr; });
          if (hi2 !== -1) hHist2[hi2].ml = ml; else hHist2.push({ date: dateStr, ml: ml });
          _saveJson('hidrat_hist', hHist2);
          showToast('Hidratação de ' + (p.data || 'ontem') + ': ' + ml + 'ml registrados!', 'success');
        }
        if (typeof _renderSaudeLeft === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));

      }

    } else if (p.acao === 'registrar_peso') {
      if (typeof _loadJson === 'function' && typeof _saveJson === 'function') {
        var dateStr = _bekaDateToISO(p.data);
        var hist = _loadJson('peso_hist', []);
        var idx  = hist.findIndex(function(h) { return h.date === dateStr; });
        var entry = { date: dateStr };
        if (p.peso)   entry.peso   = parseFloat(p.peso);
        if (p.altura) entry.altura = parseFloat(p.altura);
        if (idx !== -1) hist[idx] = Object.assign({}, hist[idx], entry);
        else            hist.push(entry);
        hist.sort(function(a, b) { return a.date < b.date ? -1 : 1; });
        _saveJson('peso_hist', hist);
        showToast('Peso ' + (p.peso || '') + 'kg registrado em ' + (p.data || 'hoje') + '!', 'success');
        if (typeof _renderSaudeLeft  === 'function') _renderSaudeLeft(document.getElementById('spLeftBody'));
        if (typeof _renderSaudeRight === 'function') _renderSaudeRight(document.getElementById('spRightBody'));
      }
    }

  } catch(err) {
    console.error(err);
    if (opts.lancarErro) { renderAll(); throw err; }
    showToast('Erro: ' + err.message, 'error');
    addMsg('Ops, tive um problema: ' + err.message, 'assistant');
    renderAll();
    return false;
  }

  renderAll();
  return true;
}

function checkSchAlarms(now) {
  var changed = false;
  reminders.forEach(function(r) {
    if (r.done || !r.datetime) return;

    if (r.repeticao) {

      var last = r.lastFired ? new Date(r.lastFired) : new Date(r.datetime);
      var msInterval = r.repeticao * 3600000;
      if (!r.lastFired && new Date(r.datetime) > now) return;
      if (now - last >= msInterval) {
        r.lastFired = now.toISOString();
        changed = true;
        triggerAlarm('🔔', r.titulo, r.descricao || ('Repete a cada ' + r.repeticao + 'h'));
      }
    } else {
      if (new Date(r.datetime) <= now) {
        if (!r.alarmFired) {
          r.alarmFired = true;
          changed = true;
          triggerAlarm('🔔', r.titulo, r.descricao || '');
        }

        if (r.categoria !== 'urgente' && !isDiario(r)) {
          r.categoria = 'urgente';
          r.urgente = true;
          changed = true;
        }
      }
    }
  });
  if (changed) { saveData(); renderAll(); }
}

function triggerAlarm(ico, title, sub, isRotina, rotinaId) {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var saida = (typeof BekaSaidaSom !== 'undefined' && BekaSaidaSom.saidaDe(ctx)) || ctx.destination;
    [0, 250, 500].forEach(function(d) {
      setTimeout(function() {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(saida);
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.25, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        o.start(); o.stop(ctx.currentTime + 0.35);
      }, d);
    });
  } catch(e) {}

  document.getElementById('almIco').textContent = ico;
  document.getElementById('almTitle').textContent = title;
  document.getElementById('almSub').textContent = sub;
  document.getElementById('almOv').classList.add('show');
  activeAlm = {
    title: title,
    isRotina: isRotina || false,
    rotinaId: rotinaId || null
  };
  speak(title + (sub ? '. ' + sub : ''));
}

function dismissAlarm() {
  document.getElementById('almOv').classList.remove('show');

  if (activeAlm) {
    if (activeAlm.isRotina && activeAlm.rotinaId) {

      registrarRotina(activeAlm.rotinaId);
    } else if (!activeAlm.isRotina) {

      var r = reminders.find(function(x) {
        return x.titulo === activeAlm.title && x.alarmFired && !x.done;
      });
      if (r) {

        if (typeof agendaDefinirTarefa === 'function') agendaDefinirTarefa(r, true);
        else { r.done = true; saveData(); }
        renderAll(); updateBadges();
      }
    }
  }
  activeAlm = null;
}

function snoozeAlarm(minutes) {
  var almData = activeAlm;
  var ico   = document.getElementById('almIco').textContent;
  var title = document.getElementById('almTitle').textContent;
  var sub   = document.getElementById('almSub').textContent;

  document.getElementById('almOv').classList.remove('show');
  activeAlm = null;

  showToast('Lembrete adiado por ' + minutes + (minutes === 1 ? ' minuto' : ' minutos'));

  setTimeout(function() {
    triggerAlarm(ico, title, sub, almData && almData.isRotina, almData && almData.rotinaId);
  }, minutes * 60 * 1000);
}

function isDiario(r) {
  return r.categoria === 'diario' || r.categoria === 'diário' || !!r.repeticao;
}

function renderAll() {
  if (typeof agendaRedesenhar === 'function') agendaRedesenhar();
}

function updateBadges() {
  var ec = events.filter(function(e) { return !e.done; }).length;
  var rc = reminders.filter(function(r) { return !r.done; }).length;
  var eb = document.getElementById('evBg');
  var rb = document.getElementById('rmBg');
  if (eb) { eb.style.display = ec ? 'inline-block' : 'none'; eb.textContent = ec; }
  if (rb) { rb.style.display = rc ? 'inline-block' : 'none'; rb.textContent = rc; }
}

function parseDT(d, t) {
  if (!d) return null;
  try {
    var p = d.split('/');
    var q = (t || '00:00').split(':');
    return new Date(+p[2], +p[1] - 1, +p[0], +q[0], +q[1]).toISOString();
  } catch(e) { return null; }
}

