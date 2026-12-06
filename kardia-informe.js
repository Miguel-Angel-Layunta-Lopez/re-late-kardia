/* ============================================================================
   KARDIA · INFORME CIFRADO PARA EL CARDIÓLOGO  ·  v1.0      (Mejora B2)
   ----------------------------------------------------------------------------
   Archivo NUEVO. No borra ni modifica nada de la app.

   Genera UN archivo .html autoabierto:
      - el contenido va cifrado AES-GCM con la contraseña que tú elijas
      - el cardiólogo lo abre con doble clic y escribe la contraseña
      - el descifrado ocurre en SU navegador: ningún servidor ve nada
      - si se pierde en un email o WhatsApp, sin la contraseña es ruido

   Lee los datos a través de KardiaDatos (no hardcodea claves).
   Si KardiaDatos no está, usa KardiaDatos.donde() para localizar las rutas.

   API:
      KardiaInforme.generar(opciones)
      KardiaInforme.estado()
   ============================================================================ */
(function (w, d) {
  'use strict';

  var VERSION = '1.0';
  var ITER = 210000;
  var VISTAS = ['vista-consulta', 'vista-Consulta', 'vista-consulta-medica'];
  var ultimo = null;

  /* ------------------------------------------------------------- utilidades */
  function tipo(o) { return Object.prototype.toString.call(o); }
  function esArr(o) { return tipo(o) === '[object Array]'; }
  function esObj(o) { return !!o && typeof o === 'object' && !esArr(o); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hoyStr(f) {
    f = f || new Date();
    return f.getFullYear() + '-' + pad(f.getMonth() + 1) + '-' + pad(f.getDate());
  }
  function bonito(f) {
    return pad(f.getDate()) + '/' + pad(f.getMonth() + 1) + '/' + f.getFullYear() +
           ' · ' + pad(f.getHours()) + ':' + pad(f.getMinutes());
  }
  function diasAtras(n) { var f = new Date(); f.setDate(f.getDate() - n); return f; }

  function bytes(txt) { return new TextEncoder().encode(txt); }
  function base64(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function atobu(b64) {
    var s = atob(b64), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }

  /* ------------------------------------------- lectura genérica por ruta */
  function leerRuta(ruta) {
    if (!ruta || String(ruta).indexOf('idb:') === 0) return null;
    var trozos = String(ruta).replace(/\[/g, '.').replace(/\]/g, '').split('.');
    var raw = null;
    try { raw = w.localStorage.getItem(trozos[0]); } catch (e) { return null; }
    if (raw == null) return null;
    var o = null;
    try { o = JSON.parse(raw); } catch (e) { return null; }
    for (var i = 1; i < trozos.length && o != null; i++) o = o[trozos[i]];
    return o;
  }

  function donde() {
    if (w.KardiaDatos && w.KardiaDatos.donde) return w.KardiaDatos.donde();
    return { farmacos: 'relate_kardia_v2.medicacion', tomas: 'relate_kardia_v2.tomas',
             constantes: 'relate_kardia_v2.constantes' };
  }

  /* ------------------------------------------------------------- cifrado */
  function clave(pass, sal) {
    return w.crypto.subtle.importKey('raw', bytes(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return w.crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }

  function cifrar(txt, pass) {
    var sal = w.crypto.getRandomValues(new Uint8Array(16));
    var iv = w.crypto.getRandomValues(new Uint8Array(12));
    return clave(pass, sal).then(function (k) {
      return w.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, bytes(txt));
    }).then(function (ct) {
      return { v: 'kp1', tipo: 'informe', kdf: 'PBKDF2-SHA256', alg: 'AES-GCM',
               iter: ITER, salt: base64(sal.buffer), iv: base64(iv.buffer),
               data: base64(ct), creado: new Date().toISOString() };
    });
  }

  /* ------------------------------------------------------ contraseña fácil */
  var PALABRAS = ('arena,ancla,arco,atomo,avena,azufre,balde,banco,barniz,baston,bayo,' +
    'bellota,bloque,brisa,brote,bucle,cabo,cactus,campo,candil,caoba,capa,carbono,casa,' +
    'cebo,cenit,cerro,cinta,cobra,coco,codigo,colmo,cometa,cono,copo,corzo,craneo,cubo,' +
    'dado,delta,diente,doctor,domo,dron,duelo,duda,eco,elan,envio,epoca,escudo,esfera,' +
    'espiga,estela,faro,fauna,fibra,flauta,foco,fondo,forja,franja,fresno,fuga,futon,' +
    'gafa,gala,gamba,garaje,gema,gesto,globo,goma,gorro,grano,gruta,guante,habana,hito,' +
    'hogar,hotel,iglu,imán,iris,jaula,jefe,jinete,juego,junco,koala,lago,lana,lazo,lema,' +
    'lente,linterna,lirón,lista,loro,luz,mago,maiz,manta,mapa,marco,maza,media,menor,' +
    'mesa,mil,moai,moka,mono,mora,motor,nabo,nave,necto,nervio,nido,nivel,norte,nuez,' +
    'oca,oeste,olmo,onda,opera,oro,ostra,panal,parque,pasto,peña,perla,peso,pico,pino,' +
    'plano,plomo,polo,posta,pulso,punta,queso,quicio,radio,rama,real,remo,reja,remo,' +
    'risa,ritmo,roble,roca,ronda,rosa,ruido,safari,savia,sello,senda,serie,silbo,soga,' +
    'sol,soneto,suelo,sur,tambor,tango,tapa,techo,tecla,templo,tinte,titan,torre,tubo,' +
    'ufano,unico,urbano,vela,viento,villa,vino,visera,vite,zafiro,zebra,zona').split(',');

  function passAleatoria() {
    var t = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    var a = new Uint8Array(16), s = '';
    w.crypto.getRandomValues(a);
    for (var i = 0; i < a.length; i++) s += t.charAt(a[i] % t.length);
    return s;
  }
  function passDictable() {
    var a = new Uint8Array(5), o = [];
    w.crypto.getRandomValues(a);
    for (var i = 0; i < a.length; i++) o.push(PALABRAS[a[i] % PALABRAS.length]);
    return o.join('-');
  }

  /* ------------------------------------------------------------ secciones */
  function simplificar(v) {
    if (v === true) return 'sí';
    if (v === false) return 'no';
    if (v == null) return '—';
    if (esArr(v)) return v.map(simplificar).join(', ');
    if (esObj(v)) return Object.keys(v).map(function (k) { return k + ': ' + simplificar(v[k]); }).join(' · ');
    return String(v).slice(0, 80);
  }

  function bloqueFarmacos() {
    var fs = (w.KardiaDatos && w.KardiaDatos.farmacos) ? w.KardiaDatos.farmacos() : [];
    if (!fs.length) return '<p class="vacio">Sin medicación registrada.</p>';
    var h = '<table><thead><tr><th>Fármaco</th><th>Dosis</th><th>Horario</th><th>Situación</th></tr></thead><tbody>';
    for (var i = 0; i < fs.length; i++) {
      h += '<tr><td>' + esc(fs[i].nombre) + '</td><td>' + esc(fs[i].dosis || '—') +
           '</td><td>' + esc(fs[i].horas.length ? fs[i].horas.join(' · ') : 'sin horario') +
           '</td><td>' + (fs[i].activo ? 'en tratamiento' : 'dado de baja') + '</td></tr>';
    }
    return h + '</tbody></table>';
  }

  function marcadoEn(valor, hora) {
    if (valor == null) return false;
    var s = '';
    try { s = JSON.stringify(valor).toLowerCase(); } catch (e) { return false; }
    if (!s || s === 'null' || s === '[]' || s === '{}') return false;
    var p = hora.split(':');
    var a = p[0] + ':' + p[1];
    var b = (p[0].length < 2 ? '0' + p[0] : p[0]) + ':' + p[1];
    var c = p[0] + ':' + (p[1].charAt(0) === '0' ? p[1].slice(1) : p[1]);
    return s.indexOf(a) >= 0 || s.indexOf(b) >= 0 || s.indexOf(c) >= 0;
  }

  function bloqueAdherencia(dias) {
    var fs = (w.KardiaDatos && w.KardiaDatos.farmacos) ? w.KardiaDatos.farmacos() : [];
    var conHora = [];
    for (var i = 0; i < fs.length; i++) if (fs[i].activo && fs[i].horas.length) conHora.push(fs[i]);

    var map = leerRuta(donde().tomas);
    if (!conHora.length) return '<p class="vacio">La medicación no tiene horarios definidos: no se puede calcular adherencia.</p>';
    if (!esObj(map) && !esArr(map)) return '<p class="vacio">Aún no hay tomas registradas.</p>';

    var h = '<table><thead><tr><th>Día</th><th>Tomas previstas</th><th>Registradas</th><th>Adherencia</th></tr></thead><tbody>';
    var totPrev = 0, totHech = 0;
    for (var j = dias - 1; j >= 0; j--) {
      var f = hoyStr(diasAtras(j));
      var v = esArr(map) ? null : map[f];
      if (esArr(map)) {
        v = [];
        for (var q = 0; q < map.length; q++) {
          if (String(map[q].fecha || map[q].dia || '').indexOf(f) === 0) v.push(map[q]);
        }
        v = v.length ? v : null;
      }
      var prev = 0, hech = 0;
      for (var a = 0; a < conHora.length; a++) {
        for (var b = 0; b < conHora[a].horas.length; b++) {
          prev++;
          if (marcadoEn(v, conHora[a].horas[b])) hech++;
        }
      }
      totPrev += prev; totHech += hech;
      h += '<tr><td>' + f.split('-').reverse().join('/') + '</td><td>' + prev + '</td><td>' + hech +
           '</td><td>' + (prev ? Math.round(hech * 100 / prev) + ' %' : '—') + '</td></tr>';
    }
    h += '</tbody></table>';
    h += '<p class="nota"><b>Total del periodo: ' + totHech + ' de ' + totPrev + ' tomas (' +
         (totPrev ? Math.round(totHech * 100 / totPrev) : 0) + ' %).</b> Estimación derivada de los ' +
         'registros de la app; la cifra exacta es la que el paciente recuerda.</p>';
    return h;
  }

  function tablaRegistros(arr) {
    var cols = [];
    for (var i = Math.max(0, arr.length - 20); i < arr.length; i++) {
      var ks = Object.keys(arr[i] || {});
      for (var j = 0; j < ks.length; j++) {
        if (cols.indexOf(ks[j]) < 0 && typeof arr[i][ks[j]] !== 'object') cols.push(ks[j]);
      }
    }
    if (!cols.length) return '<p class="vacio">Sin campos legibles.</p>';
    if (cols.length > 8) cols = cols.slice(0, 8);
    var h = '<table><thead><tr>';
    for (var c = 0; c < cols.length; c++) h += '<th>' + esc(cols[c]) + '</th>';
    h += '</tr></thead><tbody>';
    var ini = Math.max(0, arr.length - 20);
    for (var r = arr.length - 1; r >= ini; r--) {
      h += '<tr>';
      for (var c2 = 0; c2 < cols.length; c2++) h += '<td>' + esc(simplificar(arr[r][cols[c2]])) + '</td>';
      h += '</tr>';
    }
    return h + '</tbody></table><p class="nota">Últimos ' + Math.min(20, arr.length) +
           ' registros (' + arr.length + ' en total), del más reciente al más antiguo.</p>';
  }

  function bloqueConstantes() {
    var c = leerRuta(donde().constantes);
    if (!c) return '<p class="vacio">Sin constantes registradas todavía.</p>';
    if (esArr(c)) return c.length ? tablaRegistros(c) : '<p class="vacio">Lista vacía.</p>';
    if (!esObj(c)) return '<p>' + esc(simplificar(c)) + '</p>';

    var ks = Object.keys(c), fechas = [];
    for (var i = 0; i < ks.length; i++) if (/^\d{4}-\d{2}-\d{2}$/.test(ks[i])) fechas.push(ks[i]);
    if (fechas.length) {
      fechas.sort(); fechas.reverse();
      var h = '<table><thead><tr><th>Fecha</th><th>Registro</th></tr></thead><tbody>';
      for (var j = 0; j < Math.min(fechas.length, 21); j++) {
        h += '<tr><td>' + fechas[j].split('-').reverse().join('/') + '</td><td>' +
             esc(simplificar(c[fechas[j]])) + '</td></tr>';
      }
      return h + '</tbody></table>';
    }
    var h2 = '<table><tbody>';
    for (var k = 0; k < ks.length && k < 40; k++) {
      h2 += '<tr><th>' + esc(ks[k]) + '</th><td>' + esc(simplificar(c[ks[k]])) + '</td></tr>';
    }
    return h2 + '</tbody></table>';
  }

  /* ---------------------------------------------------------- cuerpo HTML */
  function cuerpo(o) {
    var f = new Date();
    var h = '';
    h += '<h1>Informe de seguimiento cardiaco</h1>';
    h += '<p class="meta">Generado el ' + bonito(f) + ' desde la app local del paciente ' +
         '(Re-Late Kardia). Documento cifrado: sólo es legible con la contraseña facilitada ' +
         'por él. Ningún dato ha pasado por un servidor.</p>';

    if (o.paciente || o.edad || o.infarto) {
      h += '<h2>Paciente</h2><table><tbody>';
      if (o.paciente) h += '<tr><th>Nombre</th><td>' + esc(o.paciente) + '</td></tr>';
      if (o.edad) h += '<tr><th>Edad</th><td>' + esc(o.edad) + '</td></tr>';
      if (o.infarto) h += '<tr><th>Infarto / intervención</th><td>' + esc(o.infarto) + '</td></tr>';
      h += '</tbody></table>';
    }

    if (o.motivo) {
      h += '<h2>Motivo de la consulta</h2><p class="libre">' + esc(o.motivo).replace(/\n/g, '<br>') + '</p>';
    }

    h += '<h2>Medicación activa</h2>' + bloqueFarmacos();
    h += '<h2>Adherencia de los últimos ' + o.dias + ' días</h2>' + bloqueAdherencia(o.dias);
    h += '<h2>Constantes registradas</h2>' + bloqueConstantes();

    if (o.notas) {
      h += '<h2>Notas del paciente para el cardiólogo</h2><p class="libre">' +
           esc(o.notas).replace(/\n/g, '<br>') + '</p>';
    }

    if (o.completo) {
      var raw = '';
      try {
        raw = w.localStorage.getItem(donde().farmacos.split('.')[0]) || '';
      } catch (e) { raw = ''; }
      h += '<h2>Anexo: datos completos</h2><p class="nota">Volcado íntegro del archivo local, ' +
           'para revisarlo o importarlo en otro sistema.</p><pre class="json">' +
           esc(raw.slice(0, 200000)) + '</pre>';
    }

    h += '<p class="fin">Fin del documento. Generado y cifrado íntegramente en el dispositivo ' +
         'del paciente. Esta app no sustituye la valoración médica: ante dolor torácico, ' +
         'ahogo o síncope, llamar al 112.</p>';
    return h;
  }

  /* -------------------------------------------------- sobre autoabierto */
  var SOBRE = ['',
    '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>@@TIT@@</title><style>',
    'body{margin:0;background:#eef2f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2933;padding:18px}',
    '.marco{max-width:860px;margin:0 auto;background:#fff;border-radius:14px;padding:24px;box-shadow:0 6px 24px rgba(0,0,0,.10)}',
    '.candado{font-size:34px;text-align:center}',
    'h1{font-size:21px;text-align:center;margin:6px 0 2px}',
    '.sub{text-align:center;color:#52606d;font-size:14px;margin:0 0 18px}',
    '#acceso{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:18px 0}',
    'input{padding:11px 12px;font-size:16px;border:1px solid #b3c2cf;border-radius:9px;min-width:230px}',
    'button{padding:11px 16px;font-size:15px;border:0;border-radius:9px;background:#0f766e;color:#fff;cursor:pointer}',
    'button.sec{background:#e4e7eb;color:#1f2933}',
    '.err{color:#b42318;font-size:14px;text-align:center;min-height:18px;margin:6px 0}',
    'h2{font-size:15px;text-transform:uppercase;letter-spacing:.4px;color:#0f766e;border-bottom:1px solid #dde3e8;padding-bottom:5px;margin:22px 0 8px}',
    'h1.t{font-size:18px;text-align:left;margin:0 0 4px}',
    '.meta{font-size:13px;color:#52606d;line-height:1.5}',
    'table{width:100%;border-collapse:collapse;font-size:14px;margin:4px 0 8px}',
    'th,td{border:1px solid #dde3e8;padding:7px 9px;text-align:left;vertical-align:top}',
    'thead th{background:#f3f6f8;font-size:12px;text-transform:uppercase;letter-spacing:.3px}',
    'tbody th{background:#fafbfc;width:180px;font-weight:600}',
    '.vacio,.nota{font-size:13px;color:#616e7c;background:#f7f9fa;border-left:3px solid #cbd5dd;padding:8px 11px;border-radius:0 7px 7px 0}',
    '.libre{font-size:15px;line-height:1.55;white-space:normal}',
    '.json{font-size:11px;background:#f7f9fa;padding:11px;border-radius:8px;overflow:auto;max-height:340px;white-space:pre-wrap;word-break:break-all}',
    '.fin{font-size:12.5px;color:#616e7c;border-top:1px solid #dde3e8;margin-top:22px;padding-top:10px;line-height:1.5}',
    '.acciones{display:flex;gap:8px;justify-content:flex-end;margin-bottom:10px}',
    '.aviso{background:#fff8e6;border:1px solid #f0d898;border-radius:9px;padding:11px 13px;font-size:13.5px;line-height:1.5}',
    '@media print{body{background:#fff;padding:0}.marco{box-shadow:none;border-radius:0;max-width:none}#acceso,.acciones,.candado{display:none}}',
    '</style></head><body><div class="marco">',
    '<div class="candado">🔒</div><h1>@@TIT@@</h1>',
    '<p class="sub">Documento cifrado generado el @@FE@@ en el dispositivo del paciente.<br>',
    'Introduce la contraseña que él te ha facilitado para poder leerlo.</p>',
    '<div id="acceso"><input id="pass" type="password" placeholder="Contraseña" autocomplete="off">',
    '<button id="btn">Abrir documento</button></div>',
    '<p class="err" id="err"></p>',
    '<div id="doc" hidden><div class="acciones">',
    '<button onclick="window.print()">🖨️ Imprimir o guardar PDF</button></div>',
    '<h1 class="t">@@TIT@@</h1><div id="cuerpo"></div></div>',
    '<p class="fin" style="border:0;text-align:center">El descifrado ocurre en este navegador: ',
    'el contenido no viaja a ningún servidor. Si no tienes la contraseña, pide al paciente ',
    'que te la dé por teléfono o en persona; nunca la envíes junto al archivo.</p>',
    '</div><script>',
    'var S="@@S@@",I="@@I@@",C="@@C@@",N=@@N@@;',
    'function u8(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}',
    'function ok(){return !!(window.crypto&&crypto.subtle);}',
    'function mal(m){var e=document.getElementById("err");e.textContent=m;e.style.fontWeight="600";}',
    'if(!ok()){document.getElementById("acceso").innerHTML="";mal("Tu navegador no permite descifrar aquí. Abre este archivo con Chrome, Edge o Firefox actualizados, o ábrelo desde la app del paciente.");}',
    'function abrir(p){var k;return crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveKey"])',
    '.then(function(b){return crypto.subtle.deriveKey({name:"PBKDF2",salt:u8(S),iterations:N,hash:"SHA-256"},b,{name:"AES-GCM",length:256},false,["decrypt"]);})',
    '.then(function(kk){k=kk;return crypto.subtle.decrypt({name:"AES-GCM",iv:u8(I)},k,u8(C));})',
    '.then(function(pt){var t=new TextDecoder().decode(pt);document.getElementById("cuerpo").innerHTML=t;',
    'document.getElementById("acceso").style.display="none";document.getElementById("err").textContent="";',
    'document.getElementById("doc").hidden=false;});}',
    'document.getElementById("btn").onclick=function(){var p=document.getElementById("pass").value;',
    'if(!p){mal("Escribe la contraseña.");return;}',
    'if(!ok()){mal("Este navegador no puede descifrar.");return;}',
    'mal("Abriendo...");abrir(p).then(function(){document.getElementById("err").textContent="";},',
    'function(){mal("Contraseña incorrecta. Vuelve a escribirla (distingue mayúsculas y minúsculas).");});};',
    'document.getElementById("pass").addEventListener("keydown",function(e){if(e.key==="Enter")document.getElementById("btn").click();});',
    '</script></body></html>'].join('');

  function envoltorio(contenido, titulo, fecha) {
    return SOBRE.replace('@@TIT@@', esc(titulo))
      .replace(/@@FE@@/g, esc(fecha))
      .replace('@@S@@', contenido.salt)
      .replace('@@I@@', contenido.iv)
      .replace('@@C@@', contenido.data)
      .replace('@@N@@', contenido.iter);
  }

  /* ------------------------------------------------------------- tarjeta */
  var CSS = ['#kinf-tarjeta{background:#fff;border:1px solid #e3e8ee;border-radius:16px;padding:16px;margin:14px 0}',
    '#kinf-tarjeta h3{margin:0 0 4px;font-size:17px}',
    '#kinf-tarjeta .sub{font-size:13px;color:#5b6b7b;margin:0 0 12px;line-height:1.5}',
    '#kinf-tarjeta label{display:block;font-size:13px;font-weight:600;color:#334e68;margin:10px 0 3px}',
    '#kinf-tarjeta input,#kinf-tarjeta textarea,#kinf-tarjeta select{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5dd;border-radius:9px;font:inherit;font-size:14px;background:#fbfcfd}',
    '#kinf-tarjeta textarea{min-height:70px;resize:vertical}',
    '#kinf-tarjeta .fila{display:flex;gap:10px;flex-wrap:wrap}',
    '#kinf-tarjeta .fila>div{flex:1 1 150px}',
    '#kinf-tarjeta .chks{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;font-size:13.5px}',
    '#kinf-tarjeta .chks span{display:flex;align-items:center;gap:6px}',
    '#kinf-tarjeta .bot{margin-top:14px;padding:12px 16px;border:0;border-radius:11px;background:#0f766e;color:#fff;font-weight:600;font-size:15px;cursor:pointer;width:100%}',
    '#kinf-tarjeta .bot:disabled{background:#9aa5b1}',
    '#kinf-tarjeta .av{font-size:12.5px;color:#7a5c00;background:#fff8e6;border:1px solid #f0d898;border-radius:9px;padding:9px 11px;margin-top:12px;line-height:1.5}'].join('');

  function inyectarCSS() {
    if (d.getElementById('kard-estilo-informe')) return;
    var s = d.createElement('style');
    s.id = 'kard-estilo-informe';
    s.textContent = CSS;
    d.head.appendChild(s);
  }

  function crearTarjeta() {
    var cont = null;
    for (var i = 0; i < VISTAS.length && !cont; i++) cont = d.getElementById(VISTAS[i]);
    if (!cont) return false;
    if (d.getElementById('kinf-tarjeta')) return true;
    inyectarCSS();

    var t = d.createElement('div');
    t.id = 'kinf-tarjeta';
    t.innerHTML = '<h3>📄 Informe cifrado para el cardiólogo</h3>' +
      '<p class="sub">Se genera un archivo <b>autoabierto</b>: viaja cifrado y sólo se lee con la ' +
      'contraseña. Puedes mandarlo por email sin que nadie lo lea.</p>' +

      '<div class="fila"><div><label for="kinf-pac">Nombre (opcional)</label>' +
      '<input id="kinf-pac" placeholder="Nombre y apellidos"></div>' +
      '<div><label for="kinf-edad">Edad</label><input id="kinf-edad" placeholder="p. ej. 62"></div></div>' +

      '<label for="kinf-inf">Infarto / intervención</label>' +
      '<input id="kinf-inf" placeholder="p. ej. IAMCEST 14/09/2026, angioplastia con stent en DA">' +

      '<label for="kinf-mot">Motivo de la consulta</label>' +
      '<textarea id="kinf-mot" placeholder="Qué quieres preguntarle o qué quieres que revise"></textarea>' +

      '<label for="kinf-not">Notas libres</label>' +
      '<textarea id="kinf-not" placeholder="Síntomas, dudas, cómo te encuentras..."></textarea>' +

      '<div class="chks">' +
      '<span><input type="checkbox" id="kinf-adh" checked><label for="kinf-adh" style="margin:0;font-weight:400">Adherencia</label></span>' +
      '<span><input type="checkbox" id="kinf-cons" checked><label for="kinf-cons" style="margin:0;font-weight:400">Constantes</label></span>' +
      '<span><label for="kinf-dias" style="margin:0;font-weight:400">Días:</label>' +
      '<select id="kinf-dias"><option>7</option><option selected>14</option><option>30</option></select></span>' +
      '<span><input type="checkbox" id="kinf-full"><label for="kinf-full" style="margin:0;font-weight:400">Anexo completo</label></span>' +
      '</div>' +

      '<label for="kinf-pass">Contraseña</label>' +
      '<input id="kinf-pass" autocomplete="off">' +
      '<div class="chks"><span><input type="checkbox" id="kinf-dic"><label for="kinf-dic" style="margin:0;font-weight:400">Usar contraseña fácil de dictar por teléfono</label></span></div>' +

      '<button class="bot" id="kinf-go">Generar informe cifrado</button>' +
      '<div class="av" id="kinf-av"></div>';

    cont.appendChild(t);

    var pass = d.getElementById('kinf-pass');
    function rellenar() {
      pass.value = d.getElementById('kinf-dic').checked ? passDictable() : passAleatoria();
    }
    rellenar();
    d.getElementById('kinf-dic').addEventListener('change', rellenar);
    pass.addEventListener('click', function () { pass.select(); });
    d.getElementById('kinf-go').addEventListener('click', function () { generar(); });
    return true;
  }

  /* -------------------------------------------------------------- generar */
  function generar() {
    var btn = d.getElementById('kinf-go');
    var aviso = d.getElementById('kinf-av');
    var o = {
      paciente: d.getElementById('kinf-pac').value.trim(),
      edad: d.getElementById('kinf-edad').value.trim(),
      infarto: d.getElementById('kinf-inf').value.trim(),
      motivo: d.getElementById('kinf-mot').value.trim(),
      notas: d.getElementById('kinf-not').value.trim(),
      dias: parseInt(d.getElementById('kinf-dias').value, 10) || 14,
      completo: d.getElementById('kinf-full').checked
    };
    var pass = d.getElementById('kinf-pass').value;
    if (!pass || pass.length < 6) {
      aviso.textContent = '⚠️ La contraseña debe tener al menos 6 caracteres.';
      return;
    }
    if (!w.crypto || !w.crypto.subtle) {
      aviso.textContent = '⚠️ Este navegador no permite cifrar. Abre la app desde http://localhost.';
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Cifrando…';
    aviso.textContent = '';

    /* si no se quiere adherencia/constantes, se quitan despues de montar */
    var cuerpoTxt = cuerpo(o);
    if (!d.getElementById('kinf-adh').checked) cuerpoTxt = quitarSeccion(cuerpoTxt, 'Adherencia');
    if (!d.getElementById('kinf-cons').checked) cuerpoTxt = quitarSeccion(cuerpoTxt, 'Constantes');

    var titulo = 'Informe cardiaco' + (o.paciente ? ' · ' + o.paciente : '');
    var f = new Date();

    cifrar(cuerpoTxt, pass).then(function (sobre) {
      var html = envoltorio(sobre, titulo, bonito(f));
      var nombre = 'informe-cardiologo-' + hoyStr(f) + '.html';
      ultimo = { nombre: nombre, bytes: html.length, fecha: f.toISOString() };

      descargar(html, nombre);
      if (w.KardiaPrivacidad && w.KardiaPrivacidad.registrarSalida) {
        w.KardiaPrivacidad.registrarSalida('archivo', 'Informe cifrado generado: ' + nombre);
      }
      mostrarClave(nombre, pass, html.length, o);
    })['catch'](function (e) {
      aviso.textContent = '⚠️ No se pudo cifrar: ' + (e && e.message ? e.message : e);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'Generar informe cifrado';
    });
  }

  function quitarSeccion(html, titulo) {
    var i = html.indexOf('<h2>' + titulo);
    if (i < 0) return html;
    var j = html.indexOf('<h2>', i + 5);
    if (j < 0) j = html.indexOf('<p class="fin">', i);
    if (j < 0) return html;
    return html.slice(0, i) + html.slice(j);
  }

  function mostrarClave(nombre, pass, tam, o) {
    var v = d.createElement('div');
    v.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,32,.62);z-index:99999;' +
      'display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif';
    v.innerHTML = '<div style="background:#fff;border-radius:18px;max-width:520px;width:100%;padding:20px">' +
      '<h3 style="margin:0 0 6px;font-size:18px">✅ Informe generado</h3>' +
      '<p style="font-size:13.5px;color:#52606d;margin:0 0 12px"><b>' + esc(nombre) + '</b> · ' + tam + ' B ' +
      '· cifrado AES-256-GCM</p>' +
      '<div style="background:#f7f9fa;border:1px solid #dde3e8;border-radius:11px;padding:13px">' +
      '<div style="font-size:12px;color:#616e7c;font-weight:600;letter-spacing:.3px">CONTRASEÑA</div>' +
      '<div id="kmc" style="font-family:ui-monospace,Consolas,monospace;font-size:17px;word-break:break-all;margin:5px 0 10px">' +
      esc(pass) + '</div>' +
      '<button id="kmb" style="padding:9px 13px;border:0;border-radius:9px;background:#0f766e;color:#fff;font-weight:600;cursor:pointer">Copiar contraseña</button>' +
      '</div>' +
      '<ul style="font-size:13.5px;line-height:1.65;color:#334e68;padding-left:20px;margin:14px 0">' +
      '<li>Envía el archivo <b>por el canal que quieras</b>: email, WhatsApp, USB…</li>' +
      '<li>Da la contraseña <b>por otro distinto</b>: una llamada, un sms aparte, o en mano.</li>' +
      '<li>Si archivo y contraseña viajan juntos, el cifrado no protege nada.</li>' +
      '<li>El médico abre el archivo con doble clic y escribe la contraseña.</li>' +
      '</ul>' +
      '<button id="kmcerra" style="width:100%;padding:11px;border:1px solid #cbd5dd;border-radius:10px;background:#fff;cursor:pointer">Cerrar</button>' +
      '</div>';
    d.body.appendChild(v);
    function cerrar() { if (v.parentNode) v.parentNode.removeChild(v); }
    v.addEventListener('click', function (e) { if (e.target === v) cerrar(); });
    d.getElementById('kmcerra').addEventListener('click', cerrar);
    d.getElementById('kmb').addEventListener('click', function () {
      var b = this;
      try { navigator.clipboard.writeText(pass); b.textContent = '✔ Copiada'; }
      catch (e) {
        var r = d.createRange(); r.selectNodeContents(d.getElementById('kmc'));
        var s = w.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { d.execCommand('copy'); b.textContent = '✔ Copiada'; } catch (x) { b.textContent = 'Cópiala a mano'; }
      }
      setTimeout(function () { b.textContent = 'Copiar contraseña'; }, 2200);
    });
  }

  function descargar(html, nombre) {
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = w.URL.createObjectURL(blob);
    var a = d.createElement('a');
    a.href = url; a.download = nombre;
    d.body.appendChild(a); a.click();
    setTimeout(function () { w.URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
  }

  /* -------------------------------------------------- módulo de privacidad */
  function registrar() {
    if (!w.KardiaPrivacidad || !w.KardiaPrivacidad.registrar) return;
    w.KardiaPrivacidad.registrar({
      id: 'informe',
      etiqueta: 'Informe cifrado al cardiólogo',
      activa: function () { return !!ultimo; },
      detalle: function () {
        return ultimo ? ('1 documento generado · ' + ultimo.bytes + ' B · ' + ultimo.nombre)
                      : 'sin informes todavía';
      },
      inactiva: 'No hay ningún informe generado. Al crearlo, sale cifrado y sin intermediarios.',
      apagar: function () { ultimo = null; },
      ir: 'consulta'
    });
  }

  /* ---------------------------------------------------------------- público */
  w.KardiaInforme = {
    version: VERSION,
    generar: generar,
    claveNueva: function (dictable) { return dictable ? passDictable() : passAleatoria(); },
    estado: function () {
      return {
        modulo: VERSION,
        adaptador: !!(w.KardiaDatos && w.KardiaDatos.donde),
        tarjeta: !!d.getElementById('kinf-tarjeta'),
        donde: donde(),
        ultimo: ultimo,
        cifrado: !!(w.crypto && w.crypto.subtle)
      };
    }
  };

  /* ---------------------------------------------------------------- arranque */
  function init() { registrar(); crearTarjeta(); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(init, 120); });
  else setTimeout(init, 300);
  var n = 0, k = setInterval(function () { crearTarjeta(); if (++n > 20) clearInterval(k); }, 1500);

})(window, document);