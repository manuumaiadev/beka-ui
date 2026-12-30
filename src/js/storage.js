

function bekaDataISO(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function bekaHojeISO() { return bekaDataISO(new Date()); }

var events   = JSON.parse(localStorage.getItem('ap_ev')  || '[]');
var reminders = JSON.parse(localStorage.getItem('ap_rem') || '[]');
var routines  = JSON.parse(localStorage.getItem('ap_rt')  || JSON.stringify({
  water: { on: false, ms: 30 * 60 * 1000, last: 0 },
  break: { on: false, ms: 60 * 60 * 1000, last: 0 },
  med:   { on: false, times: [] }
}));

function saveData() {
  localStorage.setItem('ap_ev',  JSON.stringify(events));
  localStorage.setItem('ap_rem', JSON.stringify(reminders));
  localStorage.setItem('ap_rt',  JSON.stringify(routines));
}

function getKey() {
  return (typeof bekaChaveConfigurada === 'function' && bekaChaveConfigurada('claude')) ? 'configurada' : '';
}

function getGnewsKey() {
  return (typeof bekaChaveConfigurada === 'function' && bekaChaveConfigurada('gnews')) ? 'configurada' : '';
}

function getUserName() {
  return localStorage.getItem('ap_nome') || 'você';
}

function getUserCity() {
  return localStorage.getItem('ap_cidade') || '';
}
