/* ============================================================================
   KARDIA · COPIAS DE SEGURIDAD  ·  v1.0
   ----------------------------------------------------------------------------
   Archivo NUEVO. Copia y restaura TODOS los datos de la app (localStorage +
   IndexedDB) en un único archivo .json que nunca sale del dispositivo salvo
   que tú lo descargues. Opcionalmente cifrado con AES-GCM.

   Ningún servidor: la copia se genera y se lee aquí mismo.

   API: KardiaCopia.estado() · .crear(clave, cb) · .inventario() · .montar()
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.0';

  var CFG_KEY = 'kardia_copia_cfg';
  var ULT_KEY = 'kardia_copia_ultima';
  var CIF_KEY = 'kardia_copia_cifrada';
  var NUM_KEY = 'kardia_copia_numero';
  var PROPIO  = 'kardia_copia_';

  var PREFIJOS = ['kardia', 'kardiaPlus', 'relate', 're-late', 're_late', 'late', 'kpv_', 'kpr_', 'rk_'];
  var APP_KEYS = ['relate_kardia_v2', 'relate_kardia', 'kardia_estado'];
  var DEFECTO  = { dias: 7, cifrar: false };
  var MAX_REG  = 5000;      /* registros máximos por almacén */
  var ITER     = 150000;

  /* ------------------------------------------------------------- utilidades */
  function $(id) { return d.getElementById(id); }
  function on(id, ev, fn) { var el = $(id); if (el) el.addEventListener(ev, fn); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function lsGet(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { w.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { w.localStorage.removeItem(k); return true; } catch (e) { return false; } }
  function lsJ(k, def) {
    var v = lsGet(k);
    if (v == null) return def;
    try { return JSON.parse(v); } catch (e) { return def; }
  }

  function cfg() {
    var c = lsJ(CFG_KEY, {}) || {};
    return {
      dias: (typeof c.dias === 'number' && c.dias > 0) ? c.dias : DEFECTO.dias,
      cifrar: !!c.cifrar
    };
  }
  function setCfg(patch) {
    var c = cfg();
    for (var k in patch) { if (patch.hasOwnProperty(k)) c[k] = patch[k]; }
    lsSet(CFG_KEY, JSON.stringify(c));
    return c;
  }

  function fmtBytes(n) {
    if (!n) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function diasDesde(iso) {
    if (!iso) return null;
    var t = Date.parse(iso);
    if (isNaN(t)) return null;
    return Math.floor((Date.now() - t) / 86400000);
  }
  function hoyCorto() { return new Date().toISOString().slice(0, 10); }

  /* --------------------------------------------------------------- inventario */
  function clavesApp() {
    var out = [];
    try {
      for (var i = 0; i < w.localStorage.length; i++) {
        var k = w.localStorage.key(i);
        if (!k || k.indexOf(PROPIO) === 0) continue;
        for (var p = 0; p < PREFIJOS.length; p++) {
          if (k.indexOf(PREFIJOS[p]) === 0) { out.push(k); break; }
        }
      }
    } catch (e) {}
    return out;
  }

  function farmacos() {
    var raw = '';
    for (var i = 0; i < APP_KEYS.length; i++) {
      var v = lsGet(APP_KEYS[i]);
      if (v) { raw = v; break; }
    }
    if (!raw) return 0;
    try {
      var o = JSON.parse(raw);
      return (o && Object.prototype.toString.call(o.medicacion) === '[object Array]') ? o.medicacion.length : 0;
    } catch (e) { return 0; }
  }

  function inventario(cb) {
    var ks = clavesApp(), bytes = 0;
    for (var i = 0; i < ks.length; i++) {
      try { bytes += ks[i].length + String(lsGet(ks[i]) || '').length; } catch (e) {}
    }
    var base = { claves: ks.length, nombres: ks, bytes: bytes, bases: 0, registros: 0,
                 farmacos: farmacos(), tiendas: [] };
    if (!cb) return base;
    if (!(w.indexedDB && w.indexedDB.databases)) { cb(base); return; }
    w.indexedDB.databases().then(function (lbs) {
      base.bases = (lbs || []).length;
      base.nombresBD = (lbs || []).map(function (x) { return x.name; });
      cb(base);
    })['catch'](function () { cb(base); });
  }

  /* ---------------------------------------------------------- volcar IndexedDB */
  function volcarBD(cb) {
    var out = [];
    if (!(w.indexedDB && w.indexedDB.databases)) { cb(out); return; }
    w.indexedDB.databases().then(function (lbs) {
      lbs = lbs || [];
      if (!lbs.length) { cb(out); return; }
      var pend = lbs.length;
      function listo() { pend--; if (pend === 0) cb(out); }

      lbs.forEach(function (info) {
        if (!info.name) { listo(); return; }
        var entrada = { nombre: info.name, version: info.version, tiendas: [], error: '' };
        out.push(entrada);
        try {
          var rq = w.indexedDB.open(entrada.nombre);
          rq.onupgradeneeded = function (ev) { try { ev.target.transaction.abort(); } catch (e) {} };
          rq.onerror = function () { entrada.error = 'no accesible'; listo(); };
          rq.onsuccess = function () {
            var db = rq.result;
            function cerrar() { try { db.close(); } catch (e) {} listo(); }
            var nombres = [].slice.call(db.objectStoreNames);
            if (!nombres.length) { cerrar(); return; }
            var tx;
            try { tx = db.transaction(nombres, 'readonly'); } catch (e) { entrada.error = 'sin permiso'; cerrar(); return; }
            var p2 = nombres.length;
            function l2() { p2--; if (p2 === 0) cerrar(); }

            nombres.forEach(function (n) {
              var reg = { nombre: n, clave: null, auto: false, valores: [], total: 0, error: '' };
              entrada.tiendas.push(reg);
              try {
                var st = tx.objectStore(n);
                try { reg.clave = (st.keyPath === undefined) ? null : st.keyPath; } catch (e) {}
                try { reg.auto = !!st.autoIncrement; } catch (e) {}

                var ka = st.getAllKeys(), va = st.getAll();
                ka.onsuccess = function () {
                  va.onsuccess = function () {
                    var kl = ka.result || [], vl = va.result || [];
                    reg.total = vl.length;
                    var lim = Math.min(vl.length, MAX_REG);
                    for (var i = 0; i < lim; i++) {
                      reg.valores.push({ k: (kl[i] === undefined ? null : kl[i]), v: vl[i] });
                    }
                    if (vl.length > lim) reg.truncado = lim;
                    l2();
                  };
                  va.onerror = function () { reg.error = 'no legible'; l2(); };
                };
                ka.onerror = function () { reg.error = 'no legible'; l2(); };
              } catch (e) {
                reg.error = 'error';
                l2();
              }
            });
          };
        } catch (e) {
          entrada.error = 'no se pudo abrir';
          listo();
        }
      });
    })['catch'](function () { cb(out); });
  }

  /* ------------------------------------------------------------------ capturar */
  function capturar(cb) {
    var datos = {
      tipo: 'copia-kardia',
      version: 1,
      app: 'Re-Late Kardia',
      modulo: 'kardia-copia ' + VERSION,
      creado: new Date().toISOString(),
      origen: (d.location.hostname || d.location.protocol || ''),
      local: {},
      idb: []
    };
    var ks = clavesApp();
    for (var i = 0; i < ks.length; i++) {
      try { datos.local[ks[i]] = lsGet(ks[i]); } catch (e) {}
    }
    volcarBD(function (bases) {
      datos.idb = bases;
      cb(datos);
    });
  }

  /* ------------------------------------------------------------------ cifrado */
  var TE = w.TextEncoder ? new w.TextEncoder() : null;
  var TD = w.TextDecoder ? new w.TextDecoder('utf-8') : null;

  function utf8(s) {
    if (TE) return TE.encode(s);
    var str = unescape(encodeURIComponent(s)), a = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) a[i] = str.charCodeAt(i);
    return a;
  }
  function txt8(buf) {
    var u = (buf instanceof Uint8Array) ? buf : new Uint8Array(buf);
    if (TD) { try { return TD.decode(u); } catch (e) {} }
    var s = '';
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }
  function b64(buf) {
    var u = (buf instanceof Uint8Array) ? buf : new Uint8Array(buf);
    var s = '', CH = 8192;
    for (var i = 0; i < u.length; i += CH) {
      s += String.fromCharCode.apply(null, Array.prototype.slice.call(u.subarray(i, i + CH)));
    }
    return w.btoa(s);
  }
  function unb64(t) {
    var s = w.atob(String(t || '')), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function cifradoDisponible() { return !!(w.crypto && w.crypto.subtle && w.crypto.getRandomValues); }

  function derivar(clave, salt, cb) {
    if (!cifradoDisponible()) { cb(null, 'Este navegador no permite cifrar.'); return; }
    try {
      w.crypto.subtle.importKey('raw', utf8(clave), 'PBKDF2', false, ['deriveKey'])
        .then(function (base) {
          return w.crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' },
            base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        })
        .then(function (k) { cb(k, null); })
        ['catch'](function (e) { cb(null, 'No se pudo derivar la clave: ' + (e && e.name)); });
    } catch (e) { cb(null, 'No se pudo derivar la clave.'); }
  }

  function cifrar(clave, texto, cb) {
    if (!cifradoDisponible()) { cb(null, 'Este navegador no permite cifrar. Desactiva la protección con clave.'); return; }
    var salt = w.crypto.getRandomValues(new Uint8Array(16));
    var iv = w.crypto.getRandomValues(new Uint8Array(12));
    derivar(clave, salt, function (k, e) {
      if (e) { cb(null, e); return; }
      w.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, utf8(texto))
        .then(function (ct) {
          cb({
            tipo: 'copia-kardia-cifrada', version: 1, creado: new Date().toISOString(),
            kdf: { alg: 'PBKDF2-SHA256', it: ITER, salt: b64(salt) },
            iv: b64(iv), data: b64(ct)
          }, null);
        })
        ['catch'](function () { cb(null, 'No se pudo cifrar la copia.'); });
    });
  }

  function descifrar(clave, env, cb) {
    if (!cifradoDisponible()) { cb(null, 'Este navegador no puede abrir copias cifradas.'); return; }
    var salt, iv, data;
    try { salt = unb64(env.kdf.salt); iv = unb64(env.iv); data = unb64(env.data); }
    catch (e) { cb(null, 'Copia cifrada corrupta.'); return; }
    derivar(clave, salt, function (k, e) {
      if (e) { cb(null, e); return; }
      w.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, k, data)
        .then(function (pt) { cb(txt8(pt), null); })
        ['catch'](function () { cb(null, 'Clave incorrecta o archivo dañado.'); });
    });
  }

  /* ----------------------------------------------------------------- descarga */
  function descargar(nombre, texto) {
    try {
      var blob = new Blob([texto], { type: 'application/json' });
      var url = w.URL.createObjectURL(blob);
      var a = d.createElement('a');
      a.href = url;
      a.download = nombre;
      d.body.appendChild(a);
      a.click();
      if (a.parentNode) a.parentNode.removeChild(a);
      setTimeout(function () { w.URL.revokeObjectURL(url); }, 3000);
      return true;
    } catch (e) { return false; }
  }

  /* -------------------------------------------------------------------- crear */
  function crear(clave, cb) {
    var c = cfg();
    estado('Comprobando qué hay que guardar…');
    capturar(function (datos) {
      var texto;
      try { texto = JSON.stringify(datos); }
      catch (e) { estado('No se pudo serializar: ' + e.message, true); if (cb) cb(false); return; }

      var nReg = 0, nBases = (datos.idb || []).length;
      for (var i = 0; i < (datos.idb || []).length; i++) {
        var ts = datos.idb[i].tiendas || [];
        for (var j = 0; j < ts.length; j++) nReg += (ts[j].total || 0);
      }

      function terminar(txt, nombre, cifrada) {
        if (!descargar(nombre, txt)) { estado('El navegador bloqueó la descarga.', true); if (cb) cb(false); return; }
        lsSet(ULT_KEY, new Date().toISOString());
        lsSet(CIF_KEY, cifrada ? '1' : '0');
        lsSet(NUM_KEY, String((parseInt(lsGet(NUM_KEY) || '0', 10) || 0) + 1));
        setCfg({ cifrar: !!cifrada });
        estado('✅ Copia creada: ' + nombre + ' · ' + fmtBytes(txt.length) +
          ' · ' + Object.keys(datos.local).length + ' claves' +
          (nBases ? ' · ' + nBases + ' base(s) · ' + nReg + ' registros' : '') +
          (cifrada ? ' · cifrada' : ' · legible'), false);
        tarjeta();
        if (cb) cb(true);
      }

      if (clave) {
        estado('Cifrando con AES-GCM…');
        cifrar(clave, texto, function (env, err) {
          if (err) { estado(err, true); if (cb) cb(false); return; }
          terminar(JSON.stringify(env, null, 1), 'kardia-copia-' + hoyCorto() + '.cifrado.json', true);
        });
      } else {
        terminar(JSON.stringify(datos, null, 1), 'kardia-copia-' + hoyCorto() + '.json', false);
      }
      void c;
    });
  }

  /* ----------------------------------------------------------------- restaurar */
  function restaurar(datos, cb) {
    var errores = [];
    if (!datos || datos.tipo !== 'copia-kardia') {
      cb(['El archivo no es una copia de Re-Late Kardia.']);
      return;
    }
    var ks = Object.keys(datos.local || {});
    for (var i = 0; i < ks.length; i++) {
      try { w.localStorage.setItem(ks[i], datos.local[ks[i]]); }
      catch (e) { errores.push('No se pudo escribir ' + ks[i]); }
    }

    var bases = datos.idb || [];
    if (!bases.length) { cb(errores); return; }

    var pend = bases.length;
    function listo() { pend--; if (pend === 0) cb(errores); }

    bases.forEach(function (b) {
      if (!b || !b.nombre) { listo(); return; }
      try {
        var rq = w.indexedDB.open(b.nombre);
        rq.onupgradeneeded = function (ev) {
          try { ev.target.transaction.abort(); } catch (e) {}
        };
        rq.onerror = function () { errores.push('No se pudo abrir la base ' + b.nombre); listo(); };
        rq.onsuccess = function () {
          var db = rq.result;
          function cerrar() { try { db.close(); } catch (e) {} listo(); }
          var tiendas = b.tiendas || [];
          var validos = [];
          for (var t = 0; t < tiendas.length; t++) {
            try { if (db.objectStoreNames.contains(tiendas[t].nombre)) validos.push(tiendas[t]); }
            catch (e) {}
          }
          if (!validos.length) {
            errores.push('La base ' + b.nombre + ' no tiene los almacenes de la copia');
            cerrar();
            return;
          }
          var tx;
          try { tx = db.transaction(validos.map(function (x) { return x.nombre; }), 'readwrite'); }
          catch (e) { errores.push('Sin permiso de escritura en ' + b.nombre); cerrar(); return; }

          tx.oncomplete = cerrar;
          tx.onabort = function () { errores.push('Se abortó la escritura en ' + b.nombre); cerrar(); };
          tx.onerror = function () { errores.push('Error escribiendo ' + b.nombre); cerrar(); };

          for (var v = 0; v < validos.length; v++) {
            var st2;
            try { st2 = tx.objectStore(validos[v].nombre); } catch (e) { continue; }
            if (validos[v].truncado) {
              errores.push(validos[v].nombre + ': la copia estaba incompleta, no se restaura');
              continue;
            }
            try { st2.clear(); } catch (e) {}
            var vals = validos[v].valores || [];
            for (var q = 0; q < vals.length; q++) {
              try {
                if (validos[v].clave === null || validos[v].clave === undefined) st2.put(vals[q].v, vals[q].k);
                else st2.put(vals[q].v);
              } catch (e) { errores.push('Registro descartado en ' + validos[v].nombre); }
            }
          }
        };
      } catch (e) {
        errores.push('Fallo abriendo ' + b.nombre);
        listo();
      }
    });
  }

  /* ---------------------------------------------------------------------- UI */
  var fileInput = null;

  function estado(msg, esError) {
    var el = $('kcoEstado');
    if (!el) { if (esError) w.console.warn('KardiaCopia · ' + msg); return; }
    el.textContent = msg;
    el.style.color = esError ? 'var(--danger,#dc2626)' : 'var(--ink-2,#6b7280)';
  }

  function estilos() {
    if ($('kcoEstilo')) return;
    var s = d.createElement('style');
    s.id = 'kcoEstilo';
    s.textContent =
      '.kco-btn{font:inherit;font-size:.88rem;border:1px solid var(--line,#e6e9ef);' +
        'background:var(--surface-2,#f4f6fa);border-radius:12px;padding:.55rem .85rem;cursor:pointer;color:inherit}' +
      '.kco-btn.marca{background:var(--brand,#2563eb);color:#fff;border-color:var(--brand,#2563eb)}' +
      '.kco-btn.peligro{border-color:var(--danger,#dc2626);color:var(--danger,#dc2626)}' +
      '.kco-fila{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.7rem}' +
      '.kco-campo{display:flex;align-items:center;gap:.45rem;font-size:.88rem}' +
      '.kco-campo input[type=password]{font:inherit;font-size:.85rem;padding:.45rem .6rem;' +
        'border:1px solid var(--line,#e6e9ef);border-radius:10px;background:var(--card,#fff);color:inherit;' +
        'min-width:11rem}' +
      '.kco-aviso{background:var(--warn-soft,#fff7e6);border:1px solid var(--warn,#d97706);' +
        'border-radius:13px;padding:.7rem .8rem;margin:.7rem 0;font-size:.88rem}' +
      '@media print{#kcoTarjeta{display:none!important}}';
    (d.head || d.documentElement).appendChild(s);
  }

  function aviso(txt) {
    return '<div class="kco-aviso">⚠️ <strong>' + esc(txt) + '</strong></div>';
  }

  function tarjeta() {
    var cont = $('vista-ajustes');
    if (!cont) return;
    var t = $('kcoTarjeta');
    if (!t) {
      t = d.createElement('article');
      t.id = 'kcoTarjeta';
      t.className = 'tarjeta';
      t.style.marginTop = '1rem';
      cont.appendChild(t);
    }

    var c = cfg();
    var ult = lsGet(ULT_KEY);
    var dias = diasDesde(ult);
    var inv = inventario();
    var n = parseInt(lsGet(NUM_KEY) || '0', 10) || 0;
    var hayDatos = (inv.claves > 2 || inv.farmacos > 0);

    var banda = '';
    if (!ult && hayDatos) banda = aviso('Aún no has hecho ninguna copia de seguridad.');
    else if (ult && dias !== null && dias >= c.dias) banda = aviso('Tu última copia tiene ' + dias + ' días.');
    else if (!hayDatos) banda = '<p class="nota">Aún no hay datos clínicos que copiar. ' +
      'Cuando des de alta la medicación, esta tarjeta te avisará.</p>';

    t.innerHTML =
      '<div class="tarjeta-cab"><p class="etiqueta">Seguridad</p><h2>💾 Copias de seguridad</h2></div>' +
      '<p class="nota">Tus datos viven <strong>sólo en este navegador</strong>. Si se borran los datos del ' +
      'navegador o cambias de móvil, se pierden. La copia es un archivo que <strong>tú guardas</strong>: ' +
      'no va a ningún servidor.</p>' +
      banda +
      '<div class="kco-fila">' +
        '<span class="nota">' + inv.claves + ' claves · ' + fmtBytes(inv.bytes) +
          (inv.bases ? ' · ' + inv.bases + ' base(s) IndexedDB' : '') +
          (inv.farmacos ? ' · ' + inv.farmacos + ' fármaco(s)' : '') +
          (n ? ' · copia n.º ' + n : '') + '</span>' +
      '</div>' +
      '<div class="kco-fila">' +
        '<button class="kco-btn marca" type="button" id="kcoCrear">Crear copia ahora</button>' +
        '<button class="kco-btn" type="button" id="kcoRestaurar">Restaurar desde archivo</button>' +
      '</div>' +
      '<div class="kco-fila">' +
        '<label class="kco-campo"><input type="checkbox" id="kcoCifrar"' + (c.cifrar ? ' checked' : '') + '>' +
          'Proteger con clave</label>' +
        '<input type="password" id="kcoPass" placeholder="Frase secreta (no se guarda en ningún sitio)" ' +
          'autocomplete="new-password" style="' + (c.cifrar ? '' : 'display:none') + '">' +
      '</div>' +
      (!cifradoDisponible()
        ? '<p class="nota" style="color:var(--danger,#dc2626)">🔓 Este navegador no permite cifrar: ' +
          'la copia saldrá en claro.</p>'
        : '') +
      '<p class="nota" id="kcoEstado" role="status" aria-live="polite" style="margin-top:.6rem">' +
        (ult ? 'Última copia: ' + esc(String(ult).slice(0, 16).replace('T', ' ')) +
               ' · ' + (lsGet(CIF_KEY) === '1' ? 'cifrada 🔒' : 'sin clave 📄') : 'Sin copias todavía.') +
      '</p>';

    on('kcoCrear', 'click', function () {
      var cb = $('kcoCifrar'), pass = $('kcoPass');
      var clave = (cb && cb.checked) ? String(pass && pass.value || '') : '';
      if (cb && cb.checked && clave.length < 6) {
        estado('La clave necesita al menos 6 caracteres. Sin ella no se cifra.', true);
        return;
      }
      if (clave && !w.confirm('IMPORTANTE: si pierdes esta clave, la copia es IRRECUPERABLE.\n\n¿La recuerdas con seguridad?')) {
        estado('Cancelado: no se ha creado ninguna copia.', true);
        return;
      }
      crear(clave, null);
    });

    on('kcoCifrar', 'change', function (ev) {
      setCfg({ cifrar: !!ev.target.checked });
      var pass = $('kcoPass');
      if (pass) pass.style.display = ev.target.checked ? '' : 'none';
    });

    on('kcoRestaurar', 'click', function () { if (fileInput) fileInput.click(); });
  }

  function crearInput() {
    if (fileInput) return;
    fileInput = d.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.id = 'kcoArchivo';
    fileInput.style.display = 'none';
    d.body.appendChild(fileInput);

    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      estado('Leyendo ' + f.name + '…');
      var rd = new w.FileReader();
      rd.onload = function () { procesar(String(rd.result), f.name); };
      rd.onerror = function () { estado('No se pudo leer el archivo.', true); };
      rd.readAsText(f);
      fileInput.value = '';
    });
  }

  function procesar(texto, nombre) {
    var obj;
    try { obj = JSON.parse(texto); }
    catch (e) { estado(nombre + ' no es un JSON válido.', true); return; }

    if (obj && obj.tipo === 'copia-kardia-cifrada') {
      var pass = $('kcoPass');
      var clave = String(pass && pass.value || '');
      if (!clave) { estado('Es una copia cifrada: escribe la clave en el campo y vuelve a pulsar Restaurar.', true); return; }
      estado('Descifrando…');
      descifrar(clave, obj, function (txt, err) {
        if (err) { estado(err, true); return; }
        var o2;
        try { o2 = JSON.parse(txt); } catch (e2) { estado('Copia cifrada corrupta.', true); return; }
        confirmar(o2, nombre);
      });
      return;
    }
    confirmar(obj, nombre);
  }

  function confirmar(obj, nombre) {
    if (!obj || obj.tipo !== 'copia-kardia') {
      estado('El archivo no es una copia de Re-Late Kardia (' + nombre + ').', true);
      return;
    }
    var nk = Object.keys(obj.local || {}).length;
    var nb = (obj.idb || []).length;
    var nreg = 0;
    for (var i = 0; i < nb; i++) {
      var ts = obj.idb[i].tiendas || [];
      for (var j = 0; j < ts.length; j++) nreg += (ts[j].total || 0);
    }
    if (!w.confirm('Vas a RESTAURAR la copia del ' + String(obj.creado || '').slice(0, 10) +
      ':\n\n· ' + nk + ' claves de localStorage\n· ' + nb + ' base(s) IndexedDB con ' + nreg + ' registros' +
      '\n\n⚠️ Se SUSTITUYE lo que hay ahora mismo en este navegador.\n¿Continuar?')) {
      estado('Restauración cancelada. No se ha tocado nada.', true);
      return;
    }
    estado('Restaurando…');
    restaurar(obj, function (errores) {
      if (errores.length) {
        estado('Restaurado con avisos:\n' + errores.join('\n'), true);
        w.alert('Copia restaurada con estos avisos:\n\n• ' + errores.join('\n• '));
      } else {
        estado('✅ Copia restaurada. Recargando la app…', false);
      }
      setTimeout(function () { try { w.location.reload(); } catch (e) {} }, 1200);
    });
  }

  /* ------------------------------------------------ alta en el panel de privacidad */
  function alta() {
    var o = {
      id: 'copias',
      etiqueta: 'Copias de seguridad',
      activa: function () {
        return !!lsGet(ULT_KEY) && lsGet(CIF_KEY) !== '1' && cfg().dias >= 0;
      },
      detalle: function () {
        var u = lsGet(ULT_KEY);
        return 'Hay una copia SIN clave en Descargas (' + String(u || '').slice(0, 10) +
          '). Quien tenga ese archivo ve todo tu historial.';
      },
      inactiva: 'Sin copias, o cifradas con tu clave: ilegibles para terceros.',
      apagar: function () { lsDel(ULT_KEY); lsDel(NUM_KEY); },
      ir: 'ajustes'
    };
    if (w.KardiaPrivacidad && typeof w.KardiaPrivacidad.registrar === 'function') {
      w.KardiaPrivacidad.registrar(o);
    } else {
      (w.__kpvPendientes = w.__kpvPendientes || []).push(o);
    }
  }

  /* ------------------------------------------------------------------ público */
  w.KardiaCopia = {
    version: VERSION,
    crear: function (clave, cb) { crear(clave || '', cb); },
    restaurarArchivo: function () { if (fileInput) fileInput.click(); return true; },
    inventario: function (cb) { if (cb) { inventario(cb); return true; } return inventario(); },
    ultima: function () {
      var u = lsGet(ULT_KEY);
      return { fecha: u || '', dias: diasDesde(u), cifrada: lsGet(CIF_KEY) === '1',
               numero: parseInt(lsGet(NUM_KEY) || '0', 10) || 0 };
    },
    config: function (o) { return setCfg(o || {}); },
    montar: function () { crearInput(); tarjeta(); return true; },
    cifradoDisponible: cifradoDisponible,
    estado: function () {
      return { version: VERSION, tarjeta: !!$('kcoTarjeta'),
               cifradoDisponible: cifradoDisponible(), ultima: w.KardiaCopia.ultima(),
               cfg: cfg(), inventario: inventario() };
    }
  };

  /* ------------------------------------------------------------------ arranque */
  function arranque() {
    estilos();
    crearInput();
    tarjeta();
    alta();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arranque);
  else setTimeout(arranque, 400);

  /* La tarjeta de Ajustes puede re-renderizarse: se vuelve a inyectar si falta. */
  setInterval(function () {
    if (d.hidden) return;
    if (!$('kcoTarjeta') && $('vista-ajustes')) tarjeta();
  }, 4000);

})(window, document);