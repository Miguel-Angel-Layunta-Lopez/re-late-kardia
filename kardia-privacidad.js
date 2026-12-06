/* ============================================================================
   KARDIA · PRIVACIDAD Y DATOS LOCALES  ·  v1.4
   ----------------------------------------------------------------------------
   CAMBIO CLAVE vs v1.3: ahora sí expone  KardiaPrivacidad.registrar(objeto)
   con el contrato que usa kardia-avisos.js:

      { id, etiqueta, activa(), detalle(), inactiva, apagar(), ir }

   Cada módulo registrado aparece en el panel con su estado real, botón
   «Apagar» y acceso a su pantalla. Si un módulo carga antes que este
   archivo, se recoge de window.__kpvPendientes.

   Significado de los campos de KardiaPrivacidad.estado():
      clavesApp        claves de la app en localStorage
      clavesNavegador  claves TOTALES que hay en este navegador/origen
      bloqueado        true si el navegador impide escribir (modo incógnito)
      salidas          módulos registrados cuyo activa() es true
      entorno          true si hay origen real (http/https), false en file://
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.4';

  var LOG_KEY   = 'kardiaPlus.auditoria';
  var ESP_KEY   = 'kardiaPlus.espacioActividad';
  var CFG_KEY   = 'kardiaPlus.privacidad';
  var MAX_LOG   = 400;

  var PREFIJOS = ['kardia', 'kardiaPlus', 'relate', 're-late', 're_late',
                  'late', 'kpv_', 'kpr_', 'kco_'];

  var modulos = [];
  var basesCache = [];
  var bdsCargadas = false;

  /* ------------------------------------------------------------- utilidades */
  function $(id) { return d.getElementById(id); }

  function on(el, ev, fn) {
    if (!el) return;
    if (typeof el === 'string') el = $(el);
    if (el) el.addEventListener(ev, fn);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function seg() { return Math.floor(Date.now() / 1000); }

  function fmtBytes(n) {
    if (!n) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  function fmtHora(t) {
    try {
      var f = new Date(t * 1000);
      return ('0' + f.getDate()).slice(-2) + '/' + ('0' + (f.getMonth() + 1)).slice(-2) +
        ' ' + ('0' + f.getHours()).slice(-2) + ':' + ('0' + f.getMinutes()).slice(-2);
    } catch (e) { return ''; }
  }

  function lsGet(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { w.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { w.localStorage.removeItem(k); return true; } catch (e) { return false; } }

  function lsDisponible() {
    try {
      var t = '__kpv_test__';
      w.localStorage.setItem(t, '1');
      w.localStorage.removeItem(t);
      return true;
    } catch (e) { return false; }
  }

  function cfg() {
    var v = lsGet(CFG_KEY);
    if (v) { try { return JSON.parse(v); } catch (e) {} }
    return { oculto: false, panelAbierto: false };
  }
  function setCfg(p) {
    var c = cfg();
    for (var k in p) { if (p.hasOwnProperty(k)) c[k] = p[k]; }
    lsSet(CFG_KEY, JSON.stringify(c));
    return c;
  }

  /* ------------------------------------------------------------- auditoría */
  function log() {
    var v = lsGet(LOG_KEY);
    if (!v) return [];
    try {
      var a = JSON.parse(v);
      return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
    } catch (e) { return []; }
  }

  function guardarLog(a) {
    try {
      if (a.length > MAX_LOG) a = a.slice(a.length - MAX_LOG);
      w.localStorage.setItem(LOG_KEY, JSON.stringify(a));
      return true;
    } catch (e) { return false; }
  }

  function auditar(tipo, texto) {
    var a = log();
    a.push({ t: seg(), tipo: String(tipo || 'info'), txt: String(texto || '') });
    guardarLog(a);
  }

  /* --------------------------------------------------------------- inventario */
  function claves() {
    var out = [];
    try {
      for (var i = 0; i < w.localStorage.length; i++) {
        var k = w.localStorage.key(i);
        if (!k) continue;
        var esApp = false;
        for (var p = 0; p < PREFIJOS.length; p++) {
          if (k.indexOf(PREFIJOS[p]) === 0) { esApp = true; break; }
        }
        var v = '';
        try { v = w.localStorage.getItem(k) || ''; } catch (e) {}
        out.push({ nombre: k, bytes: k.length + v.length, app: esApp });
      }
    } catch (e) {}
    return out;
  }

  function clavesApp() {
    var c = claves(), n = 0;
    for (var i = 0; i < c.length; i++) { if (c[i].app) n++; }
    return n;
  }

  function totalBytes() {
    var c = claves(), n = 0;
    for (var i = 0; i < c.length; i++) { if (c[i].app) n += c[i].bytes; }
    return n;
  }

  function listarBD(cb) {
    if (!(w.indexedDB && w.indexedDB.databases)) { bdsCargadas = true; cb([]); return; }
    w.indexedDB.databases().then(function (lbs) {
      var out = [], pend = (lbs || []).length;
      function listo() {
        if (--pend === 0) { basesCache = out; bdsCargadas = true; cb(out); }
      }
      if (!pend) { basesCache = out; bdsCargadas = true; cb(out); return; }

      (lbs || []).forEach(function (info) {
        if (!info.name) { listo(); return; }
        var e = { nombre: info.name, version: info.version, tiendas: [], registros: 0, error: '' };
        out.push(e);
        try {
          var rq = w.indexedDB.open(e.nombre);
          rq.onupgradeneeded = function (ev) { try { ev.target.transaction.abort(); } catch (x) {} };
          rq.onerror = function () { e.error = 'no accesible'; listo(); };
          rq.onsuccess = function () {
            var db = rq.result;
            function fin() { try { db.close(); } catch (x) {} listo(); }
            var ns = [].slice.call(db.objectStoreNames);
            if (!ns.length) { fin(); return; }
            var tx;
            try { tx = db.transaction(ns, 'readonly'); }
            catch (x) { e.error = 'sin permiso'; fin(); return; }
            var p2 = ns.length;
            function l2() { if (--p2 === 0) fin(); }
            ns.forEach(function (n) {
              var t = { nombre: n, total: 0, error: '' };
              e.tiendas.push(t);
              try {
                var cnt = tx.objectStore(n).count();
                cnt.onsuccess = function () { t.total = cnt.result; e.registros += t.total; l2(); };
                cnt.onerror = function () { t.error = 'no legible'; l2(); };
              } catch (x) { t.error = 'error'; l2(); }
            });
          };
        } catch (x) { e.error = 'error'; listo(); }
      });
    })['catch'](function () { bdsCargadas = true; cb(basesCache); });
  }

  /* ---------------------------------------------------------------- entorno */
  function protocolo() {
    try { return (d.location.protocol || '').replace(':', ''); } catch (e) { return 'desconocido'; }
  }
  function esOrigenReal() {
    var p = protocolo();
    return p === 'http' || p === 'https';
  }
  function soporte() {
    return {
      protocolo: protocolo(),
      origenReal: esOrigenReal(),
      sw: !!(w.navigator && 'serviceWorker' in w.navigator) && esOrigenReal(),
      idb: !!w.indexedDB,
      ls: lsDisponible()
    };
  }

  /* ================================================== REGISTRO DE MÓDULOS */
  function safe(fn, def) {
    if (typeof fn !== 'function') return def;
    try { var r = fn(); return (r === undefined) ? def : r; } catch (e) { return def; }
  }

  function normalizar(o) {
    if (!o || typeof o !== 'object') return null;
    var id = String(o.id || o.clave || o.nombre || '').trim();
    if (!id) return null;
    return {
      id: id,
      etiqueta: String(o.etiqueta || o.nombre || id),
      activa: (typeof o.activa === 'function') ? o.activa : function () { return false; },
      detalle: (typeof o.detalle === 'function') ? o.detalle : function () { return String(o.detalle || ''); },
      inactiva: String(o.inactiva || 'Sin actividad ahora mismo.'),
      apagar: (typeof o.apagar === 'function') ? o.apagar : null,
      encender: (typeof o.encender === 'function') ? o.encender : null,
      ir: String(o.ir || o.vista || ''),
      extra: (typeof o.extra === 'function') ? o.extra : null
    };
  }

  function registrar(o) {
    try {
      var n = normalizar(o);
      if (!n) return false;
      for (var i = 0; i < modulos.length; i++) {
        if (modulos[i].id === n.id) { modulos[i] = n; pintar(); return true; }
      }
      modulos.push(n);
      auditar('modulo', 'conectado: ' + n.id);
      pintar();
      return true;
    } catch (e) { return false; }
  }

  function desregistrar(id) {
    for (var i = 0; i < modulos.length; i++) {
      if (modulos[i].id === id) { modulos.splice(i, 1); pintar(); return true; }
    }
    return false;
  }

  function salidas() {
    var n = 0;
    for (var i = 0; i < modulos.length; i++) {
      if (safe(modulos[i].activa, false)) n++;
    }
    return n;
  }

  function absorberPendientes() {
    var p = w.__kpvPendientes;
    if (p && Object.prototype.toString.call(p) === '[object Array]' && p.length) {
      for (var i = 0; i < p.length; i++) registrar(p[i]);
      w.__kpvPendientes = [];
    }
  }

  /* ------------------------------------------------------------- navegación */
  function irA(id) {
    if (!id) return;
    cerrar();
    try { if (typeof w.irAVista === 'function') { w.irAVista(id); return; } } catch (e) {}
    try { if (typeof w.irA === 'function') { w.irA(id); return; } } catch (e) {}
    try { if (typeof w.navegar === 'function') { w.navegar(id); return; } } catch (e) {}
    var b = d.querySelector('[data-vista="' + id + '"]');
    if (b) { try { b.click(); return; } catch (e) {} }
    var v = $('vista-' + id);
    if (v) { try { v.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
  }

  /* ----------------------------------------------------------------- estilos */
  function estilos() {
    if ($('kpvEstilo')) return;
    var s = d.createElement('style');
    s.id = 'kpvEstilo';
    s.textContent =
      '.kpv-chip{display:inline-flex;align-items:center;gap:.35rem;font-size:.78rem;' +
        'border:1px solid var(--line,#e6e9ef);background:var(--surface-2,#f4f6fa);' +
        'border-radius:999px;padding:.3rem .65rem;cursor:pointer;color:inherit;font-family:inherit}' +
      '.kpv-chip[data-n="0"]{border-color:var(--ok,#16a34a)}' +
      '.kpv-chip[data-n]:not([data-n="0"]){border-color:var(--warn,#d97706);background:var(--warn-soft,#fff7e6)}' +
      '.kpv-fijo{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9000;' +
        'display:flex;align-items:center;justify-content:center;padding:1rem}' +
      '.kpv-caja{background:var(--card,#fff);color:var(--ink,#0f172a);border-radius:18px;' +
        'max-width:640px;width:100%;max-height:86vh;overflow:auto;padding:1.1rem 1.2rem;' +
        'box-shadow:0 18px 50px rgba(0,0,0,.28)}' +
      '.kpv-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:.6rem;' +
        'border-bottom:1px solid var(--line,#e6e9ef);padding-bottom:.6rem;margin-bottom:.8rem}' +
      '.kpv-cab h2{margin:0;font-size:1.12rem}' +
      '.kpv-x{border:1px solid var(--line,#e6e9ef);background:transparent;border-radius:10px;' +
        'width:2rem;height:2rem;cursor:pointer;font-size:1rem;line-height:1;color:inherit}' +
      '.kpv-bloque{border:1px solid var(--line,#e6e9ef);border-radius:14px;padding:.8rem;margin-bottom:.8rem}' +
      '.kpv-bloque h3{margin:0 0 .5rem;font-size:.94rem}' +
      '.kpv-fila{display:flex;justify-content:space-between;gap:.6rem;font-size:.84rem;' +
        'padding:.28rem 0;border-top:1px dashed var(--line,#e6e9ef);flex-wrap:wrap}' +
      '.kpv-fila:first-of-type{border-top:0}' +
      '.kpv-mod{display:flex;gap:.6rem;align-items:flex-start;padding:.55rem 0;' +
        'border-top:1px dashed var(--line,#e6e9ef)}' +
      '.kpv-mod:first-of-type{border-top:0}' +
      '.kpv-punto{width:.62rem;height:.62rem;border-radius:50%;margin-top:.35rem;flex:0 0 auto;' +
        'background:var(--ok,#16a34a)}' +
      '.kpv-punto.off{background:var(--ink-3,#9ca3af)}' +
      '.kpv-txt{flex:1 1 14rem;min-width:0}' +
      '.kpv-txt b{display:block;font-size:.9rem}' +
      '.kpv-txt span{display:block;font-size:.8rem;color:var(--ink-2,#6b7280);word-break:break-word}' +
      '.kpv-btns{display:flex;gap:.4rem;flex-wrap:wrap}' +
      '.kpv-b{font:inherit;font-size:.8rem;border:1px solid var(--line,#e6e9ef);' +
        'background:var(--surface-2,#f4f6fa);border-radius:10px;padding:.4rem .65rem;' +
        'cursor:pointer;color:inherit;white-space:nowrap}' +
      '.kpv-b.peligro{border-color:var(--danger,#dc2626);color:var(--danger,#dc2626)}' +
      '.kpv-b.marca{background:var(--brand,#2563eb);color:#fff;border-color:var(--brand,#2563eb)}' +
      '.kpv-nota{font-size:.8rem;color:var(--ink-2,#6b7280);margin:.4rem 0 0}' +
      '.kpv-tar{margin-top:1rem}' +
      '@media print{.kpv-chip,.kpv-tar,.kpv-fijo{display:none!important}}';
    (d.head || d.documentElement).appendChild(s);
  }

  /* -------------------------------------------------------------------- chip */
  function chipTexto() {
    var n = salidas();
    var base = '🔒 Local (' + protocolo() + ':)';
    return n ? '🔒 Local · ' + n + ' salida' + (n > 1 ? 's' : '') : base;
  }

  function chip() {
    var c = $('kpvChip');
    if (!c) {
      c = d.createElement('button');
      c.id = 'kpvChip';
      c.type = 'button';
      c.className = 'kpv-chip';
      c.setAttribute('aria-haspopup', 'dialog');
      var hueco = $('topbar') || $('.topbar') || $('.topbar-acciones') || $('#acciones') ||
                  d.querySelector('header') || d.body;
      if (!hueco) return null;
      hueco.appendChild(c);
    }
    var t = chipTexto();
    var n = salidas();
    c.textContent = t;
    c.setAttribute('data-n', String(n));
    c.title = n
      ? n + ' cosa(s) que podrían salir del dispositivo. Ver detalles.'
      : 'Todo se queda en este dispositivo. Ver detalles.';
    return c;
  }

  /* ------------------------------------------------------------- tarjeta */
  function tarjeta() {
    var cont = $('vista-ajustes');
    if (!cont) return;
    var t = $('kpvTarjeta');
    if (!t) {
      t = d.createElement('article');
      t.id = 'kpvTarjeta';
      t.className = 'tarjeta kpv-tar';
      cont.appendChild(t);
    }
    var n = salidas();
    var esp = lsGet(ESP_KEY) || 'local';
    t.innerHTML =
      '<div class="tarjeta-cab"><p class="etiqueta">Privacidad</p><h2>🔒 Dónde están tus datos</h2></div>' +
      '<p class="nota">Guardados <strong>sólo en este dispositivo</strong> (' + esc(esp) + '). ' +
      'Sin cuentas, sin servidores, sin sincronización en la nube.</p>' +
      '<p class="nota">' + clavesApp() + ' claves propias · ' + fmtBytes(totalBytes()) +
      ' · ' + (basesCache.length || 0) + ' base(s) IndexedDB · ' +
      (n ? '<strong style="color:var(--warn,#d97706)">' + n + ' cosa(s) podrían salir</strong>'
         : 'ninguna salida activa') + '</p>' +
      '<div style="margin-top:.7rem">' +
        '<button class="kpv-b marca" type="button" id="kpvAbrirTar">Abrir panel de privacidad</button>' +
      '</div>';
    on('kpvAbrirTar', 'click', abrir);
  }

  /* ------------------------------------------------------------------ modal */
  function fila(k, v) {
    return '<div class="kpv-fila"><span>' + esc(k) + '</span><span>' + esc(v) + '</span></div>';
  }

  function htmlModulos() {
    if (!modulos.length) {
      return '<p class="kpv-nota">Ningún módulo se ha registrado todavía.</p>';
    }
    var h = '';
    for (var i = 0; i < modulos.length; i++) {
      var m = modulos[i];
      var act = safe(m.activa, false);
      var det = act ? safe(m.detalle, '') : m.inactiva;
      h += '<div class="kpv-mod">' +
        '<i class="kpv-punto' + (act ? '' : ' off') + '" aria-hidden="true"></i>' +
        '<div class="kpv-txt"><b>' + esc(m.etiqueta) + '</b>' +
          '<span>' + esc(det || '—') + '</span></div>' +
        '<div class="kpv-btns">' +
          (m.apagar && act
            ? '<button class="kpv-b peligro" type="button" data-kpv-apagar="' + esc(m.id) + '">Apagar</button>'
            : '') +
          (m.ir ? '<button class="kpv-b" type="button" data-kpv-ir="' + esc(m.id) + '">Ir a</button>' : '') +
        '</div>' +
      '</div>';
    }
    return h;
  }

  function htmlDatos() {
    var c = claves(), h = '';
    var n = 0;
    for (var i = 0; i < c.length; i++) {
      if (!c[i].app) continue;
      n++;
      h += fila(c[i].nombre, fmtBytes(c[i].bytes));
    }
    if (!n) h = '<p class="kpv-nota">Aún no hay datos guardados en este navegador.</p>';
    return h;
  }

  function htmlBD() {
    if (!w.indexedDB) return '<p class="kpv-nota">Este navegador no ofrece IndexedDB.</p>';
    if (!bdsCargadas) return '<p class="kpv-nota">Comprobando…</p>';
    if (!basesCache.length) return '<p class="kpv-nota">Sin bases de datos IndexedDB.</p>';
    var h = '';
    for (var i = 0; i < basesCache.length; i++) {
      var b = basesCache[i];
      var ts = [];
      for (var j = 0; j < (b.tiendas || []).length; j++) {
        ts.push(b.tiendas[j].nombre + ' (' + b.tiendas[j].total + ')');
      }
      h += fila(b.nombre + (b.error ? ' · ' + b.error : ''),
                ts.length ? ts.join(', ') : 'sin almacenes');
    }
    return h;
  }

  function htmlRegistro() {
    var a = log();
    if (!a.length) return '<p class="kpv-nota">Registro vacío.</p>';
    var ult = a.slice(-8).reverse();
    var h = '';
    for (var i = 0; i < ult.length; i++) {
      h += fila(fmtHora(ult[i].t), ult[i].tipo + ' · ' + ult[i].txt);
    }
    return h;
  }

  function htmlEntorno() {
    var s = soporte();
    return fila('Origen', s.origenReal ? s.protocolo + ':// (origen real)' : s.protocolo + ' (sin origen)') +
      fila('Service Worker', s.sw ? 'disponible' : 'no disponible en ' + s.protocolo) +
      fila('IndexedDB', s.idb ? 'disponible' : 'no disponible') +
      fila('localStorage', s.ls ? 'escritura OK' : 'BLOQUEADO por el navegador') +
      (!s.origenReal
        ? '<p class="kpv-nota">En <code>file://</code> el navegador no permite Service Worker ni ' +
          'notificaciones en segundo plano. Para avisos con la app cerrada, sírvela por ' +
          '<code>https://</code> o <code>http://localhost</code>.</p>'
        : '');
  }

  function montarModal() {
    var m = $('kpvModal');
    if (m) return m;
    m = d.createElement('div');
    m.id = 'kpvModal';
    m.className = 'kpv-fijo';
    m.style.display = 'none';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML =
      '<div class="kpv-caja">' +
        '<div class="kpv-cab">' +
          '<div><h2>🔒 Privacidad y datos</h2>' +
          '<p class="kpv-nota">Revisión de lo que hay guardado y de lo que podría salir.</p></div>' +
          '<button class="kpv-x" type="button" id="kpvCerrar" aria-label="Cerrar">✕</button>' +
        '</div>' +
        '<div id="kpvCuerpo"></div>' +
      '</div>';
    (d.body || d.documentElement).appendChild(m);

    on('kpvCerrar', 'click', cerrar);
    on(m, 'click', function (ev) { if (ev.target === m) cerrar(); });

    m.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || t.nodeType !== 1) return;
      var ap = t.getAttribute && t.getAttribute('data-kpv-apagar');
      var ir = t.getAttribute && t.getAttribute('data-kpv-ir');
      var acc = t.id;

      if (ap) {
        for (var i = 0; i < modulos.length; i++) {
          if (modulos[i].id === ap) {
            try { modulos[i].apagar(); auditar('modulo', 'apagado: ' + ap); }
            catch (e) { auditar('error', 'al apagar ' + ap); }
          }
        }
        absorberPendientes();
        setTimeout(pintar, 260);
        return;
      }
      if (ir) {
        for (var j = 0; j < modulos.length; j++) {
          if (modulos[j].id === ir) { irA(modulos[j].ir); break; }
        }
        return;
      }
      if (acc === 'kpvExportar') { exportar(); return; }
      if (acc === 'kpvBorrarLog') { limpiarRegistro(); pintar(); return; }
      if (acc === 'kpvBorrarTodo') { borrarTodo(); return; }
      if (acc === 'kpvRecargar') { listarBD(function () { pintar(); }); return; }
    });

    return m;
  }

  function pintar() {
    var cuerpo = $('kpvCuerpo');
    var n = salidas();
    if (cuerpo) {
      cuerpo.innerHTML =
        '<div class="kpv-bloque"><h3>📤 Qué podría salir del dispositivo</h3>' +
          htmlModulos() +
          '<p class="kpv-nota">' + (n
            ? 'Hay ' + n + ' cosa(s) con salida posible. Puedes apagarlas desde aquí.'
            : 'Nada sale del dispositivo: ni servidores, ni analítica, ni sincronización.') + '</p>' +
        '</div>' +
        '<div class="kpv-bloque"><h3>🗄️ Datos guardados (' + clavesApp() + ' · ' + fmtBytes(totalBytes()) + ')</h3>' +
          htmlDatos() +
        '</div>' +
        '<div class="kpv-bloque"><h3>🧩 IndexedDB</h3>' + htmlBD() + '</div>' +
        '<div class="kpv-bloque"><h3>🖥️ Entorno</h3>' + htmlEntorno() + '</div>' +
        '<div class="kpv-bloque"><h3>📋 Últimos movimientos</h3>' + htmlRegistro() + '</div>' +
        '<div class="kpv-btns">' +
          '<button class="kpv-b" type="button" id="kpvRecargar">Volver a comprobar</button>' +
          '<button class="kpv-b" type="button" id="kpvExportar">Exportar mis datos</button>' +
          '<button class="kpv-b" type="button" id="kpvBorrarLog">Borrar el registro</button>' +
          '<button class="kpv-b peligro" type="button" id="kpvBorrarTodo">Borrar TODO</button>' +
        '</div>';
    }
    chip();
    tarjeta();
  }

  function abrir() {
    montarModal();
    absorberPendientes();
    $('kpvModal').style.display = 'flex';
    setCfg({ panelAbierto: true });
    auditar('privacidad', 'panel abierto');
    listarBD(function () { pintar(); });
    return true;
  }

  function cerrar() {
    var m = $('kpvModal');
    if (m) m.style.display = 'none';
    setCfg({ panelAbierto: false });
  }

  /* ------------------------------------------------------------- acciones */
  function exportar() {
    var datos = {
      app: 'Re-Late Kardia',
      exportado: new Date().toISOString(),
      origen: protocolo(),
      local: {},
      idb: [],
      modulos: modulos.map(function (m) {
        return { id: m.id, etiqueta: m.etiqueta, activa: safe(m.activa, false) };
      })
    };
    var c = claves();
    for (var i = 0; i < c.length; i++) {
      if (!c[i].app) continue;
      try { datos.local[c[i].nombre] = lsGet(c[i].nombre); } catch (e) {}
    }
    try {
      var blob = new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' });
      var url = w.URL.createObjectURL(blob);
      var a = d.createElement('a');
      a.href = url;
      a.download = 'kardia-datos-' + new Date().toISOString().slice(0, 10) + '.json';
      d.body.appendChild(a);
      a.click();
      if (a.parentNode) a.parentNode.removeChild(a);
      setTimeout(function () { w.URL.revokeObjectURL(url); }, 3000);
      auditar('exportar', Object.keys(datos.local).length + ' claves');
    } catch (e) { auditar('error', 'exportar'); }
  }

  function limpiarRegistro() {
    lsDel(LOG_KEY);
    auditar('privacidad', 'registro borrado');
    return true;
  }

  function borrarTodo() {
    var ok = w.prompt(
      'VA A BORRAR TODOS los datos de Re-Late Kardia en este navegador.\n' +
      'Esto no se puede deshacer.\n\n' +
      'Escribe BORRAR para confirmar:');
    if (!ok || ok.trim().toUpperCase() !== 'BORRAR') return false;
    if (!w.confirm('¿Seguro? Se pierde el historial de tomas y la medicación.')) return false;

    var c = claves();
    for (var i = 0; i < c.length; i++) {
      if (c[i].app && c[i].nombre !== CFG_KEY) lsDel(c[i].nombre);
    }
    auditar('borrar', 'datos locales eliminados');

    if (w.indexedDB && w.indexedDB.databases) {
      w.indexedDB.databases().then(function (lbs) {
        (lbs || []).forEach(function (info) {
          if (!info.name) return;
          try { w.indexedDB.deleteDatabase(info.name); } catch (e) {}
        });
        setTimeout(function () { try { w.location.reload(); } catch (e) {} }, 600);
      })['catch'](function () {
        setTimeout(function () { try { w.location.reload(); } catch (e) {} }, 600);
      });
    } else {
      setTimeout(function () { try { w.location.reload(); } catch (e) {} }, 600);
    }
    return true;
  }

  /* -------------------------------------------------------------- arranque */
  function arranque() {
    estilos();
    absorberPendientes();
    chip();
    if (!lsGet(ESP_KEY)) lsSet(ESP_KEY, 'local');
    tarjeta();
    montarModal();
    listarBD(function () { pintar(); });
    auditar('sesion', 'panel de privacidad v' + VERSION);
  }

  /* ------------------------------------------------------------------ API */
  w.KardiaPrivacidad = {
    version: VERSION,
    registrar: registrar,          /* ← lo que faltaba en v1.3 */
    desregistrar: desregistrar,
    modulos: function () { return modulos.slice(); },
    salidas: salidas,
    abrir: abrir,
    cerrar: cerrar,
    montar: function () { arranque(); return true; },
    exportar: exportar,
    borrarTodo: borrarTodo,
    limpiarRegistro: limpiarRegistro,
    claves: function () { return claves(); },
    datos: function () { return { app: clavesApp(), bytes: totalBytes(), bases: basesCache }; },
    soporte: soporte,
    auditar: auditar,
    log: log,
    /* alias tolerante por si otro archivo llama de otra forma */
    evento: auditar, nota: auditar, registrarEvento: auditar,
    /* alias por si alguien busca el módulo por otro nombre */
    irA: irA,
    estado: function () {
      var ch = $('kpvChip');
      return {
        modulo: VERSION,
        chip: !!ch,
        chipTexto: ch ? ch.textContent : '',
        tarjeta: !!$('kpvTarjeta'),
        modal: !!$('kpvModal'),
        clavesApp: clavesApp(),
        clavesNavegador: claves().length,
        bloqueado: !lsDisponible(),
        salidas: salidas(),
        registrosIDB: (function () {
          var n = 0;
          for (var i = 0; i < basesCache.length; i++) n += (basesCache[i].registros || 0);
          return n;
        })(),
        entorno: esOrigenReal(),
        modulos: modulos.map(function (m) {
          return { id: m.id, etiqueta: m.etiqueta, activa: safe(m.activa, false) };
        })
      };
    }
  };

  absorberPendientes();

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arranque);
  else setTimeout(arranque, 300);

  /* El chip y la tarjeta pueden perderse si la app re-renderiza el DOM. */
  setInterval(function () {
    absorberPendientes();
    if (!$('kpvChip') || !$('kpvTarjeta')) { chip(); tarjeta(); }
  }, 4000);

})(window, document);