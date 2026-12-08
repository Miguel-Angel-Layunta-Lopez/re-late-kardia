/* ============================================================================
   KARDIA · PREPARACIÓN DE CONSULTA  ·  v1.0
   ----------------------------------------------------------------------------
   SPDX-License-Identifier: AGPL-3.0-or-later
   © 2026 Miguel Ángel Layunta López

   Archivo NUEVO. Sólo LEE (vía KardiaDatos) y ESCRIBE lo suyo bajo "kco_".
   NO sustituye el criterio médico. NO envía nada a ningún servidor.

   SE AUTOCREA: basta con añadir, tras kardia-datos.js y kardia-privacidad.js
      <script src="kardia-consulta.js"></script>

   API:
     KardiaConsulta.montar()      · .desmontar()
     KardiaConsulta.resumen()     · .preguntas()  · .texto()
     KardiaConsulta.copiar()      · .descargar()  · .imprimir()
     KardiaConsulta.estado()
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.0';
  var P = 'kco_';
  var ID = 'kco-panel';

  /* ---------------------------------------------------------- utilidades */
  function g(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { w.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function js(k, dflt) {
    var r = g(P + k); if (!r) return dflt;
    try { return JSON.parse(r); } catch (e) { return dflt; }
  }
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fbonita(f) { return pad(f.getDate()) + '/' + pad(f.getMonth() + 1) + '/' + f.getFullYear(); }
  function num(x) { var n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; }

  /* ---------------------------------------------------- acceso a datos */
  function DD() { return w.KardiaDatos || null; }

  function farmacos() {
    var dd = DD();
    if (dd && typeof dd.farmacos === 'function') {
      try { return dd.farmacos() || []; } catch (e) { return []; }
    }
    return [];
  }

  function tomasHoy() {
    var dd = DD();
    if (dd && typeof dd.pendientes === 'function') {
      try {
        var t = dd.pendientes() || [];
        var hechas = 0;
        for (var i = 0; i < t.length; i++) {
          var e = String(t[i].estado || t[i].status || '').toLowerCase();
          if (e === 'hecha' || e === 'tomada' || e === 'ok' || t[i].hecha === true) hechas++;
        }
        return { total: t.length, hechas: hechas };
      } catch (e2) { return { total: 0, hechas: 0 }; }
    }
    return { total: 0, hechas: 0 };
  }

  /* Tolerante: busca las magnitudes por nombre, sin asumir la forma de
     KardiaDatos.resumen(). Si cambia el esquema, esto no revienta. */
  function constantes() {
    var out = { ta: null, fc: null, peso: null, paseos: null, glucemia: null };
    var dd = DD(), src = [];
    if (dd && typeof dd.resumen === 'function') {
      try { src = dd.resumen().series || dd.resumen().constantes || []; } catch (e) { src = []; }
    }
    if (!src.length) {
      var crudos = ['relate_kardia_v2', 'relate_kardia', 'kardia_estado'];
      for (var c = 0; c < crudos.length; c++) {
        var r = g(crudos[c]);
        if (r) { try { src.push(JSON.parse(r)); } catch (e2) {} }
      }
    }
    var llaves = {
      ta:    /(^|_)(ta|tension|presion|pasos?_?sis)(is|tolica)?$/i,
      fc:    /(^|_)(fc|pulsos?|frecuencia|ritmo|bpm|hr)$/i,
      peso:  /(^|_)(peso|weight|kg)$/i,
      paseos:/(^|_)(paso|walk|actividad|ejercicio)/i,
      glucemia:/gluc|azucar|hdla/i
    };
    function barrer(o, prof) {
      if (!o || typeof o !== 'object' || prof > 4) return;
      for (var k in o) {
        if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
        var v = o[k];
        for (var m in llaves) {
          if (llaves[m].test(k) && out[m] == null) {
            var n = (typeof v === 'object' && v) ? num(v.valor || v.value || v.ultimo) : num(v);
            if (n != null) { out[m] = { valor: n, clave: k }; break; }
          }
        }
        if (v && typeof v === 'object') barrer(v, prof + 1);
      }
    }
    for (var i = 0; i < src.length; i++) barrer(src[i], 0);
    return out;
  }

  /* --------------------------------------------------------- reglas clínicas */
  /* Genera DUDAS para llevar a la consulta. No diagnostica: pregunta. */
  function preguntas() {
    var q = [], C = constantes(), t = tomasHoy(), F = farmacos();
    var dias = Math.max(0, num(js('dias_infarto', null)) || num(g(P + 'dias_infarto')) || 0);

    if (dias > 0) q.push({ g: 'Fase', p: '¿En qué fase de rehabilitación estoy (' + dias + ' días tras el evento) y qué puedo hacer ya?' });
    if (C.ta && C.ta.valor >= 140) q.push({ g: 'Tensión', p: 'Mi última tensión fue ' + C.ta.valor + ' mmHg sistólica. ¿Cuál es mi objetivo y a partir de qué valor debo avisar?' });
    if (C.ta && C.ta.valor < 100) q.push({ g: 'Tensión', p: 'Tengo ' + C.ta.valor + ' de máxima y me mareo a veces. ¿Puede ser de la medicación?' });
    if (C.fc && C.fc.valor < 55) q.push({ g: 'Pulsos', p: 'Con ' + C.fc.valor + ' lpm, ¿debo ajustar el betabloqueante?' });
    if (C.fc && C.fc.valor > 100) q.push({ g: 'Pulsos', p: 'Reposo con ' + C.fc.valor + ' lpm. ¿Es normal o hay que mirarlo?' });
    if (t.total > 0 && t.hechas / t.total < 0.8) {
      q.push({ g: 'Adherencia', p: 'Hoy llevo ' + t.hechas + ' de ' + t.total + ' tomas. Se me olvidan: ¿qué estrategia me recomiendas?' });
    }
    var sint = js('sintomas', []);
    if (sint.length) q.push({ g: 'Síntomas', p: 'He anotado: ' + sint.slice(-5).join(', ') + '. ¿Alguno obliga a urgencias?' });
    if (F.length >= 5) q.push({ g: 'Medicación', p: 'Tomo ' + F.length + ' fármacos. ¿Hay algún horario que simplifique todo o interacciones que vigilar?' });
    if (!F.length) q.push({ g: 'Medicación', p: 'No tengo la lista de medicación cargada en la app. ¿Me la repasas por favor?' });
    q.push({ g: 'Estilo de vida', p: '¿Cuándo puedo volver a conducir, a trabajar y a mantener relaciones sexuales?' });
    q.push({ g: 'Seguimiento', p: '¿Cuándo repetimos analítica, ergometría y ecocardiograma?' });
    return q;
  }

  function resumen() {
    var C = constantes(), t = tomasHoy();
    return {
      dia: fbonita(new Date()),
      dias: js('dias_infarto', null),
      farmacos: farmacos(),
      tomas: t,
      constantes: C,
      notas: js('notas', ''),
      sintomas: js('sintomas', [])
    };
  }

  function texto() {
    var R = resumen(), L = [];
    L.push('RE-LATE KARDIA · PREPARACIÓN DE CONSULTA');
    L.push('Generado: ' + R.dia + '  ·  100% local, sin servidor');
    L.push('');
    L.push('— CONSTANTES —');
    L.push('Tensión: ' + (R.constantes.ta ? R.constantes.ta.valor : 'sin dato'));
    L.push('Pulsos:  ' + (R.constantes.fc ? R.constantes.fc.valor : 'sin dato'));
    L.push('Peso:    ' + (R.constantes.peso ? R.constantes.peso.valor : 'sin dato'));
    L.push('');
    L.push('— MEDICACIÓN (' + R.farmacos.length + ') —');
    for (var i = 0; i < R.farmacos.length; i++) {
      var f = R.farmacos[i];
      L.push('· ' + (f.nombre || f.farmaco || f.principio || f.medicamento || 'sin nombre') +
             (f.dosis ? '  ' + f.dosis : '') + (f.horario ? '  @ ' + f.horario : ''));
    }
    L.push('');
    L.push('— ADHERENCIA HOY — ' + R.tomas.hechas + ' / ' + R.tomas.total);
    if (R.notas) { L.push(''); L.push('— NOTAS —'); L.push(R.notas); }
    L.push('');
    L.push('— PREGUNTAS PARA EL CARDIÓLOGO —');
    var Q = preguntas();
    for (var j = 0; j < Q.length; j++) L.push((j + 1) + '. [' + Q[j].g + '] ' + Q[j].p);
    L.push('');
    L.push('Documento generado por el propio paciente en su dispositivo.');
    return L.join('\n');
  }

  /* -------------------------------------------------------------- acciones */
  function copiar() {
    var tx = texto();
    if (w.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(tx).then(function () { avisa('Copiado al portapapeles'); },
                                               function () { backupCopiar(tx); });
    }
    return backupCopiar(tx);
  }
  function backupCopiar(tx) {
    var ta = d.createElement('textarea');
    ta.value = tx; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px';
    d.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = d.execCommand('copy'); } catch (e) { ok = false; }
    d.body.removeChild(ta);
    avisa(ok ? 'Copiado al portapapeles' : 'No se pudo copiar: usa «Descargar»');
    return ok;
  }
  function descargar() {
    try {
      var b = new Blob([texto()], { type: 'text/plain;charset=utf-8' });
      var u = w.URL.createObjectURL(b);
      var a = d.createElement('a');
      a.href = u; a.download = 'kardia-consulta-' + fbonita(new Date()).replace(/\//g, '-') + '.txt';
      d.body.appendChild(a); a.click(); d.body.removeChild(a);
      setTimeout(function () { w.URL.revokeObjectURL(u); }, 2000);
    } catch (e) { avisa('Descarga no disponible en este navegador'); }
  }
  function imprimir() {
    d.body.classList.add('kco-print');
    var listo = function () { d.body.classList.remove('kco-print'); };
    if (w.onafterprint != null) w.addEventListener('afterprint', listo); else setTimeout(listo, 1500);
    w.print();
  }
  function avisa(m) {
    var el = d.getElementById('kco-aviso');
    if (!el) return;
    el.textContent = m; el.style.opacity = '1';
    setTimeout(function () { el.style.opacity = '0'; }, 2600);
  }

  /* ---------------------------------------------------------------- UI */
  var CSS = [
    '#kco-panel{margin:1rem 0;padding:1rem;border-radius:14px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.12)}',
    '#kco-panel h3{margin:0 0 .25rem;font-size:1.05rem}',
    '.kco-sub{opacity:.7;font-size:.82rem;margin-bottom:.6rem}',
    '.kco-lista{margin:.5rem 0;padding-left:1.1rem;line-height:1.5}',
    '.kco-lista li{margin:.28rem 0}',
    '.kco-tag{display:inline-block;font-size:.7rem;padding:.05rem .4rem;border-radius:999px;background:#eef2f7;margin-right:.35rem}',
    '.kco-botones{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.8rem}',
    '.kco-btn{font:inherit;padding:.55rem .8rem;min-height:44px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer}',
    '.kco-btn:hover{background:#eef2f7}',
    '.kco-btn:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}',
    '#kco-aviso{opacity:0;transition:opacity .3s;font-size:.85rem;margin-top:.5rem;color:#166534}',
    '.kco-print #kco-panel{box-shadow:none}',
    '@media print{body *:not(#kco-panel):not(#kco-panel *):not(html):not(body){visibility:hidden!important}#kco-panel{position:absolute;top:0;left:0;width:100%}.kco-botones,#kco-aviso{display:none!important}}'
  ];

  function css() {
    if (d.getElementById('kco-css')) return;
    var st = d.createElement('style'); st.id = 'kco-css';
    st.textContent = CSS.join('\n');
    (d.head || d.documentElement).appendChild(st);
  }

  function montar() {
    if (!d.body) return;
    css();
    var viejo = d.getElementById(ID);
    if (viejo) viejo.parentNode.removeChild(viejo);

    var anfitrion = d.getElementById('vista-consulta') ||
                    d.getElementById('vista-Consulta') ||
                    d.getElementById('vista-consulta-medica') || d.body;

    var R = resumen(), Q = preguntas();
    var html = '';
    html += '<section id="' + ID + '" aria-labelledby="kco-t">';
    html += '<h3 id="kco-t">📋 Preparación de tu consulta</h3>';
    html += '<p class="kco-sub">Generado ' + esc(R.dia) + ' · solo en tu dispositivo · no sustituye el criterio médico</p>';
    html += '<strong>Lo que vas a contar</strong><ul class="kco-lista">';
    html += '<li>Tensión: <b>' + (R.constantes.ta ? esc(R.constantes.ta.valor) : 'sin dato') + '</b> · Pulsos: <b>' + (R.constantes.fc ? esc(R.constantes.fc.valor) : 'sin dato') + '</b> · Peso: <b>' + (R.constantes.peso ? esc(R.constantes.peso.valor) : 'sin dato') + '</b></li>';
    html += '<li>Medicación cargada: <b>' + R.farmacos.length + '</b> fármacos</li>';
    html += '<li>Tomas de hoy: <b>' + R.tomas.hechas + ' de ' + R.tomas.total + '</b></li>';
    if (R.sintomas.length) html += '<li>Síntomas anotados: <b>' + esc(R.sintomas.slice(-5).join(', ')) + '</b></li>';
    html += '</ul>';
    html += '<strong>Preguntas sugeridas</strong><ol class="kco-lista">';
    for (var i = 0; i < Q.length; i++) {
      html += '<li><span class="kco-tag">' + esc(Q[i].g) + '</span>' + esc(Q[i].p) + '</li>';
    }
    html += '</ol>';
    html += '<div class="kco-botones">';
    html += '<button type="button" class="kco-btn" data-kco="copiar">📄 Copiar</button>';
    html += '<button type="button" class="kco-btn" data-kco="descargar">⬇️ Descargar .txt</button>';
    html += '<button type="button" class="kco-btn" data-kco="imprimir">🖨️ Imprimir / PDF</button>';
    html += '</div>';
    html += '<p id="kco-aviso" role="status" aria-live="polite"></p>';
    html += '</section>';

    var cont = d.createElement('div');
    cont.innerHTML = html;
    anfitrion.appendChild(cont.firstChild);

    d.getElementById(ID).addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-kco]') : null;
      if (!b) return;
      var a = b.getAttribute('data-kco');
      if (a === 'copiar') copiar();
      else if (a === 'descargar') descargar();
      else if (a === 'imprimir') imprimir();
    });
  }

  function desmontar() {
    var el = d.getElementById(ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    var st = d.getElementById('kco-css');
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  /* ------------------------------------------- registro en privacidad */
  function registrar() {
    var obj = {
      id: 'consulta',
      etiqueta: 'Preparación de consulta',
      activa: function () { return !!d.getElementById(ID); },
      detalle: function () {
        var R = resumen();
        return R.farmacos.length + ' fármacos · ' + preguntas().length + ' preguntas · ' +
               (s(P + 'notas') ? 'con notas' : 'sin notas');
      },
      inactiva: function () { desmontar(); },
      apagar: function () { desmontar(); },
      ir: function () { montar(); var e = d.getElementById(ID); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    if (w.KardiaPrivacidad && typeof w.KardiaPrivacidad.registrar === 'function') {
      try { w.KardiaPrivacidad.registrar(obj); } catch (e) {}
    } else {
      w.__kpvPendientes = w.__kpvPendientes || [];
      w.__kpvPendientes.push(obj);
    }
  }

  function estado() {
    return { v: VERSION, montado: !!d.getElementById(ID), kco: !!DD(),
             bloqueado: !s(P + 'ping', '1'), preguntas: preguntas().length };
  }

  /* --------------------------------------------------------- arranque */
  function iniciar() {
    registrar();
    if (js('auto', true) !== false) {
      var n = 0;
      var t = setInterval(function () {
        n++;
        var v = d.getElementById('vista-consulta') || d.getElementById('vista-consulta-medica');
        if (v || n > 25) { clearInterval(t); if (v) montar(); }
      }, 200);
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  w.KardiaConsulta = {
    v: VERSION, montar: montar, desmontar: desmontar, resumen: resumen,
    preguntas: preguntas, texto: texto, copiar: copiar, descargar: descargar,
    imprimir: imprimir, estado: estado
  };
})(window, document);