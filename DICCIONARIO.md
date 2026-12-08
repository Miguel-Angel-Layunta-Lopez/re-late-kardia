# 📖 Diccionario de datos — Re-Late Kardia

**Versión:** 3.3.0 · **Fecha:** 8-dic-2026
**Principio rector:** *un hueco significa «no medido», nunca «valor cero».*

---

## 0 · Dónde vive cada cosa

Todo se guarda en el **navegador** (`localStorage`). No hay servidor, no hay cuenta, no hay sincronización:
los datos de tu móvil **no** son los de tu portátil.

| Clave | Contenido |
|---|---|
| `relate_kardia_v2` | **Los datos clínicos**: constantes, objetivos, medicación, perfil |
| `relate_kardia_v2_bak`, `_bak2`, `_bak3` | Copias de seguridad automáticas / manuales |
| `relate_avisos_v1` | Avisos y recordatorios |
| `kco_notas` | Notas de la vista «Consulta médica» |
| `kardiaPlus.auditoria` | Registro interno de actividad |
| `kardiaPlus.espacioActividad` | Sesiones de actividad |
| `setItem` | Clave basura de un parche antiguo. Inocua, sin uso |

Dentro de `relate_kardia_v2` hay tres mundos distintos:

```
constantes   → LO QUE MIDES   (una fila por toma, crece cada día)
objetivos    → LAS REGLAS     (las fija tu cardiólogo, casi nunca cambian)
medicacion   → LO QUE TOMAS   (una ficha por fármaco)
```

Confundirlos es el error habitual: **en `constantes` no hay metas, y en `objetivos` no hay medidas.**

---

## 1 · `constantes` — las mediciones

Cada elemento del array es **una toma**. El campo `hora` identifica el momento; el resto son valores
numéricos o `null`.

| Campo interno | Se ve como | Unidad | Rango admitido | Nota clínica |
|---|---|---|---|---|
| `hora` | Hora de la toma | `HH:MM` | — | Momento real de la medición, no de guardado |
| `sistolica` | Tensión alta (sistólica) | mmHg | **60 – 260** (paso 1) | La presión al latir |
| `diastolica` | Tensión baja (diastólica) | mmHg | **30 – 160** (paso 1) | La presión entre latidos |
| `pulso` | Pulsaciones | lpm | **25 – 220** (paso 1) | Latidos por minuto |
| `peso` | Peso | kg | **25 – 250** (paso 0,1) | Admite decimales |
| `cintura` | Perímetro de cintura | cm | **40 – 200** (paso 1) | Indicador de riesgo metabólico |
| `glucemia` | Glucosa | mg/dL | **20 – 800** (paso 1) | Opcional: sólo el día que se mide |
| `colTotal` | Colesterol total | mg/dL | **80 – 500** (paso 1) | Opcional: analítica, no diario |
| `colLDL` | Colesterol LDL | mg/dL | **20 – 400** (paso 1) | Opcional: el dato de la analítica |

### Lectura correcta de un hueco

| Lo que ves | Lo que hay guardado | Lo que significa |
|---|---|---|
| Casilla vacía | `null` | **No medido.** No entra en medias ni gráficas |
| Un número | `130` | Medido, válido |
| Un `0` | — | **Imposible por diseño.** El candado lo convierte en hueco |

> El *candado* es un filtro que intercepta el guardado: si un campo de medición llega con `0`,
> se almacena como `null`. Así una casilla sin rellenar **no contamina la media ni la gráfica**,
> que era el fallo que falseaba el histórico.

### Rango técnico ≠ objetivo clínico

Los `60 – 260` de la sistólica **no son una meta**: son una red de seguridad contra dedazos.
Admiten desde un choque hasta una crisis hipertensiva grave. Tu meta real vive en `objetivos`.

---

## 2 · `objetivos` — las reglas del semáforo

Aquí es donde el cardiólogo pone el listón. Cada campo pinta el color de la fila y del resumen.

| Campo interno | Se ve como | Valor actual | Significado |
|---|---|---|---|
| `oSisMin` / `oSisMax` | Sistólica objetivo | **100 – 130** mmHg | Verde si estás dentro de la banda |
| `oDiaMin` / `oDiaMax` | Diastólica objetivo | **70 – 85** mmHg | Idem |
| `oPulsoMin` / `oPulsoMax` | Pulso objetivo | **70 – 110** lpm | Banda alta y estrecha: pensada para tu caso |
| `oLdlMax` | LDL máximo | **50** mg/dL | Tu objetivo de colesterol «malo» |
| `oGluMax` | Glucemia máxima | *(vacío)* | Sin definir por ahora |

**Comportamiento en el límite:** si tu máximo es 130 y mides 130, la comparación es *dentro*
(no se marca como superado). Por eso el 130/79 de hoy sale **verde**.

---

## 3 · `medicacion` — lo que tomas

Una ficha por fármaco. Sin duplicados: el mismo medicamento, una sola línea.

| Campo | Ejemplo real |
|---|---|
| Nombre | `Adiro 100 mg` |
| Dosis | `1 comprimido` |
| Hora | `12:00` |
| Pauta | `Con la comida` |

Cada ficha puede llevar su **recordatorio** en `relate_avisos_v1`. Borrar una ficha es irreversible
salvo con copia de seguridad: el navegador pide confirmación antes de hacerlo.

---

## 4 · Glosario mínimo para la presentación

| Término | En cristiano |
|---|---|
| **TA** | Tensión arterial. Se anota alta/baja: `130/79` |
| **Sistólica** | Presión cuando el corazón se contrae. El número de arriba |
| **Diastólica** | Presión cuando el corazón se rellena. El número de abajo |
| **lpm** | Latidos por minuto |
| **LDL** | Colesterol «malo». El que se busca bajar |
| **Cintura** | Perímetro a la altura del ombligo; refleja grasa abdominal |
| **Antiagregante** | Medicamento que «afina» la sangre (Adiro = aspirina a dosis cardioprotectora) |
| **Betabloqueante** | Fármaco que baja el pulso. **No lo tomas**, por eso tu banda de pulso es 70–110 y no más baja |

---

## 5 · Las tres reglas que sostienen la app

1. **Hueco ≠ cero.** Lo no medido se queda vacío y no altera medias ni gráficas.
2. **Medir ≠ desear.** `constantes` es el pasado; `objetivos` es el consejo médico. Nunca se mezclan.
3. **Los datos son tuyos y locales.** Existen en este navegador. Antes de formatear, cambiar de equipo
   o limpiar el navegador: **crear copia de seguridad** y exportar el archivo.