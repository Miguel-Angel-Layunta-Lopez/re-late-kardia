# 🫀 Re-Late Kardia

**Registro y acompañamiento en rehabilitación cardiaca · tus datos se quedan en tu dispositivo**

![Versión](https://img.shields.io/badge/versi%C3%B3n-3.3.0-2f8f8f)
[![Licencia](https://img.shields.io/badge/licencia-AGPL--3.0--or--later-blue)](LICENSE)
[![offline](https://img.shields.io/badge/datos-sin%20servidores-green)](#-privacidad-y-protecci%C3%B3n-de-datos)

PWA (aplicación web progresiva) pensada para personas que han sufrido un evento
cardiovascular y para quienes las cuidan. Registra tensión, pulso, peso, glucemia y
colesterol, la medicación, la actividad y el ánimo, y prepara la información para la
consulta.

**Funciona sin conexión y sin servidores: lo que registras no sale de tu dispositivo.
La única excepción es el dictado por voz (mira Privacidad).**

🔗 **Probar la app:** <https://miguel-angel-layunta-lopez.github.io/re-late-kardia/>

> ⚠️ **No es un producto sanitario.** No diagnostica, no prescribe y no sustituye el
> criterio de tu equipo médico. Ante dolor en el pecho, dificultad para respirar o
> cualquier síntoma grave, **llama al 112**.

---

## Índice

- [Qué hace](#-qué-hace)
- [Secciones](#-secciones)
- [Panel de Cardiología](#-panel-de-cardiología)
- [Privacidad y protección de datos](#-privacidad-y-protección-de-datos)
- [Uso](#-uso)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Documentación](#-documentación)
- [Limitaciones conocidas](#-limitaciones-conocidas)
- [Aviso médico](#-aviso-médico)
- [Licencia](#-licencia)

---

## ✨ Qué hace

- **Registrar** constantes (tensión, pulso, peso, cintura, glucemia, colesterol) con
  fecha, hora y notas.
- **Llevar la medicación**: principio activo, dosis, horas de toma y pauta, con
  marcado de tomas del día.
- **Acompañar** la recuperación: actividad con escala de esfuerzo percibido (Borg),
  registro de ánimo y respiración guiada.
- **Preparar la consulta**: resumen imprimible de los últimos 30 días y exportación
  de los datos.
- **Avisar** cuando una cifra se sale de los márgenes que tú definas.
- **Funcionar sin conexión** y sin depender de una cuenta.

---

## 🧭 Secciones

| Sección | Para qué sirve |
|---|---|
| **Inicio** | Resumen del día: última constante, tomas pendientes, adherencia y cuenta atrás de la revisión |
| **Medicación** | Alta, edición y borrado de fármacos; marcado de tomas |
| **Constantes** | Tensión, pulso, peso, cintura, glucemia y colesterol; gráficas y tabla |
| **Actividad** | Cronómetro, escala de Borg e historial de sesiones |
| **Ánimo** | Registro del estado de ánimo y respiración guiada 4-7-8 |
| **Guía** | Pilares de la rehabilitación cardiaca y señales de alarma |
| **SOS** | Protocolo de urgencia y llamada al 112 |
| **Cuidador** | Resumen para la consulta y notas de quien acompaña |
| **Mis datos y objetivos** | Perfil, diagnóstico, objetivos, accesibilidad y copias de seguridad |

---

## 🩺 Panel de Cardiología

Acceso flotante para revisar la información clínica con criterio, no a ojo.

- **Umbrales propios:** los márgenes de alerta los fija cada persona **junto a su
  equipo médico**. La app no decide por ti.
- **Contexto del betabloqueo:** un pulso bajo o una tensión baja pueden ser
  esperables si tomas betabloqueantes. El panel permite indicar si es tu caso, para
  que la app no interprete mal tus cifras.
- **Diccionario de variables:** tabla de campos, unidades y rangos válidos. Está
  también en [`DICCIONARIO.md`](DICCIONARIO.md), que es la referencia del formato de
  los datos.
- **Validación:** casillas para dejar constancia de qué cifras han sido revisadas por
  un profesional y cuáles no.

> Los **rangos de entrada** que acepta la app (por ejemplo, sistólica entre 60 y 260
> mmHg) son **límites técnicos** para evitar errores de tecleo. **No son referencias
> clínicas** ni recomiendan ningún valor.

---

## 🔒 Privacidad y protección de datos

- Todo se guarda en el **almacenamiento local del navegador** (`localStorage` e
  IndexedDB). **No hay servidores propios, cuentas, analíticas ni telemetría.**
- El service worker sólo cachea ficheros de la propia app: para funcionar no consulta
  ningún servicio externo.
- **La única excepción es el dictado por voz.** Al pulsar el micrófono se usa el
  reconocimiento de voz del navegador, que en Chrome puede enviar el audio a los
  servidores de Google para transcribirlo. Requiere conexión, el texto resultante se
  queda en el campo que estés rellenando, y no se envía ningún dato más. Si no lo
  usas, la app vuelve a ser completamente local.
- Puedes **exportar** tus datos a un archivo `.json` e **importarlos** cuando quieras.
- El **PIN** es una barrera de acceso local, **no cifrado**: protege de miradas, no de
  un robo del dispositivo.
- **Borrar los datos del navegador elimina el historial.** Haz copias fuera del
  dispositivo.
- Responsable de los datos: **tú**. Al no existir servidor propio, no hay a quién
  cederlos.

---

## 🚀 Uso

### En el móvil (recomendado)
1. Abre la [dirección de la app](https://miguel-angel-layunta-lopez.github.io/re-late-kardia/).
2. Menú del navegador → **Añadir a pantalla de inicio**.
3. Se instala como aplicación y funciona sin conexión.

### En el ordenador
Abre la misma dirección en el navegador. Si descargas el repositorio, puedes abrir
`index.html` directamente; con `file://` el navegador bloquea el manifiesto y el
service worker, pero la app funciona igual.

### Actualizar
Al publicar cambios, hay que **subir el número `VERSION` de `sw.js`** (por ejemplo,
de `kardia-v8` a `kardia-v9`). Si no, los dispositivos siguen mostrando la versión
antigua en caché. En el navegador, recarga forzada: `Ctrl + Mayús + R`.

---

## 📁 Estructura del proyecto

```
re-late-kardia/
├── index.html              # Aplicación base (HTML + CSS + JavaScript)
├── manifest.webmanifest    # Manifiesto PWA
├── sw.js                   # Service worker (funcionamiento sin conexión)
│
├── kardia-plus.js          # Extensiones de datos y registro
├── kardia-clinica.js       # Panel de Cardiología (umbrales, betabloqueo, diccionario)
├── kardia-objetivos.js     # Objetivos y recomendaciones de actividad
├── kardia-avisos.js        # Recordatorios y avisos
├── kardia-consulta.js      # Notas y preparación de la consulta
├── kardia-datos.js         # Gestión de registros
├── kardia-copia.js         # Copias de seguridad y restauración
├── kardia-informe.js       # Informe imprimible para el médico
├── kardia-orden.js         # Reordenación y limpieza del menú
├── kardia-privacidad.js    # Inventario de lo guardado y auditoría
├── kardia-voz.js           # Dictado por voz (motor del navegador)
│
├── DICCIONARIO.md          # Diccionario de variables y formato de los datos
├── LICENSE                 # AGPL-3.0-or-later
└── icons/                  # Iconos de la aplicación
```

---

## 📚 Documentación

| Documento | Contenido | Estado |
|---|---|---|
| `README.md` | Esta guía | ✅ Actualizado |
| `DICCIONARIO.md` | Campos, unidades y rangos de los datos | ✅ v3.3.0 |
| `MANUAL.md` | Instrucciones de uso para paciente y cuidador | 🚧 En preparación |
| `VALIDACION.md` | Alcance, fuentes del contenido clínico, riesgos y qué falta por validar | 🚧 En preparación |
| `CHANGELOG.md` | Historial de versiones | 🚧 En preparación |

---

## ⚠️ Limitaciones conocidas

Se listan a propósito: en una app de salud, ocultar los límites es el verdadero riesgo.

- **No es un dispositivo sanitario certificado** (no lleva marcado CE como tal).
- **Parte del contenido clínico está pendiente de revisión por un profesional.** Las
  fases de actividad y las recomendaciones de `kardia-objetivos.js` no citan todavía
  su fuente. Síguelas sólo si tu equipo las aprueba.
- El módulo `kardia-plus.js` se declara a sí mismo **`validado: false`**: sus campos
  adicionales son experimentales.
- **La exportación de datos de la pantalla de objetivos vuelca el expediente
  principal** (perfil, medicación, constantes, objetivos) **pero no las
  configuraciones de todos los módulos.** Revisa el contenido de tus copias.
- **No hay sincronización entre dispositivos.** Los datos del móvil y los del
  ordenador son independientes.
- Los avisos dependen de que el navegador permita notificaciones; no son un sistema
  de emergencia.

---

## ⚕️ Aviso médico

Re-Late Kardia es una herramienta de **registro y acompañamiento**. Las cifras que
muestra, los colores que pinta y los promedios que calcula son **orientativos**.

**No toma decisiones médicas a partir de esta app.** Los objetivos, los umbrales y
cualquier cambio de tratamiento corresponden exclusivamente a tu cardiólogo o a tu
equipo de rehabilitación cardiaca.

Ante síntomas de alarma, **llama al 112** antes de registrar nada.

---

## 📄 Licencia

**AGPL-3.0-or-later** · © 2026 Miguel Ángel Layunta López y Re-Late.

El texto completo está en el archivo [`LICENSE`](LICENSE) de este repositorio. La
versión oficial la mantiene la Free Software Foundation:
<https://www.gnu.org/licenses/agpl-3.0.html> (el único texto con validez legal está en
inglés).

**Resumen no oficial en español**, sólo para orientación: puedes usar, estudiar,
modificar y compartir este código, con dos condiciones. **Primera**, que mantengas la
autoría y esta misma licencia en cualquier versión derivada. **Segunda**, que si
modificas la app y la pones a disposición de terceros a través de una red (por ejemplo,
como servicio web), ofrezcas también a esos usuarios el código fuente de tu versión.

El proyecto se ofrece **sin garantía alguna**, dentro de lo que permite la ley.

---

## 🙋 Contacto

Si encuentras un error, o si eres profesional sanitario y quieres revisar el contenido
clínico, abre un *issue* en el repositorio o escríbeme. Las aportaciones de criterio
médico son, con diferencia, las más útiles para este proyecto.