/* Re-Late Kardia · Avisos de medicación fiables y locales
   SPDX-License-Identifier: AGPL-3.0-or-later · v1.2
   SE AUTOCREA: no hay que tocar index.html. Modos: app · sw · push (opt-in) */
(function (w, d) {
  'use strict';
  var DESTINO = 'vista-medicacion';   /* cámbialo por 'vista-ajustes' si lo prefieres */
  var HOST = 'relate_kardia_v2', PREF = 'relate_avisos_v1', TAG = 'recordatorios';
  var MAX_T = 2147000000;
  var timers = [];
  var CSS = [
    '.kpv-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(5.5rem,1fr));gap:.45rem;margin:.7rem 0}',
    '.kpv-kpi div{background:var(--surface-2);border-radius:13px;padding:.6rem .4rem;text-align:center}',
    '.kpv-kpi b{display:block;font-size:1.05rem;font-weight:800;font-variant-numeric:tabular-nums}',
    '.kpv-kpi span{display:block;font-size:.62rem;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-2);font-weight:700}',
    '@media print{#kpvAvisosCard{display:none!important}}'
  ].join('');

  function $(id) { return d.getElementById(id); }
  function css() { if ($('kpv-estilos-av')) return; var s = d.createElement('style'); s.id = 'kpv-estilos-av'; s.textContent = CSS; d.head.appendChild(s); }
  function cfg() {
    var def = { habilitado: false, modo: 'sw', endpoint: '', server: '', publicKey: '' };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch (e) { return def; }
  }
  function set(o) { try { localStorage.setItem(PREF, JSON.stringify(o)); } catch (e) {} }
  function iso() {
    var x = new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function msg(m) {
    var t = $('toast');
    if (t) { t.textContent = m; t.classList.add('visible'); clearTimeout(msg._t); msg._t = setTimeout(function () { t.classList.remove('visible'); }, 3400); }
    else console.info('Re-Late ·', m);
  }
  function permiso() { return 'Notification' in w ? Notification.permission : 'no-soportado'; }
  function nombreModo(m) { return { app: 'sólo con la app abierta', sw: 'despertar del navegador', push: 'servidor propio' }[m] || m; }
  function soporte() {
    var s = { periodic: false, push: 'PushManager' in w && 'serviceWorker' in navigator,
              ios: /iphone|ipad|ipod/i.test(navigator.userAgent), instalado: false };
    try {
      s.periodic = ('PeriodicSyncManager' in w) ||
                   ('periodicSync' in w.ServiceWorkerRegistration.prototype);
    } catch (e) {}
    try { s.instalado = (d.matchMedia && d.matchMedia('(display-mode: standalone)').matches) || w.navigator.standalone === true; } catch (e) {}
    return s;
  }


  /* ---------- próximas tomas ---------- */
  function pendientes() {
    var datos;
    try { datos = JSON.parse(localStorage.getItem(HOST) || '{}'); } catch (e) { return []; }
    var hoy = iso(), tomas = (datos.tomas || {})[hoy] || {};
    var ahora = new Date(), min = ahora.getHours() * 60 + ahora.getMinutes();
    var out = [];
    (datos.medicacion || []).forEach(function (m) {
      (m.horas || []).forEach(function (h, i) {
        var p = String(h).split(':'), t = (+p[0] || 0) * 60 + (+p[1] || 0);
        if (t > min && !tomas[m.id]) out.push({
          clave: hoy + '-' + m.id + '-' + i, ms: (t - min) * 60000, hora: h,
          texto: m.nombre + (m.dosis ? ' · ' + m.dosis : '') + ' · ' + h
        });
      });
    });
    return out.sort(function (a, b) { return a.ms - b.ms; });
  }

  function notificar(p) {
    if (permiso() !== 'granted') return;
    try {
      new Notification('Re-Late Kardia · Toca tu medicación', {
        body: p.texto, icon: 'icons/icon-192.png', tag: 'toma-' + p.clave, renotify: true, data: { url: '#medicacion' }
      });
    } catch (e) {}
  }

  function programar() {
    timers.forEach(clearTimeout); timers = [];
    var c = cfg();
    if (!c.habilitado || permiso() !== 'granted') { pintar(); return 0; }
    pendientes().forEach(function (p) {
      var ms = Math.min(p.ms, MAX_T);
      timers.push(setTimeout(function () { notificar(p); if (p.ms > MAX_T) programar(); }, ms));
    });
    pintar();
    return timers.length;
  }

  function regSW() {
    var c = cfg();
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then(function (reg) {
      if (c.modo === 'sw' && 'periodicSync' in reg) {
        reg.periodicSync.register(TAG, { minInterval: 60 * 60 * 1000 }).catch(function () {});
      } else if ('periodicSync' in reg && reg.periodicSync.getTags) {
        reg.periodicSync.getTags().then(function (t) {
          if (t.indexOf(TAG) >= 0 && c.modo !== 'sw') reg.periodicSync.unregister(TAG);
        });
      }
    }).catch(function () {});
  }

  function suscribir() {
    var s = cfg();
    if (!s.publicKey || !s.server) { msg('Falta la clave VAPID o la URL de tu servidor.'); return Promise.resolve(false); }
    return navigator.serviceWorker.ready
      .then(function (reg) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: s.publicKey }); })
      .then(function (sub) {
        set({ endpoint: sub.toJSON().endpoint });
        return fetch(s.server.replace(/\/$/, '') + '/suscripcion', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON())
        });
      })
      .then(function (r) { msg('Push registrado en tu servidor (HTTP ' + r.status + ').'); return r.ok; })
      .catch(function () { msg('No se pudo registrar el push: vuelve al modo recomendado.'); return false; });
  }

  /* ---------- tarjeta ---------- */
  function html() {
    var c = cfg(), s = soporte(), prox = pendientes();
    return '' +
      '<div class="tarjeta-cab"><p class="etiqueta">Recordatorios</p><h2>🔔 Avisos de tomas</h2></div>' +
      '<p class="nota">Se calculan <strong>aquí, en tu dispositivo</strong>, a partir del horario de tu medicación. ' +
        'En el modo servidor no viaja ningún dato clínico: sólo «es la hora».</p>' +
      '<div class="check-item"><span>Avisos de tomas</span>' +
        '<button type="button" class="secundario" id="kpvAvisoBtn" style="margin-top:0" aria-pressed="false">Activar</button></div>' +
      '<label for="kpvAvisoModo" style="margin-top:.9rem">Fiabilidad</label>' +
      '<select id="kpvAvisoModo">' +
        '<option value="app">Mínima · sólo con la app abierta</option>' +
        '<option value="sw">Recomendada · el navegador despierta solo' + (s.periodic ? '' : ' · no disponible aquí') + '</option>' +
        '<option value="push">Máxima · servidor propio (VAPID)' + (s.push ? '' : ' · no disponible aquí') + '</option>' +
      '</select>' +
            (!s.periodic ? '<p class="nota" style="margin-top:.5rem">⚠️ Este navegador no despierta en segundo plano: los avisos sonarán sólo con la app abierta.</p>'
        : !s.instalado ? '<p class="nota" style="margin-top:.5rem">📲 Tu navegador <strong>sí</strong> lo admite, pero necesita que <strong>instales la app</strong> (⬇️ Instalar) para poder despertarse con la pestaña cerrada.</p>' : '') +

      '<div class="kpv-kpi" id="kpvAvisoKpi"></div>' +
      '<p class="nota" id="kpvAvisoEstado" role="status" aria-live="polite" style="margin-top:.6rem"></p>';
  }

  function pintar() {
    var c = cfg(), prox = pendientes(), p = permiso();
    var k = $('kpvAvisoKpi');
    if (k) k.innerHTML =
      '<div><b>' + prox.length + '</b><span>Pendientes hoy</span></div>' +
      '<div><b>' + (prox[0] ? prox[0].hora : '—') + '</b><span>Siguiente</span></div>' +
      '<div><b>' + (p === 'granted' ? 'Sí' : p === 'denied' ? 'No' : '—') + '</b><span>Permiso</span></div>' +
      '<div><b>' + (c.habilitado ? nombreModo(c.modo).split(' ')[0] : 'off') + '</b><span>Modo</span></div>';
    var el = $('kpvAvisoEstado');
    if (el) el.textContent = p === 'denied'
      ? '🔴 Avisos bloqueados en el navegador. Desbloquíalos en Ajustes del sitio.'
      : !c.habilitado ? '🔒 Avisos desactivados: no sonará nada.'
      : '🟢 ' + prox.length + ' toma(s) pendientes hoy · modo ' + nombreModo(c.modo) + '.';
    var btn = $('kpvAvisoBtn');
    if (btn) {
      var on = c.habilitado && p === 'granted';
      btn.textContent = on ? 'Activados' : 'Activar';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var sel = $('kpvAvisoModo');
    if (sel && sel.value !== c.modo) sel.value = c.modo;
  }

  function enganchar() {
    var btn = $('kpvAvisoBtn'), sel = $('kpvAvisoModo');
    if (!btn || !sel || btn.dataset.kpv) return;
    btn.dataset.kpv = '1';

    btn.addEventListener('click', function () {
      if (!('Notification' in w)) { msg('Tu navegador no permite avisos.'); return; }
      var c = cfg();
      if (c.habilitado && permiso() === 'granted') {
        c.habilitado = false; set(c); regSW(); programar();
        msg('Avisos desactivados. Tus registros no se han tocado.');
        return;
      }
      Notification.requestPermission().then(function (p) {
        var s = cfg(); s.habilitado = (p === 'granted'); set(s);
        if (p !== 'granted') msg('Permiso denegado: revisa los ajustes del navegador.');
        regSW(); programar();
        var viejo = $('btnNotificaciones');
        if (viejo) viejo.textContent = s.habilitado ? 'Avisos activos' : 'Activar avisos';
      });
    });

    sel.addEventListener('change', function () {
      var s = cfg(); s.modo = this.value; set(s);
      if (this.value === 'push') {
        var pub = prompt('Clave pública VAPID de tu servidor (Base64).\nDéjalo vacío para volver al modo recomendado:');
        if (!pub) { this.value = 'sw'; s.modo = 'sw'; set(s); }
        else {
          s.publicKey = pub;
          s.server = prompt('URL de tu servidor de avisos:', 'https://') || '';
          set(s); suscribir();
        }
      }
      regSW(); programar();
    });
  }

  function montar() {
    var v = $(DESTINO) || $('vista-ajustes') || $('vista-medicacion');
    if (!v) { setTimeout(montar, 500); return; }
    css();
    if ($('kpvAvisosCard')) { enganchar(); pintar(); return; }

    var art = d.createElement('article');
    art.className = 'tarjeta'; art.id = 'kpvAvisosCard';
    art.setAttribute('aria-label', 'Avisos de medicación');
    art.innerHTML = html();

    var lista = $('listaMed');
    var ancla = lista && lista.closest ? lista.closest('article') : null;
    var viejo = $('btnNotificaciones');
    var artViejo = viejo && viejo.closest ? viejo.closest('article') : null;

    if (DESTINO.indexOf('ajustes') >= 0 && artViejo) artViejo.insertAdjacentElement('afterend', art);
    else if (ancla && ancla.parentNode === v) ancla.insertAdjacentElement('afterend', art);
    else v.appendChild(art);

    if (artViejo) {
      var p = artViejo.querySelector('.nota');
      if (p) p.textContent = 'Aviso básico: sólo suena con la app abierta. La versión fiable está en la pestaña de Medicación.';
    }
    enganchar(); pintar();
  }

  /* ---------- API + alta en el panel de privacidad ---------- */
  w.KardiaAvisos = {
    reprogramar: function () { programar(); },
    pendientes: pendientes, soporte: soporte, permiso: permiso,
    estado: function () { var c = cfg(); return { habilitado: c.habilitado, modo: c.modo, permiso: permiso(), n: pendientes().length }; },
    apagar: function () { var c = cfg(); c.habilitado = false; set(c); regSW(); programar(); },
    montar: montar
  };

  function registrar() {
    var o = {
      id: 'avisos', etiqueta: 'Avisos de medicación',
      activa: function () { var c = cfg(); return !!(c.habilitado && c.modo === 'push'); },
      detalle: function () { return 'Servidor propio: ' + (cfg().server || 'sin configurar') + ' · envía sólo el horario.'; },
      inactiva: 'Sin servidor: los avisos se calculan en el dispositivo.',
      apagar: function () { var c = cfg(); c.modo = 'sw'; set(c); regSW(); programar(); },
      ir: 'medicacion'
    };
    if (w.KardiaPrivacidad) w.KardiaPrivacidad.registrar(o);
    else (w.__kpvPendientes = w.__kpvPendientes || []).push(o);
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.tipo === 'revisar-tomas') programar();
    });
  }
  d.addEventListener('visibilitychange', function () { if (!d.hidden) programar(); });
  w.addEventListener('focus', programar);

  function arranque() { montar(); registrar(); regSW(); programar(); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arranque);
  else setTimeout(arranque, 350);
})(window, document);
