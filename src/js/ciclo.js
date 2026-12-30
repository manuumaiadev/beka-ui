

(function (raiz) {
  function dia0(iso) { var p = String(iso).split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function hojeISOLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function cicloCalcular(md, hojeISO) {
    if (!md || !md.last) return null;
    var ciclo = +md.ciclo || 28, dur = +md.dur || 5;
    var diff = Math.round((dia0(hojeISO || hojeISOLocal()) - dia0(md.last)) / 86400000);
    if (isNaN(diff) || diff < 0) return null;

    var ov = ciclo - 14, atraso = 0, estimado = false, dia, faltam;
    if (diff < ciclo)           { dia = diff + 1; faltam = ciclo - diff; }
    else if (diff < ciclo + 10) { dia = diff + 1; faltam = 0; atraso = diff - ciclo + 1; }
    else                        { dia = (diff % ciclo) + 1; faltam = ciclo - (diff % ciclo); estimado = true; }
    var fase, sub, cor, tipo;
    if (atraso)                { tipo = 'atraso';       fase = 'Período atrasado'; sub = atraso + ' dia' + (atraso > 1 ? 's' : '') + ' além do ciclo'; cor = '#e05b8a'; }
    else if (dia <= dur)       { tipo = 'menstruacao';  fase = 'Menstruação';      sub = 'dia ' + dia + ' de ' + dur; cor = '#e05b8a'; }
    else if (dia === ov)       { tipo = 'ovulacao';     fase = 'Ovulação';         sub = 'dia da ovulação';           cor = '#f59e0b'; }
    else if (dia >= ov - 3 && dia <= ov + 1) { tipo = 'fertil'; fase = 'Período fértil'; sub = 'alta fertilidade';   cor = '#18c98a'; }
    else if (dia < ov)         { tipo = 'folicular';    fase = 'Fase folicular';   sub = 'preparando ovulação';       cor = '#1ca8ff'; }
    else                       { tipo = 'lutea';        fase = 'Fase lútea';       sub = 'pré-menstrual';             cor = '#a855f7'; }
    if (estimado) sub += ' · estimativa (último registro há ' + diff + ' dias)';
    return { last: md.last, ciclo: ciclo, dur: dur, dia: dia, faltam: faltam, ov: ov, fase: fase, tipo: tipo, sub: sub, cor: cor,
             atraso: atraso, estimado: estimado, diff: diff };
  }

  function cicloTipoDoDia(d, ciclo, dur) {
    var ov = ciclo - 14;
    if (d <= dur) return 'menstruacao';
    if (d === ov) return 'ovulacao';
    if (d >= ov - 3 && d <= ov + 1) return 'fertil';
    return d < ov ? 'folicular' : 'lutea';
  }
  raiz.cicloCalcular = cicloCalcular;
  raiz.cicloTipoDoDia = cicloTipoDoDia;
})(typeof window !== 'undefined' ? window : globalThis);
