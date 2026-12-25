# Enmienda 1.1.0 de la constitución (tarea T001)

Texto aprobado por el Líder el 2026-12-25. Se aplica a `.specify/memory/constitution.md` en una rama `base/*`.

## 1. Añadir al final de «Decisiones Ratificadas», después de D-04

```markdown
### D-05. Firmas del dominio en el código

- `ModuloFinanciero.consolidarPorModulo()` devuelve el tipo abstracto `ExpedienteConsolidable`, declarado en
  `planificacion-poa` y cumplido por `ExpedienteTrazabilidad`: el tipo del diccionario obligaría a importar un
  dominio superior (Principio VII).
- Devuelven `Promise<T>` del tipo del diccionario las 9 operaciones que guardan o llaman fuera:
  `IndicadorDesempeno.sellarRastroInmutable`, las 3 de `DespachoNotificacion`, las 3 de `UsuarioGestion` y las 2 de
  `ReporteTrimestral`.

### D-06. Grano y llave del expediente

- Hay un `ExpedienteTrazabilidad` por `TareaIssue`; el trabajo sin tarea tiene uno por ticket de GLPI o por rama.
- Su llave natural es ese ancla. POA, historia, ticket y commit de `RNF-009` se deduplican con la llave propia de cada
  tabla, así que la llave del expediente no cambia cuando llega un commit o se mueve la tarea.

### D-07. Hitos de etapa

- Hay un `HitoEtapa` por cada visita a una etapa. La multiplicidad `1..5` se lee como etapas distintas.

### D-08. Datos incompletos o repetidos

- Una tarea admite varios incidentes de GLPI, un incidente puede no tener responsable y un commit puede no tener tipo.
  Se guardan y no abortan el lote.
- Un commit sin tipo no respalda avance; un incidente sin responsable no suma carga a ninguna persona.
```

## 2. Cambiar la última línea

```markdown
**Version**: 1.1.0 | **Ratified**: 2026-12-23 | **Last Amended**: 2026-12-25
```

## Para la descripción del PR (lo pide «Governance»)

**Motivo**: al diseñar `002` aparecieron contradicciones entre el diccionario de clases, las capas de la vista de
desarrollo y `RNF-009`.

**Impacto en specs abiertos**:

- `002`: ya diseñado con estas decisiones; se puede implementar al integrar este PR.
- `001`: ninguno.
- Lotes (`010` a `033`, aún sin empezar): cada operación la implementa el dueño de su carpeta, aunque el `RF` sea de
  otro spec (`specs/002-dominio-esquema-bd/contracts/operaciones-dominio.md`). `UsuarioGestion` sigue siendo del Líder.
- `021` y `022`: varios incidentes por tarea, incidentes sin responsable y commits sin tipo (D-08).

**Versión**: 1.0.0 → 1.1.0 (MENOR: agrega decisiones).
