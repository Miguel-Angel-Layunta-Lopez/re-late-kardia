/* ============================================================================
   KARDIA · ORDEN CLÍNICO  ·  v1.2
   ----------------------------------------------------------------------------
   Archivo independiente. No toca el HTML de la app: reordena botones, oculta
   duplicados (display:none) y cambia los iconos por otros con color.

   Reversible:  KardiaOrden.desacer()   ·   KardiaOrden.iconos(false)
   O quitando la línea  <script src="kardia-orden.js"></script>

   v1.2
     · ARREGLADO: la barra inferior ocultaba «Hoy». Ahora hay prioridad de
       conservación (Hoy > Medicación > Constantes > Movimiento > Emociones)
     · NUEVO: iconos de color por sección (ficha redondeada + tinte propio).
       «Mis datos y objetivos» y «Cuidador» ya no repiten glifo
     · «Guía visual» colocada justo después de «Estilo de vida»
     · duplicadosHistorico(): acumula lo tapado (antes salía vacío)
     · Sin MutationObserver: sondeo suave + reacción al pulsar
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.2';

  /* ------------------------------------------------------------------ orden */
  var ORDEN = [
    { ids: ['hoy', 'inicio', 'panel', 'dashboard', 'resumen'],
      rex: /^(hoy|inicio|panel|resumen)/ },
    { ids: ['medicacion', 'meds', 'farmacos', 'pastillas'],
      rex: /medicac|pastill|farmac|meds/ },
    { ids: ['constantes', 'tension', 'glucemia', 'peso', 'signos'],
      rex: /constante|tension|glucemia|peso|cifr|signo|pulso|talla/ },
    { ids: ['movimiento', 'rehab', 'rehabilitacion', 'ejercicio', 'actividad'],
      rex: /movimiento|rehab|ejercicio|actividad|paseo|camin|silla/ },
    { ids: ['nutricion', 'alimentacion', 'dieta', 'comida', 'plato'],
      rex: /nutric|aliment|dieta|comida|recet|estilo de vida/ },
    { ids: ['guia', 'tutorial', 'manual'],
      rex: /guia|visual|tutorial|manual|como funciona|instrucciones/ },
    { ids: ['emociones', 'animo', 'humor', 'sueno'],
      rex: /emocion|animo|humor|sueno|estres|relaj|miedo|triste/ },
    { ids: ['objetivos', 'metas', 'progreso'],
      rex: /objetiv|meta|progreso|reto/ },
    { ids: ['consulta', 'medico', 'cardiologo', 'cita'],
      rex: /consulta|medico|cardiolog|cita|derivac/ },
    { ids: ['sos', 'urgencia', 'emergencia'],
      rex: /(^|[^a-z])sos($|[^a-z])|urgente|urgencia|emergencia|ayuda/ },
    { ids: ['graficos', 'historial', 'informes', 'evolucion'],
      rex: /grafic|historial|informe|evolucion|registro|diario|tendencia/ },
    { ids: ['cuidador', 'familia', 'compartir'],
      rex: /cuidador|familia|compartir|enviar/ },
    { ids: ['boveda', 'vault', 'archivos'],
      rex: /boveda|vault|archiv|document/ },
    { ids: ['ajustes', 'config', 'privacidad'],
      rex: /ajuste|configur|privacidad|preferencias/ }
  ];

  /* Qué glifo y qué color va con cada hueco. */
  var ICONOS = {
    hoy:        { e: '🏠', c: '#2563eb' },
    medicacion: { e: '💊', c: '#db2777' },
    constantes: { e: '❤️', c: '#dc2626' },
    movimiento: { e: '🚶', c: '#16a34a' },
    nutricion:  { e: '🥗', c: '#65a30d' },
    guia:       { e: '🧭', c: '#7c3aed' },
    emociones:  { e: '🙂', c: '#a855f7' },
    objetivos:  { e: '🎯', c: '#ea580c' },
    consulta:   { e: '🩺', c: '#0891b2' },
    sos:        { e: '🆘', c: '#b91c1c' },
    graficos:   { e: '📈', c: '#4f46e5' },
    cuidador:   { e: '🤝', c: '#0d9488' },
    boveda:     { e: '🔐', c: '#475569' },
    ajustes:   { e: '⚙️', c: '#64748b' }
  };

  /* Qué se conserva en la barra inferior si hay que recortar (v1.2). */
  var FIJOS_INFERIOR = ['hoy', 'medicacion', 'constantes', 'movimiento', 'emociones',
                        'consulta', 'objetivos', 'sos', 'nutricion', 'guia',
                        'graficos', 'cuidador', 'boveda', 'ajustes'];

  var LAT_SEL = '#navLateral, #nav-lateral, .nav-lateral, aside nav, nav.side';
  var INF_SEL = '.nav-inferior, #navInferior, .nav-bottom, .tabbar, nav.bottom';
  var MAX_INFERIOR = 5;

  var RE_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{FE00}-\u{FE0F}]/u;

  /* -------------------------------------------------------------- utilidades */
  function norm(s) {
    var t = String(s == null ? '' : s).toLowerCase();
    try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
    return t.replace(/\s+/g, ' ').trim();
  }

  function botonesDe(cont) {
    var out = [];
    if (!cont) return out;
    var n = cont.querySelectorAll('button, a');
    for (var i = 0; i < n.length; i++) out.push(n[i]);
    return out;
  }

  function claves(b) {
    var s = [];
    s.push(norm(b.getAttribute('data-vista')));
    s.push(norm(b.getAttribute('data-ir')));
    s.push(norm(b.getAttribute('data-seccion')));
    s.push(norm(b.getAttribute('href')));
    var oc = b.getAttribute('onclick') || '';
    var m = oc.match(/irAVista\(\s*['"]([^'"]+)['"]/);
    if (m) s.push(norm(m[1]));
    var m2 = oc.match(/(?:location\.hash|href)\s*=\s*['"]#([^'" ]+)/);
    if (m2) s.push(norm(m2[1]));
    s.push(norm(b.textContent));
    s.push(norm(b.getAttribute('aria-label')));
    s.push(norm(b.getAttribute('title')));
    return s;
  }

  function posicion(b) {
    var ks = claves(b);
    for (var i = 0; i < ORDEN.length; i++) {
      var o = ORDEN[i];
      for (var k = 0; k < ks.length; k++) {
        var c = ks[k];
        if (!c) continue;
        for (var j = 0; j < o.ids.length; j++) {
          if (c === o.ids[j] || c.indexOf(o.ids[j]) >= 0) return i;
        }
        if (o.rex.test(c)) return i;
      }
    }
    return -1;
  }

  function claveDe(p) { return ORDEN[p] ? ORDEN[p].ids[0] : ''; }

  function hexA(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(37,99,235,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ------------------------------------------------ reordenar un contenedor */
  var originales = [];
  var pausado = false;
  var iconosActivos = true;
  var historialDup = [];

  function guardadoPrevio(cont) {
    for (var i = 0; i < originales.length; i++) if (originales[i].cont === cont) return true;
    return false;
  }

  function ordenarContenedor(cont, etiqueta) {
    if (!cont) return { movidos: 0, reconocidos: 0 };
    var bs = botonesDe(cont);
    if (bs.length < 3) return { movidos: 0, reconocidos: 0 };

    var marcados = [], reconocidos = 0;
    for (var i = 0; i < bs.length; i++) {
      var p = posicion(bs[i]);
      if (p >= 0) reconocidos++;
      marcados.push({ n: bs[i], p: p, i: i });
    }
    if (!reconocidos) return { movidos: 0, reconocidos: 0 };

    var objetivo = marcados.slice(0).sort(function (a, b) {
      var pa = a.p < 0 ? 9999 : a.p;
      var pb = b.p < 0 ? 9999 : b.p;
      return (pa - pb) || (a.i - b.i);
    });

    var igual = true;
    for (var j = 0; j < objetivo.length; j++) {
      if (objetivo[j].n !== bs[j]) { igual = false; break; }
    }
    if (igual) return { movidos: 0, reconocidos: reconocidos };

    if (!guardadoPrevio(cont)) {
      var previo = [];
      for (var q = 0; q < bs.length; q++) previo.push(bs[q]);
      originales.push({ cont: cont, hijos: previo, etiqueta: etiqueta });
    }

    for (var t = 0; t < objetivo.length; t++) cont.appendChild(objetivo[t].n);
    return { movidos: objetivo.length, reconocidos: reconocidos };
  }

  /* --------------------------------------- duplicados dentro del mismo menú */
  function deduplicarEn(cont, etiqueta) {
    var hallados = [];
    if (!cont) return hallados;
    var bs = botonesDe(cont);
    var vistos = {};

    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      var p = posicion(b);
      if (p < 0) continue;
      if (b.getAttribute('data-kpr-oculto') === '1') {
        if (vistos[p] === undefined) vistos[p] = 'oculto';
        continue;
      }
      if (vistos[p] === undefined) { vistos[p] = b; continue; }

      b.style.display = 'none';
      b.setAttribute('data-kpr-oculto', '1');
      hallados.push({ menu: etiqueta, hueco: claveDe(p),
                      texto: (b.textContent || '').trim().slice(0, 24) });
    }
    return hallados;
  }

  /* --------------------- entre lateral y barra inferior, CON PRIORIDAD ----- */
  function rango(clave) {
    var r = FIJOS_INFERIOR.indexOf(clave);
    return r < 0 ? 99 : r;
  }

  function deduplicarCruz() {
    var lat = d.querySelector(LAT_SEL);
    var inf = d.querySelector(INF_SEL);
    if (!lat || !inf) return [];

    var latPos = {};
    var lb = botonesDe(lat);
    for (var i = 0; i < lb.length; i++) {
      var p = posicion(lb[i]);
      if (p >= 0 && lb[i].getAttribute('data-kpr-oculto') !== '1') latPos[p] = 1;
    }

    var infBtns = botonesDe(inf);
    var visibles = 0;
    for (var v = 0; v < infBtns.length; v++) {
      if (infBtns[v].getAttribute('data-kpr-oculto') !== '1') visibles++;
    }
    if (visibles <= MAX_INFERIOR) return [];

    /* candidatos = los que también están arriba, ordenados del MENOS
       importante al MÁS importante: se tapa de primero el de rango alto */
    var cand = [];
    for (var j = 0; j < infBtns.length; j++) {
      var q = posicion(infBtns[j]);
      if (q < 0) continue;
      if (infBtns[j].getAttribute('data-kpr-oculto') === '1') continue;
      if (latPos[q]) cand.push({ el: infBtns[j], p: q, r: rango(claveDe(q)) });
    }
    cand.sort(function (a, b) { return b.r - a.r; });

    var out = [];
    for (var c = 0; c < cand.length && visibles > MAX_INFERIOR; c++) {
      cand[c].el.style.display = 'none';
      cand[c].el.setAttribute('data-kpr-oculto', '1');
      visibles--;
      out.push({ menu: 'inferior', hueco: claveDe(cand[c].p),
                 texto: (cand[c].el.textContent || '').trim().slice(0, 24) });
    }
    return out;
  }

  function registrarDup(lista) {
    for (var i = 0; i < lista.length; i++) {
      var k = lista[i].menu + '/' + lista[i].hueco;
      var existe = false;
      for (var j = 0; j < historialDup.length; j++) {
        if (historialDup[j].k === k) { existe = true; break; }
      }
      if (!existe) historialDup.push({ k: k, menu: lista[i].menu,
                                       hueco: lista[i].hueco, texto: lista[i].texto });
    }
  }

  /* ------------------------------------------------------- iconos con color */
  var chips = [];
  var textosOriginales = [];
  var iconosOcultados = [];

  function buscarNodoGlifo(b) {
    var svg = b.querySelector('svg, i, .ico, .icon, [class*="icon"], [class*="ico"]');
    if (svg) return { tipo: 'el', el: svg };
    var tn = buscarTextoEmoji(b, 0);
    if (tn) return { tipo: 'texto', el: tn };
    return null;
  }

  function buscarTextoEmoji(nodo, prof) {
    if (prof > 3) return null;
    for (var i = 0; i < nodo.childNodes.length; i++) {
      var h = nodo.childNodes[i];
      if (h.nodeType === 3 && RE_EMOJI.test(h.nodeValue)) return h;
      if (h.nodeType === 1) {
        if (h.getAttribute && h.getAttribute('data-kpr-chip')) continue;
        var r = buscarTextoEmoji(h, prof + 1);
        if (r) return r;
      }
    }
    return null;
  }

  function ponerIcono(b, p) {
    var clave = claveDe(p);
    var ic = ICONOS[clave];
    if (!ic) return;
    if (b.getAttribute('data-kpr-ico') === clave) return;

    var g = buscarNodoGlifo(b);
    if (g) {
      if (g.tipo === 'el') {
        iconosOcultados.push({ el: g.el, prev: g.el.style.display || '' });
        g.el.style.display = 'none';
        g.el.setAttribute('data-kpr-off', '1');
      } else {
        var m = RE_EMOJI.exec(g.el.nodeValue);
        if (m) {
          var guardado = false;
          for (var i = 0; i < textosOriginales.length; i++) {
            if (textosOriginales[i].tn === g.el) { guardado = true; break; }
          }
          if (!guardado) textosOriginales.push({ tn: g.el, v: g.el.nodeValue });
          g.el.nodeValue = (g.el.nodeValue.slice(0, m.index) +
                            g.el.nodeValue.slice(m.index + m[0].length)).replace(/^\s+/, '');
        }
      }
    }

    var sp = d.createElement('span');
    sp.setAttribute('data-kpr-chip', '1');
    sp.setAttribute('aria-hidden', 'true');
    sp.textContent = ic.e;
    sp.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;' +
      'width:1.6rem;height:1.6rem;border-radius:.6rem;flex:0 0 auto;' +
      'font-size:1rem;line-height:1;margin-right:.45rem;' +
      'background:' + hexA(ic.c, 0.16) + ';color:' + ic.c + ';' +
      'box-shadow:inset 0 0 0 1px ' + hexA(ic.c, 0.30) + ';';
    b.insertBefore(sp, b.firstChild);
    chips.push(sp);
    b.setAttribute('data-kpr-ico', clave);
  }

  function pintarIconos() {
    if (!iconosActivos) return;
    var conts = [d.querySelector(LAT_SEL), d.querySelector(INF_SEL)];
    for (var i = 0; i < conts.length; i++) {
      if (!conts[i]) continue;
      var bs = botonesDe(conts[i]);
      for (var j = 0; j < bs.length; j++) {
        if (bs[j].getAttribute('data-kpr-oculto') === '1') continue;
        var p = posicion(bs[j]);
        if (p >= 0) ponerIcono(bs[j], p);
      }
    }
  }

  function quitarIconos() {
    for (var i = 0; i < chips.length; i++) {
      if (chips[i].parentNode) chips[i].parentNode.removeChild(chips[i]);
    }
    chips = [];
    for (var j = 0; j < textosOriginales.length; j++) {
      try { textosOriginales[j].tn.nodeValue = textosOriginales[j].v; } catch (e) {}
    }
    textosOriginales = [];
    for (var k = 0; k < iconosOcultados.length; k++) {
      try {
        iconosOcultados[k].el.style.display = iconosOcultados[k].prev;
        iconosOcultados[k].el.removeAttribute('data-kpr-off');
      } catch (e) {}
    }
    iconosOcultados = [];
    var marcados = d.querySelectorAll('[data-kpr-ico]');
    for (var q = 0; q < marcados.length; q++) marcados[q].removeAttribute('data-kpr-ico');
  }

  /* --------------------------------------------------- router · privacidad */
  var routerPegado = false;

  function engancharRouter() {
    if (routerPegado) return true;
    var P = w.KardiaPrivacidad;
    var f = w.irAVista;
    if (!P || typeof P.marcar !== 'function') return false;
    if (typeof f !== 'function' || f.__kprRouter) return false;
    try {
      var envoltura = function () {
        var r = f.apply(this, arguments);
        try { P.marcar(arguments[0]); } catch (e) {}
        setTimeout(funcionaria, 120);
        return r;
      };
      envoltura.__kprRouter = 1;
      w.irAVista = envoltura;
      routerPegado = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function vistaVisible() {
    var nodos = d.querySelectorAll('[id^="vista-"]');
    for (var i = 0; i < nodos.length; i++) {
      var n = nodos[i];
      try {
        var cs = w.getComputedStyle(n);
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && n.offsetHeight > 0) {
          return n.id.replace(/^vista-/, '');
        }
      } catch (e) {}
    }
    return '';
  }

  /* ---------------------------------------------------------------- ciclo */
  var ultimaVista = '';

  function funcionaria() {
    if (pausado) return { pausado: true };
    var lat = d.querySelector(LAT_SEL);
    var inf = d.querySelector(INF_SEL);

    ordenarContenedor(lat, 'lateral');
    ordenarContenedor(inf, 'inferior');

    var dup = deduplicarEn(lat, 'lateral')
      .concat(deduplicarEn(inf, 'inferior'))
      .concat(deduplicarCruz());
    registrarDup(dup);

    pintarIconos();

    var v = vistaVisible();
    if (v && v !== ultimaVista) {
      ultimaVista = v;
      try { if (w.KardiaPrivacidad) w.KardiaPrivacidad.marcar(v); } catch (e) {}
    }
    return { duplicados: dup };
  }

  /* --------------------------------------------------------------- deshacer */
  function restaurarOcultos() {
    var oc = d.querySelectorAll('[data-kpr-oculto]');
    for (var k = 0; k < oc.length; k++) {
      oc[k].style.display = '';
      oc[k].removeAttribute('data-kpr-oculto');
    }
    return oc.length;
  }

  function deshacer() {
    pausado = true;
    quitarIconos();
    restaurarOcultos();
    for (var i = 0; i < originales.length; i++) {
      var o = originales[i];
      if (!o.cont) continue;
      for (var j = 0; j < o.hijos.length; j++) o.cont.appendChild(o.hijos[j]);
    }
    originales = [];
    historialDup = [];
    return true;
  }

  /* ---------------------------------------------------------------- público */
  w.KardiaOrden = {
    version: VERSION,
    aplicar: function () { pausado = false; return funcionaria(); },
    pausar: function () { pausado = true; return true; },
    reanudar: function () { pausado = false; return funcionaria(); },
    desacer: deshacer,
    undo: deshacer,
    iconos: function (on) {
      iconosActivos = (on !== false);
      if (!iconosActivos) quitarIconos(); else pintarIconos();
      return iconosActivos;
    },
    mostrarOcultos: function () { return restaurarOcultos(); },
    duplicados: function () { return historialDup.slice(0); },
    estado: function () {
      var lat = d.querySelector(LAT_SEL);
      var inf = d.querySelector(INF_SEL);
      var lb = botonesDe(lat);
      var ib = botonesDe(inf);

      function resumen(arr) {
        var out = [];
        for (var i = 0; i < arr.length; i++) {
          var p = posicion(arr[i]);
          var oculto = arr[i].getAttribute('data-kpr-oculto') === '1';
          out.push((p >= 0 ? claveDe(p) : '?') + ':' +
            (arr[i].textContent || '').trim().slice(0, 18) + (oculto ? ' [oculto]' : ''));
        }
        return out;
      }
      return {
        version: VERSION,
        pausado: pausado,
        iconos: iconosActivos,
        lateral: lb.length ? resumen(lb) : 'no encontrado',
        inferior: ib.length ? resumen(ib) : 'no encontrado',
        ocultosAhora: d.querySelectorAll('[data-kpr-oculto]').length,
        duplicadosHistorico: historialDup.slice(0),
        router: routerPegado,
        vista: vistaVisible(),
        orden: ORDEN.map(function (o) { return o.ids[0]; })
      };
    }
  };

  /* ---------------------------------------------------------------- arranque */
  function arranque() {
    engancharRouter();
    funcionaria();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arranque);
  else setTimeout(arranque, 250);

  d.addEventListener('click', function () {
    if (pausado) return;
    setTimeout(funcionaria, 120);
  }, true);

  /* Si syncNav() de kardia-plus reinyecta el botón duplicado, lo volvemos a
     tapar. Sondeo suave, sin MutationObserver. */
  setInterval(function () {
    if (d.hidden || pausado) return;
    if (!routerPegado) engancharRouter();
    funcionaria();
  }, 1500);

})(window, document);