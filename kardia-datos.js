/* ============================================================================
   KARDIA · ADAPTADOR DE DATOS  ·  v1.0
   ----------------------------------------------------------------------------
   Archivo NUEVO. NO escribe nada, NO envía nada: sólo LEE y normaliza.

   Su misión: que el resto de módulos (avisos, informe, copias, sync) dejen de
   depender del nombre concreto de la clave donde la app guarda la medicación.

   Uso:
      KardiaDatos.resumen()     -> donde está cada cosa
      KardiaDatos.farmacos()    -> lista normalizada de fármacos
      KardiaDatos.pendientes()  -> tomas de hoy con su estado
      KardiaDatos.estado()      -> sonda completa
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.0';

  var PREFIJOS = ['kardia', 'kardiaPlus', 'relate', 're-late', 're_late',
                  'late', 'kpv_', 'kpr_', 'kco_'];

  var CAMPOS_FARMACO = ['nombre', 'farmaco', 'fármaco', 'principio', 'medicamento',
                        'denominacion', 'dosis', 'mg', 'miligramos', 'horas', 'horario',
                        'pauta', 'pautas', 'cantidad', 'toma', 'tomas', 'dosisdía'];
  var CAMPOS_NOMBRE  = ['nombre', 'farmaco', 'fármaco', 'principio', 'medicamento',
                        'denominacion', 'label', 'titulo'];
  var CAMPOS_HORA    = ['horas', 'horario', 'pautas', 'tomas', 'momentos', 'fraccionar',
                        'tomar', 'horasdia'];
  var CAMPOS_CONST   = ['pulsaciones', 'pulso', 'fc', 'frecuencia', 'sistolica', 'diastolica',
                        'tension', 'peso', 'sat02', 'spo2', 'glucosa', 'temperatura', 'pasos'];

  var cache = { farmacos: [], tomas: [], constantes: [], claves: [], idb: [], analizado: false };

  /* ------------------------------------------------------------- utilidades */
  function tipo(o) { return Object.prototype.toString.call(o); }
  function esArr(o) { return tipo(o) === '[object Array]'; }
  function esObj(o) { return !!o && typeof o === 'object' && !esArr(o); }
  function clavesDe(o) { try { return Object.keys(o || {}); } catch (e) { return []; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function hoy() {
    var f = new Date();
    return f.getFullYear() + '-' + pad(f.getMonth() + 1) + '-' + pad(f.getDate());
  }
  function minAhora() {
    var f = new Date();
    return f.getHours() * 60 + f.getMinutes();
  }
  function minDe(hhmm) {
    var p = String(hhmm || '').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }

  function normalizaHora(s) {
    var t = String(s == null ? '' : s).trim().toLowerCase().replace('٫', ':').replace('.', ':');
    if (!t) return '';
    var m = t.match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (m) {
      var h = +m[1], mi = +m[2];
      if (h > 23 || mi > 59) return '';
      return pad(h) + ':' + pad(mi);
    }
    m = t.match(/^(\d{1,2})\s*(h|hs|hr|hora|horas)?$/);
    if (m) {
      var h2 = +m[1];
      if (h2 > 23) return '';
      return pad(h2) + ':00';
    }
    return '';
  }

  function parsear(txt) { try { return JSON.parse(txt); } catch (e) { return null; } }

  function lsGet(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }

  function prefijoApp(k) {
    for (var i = 0; i < PREFIJOS.length; i++) {
      if (k.indexOf(PREFIJOS[i]) === 0) return true;
    }
    return false;
  }

  /* --------------------------------------------------------- reconocedores */
  function puntajeFarmaco(x) {
    if (!esObj(x)) return 0;
    var ks = clavesDe(x).map(function (s) { return String(s).toLowerCase(); });
    var n = 0;
    for (var i = 0; i < CAMPOS_FARMACO.length; i++) {
      if (ks.indexOf(CAMPOS_FARMACO[i]) >= 0) n++;
    }
    return n >= 2 ? n : 0;
  }

  function esFecha(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s)); }

  function puntajeMapaTomas(o) {
    if (!esObj(o)) return 0;
    var ks = clavesDe(o);
    if (!ks.length) return 0;
    var n = 0;
    for (var i = 0; i < ks.length; i++) { if (esFecha(ks[i])) n++; }
    return (n >= 1 && n >= Math.floor(ks.length / 2)) ? n : 0;
  }

  function puntajeConstantes(o) {
    if (!esObj(o)) return 0;
    var ks = clavesDe(o).map(function (s) { return String(s).toLowerCase(); });
    var n = 0;
    for (var i = 0; i < CAMPOS_CONST.length; i++) {
      if (ks.indexOf(CAMPOS_CONST[i]) >= 0) n++;
    }
    return n;
  }

  /* ------------------------------------------------------------- el rastreo */
  function rastrear(nodo, ruta, prof, pred, saca, fondo) {
    if (prof > 4 || fondo.length > 24) return;
    var p = pred(nodo);
    if (p) { fondo.push({ ruta: ruta, puntos: p, datos: nodo }); return; }

    if (esArr(nodo)) {
      if (nodo.length) {
        var q = pred(nodo[0]);
        if (q) { fondo.push({ ruta: ruta + '[]', puntos: q, datos: nodo }); return; }
      }
      for (var i = 0; i < Math.min(nodo.length, 12); i++) {
        rastrear(nodo[i], ruta + '[' + i + ']', prof + 1, pred, saca, fondo);
      }
      return;
    }

    if (esObj(nodo)) {
      var ks = clavesDe(nodo);
      for (var j = 0; j < ks.length; j++) {
        rastrear(nodo[ks[j]], ruta ? ruta + '.' + ks[j] : ks[j], prof + 1, pred, saca, fondo);
      }
    }
    void saca;
  }

  /* --------------------------------------------------------- escaneo local */
  function escanearLS() {
    var hall = { farmacos: [], tomas: [], constantes: [], claves: [] };

    for (var i = 0; i < w.localStorage.length; i++) {
      var k = w.localStorage.key(i);
      if (!k) continue;
      var raw = lsGet(k) || '';
      var raiz = parsear(raw);

      if (prefijoApp(k) || /medicac|farmac|kardia|relate|late/i.test(k)) {
        hall.claves.push({
          nombre: k,
          bytes: k.length + raw.length,
          app: prefijoApp(k),
          json: raiz !== null,
          top: raiz ? clavesDe(raiz).slice(0, 8) : []
        });
      }

      if (raiz === null) continue;

      /* 1) por nombre de propiedad: señal fuerte */
      var ks = clavesDe(raiz);
      for (var a = 0; a < ks.length; a++) {
        var bajo = String(ks[a]).toLowerCase();
        if (/medicac|farmac|pastill|tratamiento/.test(bajo)) {
          var arr = raiz[ks[a]];
          if (esArr(arr) && arr.length) {
            hall.farmacos.push({ ruta: k + '.' + ks[a], puntos: 3, datos: arr });
          }
        }
        if (/^tomas$|registrostomas|historialtomas|adherencia/.test(bajo)) {
          var v = raiz[ks[a]];
          if (esObj(v) || esArr(v)) hall.tomas.push({ ruta: k + '.' + ks[a], puntos: 3, datos: v });
        }
        if (/constantes|signos|vitales|mediciones/.test(bajo)) {
          var c = raiz[ks[a]];
          if (esObj(c) || esArr(c)) hall.constantes.push({ ruta: k + '.' + ks[a], puntos: 3, datos: c });
        }
      }

      /* 2) por forma de los objetos */
      rastrear(raiz, k, 0, function (n) { return esArr(n) && n.length ? puntajeFarmaco(n[0]) : 0; },
        null, hall.farmacos);
      rastrear(raiz, k, 0, function (n) { return puntajeMapaTomas(n); }, null, hall.tomas);
      rastrear(raiz, k, 0, function (n) { return esArr(n) && n.length ? puntajeConstantes(n[0]) : 0; },
        null, hall.constantes);
    }

    hall.farmacos = dedup(hall.farmacos);
    hall.tomas = dedup(hall.tomas);
    hall.constantes = dedup(hall.constantes);
    return hall;
  }

  function dedup(lista) {
    var vistos = {}, out = [];
    for (var i = 0; i < lista.length; i++) {
      if (!vistos[lista[i].ruta]) { vistos[lista[i].ruta] = 1; out.push(lista[i]); }
    }
    out.sort(function (a, b) { return b.puntos - a.puntos; });
    return out;
  }

  /* ------------------------------------------------------- escaneo IndexedDB */
  function escanearIDB(cb) {
    var found = [];
    if (!(w.indexedDB && w.indexedDB.databases)) { cb(found); return; }

    w.indexedDB.databases().then(function (lbs) {
      var pend = (lbs || []).length;
      if (!pend) { cb(found); return; }
      function listo() { if (--pend === 0) cb(found); }

      (lbs || []).forEach(function (info) {
        if (!info.name) { listo(); return; }
        try {
          var rq = w.indexedDB.open(info.name);
          rq.onupgradeneeded = function (ev) { try { ev.target.transaction.abort(); } catch (x) {} };
          rq.onerror = function () { listo(); };
          rq.onsuccess = function () {
            var db = rq.result;
            function fin() { try { db.close(); } catch (x) {} listo(); }
            var ns = [].slice.call(db.objectStoreNames);
            if (!ns.length) { fin(); return; }
            var tx;
            try { tx = db.transaction(ns, 'readonly'); } catch (x) { fin(); return; }
            var p2 = ns.length;
            function l2() { if (--p2 === 0) fin(); }

            ns.forEach(function (n) {
              var marca = { base: info.name, tienda: n, pistas: [], puntos: 0 };
              found.push(marca);
              try {
                if (/medicac|farmac|pastill|tratamient/i.test(n)) { marca.pistas.push('nombre de almacén'); marca.puntos += 3; }
                if (/constante|signo|vital|medicion|tension|peso/i.test(n)) { marca.pistas.push('nombre de almacén'); marca.puntos += 3; }
                if (/toma|adheren|registro/i.test(n)) { marca.pistas.push('nombre de almacén'); marca.puntos += 3; }

                var req = tx.objectStore(n).getAll();
                req.onsuccess = function () {
                  var vals = req.result || [];
                  marca.total = vals.length;
                  if (vals.length) {
                    if (puntajeFarmaco(vals[0])) {
                      marca.pistas.push('registros con forma de fármaco');
                      marca.puntos += 3;
                      cache.farmacos.push({ ruta: 'idb:' + info.name + '/' + n, puntos: 3, datos: vals });
                    }
                    if (puntajeConstantes(vals[0]) >= 2) {
                      marca.pistas.push('registros con forma de constante');
                      marca.puntos += 2;
                      cache.constantes.push({ ruta: 'idb:' + info.name + '/' + n, puntos: 3, datos: vals });
                    }
                    var muestra = [];
                    for (var i = 0; i < Math.min(vals.length, 2); i++) {
                      muestra = muestra.concat(clavesDe(vals[i]).slice(0, 6));
                    }
                    marca.campos = muestra.slice(0, 10);
                  }
                  l2();
                };
                req.onerror = function () { marca.error = 'no legible'; l2(); };
              } catch (x) { marca.error = 'error'; l2(); }
            });
          };
        } catch (x) { listo(); }
      });
    })['catch'](function () { cb(found); });
  }

  /* -------------------------------------------------------------- análisis */
  function analizar(cb) {
    var ls = escanearLS();
    cache.farmacos = ls.farmacos.slice();
    cache.tomas = ls.tomas.slice();
    cache.constantes = ls.constantes.slice();
    cache.claves = ls.claves.slice();

    escanearIDB(function (bases) {
      cache.idb = bases;
      cache.analizado = true;
      cache.aHora = new Date().toISOString();
      if (w.KardiaPrivacidad && typeof w.KardiaPrivacidad.auditar === 'function') {
        try {
          w.KardiaPrivacidad.auditar('datos', 'adaptador v' + VERSION + ' · ' +
            farmacos().length + ' fármaco(s) en ' + (donde().farmacos || 'ningún sitio'));
        } catch (e) {}
      }
      if (cb) cb(cache);
    });
    return true;
  }

  /* ------------------------------------------------------------- normalizar */
  function nombreDe(f) {
    for (var i = 0; i < CAMPOS_NOMBRE.length; i++) {
      var v = f[CAMPOS_NOMBRE[i]];
      if (typeof v === 'string' && v.trim()) return v.trim();
      if (v && typeof v === 'object' && v.nombre) return String(v.nombre);
    }
    return '(sin nombre)';
  }

  function dosisDe(f) {
    var c = ['dosis', 'mg', 'miligramos', 'cantidad'];
    for (var i = 0; i < c.length; i++) {
      var v = f[c[i]];
      if (v !== undefined && v !== null && v !== '') return String(v);
    }
    return '';
  }

  function horasDe(f) {
    var out = [];
    for (var i = 0; i < CAMPOS_HORA.length; i++) {
      var v = f[CAMPOS_HORA[i]];
      if (!v) continue;
      if (esArr(v)) {
        for (var j = 0; j < v.length; j++) {
          var h1 = normalizaHora(typeof v[j] === 'object' ? (v[j].hora || v[j].hora_toma) : v[j]);
          if (h1 && out.indexOf(h1) < 0) out.push(h1);
        }
      } else if (typeof v === 'string') {
        var trozos = v.split(/[,;/\n]/);
        for (var q = 0; q < trozos.length; q++) {
          var h2 = normalizaHora(trozos[q]);
          if (h2 && out.indexOf(h2) < 0) out.push(h2);
        }
      } else {
        var h3 = normalizaHora(v);
        if (h3 && out.indexOf(h3) < 0) out.push(h3);
      }
    }
    out.sort();
    return out;
  }

  function activoDe(f) {
    var c = ['activo', 'habilitado', 'alta', 'enCurso', 'prescrito'];
    for (var i = 0; i < c.length; i++) {
      if (typeof f[c[i]] === 'boolean') return f[c[i]];
    }
    return true;
  }

  function listaFarmacos() {
    var hit = cache.farmacos[0];
    if (!hit || !esArr(hit.datos)) return [];
    var out = [];
    for (var i = 0; i < hit.datos.length; i++) {
      var f = hit.datos[i];
      if (!esObj(f)) continue;
      out.push({ nombre: nombreDe(f), dosis: dosisDe(f), horas: horasDe(f),
                 activo: activoDe(f), crudo: f });
    }
    return out;
  }

  /* --------------------------------------------------------------- las tomas */
  function mapaHoy() {
    var hoyStr = hoy();
    for (var i = 0; i < cache.tomas.length; i++) {
      var v = cache.tomas[i].datos;
      if (esObj(v) && v[hoyStr] !== undefined) return { fuente: cache.tomas[i].ruta, valor: v[hoyStr] };
    }
    /* también puede ser un array de registros con campo fecha */
    for (var j = 0; j < cache.tomas.length; j++) {
      if (!esArr(cache.tomas[j].datos)) continue;
      var arr = cache.tomas[j].datos, hits = [];
      for (var k = 0; k < arr.length; k++) {
        var r = arr[k];
        if (!esObj(r)) continue;
        var f = String(r.fecha || r.dia || r.fechaHora || r.date || '');
        if (f.indexOf(hoyStr) === 0) hits.push(r);
      }
      if (hits.length) return { fuente: cache.tomas[j].ruta, valor: hits };
    }
    return { fuente: '', valor: null };
  }

  function marcada(mapa, nombre, hora) {
    if (mapa.valor == null) return false;
    var hh = hora.split(':')[0], mi = hora.split(':')[1];
    var hh2 = hh.length < 2 ? '0' + hh : hh;
    var s = '';
    try { s = JSON.stringify(mapa.valor).toLowerCase(); } catch (e) { return false; }
    var patrones = [hh + ':' + mi, hh2 + ':' + mi, hh + ':' + (mi.charAt(0) === '0' ? mi.slice(1) : mi)];
    for (var i = 0; i < patrones.length; i++) {
      if (s.indexOf(patrones[i]) >= 0) return true;
    }
    var n = String(nombre).toLowerCase();
    if (n && s.indexOf('"' + n + '"') >= 0) return true;
    return false;
  }

  function pendientes() {
    var fs = listaFarmacos();
    var mapa = mapaHoy();
    var ahora = minAhora();
    var out = [];

    for (var i = 0; i < fs.length; i++) {
      if (!fs[i].activo) continue;
      if (!fs[i].horas.length) {
        out.push({ nombre: fs[i].nombre, hora: '', min: -1, tomada: false,
                   pasada: false, nota: 'sin horario' });
        continue;
      }
      for (var j = 0; j < fs[i].horas.length; j++) {
        var h = fs[i].horas[j];
        var t = marcada(mapa, fs[i].nombre, h);
        out.push({
          nombre: fs[i].nombre,
          dosis: fs[i].dosis,
          hora: h,
          min: minDe(h),
          tomada: t,
          pasada: !t && minDe(h) < ahora,
          proxima: false,
          nota: ''
        });
      }
    }

    out.sort(function (a, b) { return a.min - b.min; });
    var pr = -1;
    for (var k = 0; k < out.length; k++) {
      if (!out[k].tomada && (pr < 0 || out[k].min < pr)) pr = k;
    }
    if (pr >= 0) out[pr].proxima = true;
    return out;
  }

  /* ------------------------------------------------------------------ dónde */
  function donde() {
    return {
      farmacos: cache.farmacos.length ? cache.farmacos[0].ruta : '',
      tomas: cache.tomas.length ? cache.tomas[0].ruta : '',
      constantes: cache.constantes.length ? cache.constantes[0].ruta : '',
      alternativas: {
        farmacos: cache.farmacos.map(function (x) { return x.ruta; }),
        tomas: cache.tomas.map(function (x) { return x.ruta; }),
        constantes: cache.constantes.map(function (x) { return x.ruta; })
      }
    };
  }

  /* ------------------------------------------------------------------ público */
  w.KardiaDatos = {
    version: VERSION,
    analizar: function (cb) { return analizar(cb); },
    farmacos: function () { return listaFarmacos(); },
    pendientes: function (soloPendientes) {
      var p = pendientes();
      if (!soloPendientes) return p;
      return p.filter(function (x) { return !x.tomada; });
    },
    constantes: function () { return cache.constantes[0] ? cache.constantes[0].datos : []; },
    donde: donde,
    resumen: function () {
      var fs = listaFarmacos();
      var ps = pendientes();
      var pen = 0, pas = 0;
      for (var i = 0; i < ps.length; i++) {
        if (!ps[i].tomada) pen++;
        if (ps[i].pasada) pas++;
      }
      return {
        version: VERSION,
        analizado: cache.analizado,
        clavesLeidas: cache.claves.length,
        farmacos: fs.length,
        nombres: fs.map(function (x) { return x.nombre + (x.dosis ? ' ' + x.dosis : '') +
          (x.horas.length ? ' @ ' + x.horas.join(',') : ' @ SIN HORA'); }),
        tomasHoy: ps.length,
        pendientes: pen,
        pasadasSinMarcar: pas,
        donde: donde(),
        basesIDB: cache.idb.map(function (b) {
          return { base: b.base, tienda: b.tienda, registros: b.total || 0,
                   puntos: b.puntos, campos: b.campos || [] };
        })
      };
    },
    estado: function () {
      return { version: VERSION, analizado: cache.analizado, donde: donde(),
               farmacos: listaFarmacos().length, tomas: cache.tomas.length,
               claves: cache.claves.length, idb: cache.idb.length };
    }
  };

  /* ---------------------------------------------------------------- arranque */
  function arranque() { analizar(null); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(arranque, 200); });
  else setTimeout(arranque, 500);

  /* Por si la app escribe datos despues de cargar. */
  setInterval(function () { if (!d.hidden) analizar(null); }, 25000);

})(window, document);