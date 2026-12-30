

(function () {
  'use strict';
  document.addEventListener('securitypolicyviolation', function (e) {
    var onde = e.sourceFile ? ' em ' + e.sourceFile + (e.lineNumber ? ':' + e.lineNumber : '') : '';
    var oque = e.blockedURI || 'inline';
    console.error('[CSP] bloqueado (' + e.effectiveDirective + '): ' + oque + onde +
      (e.sample ? ' — trecho: ' + e.sample : ''));
  }, true);
})();
