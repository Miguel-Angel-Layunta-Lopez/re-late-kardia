/* =====================================================================
   kardia-clinica.js  ·  Capa clínica aditiva para Re-Late Kardia
      v1.2.3 · Contenido clínico revisado: 2026-12-07 · código verificado: 2026-12-10 · AGPL-3.0


   Archivo aparte: NO modifica ni parchea ningún archivo existente.
   Si lo borras, la app vuelve a ser exactamente la de antes.

   INSTALACIÓN (2 líneas AÑADIDAS, ninguna editada):
     1) index.html, justo antes de </body>:
          <script src="kardia-clinica.js" defer></script>
     2) sw.js -> 'kardia-clinica.js' ya está en FICHEROS.
        Cada vez que cambies ESTE archivo, sube el contador de sw.js:
        var VERSION = 'kardia-v10'  ->  'kardia-v11'
        (los .js se sirven cache-first: sin ese cambio, el navegador
         sigue usando la copia vieja aunque el fichero de GitHub sea nuevo)

   COMPROBAR QUE FUNCIONA:
     en la consola del navegador, escribe:  __RKC
          debe decir {ok:true, version:"1.2.3", ...}

   ===================================================================== */

(function () {
  'use strict';

  var CFG = {
    version: '1.2.3',
    revisado: '2026-12-07',        /* guías citadas: sin cambios */
    tecnico:  '2026-12-10',        /* código verificado hoy */


    enlace: {
      url: 'https://re-late.es',
      texto: 're-late.es',
      titulo: 'Programa Re-Late · rehabilitación cardíaca',
      where: ['inicio', 'rehabilitacion', 'actividad_alta']
    },

    anclajes: {
      inicio: {
        ids: ['inicio', 'home', 'seccion-inicio', 'view-inicio', 'panel-inicio',
              'screen-inicio', 'p-inicio', 'tab-inicio'],
        texto: /^(tu dia|inicio|portada|resumen)\b/i
      },
      rehabilitacion: {
        ids: ['rehabilitacion', 'seccion-rehabilitacion', 'view-rehabilitacion',
              'rehab', 'rc', 'cardio-rehab'],
        texto: /rehabilitacion cardiaca|rehabilitacion|estructura de la sesion/i
      },
      actividad_alta: {
        ids: ['actividad-alta', 'actividad_alta', 'tras-alta', 'post-alta', 'alta',
              'seccion-actividad', 'view-actividad', 'actividad'],
        texto: /actividad (tras|despues de) el alta|tras el alta|despues del alta|alta hospitalaria/i
      }
    },

    boton: { derecha: 14, abajo: 86 },

        /* Límites TÉCNICOS de captura: copiados de index.html · script
       "validador-entradas" (verificado 2026-12-09). No son referencias
       clínicas: las metas personales van en «Mis datos y objetivos». */
    validacion: {
      activa: true, bloquear: false,
      rangoPAS: [60, 260], rangoPAD: [30, 160], rangoFC: [25, 220],
      rangoPeso: [25, 250], rangoPerim: [40, 200], rangoGluc: [20, 800],
      rangoCol: [80, 500], rangoLDL: [20, 400]
    },


    umbrales: {
      pasAlta: 180, pasBaja: 90, padAlta: 110, fcBaja: 45, fcAlta: 120,
      peso3dias: 2, peso7dias: 3, pasControl: 135, padControl: 85, glucBaja: 70
    },

    claveAlmacen: 'rk_clinica_v1'
  };

  var S = {
    betabloqueo: false,
    umbrales: JSON.parse(JSON.stringify(CFG.umbrales)),
    validacion: true, bloquear: false, anclajesManuales: []
  };
  var ESTADO = {};

  function cargar() {
    try {
      var raw = localStorage.getItem(CFG.claveAlmacen);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      S.betabloqueo = !!o.betabloqueo;
      S.validacion = o.validacion !== false;
      S.bloquear = !!o.bloquear;
      if (Array.isArray(o.anclajesManuales)) S.anclajesManuales = o.anclajesManuales;
      if (o.umbrales) for (var k in CFG.umbrales) {
        if (o.umbrales[k] != null) S.umbrales[k] = Number(o.umbrales[k]);
      }
    } catch (e) {}
  }

  function guardar() {
    try {
      localStorage.setItem(CFG.claveAlmacen, JSON.stringify({
        betabloqueo: S.betabloqueo, umbrales: S.umbrales, validacion: S.validacion,
        bloquear: S.bloquear, anclajesManuales: S.anclajesManuales, v: CFG.version
      }));
    } catch (e) {}
  }

  /* ---------- utilidades ---------- */
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var a in attrs) {
      if (a === 'class') n.className = attrs[a];
      else if (a === 'text') n.textContent = attrs[a];
      else n.setAttribute(a, attrs[a]);
    }
    if (html != null) n.innerHTML = html;
    return n;
  }
  function num(v) {
    if (v == null) return NaN;
    var n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : NaN;
  }
  function media(a) {
    if (!a.length) return NaN;
    var s = 0; for (var i = 0; i < a.length; i++) s += a[i];
    return s / a.length;
  }
  function debounce(fn, ms) {
    var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fechaDe(o) {
    var c = ['fecha', 'date', 'ts', 'timestamp', 'momento', 'dia', 'creado', 'createdat'];
    for (var i = 0; i < c.length; i++) {
      for (var k in o) if (norm(k) === c[i]) {
        var d = new Date(o[k]); if (!isNaN(d.getTime())) return d;
      }
    }
    return null;
  }

  /* ---------- estilos ---------- */
  function estilos() {
    if (document.getElementById('rkc-css')) return;
    var css = [
      '.rkc-btn{position:fixed;right:' + CFG.boton.derecha + 'px;bottom:' + CFG.boton.abajo + 'px;z-index:2147483000;',
      'background:#0f4c5c;color:#fff;border:2px solid #fff;border-radius:999px;padding:10px 14px;font-weight:700;',
      'font-size:1rem;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3);min-height:44px;min-width:44px}',
      '.rkc-panel :focus-visible{outline:3px solid #ffbf00;outline-offset:2px}',
      '.rkc-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483001;display:flex;',
      'align-items:center;justify-content:center;padding:12px}',
      '.rkc-panel{background:#fff;color:#111;color-scheme:light;width:min(900px,100%);max-height:92vh;overflow:auto;border-radius:14px;',
      'padding:18px;font-size:1rem;line-height:1.55}',
      '.rkc-panel h2{margin:0 0 4px;font-size:1.3rem;color:#0f4c5c}',
      '.rkc-panel h3{margin:18px 0 6px;font-size:1.08rem;color:#0f4c5c;border-bottom:2px solid #e3eef1;padding-bottom:4px}',
      '.rkc-panel button{font-size:1rem}',
      '.rkc-panel p button{background:#0f4c5c;color:#fff;border:0;border-radius:8px;padding:10px 14px;cursor:pointer;min-height:44px}',
      '.rkc-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}',
      '.rkc-tabs button{border:1px solid #b9d3da;background:#f2f8fa;border-radius:999px;padding:8px 12px;cursor:pointer;',
      'font-size:.93rem;min-height:44px}',
      '.rkc-tabs button[aria-selected="true"]{background:#0f4c5c;color:#fff;border-color:#0f4c5c}',
      '.rkc-tabla{width:100%;border-collapse:collapse;margin:8px 0;font-size:.9rem}',
      '.rkc-tabla th,.rkc-tabla td{border:1px solid #d7e4e8;padding:6px 8px;text-align:left;vertical-align:top}',
      '.rkc-tabla th{background:#eef6f8}',
      '.rkc-aviso{border-left:5px solid #e0a106;background:#fff8e6;padding:10px 12px;border-radius:6px;margin:10px 0}',
      '.rkc-ok{border-left:5px solid #1c8a4a;background:#eefaf1;padding:10px 12px;border-radius:6px;margin:10px 0}',
      '.rkc-rojo{border-left:5px solid #c0392b;background:#fdeeec;padding:10px 12px;border-radius:6px;margin:10px 0}',
      '.rkc-fila{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0}',
      '.rkc-fila label{font-weight:600;min-width:230px}',
      '.rkc-fila input[type=number]{width:110px;padding:6px;font-size:1rem;border:1px solid #9bbcc5;border-radius:6px;background:#fff;color:#111}','.rkc-panel input[type=checkbox]{appearance:auto;background:#fff;border:1px solid #9bbcc5;border-radius:4px;accent-color:#0f4c5c}',

      '.rkc-cerrar{float:right;background:#c0392b;color:#fff;border:0;border-radius:8px;padding:8px 12px;font-size:1rem;',
      'cursor:pointer;min-height:44px}',
      '.rkc-ext{margin:12px 0;padding:10px 12px;background:#eef6f8;border-left:5px solid #0f4c5c;border-radius:8px}',
      '.rkc-ext a{color:#0f4c5c;font-weight:700;font-size:1.02rem}',
      '.rkc-sello{margin:18px auto 8px;text-align:center;font-size:.8rem;color:#5b7680}',
      '.rkc-sello b{cursor:pointer;text-decoration:underline}',
      '.rkc-modal{background:#fff;border-radius:12px;padding:18px;max-width:540px;border-top:8px solid #e0a106}',
      '.rkc-modal.rojo{border-top-color:#c0392b}',
      '.rkc-modal button{background:#0f4c5c;color:#fff;border:0;border-radius:8px;padding:10px 14px;cursor:pointer;min-height:44px}',
      '.rkc-badge{display:inline-block;background:#0f4c5c;color:#fff;border-radius:6px;padding:2px 8px;font-size:.8rem;font-weight:700}',
      '@media print{body>*{display:none!important}.rkc-print,.rkc-print *{display:block!important}',
      '.rkc-print{position:absolute;left:0;top:0;width:100%;font-size:11pt}}',
      '@media (prefers-reduced-motion:reduce){.rkc-btn,.rkc-panel{transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(el('style', { id: 'rkc-css', text: css }));
  }

  /* ---------- anclajes y enlaces ---------- */
  function porId(ids) {
    var i, n;
    for (i = 0; i < ids.length; i++) {
      n = document.getElementById(ids[i]);
      if (n) return n;
    }
    for (i = 0; i < ids.length; i++) {
      try {
        n = document.querySelector('[id="' + ids[i] + '"],[data-section="' + ids[i] +
            '"],[data-view="' + ids[i] + '"],[data-tab="' + ids[i] + '"]');
      } catch (e) { n = null; }
      if (n) return n;
      try {
        n = document.querySelector('[id*="' + ids[i] + '"],[class*="' + ids[i] + '"]');
      } catch (e) { n = null; }
      if (n && (n.tagName === 'SECTION' || n.tagName === 'MAIN' || n.tagName === 'DIV' ||
                n.tagName === 'ARTICLE')) return n;
    }
    return null;
  }

  function porTexto(rx) {
    var nodos = document.querySelectorAll('h1,h2,h3,h4,h5,summary,legend,[role="tab"],caption');
    for (var i = 0; i < nodos.length; i++) {
      var t = norm(nodos[i].textContent);
      if (t && t.length < 90 && rx.test(t)) return nodos[i];
    }
    return null;
  }

  function buscarAncla(clave) {
    if (clave.indexOf('manual:') === 0) {
      var m = S.anclajesManuales[Number(clave.split(':')[1])];
      if (!m) return null;
      var n = m.id ? document.getElementById(m.id) : null;
      if (!n) {
        var todos = document.querySelectorAll('h1,h2,h3,h4,h5,summary,legend,[role="tab"]');
        for (var i = 0; i < todos.length; i++) {
          if (norm(todos[i].textContent) === norm(m.texto)) { n = todos[i]; break; }
        }
      }
      return n ? { nodo: n, modo: 'afterend' } : null;
    }
    var cfg = CFG.anclajes[clave];
    if (!cfg) return null;
    var n2 = porId(cfg.ids);
    if (n2) return { nodo: n2, modo: 'append' };
    n2 = porTexto(cfg.texto);
    if (n2) return { nodo: n2, modo: 'afterend' };
    return null;
  }

  function cajaEnlace(clave) {
    return el('div', { 'class': 'rkc-ext', 'data-rkc-enlace': clave, role: 'note', 'aria-label': 'Enlace de interés' },
      '🔗 <a href="' + CFG.enlace.url + '" target="_blank" rel="noopener noreferrer" title="' +
      CFG.enlace.titulo + '">' + CFG.enlace.texto + '</a>' +
      ' <span style="font-size:.9em;color:#4a6b74">· programa de rehabilitación cardíaca</span>');
  }

  function inyectarEnlaces() {
    if (!CFG.enlace || !CFG.enlace.url) return;
    var diana = CFG.enlace.where.slice();
    for (var i = 0; i < S.anclajesManuales.length; i++) diana.push('manual:' + i);
    diana.forEach(function (clave) {
      var a = buscarAncla(clave);
      if (!a) { ESTADO[clave] = 'no encontrado'; return; }
      var cont = a.modo === 'append'
        ? a.nodo
        : (a.nodo.closest('section,article,[role="tabpanel"],main,div') || a.nodo.parentNode || a.nodo);
      if (!cont) { ESTADO[clave] = 'sin contenedor'; return; }
      if (cont.querySelector('[data-rkc-enlace]')) { ESTADO[clave] = 'ya puesto'; return; }
      if (a.modo === 'afterend') {
        if (a.nodo.getAttribute('data-rkc-after')) { ESTADO[clave] = 'ya puesto'; return; }
        a.nodo.setAttribute('data-rkc-after', clave);
        a.nodo.insertAdjacentElement('afterend', cajaEnlace(clave));
      } else {
        cont.appendChild(cajaEnlace(clave));
      }
      ESTADO[clave] = '✓';
    });
  }

  /* ---------- vigilante: se re-crea si la app borra sus elementos ---------- */
  function selloRevision() {
    if (document.getElementById('rkc-sello')) return;
    var d = document.querySelector('footer') || document.querySelector('main') || document.body;
    if (!d) return;
    d.appendChild(el('div', { id: 'rkc-sello', 'class': 'rkc-sello' },
      'Contenido clínico revisado: ' + CFG.revisado + ' · capa clínica v' + CFG.version +
      ' · Re-Late Kardia no es un producto sanitario · <b id="rkc-sello-b">abrir capa clínica</b>'));
    var b = document.getElementById('rkc-sello-b');
    if (b) b.onclick = function () { abrir('aval'); };
  }

  function colocarBoton() {
    var b = document.getElementById('rkc-btn');
    if (!b) return;
    var abajo = CFG.boton.abajo;
    try {
      var nodos = document.querySelectorAll('nav,footer,[class*="nav"],[class*="menu"],[class*="barra"]');
      Array.prototype.forEach.call(nodos, function (n) {
        var cs = window.getComputedStyle(n);
        if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
        var r = n.getBoundingClientRect();
        if (r.height > 30 && r.height < 170 && (window.innerHeight - r.bottom) < 10) {
          abajo = Math.max(abajo, Math.round(r.height) + 14);
        }
      });
    } catch (e) {}
    b.style.bottom = abajo + 'px';
  }

  function vigilar() {
    if (!document.getElementById('rkc-btn')) {
      var b = el('button', { id: 'rkc-btn', 'class': 'rkc-btn', type: 'button', 'aria-label': 'Abrir capa clínica' }, '⚕️ Clínica');
      b.onclick = function () { abrir('aval'); };
      (document.body || document.documentElement).appendChild(b);
      colocarBoton();
    }
    if (!document.getElementById('rkc-css')) estilos();
    inyectarEnlaces();
    selloRevision();
  }

  /* ---------- lectura de datos de la app (solo lectura) ---------- */
  var RE = {
    pas: /^(pas|sistolica|sys|presionsistolica)$/,
    pad: /^(pad|diastolica|dia|presiondiastolica)$/,
    fc: /^(fc|pulso|hr|bpm|frecuenciacardiaca|frecard|ritmo)$/,
    peso: /^(peso|weight|kg)$/,
    per: /^(perimetro|cintura|waist|perimetroabdominal)$/,
    glu: /^(glucemia|glucose|glucosa|azucar)$/,
    col: /^(colesterol|total|chol)$/,
    ldl: /^(ldl|colesteroldl)$/
  };

  /* La clave maestra de la app. Se nombra aquí para poder protegerla. */
  var CLAVE_APP = 'relate_kardia_v2';

  /* D1 · claves que NO son datos clínicos.
   Sin este filtro el barrido leía los backups y las claves heredadas de v1:
   cada medición aparecía hasta 4 veces en el resumen de 30 días, en los avisos
   y en el CSV exportado.
   Se mantiene el escaneo genérico (no una lista blanca) para que los módulos
   nuevos sigan viéndose sin tocar este archivo.

   D21 · CORRECCIÓN DE LA REGRESIÓN QUE METIÓ EL PROPIO D1 (2026-12-10).
   La versión anterior decía:  ^(relate_kardia_v2(_bak\d*)?|...)$
   El grupo (_bak\d*)? es OPCIONAL, así que la expresión también casaba con
   'relate_kardia_v2' a secas: la clave maestra quedaba excluida y el resumen
   devolvía 0 registros con datos reales delante. Ahora se excluye sólo la clave
   con sufijo ('relate_kardia_v2_' + algo), que es lo que son los backups.
   Se añaden 'kco_...': son las instantáneas del módulo de copias y duplicarían
   el conteo exactamente igual que los _bak. */
  var NO_ES_DATO = /^(relate_kardia_v2_.+|relate_kardia_v1|relate_kardia_extra_v1|relate_kardia_actividad_extra_v1|relate_tema|relate_pin|relate_escala|relate_sos_flotante|kvbeta(_prev)?|kco_.+|setItem)$/;

  function esClaveDeDatos(k) {
    if (!k) return false;
    /* D21 · seguro: la clave maestra NUNCA se descarta, pase lo que pase
       con el regex de arriba. Este fallo no puede volver a ser silencioso. */
    if (k === CLAVE_APP) return true;
    if (k === CFG.claveAlmacen) return false;
    return !NO_ES_DATO.test(k);
  }

  /* D21 · contabilidad del barrido, para enseñarla en el panel. */
  var ESCANEO = { claves: 0, leidas: [], excluidas: [] };

  function extraerRegistros() {
    var regs = [];
    ESCANEO = { claves: 0, leidas: [], excluidas: [] };
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        ESCANEO.claves++;
        if (!esClaveDeDatos(k)) { ESCANEO.excluidas.push(k); continue; }
        var raw = localStorage.getItem(k);

        if (!raw || raw.length < 4 || (raw.charAt(0) !== '{' && raw.charAt(0) !== '[')) continue;
        ESCANEO.leidas.push(k);
        var data; try { data = JSON.parse(raw); } catch (e) { continue; }
        barrer(data, regs, 0);
      }
    } catch (e) {}
    return regs;
  }

  function barrer(nodo, out, prof) {
    if (prof > 6 || !nodo || typeof nodo !== 'object') return;
    if (Array.isArray(nodo)) {
      for (var i = 0; i < nodo.length && i < 4000; i++) barrer(nodo[i], out, prof + 1);
      return;
    }
    var r = {}, k, kk, f, v;
    for (k in nodo) {
      v = nodo[k];
      if (v && typeof v === 'object') continue;
      kk = norm(k).replace(/[^a-z0-9]/g, '');
      for (f in RE) if (RE[f].test(kk) && !(f in r)) r[f] = num(v);
    }
    var hay = false;
    for (var g in r) if (isFinite(r[g])) hay = true;
    if (hay) { r.fecha = fechaDe(nodo); out.push(r); }
    for (k in nodo) if (nodo[k] && typeof nodo[k] === 'object') barrer(nodo[k], out, prof + 1);
  }

  var CACHE = [];
  function refrescar() { CACHE = extraerRegistros(); }

  /* D21 · canario + transparencia. Si hay expediente y no se lee, lo dice. */
  function bloqueDiagnostico() {
    var appGuardada = false;
    try { appGuardada = localStorage.getItem(CLAVE_APP) != null; } catch (e) {}
    var appExcluida = ESCANEO.excluidas.indexOf(CLAVE_APP) >= 0;

    var cab = '';
    if (appExcluida) {
      cab = '<div class="rkc-rojo"><p><strong>Fallo interno de la capa clínica.</strong> ' +
        'La app tiene expediente guardado, pero este módulo lo está descartando: ' +
        '<strong>el resumen de esta pantalla no es fiable</strong>. Comunícalo a quien mantiene la app ' +
        'citando la versión ' + CFG.version + '.</p></div>';
    } else if (appGuardada && CACHE.length === 0) {
      cab = '<div class="rkc-aviso"><p>Hay expediente en este dispositivo pero no se ha encontrado ninguna ' +
        'medición legible. Si tú ves mediciones en <em>Constantes → Historial</em>, avisa a quien mantiene ' +
        'la app (versión ' + CFG.version + ').</p></div>';
    } else if (!appGuardada) {
      cab = '<div class="rkc-aviso"><p>No hay expediente de la app en este navegador. Es normal en una ' +
        'ventana de incógnito o en otro dispositivo: <strong>los datos no viajan solos</strong>, hay que ' +
        'traerlos con una copia de seguridad.</p></div>';
    }

    var lista = '<details style="margin:10px 0"><summary style="cursor:pointer;font-size:.9em;color:#4a6b74">' +
      'Transparencia: qué datos se han leído (' + ESCANEO.claves + ' claves en este navegador)</summary>' +
      '<p style="font-size:.85em">Leídas: ' + (ESCANEO.leidas.length
        ? '<code>' + ESCANEO.leidas.map(esc).join('</code>, <code>') + '</code>' : 'ninguna') +
      '<br>Descartadas (backups, copias, tema, PIN…): ' + (ESCANEO.excluidas.length
        ? '<code>' + ESCANEO.excluidas.map(esc).join('</code>, <code>') + '</code>' : 'ninguna') +
      '</p><p style="font-size:.85em;color:#4a6b74">Sólo se listan los nombres de las claves; ' +
      'ningún valor sale de este dispositivo.</p></details>';

    return cab + lista;
  }

  /* ---------- umbrales ---------- */
  function evaluar(r) {
    var u = S.umbrales, out = [];
    if (isFinite(r.pas)) {
      if (r.pas >= u.pasAlta) out.push({ n: 'rojo', t: 'Sistólica ' + r.pas + ' ≥ ' + u.pasAlta + ' mmHg' });
      if (r.pas <= u.pasBaja) out.push({ n: 'rojo', t: 'Sistólica ' + r.pas + ' ≤ ' + u.pasBaja + ' mmHg' });
      if (r.pas > u.pasControl && r.pas < u.pasAlta) {
        out.push({ n: 'aviso', t: 'Sistólica ' + r.pas + ' por encima del objetivo de domicilio (' + u.pasControl + ')' });
      }
    }
    if (isFinite(r.pad)) {
      if (r.pad >= u.padAlta) out.push({ n: 'rojo', t: 'Diastólica ' + r.pad + ' ≥ ' + u.padAlta + ' mmHg' });
      if (r.pad > u.padControl && r.pad < u.padAlta) {
        out.push({ n: 'aviso', t: 'Diastólica ' + r.pad + ' por encima del objetivo (' + u.padControl + ')' });
      }
    }
    if (!S.betabloqueo && isFinite(r.fc)) {
      if (r.fc >= u.fcAlta) out.push({ n: 'aviso', t: 'Pulso ' + r.fc + ' ≥ ' + u.fcAlta + ' lpm en reposo' });
      if (r.fc <= u.fcBaja) out.push({ n: 'aviso', t: 'Pulso ' + r.fc + ' ≤ ' + u.fcBaja + ' lpm en reposo' });
    }
    if (isFinite(r.glu) && r.glu <= u.glucBaja) out.push({ n: 'rojo', t: 'Glucemia ' + r.glu + ' ≤ ' + u.glucBaja + ' mg/dL' });
    if (isFinite(r.peso) && r.fecha) {
      var prev = CACHE.filter(function (x) {
        return isFinite(x.peso) && x.fecha && x.fecha < r.fecha && (r.fecha - x.fecha) < 7 * 864e5;
      }).sort(function (a, b) { return b.fecha - a.fecha; })[0];
      if (prev && (r.peso - prev.peso) >= u.peso7dias) {
        out.push({ n: 'aviso', t: '+' + (r.peso - prev.peso).toFixed(1) + ' kg en 7 días (umbral ' + u.peso7dias + ')' });
      }
    }
    return out;
  }

  var ultimoAviso = 0;
  function mostrarAviso(avisos) {
    if (!avisos.length || Date.now() - ultimoAviso < 20000) return;
    ultimoAviso = Date.now();
    var rojo = avisos.some(function (a) { return a.n === 'rojo'; });
    var m = el('div', { 'class': 'rkc-overlay', role: 'alertdialog', 'aria-modal': 'true' },
      '<div class="rkc-modal' + (rojo ? ' rojo' : '') + '">' +
      '<h3 style="margin-top:0">' + (rojo ? '⚠️ Valor fuera del rango acordado' : 'ℹ️ Valor para revisar con tu equipo') + '</h3>' +
      '<ul>' + avisos.map(function (a) { return '<li>' + a.t + '</li>'; }).join('') + '</ul>' +
      '<p style="font-size:.95em">' + (rojo
        ? 'Si tienes <strong>dolor en el pecho, falta de aire marcada, mareo o desmayo</strong>, llama al <strong>112</strong> ahora. Si te encuentras bien, contacta con tu equipo en las próximas horas.'
        : 'Esto no es un diagnóstico. Queda anotado y aparecerá en tu informe de 30 días.') + '</p>' +
      '<p style="text-align:right"><button class="rkc-x">Entendido</button></p></div>');
    document.body.appendChild(m);
    m.querySelector('.rkc-x').onclick = function () { m.remove(); };
  }

  var vistos = {}, ultimaConta = -1;
  function revisarRecientes() {
    refrescar();
    if (ultimaConta < 0) { ultimaConta = CACHE.length; return; }
    if (CACHE.length <= ultimaConta) { ultimaConta = CACHE.length; return; }
    ultimaConta = CACHE.length;
    var ahora = Date.now();
    for (var i = CACHE.length - 1; i >= 0 && i > CACHE.length - 20; i--) {
      var r = CACHE[i];
      var f = (r.fecha ? r.fecha.getTime() : 'x') + '|' + r.pas + '|' + r.pad + '|' + r.fc + '|' + r.peso + '|' + r.glu;
      if (vistos[f]) continue;
      vistos[f] = 1;
      if (r.fecha && (ahora - r.fecha.getTime() > 15 * 60 * 1000)) continue;
      var a = evaluar(r);
      if (a.length) { mostrarAviso(a); break; }
    }
  }

  function hookAlmacen() {
    var original = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (k, v) {
      original(k, v);
      if (k === CFG.claveAlmacen) return;
      try { setTimeout(revisarRecientes, 400); } catch (e) {}
    };
  }

  /* ---------- coherencia de datos (no interfiere con tu guardado) ---------- */
  function tipoCampo(inp) {
    var id = norm((inp.id || '') + ' ' + (inp.name || '')).replace(/[^a-z0-9 ]/g, '').replace(/ /g, '');
    var lab = '';
    try {
      if (inp.id) { var l = document.querySelector('label[for="' + inp.id + '"]'); if (l) lab = norm(l.textContent); }
      if (!lab && inp.closest) { var f = inp.closest('div,fieldset,li,tr'); if (f) lab = norm(f.textContent).slice(0, 70); }
    } catch (e) {}
    var t = id + ' ' + lab.replace(/ /g, '');
    if (/sistol|\bpas\b/.test(t)) return 'pas';
    if (/diastol|\bpad\b/.test(t)) return 'pad';
    if (/pulso|\bfc\b|cardiac|ritmo|\bhr\b|\bbpm\b/.test(t)) return 'fc';
    if (/peso|\bkg\b|weight/.test(t)) return 'peso';
    if (/perimet|cintura|abdominal|waist/.test(t)) return 'per';
    if (/glucem|glucosa|azucar|glucose/.test(t)) return 'glu';
    if (/ldl/.test(t)) return 'ldl';
    if (/colec|chol/.test(t)) return 'col';
    return null;
  }

  var NOMBRES = { pas: 'sistólica', pad: 'diastólica', fc: 'pulso', peso: 'peso',
                  per: 'perímetro', glu: 'glucemia', col: 'colesterol', ldl: 'LDL' };
  /* D4 · el nombre de la clave no se deriva del tipo con toUpperCase():
     'rango'+PESO ≠ rangoPeso, 'rango'+PER ≠ rangoPerim, 'rango'+GLU ≠ rangoGluc,
     'rango'+COL ≠ rangoCol. Cuatro campos se validaban en silencio. */
  var CLAVE_RANGO = { pas:'rangoPAS', pad:'rangoPAD', fc:'rangoFC', peso:'rangoPeso',
                      per:'rangoPerim', glu:'rangoGluc', col:'rangoCol', ldl:'rangoLDL' };

  function validarFormulario(form) {
    var V = CFG.validacion, probs = [], vals = {};
    Array.prototype.forEach.call(form.querySelectorAll('input,select,textarea'), function (inp) {
      if (inp.type === 'checkbox' || inp.type === 'radio' || inp.type === 'hidden') return;
      var tipo = tipoCampo(inp);
      if (!tipo || inp.value === '') return;
      var v = num(inp.value);
      if (!isFinite(v)) { probs.push('El campo de ' + NOMBRES[tipo] + ' no contiene un número válido.'); return; }
      vals[tipo] = v;
            var rg = V[CLAVE_RANGO[tipo]];

      if (rg && (v < rg[0] || v > rg[1])) {
        probs.push(NOMBRES[tipo] + ' = ' + v + ': fuera de lo fisiológicamente posible (' + rg[0] + '–' + rg[1] + ').');
      }
    });
    if (isFinite(vals.pas) && isFinite(vals.pad) && vals.pas <= vals.pad) {
      probs.push('La sistólica (' + vals.pas + ') no puede ser menor o igual que la diastólica (' + vals.pad + ').');
    }
    return probs;
  }

  function avisoCoherencia(probs, bloqueo) {
    var m = el('div', { 'class': 'rkc-overlay', role: 'alertdialog', 'aria-modal': 'true' },
      '<div class="rkc-modal"><h3 style="margin-top:0">🔎 Coherencia de los datos</h3>' +
      '<ul>' + probs.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>' +
      '<p style="font-size:.95em;color:#4a6b74">Comprobación automática. ' +
      (bloqueo ? 'El guardado se ha detenido hasta corregirlo (puedes cambiarlo en Umbrales).'
                : 'El registro se ha guardado con normalidad; solo queríamos que lo revisaras.') + '</p>' +
      '<p style="text-align:right"><button class="rkc-x">' + (bloqueo ? 'Corregir' : 'Vale') + '</button></p></div>');
    document.body.appendChild(m);
    m.querySelector('.rkc-x').onclick = function () { m.remove(); };
  }

  function hookValidacion() {
    document.addEventListener('submit', function (ev) {
      if (!S.validacion || ev.defaultPrevented) return;
      var form = ev.target;
      if (!form || form.tagName !== 'FORM' || (form.closest && form.closest('#rkc-root'))) return;
      var probs = validarFormulario(form);
      if (!probs.length) return;
      if (S.bloquear) { ev.preventDefault(); avisoCoherencia(probs, true); }
      else { setTimeout(function () { avisoCoherencia(probs, false); }, 60); }
    }, true);
  }

  /* ---------- contenido clínico ---------- */
  var HTML = {};

  HTML.aval = [
    '<h3>Fuentes y aval del contenido</h3>',
    '<p>Las recomendaciones se apoyan en documentos de sociedades científicas, con versión y fecha de revisión para que cualquier profesional pueda auditarlas.</p>',
    '<table class="rkc-tabla"><tr><th>Documento</th><th>Ámbito</th><th>Qué aporta a la app</th></tr>',
    '<tr><td>Guía ESC de prevención cardiovascular en la práctica clínica (2021)</td><td>Sociedad Europea de Cardiología</td>',
    '<td>150–300 min/semana de actividad moderada (o 75–150 vigorosa) + fuerza 2 días/semana · sal &lt;5 g/día · fibra 30–45 g/día · evaluación de factores psicosociales</td></tr>',
    '<tr><td>Guía ESC/EAS de dislipidemias (2019, actualización 2023)</td><td>ESC / Aterosclerosis</td>',
    '<td>LDL en muy alto riesgo: &lt;55 mg/dL (1,4 mmol/L) y reducción ≥50 %</td></tr>',
    '<tr><td>Guía ESC de insuficiencia cardíaca (2021)</td><td>ESC</td><td>Ganancia rápida de peso como señal de consulta</td></tr>',
    '<tr><td>Documentos SECCIP</td><td>Sociedad Española de Cardiología</td><td>Fases de la rehabilitación cardíaca y estructura de la sesión</td></tr>',
    '<tr><td>Directrices OMS sobre actividad física (2020)</td><td>OMS</td><td>Marco de actividad y sedentarismo</td></tr>',
    '<tr><td>Lista STRIDE BP</td><td>STRIDE BP</td><td>Verificación del tensiómetro del paciente</td></tr>',
    '<tr><td>Guías de Bellvitge, CHUS, Fundación Española del Corazón, Regional de Málaga</td><td>España</td>',
    '<td>Lenguaje y recomendaciones ya visibles en las secciones de la app</td></tr></table>',
    '<p style="font-size:.9em;color:#4a6b74">Revisión del contenido clínico: <strong>' + CFG.revisado + '</strong>. Los objetivos acordados con tu equipo tienen prioridad sobre cualquier valor de referencia.</p>',
    '<h3>Estado del software</h3>',
    '<div class="rkc-aviso"><p><strong>No es un producto sanitario.</strong> Re-Late Kardia es una herramienta de registro, ',
    'educación y apoyo a la adherencia. No diagnostica, no calcula riesgo cardiovascular (el SCORE2 requiere analítica y ',
    'criterio clínico), no ajusta tratamiento y no emite alertas automáticas a tu centro. Su finalidad es ',
    '<em>facilitar el trabajo del equipo sanitario</em> ya implicado en tu proceso.</p></div>',
    '<h3>Protección de datos</h3>',
    '<p>Los datos se guardan <strong>en este dispositivo</strong>: sin servidores, cuentas ni analíticas. ',
    'Si compartes o imprimes un informe, la información sale del dispositivo bajo tu control. ',
    'El PIN es una barrera de acceso local, <strong>no un cifrado</strong>. ',
    'Aviso: el navegador puede borrar estos datos si limpias su almacenamiento → exporta una copia semanal.</p>',
    '<h3>Limitaciones conocidas</h3>',
    '<ul><li>Un solo dispositivo: no es telemonitorización; el dato llega a la consulta si el paciente lo lleva.</li>',
    '<li>Sin integración con historia clínica, tensiómetros, wearables ni ECG.</li>',
    '<li>Sin trazabilidad multiusuario ni firma electrónica del profesional.</li>',
    '<li>Sesgo de autoregistro: quien lo cumple ya es más adherente de base.</li></ul>'
  ].join('');

  HTML.protocolo = [
    '<h3>Protocolo de toma de constantes</h3>',
    '<p>La tensión de domicilio solo es interpretable con buena técnica. Marca lo cumplido hoy (orientativo, no bloquea el guardado).</p>',
    '<ul style="list-style:none;padding-left:0">' +
    ['Sentado 5 minutos, espalda apoyada, pies en el suelo',
     'Brazo desnudo y apoyado a la altura del corazón',
     'Manguito del tamaño correcto (uno pequeño sobreestima)',
     'Sin cafeína, tabaco ni ejercicio en los 30 minutos previos',
     'Sin hablar durante la medición',
     '<strong>Dos tomas separadas 1 minuto</strong> (guardar la media)',
     'Por la mañana <strong>antes de la medicación</strong> y por la noche',
     'Dispositivo en la lista de validados STRIDE BP'].map(function (t, i) {
      return '<li><label style="display:flex;gap:8px;font-weight:400">' +
        '<input type="checkbox" data-rkc-chk="' + i + '" style="width:22px;height:22px"> ' + t + '</label></li>';
    }).join('') + '</ul>',
    '<p><button id="rkc-copia">Copiar protocolo para la hoja del paciente</button></p>',
    '<h3>Referencias de interpretación</h3>',
    '<table class="rkc-tabla"><tr><th>Métrica</th><th>Referencia</th><th>Fuente</th></tr>',
    '<tr><td>Tensión de domicilio (AMPA)</td><td>Normal &lt;135/85 mmHg (en consulta 140/90)</td><td>Guías de HTA / ESC</td></tr>',
    '<tr><td>LDL muy alto riesgo</td><td>&lt;55 mg/dL (1,4 mmol/L) y ≥50 % de reducción</td><td>ESC/EAS</td></tr>',
    '<tr><td>Sal</td><td>&lt;5 g/día (≈2 g de sodio)</td><td>OMS · ESC 2021</td></tr>',
    '<tr><td>Fibra</td><td>30–45 g/día</td><td>ESC 2021</td></tr>',
    '<tr><td>Aeróbico</td><td>150–300 min/semana moderado</td><td>OMS · ESC 2021</td></tr>',
    '<tr><td>Fuerza</td><td>2 días/semana, 8–10 ejercicios, 10–15 repeticiones, sin aguantar la respiración</td><td>ESC 2021</td></tr>',
    '<tr><td>Cintura/talla</td><td>&lt;0,5 (cintura &lt;94/102 cm varón, &lt;80/88 cm mujer)</td><td>ESC 2021</td></tr>',
    '<tr><td>Borg activo</td><td>11–13 + poder hablar</td><td>SECCIP · guías de RC</td></tr></table>',
    '<p style="font-size:.9em;color:#4a6b74">Puedes comprobar tu tensiómetro en <a href="https://www.stridebp.org" target="_blank" rel="noopener">stridebp.org</a>. ',
    'Si no está validado, coméntalo con tu enfermera: es la causa más frecuente de datos mal interpretados.</p>'
  ].join('');

  function bbTexto() {
    return S.betabloqueo
      ? '<div class="rkc-ok"><p><span class="rkc-badge">ACTIVO</span> Con este modo:</p><ul>' +
        '<li>El criterio de intensidad es <strong>Borg 11–13 + test del habla</strong>, no la frecuencia cardíaca.</li>' +
        '<li>Pulsos de 50–60 lpm en reposo se consideran <strong>objetivo del tratamiento</strong>: no se avisará por pulso.</li>' +
        '<li>Añade unos 5 minutos extra de vuelta a la calma: la recuperación es más lenta.</li></ul></div>'
      : '<div class="rkc-aviso"><p>Modo desactivado: se aplican avisos por pulso en reposo.</p></div>';
  }

  HTML.betabloqueo = [
    '<h3>Modo betabloqueante / ivabradina</h3>',
    '<p>Con <strong>bisoprolol, carvedilol, metoprolol, nebivolol, atenolol o ivabradina</strong> la frecuencia cardíaca está ',
    'rebajada por fármaco: las zonas objetivo calculadas con FC <strong>subestiman tu esfuerzo real</strong>.</p>',
    '<div class="rkc-fila"><label for="rkc-bb">Tomo betabloqueante o ivabradina</label>',
    '<input type="checkbox" id="rkc-bb" style="width:24px;height:24px"' + (S.betabloqueo ? ' checked' : '') + '></div>',
    '<div id="rkc-bb-info">' + bbTexto() + '</div>',
    '<h3>Criterios de parada durante el ejercicio</h3>',
    '<div class="rkc-rojo"><p><strong>Detén la sesión y avisa a tu equipo</strong> si aparece:</p><ul>' +
    '<li>Dolor o presión en pecho, mandíbula o brazo</li>' +
    '<li>Falta de aire desproporcionada que no mejora al bajar el ritmo</li>' +
    '<li>Mareo, visión borrosa o sensación de desmayo</li>' +
    '<li>Palpitaciones sostenidas o pulso irregular nuevo</li>' +
    '<li>Náuseas, sudor frío o palidez</li>' +
    '<li>Calambres en pantorrillas que obligan a parar</li></ul></div>',
    '<h3>Antes de empezar</h3>',
    '<ul><li>¿Tensión muy alta o muy baja hoy? → sesión suave o consulta.</li>' +
    '<li>¿Fiebre o infección activa? → no entrenes hasta 48 h sin fiebre.</li>' +
    '<li>¿Vuelves tras un parón largo? → baja un nivel de Borg respecto a tu último registro.</li></ul>',
    '<h3>Sustancias a vigilar</h3>',
    '<table class="rkc-tabla"><tr><th>Sustancia</th><th>Efecto cardiovascular</th></tr>' +
    '<tr><td>Ibuprofeno, naproxeno y otros AINE</td><td>Suben la tensión, retienen sodio e interfieren con la antiagregación</td></tr>' +
    '<tr><td>Descongestionantes nasales (pseudoefedrina, fenilefrina)</td><td>Suben tensión y pulso</td></tr>' +
    '<tr><td>Regaliz</td><td>Hipertensión y bajada de potasio</td></tr>' +
    '<tr><td>Antiácidos con sodio</td><td>Carga de sodio relevante</td></tr>' +
    '<tr><td>Pomelo</td><td>Puede elevar la concentración de algunas estatinas y de amlodipino</td></tr>' +
    '<tr><td>Suplementos energéticos o "quema-grasa"</td><td>Causa frecuente de taquicardia y tensión alta sin explicación</td></tr>' +
    '<tr><td>Potasio (plátano, tomate, legumbres, sales dietéticas)</td><td>Consultar si tomas IECA/ARA-II, espironolactona o hay enfermedad renal</td></tr></table>'
  ].join('');

  HTML.umbrales = (function () {
    var c = [['pasAlta', 'Sistólica por encima de (mmHg)'], ['pasBaja', 'Sistólica por debajo de (mmHg)'],
             ['padAlta', 'Diastólica por encima de (mmHg)'], ['fcAlta', 'Pulso por encima de (lpm)'],
             ['fcBaja', 'Pulso por debajo de (lpm)'], ['glucBaja', 'Glucemia por debajo de (mg/dL)'],
             ['peso7dias', 'Ganancia de peso en 7 días (kg)'],
             ['pasControl', 'Objetivo de domicilio · sistólica'], ['padControl', 'Objetivo de domicilio · diastólica']];
    return '<h3>Umbrales de aviso</h3>' +
      '<p>Estos valores los puede fijar tu cardiólogo, enfermera o fisioterapeuta. Dos niveles: ' +
      '<em>aviso</em> (coméntalo en la revisión) y <em>urgente</em> (contacta hoy o 112 según síntomas).</p>' +
      c.map(function (x) {
        return '<div class="rkc-fila"><label for="rkc-u-' + x[0] + '">' + x[1] + '</label>' +
          '<input type="number" id="rkc-u-' + x[0] + '" data-u="' + x[0] + '" value="' + S.umbrales[x[0]] + '" step="1"></div>';
      }).join('') +
      '<div class="rkc-fila"><label for="rkc-val">Comprobación de coherencia al escribir</label>' +
      '<input type="checkbox" id="rkc-val" style="width:24px;height:24px"' + (S.validacion ? ' checked' : '') + '></div>' +
      '<div class="rkc-fila"><label for="rkc-blk">Bloquear valores imposibles (en lugar de solo avisar)</label>' +
      '<input type="checkbox" id="rkc-blk" style="width:24px;height:24px"' + (S.bloquear ? ' checked' : '') + '></div>' +
      '<p><button id="rkc-guardaru">Guardar umbrales</button> ' +
      '<button id="rkc-resetu" style="background:#e8eef0;border:1px solid #9bbcc5;color:#111">Volver a valores por defecto</button></p>';
  })();

  HTML.diccionario = [
    '<h3>Diccionario de datos</h3>',
    '<p>Variables que registra la app, para que el informe sea interpretable por cualquier profesional y exportable a registro o investigación.</p>',
    '<table class="rkc-tabla"><tr><th>Variable</th><th>Tipo</th><th>Unidad</th><th>Valores permitidos</th><th>Sección</th></tr>' +
    '<tr><td>fecha_hora</td><td>ISO 8601</td><td>—</td><td>con zona horaria</td><td>todas</td></tr>' +
    '<tr><td>pas / pad</td><td>entero</td><td>mmHg</td><td>60–260 / 30–160 · pas &gt; pad</td><td>Constantes</td></tr>' +
    '<tr><td>pulso</td><td>entero</td><td>lpm</td><td>25–220</td><td>Constantes</td></tr>' +
    '<tr><td>peso</td><td>decimal</td><td>kg</td><td>25–250</td><td>Constantes</td></tr>' +
    '<tr><td>perimetro_abdominal</td><td>decimal</td><td>cm</td><td>40–200</td><td>Constantes</td></tr>' +
    '<tr><td>glucemia</td><td>entero</td><td>mg/dL</td><td>20–800 · indicar capilar/venosa</td><td>Constantes</td></tr>' +
    '<tr><td>colesterol_total / ldl</td><td>entero</td><td>mg/dL o mmol/L</td><td>indicar unidad y fecha de analítica</td><td>Constantes</td></tr>' +
    '<tr><td>momento_toma</td><td>enum</td><td>—</td><td>antes_medicacion · manana · noche</td><td>Constantes (recomendado)</td></tr>' +
    '<tr><td>brazo / manguito</td><td>enum</td><td>—</td><td>derecho · izquierdo · S/M/L</td><td>Constantes (recomendado)</td></tr>' +
    '<tr><td>tomada</td><td>enum</td><td>—</td><td>si · no_motivo · no_recuerdo · fuera_de_casa</td><td>Medicación</td></tr>' +
    '<tr><td>adherencia_30d</td><td>porcentaje</td><td>%</td><td>tomadas / esperadas</td><td>Medicación</td></tr>' +
    '<tr><td>bor</td><td>entero</td><td>6–20</td><td>11–13 = moderada</td><td>Actividad</td></tr>' +
    '<tr><td>test_habla</td><td>enum</td><td>—</td><td>conversacion · frases · palabras</td><td>Actividad</td></tr>' +
    '<tr><td>minutos_actividad</td><td>entero</td><td>min</td><td>objetivo ≥150/semana</td><td>Actividad</td></tr>' +
    '<tr><td>distancia_paseo</td><td>entero</td><td>m</td><td>—</td><td>Actividad</td></tr>' +
    '<tr><td>animo</td><td>entero</td><td>1–5</td><td>1 muy bajo · 5 muy bueno</td><td>Emociones</td></tr>' +
    '<tr><td>sueno_horas</td><td>decimal</td><td>h</td><td>recomendado 7–9</td><td>Emociones</td></tr>' +
    '<tr><td>objetivo_acordado</td><td>texto + fecha + profesional</td><td>—</td><td>trazable por rol</td><td>Mis datos y objetivos / informe</td></tr></table>',
    '<h3>Exportación</h3>',
    '<p>La app ya genera una <strong>copia de seguridad JSON</strong>. Para el equipo sanitario el formato útil es ' +
    '<strong>CSV</strong> (una fila por registro), porque se importa en hoja de cálculo o en un registro de rehabilitación ' +
    'cardíaca. Genéralo desde la pestaña <em>Resumen</em>.</p>'
  ].join('');

  function htmlEnlaces() {
    var filas = [];
    CFG.enlace.where.forEach(function (k) {
      filas.push('<tr><td>' + k + '</td><td>' + (ESTADO[k] || 'sin comprobar') + '</td>' +
        '<td style="font-size:.85em">' + CFG.anclajes[k].ids.slice(0, 4).join(', ') + '</td></tr>');
    });
    S.anclajesManuales.forEach(function (m, i) {
      filas.push('<tr><td>manual: ' + (m.texto || m.id) + '</td><td>' + (ESTADO['manual:' + i] || 'sin comprobar') +
        '</td><td><button data-del="' + i + '" style="background:#fdeeec;border:1px solid #c0392b;color:#8e2a1e;border-radius:6px;padding:6px 10px;cursor:pointer;min-height:40px">quitar</button></td></tr>');
    });
    return '<h3>Enlace a ' + CFG.enlace.texto + '</h3>' +
      '<p>Estado de la colocación automática. Si algo aparece como <em>no encontrado</em>, usa la lista de abajo y ' +
      'pulsa <strong>🔗 aquí</strong> junto al titular de la sección donde quieras el enlace: se recuerda en este dispositivo.</p>' +
      '<table class="rkc-tabla"><tr><th>Destino</th><th>Estado</th><th>Ids probados</th></tr>' + filas.join('') + '</table>' +
      '<p><a href="' + CFG.enlace.url + '" target="_blank" rel="noopener">🔗 ' + CFG.enlace.url + '</a> (siempre disponible aquí)</p>' +
      '<h3>Secciones detectadas en pantalla</h3>' +
      '<p style="font-size:.9em;color:#4a6b74">Titulares e ids que la capa clínica ve ahora mismo en la app.</p>' +
      '<p><button id="rkc-mapear">Volver a detectar secciones</button></p><div id="rkc-mapa"></div>';
  }

  function htmlMapa() {
    var vistosTxt = {}, out = [];
    var nodos = document.querySelectorAll('h1,h2,h3,h4,h5,summary,legend,[role="tab"],nav a,nav button');
    Array.prototype.forEach.call(nodos, function (n) {
      var t = (n.textContent || '').trim().replace(/\s+/g, ' ');
      if (!t || t.length > 60 || vistosTxt[t]) return;
      vistosTxt[t] = 1;
      var cont = null; try { cont = n.closest('[id]'); } catch (e) {}
      out.push('<tr><td>' + t.replace(/</g, '&lt;') + '</td><td style="font-size:.85em">' +
        n.tagName.toLowerCase() + (cont && cont.id ? ' · #' + cont.id : '') + '</td>' +
        '<td><button data-add="' + t.replace(/"/g, '&quot;') +
        '" style="background:#0f4c5c;color:#fff;border:0;border-radius:6px;padding:6px 10px;cursor:pointer;min-height:40px">🔗 aquí</button></td></tr>');
    });
    return out.length
      ? '<table class="rkc-tabla"><tr><th>Titular</th><th>Dónde</th><th>Enlace</th></tr>' + out.join('') + '</table>'
      : '<p>No he encontrado titulares visibles. Cambia de sección en la app y pulsa "Volver a detectar".</p>';
  }

  function htmlResumen() {
    refrescar();
    var corte = Date.now() - 30 * 864e5;
    var tens = CACHE.filter(function (r) { return (isFinite(r.pas) || isFinite(r.pad)) && r.fecha && r.fecha.getTime() >= corte; });
    var ps = tens.map(function (r) { return r.pas; }).filter(isFinite);
    var pd = tens.map(function (r) { return r.pad; }).filter(isFinite);
    var ok = tens.filter(function (r) {
      return isFinite(r.pas) && r.pas < S.umbrales.pasControl && (!isFinite(r.pad) || r.pad < S.umbrales.padControl);
    });
       var pesos = CACHE.filter(function (r) { return isFinite(r.peso) && r.fecha && r.fecha.getTime() >= corte; })
                     .sort(function (a, b) { return a.fecha - b.fecha; });

    var avisos = [];
    CACHE.filter(function (r) { return r.fecha && r.fecha.getTime() >= corte; }).forEach(function (r) {
      evaluar(r).forEach(function (a) { avisos.push({ f: r.fecha, t: a.t }); });
    });
    var f = function (v, d) { return isFinite(v) ? v.toFixed(d == null ? 0 : d) : '—'; };
    return '<h3>Resumen de los últimos 30 días</h3>' +
      '<p style="font-size:.9em;color:#4a6b74">Calculado leyendo lo que ya hay guardado en este dispositivo (no escribe nada).</p>' +
      bloqueDiagnostico() +
      '<table class="rkc-tabla"><tr><th>Parámetro</th><th>Valor</th><th>Lectura</th></tr>' +
      '<tr><td>Registros encontrados</td><td>' + CACHE.length + '</td><td>calidad del dato</td></tr>' +
      '<tr><td>Lecturas de tensión</td><td>' + tens.length + '</td><td>' + (tens.length >= 12 ? 'suficientes para una media interpretable' : 'pocas: conviene 2 tomas/día varios días') + '</td></tr>' +
      '<tr><td>Media sistólica / diastólica</td><td>' + f(media(ps)) + ' / ' + f(media(pd)) + ' mmHg</td><td>objetivo ' + S.umbrales.pasControl + '/' + S.umbrales.padControl + '</td></tr>' +
      '<tr><td>% de lecturas en objetivo</td><td>' + f(tens.length ? ok.length / tens.length * 100 : NaN) + ' %</td><td>métrica que usa tu cardiólogo</td></tr>' +
      '<tr><td>Peso</td><td>' + f(pesos.length ? pesos[0].peso : NaN, 1) + ' → ' + f(pesos.length ? pesos[pesos.length - 1].peso : NaN, 1) + ' kg</td><td>' + (pesos.length > 1 && (pesos[pesos.length - 1].peso - pesos[0].peso) >= S.umbrales.peso7dias ? '⚠️ ganancia ≥' + S.umbrales.peso7dias + ' kg' : 'estable') + '</td></tr>' +
      '<tr><td>Betabloqueo declarado</td><td>' + (S.betabloqueo ? 'SÍ' : 'no') + '</td><td>' + (S.betabloqueo ? 'se usan Borg y test del habla' : '—') + '</td></tr></table>' +
      (avisos.length ? '<h3>Señales registradas</h3><ul>' + avisos.slice(-12).map(function (a) {
        return '<li>' + a.f.toLocaleDateString('es-ES') + ' · ' + a.t + '</li>';
      }).join('') + '</ul>' : '<div class="rkc-ok"><p>Sin señales por umbral en el periodo.</p></div>') +
      '<p><button id="rkc-print">Imprimir / PDF</button> ' +
      '<button id="rkc-csv" style="background:#e8eef0;border:1px solid #9bbcc5;color:#111">Exportar CSV</button></p>';
  }

  HTML.ayuda = [
    '<h3>Cómo abrir esta capa</h3>',
    '<ul><li>Botón <strong>⚕️ Clínica</strong> (abajo a la derecha, por encima del menú).</li>' +
    '<li>Tocando el texto <b>abrir capa clínica</b> del pie de página.</li>' +
    '<li>Con <strong>Alt + Shift + C</strong>, o añadiendo <code>?clinica=1</code> a la dirección.</li>' +
    '<li>En la consola del navegador, escribiendo <code>__RKC</code> compruebas que está cargada.</li></ul>',
    '<h3>Qué hay en cada pestaña</h3>',
    '<table class="rkc-tabla"><tr><th>Pestaña</th><th>Contenido</th></tr>' +
    '<tr><td>Aval científico</td><td>Fuentes, estado del software, protección de datos, limitaciones</td></tr>' +
    '<tr><td>Protocolo</td><td>Checklist de toma de constantes y tabla de referencias</td></tr>' +
    '<tr><td>Betabloqueo y seguridad</td><td>Modo betabloqueante, criterios de parada, sustancias a vigilar</td></tr>' +
    '<tr><td>Umbrales</td><td>Valores de aviso editables y validación de coherencia</td></tr>' +
    '<tr><td>Resumen</td><td>Media de tensión, % en objetivo, señales, imprimir y CSV</td></tr>' +
    '<tr><td>Diccionario</td><td>Variables, tipos, unidades y exportación</td></tr>' +
    '<tr><td>Enlaces</td><td>Dónde se ha puesto el enlace a re-late.es y colocación manual</td></tr></table>',
    '<h3>Transparencia</h3>',
    '<p>Módulo complementario: no sustituye a la app ni a tu equipo. Versión ' + CFG.version +
    ' · contenido revisado ' + CFG.revisado + '.</p>'
  ].join('');

  /* ---------- imprimir y CSV ---------- */
  function imprimir() {
    refrescar();
    var corte = Date.now() - 30 * 864e5;
    var tens = CACHE.filter(function (r) { return (isFinite(r.pas) || isFinite(r.pad)) && r.fecha && r.fecha.getTime() >= corte; });
    var ps = tens.map(function (r) { return r.pas; }).filter(isFinite);
    var pd = tens.map(function (r) { return r.pad; }).filter(isFinite);
    var ok = tens.filter(function (r) { return isFinite(r.pas) && r.pas < S.umbrales.pasControl && (!isFinite(r.pad) || r.pad < S.umbrales.padControl); });
        var pesos = CACHE.filter(function (r) { return isFinite(r.peso) && r.fecha && r.fecha.getTime() >= corte; })
                     .sort(function (a, b) { return a.fecha - b.fecha; });

    var c = 'border:1px solid #999;padding:4px';
    var n = el('div', { 'class': 'rkc-print' },
      '<h2 style="font-size:15pt">Re-Late Kardia · Resumen clínico de 30 días</h2>' +
      '<p style="font-size:9pt">Generado el ' + new Date().toLocaleString('es-ES') + ' en el dispositivo del paciente. ' +
      'Contenido clínico revisado: ' + CFG.revisado + ' · capa clínica v' + CFG.version +
      '. Autoregistro: no sustituye la valoración clínica.</p>' +
      '<table style="border-collapse:collapse;width:100%">' +
      '<tr><td style="' + c + '">Media de tensión</td><td style="' + c + '">' +
      (isFinite(media(ps)) ? media(ps).toFixed(0) + '/' + media(pd).toFixed(0) + ' mmHg' : 'sin datos') + '</td></tr>' +
      '<tr><td style="' + c + '">Lecturas</td><td style="' + c + '">' + tens.length + '</td></tr>' +
      '<tr><td style="' + c + '">% en objetivo (&lt;' + S.umbrales.pasControl + '/' + S.umbrales.padControl + ')</td><td style="' + c + '">' +
      (tens.length ? (ok.length / tens.length * 100).toFixed(0) + ' %' : '—') + '</td></tr>' +
      '<tr><td style="' + c + '">Peso actual</td><td style="' + c + '">' +
      (pesos.length ? pesos[pesos.length - 1].peso.toFixed(1) + ' kg' : '—') + '</td></tr>' +
      '<tr><td style="' + c + '">Betabloqueante</td><td style="' + c + '">' +
      (S.betabloqueo ? 'SÍ → valorar intensidad con Borg/test del habla' : 'no declarado') + '</td></tr></table>' +
      '<h3 style="font-size:12pt">Puntos que quiero comentar con mi equipo</h3><p>______________________________________________</p>' +
      '<h3 style="font-size:12pt">Objetivos acordados</h3>' +
      '<table style="border-collapse:collapse;width:100%">' +
      ['Cardiólogo/a', 'Enfermería', 'Fisioterapia', 'Psicología'].map(function (r) {
        return '<tr><td style="' + c + ';height:34px;width:60%">' + r + '</td><td style="' + c + '">fecha / firma</td></tr>';
      }).join('') + '</table>' +
      '<p style="font-size:9pt">Programa: <a href="' + CFG.enlace.url + '">' + CFG.enlace.url + '</a></p>');
    document.body.appendChild(n);
    window.print();
    setTimeout(function () { n.remove(); }, 1000);
  }

  function csv() {
    refrescar();
    var cols = ['fecha_hora', 'pas', 'pad', 'pulso', 'peso', 'perimetro_cm', 'glucemia_mgdl', 'colesterol_mgdl', 'ldl_mgdl', 'betabloqueo'];
    var lineas = [cols.join(';')];
    CACHE.forEach(function (r) {
      lineas.push([r.fecha ? r.fecha.toISOString() : '', r.pas, r.pad, r.fc, r.peso, r.per, r.glu, r.col, r.ldl,
        S.betabloqueo ? 'si' : 'no'].map(function (v) { return isFinite(v) ? v : (v == null ? '' : v); }).join(';'));
    });
    var url = URL.createObjectURL(new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8' }));
    var a = el('a', { href: url, download: 're-late-kardia-constantes.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /* ---------- panel ---------- */
  var PESTAÑAS = [['aval', 'Aval científico'], ['protocolo', 'Protocolo'], ['betabloqueo', 'Betabloqueo y seguridad'],
                  ['umbrales', 'Umbrales'], ['resumen', 'Resumen'], ['diccionario', 'Diccionario'],
                  ['enlaces', 'Enlaces'], ['ayuda', 'Ayuda']];

  function cuerpo(t) {
    var c = document.getElementById('rkc-cuerpo');
    if (!c) return;
    c.innerHTML = t === 'aval' ? HTML.aval
      : t === 'protocolo' ? HTML.protocolo
      : t === 'betabloqueo' ? HTML.betabloqueo
      : t === 'umbrales' ? HTML.umbrales
      : t === 'diccionario' ? HTML.diccionario
      : t === 'enlaces' ? htmlEnlaces()
      : t === 'ayuda' ? HTML.ayuda
      : htmlResumen();
    enlazar(t, c);
  }

  function enlazar(t, c) {
    if (t === 'betabloqueo') {
      var bb = c.querySelector('#rkc-bb');
      if (bb) bb.onchange = function () {
        S.betabloqueo = bb.checked; guardar();
        c.querySelector('#rkc-bb-info').innerHTML = bbTexto();
      };
    }
    if (t === 'umbrales') {
      c.querySelector('#rkc-guardaru').onclick = function () {
        Array.prototype.forEach.call(c.querySelectorAll('[data-u]'), function (i) {
          var v = num(i.value); if (isFinite(v)) S.umbrales[i.getAttribute('data-u')] = v;
        });
        S.validacion = c.querySelector('#rkc-val').checked;
        S.bloquear = c.querySelector('#rkc-blk').checked;
        guardar();
        c.insertBefore(el('div', { 'class': 'rkc-ok', text: '✔ Guardado en este dispositivo.' }), c.firstChild);
      };
      c.querySelector('#rkc-resetu').onclick = function () {
        S.umbrales = JSON.parse(JSON.stringify(CFG.umbrales)); guardar(); cuerpo('umbrales');
      };
    }
    if (t === 'resumen') {
      c.querySelector('#rkc-print').onclick = imprimir;
      c.querySelector('#rkc-csv').onclick = csv;
    }
    if (t === 'protocolo') {
      var cp = c.querySelector('#rkc-copia');
      cp.onclick = function () {
        var txt = Array.prototype.map.call(c.querySelectorAll('[data-rkc-chk]'), function (i) {
          return '[' + (i.checked ? 'x' : ' ') + '] ' + i.parentNode.textContent.trim();
        }).join('\n');
        try {
          navigator.clipboard.writeText('PROTOCOLO DE TOMA DE CONSTANTES · Re-Late Kardia\n' + txt);
          cp.textContent = '✔ Copiado. Pégalo donde quieras';
        } catch (e) { cp.textContent = 'Selecciona la lista y cópiala a mano'; }
      };
    }
    if (t === 'enlaces') {
      var mp = c.querySelector('#rkc-mapa');
      if (mp) { mp.innerHTML = htmlMapa(); enlazarMapa(mp); }
      var rb = c.querySelector('#rkc-mapear');
      if (rb) rb.onclick = function () { mp.innerHTML = htmlMapa(); enlazarMapa(mp); };
      Array.prototype.forEach.call(c.querySelectorAll('[data-del]'), function (b) {
        b.onclick = function () {
          S.anclajesManuales.splice(Number(b.getAttribute('data-del')), 1);
          guardar(); cuerpo('enlaces');
        };
      });
    }
  }

  function enlazarMapa(mp) {
    if (!mp) return;
    Array.prototype.forEach.call(mp.querySelectorAll('[data-add]'), function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-add'), n = null;
        var nodos = document.querySelectorAll('h1,h2,h3,h4,h5,summary,legend,[role="tab"]');
        for (var i = 0; i < nodos.length; i++) {
          if ((nodos[i].textContent || '').trim().replace(/\s+/g, ' ') === t) { n = nodos[i]; break; }
        }
        var cont = null; try { cont = n && n.closest('[id]'); } catch (e) {}
        S.anclajesManuales.push({ texto: t, id: cont && cont.id ? cont.id : '' });
        guardar(); inyectarEnlaces(); cuerpo('enlaces');
      };
    });
  }

  var ultimaFoco = null;
  function abrir(t) {
    if (document.getElementById('rkc-root')) cerrar();
    ultimaFoco = document.activeElement;
    var p = el('div', { 'class': 'rkc-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Capa clínica', tabindex: '-1' },
      '<button class="rkc-cerrar" aria-label="Cerrar capa clínica">Cerrar ✕</button>' +
      '<h2>Capa clínica · v' + CFG.version + '</h2>' +
      '<p style="font-size:.92em;color:#4a6b74">Módulo complementario de Re-Late Kardia. No modifica los datos de la app ' +
      'y se retira borrando <code>kardia-clinica.js</code>.</p>' +
      '<div class="rkc-tabs" role="tablist">' + PESTAÑAS.map(function (x) {
        return '<button role="tab" data-t="' + x[0] + '" aria-selected="' + (x[0] === t) + '">' + x[1] + '</button>';
      }).join('') + '</div><div id="rkc-cuerpo"></div>');
    var ov = el('div', { 'class': 'rkc-overlay', id: 'rkc-root' });
    ov.appendChild(p);
    document.body.appendChild(ov);
    p.querySelector('.rkc-cerrar').onclick = cerrar;
    Array.prototype.forEach.call(p.querySelectorAll('[role=tab]'), function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(p.querySelectorAll('[role=tab]'), function (x) { x.setAttribute('aria-selected', 'false'); });
        b.setAttribute('aria-selected', 'true');
        cuerpo(b.getAttribute('data-t'));
      };
    });
    ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
    document.addEventListener('keydown', tecla);
    cuerpo(t || 'aval');
    try { p.focus(); } catch (e) {}
  }

  function tecla(e) {
    if (e.key === 'Escape') cerrar();
    if (e.altKey && e.shiftKey && (e.key === 'C' || e.key === 'c')) abrir('aval');
  }

  function cerrar() {
    var ov = document.getElementById('rkc-root');
    if (ov) ov.remove();
    document.removeEventListener('keydown', tecla);
    var b = document.getElementById('rkc-btn');
    if (b) try { b.focus(); } catch (e) {}
  }

  /* ---------- arranque ---------- */
  function init() {
    try {
      estilos();
      cargar();
      hookAlmacen();
      if (CFG.validacion.activa) hookValidacion();
      vigilar();
      refrescar();

      window.__RKC = {
        ok: true, version: CFG.version, revisado: CFG.revisado, enlaces: ESTADO,
        registros: function () { refrescar(); return { total: CACHE.length, leidas: ESCANEO.leidas, excluidas: ESCANEO.excluidas }; }
      };
      try {
        console.info('%c[capa clínica] v' + CFG.version + ' cargada · ' + CACHE.length +
          ' registros leídos de ' + ESCANEO.claves + ' claves. Pulsa ⚕️ Clínica, Alt+Shift+C o abre ?clinica=1',
          'background:#0f4c5c;color:#fff;padding:2px 6px;border-radius:3px');
      } catch (e) {}

      var rep = debounce(vigilar, 350);
      var obs = new MutationObserver(rep);
      obs.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('click', rep, true);
      setInterval(vigilar, 4000);

      if (/[?&]clinica=1/.test(location.search) || location.hash === '#clinica') abrir('aval');
    } catch (err) {
      window.__RKC = { ok: false, error: String(err) };
      try { console.warn('[capa clínica] error al iniciar:', err); } catch (e) {}
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* kv-beta · rellena el aviso ámbar que la app base deja vacío */
(function(){
  'use strict';
  if (window.__rkcBetaAviso) return;
  window.__rkcBetaAviso = true;
  var previo = null;

  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 'kv-beta-sw') {
      try { previo = (window.kvBeta && kvBeta.estado) ? kvBeta.estado() : null; } catch (e) { previo = null; }
    }
  }, true);

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || t.id !== 'kv-beta-sw' || previo === null) return;
    var av = document.getElementById('kv-beta-av');
    if (!av) { previo = null; return; }
    var ahora;
    try { ahora = (window.kvBeta && kvBeta.estado) ? kvBeta.estado() : null; } catch (e) { ahora = null; }
    av.textContent = (ahora === previo)
      ? 'Cancelado · no se ha modificado ningún objetivo.'
      : ahora
        ? 'Modo BETABLOQUEO aplicado · revisa los campos y pulsa «Guardar perfil» para confirmarlo.'
        : 'Modo NORMAL aplicado · revisa los campos y pulsa «Guardar perfil» para confirmarlo.';
    previo = null;
  });
})();

})();
