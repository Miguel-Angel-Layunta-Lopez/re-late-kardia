/* KARDIA · OBJETIVOS DE ESTILO DE VIDA Y REHABILITACIÓN · v1.1
   SPDX-License-Identifier: AGPL-3.0-or-later
   © 2026 Miguel Ángel Layunta López
   Archivo independiente. Lee los textarea de Ajustes y no toca nada más. */
(function (w, d) {
  'use strict';
  var K = 'kardiaPlus.objetivos';

  function get() { try { return JSON.parse(w.localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function set(o) {
    try { w.localStorage.setItem(K, JSON.stringify(o)); return true; }
    catch (e) { if (w.avisar) w.avisar('No se pudo guardar: almacenamiento lleno.'); return false; }
  }

  /* --- Parte 1: la sección que ya existe en index.html --- */
  var CAMPOS = [['tabaco','obj-tabaco'], ['alcohol','obj-alcohol'], ['otras','obj-otras']];

  function cargar() {
    var o = get().estilo || {};
    CAMPOS.forEach(function (c) {
      var el = d.getElementById(c[1]); if (el) el.value = o[c[0]] || '';
    });
  }
  function guardar() {
    var o = {};
    CAMPOS.forEach(function (c) { var el = d.getElementById(c[1]); if (el) o[c[0]] = el.value.trim(); });
    var s = get(); s.estilo = o; s.actualizado = new Date().toISOString();
    if (set(s)) { if (w.avisar) w.avisar('Objetivos de estilo de vida guardados.'); }
    return o;
  }

  /* --- Parte 2: fases de rehabilitación --- */
  var FASES = [
    { d:[0,14],    n:'Fase I · Domicilio inmediato', o:'Caminar 5-10 min/día; nada de cargas >2 kg.', tope:'Borg ≤ 11' },
    { d:[15,42],   n:'Fase II · Incorporación',      o:'3-5 sesiones de 15-20 min + estiramientos.',   tope:'Borg 11-13' },
    { d:[43,90],   n:'Fase II avanzada',             o:'20-30 min, 5 días/semana; fuerza ligera supervisada.', tope:'Borg 12-14' },
    { d:[91,365],  n:'Fase III · Mantenimiento',     o:'150 min/semana aeróbico + 2 de fuerza.',        tope:'Borg 12-14' },
    { d:[366,1e5], n:'Vida cotidiana',               o:'Mantener, revisar medicación y analítica.',     tope:'según prueba de esfuerzo' }
  ];
  function dias() {
    var f = get().fecha_evento;
    var p = (w.datos || {}).perfil;
    if (!f && p && p.fechaEvento) f = p.fechaEvento;
    if (!f) return null;
    var t = new Date(f); if (isNaN(t)) return null;
    return Math.floor((Date.now() - t.getTime()) / 86400000);
  }
  function fase(n) {
    if (n == null) return { n:'Sin fecha de evento', o:'Indica el día del infarto en Ajustes → Perfil.', tope:'—' };
    for (var i = 0; i < FASES.length; i++) if (n >= FASES[i].d[0] && n <= FASES[i].d[1]) return FASES[i];
    return FASES[FASES.length - 1];
  }
  function objetivo() { var n = dias(), f = fase(n); return { dias:n, fase:f.n, meta:f.o, intensidad:f.tope }; }
  function estado() {
    var s = get();
    return { v:'1.1', dias:dias(), fase:fase(dias()).n,
      estilo: s.estilo ? Object.keys(s.estilo).filter(function (k) { return s.estilo[k]; }).length : 0 };
  }

  w.KardiaObjetivos = { v:'1.1', guardar:guardar, cargar:cargar, objetivo:objetivo,
                        fase:fase, dias:dias, estado:estado, FASES:FASES };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', cargar); else cargar();
})(window, document);
