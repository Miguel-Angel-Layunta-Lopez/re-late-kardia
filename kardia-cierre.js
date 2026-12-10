/* ============================================================================
 KARDIA · CIERRE Y AUDITORIA  ·  v1.0
 ----------------------------------------------------------------------------
 Este archivo se enlaza desde index.html con:
   <script src="kardia-cierre.js" defer></script>

 Hace tres cosas y ninguna toca tus datos:
   1) Arregla el boton rojo "Necesito ayuda urgente" de la pantalla de Inicio,
      que no tenia ninguna accion asociada.
   2) Anade KardiaPrivacidad.registrarSalida, que kardia-informe.js llama pero
      kardia-privacidad.js v1.4 no define.
   3) Audita la app en ejecucion: KardiaCierre.texto() devuelve un parte
      OK / FALLO que sirve para el Manual Tecnico-Sanitario.

 La API visible es window.KardiaCierre.
 ============================================================================ */
(function (w, d) {
'use strict';

var VERSION = '1.0';
var CLAVE_DATOS = 'relate_kardia_v2';
var CLAVE_CFG = 'rk_clinica_v1';
var MEDIDAS = ['sistolica', 'diastolica', 'pulso', 'peso', 'cintura', 'glucemia', 'colTotal', 'colLDL'];
var PREF = ['kardia', 'kardiaPlus', 'relate', 're-late', 're_late', 'late', 'kpv_', 'kpr_', 'kco_'];
var parte = [];

/* ------------------------------------------------------------- utilidades */
function g(id) { try { return d.getElementById(id); } catch (e) { return null; } }
function ls(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
function pj(k) {
  var v = ls(k);
  if (!v) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}
function t(v) { return String(v == null ? '' : v); }
function ap(cat, item, est, det) { parte.push({ cat: cat, item: item, estado: est, det: t(det) }); }
function ok(cat, item, cond, det) { ap(cat, item, cond ? 'OK' : 'FALLO', det); return !!cond; }

/* =============================================== 1 · boton SOS de Inicio */
function cablear() {
  var b = g('btnSosRapido');
  if (!b) { ap('SOS', 'Boton rojo de Inicio', 'AUSENTE', 'no existe #btnSosRapido'); return false; }
  if (b.getAttribute('data-kc') !== '1') {
    b.setAttribute('data-kc', '1');
    b.addEventListener('click', function () {
      try {
        if (typeof w.irAVista === 'function') { w.irAVista('sos'); return; }
        var v = g('vista-sos');
        if (v) {
          var todas = d.querySelectorAll('.vista');
          for (var i = 0; i < todas.length; i++) { todas[i].classList.remove('activo'); }
          v.classList.add('activo');
          w.scrollTo(0, 0);
        }
      } catch (e) { /* un boton de urgencia no debe lanzar errores */ }
    });
  }
  ap('SOS', 'Boton rojo de Inicio', 'CABLEADO', 'lleva a la pantalla SOS');
  return true;
}

/* ============================================= 2 · registrarSalida (shim) */
function parche() {
  var P = w.KardiaPrivacidad;
  if (!P) { ap('Privacidad', 'KardiaPrivacidad cargado', 'FALLO', 'no existe window.KardiaPrivacidad'); return; }
  if (typeof P.registrarSalida !== 'function') {
    P.registrarSalida = function (id, det) {
      try {
        P.registrar({
          id: 'salida-' + t(id),
          etiqueta: 'Salida de datos: ' + t(id),
          activa: function () { return true; },
          detalle: function () { return t(det); },
          inactiva: '',
          ir: 'consulta'
        });
      } catch (e) { }
    };
    ap('Privacidad', 'registrarSalida()', 'ANADIDO', 'faltaba en kardia-privacidad v1.4');
  } else {
    ap('Privacidad', 'registrarSalida()', 'OK', 'nativo');
  }
  try {
    var u = w.KardiaInforme && w.KardiaInforme.estado ? w.KardiaInforme.estado().ultimo : null;
    if (u && u.nombre) { P.registrarSalida('informe', '1 documento · ' + u.bytes + ' B · ' + u.nombre); }
  } catch (e) { }
}

/* ================================================== 3 · auditoria: modulos */
function modulos() {
  var L = [
    ['KardiaDatos', 'kardia-datos'],
    ['KardiaPrivacidad', 'kardia-privacidad'],
    ['KardiaAvisos', 'kardia-avisos'],
    ['KardiaPlus', 'kardia-plus'],
    ['KardiaOrden', 'kardia-orden'],
    ['KardiaCopia', 'kardia-copia'],
    ['KardiaInforme', 'kardia-informe'],
    ['KardiaClinica', 'kardia-clinica (panel ⚕️)'],
    ['KardiaConsulta', 'kardia-consulta'],
    ['KardiaObjetivos', 'kardia-objetivos']
  ];
  for (var i = 0; i < L.length; i++) {
    var m = w[L[i][0]];
    ap('Modulos', L[i][1], m && m.version ? 'OK' : 'REVISAR', m && m.version ? 'v' + m.version : 'sin objeto global');
  }
}

/* ====================================================== 3 · auditoria: UI */
function ui() {
  ok('UI', 'Pantalla SOS', !!g('vista-sos'), '');
  ok('UI', 'Boton llamar al 112', !!g('btn112'), '');
  ok('UI', 'Boton de ubicacion GPS', !!g('btnUbicacion'), '');
  ok('UI', 'Chip de privacidad', !!g('kpvChip'), t((g('kpvChip') || {}).textContent));
  ok('UI', 'Tarjeta de copias', !!g('kcoTarjeta'), '');
  ok('UI', 'Seccion Consulta', !!g('vista-consulta'), 'si falta, la tarjeta del informe no aparece');
  ok('UI', 'Tarjeta informe cifrado', !!g('kinf-tarjeta'), '');
  ok('UI', 'Casilla de betabloqueo', !!g('kv-beta-ui'), '');
  ok('UI', 'Formulario de objetivos', !!g('oSisMin') && !!g('oLdlMax'), '');
  ok('UI', 'Campo de instrucciones de urgencia', !!g('pProtocolo'), '');
}

/* ================================================ 3 · auditoria: versiones */
function versiones() {
  var pie = t((g('versionApp') || {}).textContent);
  var lat = t((g('versionLateral') || {}).textContent);
  ap('Version', 'Pie de Mis datos', pie.indexOf('3.3.0') >= 0 ? 'OK' : 'FALLO', pie || 'vacio');
  ap('Version', 'Barra lateral', lat.indexOf('3.3.0') >= 0 ? 'OK' : 'FALLO', lat || 'vacio');
  var r = w.__RKC && w.__RKC.version;
  ap('Version', 'Capa clinica __RKC', r === '1.2.3' ? 'OK' : 'FALLO', r ? 'v' + r : 'sin __RKC');
  ap('Version', 'Candado anti-ceros', w.__kvCandado === true ? 'OK' : 'FALLO', 'convierte 0 en vacio al guardar');
  ap('Version', 'kardia-cierre', 'OK', 'v' + VERSION);
}

/* =================================================== 3 · auditoria: datos */
function datos() {
  var D = pj(CLAVE_DATOS);
  if (!D) { ap('Datos', CLAVE_DATOS, 'FALLO', 'no existe o no es JSON'); return; }
  var n = (D.constantes || []).length;
  var m = (D.medicacion || []).length;
  var tmas = Object.keys(D.tomas || {}).length;
  ap('Datos', 'Registros · farmacos · dias de tomas', '—', n + ' · ' + m + ' · ' + tmas);

  var ceros = 0, ult = null, i, j;
  for (i = 0; i < n; i++) {
    var r = D.constantes[i] || {};
    for (j = 0; j < MEDIDAS.length; j++) {
      if (r[MEDIDAS[j]] === 0 || r[MEDIDAS[j]] === '0') ceros++;
    }
    if (!ult || t(r.fecha) >= t(ult.fecha)) ult = r;
  }
  ok('Datos', 'Sin ceros residuales', ceros === 0, ceros + ' campos guardados como 0');
  ap('Datos', 'Ultimo registro', '—', ult
    ? t(ult.fecha) + ' ' + t(ult.hora) + ' · ' + t(ult.sistolica) + '/' + t(ult.diastolica) + ' · pulso ' + t(ult.pulso)
    : 'ninguno');

  var O = D.objetivos || {};
  ap('Datos', 'Objetivos guardados', '—',
    'sis ' + t(O.sisMin) + '-' + t(O.sisMax) +
    ' · dia ' + t(O.diaMin) + '-' + t(O.diaMax) +
    ' · pulso ' + t(O.pulsoMin) + '-' + t(O.pulsoMax) +
    ' · glu max ' + t(O.gluMax) + ' · ldl max ' + t(O.ldlMax));

  var pf = D.perfil || {};
  ap('Datos', 'Instrucciones de urgencia', t(pf.protocolo).length ? 'OK' : 'VACIO', 'se muestran en la pantalla SOS');
  ap('Datos', 'Altura (para el IMC)', t(pf.altura).length ? 'OK' : 'FALLO', t(pf.altura) + ' cm');
  ap('Datos', 'Datos del cardologo', t(pf.cardiologo).length ? 'OK' : 'VACIO', t(pf.cardiologo) || 'nombre del servicio o medico');
  ap('Datos', 'Fecha de revision', t(pf.revisado).length ? 'OK' : 'VACIO', t(pf.revisado));
}

/* ================================================ 3 · auditoria: umbrales */
function umbrales() {
  var C = pj(CLAVE_CFG);
  var U = {};
  if (C) { U = C.umbrales || (C.cfg && C.cfg.umbrales) || {}; }
  ap('Umbrales', 'Panel clinico (rk_clinica_v1)', C ? '—' : 'FALLO', C
    ? 'PAS mayor ' + t(U.pasAlta) + ' · PAS menor ' + t(U.pasBaja) +
      ' · PAD mayor ' + t(U.padAlta) + ' · FC mayor ' + t(U.fcAlta) + ' · FC menor ' + t(U.fcBaja) +
      ' · glu menor ' + t(U.glucBaja) + ' · peso ' + t(U.peso7dias) + ' kg en 7 dias' +
      ' · coherencia ' + (U.coherencia ? 'si' : 'no') + ' · bloquear ' + (U.bloquearImposibles ? 'si' : 'no')
    : 'no hay archivo de configuracion del panel');
  ap('Umbrales', 'Nucleo (fijo en index.html)', '—',
    'rojo si 180 o mas / 120 o mas · ambar si 140 o mas / 90 o mas · glucemia 100 y 126 · NO revisa pulso, peso ni hipoglucemia');
}

/* ================================== 3 · auditoria: claves no cubiertas (F3) */
function huerfanas() {
  var fuera = [];
  try {
    for (var i = 0; i < w.localStorage.length; i++) {
      var k = w.localStorage.key(i);
      if (!k) continue;
      var cub = false;
      for (var p = 0; p < PREF.length; p++) { if (k.indexOf(PREF[p]) === 0) { cub = true; break; } }
      if (!cub && /^(rk_|kvbeta|relate|kco|kardia)/.test(k)) fuera.push(k);
    }
  } catch (e) { }
  ok('Cobertura', 'Claves reconocidas por el panel de privacidad', fuera.length === 0,
    fuera.length ? 'el panel no cuenta ni borra: ' + fuera.join(', ') : 'todas cubiertas');
}

/* ================================================= 3 · auditoria: entorno */
function entorno() {
  ok('Entorno', 'Origen http o https', d.location.protocol === 'http:' || d.location.protocol === 'https:', d.location.protocol);
  ok('Entorno', 'Cifrado disponible (crypto.subtle)', !!(w.crypto && w.crypto.subtle), 'copias cifradas e informe');
  var pn = 'no disponible';
  try { if ('Notification' in w) pn = Notification.permission; } catch (e) { }
  ap('Entorno', 'Notificaciones', pn === 'granted' ? 'OK' : pn, 'los avisos salen solo con la app abierta');
  ap('Entorno', 'Tema · letra · SOS flotante', '—',
    (t(ls('relate_tema')) || 'auto') + ' · ' + (t(ls('relate_escala')) || '100') + ' % · ' +
    (ls('relate_sos_flotante') === 'si' ? 'boton flotante ON' : 'boton flotante OFF'));
  ap('Entorno', 'PIN activo', ls('relate_pin') ? 'OK' : 'no', 'barrera de acceso, no cifrado');
}

/* ------------------------------------------------------------- el parte */
function revisar() {
  parte = [];
  cablear();
  parche();
  modulos();
  ui();
  versiones();
  datos();
  umbrales();
  huerfanas();
  entorno();
  return parte.slice();
}

function texto() {
  var r = revisar();
  var cat = '';
  var sal = [];
  var fal = [];
  sal.push('AUDITORIA DE CIERRE · Re-Late Kardia · ' + new Date().toLocaleString('es-ES'));
  sal.push('=====================================================');
  for (var i = 0; i < r.length; i++) {
    if (r[i].cat !== cat) { cat = r[i].cat; sal.push(''); sal.push('· ' + cat); }
    sal.push('  [' + r[i].estado + '] ' + r[i].item + (r[i].det ? ' — ' + r[i].det : ''));
    if (r[i].estado === 'FALLO' || r[i].estado === 'AUSENTE' || r[i].estado === 'VACIO') fal.push(r[i].item);
  }
  sal.push('');
  sal.push('Comprobaciones: ' + r.length + ' · Incidencias: ' + fal.length);
  if (fal.length) sal.push('→ ' + fal.join(' | '));
  var s = sal.join('\n');
  try { w.console.log(s); } catch (e) { }
  return s;
}

function copiar() {
  var s = texto();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s);
      return 'Parte copiado al portapapeles.';
    }
  } catch (e) { }
  return 'Selecciona y copia la salida de KardiaCierre.texto() en la consola.';
}

w.KardiaCierre = {
  version: VERSION,
  revisar: revisar,
  texto: texto,
  copiar: copiar,
  parte: function () { return parte.slice(); },
  sos: cablear
};

/* arranque y vigilancia: el DOM de la app se re-renderiza y hay que re-cablear */
cablear();
setTimeout(parche, 700);
setTimeout(revisar, 1500);
setInterval(cablear, 5000);

})(window, document);