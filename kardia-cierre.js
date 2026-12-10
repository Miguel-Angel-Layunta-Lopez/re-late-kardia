<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Re-Late Kardia · Manual Técnico-Sanitario v1.0</title>
<style>
/* ============ CONFIGURACIÓN DE IMPRESIÓN A4 ============ */
@page { size: A4; margin: 17mm 15mm 16mm 15mm; }
:root{
  --tinta:#12262e; --tinta2:#3d5560; --linea:#c9d7dd; --suave:#f2f7f9;
  --marca:#0f4c5c; --marca2:#1a7086; --verde:#15803d; --ambar:#b45309; --rojo:#b91c1c;
  --codo:#0f4c5c; --medi:#6d28d9; --pend:#b91c1c;
}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact; print-color-adjust:exact}
body{
  margin:0; padding:0; background:#e8eef1; color:var(--tinta);
  font-family:"Segoe UI",Roboto,Helvetica,Arial,sans-serif; font-size:10.6pt; line-height:1.45;
}
.hoja{
  background:#fff; width:210mm; min-height:297mm; margin:14px auto; padding:16mm 14mm 14mm 14mm;
  box-shadow:0 2px 14px rgba(0,0,0,.16); position:relative;
}
@media print{
  body{background:#fff; font-size:10.2pt}
  .hoja{width:auto; min-height:auto; margin:0; padding:0; box-shadow:none}
  .no-print{display:none !important}
  section, .bloque, table, .callout, .acta, .hoja-objetivos{break-inside:avoid}
  h1,h2,h3{break-after:avoid}
  .saltos h2{break-before:page}
}
/* ============ BARRA DE HERRAMIENTAS ============ */
.barra{position:sticky; top:0; z-index:50; background:var(--marca); color:#fff; padding:9px 16px;
  display:flex; gap:12px; align-items:center; flex-wrap:wrap; font-size:12.5px; box-shadow:0 2px 8px rgba(0,0,0,.25)}
.barra b{letter-spacing:.3px}
.barra button{background:#fff; color:var(--marca); border:0; border-radius:6px; padding:7px 14px;
  font-weight:700; cursor:pointer; font-size:12.5px}
.barra button:hover{background:#d9e8ec}
.barra span.pista{opacity:.9; font-size:11.5px}
/* ============ TIPOGRAFÍA ============ */
h1{font-size:23pt; line-height:1.15; margin:0 0 6px; color:var(--marca); letter-spacing:-.3px}
h2{font-size:14.5pt; margin:26px 0 9px; padding:8px 12px; background:var(--marca); color:#fff;
  border-radius:4px; page-break-after:avoid}
h3{font-size:11.8pt; margin:17px 0 6px; color:var(--marca2); border-bottom:2px solid var(--linea); padding-bottom:3px}
h4{font-size:10.8pt; margin:13px 0 4px; color:var(--tinta)}
p{margin:0 0 8px}
ul,ol{margin:0 0 9px; padding-left:19px}
li{margin-bottom:3.5px}
code,.mono{font-family:"Consolas","Courier New",monospace; font-size:9.4pt; background:var(--suave);
  padding:1px 4px; border-radius:3px; color:#0b3a46; word-break:break-word}
pre{font-family:"Consolas","Courier New",monospace; font-size:9pt; background:#0f2b33; color:#e6f2f5;
  padding:9px 11px; border-radius:5px; overflow:auto; white-space:pre-wrap; margin:8px 0}
.peq{font-size:9pt; color:var(--tinta2)}
.fuerte{font-weight:700}
/* ============ PORTADA ============ */
.portada{display:flex; flex-direction:column; justify-content:center; min-height:265mm; text-align:center}
.portada .marca{font-size:10.5pt; letter-spacing:4px; color:var(--marca2); text-transform:uppercase; margin-bottom:20px}
.portada h1{font-size:33pt; margin-bottom:4px}
.portada .sub{font-size:15pt; color:var(--tinta2); margin-bottom:26px}
.portada .caja{border:2px solid var(--marca); border-radius:8px; padding:16px 22px; text-align:left;
  max-width:150mm; margin:0 auto 22px; background:var(--suave)}
.portada .caja dt{font-weight:700; color:var(--marca); font-size:9.5pt; text-transform:uppercase; letter-spacing:.5px}
.portada .caja dd{margin:1px 0 9px 0; font-size:11pt}
.portada .legal{max-width:150mm; margin:0 auto; font-size:9.5pt; color:var(--tinta2); border-top:1px solid var(--linea); padding-top:12px}
.portada .version{font-size:10.5pt; color:var(--tinta2); margin-top:10px}
/* ============ TABLAS ============ */
table{width:100%; border-collapse:collapse; margin:8px 0 12px; font-size:9.6pt}
th{background:var(--marca); color:#fff; text-align:left; padding:6px 8px; font-weight:600; border:1px solid var(--marca)}
td{padding:5.5px 8px; border:1px solid var(--linea); vertical-align:top}
tbody tr:nth-child(even) td{background:#f8fbfc}
table.compacta td, table.compacta th{padding:4px 6px; font-size:9.1pt}
.num{text-align:right; font-family:"Consolas",monospace; white-space:nowrap}
/* ============ ETIQUETAS DE EVIDENCIA ============ */
.tag{display:inline-block; font-size:8pt; font-weight:700; letter-spacing:.4px; padding:1.5px 6px;
  border-radius:9px; white-space:nowrap; vertical-align:middle; text-transform:uppercase}
.t-codigo{background:#e0f0f3; color:var(--codo); border:1px solid #86b9c4}
.t-medicion{background:#efe6fd; color:var(--medi); border:1px solid #b79df0}
.t-pendiente{background:#fde5e5; color:var(--pend); border:1px solid #eda2a2}
.t-marco{background:#e6f4ea; color:var(--verde); border:1px solid #9dc9a9}
/* ============ CALLOUTS ============ */
.callout{border-left:5px solid var(--marca2); background:var(--suave); padding:9px 13px; margin:10px 0; border-radius:0 5px 5px 0}
.callout.aviso{border-color:var(--ambar); background:#fff7ed}
.callout.peligro{border-color:var(--rojo); background:#fef2f2}
.callout.ok{border-color:var(--verde); background:#f0fdf4}
.callout p:last-child{margin-bottom:0}
.callout .titulo{font-weight:700; display:block; margin-bottom:3px}
/* ============ FÓRMULAS ============ */
.formula{border:1px solid var(--linea); background:#fbfdfe; border-radius:5px; padding:10px 14px; margin:9px 0}
.formula .fx{font-family:"Cambria Math","Georgia",serif; font-size:12.5pt; text-align:center; display:block; margin:4px 0}
.formula .desc{font-size:9pt; color:var(--tinta2)}
/* ============ ÍNDICE ============ */
.indice{columns:2; column-gap:26px; font-size:9.8pt}
.indice ol{margin:0; padding-left:20px}
.indice li{margin-bottom:4px; break-inside:avoid}
.indice .sub-item{font-size:9pt; color:var(--tinta2); padding-left:6px}
/* ============ CHECKLIST / CASILLAS ============ */
.caja-check{display:inline-block; width:12px; height:12px; border:1.5px solid var(--tinta2);
  border-radius:2px; margin-right:5px; vertical-align:-1px}
.linea-firma{border-bottom:1.5px solid var(--tinta); display:inline-block; min-width:52mm; height:16px}
.linea-corta{border-bottom:1.2px solid var(--tinta); display:inline-block; min-width:22mm}
.pie-pagina{position:absolute; bottom:9mm; left:14mm; right:14mm; border-top:1px solid var(--linea);
  padding-top:5px; font-size:8.2pt; color:var(--tinta2); display:flex; justify-content:space-between}
@media print{.pie-pagina{position:running(footer); bottom:auto}}
.anexo{border:2px dashed var(--marca2); border-radius:6px; padding:14px 16px; margin-top:10px}
.sello{border:2px solid var(--rojo); color:var(--rojo); border-radius:6px; padding:8px 12px;
  font-weight:700; text-align:center; font-size:10pt; margin:12px 0; letter-spacing:.4px}
</style>
</head>
<body>

<!-- ================== BARRA (no se imprime) ================== -->
<div class="barra no-print">
<b>Re-Late Kardia · Manual Técnico-Sanitario v1.0</b>
<button onclick="window.print()">🖨️ Imprimir / Guardar PDF</button>
<span class="pista">En el diálogo de impresión: tamaño <b>A4</b>, márgenes <b>predeterminados</b>,
activa <b>"Encabezados y pies de página"</b> para numerar, y <b>gráficos de fondo</b> activados.</span>
</div>

<!-- ================== 1. PORTADA ================== -->
<div class="hoja">
<div class="portada">
  <div class="marca">Prevención y post-infarto</div>
  <h1>Re-Late Kardia</h1>
  <div class="sub">Manual Técnico-Sanitario</div>

  <dl class="caja">
    <dt>Documento</dt><dd>Descripción técnica, modelo de datos, umbrales, fórmulas, validación, seguridad y limitaciones</dd>
    <dt>Producto</dt><dd>Aplicación web de autocuidado y registro de constantes</dd>
    <dt>Autor y responsable técnico</dt><dd>Miguel Ángel Layunta López</dd>
    <dt>URL de producción</dt><dd class="mono">https://miguel-angel-layunta-lopez.github.io/re-late-kardia/</dd>
    <dt>Versiones descritas</dt><dd>App v3.3.x · capa clínica <code>kardia-clinica.js v1.2.3</code> · service worker <code>kardia-v11</code></dd>
    <dt>Fecha del documento</dt><dd>10 de diciembre de 2026</dd>
    <dt>Destinatarios</dt><dd>Profesional sanitario validador · archivo de proyecto · auditoría técnica</dd>
    <dt>Licencia del software</dt><dd>AGPL-3.0</dd>
  </dl>

  <div class="legal">
    <b>Advertencia de naturaleza.</b> Este documento describe el funcionamiento real de un programa de registro personal.
    <b>La aplicación no es un producto sanitario con marcado CE</b>, no realiza diagnóstico, no prescribe ni ajusta tratamiento.
    Los umbrales y objetivos que se citan son los configurados en el programa y los acordados por un cardiólogo con un paciente concreto:
    <b>no constituyen recomendaciones clínicas universales.</b>
  </div>
  <div class="version">Documento v1.0 · 10-12-2026 · clasificación: <b>técnico-clínico, no publicitario</b></div>
</div>
</div>

<!-- ================== 2. FICHA + CÓMO LEER ================== -->
<div class="hoja">
<h2>0. Cómo leer este manual: niveles de evidencia</h2>
<p>Todo dato del documento va marcado con una etiqueta que indica <b>de dónde sale</b> y con qué seguridad puede citarse:</p>
<table class="compacta">
  <thead><tr><th style="width:26%">Etiqueta</th><th>Significado</th><th style="width:26%">Uso permitido</th></tr></thead>
  <tbody>
    <tr><td><span class="tag t-codigo">Código</span></td><td>Leído directamente en el código fuente publicado del repositorio (ficheros <code>index.html</code>, <code>kardia-clinica.js</code>, <code>sw.js</code>, etc.).</td><td>Citable como hecho técnico.</td></tr>
    <tr><td><span class="tag t-medicion">Medición</span></td><td>Verificado empíricamente sobre la app publicada, con fecha y prueba (08-12 a 10-12-2026).</td><td>Citable como comportamiento observado.</td></tr>
    <tr><td><span class="tag t-marco">Marco</span></td><td>Referencia normativa o de guía clínica externa (ver §16).</td><td>Citable indicando la fuente y su edición.</td></tr>
    <tr><td><span class="tag t-pendiente">Pendiente</span></td><td>No verificado o pendiente de relectura. Lista cerrada en el Anexo B.</td><td><b>No</b> afirmar ni presentar como garantía.</td></tr>
  </tbody>
</table>

<div class="callout aviso">
  <span class="titulo">Regla de oro del documento</span>
  Hay dos capas que no deben confundirse nunca en la presentación: <b>validación técnica de captura</b> (§6, rangos para evitar errores de tecleo)
  y <b>criterio clínico</b> (§5, umbrales y objetivos que fija el cardiólogo). Un valor puede ser <i>técnicamente posible</i> y <i>clínicamente alarmante</i>, o al revés.
</div>

<h2>Índice</h2>
<div class="indice">
  <ol>
    <li><b>Identificación del producto y del documento</b></li>
    <li><b>Alcance y marco regulatorio</b>
      <div class="sub-item">2.1 Lo que la app es · 2.2 Lo que no es · 2.3 Protección de datos</div></li>
    <li><b>Arquitectura del software</b>
      <div class="sub-item">3.1 Ficheros · 3.2 Orden de carga · 3.3 Anatomía de la capa clínica</div></li>
    <li><b>Modelo de datos y claves de almacenamiento</b></li>
    <li><b>Capa clínica: umbrales por defecto y semáforo</b>
      <div class="sub-item">5.1 CFG.umbrales · 5.2 Objetivos personales · 5.3 Regla de evaluar()</div></li>
    <li><b>Validación técnica de captura ≠ criterio clínico</b></li>
    <li><b>Fórmulas y cálculos implementados</b></li>
    <li><b>Modo betabloqueo</b></li>
    <li><b>Copias, exportación e importación</b></li>
    <li><b>Borrado de datos</b></li>
    <li><b>Funcionamiento offline (service worker)</b></li>
    <li><b>Seguridad y privacidad</b></li>
    <li><b>Avisos y recordatorios</b></li>
    <li><b>Bitácora de hallazgos técnicos</b></li>
    <li><b>Limitaciones declarables</b></li>
    <li><b>FUENTES</b>
      <div class="sub-item">16.1 Fuente primaria · 16.2 Guías clínicas externas · 16.3 Regla de citación</div></li>
    <li><b>Documentación para la validación sanitaria</b>
      <div class="sub-item">17.1 Paquete · 17.2 Checklist clínico · 17.3 Casos de prueba · 17.4 Acta de firma · 17.5 Avisos obligatorios</div></li>
    <li><b>Anexo A.</b> Hoja de objetivos acordados firmable</li>
    <li><b>Anexo B.</b> Lista de pendientes de verificación</li>
  </ol>
</div>
</div>

<!-- ================== 3. IDENTIFICACIÓN ================== -->
<div class="hoja">
<h2>1. Identificación del producto y del documento</h2>
<table>
  <thead><tr><th style="width:32%">Campo</th><th>Contenido</th><th style="width:14%">Evidencia</th></tr></thead>
  <tbody>
    <tr><td>Nombre comercial</td><td>Re-Late Kardia</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Función declarada</td><td>Registro personal de constantes, medicación, adherencia, actividad y ánimo, con avisos por umbrales configurables e informes para la consulta</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Autor / responsable técnico</td><td>Miguel Ángel Layunta López</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Forma de entrega</td><td>Aplicación web (página estática + módulos JS) servida por GitHub Pages; instalable como PWA</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Núcleo</td><td><code>index.html</code> ≈ 2.692 líneas: secciones + router por hash; validador de entradas y modo betabloqueo incluidos en el propio fichero</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Módulos añadidos</td><td>11 ficheros <code>kardia-*.js</code> (ver §3.1)</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Capa clínica</td><td><code>kardia-clinica.js</code> v1.2.3; contenido clínico fechado <b>2026-12-07</b></td><td><span class="tag t-medicion">Medición</span></td></tr>
    <tr><td>Service worker</td><td><code>sw.js</code> con <code>VERSION = 'kardia-v11'</code></td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Almacenamiento</td><td><code>localStorage</code> del navegador del usuario. <b>Sin servidor de datos, sin base de datos remota, sin cuentas</b></td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Licencia</td><td>AGPL-3.0 (fichero <code>LICENSE</code> del repositorio)</td><td><span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Estado del repositorio</td><td>≈134 commits; despliegue activo en GitHub Pages</td><td><span class="tag t-medicion">Medición</span></td></tr>
    <tr><td>Etiqueta de versión visible</td><td>pie de <code>index.html</code>: v3.3.0 / v3.3.1</td><td><span class="tag t-pendiente">Pendiente</span></td></tr>
  </tbody>
</table>

<h3>1.1 Destinatarios y uso de este documento</h3>
<ul>
  <li><b>Profesional sanitario validador:</b> necesita §5, §6, §7, §8, §16 y §17 (checklist, pruebas y acta).</li>
  <li><b>Mantenimiento técnico:</b> §3, §4, §9 a §13 y §14.</li>
  <li><b>Presentación pública:</b> §2 y §15 (límites declarables) para no sobreprometer.</li>
</ul>
</div>

<!-- ================== 4. ALCANCE / MARCO ================== -->
<div class="hoja">
<h2>2. Alcance y marco regulatorio</h2>

<h3>2.1 Lo que la aplicación <span style="text-decoration:underline">sí</span> hace</h3>
<ol>
  <li>Registrar medidas autodeclaradas: presión arterial (sistólica/diastólica), frecuencia cardiaca, peso, perímetro abdominal, glucemia, colesterol total y LDL, con fecha, hora, brazo y tipo de manguito.</li>
  <li>Registrar tratamiento (fármaco, dosis, hora, indicaciones) y las tomas realizadas o no, con motivo de la no toma.</li>
  <li>Registrar actividad física, estado de ánimo, notas y constantes adicionales.</li>
  <li>Comparar cada registro con <b>umbrales editables</b> y con los <b>objetivos personales</b> y mostrar un semáforo.</li>
  <li>Avisar de valores <b>técnicamente imposibles</b> según rangos de captura.</li>
  <li>Generar históricos, resúmenes, CSV e informes imprimibles (uno de ellos cifrado con contraseña).</li>
  <li>Recordar tomas y mediciones (opcional, apagado por defecto).</li>
</ol>

<h3>2.2 Lo que la aplicación <span style="text-decoration:underline">no</span> es ni hace</h3>
<table class="compacta">
  <thead><tr><th style="width:38%">Afirmación</th><th>Situación real</th></tr></thead>
  <tbody>
    <tr><td>«Es un dispositivo médico»</td><td><b>No.</b> No cumple ni declara conformidad al Reglamento (UE) 2017/745 (MDR): no diagnostica, no dosifica, no toma decisiones terapéuticas. <span class="tag t-marco">Marco</span></td></tr>
    <tr><td>«Sus umbrales son recomendaciones clínicas»</td><td><b>No.</b> Son valores por defecto del programa, editables, más los objetivos que un cardiólogo fijó para un paciente concreto. <span class="tag t-codigo">Código</span></td></tr>
    <tr><td>«Sube mis datos a la nube»</td><td><b>No existe envío de expediente a ningún servidor</b> propio ni de terceros. Ver §12.5 para el tráfico externo real que sí se produce. <span class="tag t-codigo">Código</span></td></tr>
    <tr><td>«Avisa al médico si me paso»</td><td><b>No.</b> No hay canal telemático clínico activo: en <code>kardia-plus.js</code> está desactivado por defecto (<code>CONFIG.validado:false</code>), condicionado a RGPD, cifrado, EIPD y comité ético. <span class="tag t-codigo">Código</span></td></tr>
    <tr><td>«Mide la tensión»</td><td><b>No.</b> Recoge la medida que introduce el usuario desde un tensiómetro. No valida la exactitud del aparato ni de la técnica. <span class="tag t-marco">Marco</span></td></tr>
    <tr><td>«Sustituye la consulta»</td><td><b>No.</b> Es herramienta de apoyo a la información que el paciente lleva a su consulta. <span class="tag t-marco">Marco</span></td></tr>
  </tbody>
</table>

<h3>2.3 Tratamiento de datos y responsabilidad</h3>
<p>Los datos de salud se tratan íntegramente en el dispositivo del usuario. No hay responsable de tratamiento remoto, ni encargado, ni transferencia internacional por diseño. Los riesgos residuales son materiales: <b>dispositivo compartido o sustraído, copias <code>.json</code> exportadas por correo o mensajería, y el dictado por voz</b> (§12).</p>
<div class="callout peligro">
  <span class="titulo">Declaración obligatoria en cualquier presentación</span>
  «Aplicación de autocuidado personal. No es un producto sanitario. Los umbrales y objetivos son configurables y los define el médico responsable de cada paciente. Ante un aviso, consultar con el servicio sanitario; ante síntomas de alarma, llamar al 112.»
</div>
</div>

<!-- ================== 5. ARQUITECTURA ================== -->
<div class="hoja">
<h2>3. Arquitectura del software</h2>

<h3>3.1 Ficheros del repositorio <span class="tag t-codigo">Código</span></h3>
<table class="compacta">
  <thead><tr><th style="width:30%">Fichero</th><th>Función</th></tr></thead>
  <tbody>
    <tr><td><code>index.html</code></td><td>Núcleo: interfaz, router, almacenamiento, validador de entradas, objetivos nativos, modo betabloqueo, botones de copia/borrado</td></tr>
    <tr><td><code>sw.js</code></td><td>Service worker: precache y estrategias offline (§11)</td></tr>
    <tr><td><code>manifest.webmanifest</code></td><td>Metadatos PWA e iconos</td></tr>
    <tr><td><code>DICCIONARIO.md</code></td><td><b>Fuente de autoridad</b> del diccionario de campos y unidades</td></tr>
    <tr><td><code>README.md</code> · <code>LICENSE</code> · <code>icons/</code></td><td>Descripción, AGPL-3.0 y 4 iconos</td></tr>
    <tr><td><code>kardia-clinica.js</code></td><td>Capa clínica: panel «⚕️ Clínica», umbrales, semáforo, diccionario, protocolo, aval, enlaces (§3.3)</td></tr>
    <tr><td><code>kardia-privacidad.js</code></td><td>PIN local, candado, panel «🔒 Privacidad y datos»</td></tr>
    <tr><td><code>kardia-copia.js</code></td><td>Exportar/importar por prefijos de clave (§9)</td></tr>
    <tr><td><code>kardia-datos.js</code></td><td>Limpieza y normalización (incluida la conversión <code>0 → null</code>)</td></tr>
    <tr><td><code>kardia-informe.js</code></td><td>Informe <code>.html</code> cifrado con contraseña (§12.3)</td></tr>
    <tr><td><code>kardia-consulta.js</code></td><td>Vista / hoja para la consulta</td></tr>
    <tr><td><code>kardia-objetivos.js</code></td><td>Gestión de objetivos acordados</td></tr>
    <tr><td><code>kardia-avisos.js</code></td><td>Recordatorios (§13)</td></tr>
    <tr><td><code>kardia-voz.js</code></td><td>Dictado por voz (§12.4)</td></tr>
    <tr><td><code>kardia-orden.js</code></td><td>Orden/limpieza de interfaz</td></tr>
    <tr><td><code>kardia-plus.js</code></td><td>Módulo experimental: canal telemático <b>desactivado</b>, auditoría</td></tr>
  </tbody>
</table>
<p class="peq">El censo de 11 módulos está confirmado; algún nombre exacto de fichero debe contrastarse con el listado del repositorio antes de publicar. <span class="tag t-pendiente">Pendiente</span></p>

<h3>3.2 Orden de carga (final de <code>index.html</code>, antes de <code>&lt;/body&gt;</code>)</h3>
<pre>&lt;script src="kardia-privacidad.js"&gt;&lt;/script&gt;
&lt;script src="kardia-avisos.js"&gt;&lt;/script&gt;
&lt;script src="kardia-plus.js"&gt;&lt;/script&gt;
&lt;script src="kardia-orden.js"&gt;&lt;/script&gt;
&lt;!-- ...copia, datos, informe, consulta, objetivos, voz... --&gt;
&lt;script src="kardia-clinica.js" defer&gt;&lt;/script&gt;</pre>
<p class="peq">Consecuencia práctica: los módulos son <b>aditivos</b>. Eliminar <code>kardia-clinica.js</code> devuelve la app a su estado anterior sin tocar los datos.</p>

<h3>3.3 Anatomía de la capa clínica <code>kardia-clinica.js</code> <span class="tag t-codigo">Código</span></h3>
<table class="compacta">
  <thead><tr><th style="width:30%">Pieza</th><th>Qué hace</th></tr></thead>
  <tbody>
    <tr><td><code>CFG</code></td><td>Configuración: <code>umbrales</code>, <code>validacion</code>, diccionario, textos de las pestañas</td></tr>
    <tr><td><code>estilos()</code></td><td>CSS del panel (fondo blanco tipo «documento», <code>color-scheme:light</code>, inputs blancos, CSS de impresión)</td></tr>
    <tr><td><code>vigilar()</code></td><td><code>MutationObserver</code> + <code>setInterval</code> cada 4 s para mantener la inyección de UI</td></tr>
    <tr><td><code>abrir()/cerrar()</code></td><td>Overlay <code>#rkc-root</code> con <code>.rkc-panel</code></td></tr>
    <tr><td>8 pestañas</td><td>Aval científico · Protocolo · Betabloqueo y seguridad · Umbrales · Resumen · Diccionario · Enlaces · Ayuda</td></tr>
    <tr><td><code>evaluar()</code></td><td>Semáforo propio según <code>CFG.umbrales</code></td></tr>
    <tr><td><code>hookAlmacen()</code></td><td>Segundo <i>monkey-patch</i> de <code>localStorage.setItem</code> (por eso el borrado sin recarga puede «resucitar» datos: §10.2)</td></tr>
    <tr><td><code>hookValidacion()</code></td><td>Intervención en el envío del formulario</td></tr>
    <tr><td><code>imprimir()</code> · <code>csv()</code></td><td>Salida en papel y exportación tabular</td></tr>
    <tr><td><code>inyectarEnlaces()</code></td><td>Enlaces a la web del proyecto con anclajes automáticos y a los manuales</td></tr>
    <tr><td>Comprobación</td><td>En consola: <code>__RKC.version</code> → debe decir <code>1.2.3</code></td></tr>
  </tbody>
</table>
</div>

<!-- ================== 6. MODELO DE DATOS ================== -->
<div class="hoja">
<h2>4. Modelo de datos y claves de almacenamiento <span class="tag t-codigo">Código</span></h2>
<p>Toda la persistencia vive en <code>localStorage</code>, sin cifrado. Claves identificadas:</p>
<table class="compacta">
  <thead><tr><th style="width:26%">Clave</th><th>Contenido</th><th style="width:26%">Notas relevantes</th></tr></thead>
  <tbody>
    <tr><td><code>relate_kardia_v2</code></td><td>Expediente completo: <code>perfil · objetivos · medicacion · tomas · constantes · actividad · animo · cuidador · banners</code></td><td>Clave maestra. Se reescribe en cada guardado</td></tr>
    <tr><td><code>rk_clinica_v1</code></td><td>Config de la capa clínica: <code>betabloqueo</code>, <code>umbrales</code>, <code>validacion</code>, <code>bloquear</code>, <code>anclajesManuales</code></td><td><b>No</b> viaja en el botón de copia de la app; sí en <code>kardia-copia.js</code> tras añadir <code>'rk_'</code> a <code>PREFIJOS</code></td></tr>
    <tr><td><code>relate_avisos_v1</code></td><td>Configuración y pendientes de recordatorios</td><td>La lee <code>kardia-avisos.js</code></td></tr>
    <tr><td><code>kardiaPlus.auditoria</code></td><td>Registro de auditoría del módulo experimental</td><td>Puede contaminar conteos del Resumen (D22)</td></tr>
    <tr><td><code>kvbeta</code> / <code>kvbeta_prev</code></td><td>Interruptor betabloqueo / umbrales previos restaurables</td><td><b>Fuera</b> de la copia (prefijos no los cubren)</td></tr>
    <tr><td><code>kco_notas</code></td><td>Notas del panel de copias</td><td>—</td></tr>
    <tr><td><code>relate_kardia_v2_bak2</code>, <code>_bak3</code></td><td>Respaldos <b>creados manualmente</b> el 08-12 durante la limpieza de ceros</td><td>No se ha localizado código que los genere automáticamente <span class="tag t-pendiente">Pendiente</span></td></tr>
  </tbody>
</table>

<h3>4.1 Estructura de un registro de constantes</h3>
<pre>{ id, fecha, hora,
pas, pad, pulso,          // mmHg, mmHg, lpm   (null si no se tomó)
peso, cintura,            // kg, cm
glucemia, colTotal, colLDL, // mg/dL
brazo, manguito, momento,   // contexto de la medición
notas }                     // texto libre</pre>

<h3>4.2 Regla «cero ≠ dato»</h3>
<div class="callout aviso">
  <span class="titulo">Hallazgo documentado <span class="tag t-medicion">Medición</span></span>
  Los campos sin valor deben guardarse como <code>null</code>, no como <code>0</code>. Un <code>0</code> falsea las medias, hunde las gráficas,
  dispara semáforos rojos por datos inexistentes y genera preguntas clínicas falsas. Se ejecutó la conversión <code>0 → null</code> en las 8 medidas.
  El «candado anti-ceros» en la entrada quedó <b>aplazado deliberadamente</b>. <span class="tag t-pendiente">Pendiente</span>
</div>
</div>

<!-- ================== 7. UMBRALES ================== -->
<div class="hoja">
<h2>5. Capa clínica: umbrales por defecto y semáforo</h2>

<h3>5.1 <code>CFG.umbrales</code>: valores por defecto del programa <span class="tag t-codigo">Código</span> <span class="tag t-medicion">Medición</span></h3>
<table>
  <thead><tr><th>Parámetro</th><th>Código</th><th class="num" style="width:16%">Valor</th><th style="width:26%">Editable en pestaña Umbrales</th></tr></thead>
  <tbody>
    <tr><td>Sistólica por encima de (aviso alto)</td><td><code>pasAlta</code></td><td class="num"><b>180 mmHg</b></td><td>Sí</td></tr>
    <tr><td>Sistólica por debajo de (aviso bajo)</td><td><code>pasBaja</code></td><td class="num"><b>90 mmHg</b></td><td>Sí</td></tr>
    <tr><td>Diastólica por encima de</td><td><code>padAlta</code></td><td class="num"><b>110 mmHg</b></td><td>Sí</td></tr>
    <tr><td>Pulso por encima de</td><td><code>fcAlta</code></td><td class="num"><b>120 lpm</b></td><td>Sí</td></tr>
    <tr><td>Pulso por debajo de</td><td><code>fcBaja</code></td><td class="num"><b>45 lpm</b></td><td>Sí</td></tr>
    <tr><td>Glucemia por debajo de</td><td><code>glucBaja</code></td><td class="num"><b>70 mg/dL</b></td><td>Sí</td></tr>
    <tr><td>Ganancia de peso en 7 días</td><td><code>peso7dias</code></td><td class="num"><b>3 kg</b></td><td>Sí</td></tr>
    <tr><td>Ganancia de peso en 3 días</td><td><code>peso3dias</code></td><td class="num"><b>2 kg</b></td><td><b>No</b> (existe en código, no se muestra en pantalla)</td></tr>
    <tr><td>Referencia de control domiciliaria (S)</td><td><code>pasControl</code></td><td class="num"><b>135 mmHg</b></td><td>Sí</td></tr>
    <tr><td>Referencia de control domiciliaria (D)</td><td><code>padControl</code></td><td class="num"><b>85 mmHg</b></td><td>Sí</td></tr>
  </tbody>
</table>
<p class="peq">Verificado en pantalla el 10-12: <code>padAlta = 110</code> y la casilla «Bloquear valores imposibles» <b>desmarcada</b>.
La pareja <code>135/85</code> es la referencia estándar de <b>automedición domiciliaria (AMPA/MAPA)</b> de las guías europeas de hipertensión <span class="tag t-marco">Marco</span>,
y es un concepto <b>distinto</b> de los objetivos personales de la app (<code>oSisMax</code>, etc.).</p>

<h3>5.2 Objetivos personales (funcionalidad nativa de la app) <span class="tag t-codigo">Código</span></h3>
<p>Campos en <code>datos.objetivos</code>: <code>oSisMin, oSisMax, oDiaMin, oDiaMax, oPulsoMin, oPulsoMax, oGluMax, oLdlMax</code>. Se usan de verdad:</p>
<ul>
  <li><code>estadoObjetivo()</code> → badge <b>«Dentro de objetivos» / «Fuera de algún objetivo»</b> en Inicio e Historial.</li>
  <li><code>pintarLecturaOrientativa()</code> → aviso ámbar si <code>colLDL &gt; oLdlMax</code>.</li>
  <li>Los límites son <b>inclusivos</b>: una lectura exactamente en el límite se considera dentro (verificado con 130/79 → verde).</li>
</ul>
<table class="compacta">
  <thead><tr><th style="width:34%">Caso documentado (paciente único)</th><th>Valor acordado con su cardiólogo (08-12-2026)</th></tr></thead>
  <tbody>
    <tr><td>Sistólica</td><td>100 – 130 mmHg</td></tr>
    <tr><td>Diastólica</td><td>70 – 85 mmHg</td></tr>
    <tr><td>Pulso</td><td>70 – 110 lpm <span class="peq">(el mínimo 90 quedó señalado como dudoso, planteado a revisión)</span> <span class="tag t-pendiente">Pendiente</span></td></tr>
    <tr><td>LDL</td><td>≤ 52 mg/dL</td></tr>
    <tr><td>Glucemia máxima en ayunas</td><td>sin fijar (campo vacío)</td></tr>
    <tr><td>Tratamiento registrado</td><td>Adiro 100 mg, 1 comprimido, 12:00, «con la comida»</td></tr>
  </tbody>
</table>
<div class="callout peligro"><span class="titulo">Prohibido generalizar</span>Estos valores son <b>dato del caso</b>, no recomendación. En la presentación deben citarse como «objetivos acordados con el cardiólogo tratante» y nada más.</div>

<h3>5.3 Regla del semáforo <code>evaluar()</code> <span class="tag t-codigo">Código</span></h3>
<ul>
  <li><b>Rojo / aviso:</b> si la lectura supera los umbrales de §5.1.</li>
  <li><b>En objetivo:</b> si está dentro de los objetivos de §5.2.</li>
  <li>Son <b>dos sistemas independientes</b>: la pestaña Umbrales no controla los avisos al escribir (§6.2) y <b>no valida sus propios campos de texto</b>.</li>
</ul>
<div class="callout aviso"><span class="titulo">Riesgo conocido y mitigado</span>Al teclear en Umbrales puede introducirse un valor clínico absurdo (se documentó un <code>padAlta = 170</code> por dedo torcido). Quedó restaurado a 110. Mitigación propuesta: validar los propios campos del panel. <span class="tag t-pendiente">Pendiente</span></div>
</div>

<!-- ================== 8. VALIDACIÓN TÉCNICA ================== -->
<div class="hoja">
<h2>6. Validación técnica de captura ≠ criterio clínico</h2>
<p>Los límites siguientes <b>no son bandas fisiológicas ni objetivos</b>: son barreras contra errores de tecleo. Su función es decir «esto no puede ser una medida real, revísalo».</p>

<h3>6.1 Tabla literal del validador de <code>index.html</code> (<code>&lt;script id="validador-entradas"&gt;</code>, tabla <code>L</code>) <span class="tag t-codigo">Código</span></h3>
<table>
  <thead><tr><th>Campo</th><th class="num">Mínimo</th><th class="num">Máximo</th><th>Unidad</th></tr></thead>
  <tbody>
    <tr><td>Presión sistólica</td><td class="num">60</td><td class="num">260</td><td>mmHg</td></tr>
    <tr><td>Presión diastólica</td><td class="num">30</td><td class="num">160</td><td>mmHg</td></tr>
    <tr><td>Pulso</td><td class="num">25</td><td class="num">220</td><td>lpm</td></tr>
    <tr><td>Peso</td><td class="num">25</td><td class="num">250</td><td>kg</td></tr>
    <tr><td>Perímetro abdominal (cintura)</td><td class="num">40</td><td class="num">200</td><td>cm</td></tr>
    <tr><td>Glucemia</td><td class="num">20</td><td class="num">800</td><td>mg/dL</td></tr>
    <tr><td>Colesterol total</td><td class="num">80</td><td class="num">500</td><td>mg/dL</td></tr>
    <tr><td>Colesterol LDL</td><td class="num">20</td><td class="num">400</td><td>mg/dL</td></tr>
  </tbody>
</table>
<table class="compacta">
  <thead><tr><th style="width:40%">Otros validadores (módulos)</th><th>Rango</th></tr></thead>
  <tbody>
    <tr><td><code>kpOrEdad</code></td><td class="num">18 – 110 años</td></tr>
    <tr><td><code>kpOrFcr</code> (frecuencia cardiaca de reserva)</td><td class="num">30 – 150 lpm</td></tr>
    <tr><td>Sesiones / picos de esfuerzo</td><td class="num">30 – 220 · 30 – 240</td></tr>
    <tr><td>METs · vatios · minutos · citas</td><td class="num">0 – 25 · 0 – 500 · 1 – 600 · 5 – 180</td></tr>
  </tbody>
</table>

<h3>6.2 Comportamiento demostrado <span class="tag t-medicion">Medición</span></h3>
<ul>
  <li>La comprobación se dispara en <code>blur</code> (<code>probar()</code>). El formulario lleva <code>novalidate</code> y los <code>min/max</code> nativos: <b>se puede teclear fuera de rango y luego salta el aviso</b>; el validador <b>advierte, no bloquea</b>.</li>
  <li>Mensaje literal emitido por la app:
    <pre>⚠️ &lt;campo&gt; = &lt;valor&gt; &lt;unidad&gt; no es fisiológicamente posible (rango &lt;mín&gt;–&lt;máx&gt;). Revísalo.</pre></li>
  <li><code>cruze()</code> avisa si <code>diastólica ≥ sistólica</code> (regla de coherencia del Diccionario).</li>
  <li><b>Prueba 5/5 (09-12):</b> con PAD 170, pulso 230, peso 260, colesterol 60 y LDL 15 avisó la app en los cinco casos. Los avisos de rango <b>los emite el núcleo, no el módulo clínico</b>. <code>CFG.validacion</code> quedó alineado a estos mismos rangos el 09-12.</li>
</ul>
<div class="callout ok"><span class="titulo">Corrección importante respecto a versiones anteriores de este documento</span>
Antes se atribuían al módulo clínico unos rangos más anchos (PAD 30–180, FC 25–250, peso 25–300, colesterol 40–600, LDL 10–400). <b>Esos valores ya no rigen</b>: los que actúan son los de la tabla 6.1 y la copia del módulo está alineada desde el 09-12.</div>
</div>

<!-- ================== 9. FÓRMULAS ================== -->
<div class="hoja">
<h2>7. Fórmulas y cálculos implementados</h2>

<h3>7.1 Verificadas en el código aportado <span class="tag t-codigo">Código</span></h3>
<div class="formula">
  <span class="fx">x̄ = (1 / n) · Σ<sub>i=1..n</sub> x<sub>i</sub></span>
  <span class="desc"><b>Media aritmética</b> de un periodo (tensión, pulso, peso, glucemia…). Sobre el conjunto de lecturas no nulas del rango de fechas elegido.</span>
</div>
<div class="formula">
  <span class="fx">P<sub>objetivo</sub> = ( n<sub>dentro</sub> / n<sub>total</sub> ) · 100</span>
  <span class="desc"><b>Porcentaje en objetivo</b> del Resumen. <code>n<sub>dentro</sub></code> = lecturas que cumplen todos los rangos de §5.2; <code>n<sub>total</sub></code> = registros válidos (los <code>null</code> no cuentan).</span>
</div>
<div class="formula">
  <span class="fx">ΔW = W<sub>actual</sub> − W<sub>referencia</sub></span>
  <span class="desc"><b>Balance de peso en ventana.</b> Aviso si <b>ΔW ≥ <code>peso7dias</code> (3 kg) en 7 días</b>. Existe además <code>peso3dias = 2 kg</code> en 3 días, presente en el código y no expuesto en la interfaz.</span>
</div>
<div class="formula">
  <span class="fx">PAS &gt; PAD</span>
  <span class="desc"><b>Regla de coherencia de pareja de presión</b>, comprobada por <code>cruze()</code>. Es una comprobación de verosimilitud de tecleo, no un diagnóstico.</span>
</div>
<div class="formula">
  <span class="fx">umbral(PAS) ∪ umbral(PAD) ∪ umbral(FC) ∪ umbral(glucemia) ∪ ΔW → semáforo</span>
  <span class="desc"><b>Regla de <code>evaluar()</code>:</b> basta que un parámetro cruce su umbral de §5.1 para marcar la lectura como aviso.</span>
</div>

<h3>7.2 NO verificadas — no atribuir a la app sin prueba <span class="tag t-pendiente">Pendiente</span></h3>
<table class="compacta">
  <thead><tr><th style="width:34%">Cálculo</th><th>Fórmula clásica (solo referencia, <b>no</b> ejecutar como si la app la hiciera)</th></tr></thead>
  <tbody>
    <tr><td>Índice de masa corporal</td><td>IMC = peso (kg) / talla² (m²) — no se ha localizado su implementación</td></tr>
    <tr><td>LDL calculado (Friedewald)</td><td>LDL = CT − HDL − TG/5 (mg/dL) — la app <b>registra LDL tecleado</b>; no se ha verificado cálculo</td></tr>
    <tr><td>Tendencia de gráfica</td><td>No verificado si es regresión, media móvil o simple línea entre puntos</td></tr>
    <tr><td>Regla «2 kg en 3 días» aplicada</td><td>El valor existe en código, pero <b>no está probado</b> que dispare aviso en la interfaz</td></tr>
  </tbody>
</table>
<p class="peq">Las cuatro filas anteriores deben resolverse leyendo <code>kardia-datos.js</code>, <code>kardia-objetivos.js</code> y el bloque de gráficas de <code>index.html</code> (Anexo B).</p>
</div>

<!-- ================== 10. BETABLOQUEO ================== -->
<div class="hoja">
<h2>8. Modo betabloqueo</h2>
<table class="compacta">
  <thead><tr><th style="width:30%">Aspecto</th><th>Implementación real</th></tr></thead>
  <tbody>
    <tr><td>Ubicación</td><td>Bloque <code>#kv-beta</code> en <code>index.html</code>; interruptor visible en «Mis datos y objetivos» <span class="tag t-medicion">Medición</span></td></tr>
    <tr><td>Efecto al activar</td><td>Escribe <b>45 – 75 lpm</b> en <code>oPulsoMin / oPulsoMax</code> (constante fija <code>ON = {min:45, max:75}</code>)</td></tr>
    <tr><td>Reversibilidad</td><td>Guarda los valores previos en <code>kvbeta_prev</code> y los restaura al desactivar</td></tr>
    <tr><td>Detección del fármaco</td><td>Expresión regular sobre el texto de medicación: bisoprolol, metoprolol, carvedilol, nebivolol, atenolol, acebutolol, esmolol, sotalol, timolol, Betaloc, Betotal</td></tr>
    <tr><td>Excluidos a propósito</td><td>Ditium, Corvasal, Isoptin, Blopress, Problocca (parecido nominal, no son betabloqueantes) <span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Modelo de datos</td><td>La capa clínica guarda un <b>booleano</b> (<code>S.betabloqueo</code>), no el principio activo ni la dosis</td></tr>
    <tr><td>Caso documentado</td><td>El paciente <b>no</b> toma betabloqueante → la casilla debe permanecer desmarcada; activarla bajaría sus umbrales de pulso sin justificación <span class="tag t-medicion">Medición</span></td></tr>
  </tbody>
</table>
<div class="callout aviso"><span class="titulo">Cómo presentarlo</span>La banda 45–75 lpm es una <b>decisión clínica concreta para un paciente betabloqueado</b>, no un criterio general. La app la ofrece como plantilla editable; el clínico valida o sustituye los números.</div>

<h2>9. Copias, exportación e importación</h2>
<table class="compacta">
  <thead><tr><th style="width:32%">Mecanismo</th><th>Qué incluye realmente</th></tr></thead>
  <tbody>
    <tr><td>Botón de copia de la app</td><td>Descarga <code>relate-kardia-AAAA-MM-DD.json</code> con <b>solo el objeto interno de <code>index.html</code></b>: perfil, objetivos, medicación, tomas, constantes, actividad, ánimo, cuidador, banners. <b>No</b> incluye <code>rk_clinica_v1</code>, <code>kardiaPlus.*</code>, <code>relate_avisos_v1</code>, <code>kvbeta*</code> ni IndexedDB <span class="tag t-medicion">Medición</span></td></tr>
    <tr><td>Panel de copias (<code>kardia-copia.js</code>)</td><td>Recorre claves por <code>PREFIJOS</code>, que incluye <code>'rk_'</code> desde el 09-12 → su copia sí transporta la config clínica. <code>kvbeta / kvbeta_prev</code> quedan fuera <span class="tag t-pendiente">Pendiente de confirmar en un .json real</span></td></tr>
    <tr><td>Importar</td><td>Normaliza y <b>REEMPLAZA el expediente: no fusiona</b>. Importar una copia antigua borra lo posterior <span class="tag t-codigo">Código</span></td></tr>
    <tr><td>Informe cifrado</td><td>Vía alternativa legible por un humano (§12.3)</td></tr>
    <tr><td>CSV</td><td><code>csv()</code> del módulo clínico: tabla de registros para hoja de cálculo</td></tr>
  </tbody>
</table>
<div class="callout">Si el módulo <code>kardia-copia.js</code> no está en la lista <code>FICHEROS</code> de <code>sw.js</code>, puede no cargarse sin conexión. Pendiente de confirmar si <code>index.html</code> lo incluye. <span class="tag t-pendiente">Pendiente</span></div>
</div>

<!-- ================== 11. BORRADO + OFFLINE ================== -->
<div class="hoja">
<h2>10. Borrado de datos</h2>
<h3>10.1 «Borrar TODO» <span class="tag t-codigo">Código</span></h3>
<ul>
  <li>Selecciona claves propias con la expresión regular:
    <pre>CLAVES_PROPIAS = /^(relate_|rk_|kco_|kardiaPlus|kvbeta|setItem$)/</pre></li>
  <li><b>Dos confirmaciones sucesivas</b> antes de actuar.</li>
  <li>Después vuelve a guardar el objeto <code>BASE</code> en <code>relate_kardia_v2</code> (estado inicial).</li>
  <li><b>No es <code>localStorage.clear()</code>:</b> cualquier clave ajena a esos prefijos sobrevive.</li>
</ul>
<h3>10.2 Riesgo crítico documentado <span class="tag t-medicion">Medición</span></h3>
<div class="callout peligro">
  <span class="titulo">Los datos borrados pueden reaparecer</span>
  Tras borrar sin recargar, el estado clínico puede seguir vivo <b>en memoria</b> (el módulo mantiene su <i>hook</i> de guardado) y volver a escribirse en el siguiente guardado.
  <br><b>Procedimiento obligatorio:</b> borrar → <b>recargar la página</b> (Ctrl + Mayús + R) → verificar que el historial está vacío.
</div>
<h3>10.3 Panel «🔒 Privacidad y datos»</h3>
<p>Botones observados: <b>Volver a comprobar</b>, <b>Exportar mis datos</b>, <b>Borrar el registro</b>, <b>Borrar TODO</b>. Inventario mostrado: 7 datos / 24,5 KB; sin IndexedDB.
<b>El alcance exacto de «Borrar el registro» no está verificado</b> (qué claves toca y cuáles respeta). <span class="tag t-pendiente">Pendiente</span></p>

<h2>11. Funcionamiento offline (service worker)</h2>
<table class="compacta">
  <thead><tr><th style="width:30%">Parámetro</th><th>Valor real</th></tr></thead>
  <tbody>
    <tr><td>Versión de caché</td><td><code>VERSION = 'kardia-v11'</code> (la cabecera advierte que «SW v4» no es el número de caché)</td></tr>
    <tr><td>Precache (9 recursos)</td><td><code>./</code> · <code>./index.html</code> · <code>./manifest.webmanifest</code> · <code>kardia-plus.js</code> · <code>kardia-clinica.js</code> · 4 iconos</td></tr>
    <tr><td>Navegación</td><td><b>Red primero</b>; si falla, caché y <code>index.html</code> como respaldo</td></tr>
    <tr><td>Recursos estáticos</td><td><b>Caché primero</b> con <code>ignoreSearch:true</code>; si no está, se descarga y se guarda solo con respuesta <code>200</code> y tipo <code>basic</code></td></tr>
    <tr><td>Ámbito</td><td>Solo peticiones <code>GET</code> del mismo origen; se excluyen rutas <code>/api/</code> y demás dominios</td></tr>
    <tr><td>Activación</td><td>Elimina todas las cachés antiguas y reclama los clientes</td></tr>
    <tr><td>Instalación</td><td>Cachea cada recurso por separado e <b>ignora los fallos individuales</b></td></tr>
  </tbody>
</table>
<h3>11.1 Consecuencias prácticas</h3>
<ol>
  <li><b>La primera visita exige Internet.</b> Sin ella, el service worker no existe.</li>
  <li>Un módulo <b>no precacheado</b> solo funciona sin conexión si ya se cargó antes con conexión.</li>
  <li>La caché conserva <b>el programa</b>: los datos clínicos viven aparte, en <code>localStorage</code>. Borrar la caché no borra el expediente; borrar los datos de navegación del navegador, sí.</li>
  <li><b>Regla de publicación:</b> cada despliegue exige subir <code>VERSION</code> (+1). Sin ese cambio, los estáticos cache-first sirven la versión vieja.</li>
  <li>Verificación offline real: en consola, <code>await caches.keys()</code> → <code>['kardia-v11']</code>; el fetch de <code>kardia-clinica.js</code> sale de caché. <span class="tag t-medicion">Medición</span></li>
</ol>
</div>

<!-- ================== 12. SEGURIDAD ================== -->
<div class="hoja">
<h2>12. Seguridad y privacidad</h2>

<h3>12.1 Confidencialidad del repositorio</h3>
<p>Los datos se guardan <b>sin cifrar</b> en <code>localStorage</code>. Cualquier persona con acceso físico al navegador puede leerlos desde la consola. <span class="tag t-codigo">Código</span></p>

<h3>12.2 PIN de 4 cifras</h3>
<div class="callout aviso">
  <span class="titulo">No es cifrado</span>
  El PIN se comprueba con un <b>hash aritmético en JavaScript</b>. Es una barrera frente a miradas casuales y a un uso doméstico compartido; <b>no protege criptográficamente</b> frente a alguien con conocimientos técnicos ni frente a la extracción directa del almacenamiento. No debe presentarse como medida de seguridad sanitaria.
</div>

<h3>12.3 Informe clínico cifrado (<code>kardia-informe.js</code>)</h3>
<ul>
  <li>Genera un fichero <code>.html</code> <b>cifrado con AES-GCM</b>, protegido por contraseña, con derivación de clave de <b>210.000 iteraciones</b>.</li>
  <li><b>No modifica</b> los datos del expediente: solo los copia a un informe.</li>
  <li>Omite las rutas <code>idb:</code> (IndexedDB) en la exportación.</li>
  <li class="peq">Datos obtenidos por inspección del módulo; <b>releer antes de citarlos como garantía</b> en la validación. <span class="tag t-pendiente">Pendiente</span></li>
</ul>

<h3>12.4 Dictado por voz (<code>kardia-voz.js</code>)</h3>
<ul>
  <li>Usa <code>webkitSpeechRecognition</code>. Botón flotante «Dictar» verificado. <span class="tag t-medicion">Medición</span></li>
  <li><b>Sustituye</b> el contenido del campo activo (<code>activeEl.value = transcript</code>), <b>no lo añade</b>: si se dicta sobre un campo ya escrito, lo pierde.</li>
  <li>En Chrome el reconocimiento puede <b>enviar el audio a los servidores de Google</b>. Recomendación: no dictar datos de terceros ni información sensible en dispositivos compartidos.</li>
</ul>

<h3>12.5 Tráfico externo real de la aplicación <span class="tag t-codigo">Código</span></h3>
<table class="compacta">
  <thead><tr><th style="width:34%">Destino</th><th>Qué viaja</th><th style="width:22%">Cuándo</th></tr></thead>
  <tbody>
    <tr><td>GitHub Pages</td><td>Petición del propio código (HTML/JS/CSS/iconos). <b>Ningún dato clínico</b></td><td>Carga de la app</td></tr>
    <tr><td><code>api.qrserver.com</code></td><td>La URL codificada en el QR de portada/contraportada</td><td>Al generar los QR</td></tr>
    <tr><td>Servicio de voz de Chrome/Google</td><td>Audio del micrófono durante el dictado</td><td>Solo dictando</td></tr>
    <tr><td>Canal telemático clínico</td><td><b>Desactivado por defecto</b> (<code>CONFIG.validado:false</code>)</td><td>Nunca en la versión actual</td></tr>
  </tbody>
</table>
<div class="callout aviso"><span class="titulo">QR con dependencia de red</span>Al generarse vía <code>api.qrserver.com</code>, el QR necesita Internet en ese momento. Mantener la <b>URL escrita en texto</b> como respaldo en la portada y contraportada.</div>

<h3>12.6 Botón SOS / ubicación</h3>
<p>Se ha descrito la posibilidad de compartir coordenadas con mapa (OpenStreetMap), pero <b>no se ha localizado el código del botón SOS</b>. Mientras no se lea, <b>prohibido</b> documentar su comportamiento paso a paso ni afirmar qué envía, a quién y por qué canal. <span class="tag t-pendiente">Pendiente</span></p>

<h2>13. Avisos y recordatorios (<code>kardia-avisos.js</code> v1.2)</h2>
<ul>
  <li><b>Apagados por defecto.</b> No emiten notificaciones sin activación explícita del usuario.</li>
  <li>Tres modos de funcionamiento: <b>app abierta</b> · <b>service worker</b> · <b>servidor propio</b>.</li>
  <li>Lee el expediente de <code>relate_kardia_v2</code> para calcular pendientes.</li>
  <li>Independiente de los avisos de rango al escribir, que emite el núcleo (§6.2).</li>
</ul>
</div>

<!-- ================== 13. BITÁCORA + LIMITACIONES ================== -->
<div class="hoja">
<h2>14. Bitácora de hallazgos técnicos</h2>
<table class="compacta">
  <thead><tr><th style="width:9%">Ref.</th><th style="width:46%">Hallazgo</th><th>Estado</th></tr></thead>
  <tbody>
    <tr><td>D1</td><td>El Resumen leía claves que no eran registros → conteos falsos. Fix v1.2.3: filtro <code>relate_kardia_v2_.+</code>, función <code>esClaveDeDatos()</code>, canarios rojo/ámbar y bloque «Transparencia: qué datos se han leído»</td><td>✅ Verificado 10-12</td></tr>
    <tr><td>D21</td><td>Regresión introducida por el propio D1 (grupo opcional del regex que casaba con la clave maestra)</td><td>✅ Corregida</td></tr>
    <tr><td>D22</td><td>Posible contaminación del conteo por <code>kardiaPlus.auditoria</code></td><td>⏳ Pendiente de dígito</td></tr>
    <tr><td>D3</td><td>El interruptor de betabloqueo muestra el cuadro de banda de pulso</td><td>✅ Verificado</td></tr>
    <tr><td>—</td><td>Contraste en modo noche: los inputs del panel heredaban fondo <code>#1e2b33</code> (no existía en el módulo) → texto negro sobre azul noche. Fix: <code>color-scheme:light</code> + fondo blanco en inputs y checkboxes (v1.2.1)</td><td>✅ Publicado</td></tr>
    <tr><td>—</td><td><code>padAlta</code> quedó en 170 por tecleo erróneo en el panel</td><td>✅ Restaurado a 110</td></tr>
    <tr><td>—</td><td>El diccionario estaba duplicado (hardcodeado en el módulo) con cifras divergentes respecto a <code>DICCIONARIO.md</code></td><td>✅ Corregido 09-12; <code>DICCIONARIO.md</code> = fuente de autoridad</td></tr>
    <tr><td>—</td><td>Borrado sin recarga «resucita» los datos</td><td>📄 Documentado (§10.2)</td></tr>
    <tr><td>—</td><td>Cabecera de <code>kardia-clinica.js</code> citaba un nombre de caché inexistente</td><td>✅ Comentario corregido</td></tr>
    <tr><td>—</td><td>Botón de copia ≠ exportación de módulos (origen de la confusión «no aparece»)</td><td>✅ Explicado (§9)</td></tr>
    <tr><td>—</td><td>Ceros históricos en <code>constantes</code> falseando medias y gráficas</td><td>✅ Limpiado 08-12, con respaldos manuales <code>_bak2/_bak3</code></td></tr>
  </tbody>
</table>

<h2>15. Limitaciones declarables</h2>
<ol>
  <li>No valida la exactitud del dato introducido ni del dispositivo de medida empleado.</li>
  <li>No hay historial de versiones de datos: la importación es <b>destructiva</b>.</li>
  <li>Ausencia de cifrado en el repositorio principal; el PIN no es una medida criptográfica.</li>
  <li>Dependencia total del navegador: limpiar los datos de navegación borra el expediente si no existe copia.</li>
  <li>Los umbrales por defecto proceden de decisión del desarrollador sobre guías generales: <b>la responsabilidad de los objetivos es del profesional</b>.</li>
  <li>La capa clínica es aditiva e inyectada en DOM ajeno: los cambios de interfaz del núcleo pueden descolgarla (patrón <code>vigilar()</code> como mitigación).</li>
  <li>Sin trazabilidad de auditoría del dato: no queda registro de quién modificó una constante ni cuándo.</li>
</ol>
</div>

<!-- ================== 14. FUENTES ================== -->
<div class="hoja">
<h2>16. Fuentes</h2>
<p>Este apartado declara <b>de dónde sale cada cifra, cálculo, fórmula y criterio</b> del manual. Se ordena por jerarquía de evidencia.</p>

<h3>16.1 Fuente primaria (verificable, obligatoria)</h3>
<table class="compacta">
  <thead><tr><th style="width:6%">#</th><th style="width:36%">Fuente</th><th>Qué aporta a este documento</th></tr></thead>
  <tbody>
    <tr><td>1</td><td><b>Código fuente publicado</b> del repositorio <span class="mono">miguel-angel-layunta-lopez/re-late-kardia</span> (rama <code>main</code>, ≈134 commits, AGPL-3.0)</td><td><b>Origen de todas las cifras de §5 a §13.</b> En concreto: <code>index.html</code> (script <code>validador-entradas</code> y tabla <code>L</code>, <code>estadoObjetivo()</code>, <code>pintarLecturaOrientativa()</code>, bloque <code>#kv-beta</code>, <code>CLAVES_PROPIAS</code>); <code>kardia-clinica.js</code> v1.2.3 (<code>CFG.umbrales</code>, <code>CFG.validacion</code>, <code>evaluar()</code>, 8 pestañas); <code>sw.js</code> (<code>VERSION</code>, <code>FICHEROS</code>, estrategias de red/caché); <code>kardia-copia.js</code> (<code>PREFIJOS</code>); <code>kardia-informe.js</code>; <code>kardia-voz.js</code>; <code>kardia-avisos.js</code>; <code>kardia-plus.js</code> (<code>CONFIG.validado</code>)</td></tr>
    <tr><td>2</td><td><b><code>DICCIONARIO.md</code></b> del repositorio</td><td>Fuente de autoridad del diccionario de campos, unidades y reglas de coherencia (incluida <code>PAS &gt; PAD</code>). La tabla del panel clínico era copia desfasada y fue corregida contra él el 09-12</td></tr>
    <tr><td>3</td><td><b>Mediciones documentadas</b> sobre la app publicada (08-12 a 10-12-2026): prueba de límites 5/5, semáforo con lectura 130/79, casillas de la pestaña Umbrales, comportamiento del borrado, verificación de caché con <code>caches.keys()</code>, inventario del panel Privacidad (7 datos / 24,5 KB)</td><td>Comportamiento observable citado como <span class="tag t-medicion">Medición</span></td></tr>
    <tr><td>4</td><td><b>Acuerdo clínico del caso</b> (cardiólogo tratante, 08-12-2026)</td><td>Objetivos personales 100–130 / 70–85 / 70–110 / LDL ≤ 52; medicación Adiro 100 mg; banda de betabloqueo 45–75 lpm. <b>Dato del caso, no recomendación</b></td></tr>
  </tbody>
</table>

<h3>16.2 Referencias clínicas externas (contexto de los umbrales)</h3>
<p class="peq">El profesional validador debe comprobar la <b>edición vigente</b> de cada guía; este manual no sustituye esa comprobación.</p>
<table class="compacta">
  <thead><tr><th style="width:6%">#</th><th style="width:40%">Referencia</th><th>Cifra del manual que respalda</th></tr></thead>
  <tbody>
    <tr><td>5</td><td>American Diabetes Association, <i>Standards of Care in Diabetes</i> (2025): clasificación de hipoglucemia — <b>nivel 1 &lt; 70 mg/dL</b>, nivel 2 &lt; 54 mg/dL; tratamiento con 15–20 g de glucosa y regla 15/15</td><td><code>glucBaja = 70 mg/dL</code> (§5.1) <span class="tag t-marco">Marco</span></td></tr>
    <tr><td>6</td><td>Asociación Americana de Diabetes (edición en español): «el nivel bajo de glucosa en sangre es por debajo de 70 mg/dL; regla 15/15» — <span class="mono">diabetes.org/es/vivir-con-diabetes/hipoglucemia-niveles-bajos-de-glucosa-en-sangre</span></td><td>Confirmación del umbral 70 mg/dL</td></tr>
    <tr><td>7</td><td>Federación Española de Diabetes (FEDE): «una hipoglucemia es un descenso de la glucosa por debajo de 70 mg/dL» (12-2025) — <span class="mono">fedesp.es/portal/blog</span></td><td>Confirmación en contexto español</td></tr>
    <tr><td>8</td><td>Guías ESC/ESH de práctica clínica para la hipertensión arterial (2018 y actualización 2024): clasificación de PA y umbral de control en <b>automedición domiciliaria</b></td><td><code>pasControl/padControl = 135/85</code> (§5.1); tabla orientativa de categorías <span class="tag t-pendiente">Confirmar edición citada</span></td></tr>
    <tr><td>9</td><td>ACC/AHA 2017 (y ESC/ESH) — definición de <b>crisis hipertensiva</b> en torno a ≥ 180 y/o ≥ 110–120 mmHg</td><td><code>pasAlta = 180</code>, <code>padAlta = 110</code> (§5.1)</td></tr>
    <tr><td>10</td><td>Guías europeas de insuficiencia cardiaca y.material de educación de autocontrol (ESC / AHA): vigilancia de retención hídrica por ganancia ponderal</td><td><code>peso7dias = 3 kg</code> y <code>peso3dias = 2 kg</code> (§5.1, §7.1). <b>La regla exacta varía entre guías</b>: citar versión al validar <span class="tag t-pendiente">Pendiente</span></td></tr>
    <tr><td>11</td><td>Fisiología clínica estándar: bradicardia &lt; 60 lpm (con relevancia habitual &lt; 50) y taquicardia &gt; 100 lpm en reposo</td><td>Marco de <code>fcBaja = 45</code> / <code>fcAlta = 120</code>, que son umbrales de trabajo, no definiciones diagnósticas</td></tr>
    <tr><td>12</td><td>Guías ESC/EAS de manejo de las dislipidemias: objetivo de LDL en muy alto riesgo (&lt; 55 mg/dL y reducción ≥ 50 %)</td><td>Contexto del objetivo personal LDL ≤ 52 (§5.2). <b>Lo fija el cardiólogo</b> <span class="tag t-pendiente">Citar edición exacta</span></td></tr>
    <tr><td>13</td><td>Reglamento (UE) 2017/745 (MDR) y documentos de la AEMPS sobre software y productos sanitarios</td><td>§2.2: la app no se presenta como producto sanitario</td></tr>
    <tr><td>14</td><td>Reglamento (UE) 2016/679 (RGPD) y guía de evaluación de impacto (EIPD)</td><td>§2.3 y condición de activación del canal de <code>kardia-plus.js</code></td></tr>
  </tbody>
</table>

<h3>16.3 Regla de citación aplicable a este manual y a la presentación</h3>
<ol>
  <li>Toda cifra del documento es atribuible a una fila de §16.1 (código, diccionario o medición) o de §16.2 (guía).</li>
  <li><b>Ningún dato personal del caso</b> (Adiro, LDL 52, objetivos, pulso 70–110, banda 45–75) puede presentarse como recomendación general: es acuerdo cardiólogo-paciente, fuente §16.1-4.</li>
  <li>Los valores marcados <span class="tag t-pendiente">Pendiente</span> no se citan como hechos hasta cerrar el Anexo B.</li>
  <li>En diapositivas, la atribución mínima es: <i>«Valores por defecto del programa (código publicado) · objetivos fijados por el cardiólogo · contexto de guías ESC/ADA»</i>.</li>
</ol>
</div>

<!-- ================== 15. VALIDACIÓN SANITARIA ================== -->
<div class="hoja">
<h2>17. Documentación para la validación sanitaria</h2>

<h3>17.1 Paquete que se entrega al profesional</h3>
<ol>
  <li>Este <b>Manual Técnico-Sanitario</b> (§1–§16).</li>
  <li><b>Manual de Usuario</b> (capítulos 1–20), para comprobar que lo que se promete al paciente coincide con lo que hace el programa.</li>
  <li><code>DICCIONARIO.md</code> y la tabla orientativa de la app impresos (fuente de autoridad de campos y unidades).</li>
  <li><b>Anexo A</b> de este documento: hoja de objetivos acordados, imprimible y firmable.</li>
  <li>Copia de un <code>.json</code> de exportación de ejemplo y un informe cifrado de ejemplo.</li>
  <li>Checklist §17.2 y registro de pruebas §17.3 cumplimentados.</li>
</ol>

<h3>17.2 Checklist de contenido clínico a validar</h3>
<p class="peq">El clínico marca, corrige y firma. Cada fila indica el valor por defecto del programa y deja hueco para la decisión profesional.</p>
<table class="compacta">
  <thead><tr><th style="width:5%">#</th><th style="width:26%">Elemento</th><th style="width:16%">Valor en el programa</th><th>Decisión del profesional</th><th style="width:8%">✔</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Aviso de sistólica alta</td><td class="num">180 mmHg</td><td>☐ Acepto ☐ Modifico a <span class="linea-corta"></span></td><td><span class="caja-check"></span></td></tr>
    <tr><td>2</td><td>Aviso de sistólica baja</td><td class="num">90 mmHg</td><td>☐ Acepto ☐ Modifico a <span class="linea-corta"></span></td><td><span class="caja-check"></span></td></tr>
    <tr><td>3</td><td>Aviso de diastólica alta</td><td class="num">110 mmHg</td><td>☐ Acepto ☐ Modifico a <span class="linea-corta"></span></td><td><span class="caja-check"></span></td></tr>
    <tr><td>4</td><td>Avisos de pulso (alto / bajo)</td><td class="num">120 / 45 lpm</td><td>☐ Acepto ☐ Modifico a <span class="linea-corta"></span></td><td><span class="caja-check"></span></td></tr>
    <tr><td>5</td><td>Aviso de hipoglucemia</td><td class="num">70 mg/dL</td><td>☐ Acepto ☐ Modifico a <span class="linea-corta"></span></td><td><span class="caja-check"></span></td></tr>
    <tr><td>6</td><td>Ganancia ponderal</td><td class="num">3 kg/7 d (2 kg/3 d oculto)</td><td>☐ Acepto ☐ Modifico ☐ Activar la regla de 3 días</td><td><span class="caja-check"></span></td></tr>
    <tr><td>7</td><td>Referencia de control domiciliaria</td><td class="num">135 / 85 mmHg</td><td>☐ Alinear con objetivo personal (130) ☐ Mantener</td><td><span class="caja-check"></span></td></tr>
    <tr><td>8</td><td>Objetivos personales</td><td class="num">100–130 / 70–85 / 70–110 / LDL ≤ 52</td><td>☐ Confirmar ☐ Corregir · <b>revisar pulso mínimo 90 (dudoso)</b></td><td><span class="caja-check"></span></td></tr>
    <tr><td>9</td><td>Banda de betabloqueo</td><td class="num">45–75 lpm</td><td>☐ Procedente ☐ No procede (paciente sin betabloqueante) ☐ Otro rango</td><td><span class="caja-check"></span></td></tr>
    <tr><td>10</td><td><b>Instrucciones de urgencia</b></td><td class="num">— campo vacío —</td><td>☐ <b>Redactar texto de actuación</b> (qué hacer y a quién llamar ante aviso rojo)</td><td><span class="caja-check"></span></td></tr>
    <tr><td>11</td><td>Protocolo de medición (pestaña)</td><td class="num">—</td><td>☐ Validar postura, reposo, brazo, manguito, nº de tomas</td><td><span class="caja-check"></span></td></tr>
    <tr><td>12</td><td>Tabla orientativa de categorías de PA</td><td class="num">Hardcodeada</td><td>☐ Validar literal contra guía vigente</td><td><span class="caja-check"></span></td></tr>
    <tr><td>13</td><td>Umbral de aviso de LDL</td><td class="num">usa <code>oLdlMax</code></td><td>☐ Confirmar coherencia con objetivo personal</td><td><span class="caja-check"></span></td></tr>
    <tr><td>14</td><td>Registro de no tomas y motivos</td><td class="num">—</td><td>☐ ¿Es clínicamente útil? ☐ Añadir motivo «efecto adverso»</td><td><span class="caja-check"></span></td></tr>
    <tr><td>15</td><td>Estado de ánimo y actividad</td><td class="num">registro libre</td><td>☐ ¿Se incorpora al informe clínico?</td><td><span class="caja-check"></span></td></tr>
  </tbody>
</table>

<h3>17.3 Casos de prueba (ejecutados y reproducibles)</h3>
<table class="compacta">
  <thead><tr><th style="width:6%">Test</th><th style="width:24%">Procedimiento</th><th style="width:30%">Resultado esperado</th><th style="width:12%">Estado</th><th>Obs. del clínico</th></tr></thead>
  <tbody>
    <tr><td>T1</td><td>Guardar 130/79 con objetivos 100–130 / 70–85</td><td>VERDE (límite inclusivo)</td><td>✅</td><td></td></tr>
    <tr><td>T2</td><td>Lectura por encima de <code>pasAlta</code></td><td>Aviso rojo</td><td>✅</td><td></td></tr>
    <tr><td>T3</td><td>Teclear PAD 170, pulso 230, peso 260, colesterol 60, LDL 15</td><td>5 avisos de rango; <b>permite guardar</b> (advierte, no bloquea)</td><td>✅ 5/5</td><td></td></tr>
    <tr><td>T4</td><td>Introducir PAD ≥ PAS</td><td>Aviso de coherencia <code>cruze()</code></td><td>✅</td><td></td></tr>
    <tr><td>T5</td><td>Cambiar umbrales y pulsar «Volver a valores por defecto»</td><td>Restaura 180 / 90 / 110 / 120 / 45 / 70 / 3</td><td>✅</td><td></td></tr>
    <tr><td>T6</td><td>Exportar y abrir el <code>.json</code></td><td>Expediente legible; sin claves de módulos</td><td>✅</td><td></td></tr>
    <tr><td>T7</td><td>Borrar TODO → recargar → verificar</td><td>Vacío persistente tras la recarga</td><td>✅</td><td></td></tr>
    <tr><td>T8</td><td>Modo avión tras una visita online</td><td>App y panel «⚕️ Clínica» abren</td><td>✅</td><td></td></tr>
    <tr><td>T9</td><td>Marcar betabloqueo y desmarcar</td><td>Escribe 45–75 y restaura <code>kvbeta_prev</code></td><td>✅</td><td></td></tr>
    <tr><td>T10</td><td>Generar informe cifrado con contraseña</td><td><code>.html</code> ilegible sin la clave</td><td>⏳</td><td></td></tr>
    <tr><td>T11</td><td>Dictar sobre un campo con texto</td><td>Comprobar que <b>sustituye</b> (posible pérdida de texto)</td><td>⏳</td><td></td></tr>
    <tr><td>T12</td><td>Importar una copia antigua</td><td>Reemplazo total: advertir al usuario antes</td><td>⏳</td><td></td></tr>
  </tbody>
</table>
</div>

<!-- ================== 16. ACTA ================== -->
<div class="hoja">
<h3>17.4 Acta de validación clínica (modelo)</h3>
<div class="acta" style="border:1.5px solid var(--tinta2); border-radius:6px; padding:14px 16px">
  <p class="fuerte">ACTA DE VALIDACIÓN CLÍNICA — Re-Late Kardia</p>
  <p class="peq">Versiones objeto de validación: aplicación v______ · capa clínica <code>kardia-clinica.js v1.2.3</code> (contenido clínico fechado 2026-12-07) · service worker <code>kardia-v11</code> · repositorio commit ______</p>
  <p>D./D.ª <span class="linea-firma"></span>, con número de colegiado <span class="linea-corta"></span>, especialidad <span class="linea-corta"></span>, del centro <span class="linea-firma"></span></p>
  <p>ha revisado de los apartados <b>§5, §6, §7, §8, §16 y §17</b> del Manual Técnico-Sanitario, y declara:</p>
  <ol>
    <li>Que los <b>umbrales por defecto</b> del programa son, para el paciente descrito: <span class="linea-firma"></span></li>
    <li>Que los <b>objetivos personales</b> acordados son los del Anexo A, con fecha <span class="linea-corta"></span> / <span class="linea-corta"></span> / 20<span class="linea-corta"></span>.</li>
    <li>Que las <b>instrucciones de actuación ante aviso</b> quedan redactadas así: <span class="linea-firma"></span> <span class="linea-firma"></span></li>
    <li>Modificaciones exigidas antes del uso: <span class="linea-firma"></span> <span class="linea-firma"></span></li>
  </ol>
  <p><b>Autorización.</b> La aplicación queda autorizada <b>como herramienta de registro y autocontrol del caso descrito</b>, sin valor diagnóstico ni terapéutico autónomo. El usuario debe consultar a su servicio sanitario ante cualquier aviso y llamar al <b>112</b> ante síntomas de alarma.</p>
  <p style="margin-top:16px">
    En <span class="linea-firma"></span>, a <span class="linea-corta"></span> de <span class="linea-corta"></span> de 20<span class="linea-corta"></span>.
  </p>
  <table class="compacta" style="margin-top:10px">
    <thead><tr><th style="width:50%">Firma del profesional validador</th><th>Firma del responsable técnico</th></tr></thead>
    <tbody><tr><td style="height:34mm"></td><td style="height:34mm"></td></tr></tbody>
  </table>
</div>

<h3>17.5 Avisos obligatorios de cara a la presentación</h3>
<div class="sello">NO ES UN DISPOSITIVO MÉDICO · NO DIAGNOSTICA · NO SUSTITUYE LA CONSULTA</div>
<ul>
  <li>«Umbrales configurables: los valores por defecto son orientativos; los objetivos los fija el cardiólogo.»</li>
  <li>«Los datos se guardan solo en este dispositivo y sin cifrar: proteja el equipo y las copias.»</li>
  <li>«Tras borrar datos, recargue la página para confirmar el borrado.»</li>
  <li>«El dictado por voz puede enviar audio al servicio de reconocimiento del navegador.»</li>
  <li>«Importar una copia reemplaza el expediente actual: no fusiona.»</li>
  <li>«Ante un aviso rojo, contacte con su servicio sanitario; si hay síntomas de alarma, llame al 112.»</li>
</ul>
</div>

<!-- ================== 17. ANEXO A ================== -->
<div class="hoja">
<h2>Anexo A. Hoja de objetivos acordados (imprimible y firmable)</h2>
<div class="hoja-objetivos" style="border:1.5px solid var(--marca); border-radius:6px; padding:14px 16px">
  <p class="fuerte" style="font-size:12pt; color:var(--marca)">Objetivos clínicos acordados — Re-Late Kardia</p>
  <table class="compacta">
    <tbody>
      <tr><th style="width:34%">Titular del expediente</th><td><span class="linea-firma"></span></td></tr>
      <tr><th>Edad · talla</th><td><span class="linea-corta"></span> años · <span class="linea-corta"></span> cm</td></tr>
      <tr><th>Médico responsable</th><td><span class="linea-firma"></span></td></tr>
      <tr><th>Fecha de la acordación</th><td><span class="linea-corta"></span> / <span class="linea-corta"></span> / 20<span class="linea-corta"></span></td></tr>
      <tr><th>Próxima revisión prevista</th><td><span class="linea-corta"></span> / <span class="linea-corta"></span> / 20<span class="linea-corta"></span></td></tr>
    </tbody>
  </table>
  <table class="compacta">
    <thead><tr><th>Parámetro</th><th class="num">Mínimo</th><th class="num">Máximo</th><th>Unidad</th><th>Nota del médico</th></tr></thead>
    <tbody>
      <tr><td>Presión sistólica</td><td class="num">100</td><td class="num">130</td><td>mmHg</td><td></td></tr>
      <tr><td>Presión diastólica</td><td class="num">70</td><td class="num">85</td><td>mmHg</td><td></td></tr>
      <tr><td>Frecuencia cardiaca</td><td class="num">70</td><td class="num">110</td><td>lpm</td><td></td></tr>
      <tr><td>Glucemia en ayunas</td><td class="num">—</td><td class="num">—</td><td>mg/dL</td><td></td></tr>
      <tr><td>Colesterol LDL</td><td class="num">—</td><td class="num">52</td><td>mg/dL</td><td></td></tr>
      <tr><td>Peso (variación semanal)</td><td class="num">—</td><td class="num">3</td><td>kg / 7 días</td><td></td></tr>
      <tr><td>Perímetro abdominal</td><td class="num">—</td><td class="num">—</td><td>cm</td><td></td></tr>
      <tr><td>Ejercicio aeróbico</td><td class="num">—</td><td class="num">—</td><td>min/sem</td><td></td></tr>
    </tbody>
  </table>
  <p class="peq"><b>Cómo introducirlos en la app:</b> sección <i>Ajustes → «Objetivos acordados con mi cardiólogo»</i> (o «Mis datos y objetivos»). La app usará esos valores para el badge «Dentro/Fuera de objetivos» y para el aviso ámbar de LDL.</p>
  <div class="callout aviso" style="margin-bottom:6px"><span class="titulo">Ante un aviso</span>
    Instrucciones concretas del médico: <span class="linea-firma"></span> <span class="linea-firma"></span> · Teléfono de contacto: <span class="linea-corta"></span> · Emergencias: <b>112</b>
  </div>
  <p style="margin-top:14px">Firma del médico <span class="linea-firma"></span> &nbsp;&nbsp; F.A. del paciente <span class="linea-firma"></span></p>
</div>

<h2>Anexo B. Pendientes de verificación (bloquean la versión definitiva)</h2>
<table class="compacta">
  <thead><tr><th style="width:6%">#</th><th style="width:40%">Qué falta comprobar</th><th>Cómo se cierra</th></tr></thead>
  <tbody>
    <tr><td>B1</td><td>Dígito exacto de la etiqueta de versión en el pie de <code>index.html</code> (v3.3.0 / v3.3.1)</td><td>Leer el pie en la app publicada</td></tr>
    <tr><td>B2</td><td>Texto literal completo de la tabla <code>ORIENTATIVAS</code> (categorías de PA)</td><td>Buscar <code>ORIENTATIVAS</code> en <code>index.html</code> y transcribir la tabla entera</td></tr>
    <tr><td>B3</td><td>Alcance exacto del botón «Borrar el registro»</td><td>Leer <code>kardia-privacidad.js</code> (manejador de ese botón)</td></tr>
    <tr><td>B4</td><td>Código del botón SOS y qué comparte realmente</td><td>Localizar el handler en <code>index.html</code> o módulos</td></tr>
    <tr><td>B5</td><td>Si existe generación <b>automática</b> de respaldos <code>_bak</code></td><td>Buscar <code>_bak</code> en todos los <code>.js</code></td></tr>
    <tr><td>B6</td><td>Que <code>rk_clinica_v1</code> viaje en la copia de <code>kardia-copia.js</code></td><td>Abrir el <code>.json</code> generado y buscar la clave</td></tr>
    <tr><td>B7</td><td>Que <code>kardia-copia.js</code> se cargue (está fuera de <code>FICHEROS</code> de <code>sw.js</code>)</td><td>Captura de «Mis datos y objetivos» o listar los <code>&lt;script&gt;</code></td></tr>
    <tr><td>B8</td><td>Parámetros de <code>kardia-informe.js</code> (AES-GCM, 210.000 iteraciones, omisión de <code>idb:</code>)</td><td>Releer el módulo antes de citarlos como garantía</td></tr>
    <tr><td>B9</td><td>Si la app calcula IMC o LDL (Friedewald) y cómo calcula la tendencia de las gráficas</td><td>Leer <code>kardia-datos.js</code> / <code>kardia-objetivos.js</code> y el bloque de gráficas</td></tr>
    <tr><td>B10</td><td>Si <code>peso3dias</code> (2 kg / 3 días) dispara algún aviso visible</td><td>Prueba funcional con dos pesas separadas 4 días</td></tr>
    <tr><td>B11</td><td>Ediciones exactas de las guías ESC/ESH, AHA y ESC/EAS citadas en §16.2</td><td>Comprobación por el profesional validador</td></tr>
    <tr><td>B12</td><td>Nombres exactos de los 11 módulos del repositorio</td><td>Listado de ficheros en GitHub</td></tr>
    <tr><td>B13</td><td>Fecha de la última revisión clínica del contenido del panel</td><td>Confirmación del cardiólogo (el campo <code>revisado</code> dice 2026-12-07)</td></tr>
  </tbody>
</table>
<div class="callout peligro"><span class="titulo">Criterio editorial</span>Mientras un punto esté en el Anexo B, el cuerpo del manual lo marca <span class="tag t-pendiente">Pendiente</span> y <b>no se usa en la presentación</b>. Es preferible mostrar un hueco declarado que una cifra inventada.</div>
<p class="peq" style="margin-top:14px">Documento generado a partir del código publicado y de las mediciones realizadas sobre la app en directo entre el 08-12 y el 10-12-2026. Autor: Miguel Ángel Layunta López · Licencia AGPL-3.0.</p>
</div>

</body>
</html>