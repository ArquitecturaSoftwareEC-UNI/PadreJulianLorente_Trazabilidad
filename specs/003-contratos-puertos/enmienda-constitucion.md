# Enmienda 1.2.0 de la constitución (aprobada por el Líder el 2026-12-25)

Se aplica a `.specify/memory/constitution.md` en la rama `base/enmienda-constitucion-1.2.0`.

## 1. Añadir al final de «Decisiones Ratificadas», después de D-08

```markdown
### D-09. Línea base y datos que el diccionario no cubre

- Se guardan además: por tarea, asunto, horas estimadas, fechas de inicio y fin y predecesoras; por incidente, asunto;
  por actividad de código, repositorio y si su solicitud de fusión sigue pendiente de revisión; y por fuente, la marca de
  su última sincronización. Los exigen `RF-002`, `RF-003`, `RF-004`, `RF-012`, `RF-033`, `CU-01` `6a` y `CU-04` `2a`.
- El asunto se guarda solo después de la compuerta de privacidad.
- Enlaces al origen: cada proyecto, historia, tarea, incidente, actividad de código y reporte de calidad guarda la
  dirección que entrega su herramienta (`RF-010`, `CU-06`).
- Alertas: se guardan su criticidad (`Critica`, `Alta`, `Media`) y su módulo. Qué nivel corresponde a cada motivo lo
  propone el spec `031` y lo aprueba el Líder.
- Datos ausentes: la complejidad de una tarea y las horas y la fecha compromiso de una historia son opcionales y se
  muestran «sin dato». El módulo sigue siendo obligatorio y se hereda del proyecto (`RF-033`).
- La carga se mide en horas estimadas. Una tarea sin estimación suma 0 h, sigue contando como tarea y se muestra
  «sin estimación»; las horas no se deducen de la complejidad. Sin complejidad, no suma puntos.
- No se muestran la especialidad del desarrollador, el diagnóstico con recomendación ni el conteo de datos enmascarados
  del prototipo: ningún requisito los define.
```

## 2. Cambiar la última línea

```markdown
**Version**: 1.2.0 | **Ratified**: 2026-12-23 | **Last Amended**: 2026-12-25
```

## 3. Referencias a actualizar en el mismo PR

`CLAUDE.md` y `AGENTS.md`: «D-01 a D-08 (versión 1.1.0)» pasa a «D-01 a D-09 (versión 1.2.0)».

## Para la descripción del PR (lo pide «Governance»)

**Motivo**: al diseñar `003` se vio que la carga semanal, el avance planificado, la auditoría con enlaces, las alertas y
la vista aprobada necesitan datos que el diccionario de clases no tiene (y `002`, por tanto, no guarda), y que el origen
puede no traer algunos que el diccionario exige.

**Impacto en specs abiertos**:

- `002`: integrado; `003` añade la migración `0004` y amplía la semilla.
- `003`: diseñado con esta decisión; no se implementa hasta integrarla.
- Lotes (aún sin empezar): `022` suma horas estimadas; `020` y `011` usan fechas, predecesoras y campos opcionales;
  `013` usa los enlaces; `031` propone el mapeo de criticidad; `030` y `013` muestran el asunto y omiten los tres extras.

**Versión**: 1.1.0 → 1.2.0 (MENOR: agrega una decisión).
