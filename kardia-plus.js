/*!
// Parche de seguridad para evitar errores de navegación
if (typeof KardiaPrivacidad === 'undefined') {
    var KardiaPrivacidad = {
        marcar: function() {
            console.warn("Función de privacidad omitida por seguridad.");
        }
    };
}

 * Re-Late Kardia+ · Módulo complementario de consulta, rehabilitación e interoperabilidad
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * © 2026 Miguel Ángel Layunta López y Re-Late · MÓDULO v1.0.0
 *
 * QUÉ HACE
 *  1. Pestaña nueva «Consulta médica» (equipo sanitario, calendario de citas presenciales y
 *     telemáticas, mensajería asíncrona, consentimiento y auditoría).
 *  2. Convierte «Actividad» en «Rehabilitación y Actividad» con dos espacios: rehabilitación
 *     cardíaca supervisada y actividad tras el alta (tu contenido original, intacto).
 *  3. Registro de pruebas: ergometría, ergoespirometría, eco de esfuerzo, prueba farmacológica
 *     y gammagrafía/SPECT de esfuerzo.
 *  4. Enlaces prioritarios: re-late.es, re-late-ejercicio, re-late-nutricion, re-late-salud-mental.
 *  5. Nutrición: retira infografía y semáforo. Ánimo: enlace prioritario. Constantes: enlace a re-late.
 *  6. Renombra «Ajustes» → «Mis Datos y Objetivos».
 *
 * QUÉ NO HACE (a propósito, hasta la validación sanitaria)
 *  · No envía ningún dato a ningún servidor. Todo se guarda en localStorage del dispositivo.
 *  · No prescribe ejercicio ni tratamiento: sólo orienta y advierte.
 *  · El canal telemático está implementado pero desactivado (CONFIG.telematico.habilitado = false).
 *
 * CONFIGURACIÓN (opcional, antes de cargar este archivo)
 *  <script>window.KARDIA_PLUS_CONFIG = { validado: true, telematico: { habilitado: false } };</script>
 */
(function () {
  'use strict';
  if (window.__KARDIA_PLUS__) return;
  window.__KARDIA_PLUS__ = true;

  /* ============================================================
     0 · METADATOS Y CONFIGURACIÓN
     ============================================================ */
  var VERSION = '1.0.0';
  var ESQUEMA = 'kardia-plus/v1';
  var NS = 'kardiaPlus.';
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var DIAS = ['L','M','X','J','V','S','D'];

  var CONFIG = Object.assign({
    validado: false,
    versionProtocolo: '2026.03',
    enlaces: {
      portal: 'https://re-late.es',
      constantes: 'https://miguel-angel-layunta-lopez.github.io/re-late/',
      ejercicio: 'https://miguel-angel-layunta-lopez.github.io/re-late-ejercicio/',
      nutricion: 'https://miguel-angel-layunta-lopez.github.io/re-late-nutricion/',
      saludMental: 'https://miguel-angel-layunta-lopez.github.io/re-late-salud-mental/'
    },
    telematico: { habilitado: false, endpoint: '', requisitos: ['RGPD (UE) 2016/679 y LOPDGDD 3/2018','Cifrado en tránsito y en reposo','Autenticación fuerte del profesional','Trazabilidad y consentimiento explícito','Evaluación de impacto (EIPD)','Validación clínica y del comité de ética'] }
  }, window.KARDIA_PLUS_CONFIG || {});

  var ROLES = {
    cardiologia: 'Cardiología',
    rehabilitacion: 'Rehabilitación cardíaca',
    fisioterapia: 'Fisioterapia',
    enfermeria: 'Enfermería',
    nutricion: 'Nutrición',
    psicologia: 'Psicología',
    atencion: 'Atención primaria',
    otro: 'Otro'
  };
  var ROLES_REHAB = ['rehabilitacion', 'fisioterapia', 'enfermeria'];

  /* ============================================================
     1 · UTILIDADES
     ============================================================ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function hoyISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtFecha(iso, conHora) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    var o = { day: '2-digit', month: 'short', year: 'numeric' };
    if (conHora !== false) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('es-ES', o);
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast visible';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.remove('visible'); }, 2600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }
  function descargar(nombre, contenido, mime) {
    try {
      var blob = new Blob([contenido], { type: mime || 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
      return true;
    } catch (e) { toast('No se pudo generar el archivo'); return false; }
  }

  /* --- almacenamiento --- */
  var DB = {
    get: function (k, def) {
      try { var v = localStorage.getItem(NS + k); return v == null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; }
      catch (e) { toast('Almacenamiento lleno: exporta y libera espacio'); return false; }
    }
  };

  /* --- auditoría local (trazabilidad mínima, exigible en la validación) --- */
  function audit(accion, detalle) {
    var l = DB.get('auditoria', []);
    l.unshift({ ts: new Date().toISOString(), accion: accion, detalle: detalle || '', version: VERSION });
    DB.set('auditoria', l.slice(0, 300));
  }
  function consentimientoVigente() {
    var c = DB.get('consentimiento', null);
    return !!(c && c.aceptado);
  }

  /* ============================================================
     2 · ESTILOS (prefijo kp- para no colisionar con tu CSS)
     ============================================================ */
  var CSS = [
    '.kp-destacado{display:block;position:relative;overflow:hidden;border-radius:var(--radio);padding:1rem 1.1rem;margin-bottom:1rem;',
    'background:linear-gradient(135deg,#0b5a52 0%,#12897a 62%,#1fa48f 100%);color:#fff;text-decoration:none;box-shadow:var(--s2);border:0;transition:transform .2s}',
    '.kp-destacado:hover,.kp-destacado:focus-visible{text-decoration:none;transform:translateY(-2px)}',
    '.kp-destacado-eti{display:inline-block;font-size:.66rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;background:rgba(255,255,255,.2);padding:.2rem .55rem;border-radius:999px;margin-bottom:.4rem}',
    '.kp-destacado strong{display:block;font-family:var(--font-display);font-size:1.12rem;line-height:1.2;margin-bottom:.2rem}',
    '.kp-destacado-desc{display:block;font-size:.84rem;color:rgba(255,255,255,.92)}',
    '.kp-destacado-url{display:block;font-size:.72rem;font-weight:700;color:rgba(255,255,255,.78);margin-top:.4rem;overflow-wrap:anywhere}',
    '.kp-aviso{border:2px dashed var(--warn);background:var(--warn-soft);border-radius:16px;padding:.85rem 1rem;font-size:.86rem;margin-bottom:1rem;line-height:1.5}',
    '.kp-aviso strong{display:block;margin-bottom:.25rem;font-size:.78rem;letter-spacing:.05em;text-transform:uppercase}',
    '.kp-pend{display:inline-block;font-size:.64rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:var(--warn-soft);color:#8a5a06;border:1px solid var(--warn);border-radius:999px;padding:.13rem .5rem;vertical-align:middle;margin-left:.35rem}',
    '[data-tema="noche"] .kp-pend{color:#e8b64a}',
    '.kp-grid2{display:grid;gap:.35rem .8rem;grid-template-columns:repeat(auto-fit,minmax(11.5rem,1fr))}',
    '.kp-grid2 label{margin-top:.55rem}',
    '.kp-sub{display:flex;gap:.3rem;background:var(--surface-2);padding:.32rem;border-radius:15px;margin:0 0 1rem;flex-wrap:wrap}',
    '.kp-sub button{flex:1 1 auto;border:0;background:transparent;padding:.6rem .7rem;border-radius:12px;cursor:pointer;font-size:.85rem;font-weight:700;color:var(--ink-2);min-height:44px;transition:all .2s}',
    '.kp-sub button[aria-selected="true"]{background:var(--surface);color:var(--brand);box-shadow:var(--s1)}',
    '.kp-cal-cab{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:.55rem}',
    '.kp-cal-cab strong{font-size:.95rem;text-transform:capitalize}',
    '.kp-cal-cab button{background:var(--surface-2);border:1px solid var(--line);border-radius:11px;width:40px;height:40px;min-height:40px;cursor:pointer;font-size:1.1rem;font-weight:800;color:var(--ink)}',
    '.kp-cal-dias{display:grid;grid-template-columns:repeat(7,1fr);gap:.2rem;margin-bottom:.2rem}',
    '.kp-cal-dias span{text-align:center;font-size:.65rem;font-weight:800;color:var(--ink-3);padding:.15rem 0}',
    '.kp-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:.22rem}',
    '.kp-cal-dia{position:relative;aspect-ratio:1/1;min-height:38px;border-radius:11px;border:1px solid transparent;background:var(--surface-2);color:var(--ink);font-size:.82rem;font-weight:700;cursor:pointer;display:grid;place-items:center;transition:all .18s}',
    '.kp-cal-dia:hover{border-color:var(--brand);color:var(--brand)}',
    '.kp-cal-hoy{border-color:var(--brand);color:var(--brand);font-weight:800}',
    '.kp-cal-con{background:var(--brand-soft);color:var(--brand);font-weight:800}',
    '.kp-cal-punto{position:absolute;bottom:4px;left:50%;transform:translateX(-50%);width:5px;height:5px;border-radius:50%;background:var(--brand)}',
    '.kp-cal-vacio{min-height:38px}',
    '.kp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(6rem,1fr));gap:.45rem;margin:.6rem 0}',
    '.kp-kpi div{background:var(--surface-2);border-radius:13px;padding:.55rem .4rem;text-align:center}',
    '.kp-kpi b{display:block;font-size:1.05rem;font-weight:800;font-variant-numeric:tabular-nums}',
    '.kp-kpi span{font-size:.63rem;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-2);font-weight:700}',
    '.kp-tabla{width:100%;border-collapse:collapse;font-size:.82rem}',
    '.kp-tabla th,.kp-tabla td{border-bottom:1px solid var(--line);padding:.45rem .4rem;text-align:left;vertical-align:top}',
    '.kp-tabla th{font-size:.66rem;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-2);font-weight:800;white-space:nowrap}',
    '.kp-ok{background:var(--ok-soft);color:#0f6b5c;border-radius:999px;padding:.15rem .5rem;font-size:.68rem;font-weight:800}',
    '.kp-no{background:var(--danger-soft);color:#a83325;border-radius:999px;padding:.15rem .5rem;font-size:.68rem;font-weight:800}',
    '.kp-alerta{background:var(--danger-soft);border-left:5px solid var(--danger);border-radius:12px;padding:.75rem .9rem;margin:.6rem 0;font-size:.87rem;line-height:1.5}',
    '.kp-info{background:var(--brand-soft);border-left:5px solid var(--brand);border-radius:12px;padding:.75rem .9rem;margin:.6rem 0;font-size:.87rem;line-height:1.5}',
    '.kp-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.4rem 0}',
    '.kp-chip{background:var(--surface-2);border:1px solid var(--line);border-radius:999px;padding:.2rem .6rem;font-size:.72rem;font-weight:700;color:var(--ink-2)}',
    '.kp-aud{list-style:none;padding:0;margin:.4rem 0;font-size:.76rem;color:var(--ink-2)}',
    '.kp-aud li{border-bottom:1px dashed var(--line);padding:.3rem 0}',
    '.kp-espacio[hidden]{display:none!important}'
  ].join('');

  function inyectarCSS() {
    if ($('#kp-estilos')) return;
    var s = document.createElement('style');
    s.id = 'kp-estilos';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ============================================================
     3 · COMPONENTES REUTILIZABLES
     ============================================================ */
  function destacado(o) {
    return '<a class="kp-destacado" href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="kp-destacado-eti">' + esc(o.etiqueta || 'Enlace prioritario') + '</span>' +
      '<strong>' + esc(o.titulo) + '</strong>' +
      '<span class="kp-destacado-desc">' + esc(o.desc || '') + '</span>' +
      '<span class="kp-destacado-url">' + esc(o.url.replace(/^https?:\/\//, '')) + ' ↗</span></a>';
  }
  function avisoLimite(texto) {
    if (CONFIG.validado) return '';
    return '<div class="kp-aviso" role="note"><strong>Módulo preparado · no validado sanitariamente</strong>' + texto + '</div>';
  }
  function chipPend(visible) {
    return visible ? '<span class="kp-pend">pendiente de validación</span>' : '';
  }

  /* ============================================================
     4 · NAVEGACIÓN
     ============================================================ */
  var ICONO_CONSULTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7.5h8M8 11h8M8 14.5h5"/></svg>';
  var ICONO_REHAB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h3l2-5 3 10 2-5h6"/></svg>';

  var VISTAS_KP = { consulta: 'vista-consulta', rehabilitacion: 'vista-actividad' };
  var navBusy = false;

  function mostrarVista(id) {
    var destino = document.getElementById(id);
    if (!destino) return;
    $$('.vista.activo').forEach(function (v) { v.classList.remove('activo'); });
    destino.classList.add('activo');
    $$('#navLateral button, .nav-inferior button').forEach(function (b) {
      b.removeAttribute('aria-current');
      if (b.getAttribute('data-kp-nav')) b.setAttribute('aria-current', 'false');
    });
    var mios = $$('[data-kp-nav]').filter(function (b) {
      return VISTAS_KP[b.getAttribute('data-kp-nav')] === id;
    });
    mios.forEach(function (b) { b.setAttribute('aria-current', 'true'); });
    var t = document.getElementById('tituloSeccion');
    if (t && id === 'vista-consulta') t.textContent = 'Consulta médica';
    var main = document.getElementById('contenido');
    if (main) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function aplicarRenombres() {
    var mapa = { 'Ajustes': 'Mis Datos y Objetivos', 'Actividad': 'Rehabilitación y Actividad' };
    $$('#navLateral button, .nav-inferior button, .hoja-item, .hoja-rejilla button').forEach(function (b) {
      if (b.getAttribute('data-kp-nav')) return;
      var txt = (b.lastChild && b.lastChild.nodeType === 3) ? b.lastChild.nodeValue.trim() : '';
      if (!txt) {
        var span = b.querySelector('span:not([class])');
        txt = span ? span.textContent.trim() : b.textContent.trim();
      }
      if (txt === 'Ajustes') { b.setAttribute('data-kp-renombrado', 'ajustes'); reemplazarTexto(b, 'Ajustes', 'Mis Datos y Objetivos'); }
      if (txt === 'Actividad') { b.setAttribute('data-kp-renombrado', 'actividad'); reemplazarTexto(b, 'Actividad', 'Rehabilitación y Actividad'); }
    });
  }
  function reemplazarTexto(nodo, viejo, nuevo) {
    var n = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT, null);
    var t;
    while ((t = n.nextNode())) {
      if (t.nodeValue.trim() === viejo) t.nodeValue = t.nodeValue.replace(viejo, nuevo);
    }
  }

  function botonNav(tipo, etiqueta, icono) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-kp-nav', tipo);
    b.setAttribute('aria-current', 'false');
    b.innerHTML = icono + '<span>' + esc(etiqueta) + '</span>';
    b.addEventListener('click', function () { mostrarVista(VISTAS_KP[tipo]); });
    return b;
  }

  function itemHoja(tipo, etiqueta, icono, desc) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'hoja-item';
    b.setAttribute('data-kp-nav', tipo);
    b.innerHTML = icono + '<span>' + esc(etiqueta) + '</span><small>' + esc(desc) + '</small>';
    b.addEventListener('click', function () {
      var fondo = $('.hoja-fondo'); if (fondo) fondo.click();
      mostrarVista(VISTAS_KP[tipo]);
    });
    return b;
  }

  function syncNav() {
    if (navBusy) return;
    navBusy = true;
    try {
      var lateral = $('#navLateral');
      if (lateral && !lateral.querySelector('[data-kp-nav="consulta"]')) {
        var btn = botonNav('consulta', 'Consulta médica', ICONO_CONSULTA);
        var medicacion = $$('button', lateral).filter(function (b) { return /medicaci/i.test(b.textContent); })[0];
        if (medicacion && medicacion.nextSibling) lateral.insertBefore(btn, medicacion.nextSibling);
        else lateral.appendChild(btn);
      }
      var inferior = $('.nav-inferior');
      if (inferior && !inferior.querySelector('[data-kp-nav="consulta"]') && inferior.children.length < 6) {
        inferior.appendChild(botonNav('consulta', 'Consulta', ICONO_CONSULTA));
      }
      $$('.hoja-rejilla').forEach(function (rejilla) {
        if (rejilla.querySelector('[data-kp-nav="consulta"]')) return;
        rejilla.appendChild(itemHoja('consulta', 'Consulta médica', ICONO_CONSULTA, 'Citas, equipo sanitario y mensajes'));
        rejilla.appendChild(itemHoja('rehabilitacion', 'Rehabilitación', ICONO_REHAB, 'Rehabilitación cardíaca y pruebas de esfuerzo'));
      });
      aplicarRenombres();
    } finally {
      navBusy = false;
    }
  }

  /* ============================================================
     5 · AJUSTES EN LAS VISTAS EXISTENTES
     ============================================================ */
  function ajustarInicio() {
    var v = document.getElementById('vista-inicio');
    if (!v || v.getAttribute('data-kp-portal')) return;
    v.setAttribute('data-kp-portal', '1');
    var html = destacado({
      etiqueta: 'Portal oficial',
      titulo: 're-late.es',
      url: CONFIG.enlaces.portal,
      desc: 'Guías, material educativo y recursos de Re-Late para pacientes y cuidadores.'
    });
    v.insertAdjacentHTML('afterbegin', html);
  }

  function ajustarConstantes() {
    var v = document.getElementById('vista-constantes');
    if (!v || v.getAttribute('data-kp-enlace')) return;
    v.setAttribute('data-kp-enlace', '1');
    v.insertAdjacentHTML('afterbegin', destacado({
      etiqueta: 'Enlace prioritario',
      titulo: 'Re-Late · Constantes y seguimiento (versión web)',
      url: CONFIG.enlaces.constantes,
      desc: 'Accede a la versión web del mismo cuadro de constantes para consultarlo desde cualquier dispositivo.'
    }));
  }

  function ajustarNutricion() {
    var v = document.getElementById('vista-nutricion');
    if (!v || v.getAttribute('data-kp-nutricion')) return;
    v.setAttribute('data-kp-nutricion', '1');
    var infografia = v.querySelector('.infografia-caja');
    if (infografia) { var a1 = infografia.closest('article'); if (a1) a1.remove(); }
    var buscador = v.querySelector('#buscadorAlimento');
    if (buscador) { var a2 = buscador.closest('article'); if (a2) a2.remove(); }
    v.insertAdjacentHTML('afterbegin', destacado({
      etiqueta: 'Enlace prioritario',
      titulo: 'Re-Late · Nutrición cardiovascular',
      url: CONFIG.enlaces.nutricion,
      desc: 'Plato mediterráneo, semáforo de alimentos, recetas y pautas de sal y grasas, siempre actualizado.'
    }));
  }

  function ajustarEmociones() {
    var v = document.getElementById('vista-emociones');
    if (!v || v.getAttribute('data-kp-mental')) return;
    v.setAttribute('data-kp-mental', '1');
    v.insertAdjacentHTML('afterbegin', destacado({
      etiqueta: 'Enlace prioritario',
      titulo: 'Re-Late · Salud mental y bienestar emocional',
      url: CONFIG.enlaces.saludMental,
      desc: 'Programa de apoyo psicológico tras un evento cardíaco: miedo, ansiedad, sueño y vuelta a la vida cotidiana.'
    }));
  }
      /* ============================================================
       9 · ARRANQUE (provisional: se amplía en la parte 4)
       ============================================================ */
    function kpInit() {
      inyectarCSS();
      if (typeof crearVistaConsulta === 'function') crearVistaConsulta();
      if (typeof montarEspaciosActividad === 'function') montarEspaciosActividad();
      if (typeof refrescarTodo === 'function') refrescarTodo();

      ajustarInicio();
      ajustarConstantes();
      ajustarNutricion();
      ajustarEmociones();
      syncNav();

      var pendiente = false;
      new MutationObserver(function () {
        if (pendiente) return;
        pendiente = true;
        setTimeout(function () { pendiente = false; syncNav(); }, 180);
      }).observe(document.body, { childList: true, subtree: true });

      document.addEventListener('click', function (e) {
        var nav = e.target.closest('#navLateral button, .nav-inferior button, .hoja-rejilla button');
        if (nav && !nav.getAttribute('data-kp-nav')) {
          $$('[data-kp-nav]').forEach(function (b) { b.setAttribute('aria-current', 'false'); });
        }
      }, true);

      var param = new URLSearchParams(location.search).get('v');
      if (param === 'consulta') mostrarVista('vista-consulta');
      if (param === 'rehabilitacion') mostrarVista('vista-actividad');

      audit('modulo_iniciado', 'v' + VERSION);
      console.info('[Kardia+] módulo v' + VERSION + ' cargado');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kpInit);
    else kpInit();
  /* ============================================================
     6 · VISTA · CONSULTA MÉDICA
     Citas presenciales y telemáticas · equipo sanitario ·
     mensajería (e-mail / WhatsApp / canal telemático pendiente) ·
     consentimiento informado · auditoría local
     ============================================================ */

  var calState = { anio: new Date().getFullYear(), mes: new Date().getMonth() };
  var filtroCitas = 'todas';

  var MOTIVOS = [
    'Duda sobre la medicación',
    'Resultados de pruebas',
    'Cita o cambio de fecha',
    'Síntomas nuevos o cambio de estado',
    'Receta o informe',
    'Duda administrativa',
    'Otro'
  ];

  function profesionales() { return DB.get('profesionales', []); }
  function guardarProfesionales(l) { DB.set('profesionales', l); }
  function citas() { return DB.get('citas', []); }
  function guardarCitas(l) { DB.set('citas', l); }
  function mensajes() { return DB.get('mensajes', []); }
  function guardarMensajes(l) { DB.set('mensajes', l); }
  function nombrePaciente() {
    var el = document.getElementById('pNombre');
    return el && el.value ? el.value.trim() : '';
  }
  function profPorId(id) {
    return profesionales().filter(function (p) { return p.id === id; })[0] || null;
  }

  /* ---------- 6.1 · Marcado de la vista ---------- */
  function htmlConsulta() {
    var optsRol = Object.keys(ROLES).map(function (r) {
      return '<option value="' + r + '">' + ROLES[r] + '</option>';
    }).join('');
    var optsMotivo = MOTIVOS.map(function (m) {
      return '<option>' + esc(m) + '</option>';
    }).join('');
    var req = CONFIG.telematico.requisitos.map(function (r) {
      return '<li>' + esc(r) + '</li>';
    }).join('');

    return '' +
    avisoLimite('Esta pestaña <strong>no transmite datos a ningún servidor</strong>. Prepara citas y mensajes en el dispositivo; el envío real lo haces tú desde tu correo o tu WhatsApp. El canal telemático cifrado está diseñado pero <strong>desactivado</strong> hasta la validación sanitaria.') +

    '<article class="tarjeta">' +
      '<div class="tarjeta-cab"><p class="etiqueta">Equipo</p><h2>👩⚕️ Mi equipo sanitario</h2></div>' +
      '<p class="nota">Registra a las personas con las que te comunicas. Todo queda en este dispositivo.</p>' +
      '<form id="kpFormProf" autocomplete="off">' +
        '<div class="kp-grid2">' +
          '<div><label for="kpProfNombre">Nombre y apellidos *</label><input id="kpProfNombre" required></div>' +
          '<div><label for="kpProfRol">Perfil profesional</label><select id="kpProfRol">' + optsRol + '</select></div>' +
          '<div><label for="kpProfCentro">Centro o consulta</label><input id="kpProfCentro"></div>' +
          '<div><label for="kpProfEmail">Correo electrónico</label><input id="kpProfEmail" type="email" inputmode="email"></div>' +
          '<div><label for="kpProfTel">Teléfono</label><input id="kpProfTel" type="tel" inputmode="tel"></div>' +
          '<div><label for="kpProfWa">WhatsApp (con prefijo, ej. 34600111222)</label><input id="kpProfWa" type="tel" inputmode="tel"></div>' +
          '<div><label for="kpProfCanal">Canal preferido</label><select id="kpProfCanal"><option value="email">Correo electrónico</option><option value="whatsapp">WhatsApp</option><option value="telematico">Canal telemático</option></select></div>' +
          '<div><label for="kpProfHorario">Ventana de contacto</label><input id="kpProfHorario" placeholder="Ej.: martes de 9 a 11 h"></div>' +
        '</div>' +
        '<button class="principal" type="submit">Añadir al equipo</button>' +
      '</form>' +
      '<ul class="lista" id="kpListaProf"></ul>' +
    '</article>' +

    '<article class="tarjeta" id="kpCalendarioCard">' +
      '<div class="tarjeta-cab"><p class="etiqueta">Agenda</p><h2>📅 Citas presenciales y telemáticas</h2></div>' +
      '<div class="segmento" id="kpFiltroCitas" role="group" aria-label="Filtrar citas">' +
        '<button type="button" class="activo" data-kp-filtro="todas" aria-pressed="true">Todas</button>' +
        '<button type="button" data-kp-filtro="presencial" aria-pressed="false">Presenciales</button>' +
        '<button type="button" data-kp-filtro="telematica" aria-pressed="false">Telemáticas</button>' +
      '</div>' +
      '<div id="kpCalendario"></div>' +
      '<form id="kpFormCita" autocomplete="off">' +
        '<div class="kp-grid2">' +
          '<div><label for="kpCitaTipo">Tipo de cita</label><select id="kpCitaTipo"><option value="presencial">Presencial</option><option value="telematica">Telemática (teléfono o vídeo)</option></select></div>' +
          '<div><label for="kpCitaProf">Profesional</label><select id="kpCitaProf"></select></div>' +
          '<div><label for="kpCitaFecha">Fecha y hora *</label><input id="kpCitaFecha" type="datetime-local" required></div>' +
          '<div><label for="kpCitaDur">Duración (min)</label><input id="kpCitaDur" type="number" inputmode="numeric" value="20" min="5" max="180" step="5"></div>' +
          '<div><label for="kpCitaLugar">Lugar o enlace</label><input id="kpCitaLugar" placeholder="Ej.: Consulta 2, Hospital…"></div>' +
          '<div><label for="kpCitaMotivo">Motivo</label><input id="kpCitaMotivo" placeholder="Ej.: revisión de tensión"></div>' +
        '</div>' +
        '<label for="kpCitaNotas">Notas para la consulta</label>' +
        '<input id="kpCitaNotas" placeholder="Ej.: llevar el registro de tensión de los últimos 15 días">' +
        '<button class="principal" type="submit">Guardar cita</button>' +
      '</form>' +
      '<h3 style="margin-top:1.3rem;color:var(--brand)">Próximas citas</h3>' +
      '<ul class="lista" id="kpCitasProximas"></ul>' +
      '<h3 style="margin-top:1.2rem;color:var(--brand)">Citas anteriores</h3>' +
      '<ul class="lista" id="kpCitasPasadas"></ul>' +
    '</article>' +

    '<article class="tarjeta">' +
      '<div class="tarjeta-cab"><p class="etiqueta">Comunicación</p><h2>💬 Mensajes al equipo</h2></div>' +
      '<div class="kp-alerta"><strong>Antes de escribir:</strong> el correo electrónico y WhatsApp <strong>no son canales cifrados</strong>. Úsalos sólo para citas, recetas o cuestiones administrativas. No envíes datos clínicos sensibles ni informes adjuntos por estos canales. La información clínica debe ir por el canal telemático validado o en consulta presencial.</div>' +
      '<div class="kp-grid2">' +
        '<div><label for="kpMsgProf">Profesional</label><select id="kpMsgProf"></select></div>' +
        '<div><label for="kpMsgMotivo">Motivo</label><select id="kpMsgMotivo">' + optsMotivo + '</select></div>' +
        '<div><label for="kpMsgCanal">Canal</label><select id="kpMsgCanal"><option value="email">Correo electrónico</option><option value="whatsapp">WhatsApp</option><option value="telematico">Canal telemático</option></select></div>' +
        '<div><label for="kpMsgAsunto">Asunto</label><input id="kpMsgAsunto" placeholder="Ej.: cambio de cita"></div>' +
      '</div>' +
      '<label for="kpMsgCuerpo">Mensaje</label>' +
      '<textarea id="kpMsgCuerpo" rows="4" placeholder="Escribe tu mensaje sin datos clínicos sensibles…"></textarea>' +
      '<div class="acciones-inline">' +
        '<button class="principal" style="width:auto;margin-top:0" type="button" data-kp-accion="msg-preparar">Preparar y abrir canal</button>' +
        '<button class="secundario" type="button" data-kp-accion="msg-guardar">Guardar en bandeja</button>' +
        '<button class="secundario" type="button" data-kp-accion="msg-telematico" disabled title="Pendiente de validación sanitaria">Enviar cifrado <span class="kp-pend">pendiente</span></button>' +
      '</div>' +
      '<h3 style="margin-top:1.3rem;color:var(--brand)">Bandeja local</h3>' +
      '<ul class="lista" id="kpBandeja"></ul>' +
      '<label for="kpRespuesta">Registrar respuesta recibida</label>' +
      '<textarea id="kpRespuesta" rows="3" placeholder="Pega aquí el texto que te ha enviado el profesional"></textarea>' +
      '<button class="secundario" type="button" data-kp-accion="msg-importar">Guardar respuesta</button>' +
    '</article>' +

    '<article class="tarjeta">' +
      '<div class="tarjeta-cab"><p class="etiqueta">Consentimiento</p><h2>📝 Consentimiento para comunicaciones</h2></div>' +
      '<div id="kpConsentimiento"></div>' +
    '</article>' +

    '<article class="tarjeta">' +
      '<div class="tarjeta-cab"><p class="etiqueta">Transparencia</p><h2>🔍 Limitaciones y requisitos de validación</h2></div>' +
      '<p class="nota">Los módulos de interacción están <strong>preparados pero no operativos</strong>. Antes de activarlos debe cumplirse esta lista:</p>' +
      '<ul class="pasos">' + req + '</ul>' +
      '<div class="kp-info"><strong>Qué hace hoy el módulo:</strong> guarda citas y mensajes en el dispositivo, abre tu correo o WhatsApp con el texto ya redactado y genera archivos <code>.ics</code> para tu calendario. <strong>Qué no hace:</strong> no recibe respuestas automáticas, no accede a historia clínica y no envía nada sin que tú pulses el botón.</div>' +
      '<h3 style="margin-top:1rem;color:var(--brand)">Registro de actividad (auditoría local)</h3>' +
      '<p class="nota">Trazabilidad de lo que ocurre en este dispositivo. Útil para la validación y para el paciente.</p>' +
      '<ul class="kp-aud" id="kpAuditoria"></ul>' +
    '</article>';
  }

  /* ---------- 6.2 · Creación y refresco ---------- */
  function crearVistaConsulta() {
    if (document.getElementById('vista-consulta')) return;
    var main = document.getElementById('contenido');
    if (!main) return;
    var sec = document.createElement('section');
    sec.id = 'vista-consulta';
    sec.className = 'vista';
    sec.setAttribute('aria-label', 'Consulta médica');
    sec.innerHTML = htmlConsulta();
    main.appendChild(sec);
    engancharConsulta();
    refrescarConsulta();
    audit('vista_consulta_creada', 'v' + VERSION);
  }

  function refrescarConsulta() {
    if (!document.getElementById('vista-consulta')) return;
    rellenarSelects();
    renderProfesionales();
    renderCalendario();
    renderCitas();
    renderBandeja();
    renderConsentimiento();
    renderAuditoria();
  }

  function rellenarSelects() {
    var lista = profesionales();
    var opts = '<option value="">— sin asignar —</option>' + lista.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.nombre) + ' · ' + esc(ROLES[p.rol] || 'Profesional') + '</option>';
    }).join('');
    ['kpCitaProf', 'kpMsgProf'].forEach(function (id) {
      var sel = document.getElementById(id);
      if (!sel) return;
      var previo = sel.value;
      sel.innerHTML = opts;
      if (previo) sel.value = previo;
    });
  }

  /* ---------- 6.3 · Equipo sanitario ---------- */
  function renderProfesionales() {
    var ul = document.getElementById('kpListaProf');
    if (!ul) return;
    var lista = profesionales();
    if (!lista.length) {
      ul.innerHTML = '<li><span class="nota">Todavía no has añadido a nadie. Empieza por tu cardiólogo o cardióloga.</span></li>';
      return;
    }
    ul.innerHTML = lista.map(function (p) {
      var chips = '';
      if (p.email) chips += '<span class="kp-chip">✉️ ' + esc(p.email) + '</span>';
      if (p.tel) chips += '<span class="kp-chip">☎️ ' + esc(p.tel) + '</span>';
      if (p.whatsapp) chips += '<span class="kp-chip">💬 ' + esc(p.whatsapp) + '</span>';
      if (p.horario) chips += '<span class="kp-chip">🕘 ' + esc(p.horario) + '</span>';
      return '<li style="display:block">' +
        '<div style="display:flex;justify-content:space-between;gap:.6rem;align-items:flex-start;flex-wrap:wrap">' +
          '<div><strong>' + esc(p.nombre) + '</strong><br>' +
            '<span class="nota">' + esc(ROLES[p.rol] || 'Profesional') + (p.centro ? ' · ' + esc(p.centro) : '') + '</span>' +
          '</div>' +
          '<div class="acciones-item">' +
            (p.email ? '<button class="btn-mini" type="button" data-kp-accion="prof-email" data-kp-id="' + esc(p.id) + '" aria-label="Escribir correo a ' + esc(p.nombre) + '">✉️</button>' : '') +
            (p.whatsapp ? '<button class="btn-mini" type="button" data-kp-accion="prof-wa" data-kp-id="' + esc(p.id) + '" aria-label="Abrir WhatsApp con ' + esc(p.nombre) + '">💬</button>' : '') +
            '<button class="btn-mini editar" type="button" data-kp-accion="prof-cita" data-kp-id="' + esc(p.id) + '" aria-label="Añadir cita con ' + esc(p.nombre) + '">📅</button>' +
            '<button class="btn-mini" type="button" data-kp-accion="prof-borrar" data-kp-id="' + esc(p.id) + '" aria-label="Eliminar a ' + esc(p.nombre) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
        (chips ? '<div class="kp-chips">' + chips + '</div>' : '') +
        '</li>';
    }).join('');
  }

  function altaProfesional() {
    var nombre = document.getElementById('kpProfNombre').value.trim();
    if (!nombre) { toast('Falta el nombre'); return; }
    var lista = profesionales();
    lista.push({
      id: uid(),
      nombre: nombre,
      rol: document.getElementById('kpProfRol').value,
      centro: document.getElementById('kpProfCentro').value.trim(),
      email: document.getElementById('kpProfEmail').value.trim(),
      tel: document.getElementById('kpProfTel').value.trim(),
      whatsapp: document.getElementById('kpProfWa').value.trim(),
      canal: document.getElementById('kpProfCanal').value,
      horario: document.getElementById('kpProfHorario').value.trim(),
      alta: new Date().toISOString()
    });
    guardarProfesionales(lista);
    document.getElementById('kpFormProf').reset();
    refrescarConsulta();
    audit('profesional_alta', nombre);
    toast('Profesional añadido');
  }

  /* ---------- 6.4 · Calendario y citas ---------- */
  function renderCalendario() {
    var cont = document.getElementById('kpCalendario');
    if (!cont) return;
    var anio = calState.anio, mes = calState.mes;
    var primero = new Date(anio, mes, 1);
    var total = new Date(anio, mes + 1, 0).getDate();
    var offset = (primero.getDay() + 6) % 7;
    var lista = citas();
    var hoy = hoyISO();
    var celdas = '';
    for (var i = 0; i < offset; i++) celdas += '<span class="kp-cal-vacio" aria-hidden="true"></span>';
    for (var d = 1; d <= total; d++) {
      var iso = anio + '-' + String(mes + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      var delDia = lista.filter(function (c) { return String(c.fecha || '').slice(0, 10) === iso; });
      var cl = 'kp-cal-dia';
      if (delDia.length) cl += ' kp-cal-con';
      if (iso === hoy) cl += ' kp-cal-hoy';
      celdas += '<button type="button" class="' + cl + '" data-kp-dia="' + iso + '" aria-label="' +
        d + ' de ' + MESES[mes] + (delDia.length ? ', ' + delDia.length + ' cita o citas' : '') + '">' +
        d + (delDia.length ? '<i class="kp-cal-punto"></i>' : '') + '</button>';
    }
    cont.innerHTML =
      '<div class="kp-cal-cab">' +
        '<button type="button" data-kp-mes="-1" aria-label="Mes anterior">‹</button>' +
        '<strong>' + MESES[mes] + ' ' + anio + '</strong>' +
        '<button type="button" data-kp-mes="1" aria-label="Mes siguiente">›</button>' +
      '</div>' +
      '<div class="kp-cal-dias" aria-hidden="true">' + DIAS.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="kp-cal-grid">' + celdas + '</div>' +
      (filtroCitas !== 'todas' ? '<p class="nota" style="margin-top:.5rem">Mostrando sólo citas ' + (filtroCitas === 'presencial' ? 'presenciales' : 'telemáticas') + '.</p>' : '');
  }

  function itemCita(c) {
    var tipo = c.tipo === 'presencial' ? 'Presencial' : 'Telemática';
    var chips = '<span class="kp-chip">' + tipo + '</span>' +
      (c.profesional ? '<span class="kp-chip">' + esc(c.profesional) + '</span>' : '') +
      (c.lugar ? '<span class="kp-chip">' + esc(c.lugar) + '</span>' : '') +
      (c.estado === 'realizada' ? '<span class="kp-ok">realizada</span>' : '') +
      (c.estado === 'cancelada' ? '<span class="kp-no">cancelada</span>' : '');
    return '<li style="display:block">' +
      '<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;align-items:flex-start">' +
        '<div><strong>' + esc(fmtFecha(c.fecha)) + '</strong>' +
          (c.motivo ? '<br><span class="nota">' + esc(c.motivo) + '</span>' : '') +
          (c.notas ? '<br><span class="nota">📝 ' + esc(c.notas) + '</span>' : '') +
        '</div>' +
        '<div class="acciones-item">' +
          '<button class="btn-mini editar" type="button" data-kp-accion="cita-ics" data-kp-id="' + esc(c.id) + '" aria-label="Añadir esta cita a mi calendario">📆</button>' +
          '<button class="btn-mini editar" type="button" data-kp-accion="cita-hecha" data-kp-id="' + esc(c.id) + '" aria-label="Marcar como realizada">✔️</button>' +
          '<button class="btn-mini" type="button" data-kp-accion="cita-cancelar" data-kp-id="' + esc(c.id) + '" aria-label="Cancelar cita">✖️</button>' +
          '<button class="btn-mini" type="button" data-kp-accion="cita-borrar" data-kp-id="' + esc(c.id) + '" aria-label="Eliminar cita">🗑️</button>' +
        '</div>' +
      '</div>' +
      '<div class="kp-chips">' + chips + '</div>' +
      '</li>';
  }

  function renderCitas() {
    var prox = document.getElementById('kpCitasProximas');
    var pas = document.getElementById('kpCitasPasadas');
    if (!prox || !pas) return;
    var ahora = new Date().toISOString().slice(0, 16);
    var lista = citas().filter(function (c) {
      return filtroCitas === 'todas' || c.tipo === filtroCitas;
    });
    var futuras = lista.filter(function (c) { return String(c.fecha) >= ahora && c.estado !== 'cancelada'; })
      .sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    var anteriores = lista.filter(function (c) { return String(c.fecha) < ahora || c.estado === 'cancelada'; })
      .sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });

    prox.innerHTML = futuras.length ? futuras.map(itemCita).join('')
      : '<li><span class="nota">No hay citas próximas registradas.</span></li>';
    pas.innerHTML = anteriores.length ? anteriores.slice(0, 30).map(itemCita).join('')
      : '<li><span class="nota">Sin historial de citas.</span></li>';
  }

  function altaCita() {
    var fecha = document.getElementById('kpCitaFecha').value;
    if (!fecha) { toast('Indica la fecha y la hora'); return; }
    var pid = document.getElementById('kpCitaProf').value;
    var p = profPorId(pid);
    var lista = citas();
    lista.push({
      id: uid(),
      fecha: fecha,
      tipo: document.getElementById('kpCitaTipo').value,
      profId: pid || '',
      profesional: p ? p.nombre : '',
      duracion: document.getElementById('kpCitaDur').value || '20',
      lugar: document.getElementById('kpCitaLugar').value.trim(),
      motivo: document.getElementById('kpCitaMotivo').value.trim(),
      notas: document.getElementById('kpCitaNotas').value.trim(),
      estado: 'prevista',
      creada: new Date().toISOString()
    });
    guardarCitas(lista);
    document.getElementById('kpFormCita').reset();
    document.getElementById('kpCitaDur').value = '20';
    refrescarConsulta();
    audit('cita_alta', fecha);
    toast('Cita guardada');
  }

  function icsLocal(d) {
    function z(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + 'T' + z(d.getHours()) + z(d.getMinutes()) + '00';
  }
  function limpioICS(s) {
    return String(s == null ? '' : s).replace(/[\\;,]/g, ' ').replace(/[\r\n]+/g, ' ');
  }
  function descargarICS(c) {
    var ini = new Date(c.fecha);
    if (isNaN(ini.getTime())) { toast('La fecha de la cita no es válida'); return; }
    var fin = new Date(ini.getTime() + (parseInt(c.duracion, 10) || 20) * 60000);
    var ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Re-Late Kardia//Consulta medica//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + c.id + '@re-late-kardia',
      'DTSTAMP:' + icsLocal(new Date()),
      'DTSTART:' + icsLocal(ini),
      'DTEND:' + icsLocal(fin),
      'SUMMARY:' + limpioICS('Cita ' + (c.tipo === 'presencial' ? 'presencial' : 'telematica') + (c.motivo ? ': ' + c.motivo : '')),
      'LOCATION:' + limpioICS(c.lugar || ''),
      'DESCRIPTION:' + limpioICS((c.profesional ? 'Profesional: ' + c.profesional + '. ' : '') + (c.notas || '') + ' Re-Late Kardia.'),
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    if (descargar('cita-' + String(c.fecha).slice(0, 10) + '.ics', ics, 'text/calendar;charset=utf-8')) {
      audit('cita_ics', c.id);
      toast('Archivo .ics descargado: ábrelo para añadirlo a tu calendario');
    }
  }

  /* ---------- 6.5 · Canales de contacto ---------- */
  function abrirEmail(prof, asunto, cuerpo) {
    if (!prof || !prof.email) { toast('Este profesional no tiene correo registrado'); return false; }
    var url = 'mailto:' + encodeURIComponent(prof.email) +
      '?subject=' + encodeURIComponent(asunto || '') +
      '&body=' + encodeURIComponent(cuerpo || '');
    window.location.href = url;
    return true;
  }
  function abrirWhatsApp(prof, texto) {
    if (!prof || !prof.whatsapp) { toast('Este profesional no tiene WhatsApp registrado'); return false; }
    var num = String(prof.whatsapp).replace(/[^0-9]/g, '');
    if (num.length < 8) { toast('El número de WhatsApp no parece válido'); return false; }
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto || ''), '_blank', 'noopener');
    return true;
  }
  function firmaMensaje() {
    var lineas = ['', '—'];
    var n = nombrePaciente();
    if (n) lineas.push(n);
    lineas.push('Enviado desde Re-Late Kardia');
    return lineas.join('\n');
  }
  function datosMensaje() {
    return {
      profId: (document.getElementById('kpMsgProf') || {}).value || '',
      motivo: (document.getElementById('kpMsgMotivo') || {}).value || '',
      canal: (document.getElementById('kpMsgCanal') || {}).value || 'email',
      asunto: ((document.getElementById('kpMsgAsunto') || {}).value || '').trim(),
      cuerpo: ((document.getElementById('kpMsgCuerpo') || {}).value || '').trim()
    };
  }
  function guardarMensaje(d, estado) {
    var p = profPorId(d.profId);
    var lista = mensajes();
    lista.unshift({
      id: uid(),
      ts: new Date().toISOString(),
      direccion: 'salida',
      profId: d.profId,
      profesional: p ? p.nombre : 'Sin asignar',
      canal: d.canal,
      motivo: d.motivo,
      asunto: d.asunto || d.motivo || 'Mensaje',
      cuerpo: d.cuerpo,
      estado: estado || 'borrador'
    });
    guardarMensajes(lista);
    renderBandeja();
    return lista[0];
  }

  function renderBandeja() {
    var ul = document.getElementById('kpBandeja');
    if (!ul) return;
    var lista = mensajes();
    if (!lista.length) {
      ul.innerHTML = '<li><span class="nota">Bandeja vacía. Los mensajes que prepares quedarán registrados aquí.</span></li>';
      return;
    }
    ul.innerHTML = lista.slice(0, 40).map(function (m) {
      var eti = m.direccion === 'entrada' ? '<span class="kp-ok">respuesta recibida</span>'
        : (m.estado === 'abierto' ? '<span class="kp-chip">canal abierto · sin confirmar envío</span>' : '<span class="kp-chip">borrador</span>');
      return '<li style="display:block">' +
        '<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;align-items:flex-start">' +
          '<div><strong>' + esc(m.asunto) + '</strong><br>' +
            '<span class="nota">' + esc(m.profesional) + ' · ' + esc(fmtFecha(m.ts)) + ' · ' + esc(m.canal) + '</span>' +
          '</div>' +
          '<div class="acciones-item">' +
            '<button class="btn-mini editar" type="button" data-kp-accion="msg-copiar" data-kp-id="' + esc(m.id) + '" aria-label="Copiar el texto del mensaje">📋</button>' +
            '<button class="btn-mini" type="button" data-kp-accion="msg-borrar" data-kp-id="' + esc(m.id) + '" aria-label="Eliminar del registro">🗑️</button>' +
          '</div>' +
        '</div>' +
        '<div class="kp-chips">' + eti + (m.motivo ? '<span class="kp-chip">' + esc(m.motivo) + '</span>' : '') + '</div>' +
        '<p class="nota" style="margin-top:.35rem">' + esc(m.cuerpo.slice(0, 240)) + (m.cuerpo.length > 240 ? '…' : '') + '</p>' +
        '</li>';
    }).join('');
  }

  /* ---------- 6.6 · Consentimiento ---------- */
  var TEXTO_CONSENT = '' +
    '<p><strong>Qué autorizas.</strong> Que Re-Late Kardia guarde en este dispositivo los datos de contacto de tu equipo sanitario, tus citas y los mensajes que redactes, para que puedas prepararlos y enviarlos tú mismo.</p>' +
    '<p><strong>Qué no autorizas con esto.</strong> Ningún envío automático. La aplicación no transmite información a terceros ni accede a tu historia clínica.</p>' +
    '<p><strong>Riesgos de los canales abiertos.</strong> El correo electrónico y WhatsApp no están cifrados de extremo a extremo. Por eso el módulo te limita a usarlos para cuestiones administrativas (citas, recetas, avisos) y no para datos clínicos sensibles.</p>' +
    '<p><strong>Tus derechos.</strong> Puedes revocar este consentimiento en cualquier momento, borrar los datos desde este mismo dispositivo y solicitar información a tu centro sanitario conforme al RGPD (UE) 2016/679 y a la LOPDGDD 3/2018.</p>' +
    '<p><strong>Límite actual.</strong> El canal telemático cifrado está implementado pero desactivado hasta la validación sanitaria del módulo.</p>';

  function renderConsentimiento() {
    var cont = document.getElementById('kpConsentimiento');
    if (!cont) return;
    var c = DB.get('consentimiento', null);
    if (c && c.aceptado) {
      cont.innerHTML = '<div class="kp-info"><strong>Consentimiento registrado</strong><br>' +
        'Versión ' + esc(c.version) + ' · ' + esc(fmtFecha(c.fecha)) +
        (c.nombre ? '<br>Titular: ' + esc(c.nombre) : '') +
        '</div>' +
        '<button class="secundario" type="button" data-kp-accion="consent-revocar">Revocar consentimiento</button>';
      return;
    }
    cont.innerHTML = '<div class="nota" style="line-height:1.55">' + TEXTO_CONSENT + '</div>' +
      '<label style="display:flex;gap:.5rem;align-items:flex-start;margin-top:.8rem;font-weight:600">' +
        '<input type="checkbox" id="kpConsentCheck" style="width:auto;min-height:auto;margin-top:.25rem;flex:0 0 auto">' +
        '<span>He leído la información y acepto el tratamiento descrito.</span>' +
      '</label>' +
      '<button class="secundario" type="button" data-kp-accion="consent-aceptar">Registrar consentimiento</button>';
  }

  function renderAuditoria() {
    var ul = document.getElementById('kpAuditoria');
    if (!ul) return;
    var l = DB.get('auditoria', []).slice(0, 8);
    ul.innerHTML = l.length ? l.map(function (a) {
      return '<li>' + esc(fmtFecha(a.ts)) + ' · <strong>' + esc(a.accion) + '</strong>' + (a.detalle ? ' · ' + esc(a.detalle) : '') + '</li>';
    }).join('') : '<li>Sin registros todavía.</li>';
  }

  /* ---------- 6.7 · Interacción ---------- */
  function engancharConsulta() {
    if (window.__KP_CONSULTA_LISTENERS__) return;
    window.__KP_CONSULTA_LISTENERS__ = true;

    document.addEventListener('submit', function (e) {
      if (e.target.id === 'kpFormProf') { e.preventDefault(); altaProfesional(); }
      if (e.target.id === 'kpFormCita') { e.preventDefault(); altaCita(); }
    });

    document.addEventListener('click', function (e) {
      var filtro = e.target.closest('[data-kp-filtro]');
      if (filtro) {
        filtroCitas = filtro.getAttribute('data-kp-filtro');
        $$('#kpFiltroCitas button').forEach(function (b) {
          var on = b === filtro;
          b.classList.toggle('activo', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderCitas();
        return;
      }

      var dia = e.target.closest('[data-kp-dia]');
      if (dia) {
        var campo = document.getElementById('kpCitaFecha');
        if (campo) {
          campo.value = dia.getAttribute('data-kp-dia') + 'T10:00';
          campo.focus();
          toast('Fecha seleccionada: ' + dia.getAttribute('data-kp-dia'));
        }
        return;
      }

      var mes = e.target.closest('[data-kp-mes]');
      if (mes) {
        calState.mes += parseInt(mes.getAttribute('data-kp-mes'), 10);
        if (calState.mes > 11) { calState.mes = 0; calState.anio++; }
        if (calState.mes < 0) { calState.mes = 11; calState.anio--; }
        renderCalendario();
        return;
      }

      var acc = e.target.closest('[data-kp-accion]');
      if (!acc) return;
      manejarAccionConsulta(acc.getAttribute('data-kp-accion'), acc.getAttribute('data-kp-id'));
    });
  }

  function manejarAccionConsulta(accion, id) {
    var p, lista, i;

    switch (accion) {
      /* --- equipo --- */
      case 'prof-email':
        p = profPorId(id);
        if (p) {
          abrirEmail(p, 'Contacto desde Re-Late Kardia', 'Estimado equipo sanitario:' + firmaMensaje());
          audit('canal_email', p.nombre);
        }
        break;

      case 'prof-wa':
        p = profPorId(id);
        if (p) {
          abrirWhatsApp(p, 'Hola, le escribo desde Re-Late Kardia para una cuestión administrativa.');
          audit('canal_whatsapp', p.nombre);
        }
        break;

      case 'prof-cita':
        var sel = document.getElementById('kpCitaProf');
        if (sel) sel.value = id;
        var card = document.getElementById('kpCalendarioCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var fecha = document.getElementById('kpCitaFecha');
        if (fecha && !fecha.value) fecha.value = hoyISO() + 'T10:00';
        break;

      case 'prof-borrar':
        p = profPorId(id);
        if (p && confirm('¿Eliminar a ' + p.nombre + ' de tu equipo?')) {
          guardarProfesionales(profesionales().filter(function (x) { return x.id !== id; }));
          refrescarConsulta();
          audit('profesional_baja', p.nombre);
          toast('Profesional eliminado');
        }
        break;

      /* --- citas --- */
      case 'cita-ics':
        lista = citas();
        for (i = 0; i < lista.length; i++) if (lista[i].id === id) descargarICS(lista[i]);
        break;

      case 'cita-hecha':
        cambiarEstadoCita(id, 'realizada');
        break;

      case 'cita-cancelar':
        cambiarEstadoCita(id, 'cancelada');
        break;

      case 'cita-borrar':
        if (confirm('¿Eliminar esta cita del registro?')) {
          guardarCitas(citas().filter(function (c) { return c.id !== id; }));
          refrescarConsulta();
          audit('cita_baja', id);
        }
        break;

      /* --- mensajes --- */
      case 'msg-preparar':
        prepararMensaje();
        break;

      case 'msg-guardar':
        var d = datosMensaje();
        if (!d.cuerpo) { toast('Escribe el mensaje'); break; }
        guardarMensaje(d, 'borrador');
        audit('mensaje_borrador', d.asunto || d.motivo);
        toast('Guardado en la bandeja local');
        break;

      case 'msg-telematico':
        toast('Canal telemático pendiente de validación sanitaria');
        break;

      case 'msg-copiar':
        lista = mensajes();
        for (i = 0; i < lista.length; i++) {
          if (lista[i].id === id) {
            copiarTexto(lista[i].asunto + '\n\n' + lista[i].cuerpo);
            audit('mensaje_copiado', lista[i].id);
          }
        }
        break;

      case 'msg-borrar':
        if (confirm('¿Eliminar este mensaje del registro local?')) {
          guardarMensajes(mensajes().filter(function (m) { return m.id !== id; }));
          renderBandeja();
          audit('mensaje_baja', id);
        }
        break;

      case 'msg-importar':
        importarRespuesta();
        break;

      /* --- consentimiento --- */
      case 'consent-aceptar':
        var chk = document.getElementById('kpConsentCheck');
        if (!chk || !chk.checked) { toast('Marca la casilla para registrar el consentimiento'); break; }
        DB.set('consentimiento', {
          aceptado: true,
          version: '1.0',
          fecha: new Date().toISOString(),
          nombre: nombrePaciente(),
          modulo: VERSION
        });
        renderConsentimiento();
        audit('consentimiento_aceptado', 'v1.0');
        toast('Consentimiento registrado');
        break;

      case 'consent-revocar':
        if (confirm('¿Revocar el consentimiento? Se borrará el registro de aceptación.')) {
          DB.set('consentimiento', { aceptado: false, fecha: new Date().toISOString(), version: '1.0' });
          renderConsentimiento();
          audit('consentimiento_revocado', '');
          toast('Consentimiento revocado');
        }
        break;
    }
  }

  function cambiarEstadoCita(id, estado) {
    var lista = citas();
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) { lista[i].estado = estado; }
    }
    guardarCitas(lista);
    refrescarConsulta();
    audit('cita_' + estado, id);
    toast('Cita marcada como ' + estado);
  }

  function prepararMensaje() {
    var d = datosMensaje();
    if (!d.cuerpo) { toast('Escribe el mensaje antes de abrirlo'); return; }
    var cons = DB.get('consentimiento', null);
    if (!cons || !cons.aceptado) {
      toast('Registra primero el consentimiento para comunicaciones');
      var card = document.getElementById('kpConsentimiento');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    var p = profPorId(d.profId);
    if (!p) { toast('Elige un profesional del equipo'); return; }

    var cuerpo = d.cuerpo + firmaMensaje();
    var abierto = false;
    if (d.canal === 'email') abierto = abrirEmail(p, d.asunto || d.motivo, cuerpo);
    else if (d.canal === 'whatsapp') abierto = abrirWhatsApp(p, cuerpo);
    else { toast('Canal telemático pendiente de validación sanitaria'); return; }

    if (abierto) {
      guardarMensaje(d, 'abierto');
      audit('mensaje_preparado', d.canal + ' · ' + p.nombre);
      toast('Mensaje preparado en ' + (d.canal === 'email' ? 'tu correo' : 'WhatsApp') + '. Pulsa enviar allí.');
    }
  }

  function importarRespuesta() {
    var ta = document.getElementById('kpRespuesta');
    if (!ta || !ta.value.trim()) { toast('Pega el texto de la respuesta'); return; }
    var d = datosMensaje();
    var p = profPorId(d.profId);
    var lista = mensajes();
    lista.unshift({
      id: uid(),
      ts: new Date().toISOString(),
      direccion: 'entrada',
      profId: d.profId,
      profesional: p ? p.nombre : 'Profesional',
      canal: 'registro manual',
      motivo: d.motivo,
      asunto: 'Respuesta recibida',
      cuerpo: ta.value.trim(),
      estado: 'recibido'
    });
    guardarMensajes(lista);
    ta.value = '';
    renderBandeja();
    audit('mensaje_respuesta', p ? p.nombre : '');
    toast('Respuesta guardada en la bandeja');
  }

  function copiarTexto(texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () {
        toast('Texto copiado');
      }).catch(function () { toast('No se pudo copiar'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('Texto copiado'); }
      catch (e) { toast('No se pudo copiar'); }
      ta.remove();
    }
  }
    /* ============================================================
     7 · VISTA · REHABILITACIÓN Y ACTIVIDAD
     Dos espacios: (1) rehabilitación cardíaca supervisada,
     (2) actividad tras el alta (contenido original intacto).
     Incluye orientador de seguridad, sesiones, pruebas de esfuerzo
     y contacto con el equipo de rehabilitación.
     ============================================================ */

  var subRehab = 'guia';

  function sesionesRehab() { return DB.get('rehabSesiones', []); }
  function guardarSesionesRehab(l) { DB.set('rehabSesiones', l); }
  function pruebasEsfuerzo() { return DB.get('pruebas', []); }
  function guardarPruebasEsfuerzo(l) { DB.set('pruebas', l); }

  /* ---------- 7.1 · Montaje de los dos espacios ---------- */
  function montarEspaciosActividad() {
    var vista = document.getElementById('vista-actividad');
    if (!vista || vista.getAttribute('data-kp-espacios')) return;
    vista.setAttribute('data-kp-espacios', '1');

    var cont = document.createElement('div');
    cont.id = 'kpEspaciosContenedor';
    cont.innerHTML =
      '<div class="segmento" id="kpEspacios" role="group" aria-label="Elegir espacio de trabajo">' +
        '<button type="button" class="activo" data-kp-espacio="rehab" aria-pressed="true">🏥 Rehabilitación cardíaca</button>' +
        '<button type="button" data-kp-espacio="alta" aria-pressed="false">🚶 Actividad tras el alta</button>' +
      '</div>' +
      '<div class="kp-espacio" id="kp-espacio-rehab">' + htmlRehab() + '</div>' +
      '<div class="kp-espacio" id="kp-espacio-alta" hidden></div>';

    vista.insertBefore(cont, vista.firstChild);

    var alta = cont.querySelector('#kp-espacio-alta');
    Array.prototype.slice.call(vista.children).forEach(function (n) {
      if (n !== cont) alta.appendChild(n);
    });

    engancharRehab();
    refrescarRehab();
    cambiarEspacio(DB.get('espacioActividad', 'rehab'), true);
  }

  function cambiarEspacio(clave, silencioso) {
    var rehab = document.getElementById('kp-espacio-rehab');
    var alta = document.getElementById('kp-espacio-alta');
    if (!rehab || !alta) return;
    var esRehab = clave !== 'alta';
    rehab.hidden = !esRehab;
    alta.hidden = esRehab;
    $$('#kpEspacios button').forEach(function (b) {
      var on = (b.getAttribute('data-kp-espacio') === 'rehab') === esRehab;
      b.classList.toggle('activo', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    DB.set('espacioActividad', esRehab ? 'rehab' : 'alta');
    if (!silencioso) {
      var main = document.getElementById('contenido');
      if (main) main.focus({ preventScroll: true });
    }
  }

  /* ---------- 7.2 · Marcado del espacio de rehabilitación ---------- */
  function htmlRehab() {
    return '' +
    '<div class="kp-aviso" role="note"><strong>Espacio de rehabilitación cardíaca</strong>' +
      'Este espacio <strong>no prescribe ejercicio</strong>. Orienta y registra; la intensidad, la progresión y el alta las decide tu equipo de rehabilitación. ' +
      'Si no has pasado por un programa de rehabilitación cardíaca, coméntalo con tu cardiólogo o cardióloga.</div>' +

    destacado({
      etiqueta: 'Enlace prioritario',
      titulo: 'Re-Late · Ejercicio y rehabilitación cardíaca',
      url: CONFIG.enlaces.ejercicio,
      desc: 'Programa guiado con progresiones por fases, calentamiento, fuerza suave y vuelta a la calma.'
    }) +

    '<div class="kp-sub" id="kpSubRehab" role="tablist" aria-label="Secciones de rehabilitación">' +
      '<button type="button" role="tab" class="activo" data-kp-sub="guia" aria-selected="true">🧭 Seguridad</button>' +
      '<button type="button" role="tab" data-kp-sub="sesiones" aria-selected="false">🏥 Sesiones</button>' +
      '<button type="button" role="tab" data-kp-sub="pruebas" aria-selected="false">🫀 Pruebas</button>' +
      '<button type="button" role="tab" data-kp-sub="contacto" aria-selected="false">📨 Contacto</button>' +
    '</div>' +

    '<div id="kpPanelesRehab">' +

      /* ---- panel: seguridad ---- */
      '<div data-kp-subpanel="guia">' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Orientación</p><h2>🧭 Orientador de seguridad del esfuerzo</h2></div>' +
          '<p class="nota">Calcula una zona aproximada de esfuerzo a partir de tu edad y tu pulso en reposo, y te recuerda las señales de alarma. ' +
            'Es una ayuda para conversar con tu equipo, nunca una prescripción.</p>' +
          '<form id="kpFormOrientar" autocomplete="off">' +
            '<div class="kp-grid2">' +
              '<div><label for="kpOrEdad">Edad</label><input id="kpOrEdad" type="number" inputmode="numeric" min="18" max="110" placeholder="68" required></div>' +
              '<div><label for="kpOrFcr">Pulso en reposo (lpm)</label><input id="kpOrFcr" type="number" inputmode="numeric" min="30" max="150" placeholder="72" required></div>' +
              '<div><label for="kpOrBeta">¿Tomas betabloqueantes?</label><select id="kpOrBeta"><option value="no">No / no lo sé</option><option value="si">Sí</option></select></div>' +
              '<div><label for="kpOrFase">Momento actual</label><select id="kpOrFase">' +
                '<option value="1">Fase I · Hospitalización</option>' +
                '<option value="2">Fase II · Rehabilitación supervisada</option>' +
                '<option value="3" selected>Fase III · Mantenimiento tras el alta</option>' +
              '</select></div>' +
            '</div>' +
            '<label style="display:flex;gap:.5rem;align-items:flex-start;margin-top:.8rem;font-weight:600">' +
              '<input type="checkbox" id="kpOrSintomas" style="width:auto;min-height:auto;margin-top:.25rem;flex:0 0 auto">' +
              '<span>Ahora mismo tengo dolor en el pecho, falta de aire en reposo o mareo</span>' +
            '</label>' +
            '<button class="principal" type="submit">Calcular orientación</button>' +
          '</form>' +
          '<div id="kpSalidaOrientar" role="status" aria-live="polite" style="margin-top:.8rem"></div>' +
        '</article>' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Alarma</p><h2>🚨 Detén la actividad y consulta</h2></div>' +
          '<div class="kp-alerta"><strong>Para la actividad y avisa a tu equipo sanitario si aparece:</strong><br>' +
            '· Dolor, presión u opresión en el pecho.<br>' +
            '· Falta de aire desproporcionada al esfuerzo.<br>' +
            '· Mareo, palpitaciones, sudor frío o sensación de desmayo.<br>' +
            '· Dolor que baja por el brazo, cuello o mandíbula.<br>' +
            '· Fatiga o palidez que no cede al parar.</div>' +
          '<div class="semaforo-box rojo" style="margin-top:.6rem">' +
            '<strong>Llama al 112 sin esperar</strong> si el dolor de pecho dura más de 5 minutos o aparece en reposo.</div>' +
          '<p class="nota">Estas señales son orientativas y coinciden con las recomendaciones de la Fundación Española del Corazón y de las guías de rehabilitación cardíaca. En caso de duda, consulta.</p>' +
        '</article>' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Dudas frecuentes</p><h2>❓ Preguntas habituales</h2></div>' +
          faqRehab() +
        '</article>' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Módulo futuro</p><h2>🤖 Asistente de ejercicio <span class="kp-pend">pendiente de validación</span></h2></div>' +
          '<p class="nota">Está previsto un asistente conversacional especializado en ejercicio y rehabilitación cardíaca, entrenado con material validado por el equipo clínico. ' +
            'Hasta su validación, <strong>no está activo</strong>: sólo funciona el orientador basado en reglas de esta pantalla, que no genera recomendaciones libres ni interpreta síntomas.</p>' +
          '<p class="nota">Mientras tanto, el material de referencia es el enlace prioritario superior y las guías oficiales de la pestaña de actividad.</p>' +
        '</article>' +

      '</div>' +

      /* ---- panel: sesiones ---- */
      '<div data-kp-subpanel="sesiones" hidden>' +
        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Fase supervisada</p><h2>🏥 Registrar sesión de rehabilitación</h2></div>' +
          '<form id="kpFormSesion" autocomplete="off">' +
            '<div class="kp-grid2">' +
              '<div><label for="kpSesFecha">Fecha</label><input id="kpSesFecha" type="date" required></div>' +
              '<div><label for="kpSesFase">Fase</label><select id="kpSesFase">' +
                '<option value="1">Fase I · Hospitalaria</option>' +
                '<option value="2" selected>Fase II · Supervisada</option>' +
                '<option value="3">Fase III · Domicilio</option>' +
              '</select></div>' +
              '<div><label for="kpSesTipo">Tipo de sesión</label><select id="kpSesTipo">' +
                '<option>Bicicleta estática</option><option>Cinta de marcha</option><option>Marcha o paseo</option>' +
                '<option>Fuerza con bandas o mancuernas</option><option>Ejercicios respiratorios</option>' +
                '<option>Relajación o estiramientos</option><option>Educación y charla</option><option>Otro</option>' +
              '</select></div>' +
              '<div><label for="kpSesMin">Duración (min)</label><input id="kpSesMin" type="number" inputmode="numeric" min="1" max="240" placeholder="30"></div>' +
              '<div><label for="kpSesFcMedia">FC media (lpm)</label><input id="kpSesFcMedia" type="number" inputmode="numeric" min="30" max="220"></div>' +
              '<div><label for="kpSesFcMax">FC máxima (lpm)</label><input id="kpSesFcMax" type="number" inputmode="numeric" min="30" max="220"></div>' +
              '<div><label for="kpSesBorg">Esfuerzo percibido (Borg)</label><select id="kpSesBorg">' +
                '<option value="9">9 · Muy ligero</option>' +
                '<option value="11" selected>11 · Ligero</option>' +
                '<option value="13">13 · Algo duro</option>' +
                '<option value="15">15 · Duro</option>' +
                '<option value="17">17 o más · Muy duro</option>' +
              '</select></div>' +
              '<div><label for="kpSesInc">Incidencias</label><select id="kpSesInc">' +
                '<option value="Ninguna">Ninguna</option><option>Fatiga excesiva</option><option>Disnea</option>' +
                '<option>Dolor torácico</option><option>Mareo o hipotensión</option><option>Palpitaciones o arritmia</option>' +
                '<option>Molestia muscular</option><option>Otra</option>' +
              '</select></div>' +
              '<div><label for="kpSesProf">Supervisada por</label><select id="kpSesProf"></select></div>' +
            '</div>' +
            '<label for="kpSesNotas">Notas</label>' +
            '<input id="kpSesNotas" placeholder="Ej.: buena tolerancia, sin dolor">' +
            '<button class="principal" type="submit">Guardar sesión</button>' +
          '</form>' +
        '</article>' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Seguimiento</p><h2>📋 Historial de sesiones</h2></div>' +
          '<div class="kp-kpi" id="kpKpiSesiones"></div>' +
          '<ul class="lista" id="kpListaSesiones"></ul>' +
        '</article>' +
      '</div>' +

      /* ---- panel: pruebas ---- */
      '<div data-kp-subpanel="pruebas" hidden>' +
        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Control</p><h2>🫀 Pruebas de esfuerzo y de imagen</h2></div>' +
          '<p class="nota">Aquí se <strong>transcriben los resultados que te entrega el hospital</strong>. La aplicación no interpreta pruebas ni sustituye el informe médico. ' +
            'Copia los datos tal como aparecen en el informe para poder llevarlos a la consulta.</p>' +
          '<form id="kpFormPrueba" autocomplete="off">' +
            '<div class="kp-grid2">' +
              '<div><label for="kpPrTipo">Tipo de prueba</label><select id="kpPrTipo">' +
                '<option value="Ergometría">Ergometría (cinta o bicicleta)</option>' +
                '<option value="Ergoespirometría">Ergoespirometría (CPET)</option>' +
                '<option value="Ecocardiograma de esfuerzo">Ecocardiograma de esfuerzo</option>' +
                '<option value="Prueba farmacológica">Prueba de esfuerzo farmacológica</option>' +
                '<option value="Gammagrafía de esfuerzo">Gammagrafía o SPECT de esfuerzo</option>' +
                '<option value="Otra">Otra prueba</option>' +
              '</select></div>' +
              '<div><label for="kpPrFecha">Fecha</label><input id="kpPrFecha" type="date" required></div>' +
              '<div><label for="kpPrCentro">Centro</label><input id="kpPrCentro" placeholder="Ej.: Hospital Universitario…"></div>' +
              '<div><label for="kpPrProtocolo">Protocolo</label><select id="kpPrProtocolo">' +
                '<option>Bruce</option><option>Bruce modificado</option><option>Naughton</option>' +
                '<option>Ramp</option><option>Bicicleta (vatios)</option><option>Farmacológica</option><option>No consta</option>' +
              '</select></div>' +
              '<div><label for="kpPrFcRep">FC en reposo (lpm)</label><input id="kpPrFcRep" type="number" inputmode="numeric" min="30" max="200"></div>' +
              '<div><label for="kpPrFcPico">FC pico alcanzada (lpm)</label><input id="kpPrFcPico" type="number" inputmode="numeric" min="30" max="240"></div>' +
              '<div><label for="kpPrTaRep">TA en reposo (mmHg)</label><input id="kpPrTaRep" placeholder="120/70"></div>' +
              '<div><label for="kpPrTaPico">TA pico (mmHg)</label><input id="kpPrTaPico" placeholder="165/85"></div>' +
              '<div><label for="kpPrMets">METs alcanzados</label><input id="kpPrMets" type="number" inputmode="decimal" step="0.1" min="0" max="25"></div>' +
              '<div><label for="kpPrVatios">Vatios</label><input id="kpPrVatios" type="number" inputmode="numeric" min="0" max="500"></div>' +
              '<div><label for="kpPrMin">Duración (min)</label><input id="kpPrMin" type="number" inputmode="numeric" min="1" max="60"></div>' +
              '<div><label for="kpPrFin">Motivo de finalización</label><select id="kpPrFin">' +
                '<option>Protocolo completado</option><option>Agotamiento muscular</option><option>Disnea</option>' +
                '<option>Dolor torácico</option><option>Cambios isquémicos en el ECG</option>' +
                '<option>Arritmia</option><option>Respuesta hipertensiva</option><option>Respuesta hipotensiva</option>' +
                '<option>Decisión del equipo médico</option><option>No consta</option>' +
              '</select></div>' +
              '<div><label for="kpPrAptitud">Aptitud para ejercicio según el informe</label><select id="kpPrAptitud">' +
                '<option>Apto sin restricciones</option><option>Apto con restricciones</option>' +
                '<option>Pendiente de valoración</option><option>No apto temporalmente</option><option>No consta</option>' +
              '</select></div>' +
            '</div>' +
            '<label for="kpPrConclusiones">Conclusiones o hallazgos del informe</label>' +
            '<textarea id="kpPrConclusiones" rows="3" placeholder="Transcribe literalmente el informe, sin interpretarlo"></textarea>' +
            '<label for="kpPrNotas">Notas personales</label>' +
            '<input id="kpPrNotas" placeholder="Ej.: preguntar en la próxima revisión">' +
            '<button class="principal" type="submit">Guardar prueba</button>' +
          '</form>' +
        '</article>' +

        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Historial</p><h2>📊 Pruebas registradas</h2></div>' +
          '<div class="kp-kpi" id="kpKpiPruebas"></div>' +
          '<ul class="lista" id="kpListaPruebas"></ul>' +
          '<div class="acciones-inline">' +
            '<button class="secundario" type="button" data-kp-accion="prueba-csv">Exportar a CSV</button>' +
          '</div>' +
          '<p class="nota" style="margin-top:.6rem">El CSV se puede abrir en Excel y entregar al equipo médico. No se envía a ningún servidor.</p>' +
        '</article>' +
      '</div>' +

      /* ---- panel: contacto ---- */
      '<div data-kp-subpanel="contacto" hidden>' +
        '<article class="tarjeta">' +
          '<div class="tarjeta-cab"><p class="etiqueta">Equipo</p><h2>📨 Mi equipo de rehabilitación</h2></div>' +
          '<p class="nota">Se muestran los profesionales de rehabilitación, fisioterapia, enfermería y cardiología que hayas dado de alta en <strong>Consulta médica</strong>.</p>' +
          '<div id="kpContactoRehab"></div>' +
          '<div class="kp-alerta" style="margin-top:.8rem"><strong>Recuerda:</strong> el correo y WhatsApp no son canales cifrados. Úsalos para cuestiones administrativas. Los datos clínicos se comentan en la sesión o por el canal telemático validado.</div>' +
        '</article>' +
      '</div>' +

    '</div>';
  }

  function faqRehab() {
    var items = [
      ['¿Puedo subir cuestas?', 'Sí, si puedes hablar mientras subes sin ahogarte. Empieza por rampas suaves y cortas, y evita pendientes fuertes las primeras semanas. Si aparece dolor en el pecho o falta de aire desproporcionada, detente y consulta.'],
      ['¿Puedo levantar peso?', 'Sigue la indicación de tu equipo. Habitualmente se recomiendan cargas ligeras con más repeticiones, evitando esfuerzos máximos y aguantar la respiración mientras empujas (maniobra de Valsalva) durante las primeras semanas.'],
      ['¿Y si hace frío, viento o mucho calor?', 'El frío intenso y el viento aumentan la carga sobre el corazón. Reduce la duración, abrígate en capas o haz la sesión en interior. Con calor, evita las horas centrales y hidrátate.'],
      ['¿Por qué mi pulso sube poco?', 'Si tomas betabloqueantes, el pulso no sube igual. En ese caso guíate por la escala de esfuerzo percibido (Borg 11–13) y por el test del habla, no sólo por las pulsaciones.'],
      ['¿Cuándo puedo empezar?', 'Tras el alta hospitalaria y con el visto bueno de tu equipo. Lo ideal es entrar en un programa de rehabilitación cardíaca: mejora la capacidad funcional y reduce el riesgo de nuevos eventos.'],
      ['¿Hay que calentar y estirar?', 'Sí. Calentamiento de 5 a 10 minutos, fase principal y vuelta a la calma de 5 a 10 minutos, sin parar de golpe, para evitar bajadas bruscas de tensión.']
    ];
    return items.map(function (it) {
      return '<details style="border-bottom:1px solid var(--line);padding:.5rem 0">' +
        '<summary style="cursor:pointer;font-weight:700;font-size:.92rem">' + esc(it[0]) + '</summary>' +
        '<p class="nota" style="margin-top:.4rem">' + esc(it[1]) + '</p></details>';
    }).join('') +
    '<p class="nota" style="margin-top:.6rem">Respuestas orientativas, alineadas con las guías de rehabilitación cardíaca. Tu equipo puede ajustarlas a tu caso.</p>';
  }

  /* ---------- 7.3 · Orientador de seguridad ---------- */
  function orientarEsfuerzo() {
    var salida = document.getElementById('kpSalidaOrientar');
    if (!salida) return;

    if (document.getElementById('kpOrSintomas') && document.getElementById('kpOrSintomas').checked) {
      salida.innerHTML = '<div class="kp-alerta"><strong>No hagas ejercicio ahora.</strong><br>' +
        'Con dolor en el pecho, falta de aire en reposo o mareo no se debe iniciar actividad física. Si el dolor dura más de 5 minutos o es intenso, <strong>llama al 112</strong>. ' +
        'Consúltalo con tu equipo sanitario antes de volver a entrenar.</div>';
      audit('orientador_sintomas', 'alerta mostrada');
      return;
    }

    var edad = parseInt(document.getElementById('kpOrEdad').value, 10);
    var fcr = parseInt(document.getElementById('kpOrFcr').value, 10);
    var beta = document.getElementById('kpOrBeta').value === 'si';
    var fase = document.getElementById('kpOrFase').value;

    if (!edad || !fcr || edad < 18 || edad > 110 || fcr < 30 || fcr > 150) {
      toast('Revisa la edad y el pulso en reposo');
      return;
    }

    var fcMax = Math.round(208 - 0.7 * edad);        /* Tanaka: más precisa que 220 - edad */
    var fcMaxRef = 220 - edad;
    var reserva = Math.max(5, fcMax - fcr);
    var banda = fase === '1' ? [0.20, 0.40, 'Borg 9–11', '10–20 min en 2–3 tandas']
      : fase === '2' ? [0.40, 0.60, 'Borg 11–13', '20–40 min']
      : [0.40, 0.70, 'Borg 11–14', '30–60 min, 3–5 días por semana'];

    var lo = Math.round(fcr + banda[0] * reserva);
    var hi = Math.round(fcr + banda[1] * reserva);
    var pctLo = Math.round((lo / fcMax) * 100);
    var pctHi = Math.round((hi / fcMax) * 100);

    var avisos = [];
    if (beta) avisos.push('Tomas betabloqueantes: la frecuencia cardíaca no refleja bien el esfuerzo. Usa la escala de Borg y el test del habla como referencia principal.');
    if (fcr > 90) avisos.push('Tu pulso en reposo es alto hoy. Repite la medición sentado y tranquilo antes de entrenar; si sigue alto, consulta.');
    if (fase === '1') avisos.push('En hospitalización la actividad se hace siempre con supervisión del equipo.');
    if (hi > 0.85 * fcMax) avisos.push('La parte alta de la banda se acerca al esfuerzo intenso: no la uses sin indicación expresa de tu equipo.');

    salida.innerHTML =
      '<div class="kp-kpi">' +
        '<div><b>' + lo + '–' + hi + '</b><span>Pulso orientativo (lpm)</span></div>' +
        '<div><b>' + pctLo + '–' + pctHi + '%</b><span>De tu FC máxima</span></div>' +
        '<div><b>' + fcMax + '</b><span>FC máx. estimada (Tanaka)</span></div>' +
        '<div><b>' + reserva + '</b><span>Reserva cardíaca</span></div>' +
      '</div>' +
      '<div class="kp-info"><strong>Cómo usar estos números</strong><br>' +
        '· Esfuerzo percibido recomendado: <strong>' + banda[2] + '</strong> (debes poder hablar sin ahogarte).<br>' +
        '· Duración orientativa: <strong>' + banda[3] + '</strong>.<br>' +
        '· Calienta 5–10 min antes y vuelve a la calma 5–10 min después.<br>' +
        '· Fórmula aplicada: FC máxima estimada = 208 − (0,7 × edad); reserva = FC máxima − pulso en reposo. ' +
        'La referencia clásica (220 − edad) daría ' + fcMaxRef + ' lpm: las dos son estimaciones y pueden desviarse varios latidos.</div>' +
      (avisos.length ? '<div class="kp-alerta"><strong>Ten en cuenta</strong><ul class="pasos" style="margin-bottom:0">' +
        avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p class="nota">Estos valores son una orientación general, no una prescripción de ejercicio. Tu equipo de rehabilitación puede fijar una banda distinta según tu prueba de esfuerzo.</p>';

    audit('orientador_calculado', 'fase ' + fase + ' · ' + lo + '–' + hi + ' lpm');
  }

  /* ---------- 7.4 · Sesiones ---------- */
  function renderSesiones() {
    var ul = document.getElementById('kpListaSesiones');
    var kpi = document.getElementById('kpKpiSesiones');
    if (!ul || !kpi) return;
    var lista = sesionesRehab().slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });

    var minutos = lista.reduce(function (t, s) { return t + (parseInt(s.minutos, 10) || 0); }, 0);
    var hace7 = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    var semana = lista.filter(function (s) { return s.fecha >= hace7; }).length;
    var incidencias = lista.filter(function (s) { return s.incidencia && s.incidencia !== 'Ninguna'; }).length;

    kpi.innerHTML =
      '<div><b>' + lista.length + '</b><span>Sesiones</span></div>' +
      '<div><b>' + minutos + '</b><span>Minutos totales</span></div>' +
      '<div><b>' + semana + '</b><span>Últimos 7 días</span></div>' +
      '<div><b>' + incidencias + '</b><span>Con incidencias</span></div>';

    if (!lista.length) {
      ul.innerHTML = '<li><span class="nota">Sin sesiones registradas todavía.</span></li>';
      return;
    }

    ul.innerHTML = lista.slice(0, 40).map(function (s) {
      var inc = s.incidencia && s.incidencia !== 'Ninguna'
        ? '<span class="kp-no">' + esc(s.incidencia) + '</span>'
        : '<span class="kp-ok">sin incidencias</span>';
      return '<li style="display:block">' +
        '<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;align-items:flex-start">' +
          '<div><strong>' + esc(fmtFecha(s.fecha, false)) + ' · ' + esc(s.tipo) + '</strong><br>' +
            '<span class="nota">Fase ' + esc(s.fase) + (s.minutos ? ' · ' + esc(s.minutos) + ' min' : '') +
            (s.fcMedia ? ' · FC media ' + esc(s.fcMedia) : '') +
            (s.borg ? ' · Borg ' + esc(s.borg) : '') +
            (s.profesional ? ' · ' + esc(s.profesional) : '') + '</span>' +
          '</div>' +
          '<div class="acciones-item">' +
            '<button class="btn-mini" type="button" data-kp-accion="sesion-borrar" data-kp-id="' + esc(s.id) + '" aria-label="Eliminar sesión">🗑️</button>' +
          '</div>' +
        '</div>' +
        '<div class="kp-chips">' + inc + '</div>' +
        (s.notas ? '<p class="nota" style="margin-top:.3rem">📝 ' + esc(s.notas) + '</p>' : '') +
        '</li>';
    }).join('');
  }

  function altaSesion() {
    var fecha = document.getElementById('kpSesFecha').value;
    if (!fecha) { toast('Indica la fecha de la sesión'); return; }
    var pid = document.getElementById('kpSesProf').value;
    var p = profPorId(pid);
    var lista = sesionesRehab();
    lista.push({
      id: uid(),
      fecha: fecha,
      fase: document.getElementById('kpSesFase').value,
      tipo: document.getElementById('kpSesTipo').value,
      minutos: document.getElementById('kpSesMin').value,
      fcMedia: document.getElementById('kpSesFcMedia').value,
      fcMax: document.getElementById('kpSesFcMax').value,
      borg: document.getElementById('kpSesBorg').value,
      incidencia: document.getElementById('kpSesInc').value,
      profId: pid || '',
      profesional: p ? p.nombre : '',
      notas: document.getElementById('kpSesNotas').value.trim(),
      alta: new Date().toISOString()
    });
    guardarSesionesRehab(lista);
    document.getElementById('kpFormSesion').reset();
    document.getElementById('kpSesFecha').value = hoyISO();
    renderSesiones();
    audit('sesion_rehab_alta', fecha);
    toast('Sesión guardada');
  }

  /* ---------- 7.5 · Pruebas de esfuerzo ---------- */
  function edadPaciente() {
    var el = document.getElementById('pEdad');
    var n = el ? parseInt(el.value, 10) : NaN;
    return (n > 17 && n < 111) ? n : null;
  }

  function renderPruebas() {
    var ul = document.getElementById('kpListaPruebas');
    var kpi = document.getElementById('kpKpiPruebas');
    if (!ul || !kpi) return;
    var lista = pruebasEsfuerzo().slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });

    var conPct = lista.filter(function (p) { return p.pctFcMax; });
    var media = conPct.length ? Math.round(conPct.reduce(function (t, p) { return t + Number(p.pctFcMax); }, 0) / conPct.length) : null;
    var ultima = lista[0] ? fmtFecha(lista[0].fecha, false) : '—';

    kpi.innerHTML =
      '<div><b>' + lista.length + '</b><span>Pruebas</span></div>' +
      '<div><b>' + (media != null ? media + '%' : '—') + '</b><span>% FC máx. medio</span></div>' +
      '<div><b style="font-size:.82rem">' + esc(ultima) + '</b><span>Última prueba</span></div>';

    if (!lista.length) {
      ul.innerHTML = '<li><span class="nota">Sin pruebas registradas. Añade la última ergometría o ecocardiograma de esfuerzo que te hayan realizado.</span></li>';
      return;
    }

    ul.innerHTML = lista.map(function (p) {
      var apto = /^Apto sin/.test(p.aptitud || '') ? '<span class="kp-ok">' + esc(p.aptitud) + '</span>'
        : /^Apto con/.test(p.aptitud || '') ? '<span class="kp-chip">' + esc(p.aptitud) + '</span>'
        : /^No apto/.test(p.aptitud || '') ? '<span class="kp-no">' + esc(p.aptitud) + '</span>'
        : '<span class="kp-chip">' + esc(p.aptitud || 'No consta') + '</span>';

      var datos = '';
      if (p.fcPico) datos += '<div><b>' + esc(p.fcPico) + '</b><span>FC pico</span></div>';
      if (p.pctFcMax) datos += '<div><b>' + esc(p.pctFcMax) + '%</b><span>FC máx. teórica</span></div>';
      if (p.mets) datos += '<div><b>' + esc(p.mets) + '</b><span>METs</span></div>';
      if (p.taPico) datos += '<div><b>' + esc(p.taPico) + '</b><span>TA pico</span></div>';

      return '<li style="display:block">' +
        '<details>' +
          '<summary style="cursor:pointer;display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;align-items:baseline">' +
            '<strong>' + esc(fmtFecha(p.fecha, false)) + ' · ' + esc(p.tipo) + '</strong>' +
            apto +
          '</summary>' +
          '<div class="kp-chips" style="margin-top:.5rem">' +
            (p.centro ? '<span class="kp-chip">' + esc(p.centro) + '</span>' : '') +
            (p.protocolo ? '<span class="kp-chip">' + esc(p.protocolo) + '</span>' : '') +
            (p.motivoFin ? '<span class="kp-chip">' + esc(p.motivoFin) + '</span>' : '') +
          '</div>' +
          (datos ? '<div class="kp-kpi">' + datos + '</div>' : '') +
          (p.conclusiones ? '<p class="nota" style="margin-top:.4rem"><strong>Informe:</strong> ' + esc(p.conclusiones) + '</p>' : '') +
          (p.notas ? '<p class="nota"><strong>Notas:</strong> ' + esc(p.notas) + '</p>' : '') +
          '<div class="acciones-inline">' +
            '<button class="secundario" style="margin-top:.2rem" type="button" data-kp-accion="prueba-borrar" data-kp-id="' + esc(p.id) + '">Eliminar prueba</button>' +
          '</div>' +
        '</details>' +
        '</li>';
    }).join('');
  }

  function altaPrueba() {
    var fecha = document.getElementById('kpPrFecha').value;
    if (!fecha) { toast('Indica la fecha de la prueba'); return; }
    var fcPico = parseInt(document.getElementById('kpPrFcPico').value, 10) || null;
    var edad = edadPaciente();
    var fcMaxPred = edad ? Math.round(208 - 0.7 * edad) : null;
    var pct = (fcPico && fcMaxPred) ? Math.round((fcPico / fcMaxPred) * 100) : null;

    var lista = pruebasEsfuerzo();
    lista.push({
      id: uid(),
      tipo: document.getElementById('kpPrTipo').value,
      fecha: fecha,
      centro: document.getElementById('kpPrCentro').value.trim(),
      protocolo: document.getElementById('kpPrProtocolo').value,
      fcReposo: document.getElementById('kpPrFcRep').value,
      fcPico: fcPico || '',
      fcMaxPred: fcMaxPred || '',
      pctFcMax: pct || '',
      taReposo: document.getElementById('kpPrTaRep').value.trim(),
      taPico: document.getElementById('kpPrTaPico').value.trim(),
      mets: document.getElementById('kpPrMets').value,
      vatios: document.getElementById('kpPrVatios').value,
      duracion: document.getElementById('kpPrMin').value,
      motivoFin: document.getElementById('kpPrFin').value,
      aptitud: document.getElementById('kpPrAptitud').value,
      conclusiones: document.getElementById('kpPrConclusiones').value.trim(),
      notas: document.getElementById('kpPrNotas').value.trim(),
      alta: new Date().toISOString()
    });
    guardarPruebasEsfuerzo(lista);
    document.getElementById('kpFormPrueba').reset();
    document.getElementById('kpPrFecha').value = hoyISO();
    renderPruebas();
    audit('prueba_alta', document.getElementById('kpPrTipo') ? 'prueba' : fecha);
    toast('Prueba guardada');
  }

  function exportarPruebasCSV() {
    var lista = pruebasEsfuerzo();
    if (!lista.length) { toast('No hay pruebas registradas'); return; }
    var cab = ['Fecha', 'Tipo', 'Centro', 'Protocolo', 'FC reposo', 'FC pico', 'FC max teorica', '% FC max', 'TA reposo', 'TA pico', 'METs', 'Vatios', 'Duracion min', 'Motivo fin', 'Aptitud', 'Conclusiones', 'Notas'];
    var filas = lista.map(function (p) {
      return [p.fecha, p.tipo, p.centro, p.protocolo, p.fcReposo, p.fcPico, p.fcMaxPred, p.pctFcMax, p.taReposo, p.taPico, p.mets, p.vatios, p.duracion, p.motivoFin, p.aptitud, p.conclusiones, p.notas]
        .map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';');
    });
    var csv = '\uFEFF' + cab.join(';') + '\r\n' + filas.join('\r\n');
    if (descargar('pruebas-esfuerzo.csv', csv, 'text/csv;charset=utf-8')) {
      audit('pruebas_csv', lista.length + ' registros');
      toast('CSV descargado');
    }
  }

  /* ---------- 7.6 · Contacto del equipo de rehabilitación ---------- */
  function renderContactoRehab() {
    var cont = document.getElementById('kpContactoRehab');
    if (!cont) return;
    var lista = profesionales().filter(function (p) {
      return ROLES_REHAB.indexOf(p.rol) !== -1 || p.rol === 'cardiologia';
    });
    if (!lista.length) {
      cont.innerHTML = '<p class="nota">Todavía no has añadido a nadie del equipo de rehabilitación.</p>' +
        '<button class="secundario" type="button" data-kp-accion="rehab-ir-consulta">Añadir en Consulta médica</button>';
      return;
    }
    cont.innerHTML = '<ul class="lista">' + lista.map(function (p) {
      return '<li style="display:block">' +
        '<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;align-items:flex-start">' +
          '<div><strong>' + esc(p.nombre) + '</strong><br>' +
            '<span class="nota">' + esc(ROLES[p.rol] || 'Profesional') + (p.centro ? ' · ' + esc(p.centro) : '') + '</span>' +
          '</div>' +
          '<div class="acciones-item">' +
            (p.email ? '<button class="btn-mini editar" type="button" data-kp-accion="prof-email" data-kp-id="' + esc(p.id) + '" aria-label="Escribir correo">✉️</button>' : '') +
            (p.whatsapp ? '<button class="btn-mini editar" type="button" data-kp-accion="prof-wa" data-kp-id="' + esc(p.id) + '" aria-label="Abrir WhatsApp">💬</button>' : '') +
          '</div>' +
        '</div>' +
        (p.horario ? '<div class="kp-chips"><span class="kp-chip">🕘 ' + esc(p.horario) + '</span></div>' : '') +
        '</li>';
    }).join('') + '</ul>' +
    '<p class="nota">Para añadir o modificar profesionales, ve a <strong>Consulta médica</strong>.</p>';
  }

  /* ---------- 7.7 · Refresco e interacción ---------- */
  function refrescarRehab() {
    if (!document.getElementById('kp-espacio-rehab')) return;
    var sel = document.getElementById('kpSesProf');
    if (sel) {
      var previo = sel.value;
      sel.innerHTML = '<option value="">— sin asignar —</option>' + profesionales().map(function (p) {
        return '<option value="' + esc(p.id) + '">' + esc(p.nombre) + '</option>';
      }).join('');
      if (previo) sel.value = previo;
    }
    var f = document.getElementById('kpSesFecha');
    if (f && !f.value) f.value = hoyISO();
    var f2 = document.getElementById('kpPrFecha');
    if (f2 && !f2.value) f2.value = hoyISO();
    renderSesiones();
    renderPruebas();
    renderContactoRehab();
  }

  function mostrarSubpanel(clave) {
    subRehab = clave;
    $$('#kpSubRehab button').forEach(function (b) {
      var on = b.getAttribute('data-kp-sub') === clave;
      b.classList.toggle('activo', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('#kpPanelesRehab [data-kp-subpanel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-kp-subpanel') !== clave;
    });
  }

  function engancharRehab() {
    if (window.__KP_REHAB_LISTENERS__) return;
    window.__KP_REHAB_LISTENERS__ = true;

    document.addEventListener('submit', function (e) {
      if (e.target.id === 'kpFormOrientar') { e.preventDefault(); orientarEsfuerzo(); }
      if (e.target.id === 'kpFormSesion') { e.preventDefault(); altaSesion(); }
      if (e.target.id === 'kpFormPrueba') { e.preventDefault(); altaPrueba(); }
    });

    document.addEventListener('click', function (e) {
      var esp = e.target.closest('[data-kp-espacio]');
      if (esp) { cambiarEspacio(esp.getAttribute('data-kp-espacio')); return; }

      var sub = e.target.closest('[data-kp-sub]');
      if (sub) { mostrarSubpanel(sub.getAttribute('data-kp-sub')); return; }

      var acc = e.target.closest('[data-kp-accion]');
      if (!acc) return;
      var accion = acc.getAttribute('data-kp-accion');
      if (!/^(sesion-|prueba-|rehab-)/.test(accion)) return;  /* sólo las nuestras */
      manejarAccionRehab(accion, acc.getAttribute('data-kp-id'));
    });
  }

  function manejarAccionRehab(accion, id) {
    switch (accion) {
      case 'sesion-borrar':
        if (confirm('¿Eliminar esta sesión del historial?')) {
          guardarSesionesRehab(sesionesRehab().filter(function (s) { return s.id !== id; }));
          renderSesiones();
          audit('sesion_rehab_baja', id);
        }
        break;

      case 'prueba-borrar':
        if (confirm('¿Eliminar esta prueba del historial?')) {
          guardarPruebasEsfuerzo(pruebasEsfuerzo().filter(function (p) { return p.id !== id; }));
          renderPruebas();
          audit('prueba_baja', id);
        }
        break;

      case 'prueba-csv':
        exportarPruebasCSV();
        break;

      case 'rehab-ir-consulta':
        mostrarVista('vista-consulta');
        break;
    }
  }
    /* ============================================================
     8 · COMPARTIR EL HISTORIAL CON EL EQUIPO SANITARIO
     Informe imprimible · JSON con huella de integridad · mapeo LOINC
     Resumen para el cuidador · código de vinculación preparado
     ============================================================ */

  function refrescarTodo() {
    if (typeof refrescarConsulta === 'function') refrescarConsulta();
    if (typeof refrescarRehab === 'function') refrescarRehab();
    montarPanelCompartir();
    renderEstadoCompartir();
  }

  /* ---------- 8.1 · Estilos del informe ---------- */
  function inyectarCSSInforme() {
    if (document.getElementById('kp-estilos-informe')) return;
    var css = [
      '.kp-inf{font-size:.86rem;line-height:1.5}',
      '.kp-inf h1{font-size:1.1rem;margin:0 0 .15rem;color:var(--brand)}',
      '.kp-inf h2{font-size:.92rem;margin:1.1rem 0 .35rem;border-bottom:1px solid var(--line);padding-bottom:.2rem;color:var(--brand)}',
      '.kp-inf table{width:100%;border-collapse:collapse;font-size:.8rem;margin:.3rem 0}',
      '.kp-inf th,.kp-inf td{border:1px solid var(--line);padding:.3rem .4rem;text-align:left;vertical-align:top}',
      '.kp-inf th{background:var(--surface-2);font-weight:700;font-size:.74rem}',
      '.kp-inf pre{white-space:pre-wrap;word-break:break-word;font-family:var(--font);background:var(--surface-2);padding:.6rem .7rem;border-radius:10px;font-size:.8rem;margin:.3rem 0;border:1px solid var(--line)}',
      '.kp-inf-meta{font-size:.73rem;color:var(--ink-2);line-height:1.45;margin-bottom:.6rem}',
      '.kp-inf-aviso{border:1px solid var(--warn);background:var(--warn-soft);border-radius:10px;padding:.5rem .7rem;font-size:.76rem;margin:.5rem 0}',
      '.kp-inf-vacio{font-style:italic;color:var(--ink-3);font-size:.8rem}',
      '#kpInformeImpresion{display:none}',
      '@media print{',
      '  #kpInformeImpresion{display:block!important;color:#000;background:#fff}',
      '  #kpInformeImpresion .kp-inf{font-size:10.5pt}',
      '  #kpInformeImpresion .kp-inf h1{font-size:15pt;color:#000}',
      '  #kpInformeImpresion .kp-inf h2{font-size:11.5pt;color:#000;border-color:#999}',
      '  #kpInformeImpresion .kp-inf th,#kpInformeImpresion .kp-inf td{border-color:#999}',
      '  #kpInformeImpresion .kp-inf th{background:#eef5f3}',
      '  #kpInformeImpresion .kp-inf pre{background:#fff;border-color:#999}',
      '  .kp-inf-bloque{break-inside:avoid}',
      '}'
    ].join('');
    var s = document.createElement('style');
    s.id = 'kp-estilos-informe';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 8.2 · Tarjeta de compartir ---------- */
  function htmlCompartir() {
    return '' +
    '<div class="tarjeta-cab"><p class="etiqueta">Interoperabilidad</p><h2>📤 Compartir mi historial</h2></div>' +
    '<p class="nota">Prepara un resumen para llevarlo a la consulta o enviarlo a tu equipo sanitario. <strong>Nada sale de este dispositivo</strong>: el archivo se genera aquí y tú decides a quién se lo das.</p>' +

    '<div class="kp-kpi" id="kpEstadoCompartir"></div>' +

    '<div class="acciones-inline">' +
      '<button class="principal" style="width:auto;margin-top:0" type="button" data-kp-accion="share-previa">Generar y revisar</button>' +
      '<button class="secundario" type="button" data-kp-accion="share-imprimir">Imprimir o guardar PDF</button>' +
      '<button class="secundario" type="button" data-kp-accion="share-json">Descargar JSON</button>' +
      '<button class="secundario" type="button" data-kp-accion="share-copiar">Copiar resumen</button>' +
      '<button class="secundario" type="button" data-kp-accion="share-cuidador">Resumen para el cuidador</button>' +
    '</div>' +

    '<details id="kpDetallePrevia" style="margin-top:.9rem">' +
      '<summary style="cursor:pointer;font-weight:700;font-size:.9rem">Ver el resumen antes de compartirlo</summary>' +
      '<div id="kpPrevia" style="margin-top:.6rem"></div>' +
    '</details>' +

    '<h3 style="margin-top:1.3rem;color:var(--brand)">🔗 Código de vinculación</h3>' +
    '<p class="nota">Código de un solo uso que podrás enseñar a tu profesional sanitario para que te identifique cuando el canal telemático esté habilitado. Hoy <strong>no da acceso a nada</strong>: es un campo preparado para el futuro backend.</p>' +
    '<div id="kpCodigoVinculacion"></div>' +

    '<div class="kp-info" style="margin-top:1rem"><strong>Qué incluye el resumen</strong><br>' +
      '· Tus datos de perfil y objetivos (los de «Mis Datos y Objetivos»).<br>' +
      '· Medicación registrada, constantes y actividad tal como aparecen en la app.<br>' +
      '· Pruebas de esfuerzo y sesiones de rehabilitación registradas aquí.<br>' +
      '· Próximas citas y estado del consentimiento.<br>' +
      '· La huella de integridad del documento, para comprobar que no se ha modificado.</div>' +
    '<p class="nota" style="margin-top:.6rem">El resumen <strong>no es un informe clínico</strong> y no sustituye la historia clínica. Es un apoyo para la consulta.</p>';
  }

  function montarPanelCompartir() {
    var vista = document.getElementById('vista-consulta');
    if (!vista) return;
    inyectarCSSInforme();
    if (!document.getElementById('kpCompartirCard')) {
      var art = document.createElement('article');
      art.className = 'tarjeta';
      art.id = 'kpCompartirCard';
      art.innerHTML = htmlCompartir();
      vista.appendChild(art);
    }
    if (!document.getElementById('kpInformeImpresion')) {
      var imp = document.createElement('div');
      imp.id = 'kpInformeImpresion';
      document.body.appendChild(imp);
    }
    renderCodigoVinculacion();
    engancharCompartir();
  }

  function renderEstadoCompartir() {
    var kpi = document.getElementById('kpEstadoCompartir');
    if (!kpi) return;
    var cons = DB.get('consentimiento', null);
    var prox = citas().filter(function (c) {
      return String(c.fecha) >= new Date().toISOString().slice(0, 16) && c.estado !== 'cancelada';
    }).length;
    kpi.innerHTML =
      '<div><b>' + pruebasEsfuerzo().length + '</b><span>Pruebas</span></div>' +
      '<div><b>' + sesionesRehab().length + '</b><span>Sesiones</span></div>' +
      '<div><b>' + prox + '</b><span>Citas futuras</span></div>' +
      '<div><b>' + (cons && cons.aceptado ? 'Sí' : 'No') + '</b><span>Consentimiento</span></div>';
  }

  /* ---------- 8.3 · Lectura de los datos de la app ---------- */
  function valorCampo(id) {
    var el = document.getElementById(id);
    if (!el) return '';
    if (el.tagName === 'SELECT') {
      if (id === 'pTabaco') {
        return el.value === 'si' ? 'Sí' : el.value === 'no' ? 'No' : '';
      }
      return el.value || '';
    }
    return (el.value || '').trim();
  }

  function textoLista(id) {
    var el = document.getElementById(id);
    if (!el) return '';
    return (el.innerText || '').trim();
  }

  /* Su informe médico: reutilizamos el generador propio de la app si existe */
  function textoInformeApp() {
    var caja = document.getElementById('informeImpresion');
    if (caja && caja.textContent && caja.textContent.trim().length > 60) {
      return (caja.innerText || '').trim();
    }
    var btn = document.getElementById('btnImprimirInforme');
    if (btn) {
      var original = window.print;
      window.print = function () {};
      try { btn.click(); } catch (e) {}
      window.print = original;
      if (caja && caja.textContent && caja.textContent.trim().length > 60) {
        return (caja.innerText || '').trim();
      }
    }
    return '';
  }

  function textoConstantes() {
    var t = textoLista('tablaConst');
    return t;
  }

  function snapshot() {
    var s = {
      fuente: 'modulo',
      perfil: {
        nombre: valorCampo('pNombre'),
        edad: valorCampo('pEdad'),
        altura: valorCampo('pAltura'),
        cardiologo: valorCampo('pCardiologo'),
        telefono: valorCampo('pTelefono'),
        alergias: valorCampo('pAlergias'),
        diagnostico: valorCampo('pDiagnostico'),
        revision: valorCampo('pRevision'),
        tabaco: valorCampo('pTabaco'),
        metaActividad: valorCampo('pMetaActividad')
      },
		objetivos: {
        sistolicaMin: valorCampo('oSisMin'), sistolicaMax: valorCampo('oSisMax'),
        diastolicaMin: valorCampo('oDiaMin'), diastolicaMax: valorCampo('oDiaMax'),
        pulsoMin: valorCampo('oPulsoMin'), pulsoMax: valorCampo('oPulsoMax'),
        glucemiaMax: valorCampo('oGluMax'), ldlMax: valorCampo('oLdlMax'),
        protocoloUrgencia: valorCampo('pProtocolo')
      },
      medicacion: textoLista('listaMed'),
      constantes: textoConstantes(),
      actividad: textoLista('listaAct'),
      animo: textoLista('listaAnimo'),
      informeApp: '',
      citas: citas(),
      pruebas: pruebasEsfuerzo(),
      sesiones: sesionesRehab(),
      consentimiento: DB.get('consentimiento', null),
      auditoria: DB.get('auditoria', []).slice(0, 30)
    };

    if (window.KardiaPlusBridge && typeof window.KardiaPlusBridge.snapshot === 'function') {
      try {
        var d = window.KardiaPlusBridge.snapshot();
        if (d && typeof d === 'object') { s.fuente = 'puente'; s.datos = d; }
      } catch (e) { /* se usa el modo DOM */ }
    }
    return s;
  }

  /* ---------- 8.4 · Informe en HTML ---------- */
  function filaTabla(cabeceras, filas) {
    if (!filas.length) return '<p class="kp-inf-vacio">Sin registros.</p>';
    var h = '<table><thead><tr>' + cabeceras.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    h += filas.map(function (f) {
      return '<tr>' + f.map(function (c) { return '<td>' + esc(c == null || c === '' ? '—' : c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return h + '</tbody></table>';
  }

  function bloqueTexto(titulo, texto, vacio) {
    var cuerpo = texto && texto.trim().length
      ? '<pre>' + esc(texto.trim()) + '</pre>'
      : '<p class="kp-inf-vacio">' + esc(vacio || 'Sin datos registrados.') + '</p>';
    return '<div class="kp-inf-bloque"><h2>' + esc(titulo) + '</h2>' + cuerpo + '</div>';
  }

  function htmlInforme(s) {
    s = s || snapshot();
	    // ... dentro de htmlInforme(s) ...
    var filasObjetivosVida = [
        ['Tabaquismo', s.objetivosVida.tabaco],
        ['Alcohol', s.objetivosVida.alcohol],
           ['Otras adicciones', s.objetivosVida ? s.objetivosVida.otras : '']
    ].filter(function (f) { return String(f[1] || '').length; });

    var html = '<div class="kp-inf">';
    if (filasObjetivosVida.length) {
        html += '<div class="kp-inf-bloque"><h2>Objetivos de Estilo de Vida</h2>' + filaTabla(['Hábito', 'Objetivo'], filasObjetivosVida) + '</div>';
    }

    var p = s.perfil;
    var ahora = new Date();
    var prox = s.citas.filter(function (c) {
      return String(c.fecha) >= ahora.toISOString().slice(0, 16) && c.estado !== 'cancelada';
    }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }).slice(0, 10);

    var filasPerfil = [
      ['Nombre', p.nombre], ['Edad', p.edad ? p.edad + ' años' : ''], ['Altura', p.altura ? p.altura + ' cm' : ''],
      ['Diagnóstico o intervención', p.diagnostico], ['Alergias', p.alergias],
      ['Cardiólogo/a', p.cardiologo], ['Teléfono de contacto', p.telefono],
      ['Próxima revisión', p.revision], ['Tabaquismo', p.tabaco]
    ];

     
	    var filasActividad = [
      ['Objetivo diario de actividad', p.metaActividad ? p.metaActividad + ' min' : '']
    ].filter(function (f) { return String(f[1] || '').length; });

    var filasObjetivos = [
      ['Tensión sistólica', rango(s.objetivos.sistolicaMin, s.objetivos.sistolicaMax, 'mmHg')],
      ['Tensión diastólica', rango(s.objetivos.diastolicaMin, s.objetivos.diastolicaMax, 'mmHg')],
      ['Pulso', rango(s.objetivos.pulsoMin, s.objetivos.pulsoMax, 'lpm')],
      ['Glucemia máxima en ayunas', s.objetivos.glucemiaMax ? s.objetivos.glucemiaMax + ' mg/dL' : ''],
      ['Colesterol LDL máximo', s.objetivos.ldlMax ? s.objetivos.ldlMax + ' mg/dL' : '']
    ].filter(function (f) { return String(f[1] || '').length; });
 

    var filasCitas = prox.map(function (c) {
      return [fmtFecha(c.fecha), c.tipo === 'presencial' ? 'Presencial' : 'Telemática', c.profesional, c.motivo, c.lugar];
    });

    var filasPruebas = s.pruebas.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (x) {
      return [fmtFecha(x.fecha, false), x.tipo, x.fcPico, x.pctFcMax ? x.pctFcMax + '%' : '', x.mets, x.aptitud];
    });

    var filasSesiones = s.sesiones.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).slice(0, 15).map(function (x) {
      return [fmtFecha(x.fecha, false), 'Fase ' + x.fase, x.tipo, x.minutos, x.borg, x.incidencia || 'Ninguna'];
    });

    return '<div class="kp-inf">' +
      '<h1>Resumen de salud para el equipo sanitario</h1>' +
      '<p class="kp-inf-meta">' + esc(p.nombre || 'Paciente') + ' · Generado el ' + esc(fmtFecha(ahora.toISOString())) +
        '<br>Re-Late Kardia v' + esc(VERSION) + ' · Esquema ' + esc(ESQUEMA) +
        '<br>Fuente de los datos: ' + esc(s.fuente === 'puente' ? 'puente de datos de la app' : 'registros del dispositivo') + '</p>' +

      (CONFIG.validado ? '' :
        '<div class="kp-inf-aviso"><strong>Documento de apoyo, no validado sanitariamente.</strong> No es un informe clínico ni sustituye la historia clínica. ' +
        'Los datos los ha introducido el propio paciente o su cuidador.</div>') +

      (filasPerfil.length ? '<div class="kp-inf-bloque"><h2>Datos del paciente</h2>' +
        filaTabla(['Campo', 'Valor'], filasPerfil) + '</div>' : '') +

      (filasObjetivos.length ? '<div class="kp-inf-bloque"><h2>Objetivos acordados</h2>' +
        filaTabla(['Parámetro', 'Objetivo'], filasObjetivos) + '</div>' : '') +

      bloqueTexto('Medicación registrada', s.medicacion, 'No hay medicación registrada en la app.') +
      bloqueTexto('Constantes y seguimiento', s.constantes, 'Sin constantes registradas.') +
      bloqueTexto('Actividad física', s.actividad, 'Sin actividad registrada.') +

      '<div class="kp-inf-bloque"><h2>Pruebas de esfuerzo y de imagen</h2>' +
        filaTabla(['Fecha', 'Prueba', 'FC pico', '% FC máx.', 'METs', 'Aptitud'], filasPruebas) + '</div>' +

      '<div class="kp-inf-bloque"><h2>Sesiones de rehabilitación (últimas 15)</h2>' +
        filaTabla(['Fecha', 'Fase', 'Tipo', 'Min', 'Borg', 'Incidencias'], filasSesiones) + '</div>' +

      '<div class="kp-inf-bloque"><h2>Próximas citas</h2>' +
        filaTabla(['Fecha', 'Tipo', 'Profesional', 'Motivo', 'Lugar'], filasCitas) + '</div>' +

      bloqueTexto('Estado emocional', s.animo, 'Sin registros de estado emocional.') +
      bloqueTexto('Protocolo de urgencia indicado', s.objetivos.protocoloUrgencia, 'No consta.') +

      (s.informeApp ? bloqueTexto('Informe generado por la app', s.informeApp) : '') +

      '<div class="kp-inf-bloque"><h2>Advertencia</h2>' +
        '<p style="font-size:.82rem">Este documento se ha generado automáticamente a partir de los datos que el paciente guarda en su dispositivo. ' +
        'No ha sido validado por un profesional sanitario ni constituye un diagnóstico. La valoración clínica corresponde al equipo médico.</p>' +
        '<p style="font-size:.78rem;color:var(--ink-2)">Huella de integridad: se incluye en la exportación JSON. ' +
        'Consentimiento para comunicaciones: ' + (s.consentimiento && s.consentimiento.aceptado ? 'registrado el ' + esc(fmtFecha(s.consentimiento.fecha)) : 'no registrado') + '.</p>' +
      '</div>' +
    '</div>';
  }

  function rango(min, max, unidad) {
    if (!min && !max) return '';
    if (min && max) return min + '–' + max + ' ' + unidad;
    return (min || max) + ' ' + unidad;
  }

  function mostrarPrevia() {
    var cont = document.getElementById('kpPrevia');
    var det = document.getElementById('kpDetallePrevia');
    if (!cont) return;
    cont.innerHTML = htmlInforme(snapshot());
    if (det) det.open = true;
    audit('previa_informe', '');
    toast('Resumen generado');
  }

  /* ---------- 8.5 · Impresión ---------- */
  function imprimirInforme() {
    var cont = document.getElementById('kpInformeImpresion');
    if (!cont) return;
    cont.innerHTML = htmlInforme(snapshot());
    audit('informe_impreso', '');
    setTimeout(function () { window.print(); }, 60);
  }

  /* ---------- 8.6 · Resumen en texto plano ---------- */
  function resumenTexto() {
    var s = snapshot();
    var p = s.perfil;
    var L = [];
    L.push('RESUMEN DE SALUD · RE-LATE KARDIA');
    L.push('Generado: ' + fmtFecha(new Date().toISOString()));
    L.push('AVISO: documento de apoyo generado por una app NO validada sanitariamente.');
    L.push('No es un informe clínico ni sustituye la historia clínica.');
    L.push('');
    L.push('=== DATOS DEL PACIENTE ===');
    [['Nombre', p.nombre], ['Edad', p.edad], ['Diagnóstico', p.diagnostico], ['Alergias', p.alergias],
     ['Cardiólogo/a', p.cardiologo], ['Teléfono', p.telefono], ['Próxima revisión', p.revision]]
      .forEach(function (f) { if (f[1]) L.push(f[0] + ': ' + f[1]); });

    if (s.objetivos.sistolicaMax || s.objetivos.pulsoMax) {
      L.push('');
      L.push('=== OBJETIVOS ACORDADOS ===');
      if (s.objetivos.sistolicaMax) L.push('Tensión sistólica: ' + rango(s.objetivos.sistolicaMin, s.objetivos.sistolicaMax, 'mmHg'));
      if (s.objetivos.diastolicaMax) L.push('Tensión diastólica: ' + rango(s.objetivos.diastolicaMin, s.objetivos.diastolicaMax, 'mmHg'));
      if (s.objetivos.glucemiaMax) L.push('Glucemia máxima: ' + s.objetivos.glucemiaMax + ' mg/dL');
      if (s.objetivos.ldlMax) L.push('LDL máximo: ' + s.objetivos.ldlMax + ' mg/dL');
    }

    L.push('');
    L.push('=== MEDICACIÓN ===');
    L.push(s.medicacion || 'Sin datos.');
    L.push('');
    L.push('=== CONSTANTES ===');
    L.push(s.constantes || 'Sin datos.');

    if (s.pruebas.length) {
      L.push('');
      L.push('=== PRUEBAS DE ESFUERZO ===');
      s.pruebas.forEach(function (x) {
        L.push('- ' + fmtFecha(x.fecha, false) + ' · ' + x.tipo +
          (x.fcPico ? ' · FC pico ' + x.fcPico : '') +
          (x.pctFcMax ? ' (' + x.pctFcMax + '% FC máx.)' : '') +
          (x.mets ? ' · ' + x.mets + ' METs' : '') +
          (x.aptitud ? ' · ' + x.aptitud : ''));
      });
    }

    var prox = s.citas.filter(function (c) {
      return String(c.fecha) >= new Date().toISOString().slice(0, 16) && c.estado !== 'cancelada';
    }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    if (prox.length) {
      L.push('');
      L.push('=== PRÓXIMAS CITAS ===');
      prox.slice(0, 10).forEach(function (c) {
        L.push('- ' + fmtFecha(c.fecha) + ' · ' + (c.tipo === 'presencial' ? 'Presencial' : 'Telemática') +
          (c.profesional ? ' · ' + c.profesional : '') + (c.motivo ? ' · ' + c.motivo : ''));
      });
    }

    L.push('');
    L.push('--- Fin del resumen. Documento no validado sanitariamente. ---');
    return L.join('\n');
  }

  function copiarResumen() {
    copiarTexto(resumenTexto());
    audit('resumen_copiado', '');
    toast('Resumen copiado al portapapeles');
  }

  /* ---------- 8.7 · Resumen para el cuidador ---------- */
  function resumenCuidador() {
    var s = snapshot();
    var p = s.perfil;
    var L = [];
    L.push('RESUMEN PARA LA PERSONA CUIDADORA');
    L.push('Fecha: ' + fmtFecha(new Date().toISOString()));
    L.push('');
    L.push('Paciente: ' + (p.nombre || 'no indicado'));
    if (p.diagnostico) L.push('Diagnóstico o intervención: ' + p.diagnostico);
    if (p.alergias) L.push('Alergias: ' + p.alergias);
    if (p.cardiologo) L.push('Cardiólogo/a: ' + p.cardiologo);
    if (p.telefono) L.push('Teléfono de contacto sanitario: ' + p.telefono);
    L.push('');
    L.push('MEDICACIÓN (recordar las tomas):');
    L.push(s.medicacion || '  Sin datos en la app.');
    L.push('');
    var prox = s.citas.filter(function (c) {
      return String(c.fecha) >= new Date().toISOString().slice(0, 16) && c.estado !== 'cancelada';
    }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }).slice(0, 5);
    L.push('PRÓXIMAS CITAS:');
    L.push(prox.length ? prox.map(function (c) {
      return '  · ' + fmtFecha(c.fecha) + ' · ' + (c.profesional || 'profesional') +
        (c.lugar ? ' · ' + c.lugar : '');
    }).join('\n') : '  Sin citas registradas.');
    L.push('');
    L.push('QUÉ VIGILAR (llamar al 112 si aparece):');
    L.push('  · Dolor o presión en el pecho de más de 5 minutos.');
    L.push('  · Falta de aire repentina, sudor frío, mareo intenso.');
    L.push('  · Dolor que baja por el brazo izquierdo, cuello o mandíbula.');
    L.push('');
    L.push('CONSULTAR EN 24–48 H:');
    L.push('  · Aumento de peso de más de 1,5–2 kg en 2–3 días.');
    L.push('  · Hinchazón nueva en tobillos o piernas.');
    L.push('  · Cansancio inusual en actividades que antes toleraba.');
    L.push('');
    L.push('AVISO: resumen de apoyo generado por una aplicación no validada sanitariamente.');
    return L.join('\n');
  }

  function copiarCuidador() {
    copiarTexto(resumenCuidador());
    audit('resumen_cuidador', '');
    toast('Resumen del cuidador copiado');
  }

  /* ---------- 8.8 · Exportación JSON con huella ---------- */
  var MAPEO_LOINC = {
    'tension_sistolica': { codigo: '8480-6', unidad: 'mmHg', nota: 'Presión arterial sistólica' },
    'tension_diastolica': { codigo: '8462-4', unidad: 'mmHg', nota: 'Presión arterial diastólica' },
    'pulso': { codigo: '8867-4', unidad: '/min', nota: 'Frecuencia cardíaca' },
    'peso': { codigo: '29463-7', unidad: 'kg', nota: 'Peso corporal' },
    'imc': { codigo: '39156-5', unidad: 'kg/m2', nota: 'Índice de masa corporal' },
    'glucemia_ayunas': { codigo: '2339-0', unidad: 'mg/dL', nota: 'Glucosa en sangre' },
    'colesterol_total': { codigo: '2093-3', unidad: 'mg/dL', nota: 'Colesterol total' },
    'colesterol_ldl': { codigo: '13457-7', unidad: 'mg/dL', nota: 'Colesterol LDL' }
  };

  function construirJSON() {
    var s = snapshot();
    return {
      esquema: ESQUEMA,
      version: VERSION,
      generado: new Date().toISOString(),
      aplicacion: 'Re-Late Kardia',
      validadoSanitariamente: !!CONFIG.validado,
      advertencia: 'Documento generado por una aplicación de apoyo al paciente. No es un informe clínico ni sustituye la valoración médica.',
      perfil: s.perfil,
      objetivos: s.objetivos,
      medicacionTexto: s.medicacion,
      constantesTexto: s.constantes,
      actividadTexto: s.actividad,
      animoTexto: s.animo,
      citas: s.citas,
      pruebasEsfuerzo: s.pruebas,
      sesionesRehabilitacion: s.sesiones,
      consentimiento: s.consentimiento,
      mapeoLOINC: MAPEO_LOINC,
      notaMapeo: 'Códigos propuestos para una futura interoperabilidad FHIR R4 (Observations). Pendientes de revisión y validación por el equipo clínico.',
      auditoria: s.auditoria
    };
  }

  function exportarJSON() {
    var doc = construirJSON();
    var base;
    try { base = JSON.stringify(doc); } catch (e) { toast('No se pudo preparar el JSON'); return; }

    function entregar(texto, conHuella) {
      var nombre = 're-late-kardia-' + hoyISO() + '.json';
      if (descargar(nombre, texto, 'application/json;charset=utf-8')) {
        audit('informe_json', conHuella ? 'con huella SHA-256' : 'sin huella');
        toast('JSON descargado');
      }
    }

    if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(base)).then(function (buf) {
        var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
        doc.huellaIntegridad = 'sha256:' + hex;
        doc.notaHuella = 'Huella calculada sobre el contenido previo a este campo. Sirve para detectar modificaciones.';
        entregar(JSON.stringify(doc, null, 2), true);
      }).catch(function () {
        entregar(JSON.stringify(doc, null, 2), false);
      });
    } else {
      entregar(JSON.stringify(doc, null, 2), false);
    }
  }

  /* ---------- 8.9 · Código de vinculación ---------- */
  function generarCodigo() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var bytes = new Uint8Array(8);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (var i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
    var out = '';
    for (var j = 0; j < 8; j++) out += abc[bytes[j] % abc.length];
    return out.slice(0, 4) + '-' + out.slice(4);
  }

  function renderCodigoVinculacion() {
    var cont = document.getElementById('kpCodigoVinculacion');
    if (!cont) return;
    var c = DB.get('codigoVinculacion', null);
    if (!c || !c.codigo) {
      cont.innerHTML = '<button class="secundario" type="button" data-kp-accion="share-codigo-generar">Generar código de vinculación</button>';
      return;
    }
    cont.innerHTML =
      '<div class="kp-kpi"><div><b style="font-size:1.3rem;letter-spacing:.08em">' + esc(c.codigo) + '</b><span>Mi código</span></div>' +
      '<div><b style="font-size:.8rem">' + esc(fmtFecha(c.caduca, false)) + '</b><span>Válido hasta</span></div></div>' +
      '<div class="acciones-inline">' +
        '<button class="secundario" type="button" data-kp-accion="share-codigo-copiar">Copiar código</button>' +
        '<button class="secundario" type="button" data-kp-accion="share-codigo-generar">Regenerar</button>' +
      '</div>' +
      '<p class="nota">Sin backend, este código no autentica a nadie ni abre ningún acceso. Queda preparado para el canal telemático validado.</p>';
  }

  /* ---------- 8.10 · Interacción ---------- */
  function engancharCompartir() {
    if (window.__KP_SHARE_LISTENERS__) return;
    window.__KP_SHARE_LISTENERS__ = true;

    document.addEventListener('click', function (e) {
      var acc = e.target.closest('[data-kp-accion]');
      if (!acc) return;
      var accion = acc.getAttribute('data-kp-accion');
      if (!/^share-/.test(accion)) return;

      switch (accion) {
        case 'share-previa': mostrarPrevia(); break;
        case 'share-imprimir': imprimirInforme(); break;
        case 'share-json': exportarJSON(); break;
        case 'share-copiar': copiarResumen(); break;
        case 'share-cuidador': copiarCuidador(); break;
        case 'share-codigo-generar':
          DB.set('codigoVinculacion', {
            codigo: generarCodigo(),
            creado: new Date().toISOString(),
            caduca: new Date(Date.now() + 7 * 864e5).toISOString()
          });
          renderCodigoVinculacion();
          audit('codigo_vinculacion', 'generado');
          toast('Código generado');
          break;
        case 'share-codigo-copiar':
          var c = DB.get('codigoVinculacion', null);
          if (c && c.codigo) copiarTexto(c.codigo);
          break;
      }
    });
  }

  /* ---------- 8.11 · Pie de versión ---------- */
  function pintarPieVersion() {
    var pie = document.getElementById('versionLateral');
    if (pie && pie.textContent.indexOf('Kardia+') === -1) {
      pie.textContent = pie.textContent + ' · Kardia+ v' + VERSION;
    }
  }
    /* ============================================================
     9 · SEGURIDAD, EMERGENCIA E INTEROPERABILIDAD
     9.1 Bóveda cifrada (AES-GCM 256 + PBKDF2) con PIN y clave de recuperación
     9.2 Tarjeta de emergencia (imprimible, modo pantalla completa, QR opcional)
     9.3 Exportación FHIR R4 (Bundle documental)
     ============================================================ */

  /* ---------- 9.0 · Utilidades criptográficas ---------- */
  function kpCryptoDisponible() {
    return !!(window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder);
  }
  function b64(bytes) {
    var a = new Uint8Array(bytes), s = '';
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s);
  }
  function deb64(str) {
    var bin = atob(str), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function azar(n) {
    var a = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }
  function derivarClave(pass, saltB64, iteraciones) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: deb64(saltB64), iterations: iteraciones, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }
  function importarMaster(masterB64) {
    return crypto.subtle.importKey('raw', deb64(masterB64), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }
  function cifrarCon(clave, valor) {
    var iv = azar(12);
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, clave, new TextEncoder().encode(JSON.stringify(valor)))
      .then(function (buf) { return { iv: b64(iv), ct: b64(new Uint8Array(buf)) }; });
  }
  function descifrarCon(clave, paquete) {
    if (!paquete || !paquete.iv || !paquete.ct) return Promise.reject(new Error('paquete inválido'));
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(paquete.iv) }, clave, deb64(paquete.ct))
      .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }

  /* ---------- 9.1 · Bóveda ---------- */
  var VAULT = { meta: null, activo: false, abierto: false, master: null, memoria: {} };
  var ITER_POR_DEFECTO = 310000;

  function leerVault() {
    try {
      var raw = localStorage.getItem(NS + 'vault');
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  /* Sustituimos el almacenamiento por uno consciente de la bóveda */
  var DB_getOriginal = DB.get;
  var DB_setOriginal = DB.set;

  DB.get = function (k, def) {
    if (!VAULT.activo) return DB_getOriginal(k, def);
    if (!VAULT.abierto) return def;
    return (k in VAULT.memoria) ? VAULT.memoria[k] : def;
  };

  DB.set = function (k, v) {
    if (!VAULT.activo) return DB_setOriginal(k, v);
    VAULT.memoria[k] = v;
    if (VAULT.abierto && VAULT.master) {
      cifrarCon(VAULT.master, v).then(function (paquete) {
        try {
          localStorage.setItem(NS + 'enc.' + k, JSON.stringify(paquete));
          localStorage.removeItem(NS + k);
        } catch (e) { toast('No se pudo guardar (almacenamiento lleno)'); }
      }).catch(function () { toast('Error al cifrar el registro'); });
    }
    return true;
  };

  function claveRecuperacionNueva() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var bytes = azar(24), out = [];
    for (var i = 0; i < 24; i++) out.push(abc[bytes[i] % abc.length]);
    return [out.slice(0, 4).join(''), out.slice(4, 8).join(''), out.slice(8, 12).join(''),
            out.slice(12, 16).join(''), out.slice(16, 20).join(''), out.slice(20, 24).join('')].join('-');
  }
  function normalizarClave(txt) {
    return String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function normalizarPin(txt) { return String(txt || ''); }

  function activarBoveda(pin) {
    if (!kpCryptoDisponible()) return Promise.reject(new Error('Este navegador no permite cifrar (necesita HTTPS o localhost).'));
    var masterRaw = azar(32);
    var masterB64 = b64(masterRaw);
    var saltPin = b64(azar(16));
    var saltFrase = b64(azar(16));
    var frase = claveRecuperacionNueva();
    var master = null;

    return Promise.all([
      importarMaster(masterB64).then(function (m) { master = m; return cifrarCon(m, 'KARDIA-OK'); }),
      derivarClave(pin, saltPin, ITER_POR_DEFECTO).then(function (kek) { return cifrarCon(kek, { master: masterB64 }); }),
      derivarClave(normalizarClave(frase), saltFrase, ITER_POR_DEFECTO).then(function (kek) { return cifrarCon(kek, { master: masterB64 }); })
    ]).then(function (r) {
      var meta = {
        v: 1, activo: true, creado: new Date().toISOString(),
        saltPin: saltPin, saltFrase: saltFrase, iters: ITER_POR_DEFECTO,
        check: r[0], wrapPin: r[1], wrapFrase: r[2], autoBloqueo: 5
      };
      VAULT.meta = meta; VAULT.master = master;

      /* Recoger todo lo que hubiera en claro y volver a cifrarlo */
      var claves = {}, i, k;
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (!k) continue;
        if (k.indexOf(NS) !== 0) continue;
        if (k.indexOf(NS + 'enc.') === 0) continue;
        if (k === NS + 'vault') continue;
        claves[k.slice(NS.length)] = 1;
      }
      Object.keys(VAULT.memoria).forEach(function (x) { claves[x] = 1; });
      Object.keys(claves).forEach(function (x) {
        if (x in VAULT.memoria) return;
        try {
          var raw = localStorage.getItem(NS + x);
          if (raw != null) VAULT.memoria[x] = JSON.parse(raw);
        } catch (e) {}
      });

      VAULT.activo = true; VAULT.abierto = true;
      localStorage.setItem(NS + 'vault', JSON.stringify(meta));

      var tareas = Object.keys(VAULT.memoria).map(function (x) {
        return cifrarCon(master, VAULT.memoria[x]).then(function (paquete) {
          localStorage.setItem(NS + 'enc.' + x, JSON.stringify(paquete));
          localStorage.removeItem(NS + x);
        });
      });
      return Promise.all(tareas).then(function () { return frase; });
    });
  }

  function desbloquearConPin(pin) {
    var meta = VAULT.meta;
    return derivarClave(normalizarPin(pin), meta.saltPin, meta.iters)
      .then(function (kek) { return descifrarCon(kek, meta.wrapPin); })
      .then(function (env) { return importarMaster(env.master); })
      .then(function (master) {
        return descifrarCon(master, meta.check).then(function (ok) {
          if (ok !== 'KARDIA-OK') throw new Error('Verificación fallida');
          VAULT.master = master;
          return cargarMemoria();
        });
      });
  }

  function desbloquearConFrase(frase) {
    var meta = VAULT.meta;
    return derivarClave(normalizarClave(frase), meta.saltFrase, meta.iters)
      .then(function (kek) { return descifrarCon(kek, meta.wrapFrase); })
      .then(function (env) { return importarMaster(env.master); })
      .then(function (master) {
        return descifrarCon(master, meta.check).then(function (ok) {
          if (ok !== 'KARDIA-OK') throw new Error('Clave incorrecta');
          VAULT.master = master;
          return cargarMemoria();
        });
      });
  }

  function cargarMemoria() {
    var tareas = [], i, k;
    VAULT.memoria = {};
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i);
      if (!k || k.indexOf(NS + 'enc.') !== 0) continue;
      (function (nombre, claveLogica) {
        var raw = localStorage.getItem(nombre);
        if (!raw) return;
        tareas.push(descifrarCon(VAULT.master, JSON.parse(raw)).then(function (v) {
          VAULT.memoria[claveLogica] = v;
        }).catch(function () {}));
      })(k, k.slice((NS + 'enc.').length));
    }
    return Promise.all(tareas).then(function () { VAULT.abierto = true; });
  }

  function cambiarPin(nuevoPin) {
    if (!VAULT.abierto || !VAULT.master) return Promise.reject(new Error('Bóveda cerrada'));
    var meta = VAULT.meta;
    var salt = b64(azar(16));
    return importarMaster(b64(azar(32))).then(function () {
      /* re-envolver la MISMA clave maestra: no hace falta re-cifrar los datos */
      return descifrarCon(VAULT.master, meta.check); /* comprobación de integridad */
    }).then(function () {
      return pilllarMasterCruda();
    }).then(function (masterB64) {
      return derivarClave(nuevoPin, salt, meta.iters).then(function (kek) {
        return cifrarCon(kek, { master: masterB64 });
      });
    }).then(function (nuevoWrap) {
      meta.saltPin = salt;
      meta.wrapPin = nuevoWrap;
      VAULT.meta = meta;
      localStorage.setItem(NS + 'vault', JSON.stringify(meta));
      audit('boveda_pin_cambiado', '');
      return true;
    });
  }

  /* Exportamos la clave maestra en crudo sólo en memoria, para re-envolverla */
  function pilllarMasterCruda() {
    return crypto.subtle.exportKey('raw', VAULT.master).then(function (buf) { return b64(new Uint8Array(buf)); });
  }

  function bloquearBoveda(silencioso) {
    VAULT.abierto = false;
    VAULT.master = null;
    VAULT.memoria = {};
    if (!VAULT.activo) return;
    mostrarBloqueo();
    if (!silencioso) toast('Datos bloqueados');
  }

  function desactivarBoveda() {
    if (!VAULT.abierto) return Promise.reject(new Error('Desbloquea primero'));
    var claves = Object.keys(VAULT.memoria);
    claves.forEach(function (k) {
      try { localStorage.setItem(NS + k, JSON.stringify(VAULT.memoria[k])); } catch (e) {}
      localStorage.removeItem(NS + 'enc.' + k);
    });
    localStorage.removeItem(NS + 'vault');
    VAULT.activo = false; VAULT.abierto = false; VAULT.master = null; VAULT.meta = null;
    audit('boveda_desactivada', claves.length + ' registros en claro');
    return Promise.resolve(true);
  }

  /* ---------- 9.2 · Pantalla de bloqueo ---------- */
  function asegurarOverlayBloqueo() {
    if (document.getElementById('kpBloqueo')) return;
    var o = document.createElement('div');
    o.id = 'kpBloqueo';
    o.className = 'kp-bloqueo';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-labelledby', 'kpBloqueoTitulo');
    o.innerHTML =
      '<div class="kp-bloqueo-caja">' +
        '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.5" r="1.4"/></svg>' +
        '<h2 id="kpBloqueoTitulo" style="margin:.4rem 0 .2rem">Datos protegidos</h2>' +
        '<p class="nota">Introduce tu PIN para acceder a la información de Kardia.</p>' +
        '<form id="kpFormPin">' +
          '<label for="kpPinInput">PIN</label>' +
          '<input id="kpPinInput" type="password" inputmode="numeric" autocomplete="current-password" required>' +
          '<button class="principal" type="submit">Desbloquear</button>' +
        '</form>' +
        '<p class="nota" id="kpBloqueoError" role="alert" style="color:var(--danger);min-height:1.2rem;margin-top:.4rem"></p>' +
        '<details style="margin-top:.6rem;text-align:left">' +
          '<summary style="cursor:pointer;font-weight:700;font-size:.85rem">He olvidado el PIN</summary>' +
          '<p class="nota" style="margin-top:.4rem">Introduce tu clave de recuperación (6 bloques de 4 caracteres). Después tendrás que establecer un PIN nuevo.</p>' +
          '<input id="kpFraseInput" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" style="text-transform:uppercase">' +
          '<button class="secundario" type="button" data-kp-accion="seg-recuperar">Desbloquear con clave</button>' +
        '</details>' +
      '</div>';
    document.body.appendChild(o);
  }

  function mostrarBloqueo() {
    asegurarOverlayBloqueo();
    var o = document.getElementById('kpBloqueo');
    if (o) o.hidden = false;
    var inp = document.getElementById('kpPinInput');
    if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 80); }
  }
  function ocultarBloqueo() {
    var o = document.getElementById('kpBloqueo');
    if (o) o.hidden = true;
  }

  /* ---------- 9.3 · Tarjeta de emergencia ---------- */
  function datosEmergencia() {
    var d = DB.get('tarjetaEmergencia', null);
    if (d && typeof d === 'object') return d;
    var s = snapshot();
    return {
      nombre: s.perfil.nombre || '',
      edad: s.perfil.edad || '',
      diagnostico: s.perfil.diagnostico || '',
      alergias: s.perfil.alergias || '',
      medicacion: (s.medicacion || '').split('\n').slice(0, 6).join('\n'),
      contacto: s.perfil.telefono || '',
      cardiologo: s.perfil.cardiologo || '',
      protocolo: s.objetivos.protocoloUrgencia || '',
      aviso: 'Datos aportados por el propio paciente. Documento no validado sanitariamente.'
    };
  }

  function htmlTarjetaEmergencia() {
    var d = datosEmergencia();
    var linea = function (et, val, clase) {
      return val ? '<tr><th' + (clase ? ' class="' + clase + '"' : '') + '>' + esc(et) + '</th><td>' + esc(val).replace(/\n/g, '<br>') + '</td></tr>' : '';
    };
    return '<div class="kp-emergencia">' +
      '<div class="kp-emergencia-cab">' +
        '<strong>Tarjeta de emergencia · Re-Late Kardia</strong>' +
        '<span>' + esc(d.nombre || 'Paciente') + (d.edad ? ' · ' + esc(d.edad) + ' años' : '') + '</span>' +
      '</div>' +
      '<table class="kp-emergencia-tabla">' +
        linea('Diagnóstico / intervención', d.diagnostico) +
        linea('Alergias', d.alergias, 'kp-emergencia-alergia') +
        linea('Medicación habitual', d.medicacion) +
        linea('Equipo médico', d.cardiologo) +
        linea('Teléfono de contacto', d.contacto) +
        linea('Instrucciones de urgencia', d.protocolo) +
      '</table>' +
      '<p class="kp-emergencia-pie">' + esc(d.aviso || '') + ' · En caso de urgencia vital llama al 112.</p>' +
    '</div>';
  }

  function imprimirEmergencia() {
    var cont = document.getElementById('kpEmergenciaImpresion');
    if (!cont) return;
    cont.innerHTML = htmlTarjetaEmergencia();
    document.body.classList.add('kp-print-emergencia');
    audit('emergencia_impresa', '');
    setTimeout(function () { window.print(); }, 60);
    setTimeout(function () { document.body.classList.remove('kp-print-emergencia'); }, 1500);
  }

  function abrirModoEmergencia() {
    var capa = document.getElementById('kpModoEmergencia');
    if (!capa) {
      capa = document.createElement('div');
      capa.id = 'kpModoEmergencia';
      capa.className = 'kp-bloqueo kp-emergencia-modo';
      capa.setAttribute('role', 'dialog');
      capa.setAttribute('aria-modal', 'true');
      document.body.appendChild(capa);
    }
    capa.innerHTML =
      '<div style="max-width:34rem;width:100%">' +
        '<div class="kp-emergencia-modo-cab">' +
          '<span>⚠️ MODO EMERGENCIA</span>' +
          '<button type="button" class="secundario" data-kp-accion="emer-cerrar" style="margin:0">Cerrar</button>' +
        '</div>' +
        '<div id="kpEmergenciaContenido">' + htmlTarjetaEmergencia() + '</div>' +
        '<a class="btn-sos" href="tel:112" style="text-decoration:none;margin-top:.8rem">📞 Llamar al 112</a>' +
        '<p class="nota" style="margin-top:.6rem;text-align:center">Altavoz activado espectralmente: no. Datos guardados en este dispositivo.</p>' +
      '</div>';
    capa.hidden = false;
  }

  /* ---------- 9.4 · FHIR R4 ---------- */
  function fhirBundle() {
    var s = snapshot();
    var ahora = new Date().toISOString();
    var uurn = function () { return 'urn:uuid:' + uid(); };
    var idPaciente = uurn();
    var autorRef = { display: s.perfil.nombre || 'Paciente' };

    var paciente = {
      resourceType: 'Patient',
      id: uid(),
      active: true,
      name: [{ use: 'official', text: s.perfil.nombre || 'Paciente' }]
    };
    if (s.perfil.edad) {
      var anio = new Date().getFullYear() - parseInt(s.perfil.edad, 10);
      if (anio > 1900 && anio <= new Date().getFullYear()) paciente.birthDate = String(anio);
    }
    if (s.perfil.telefono) paciente.telecom = [{ system: 'phone', value: s.perfil.telefono, use: 'home' }];

    var entradas = [];
    var meds = (s.medicacion || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 40);
    meds.forEach(function (linea, i) {
      entradas.push({
        resourceType: 'MedicationStatement', id: uid(), status: 'active',
        medicationCodeableConcept: { text: linea.slice(0, 200) },
        subject: { reference: idPaciente },
        effectiveDateTime: ahora,
        note: [{ text: 'Texto registrado por el paciente en Re-Late Kardia.' }]
      });
    });

    var obs = [];
    s.pruebas.forEach(function (x) {
      if (!x.fcPico) return;
      var f = new Date(x.fecha);
      if (isNaN(f.getTime())) return;
      obs.push({
        resourceType: 'Observation', id: uid(), status: 'final',
        category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'procedure', display: 'Procedure' }] }],
        code: { coding: [{ system: 'http://loinc.org', code: '8867-4', display: 'Heart rate' }], text: 'Frecuencia cardíaca pico en prueba de esfuerzo' },
        subject: { reference: idPaciente },
        effectiveDateTime: f.toISOString(),
        valueQuantity: { value: Number(x.fcPico), unit: '/min', system: 'http://unitsofmeasure.org', code: '/min' },
        note: [{ text: 'Transcrito por el paciente de un informe de ' + (x.tipo || 'prueba') + '. Pendiente de verificación clínica.' }]
      });
    });

    var citasF = s.citas.slice(0, 30).map(function (c) {
      var f = new Date(c.fecha);
      if (isNaN(f.getTime())) return null;
      return {
        resourceType: 'Appointment', id: uid(),
        status: c.estado === 'cancelada' ? 'cancelled' : (c.estado === 'realizada' ? 'fulfilled' : 'booked'),
        start: f.toISOString(),
        minutesDuration: parseInt(c.duracion, 10) || 20,
        description: (c.motivo || 'Consulta') + (c.profesional ? ' · ' + c.profesional : ''),
        comment: c.notas || '',
        participant: [{ actor: { display: c.profesional || 'Equipo sanitario' }, status: 'accepted' }]
      };
    }).filter(Boolean);

    var seccion = function (titulo, tituloCod, html) {
      return {
        title: titulo,
        code: { text: tituloCod || titulo },
        text: { status: 'generated', div: '<div xmlns="http://www.w3.org/1999/xhtml">' + html + '</div>' }
      };
    };
    var tabla = function (filas) {
      if (!filas.length) return '<p>Sin datos registrados.</p>';
      return '<table border="1" cellpadding="4" style="border-collapse:collapse;font-size:11pt"><tbody>' +
        filas.map(function (f) { return '<tr><th align="left">' + esc(f[0]) + '</th><td>' + esc(String(f[1] == null ? '' : f[1])).replace(/\n/g, '<br/>') + '</td></tr>'; }).join('') +
        '</tbody></table>';
    };

    var comp = {
      resourceType: 'Composition', id: uid(),
      status: 'final',
      type: { text: 'Resumen de salud del paciente' },
      subject: { reference: idPaciente },
      date: ahora,
      author: [autorRef],
      title: 'Resumen de salud · Re-Late Kardia',
      custodian: autorRef,
      section: [
        seccion('Datos del paciente', 'Demográficos', tabla([
          ['Nombre', s.perfil.nombre], ['Edad', s.perfil.edad], ['Diagnóstico', s.perfil.diagnostico],
          ['Alergias', s.perfil.alergias], ['Cardiólogo/a', s.perfil.cardiologo], ['Teléfono', s.perfil.telefono]
        ].filter(function (f) { return f[1]; }))),
        seccion('Medicación', 'Medicación', '<p style="white-space:pre-wrap">' + esc(s.medicacion || 'Sin datos.') + '</p>'),
        seccion('Constantes y seguimiento', 'Constantes', '<p style="white-space:pre-wrap">' + esc(s.constantes || 'Sin datos.') + '</p>'),
        seccion('Pruebas de esfuerzo', 'Pruebas', tabla(s.pruebas.slice(0, 20).map(function (x) {
          return [fmtFecha(x.fecha, false), x.tipo + (x.fcPico ? ' · FC pico ' + x.fcPico : '') + (x.pctFcMax ? ' (' + x.pctFcMax + '%)' : '') + (x.aptitud ? ' · ' + x.aptitud : '')];
        }))),
        seccion('Sesiones de rehabilitación', 'Rehabilitación', tabla(s.sesiones.slice(0, 20).map(function (x) {
          return [fmtFecha(x.fecha, false), 'Fase ' + x.fase + ' · ' + x.tipo + (x.minutos ? ' · ' + x.minutos + ' min' : '') + (x.incidencia && x.incidencia !== 'Ninguna' ? ' · ' + x.incidencia : '')];
        }))),
        seccion('Próximas citas', 'Citas', tabla(citasF.map(function (c) {
          return [fmtFecha(c.start), (c.description || '') + (c.comment ? ' · ' + c.comment : '')];
        }))),
        seccion('Aviso legal', 'Aviso', '<p>' + esc('Documento generado por Re-Late Kardia, aplicación de apoyo al paciente NO validada sanitariamente. No es un informe clínico ni sustituye la historia clínica.') + '</p>')
      ]
    };

    var entradasBundle = [{ fullUrl: uurn(), resource: comp }, { fullUrl: idPaciente, resource: paciente }];
    meds.length && entradasBundle.push.apply(entradasBundle, entradas.map(function (r) { return { fullUrl: uurn(), resource: r }; }));
    obs.length && entradasBundle.push.apply(entradasBundle, obs.map(function (r) { return { fullUrl: uurn(), resource: r }; }));
    citasF.length && entradasBundle.push.apply(entradasBundle, citasF.map(function (r) { return { fullUrl: uurn(), resource: r }; }));

    return {
      resourceType: 'Bundle',
      id: uid(),
      meta: { lastUpdated: ahora, tag: [{ system: 'https://re-late.es/fhir', code: 'no-validado', display: 'Generado por aplicación no validada sanitariamente' }] },
      identifier: { system: 'urn:ietf:rfc:3986', value: 'urn:uuid:' + uid() },
      type: 'document',
      timestamp: ahora,
      entry: entradasBundle
    };
  }

  function exportarFHIR() {
    try {
      var bundle = fhirBundle();
      if (descargar('re-late-kardia-fhir-' + hoyISO() + '.json', JSON.stringify(bundle, null, 2), 'application/fhir+json;charset=utf-8')) {
        audit('fhir_exportado', bundle.entry.length + ' recursos');
        toast('Bundle FHIR R4 descargado');
      }
    } catch (e) { toast('No se pudo generar el FHIR'); }
  }

  /* ---------- 9.5 · Estilos ---------- */
  function inyectarCSSSeguridad() {
    if (document.getElementById('kp-estilos-seguridad')) return;
    var css = [
      '.kp-bloqueo{position:fixed;inset:0;z-index:600;background:var(--bg);display:grid;place-items:center;padding:1.2rem;overflow-y:auto}',
      '.kp-bloqueo[hidden]{display:none!important}',
      '.kp-bloqueo-caja{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:1.5rem;max-width:22rem;width:100%;text-align:center;box-shadow:var(--s2)}',
      '.kp-bloqueo-caja svg{color:var(--brand)}',
      '.kp-emergencia{background:#fff;color:#111;border-radius:14px;padding:1rem;border:2px solid #111}',
      '.kp-emergencia-cab{display:flex;flex-direction:column;gap:.15rem;border-bottom:2px solid #111;padding-bottom:.5rem;margin-bottom:.6rem}',
      '.kp-emergencia-cab strong{font-size:.78rem;letter-spacing:.06em;text-transform:uppercase}',
      '.kp-emergencia-cab span{font-size:1.15rem;font-weight:800}',
      '.kp-emergencia-tabla{width:100%;border-collapse:collapse;font-size:.86rem}',
      '.kp-emergencia-tabla th{text-align:left;vertical-align:top;width:38%;padding:.3rem .4rem;font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:#444}',
      '.kp-emergencia-tabla td{padding:.3rem .4rem;vertical-align:top;font-weight:600}',
      '.kp-emergencia-alergia{color:#b3261e!important;font-weight:800!important}',
      '.kp-emergencia-pie{font-size:.68rem;color:#555;margin-top:.6rem;border-top:1px solid #ccc;padding-top:.4rem}',
      '.kp-emergencia-modo{background:#fff;display:block;padding:1rem;overflow-y:auto}',
      '.kp-emergencia-modo[hidden]{display:none!important}',
      '.kp-emergencia-modo-cab{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-bottom:.7rem}',
      '.kp-emergencia-modo-cab span{font-size:.85rem;font-weight:800;letter-spacing:.08em;color:#b3261e}',
      '#kpEmergenciaImpresion{display:none}',
      '@media print{',
      '  body.kp-print-emergencia #kpInformeImpresion{display:none!important}',
      '  body.kp-print-emergencia #kpEmergenciaImpresion{display:block!important;color:#000}',
      '  body.kp-print-emergencia .kp-emergencia{border-color:#000}',
      '  body.kp-print-emergencia .kp-bloqueo{display:none!important}',
      '}'
    ].join('');
    var s = document.createElement('style');
    s.id = 'kp-estilos-seguridad';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 9.6 · Panel de seguridad ---------- */
  function htmlSeguridad() {
    return '' +
    '<div class="tarjeta-cab"><p class="etiqueta">Seguridad</p><h2>🔐 Cifrado de los datos</h2></div>' +
    '<div id="kpEstadoBoveda"></div>' +
    '<div id="kpFormasBoveda"></div>' +
    '<details style="margin-top:.9rem">' +
      '<summary style="cursor:pointer;font-weight:700;font-size:.88rem">Qué se cifra y qué no</summary>' +
      '<p class="nota" style="margin-top:.4rem">Se cifran con AES-GCM de 256 bits los datos que gestiona Kardia+: equipo sanitario, citas, mensajes, pruebas de esfuerzo, sesiones de rehabilitación, consentimiento, auditoría y tarjeta de emergencia. ' +
      'La clave maestra se guarda envuelta con tu PIN y con tu clave de recuperación (PBKDF2-SHA256, 310 000 iteraciones).</p>' +
      '<p class="nota"><strong>Límite honesto:</strong> los datos de la app original (constantes, medicación, actividad y ánimo) siguen en el almacenamiento del navegador sin cifrar hasta que se conecten al módulo. ' +
      'El PIN es local: si olvidas el PIN <em>y</em> la clave de recuperación, los datos no se pueden recuperar.</p>' +
    '</details>' +

    '<h3 style="margin-top:1.4rem;color:var(--brand)">🆘 Tarjeta de emergencia</h3>' +
    '<p class="nota">Resumen que un sanitario puede leer en segundos. Se puede imprimir para la cartera o mostrar a pantalla completa.</p>' +
    '<div class="kp-grid2">' +
      '<div><label for="kpEmNombre">Nombre</label><input id="kpEmNombre"></div>' +
      '<div><label for="kpEmEdad">Edad</label><input id="kpEmEdad" type="number" inputmode="numeric"></div>' +
      '<div><label for="kpEmDiag">Diagnóstico o intervención</label><input id="kpEmDiag"></div>' +
      '<div><label for="kpEmAlerg">Alergias</label><input id="kpEmAlerg"></div>' +
      '<div><label for="kpEmContacto">Teléfono de contacto</label><input id="kpEmContacto" type="tel" inputmode="tel"></div>' +
      '<div><label for="kpEmCardio">Equipo médico</label><input id="kpEmCardio"></div>' +
    '</div>' +
    '<label for="kpEmMed">Medicación habitual (una por línea)</label>' +
    '<textarea id="kpEmMed" rows="3"></textarea>' +
    '<label for="kpEmProt">Instrucciones de urgencia</label>' +
    '<textarea id="kpEmProt" rows="2"></textarea>' +
    '<div class="acciones-inline">' +
      '<button class="principal" style="width:auto;margin-top:0" type="button" data-kp-accion="emer-guardar">Guardar tarjeta</button>' +
      '<button class="secundario" type="button" data-kp-accion="emer-modo">Abrir modo emergencia</button>' +
      '<button class="secundario" type="button" data-kp-accion="emer-imprimir">Imprimir tarjeta</button>' +
      '<button class="secundario" type="button" data-kp-accion="emer-qr">Generar QR</button>' +
    '</div>' +
    '<div id="kpQrEmergencia" style="margin-top:.7rem"></div>' +
    '<p class="nota" id="kpNotaQR" style="margin-top:.5rem"></p>' +

    '<h3 style="margin-top:1.4rem;color:var(--brand)">🏥 Exportación FHIR R4</h3>' +
    '<p class="nota">Bundle documental con <code>Composition</code>, <code>Patient</code>, <code>MedicationStatement</code>, <code>Appointment</code> y <code>Observation</code> (frecuencia cardíaca pico, LOINC 8867-4). ' +
      'Pensado para la futura historia resumida europea (EHDS / EEHRxF). No se envía a ningún servidor.</p>' +
    '<div class="acciones-inline">' +
      '<button class="secundario" type="button" data-kp-accion="fhir-descargar">Descargar Bundle FHIR R4</button>' +
    '</div>' +
    '<p class="nota" style="margin-top:.5rem">No se reclama conformidad con el perfil IPS (ISO 27269) todavía: la codificación estructurada está pendiente de revisión clínica.</p>';
  }

  function montarPanelSeguridad() {
    var vista = document.getElementById('vista-ajustes') || document.getElementById('vista-consulta');
    if (!vista) return;
    inyectarCSSSeguridad();
    if (!document.getElementById('kpSeguridadCard')) {
      var art = document.createElement('article');
      art.className = 'tarjeta';
      art.id = 'kpSeguridadCard';
      art.innerHTML = htmlSeguridad();
      vista.insertBefore(art, vista.firstChild);
    }
    if (!document.getElementById('kpEmergenciaImpresion')) {
      var imp = document.createElement('div');
      imp.id = 'kpEmergenciaImpresion';
      document.body.appendChild(imp);
    }
    engancharSeguridad();
    renderSeguridad();
  }

  function renderSeguridad() {
    var estado = document.getElementById('kpEstadoBoveda');
    var formas = document.getElementById('kpFormasBoveda');
    if (!estado || !formas) return;

    if (!kpCryptoDisponible()) {
      estado.innerHTML = '<div class="kp-alerta"><strong>Cifrado no disponible.</strong> Este navegador no expone WebCrypto. Sirve la app por HTTPS o desde localhost. Mientras tanto, los datos no deben considerarse protegidos.</div>';
      formas.innerHTML = '';
      return;
    }

    if (!VAULT.activo) {
      estado.innerHTML = '<div class="kp-info"><strong>Cifrado desactivado.</strong> Los datos se guardan legibles en este dispositivo. Actívalo con un PIN para protegerlos si el móvil se pierde o lo usa otra persona.</div>';
      formas.innerHTML =
        '<label for="kpPinNuevo">PIN (mínimo 6 caracteres)</label><input id="kpPinNuevo" type="password" autocomplete="new-password">' +
        '<label for="kpPinNuevo2">Repite el PIN</label><input id="kpPinNuevo2" type="password" autocomplete="new-password">' +
        '<label style="display:flex;gap:.5rem;align-items:flex-start;margin-top:.7rem;font-weight:600">' +
          '<input type="checkbox" id="kpPinAviso" style="width:auto;min-height:auto;margin-top:.25rem;flex:0 0 auto">' +
          '<span>Entiendo que si olvido el PIN y la clave de recuperación, los datos no se podrán recuperar.</span>' +
        '</label>' +
        '<button class="principal" type="button" data-kp-accion="seg-activar">Activar cifrado</button>';
      if (document.getElementById('kpEmNombre')) precargarEmergencia();
      return;
    }

    var meta = VAULT.meta || {};
    estado.innerHTML = '<div class="kp-info"><strong>Cifrado activado</strong> (' + esc(meta.creado ? fmtFecha(meta.creado) : '') + '). ' +
      (VAULT.abierto ? 'Bóveda abierta en esta sesión.' : 'Bóveda cerrada.') + '</div>';

    formas.innerHTML =
      '<div class="acciones-inline">' +
        '<button class="secundario" type="button" data-kp-accion="seg-bloquear">Bloquear ahora</button>' +
        '<button class="secundario" type="button" data-kp-accion="seg-cambiar">Cambiar PIN</button>' +
        '<button class="secundario" type="button" data-kp-accion="seg-desactivar">Desactivar cifrado</button>' +
      '</div>' +
      '<div id="kpCambioPin" hidden>' +
        '<label for="kpPinCambio">PIN actual</label><input id="kpPinCambio" type="password">' +
        '<label for="kpPinCambio2">PIN nuevo (mínimo 6)</label><input id="kpPinCambio2" type="password">' +
        '<button class="secundario" type="button" data-kp-accion="seg-cambiar-guardar">Guardar PIN nuevo</button>' +
      '</div>' +
      '<label for="kpAutoBloqueo">Bloqueo automático</label>' +
      '<select id="kpAutoBloqueo">' +
        [1, 2, 5, 10, 0].map(function (m) {
          var t = m === 0 ? 'Nunca (no recomendado)' : 'A los ' + m + ' minutos';
          return '<option value="' + m + '"' + ((meta.autoBloqueo || 5) === m ? ' selected' : '') + '>' + t + '</option>';
        }).join('') +
      '</select>' +
      '<p class="nota" style="margin-top:.5rem">Guarda la clave de recuperación en un lugar seguro, fuera del móvil. No se puede mostrar de nuevo.</p>';

    if (document.getElementById('kpEmNombre')) precargarEmergencia();
    var sel = document.getElementById('kpAutoBloqueo');
    if (sel) sel.addEventListener('change', function () {
      if (!VAULT.meta) return;
      VAULT.meta.autoBloqueo = parseInt(sel.value, 10);
      localStorage.setItem(NS + 'vault', JSON.stringify(VAULT.meta));
      audit('auto_bloqueo', sel.value + ' min');
    });
  }

  function precargarEmergencia() {
    var d = DB.get('tarjetaEmergencia', null) || datosEmergencia();
    var set = function (id, v) { var el = document.getElementById(id); if (el && !el.value) el.value = v || ''; };
    set('kpEmNombre', d.nombre);
    set('kpEmEdad', d.edad);
    set('kpEmDiag', d.diagnostico);
    set('kpEmAlerg', d.alergias);
    set('kpEmContacto', d.contacto);
    set('kpEmCardio', d.cardiologo);
    set('kpEmMed', d.medicacion);
    set('kpEmProt', d.protocolo);
  }

  function guardarEmergencia() {
    DB.set('tarjetaEmergencia', {
      nombre: valorCampo('kpEmNombre'),
      edad: valorCampo('kpEmEdad'),
      diagnostico: valorCampo('kpEmDiag'),
      alergias: valorCampo('kpEmAlerg'),
      contacto: valorCampo('kpEmContacto'),
      cardiologo: valorCampo('kpEmCardio'),
      medicacion: valorCampo('kpEmMed'),
      protocolo: valorCampo('kpEmProt'),
      aviso: 'Datos aportados por el propio paciente. Documento no validado sanitariamente.'
    });
    audit('emergencia_guardada', '');
    toast('Tarjeta de emergencia guardada');
  }

  /* QR: se genera si el proyecto incluye una librería local (qrcode.js) */
  function generarQR() {
    var cont = document.getElementById('kpQrEmergencia');
    var nota = document.getElementById('kpNotaQR');
    if (!cont) return;
    var d = datosEmergencia();
    var texto = [
      'KARDIA EMERGENCIA',
      'Nombre: ' + (d.nombre || ''),
      'Edad: ' + (d.edad || ''),
      'Diagnostico: ' + (d.diagnostico || ''),
      'Alergias: ' + (d.alergias || ''),
      'Medicacion: ' + (d.medicacion || '').replace(/\n/g, ' | '),
      'Contacto: ' + (d.contacto || ''),
      'Urgencias: ' + (d.protocolo || ''),
      'Aviso: datos del paciente, app no validada. Llama al 112.'
    ].join('\n');

    if (typeof window.KardiaPlusQR === 'function') {
      cont.innerHTML = '';
      window.KardiaPlusQR(texto, cont);
      if (nota) nota.textContent = 'QR generado en el dispositivo. Comprueba que se escanea antes de imprimirlo.';
      return;
    }
    if (nota) {
      nota.innerHTML = 'Para generar el QR hay que añadir la librería local <code>qrcode.js</code> y cargarla con ' +
        '<code>&lt;script src="qrcode.js"&gt;&lt;/script&gt;</code>. El módulo la detecta automáticamente. ' +
        '<strong>No se genera un QR por servicios externos</strong> para no enviar datos clínicos a terceros.';
    }
  }

  /* ---------- 9.7 · Arranque de la bóveda ---------- */
  function kpVaultBoot() {
    inyectarCSSSeguridad();
    asegurarOverlayBloqueo();
    var meta = leerVault();
    if (!meta || !meta.activo) {
      VAULT.activo = false;
      return;
    }
    if (!kpCryptoDisponible()) {
      toast('Este navegador no puede descifrar los datos (falta HTTPS)');
      return;
    }
    VAULT.meta = meta;
    VAULT.activo = true;
    VAULT.abierto = false;
    mostrarBloqueo();
    arrancarAutoBloqueo();
  }

  var kpTimerBloqueo = null;
  function arrancarAutoBloqueo() {
    if (kpTimerBloqueo) clearTimeout(kpTimerBloqueo);
    var min = (VAULT.meta && VAULT.meta.autoBloqueo) || 5;
    if (!min || min <= 0) return;
    kpTimerBloqueo = setTimeout(function () {
      if (VAULT.abierto) { bloquearBoveda(true); audit('bloqueo_automatico', min + ' min'); }
    }, min * 60000);
    ['click', 'keydown', 'touchstart'].forEach(function (ev) {
      document.removeEventListener(ev, reiniciarTimer, true);
      document.addEventListener(ev, reiniciarTimer, true);
    });
  }
  function reiniciarTimer() { if (VAULT.abierto) arrancarAutoBloqueo(); }

  /* ---------- 9.8 · Interacción ---------- */
  function engancharSeguridad() {
    if (window.__KP_SEG_LISTENERS__) return;
    window.__KP_SEG_LISTENERS__ = true;

    document.addEventListener('submit', function (e) {
      if (e.target.id === 'kpFormPin') {
        e.preventDefault();
        var pin = document.getElementById('kpPinInput').value;
        var err = document.getElementById('kpBloqueoError');
        if (err) err.textContent = 'Comprobando…';
        desbloquearConPin(pin).then(function () {
          if (err) err.textContent = '';
          ocultarBloqueo();
          refrescarTodo();
          arrancarAutoBloqueo();
          audit('boveda_desbloqueada', 'pin');
          toast('Datos desbloqueados');
        }).catch(function () {
          if (err) err.textContent = 'PIN incorrecto. Inténtalo de nuevo.';
          audit('boveda_fallo', 'pin');
        });
      }
    });

    document.addEventListener('click', function (e) {
      var acc = e.target.closest('[data-kp-accion]');
      if (!acc) return;
      var accion = acc.getAttribute('data-kp-accion');
      if (!/^(seg-|emer-|fhir-)/.test(accion)) return;

      switch (accion) {

        /* --- bóveda --- */
        case 'seg-activar':
          var p1 = document.getElementById('kpPinNuevo').value;
          var p2 = document.getElementById('kpPinNuevo2').value;
          var aviso = document.getElementById('kpPinAviso');
          if (!p1 || p1.length < 6) { toast('El PIN debe tener al menos 6 caracteres'); return; }
          if (p1 !== p2) { toast('Los PIN no coinciden'); return; }
          if (!aviso || !aviso.checked) { toast('Marca la casilla de advertencia'); return; }
          acc.disabled = true;
          acc.textContent = 'Cifrando…';
          activarBoveda(p1).then(function (frase) {
            audit('boveda_activada', '');
            renderSeguridad();
            refrescarTodo();
            alert('Cifrado activado.\n\nGUARDA ESTA CLAVE DE RECUPERACIÓN EN UN LUGAR SEGURO, FUERA DEL MÓVIL:\n\n' + frase +
              '\n\nNo se volverá a mostrar. Sin el PIN y sin esta clave los datos no se pueden recuperar.');
          }).catch(function (err) {
            toast(err && err.message ? err.message : 'No se pudo activar el cifrado');
            acc.disabled = false;
            acc.textContent = 'Activar cifrado';
          });
          break;

        case 'seg-bloquear':
          bloquearBoveda();
          audit('boveda_bloqueada', 'manual');
          break;

        case 'seg-cambiar':
          var caja = document.getElementById('kpCambioPin');
          if (caja) caja.hidden = !caja.hidden;
          break;

        case 'seg-cambiar-guardar':
          var actual = document.getElementById('kpPinCambio').value;
          var nuevo = document.getElementById('kpPinCambio2').value;
          if (!nuevo || nuevo.length < 6) { toast('El PIN nuevo debe tener al menos 6 caracteres'); return; }
          desbloquearConPin(actual).then(function () {
            return cambiarPin(nuevo);
          }).then(function () {
            renderSeguridad();
            toast('PIN actualizado');
          }).catch(function () { toast('PIN actual incorrecto'); });
          break;

        case 'seg-desactivar':
          if (!confirm('¿Desactivar el cifrado? Los datos volverán a guardarse legibles en este dispositivo.')) return;
          desactivarBoveda().then(function () {
            renderSeguridad();
            refrescarTodo();
            toast('Cifrado desactivado');
          }).catch(function () { toast('Desbloquea la bóveda primero'); });
          break;

        case 'seg-recuperar':
          var frase = (document.getElementById('kpFraseInput') || {}).value || '';
          if (!frase) { toast('Escribe la clave de recuperación'); return; }
          desbloquearConFrase(frase).then(function () {
            ocultarBloqueo();
            refrescarTodo();
            arrancarAutoBloqueo();
            audit('boveda_desbloqueada', 'clave de recuperación');
            alert('Acceso recuperado. Cambia tu PIN ahora desde «Mis Datos y Objetivos» → Cifrado.');
          }).catch(function () {
            var err = document.getElementById('kpBloqueoError');
            if (err) err.textContent = 'Clave de recuperación incorrecta.';
          });
          break;

        /* --- emergencia --- */
        case 'emer-guardar': guardarEmergencia(); break;
        case 'emer-modo': abrirModoEmergencia(); break;
        case 'emer-cerrar':
          var capa = document.getElementById('kpModoEmergencia');
          if (capa) capa.hidden = true;
          break;
        case 'emer-imprimir': imprimirEmergencia(); break;
        case 'emer-qr': generarQR(); break;

        /* --- FHIR --- */
        case 'fhir-descargar': exportarFHIR(); break;
      }
    });
  }

  /* Hook opcional de QR: window.KardiaPlusQR(texto, contenedor) */
  if (typeof window !== 'undefined') {
    window.KardiaPlusQR = window.KardiaPlusQR || null;
  }

  /* Enganche con el refresco general de la app */
  var _kpRTBase = (typeof refrescarTodo === 'function') ? refrescarTodo : null;
  var refrescarTodo = function () {
    if (_kpRTBase) _kpRTBase();
    montarPanelSeguridad();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kpVaultBoot);
  else kpVaultBoot();
    /* ============================================================
     10 · MODO DEMO · PRIMER USO · RECUPERACIÓN DE ACCESO
     10.1 Corrección del bloqueo fantasma (sólo se pide PIN si hay bóveda)
     10.2 Modo demo aislado con datos ficticios
     10.3 Bienvenida de primer uso (el PIN es opcional y explicado)
     ============================================================ */

  var DEMO = { activo: false, ns: 'kardiaPlusDemo.', mem: {}, perfil: null, textos: null };

  /* ---------- 10.1 · Corrección: el bloqueo sólo aparece si hay bóveda ---------- */
  var _asegurarOverlayOriginal = asegurarOverlayBloqueo;

  asegurarOverlayBloqueo = function () {
    var hayBovedaPendiente = !!(VAULT.activo && !VAULT.abierto);

    if (!hayBovedaPendiente && !document.getElementById('kpBloqueo')) return;  /* no crear nada */
    _asegurarOverlayOriginal();

    var capa = document.getElementById('kpBloqueo');
    if (!capa) return;

    if (!hayBovedaPendiente) { capa.hidden = true; return; }   /* nunca un muro sin bóveda */

    var caja = capa.querySelector('.kp-bloqueo-caja');
    if (caja && !document.getElementById('kpBloqueoExtra')) {
      var extra = document.createElement('div');
      extra.id = 'kpBloqueoExtra';
      extra.style.marginTop = '.9rem';
      extra.style.borderTop = '1px solid var(--line)';
      extra.style.paddingTop = '.8rem';
      extra.innerHTML =
        '<button class="secundario" type="button" data-kp-accion="seg-demo" style="margin-top:.3rem">Ver la app en modo demo</button>' +
        '<p class="nota" style="margin-top:.6rem">¿No recuerdas el PIN ni tienes la clave de recuperación?</p>' +
        '<button class="secundario" type="button" data-kp-accion="seg-cero">Empezar de cero <span class="kp-no">borra los datos</span></button>';
      caja.appendChild(extra);
    }
  };

  /* Reafirmamos el arranque para que use la versión corregida */
  var _kpVaultBootOriginal = kpVaultBoot;
  kpVaultBoot = function () {
    _kpVaultBootOriginal();
    if (!VAULT.activo) {
      var capa = document.getElementById('kpBloqueo');
      if (capa) capa.hidden = true;
    }
    setTimeout(kpArranqueParte6, 120);
  };

  function kpArranqueParte6() {
    if (VAULT.activo && !VAULT.abierto) return;          /* el usuario debe desbloquear */
    if (parametroURL('demo') === '1') { entrarDemo(); return; }
    mostrarBienvenida();
  }

  function parametroURL(nombre) {
    try {
      var m = new RegExp('[?&]' + nombre + '=([^&]+)').exec(location.search);
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }

  /* ---------- 10.2 · Modo demo ---------- */
  var _DBgetPrevioDemo = DB.get;
  var _DBsetPrevioDemo = DB.set;

  DB.get = function (k, def) {
    if (DEMO.activo) {
      if (!(k in DEMO.mem)) {
        try {
          var raw = localStorage.getItem(DEMO.ns + k);
          if (raw != null) DEMO.mem[k] = JSON.parse(raw);
        } catch (e) {}
      }
      return (k in DEMO.mem) ? DEMO.mem[k] : def;
    }
    return _DBgetPrevioDemo(k, def);
  };

  DB.set = function (k, v) {
    if (DEMO.activo) {
      DEMO.mem[k] = v;
      try { localStorage.setItem(DEMO.ns + k, JSON.stringify(v)); } catch (e) {}
      return true;
    }
    return _DBsetPrevioDemo(k, v);
  };

  /* Perfil y textos ficticios para que informe, FHIR y emergencia sean coherentes */
  var _valorCampoPrevio = valorCampo;
  valorCampo = function (id) {
    if (DEMO.activo && DEMO.perfil && (id in DEMO.perfil)) {
      var propio = _valorCampoPrevio(id);
      return propio && propio.length ? propio : DEMO.perfil[id];
    }
    return _valorCampoPrevio(id);
  };

  var _textoListaPrevio = textoLista;
  textoLista = function (id) {
    if (DEMO.activo && DEMO.textos && (id in DEMO.textos)) return DEMO.textos[id];
    return _textoListaPrevio(id);
  };

  function demoFecha(dias, hora) {
    var f = new Date();
    f.setDate(f.getDate() + dias);
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    var iso = f.getFullYear() + '-' + z(f.getMonth() + 1) + '-' + z(f.getDate());
    return (hora == null) ? iso : iso + 'T' + hora;
  }

  function sembrarDemo() {
    DEMO.perfil = {
      pNombre: 'Paciente de Ejemplo',
      pEdad: '68',
      pAltura: '170',
      pCardiologo: 'Dra. Elena Ejemplo · Hospital de Demostración',
      pTelefono: '600 000 000',
      pAlergias: 'Penicilina',
      pDiagnostico: 'Infarto agudo de miocardio (2025) · angioplastia con stent',
      pRevision: demoFecha(21),
      pTabaco: 'no',
      pMetaActividad: '30'
    };

    DEMO.textos = {
      listaMed: 'AAS 100 mg · 1 comprimido por la mañana\nAtorvastatina 40 mg · 1 comprimido por la noche\nBisoprolol 2,5 mg · 1 comprimido por la mañana\nEnalapril 10 mg · 1 comprimido por la mañana',
      tablaConst: 'Ejemplo de registros (ficticios)\n' +
        demoFecha(-6) + ' · 128/78 mmHg · 68 lpm · 79,4 kg\n' +
        demoFecha(-4) + ' · 134/82 mmHg · 71 lpm · 79,8 kg\n' +
        demoFecha(-2) + ' · 126/76 mmHg · 66 lpm · 79,6 kg\n' +
        demoFecha(0) + ' · 130/80 mmHg · 70 lpm · 79,9 kg',
      listaAct: demoFecha(-1) + ' · Marcha · 32 min · Borg 11\n' +
        demoFecha(-2) + ' · Bicicleta estática · 25 min · Borg 12\n' +
        demoFecha(-4) + ' · Marcha · 40 min · Borg 12',
      listaAnimo: 'Ánimo estable, con alguna noche de insomnio por preocupación.'
    };

    DB.set('profesionales', [
      { id: 'demo-p1', nombre: 'Dra. Elena Ejemplo', rol: 'cardiologia', centro: 'Hospital de Demostración',
        email: 'elena.ejemplo@ejemplo.es', tel: '910 000 001', whatsapp: '34600000001', canal: 'email',
        horario: 'martes de 9 a 11 h', alta: new Date().toISOString() },
      { id: 'demo-p2', nombre: 'Miguel Ejemplo', rol: 'rehabilitacion', centro: 'Unidad de Rehabilitación Cardíaca',
        email: 'rehab.ejemplo@ejemplo.es', tel: '910 000 002', whatsapp: '34600000002', canal: 'telematico',
        horario: 'lunes y jueves, 8 a 14 h', alta: new Date().toISOString() },
      { id: 'demo-p3', nombre: 'Lucía Ejemplo', rol: 'fisioterapia', centro: 'Unidad de Rehabilitación Cardíaca',
        email: 'fisio.ejemplo@ejemplo.es', tel: '910 000 003', whatsapp: '', canal: 'email',
        horario: 'mañanas', alta: new Date().toISOString() }
    ]);

    DB.set('citas', [
      { id: 'demo-c1', fecha: demoFecha(3, '10:30'), tipo: 'presencial', profId: 'demo-p1',
        profesional: 'Dra. Elena Ejemplo', duracion: '20', lugar: 'Consultas externas, planta 2',
        motivo: 'Revisión de tensión y analítica', notas: 'Llevar el registro de tensión', estado: 'prevista', creada: new Date().toISOString() },
      { id: 'demo-c2', fecha: demoFecha(10, '17:00'), tipo: 'telematica', profId: 'demo-p2',
        profesional: 'Miguel Ejemplo', duracion: '30', lugar: 'Videollamada',
        motivo: 'Seguimiento de rehabilitación', notas: 'Preparar dudas sobre la progresión', estado: 'prevista', creada: new Date().toISOString() },
      { id: 'demo-c3', fecha: demoFecha(-18, '09:00'), tipo: 'presencial', profId: 'demo-p2',
        profesional: 'Miguel Ejemplo', duracion: '45', lugar: 'Sala de rehabilitación',
        motivo: 'Sesión de valoración', notas: 'Buena tolerancia', estado: 'realizada', creada: new Date().toISOString() },
      { id: 'demo-c4', fecha: demoFecha(-45, '11:15'), tipo: 'presencial', profId: 'demo-p1',
        profesional: 'Dra. Elena Ejemplo', duracion: '20', lugar: 'Consultas externas, planta 2',
        motivo: 'Revisión tras el alta', notas: '', estado: 'realizada', creada: new Date().toISOString() }
    ]);

    DB.set('pruebas', [
      { id: 'demo-e1', tipo: 'Ergometría', fecha: demoFecha(-190), centro: 'Hospital de Demostración',
        protocolo: 'Bruce', fcReposo: '72', fcPico: '132', fcMaxPred: '160', pctFcMax: '83',
        taReposo: '128/78', taPico: '172/88', mets: '6.4', vatios: '', duracion: '9',
        motivoFin: 'Protocolo completado', aptitud: 'Apto con restricciones',
        conclusiones: 'Prueba limitada por fatiga. Sin cambios isquémicos significativos. Se recomienda entrenamiento en fase II con control de frecuencia.',
        notas: 'Preguntar por la progresión en la próxima revisión', alta: new Date().toISOString() },
      { id: 'demo-e2', tipo: 'Ecocardiograma de esfuerzo', fecha: demoFecha(-60), centro: 'Hospital de Demostración',
        protocolo: 'Bruce modificado', fcReposo: '70', fcPico: '126', fcMaxPred: '160', pctFcMax: '79',
        taReposo: '130/80', taPico: '168/86', mets: '', vatios: '', duracion: '8',
        motivoFin: 'Protocolo completado', aptitud: 'Apto con restricciones',
        conclusiones: 'Sin alteraciones de la contractilidad inducidas por el esfuerzo.', notas: '', alta: new Date().toISOString() },
      { id: 'demo-e3', tipo: 'Ergoespirometría', fecha: demoFecha(-21), centro: 'Hospital de Demostración',
        protocolo: 'Ramp', fcReposo: '68', fcPico: '138', fcMaxPred: '160', pctFcMax: '86',
        taReposo: '126/76', taPico: '170/84', mets: '7.1', vatios: '110', duracion: '11',
        motivoFin: 'Agotamiento muscular', aptitud: 'Apto sin restricciones',
        conclusiones: 'Capacidad funcional buena para la edad. Umbral anaeróbico en torno a 95 vatios.',
        notas: 'Usar este umbral para ajustar la banda de entrenamiento', alta: new Date().toISOString() }
    ]);

    DB.set('rehabSesiones', [
      { id: 'demo-s1', fecha: demoFecha(-1), fase: '2', tipo: 'Bicicleta estática', minutos: '30', fcMedia: '108', fcMax: '124', borg: '12', incidencia: 'Ninguna', profId: 'demo-p2', profesional: 'Miguel Ejemplo', notas: 'Buena tolerancia', alta: new Date().toISOString() },
      { id: 'demo-s2', fecha: demoFecha(-3), fase: '2', tipo: 'Cinta de marcha', minutos: '28', fcMedia: '104', fcMax: '121', borg: '11', incidencia: 'Ninguna', profId: 'demo-p2', profesional: 'Miguel Ejemplo', notas: '', alta: new Date().toISOString() },
      { id: 'demo-s3', fecha: demoFecha(-5), fase: '2', tipo: 'Fuerza con bandas', minutos: '22', fcMedia: '96', fcMax: '112', borg: '11', incidencia: 'Molestia muscular', profId: 'demo-p3', profesional: 'Lucía Ejemplo', notas: 'Ajustar carga en remo', alta: new Date().toISOString() },
      { id: 'demo-s4', fecha: demoFecha(-8), fase: '2', tipo: 'Bicicleta estática', minutos: '25', fcMedia: '102', fcMax: '118', borg: '12', incidencia: 'Ninguna', profId: 'demo-p2', profesional: 'Miguel Ejemplo', notas: '', alta: new Date().toISOString() },
      { id: 'demo-s5', fecha: demoFecha(-10), fase: '2', tipo: 'Marcha o paseo', minutos: '35', fcMedia: '98', fcMax: '115', borg: '11', incidencia: 'Ninguna', profId: '', profesional: '', notas: 'Paseo en el parque', alta: new Date().toISOString() },
      { id: 'demo-s6', fecha: demoFecha(-12), fase: '2', tipo: 'Ejercicios respiratorios', minutos: '12', fcMedia: '84', fcMax: '92', borg: '9', incidencia: 'Ninguna', profId: 'demo-p3', profesional: 'Lucía Ejemplo', notas: '', alta: new Date().toISOString() },
      { id: 'demo-s7', fecha: demoFecha(-15), fase: '2', tipo: 'Cinta de marcha', minutos: '26', fcMedia: '106', fcMax: '126', borg: '13', incidencia: 'Disnea', profId: 'demo-p2', profesional: 'Miguel Ejemplo', notas: 'Se bajó la velocidad en los últimos 5 minutos', alta: new Date().toISOString() },
      { id: 'demo-s8', fecha: demoFecha(-18), fase: '2', tipo: 'Bicicleta estática', minutos: '20', fcMedia: '98', fcMax: '112', borg: '11', incidencia: 'Ninguna', profId: 'demo-p2', profesional: 'Miguel Ejemplo', notas: 'Primera sesión', alta: new Date().toISOString() }
    ]);

    DB.set('mensajes', [
      { id: 'demo-m1', ts: new Date(Date.now() - 2 * 864e5).toISOString(), direccion: 'salida', profId: 'demo-p2',
        profesional: 'Miguel Ejemplo', canal: 'email', motivo: 'Cita o cambio de fecha',
        asunto: 'Cambio de la sesión del jueves', cuerpo: 'Buenos días, necesito cambiar la sesión del jueves por la mañana. ¿Sería posible el viernes a la misma hora?', estado: 'abierto' },
      { id: 'demo-m2', ts: new Date(Date.now() - 5 * 864e5).toISOString(), direccion: 'entrada', profId: 'demo-p1',
        profesional: 'Dra. Elena Ejemplo', canal: 'registro manual', motivo: 'Resultados de pruebas',
        asunto: 'Respuesta recibida', cuerpo: 'Los resultados de la analítica están dentro de lo esperado. Mantenga la pauta actual y tráigalos a la revisión.', estado: 'recibido' }
    ]);

    DB.set('consentimiento', { aceptado: true, version: '1.0', fecha: new Date(Date.now() - 30 * 864e5).toISOString(), nombre: 'Paciente de Ejemplo', modulo: VERSION });

    DB.set('tarjetaEmergencia', {
      nombre: 'Paciente de Ejemplo',
      edad: '68',
      diagnostico: 'Infarto agudo de miocardio (2025) · angioplastia con stent',
      alergias: 'Penicilina',
      medicacion: 'AAS 100 mg\nAtorvastatina 40 mg\nBisoprolol 2,5 mg\nEnalapril 10 mg',
      contacto: '600 000 000',
      cardiologo: 'Dra. Elena Ejemplo · Hospital de Demostración',
      protocolo: 'Portador de stent coronario. No suspender el antiagregante sin indicación médica.',
      aviso: 'Datos de EJEMPLO generados por el modo demo. No corresponden a ninguna persona real.'
    });

    DB.set('auditoria', [
      { ts: new Date().toISOString(), accion: 'modo_demo', detalle: 'datos ficticios cargados' }
    ]);
  }

  function entrarDemo() {
    DEMO.activo = true;
    DEMO.mem = {};
    sembrarDemo();
    document.body.classList.add('kp-demo');
    pintarBannerDemo();
    if (typeof refrescarTodo === 'function') refrescarTodo();
    if (typeof renderSeguridad === 'function') renderSeguridad();
    if (typeof mostrarVista === 'function') mostrarVista('vista-inicio');
    toast('Modo demo activado · todos los datos son ficticios');
  }

  function salirDemo() {
    DEMO.activo = false;
    DEMO.mem = {};
    DEMO.perfil = null;
    DEMO.textos = null;
    document.body.classList.remove('kp-demo');
    quitarBannerDemo();
    if (typeof refrescarTodo === 'function') refrescarTodo();
    if (VAULT.activo && !VAULT.abierto) mostrarBloqueo();
    else if (typeof mostrarVista === 'function') mostrarVista('vista-inicio');
    toast('Has salido del modo demo');
  }

  function pintarBannerDemo() {
    quitarBannerDemo();
    var main = document.getElementById('contenido');
    if (!main) return;
    var b = document.createElement('div');
    b.id = 'kpBannerDemo';
    b.className = 'kp-demo-banner';
    b.setAttribute('role', 'status');
    b.innerHTML = '<span>🧪 MODO DEMO · datos ficticios, no son historiales reales</span>' +
      '<button type="button" data-kp-accion="demo-salir">Salir del modo demo</button>';
    main.insertBefore(b, main.firstChild);
  }
  function quitarBannerDemo() {
    var b = document.getElementById('kpBannerDemo');
    if (b) b.remove();
  }

  /* ---------- 10.3 · Bienvenida de primer uso ---------- */
  function mostrarBienvenida() {
    if (document.getElementById('kpBienvenida')) return;
    if (DB.get('bienvenidaVista', false)) return;
    if (VAULT.activo) return;

    var capa = document.createElement('div');
    capa.id = 'kpBienvenida';
    capa.className = 'kp-bloqueo';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-labelledby', 'kpBienvenidaTitulo');
    capa.innerHTML =
      '<div class="kp-bloqueo-caja" style="text-align:left;max-width:26rem">' +
        '<p class="etiqueta" style="margin:0">Bienvenido</p>' +
        '<h2 id="kpBienvenidaTitulo" style="margin:.2rem 0 .6rem">Así se guardan tus datos</h2>' +
        '<ul class="pasos" style="margin:0 0 .8rem">' +
          '<li><strong>Todo se queda en este dispositivo.</strong> No hay servidor ni cuenta: tus datos no viajan a ninguna parte.</li>' +
          '<li><strong>El PIN es opcional.</strong> Puedes activarlo cuando quieras en «Mis Datos y Objetivos → Cifrado». ' +
            'Si lo olvidas, se genera además una clave de recuperación para no perder nada.</li>' +
          '<li><strong>Nunca se te pedirá un PIN que no hayas creado tú.</strong> Si algún día aparece una pantalla de bloqueo sin haberlo activado, es un error: avísanos.</li>' +
        '</ul>' +
        '<button class="principal" type="button" data-kp-accion="bien-seguir">Entrar sin PIN</button>' +
        '<button class="secundario" type="button" data-kp-accion="bien-pin">Configurar PIN ahora</button>' +
        '<button class="secundario" type="button" data-kp-accion="bien-demo">Ver la app con datos de ejemplo</button>' +
        '<p class="nota" style="margin-top:.7rem">Puedes cambiar de decisión en cualquier momento. Nada de esto se envía ni se comparte.</p>' +
      '</div>';
    document.body.appendChild(capa);
  }

  function cerrarBienvenida() {
    var c = document.getElementById('kpBienvenida');
    if (c) c.remove();
    DB.set('bienvenidaVista', true);
  }

  /* ---------- 10.4 · Caja de demo dentro de la tarjeta de seguridad ---------- */
  var _montarSeguridadPrevio = montarPanelSeguridad;
  montarPanelSeguridad = function () {
    _montarSeguridadPrevio();
    var card = document.getElementById('kpSeguridadCard');
    if (!card || document.getElementById('kpDemoBox')) return;
    var caja = document.createElement('div');
    caja.id = 'kpDemoBox';
    caja.style.marginTop = '1.4rem';
    caja.style.borderTop = '1px solid var(--line)';
    caja.style.paddingTop = '1rem';
    caja.innerHTML =
      '<h3 style="color:var(--brand);margin:0 0 .3rem">🧪 Modo demostración</h3>' +
      '<p class="nota">Carga un historial completamente ficticio para enseñar la aplicación a profesionales sanitarios. ' +
        'No toca tus datos reales: usa un espacio de almacenamiento separado y se borra al salir.</p>' +
      '<div class="acciones-inline">' +
        '<button class="secundario" type="button" data-kp-accion="demo-entrar">Entrar en modo demo</button>' +
        '<button class="secundario" type="button" data-kp-accion="demo-limpiar">Borrar datos de demo</button>' +
      '</div>' +
      '<p class="nota" style="margin-top:.5rem">También puedes abrirla directamente con <code>?demo=1</code> al final de la dirección.</p>';
    card.appendChild(caja);
  };

  /* ---------- 10.5 · Estilos ---------- */
  function inyectarCSSDemo() {
    if (document.getElementById('kp-estilos-demo')) return;
    var css = [
      '.kp-demo-banner{position:sticky;top:0;z-index:70;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:space-between;',
      'background:linear-gradient(90deg,#b45309,#d97706);color:#fff;border-radius:14px;padding:.55rem .8rem;margin:0 0 .9rem;',
      'font-size:.8rem;font-weight:700;line-height:1.35;box-shadow:0 6px 18px rgba(180,83,9,.28)}',
      '.kp-demo-banner button{margin:0;min-height:auto;width:auto;padding:.35rem .7rem;font-size:.74rem;border:none;border-radius:999px;',
      'background:#fff;color:#7c2d12;font-weight:800}',
      '@media print{.kp-demo-banner{display:none!important}}'
    ].join('');
    var s = document.createElement('style');
    s.id = 'kp-estilos-demo';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 10.6 · Interacción ---------- */
  function engancharParte6() {
    if (window.__KP_DEMO_LISTENERS__) return;
    window.__KP_DEMO_LISTENERS__ = true;
    inyectarCSSDemo();

    document.addEventListener('click', function (e) {
      var acc = e.target.closest('[data-kp-accion]');
      if (!acc) return;
      var accion = acc.getAttribute('data-kp-accion');
      if (!/^(demo-|bien-|seg-demo|seg-cero)/.test(accion)) return;
      e.stopPropagation();

      switch (accion) {
        case 'demo-entrar':
          cerrarBienvenida();
          entrarDemo();
          break;

        case 'demo-salir':
          salirDemo();
          break;

        case 'demo-limpiar':
          Object.keys(localStorage).filter(function (k) { return k.indexOf(DEMO.ns) === 0; })
            .forEach(function (k) { localStorage.removeItem(k); });
          DEMO.mem = {};
          toast('Datos de demostración borrados');
          break;

        case 'bien-seguir':
          cerrarBienvenida();
          break;

        case 'bien-pin':
          cerrarBienvenida();
          if (typeof mostrarVista === 'function') mostrarVista('vista-ajustes');
          setTimeout(function () {
            var card = document.getElementById('kpSeguridadCard');
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            var pin = document.getElementById('kpPinNuevo');
            if (pin) pin.focus();
          }, 220);
          break;

        case 'bien-demo':
          cerrarBienvenida();
          entrarDemo();
          break;

        case 'seg-demo':
          entrarDemo();
          ocultarBloqueo();
          break;

        case 'seg-cero':
          if (!confirm('Se borrarán los datos del módulo Kardia+ guardados en este dispositivo. Esta acción no se puede deshacer. ¿Continuar?')) return;
          if (!confirm('Última confirmación: ¿borrar y empezar de cero?')) return;
          Object.keys(localStorage).filter(function (k) { return k.indexOf(NS) === 0; })
            .forEach(function (k) { localStorage.removeItem(k); });
          location.reload();
          break;
      }
    });
  }

  engancharParte6();
    /* ============================================================
     11 · ACCESO CON CONTRASEÑA · PRIVACIDAD RGPD · PENDIENTES
     11.1 Ventana de creación de contraseña (crear + repetir + pista)
     11.2 Bloqueo en cada entrada, con salida a modo demo siempre visible
     11.3 Aviso de privacidad y RGPD (información por capas)
     11.4 Mapa de funciones pendientes de validación + cinta global
     ============================================================ */
  // --- Módulo Objetivos de Vida (Integrado) ---
  window.KardiaObjetivos = {
    guardar: function() {
      const datos = {
        tabaco: document.getElementById('obj-tabaco').value,
        alcohol: document.getElementById('obj-alcohol').value,
        otras: document.getElementById('obj-otras').value
      };
      localStorage.setItem('relate_objetivos_vida', JSON.stringify(datos));
      alert("Objetivos guardados.");
    },
    cargar: function() {
      const datos = JSON.parse(localStorage.getItem('relate_objetivos_vida') || '{}');
      if (document.getElementById('obj-tabaco')) {
        document.getElementById('obj-tabaco').value = datos.tabaco || '';
        document.getElementById('obj-alcohol').value = datos.alcohol || '';
        document.getElementById('obj-otras').value = datos.otras || '';
      }
    }
  };
  /* --- Módulo Objetivos de Vida --- */
  window.KardiaObjetivos = {
    guardar: function() {
      const datos = {
        tabaco: document.getElementById('obj-tabaco') ? document.getElementById('obj-tabaco').value : '',
        alcohol: document.getElementById('obj-alcohol') ? document.getElementById('obj-alcohol').value : '',
        otras: document.getElementById('obj-otras') ? document.getElementById('obj-otras').value : ''
      };
      localStorage.setItem('relate_objetivos_vida', JSON.stringify(datos));
      alert("Objetivos guardados.");
    },
    cargar: function() {
      const datos = JSON.parse(localStorage.getItem('relate_objetivos_vida') || '{}');
      if (document.getElementById('obj-tabaco')) document.getElementById('obj-tabaco').value = datos.tabaco || '';
      if (document.getElementById('obj-alcohol')) document.getElementById('obj-alcohol').value = datos.alcohol || '';
      if (document.getElementById('obj-otras')) document.getElementById('obj-otras').value = datos.otras || '';
    }
  };
  window.addEventListener('load', () => KardiaObjetivos.cargar());

})();
