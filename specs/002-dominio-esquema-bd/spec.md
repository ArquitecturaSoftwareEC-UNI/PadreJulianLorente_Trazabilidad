# Feature Specification: Dominio común y esquema de datos

**Feature Branch**: `002-dominio-esquema-bd`, creada desde `main` con `001` integrado

**Created**: 2026-12-25

**Status**: Diseño aprobado por el Líder el 2026-12-25; D-05 a D-08 registradas en la constitución 1.1.0 (PR #4)

**Input**: "Base de dominio y esquema de base de datos (Fase A, Líder): las 16 entidades, 10 enumeraciones y 40 firmas
de `docs/vista-logica-clases.md` §4, llaves naturales compuestas, tablas append-only, repositorios (puertos en
`utilitarios/` según D-03), `ExpedienteTrazabilidad` con 0..1 `TareaIssue` (D-04) y datos semilla ficticios."

## Contexto

Es el segundo spec de la Fase A. No entrega comportamiento de negocio: entrega el vocabulario del dominio, el lugar donde
se guardan los datos y un conjunto de datos ficticios, para que los tres lotes construyan sobre los mismos nombres y las
mismas reglas de integridad. Sus usuarios son los integrantes del equipo.

Las operaciones quedan declaradas; su comportamiento lo implementa después el dueño de la carpeta de cada clase
(`contracts/operaciones-dominio.md`).

## Clarifications

### Session 2026-12-25

- Q: ¿Cuál es el grano de `ExpedienteTrazabilidad` si la llave natural incluye commit y ticket? → A: Un expediente por tarea; commits e incidentes se deduplican con su propia llave. El trabajo sin tarea tiene un expediente por ticket GLPI o por rama.
- Q: ¿Cómo se guardan más de 5 pasos por etapas cuando hay retornos? → A: Un hito por visita; `1..5` son las etapas distintas.
- Q: ¿Cómo devuelve `ModuloFinanciero.consolidarPorModulo()` un tipo de un dominio superior? → A: `planificacion-poa` declara un tipo abstracto de expediente que `ExpedienteTrazabilidad` implementa.
- Q: ¿Se pueden leer las filas de repositorios de `vista-procesos` §3? → A: Sí. Leídas: §3 no define operaciones de repositorio, así que los puertos son contratos técnicos genéricos que no añaden operaciones de dominio.
- Q: ¿Qué se hace con datos reales que no encajan en el diccionario? → A: Se admiten varios tickets por tarea, tickets sin responsable y commits sin tipo, para que un registro no detenga la sincronización (D-08).
- Q: ¿Quién implementa las 9 operaciones cuyo `RF` es de otro lote? → A: El dueño de cada carpeta: 6 Alex, 1 Lote 1 y 2 el Líder en `usuario-gestion`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Un vocabulario de dominio único (Priority: P1)

Un integrante de cualquier lote abre su carpeta de dominio y encuentra las clases, valores y operaciones con los mismos
nombres del diccionario aprobado, listas para implementar, sin tener que decidir nombres ni tocar carpetas ajenas.

**Why this priority**: si dos lotes nombran distinto la misma clase u operación, la integración falla.

**Independent Test**: una prueba compara las clases, enumeraciones y operaciones declaradas contra un inventario tomado
del diccionario; la verificación de capas informa 0 violaciones.

**Acceptance Scenarios**:

1. **Given** el diccionario §4, **When** se revisa el dominio, **Then** existen las 16 clases, cada una en su dominio, las 10 enumeraciones con sus valores exactos y las 40 operaciones con nombre, parámetros y retorno iguales.
2. **Given** una operación todavía no implementada, **When** se invoca, **Then** falla de forma explícita y nunca devuelve un valor inventado.
3. **Given** el dominio declarado, **When** se ejecuta la verificación de capas, **Then** ningún dominio depende de almacenamiento, red ni de un dominio superior.

---

### User Story 2 - Guardar sin duplicados y todo o nada (Priority: P1)

Quien construya la consolidación guarda el mismo lote las veces que haga falta y obtiene siempre el mismo resultado; si
algo falla, no queda nada a medias.

**Why this priority**: es la garantía del Principio IV; una cifra duplicada se ve como trabajo real de una persona.

**Independent Test**: guardar dos veces un lote y contar registros; forzar un conflicto a mitad de un lote y comprobar
que los datos vigentes no cambiaron.

**Acceptance Scenarios**:

1. **Given** un lote guardado, **When** se vuelve a guardar igual, **Then** no aparece ningún registro nuevo.
2. **Given** datos vigentes, **When** un lote falla por conflicto en cualquier registro (flujo `8a`), **Then** se revierte entero.
3. **Given** trabajo en código o un incidente sin tarea (`RF-021`, `RF-022`), **When** se guarda, **Then** su expediente existe sin tarea asociada y tampoco se duplica.

---

### User Story 3 - Historial que no se puede reescribir (Priority: P2)

Lo que sustenta una cifra o prueba que hubo un aviso se puede añadir y leer, pero no cambiar ni borrar en la operación
normal.

**Why this priority**: sin esto no hay reproducibilidad (`RNF-001`) ni bitácora confiable (`RNF-004`).

**Independent Test**: con la identidad de la aplicación, intentar modificar y borrar un cálculo y un despacho.

**Acceptance Scenarios**:

1. **Given** un cálculo o un despacho guardado, **When** la aplicación intenta modificarlo o borrarlo, **Then** se rechaza y el registro queda igual.
2. **Given** registros que superan la retención, **When** se ejecuta la depuración autorizada con su identidad propia, **Then** se eliminan y ningún registro dentro de la retención se toca.
3. **Given** un registro dentro de la retención, **When** cualquier identidad intenta borrarlo, **Then** el almacenamiento lo rechaza.

---

### User Story 4 - Cambiar el almacenamiento sin tocar las reglas (Priority: P2)

Cada dominio pide y entrega datos a través de puertos de `utilitarios/`, sin conocer el almacenamiento.

**Why this priority**: permite probar reglas sin base de datos y cumple `RNF-016`.

**Independent Test**: la misma batería de pruebas del puerto pasa con la implementación en memoria y con la real.

**Acceptance Scenarios**:

1. **Given** el puerto de repositorio, **When** se sustituye su implementación, **Then** ningún archivo de dominio cambia.

---

### User Story 5 - Datos ficticios para trabajar desde el primer día (Priority: P2)

Un integrante carga la semilla y tiene casos representativos de cada flujo sin conectarse a ninguna fuente real.

**Why this priority**: `base-v1` la necesita para que los lotes avancen en paralelo.

**Independent Test**: cargar la semilla en una base vacía y comprobar la lista de casos de FR-015.

**Acceptance Scenarios**:

1. **Given** una base recién creada, **When** se carga la semilla, **Then** existen los 6 módulos y los casos de FR-015.
2. **Given** la semilla cargada, **When** se vuelve a cargar, **Then** no se duplica nada.

### Edge Cases

- Trabajo sin tarea repetido: su ancla (ticket o rama) impide un segundo expediente.
- Tarea que retrocede y vuelve a pasar por una etapa ya recorrida (flujo `5b`): cada visita es un hito nuevo; los anteriores se conservan.
- Tarea que recibe un commit o un ticket nuevo: se actualiza su expediente; no se crea otro.
- Trabajo sin tarea que luego recibe una: la evidencia pasa a la tarea y el expediente huérfano queda marcado como reemplazado; no se borra ni se lista como «sin trazabilidad».
- Dos tickets en la misma tarea, un ticket sin responsable o un commit sin tipo: se guardan y no abortan el lote (D-08).
- `consolidarPorModulo()` devuelve el tipo abstracto de expediente, para no importar un dominio superior.
- Lote cuyo expediente no está marcado como libre de datos personales: no se guarda.
- Referencia `GLPI #ID` mal escrita: se guarda el código normalizado; el cruce tolerante es de `021`.
- Permanencia abierta: un hito sin fecha de salida es la etapa actual y solo puede haber uno por expediente.

## Requirements *(mandatory)*

### Functional Requirements

**Dominio**

- **FR-001**: El dominio DEBE declarar las 16 clases del diccionario §4, cada una en el dominio que indica `vista-desarrollo` §2, con sus atributos; los derivados (`/`) no se asignan desde fuera.
- **FR-002**: El dominio DEBE declarar las 10 enumeraciones de `vista-logica` §2.3 con sus valores exactos, incluidos los que empiezan por número.
- **FR-003**: El dominio DEBE declarar las 40 operaciones con los mismos nombres, parámetros y retornos. Las no implementadas fallan de forma explícita.
- **FR-004**: Las asociaciones entre dominios DEBEN respetar el orden de capas; ninguna clase de un dominio inferior referencia una de uno superior.

**Datos**

- **FR-005**: El almacenamiento DEBE guardar las 16 entidades con las multiplicidades y composiciones del diccionario (salvo lo que amplía D-08), con `ExpedienteTrazabilidad` asociado a `0..1` `TareaIssue` (D-04) y un `HitoEtapa` por cada visita a una etapa.
- **FR-006**: Cada entidad que llega de una fuente externa o se consolida DEBE tener una llave natural que impida duplicados, también cuando parte de la llave está ausente. Hay un expediente por tarea; el trabajo sin tarea tiene uno por ticket GLPI o por rama.
- **FR-007**: Un lote DEBE guardarse entero o nada, incluida una falla por conflicto de llave.
- **FR-008**: El almacenamiento DEBE rechazar valores fuera de las enumeraciones y de los rangos del diccionario (complejidad, porcentajes `0..100`, conteos no negativos, horas estimadas mayores a 0).
- **FR-009**: Los registros de cálculo de eficiencia (entradas, pesos, versión de fórmula, resultado) y los de despacho de avisos DEBEN ser de solo inserción y lectura para la aplicación.
- **FR-010**: DEBE ser posible depurar lo que supere la retención (al menos 12 meses para el rastro de cálculo y 24 meses para la línea base técnica) solo con una identidad distinta de la que usa la aplicación. El almacenamiento DEBE rechazar, sea quien sea, todo borrado anterior al plazo en las tablas raíz y en el historial de solo inserción; las demás solo se borran en cascada desde una raíz.
- **FR-011**: NO DEBE existir ningún campo para cédulas, números de cuenta, correos particulares de socios, contraseñas ni códigos de segundo factor.
- **FR-012**: El almacenamiento y sus puertos DEBEN permitir localizar expedientes por desarrollador, módulo financiero, etapa y rango de fechas, combinados y sin recorrer todos los registros.

**Acceso y semilla**

- **FR-013**: Los dominios DEBEN acceder a los datos solo por puertos de `utilitarios/persistencia` (D-03), que no conocen ninguna clase de dominio.
- **FR-014**: La estructura del almacenamiento DEBE poder crearse desde cero de forma repetible y versionada.
- **FR-015**: DEBE existir una semilla solo con datos ficticios, repetible, con: los 6 módulos; las 5 etapas; las 3 complejidades; cargas de 29, 30, 40 y 41 horas; avances de 25 % y 26 % sin evidencia; un avance de 100 % sin fusión aprobada; un retorno; trabajo en código sin tarea; incidente sin tarea; incidente crítico y estándar; autor distinto del asignado; sincronización parcial; permanencias de 5 y 6 días hábiles en Certificación; alertas en sus 4 estados; y el caso de control de eficiencia (avance completo, 1 retorno, 0 hallazgos = 97).
- **FR-016**: DEBE poder generarse un volumen ficticio de 5.000 registros para que los lotes midan los presupuestos del Principio VIII.

### Key Entities *(include if feature involves data)*

| Dominio | Entidades | Enumeraciones | Operaciones |
|---|---|---|---:|
| Planificación POA | `ModuloFinanciero`, `ProyectoPOA`, `HistoriaSpec`, `TareaIssue` | `ModuloCoreFinanciero`, `EtapaOficial`, `NivelComplejidad`, `TipoEspecificacion` | 9 |
| Ejecución Técnica | `Desarrollador`, `ActividadCodigo`, `IncidenteSoporte`, `ReporteCalidad` | `NivelSemaforo`, `TipoCommit` | 11 |
| Trazabilidad y Métricas | `ExpedienteTrazabilidad`, `HitoEtapa`, `RetornoFallo`, `IndicadorDesempeno` | `EstadoSincronizacion` | 9 |
| Alertas y Gobierno PMO | `AlertaOperativa`, `DespachoNotificacion`, `UsuarioGestion`, `ReporteTrimestral` | `EstadoAlerta`, `MotivoAlerta`, `CanalNotificacion` | 11 |

## Matriz de trazabilidad *(constitución, Flujo de Trabajo)*

`AGENTS.md` §7.3 no asigna `RF` a este spec. La matriz recoge lo que el dominio y los datos deben sostener; el
comportamiento de cada `RF` lo prueba su spec de lote.

| Origen | Qué aporta `002` | Requisito | Prueba |
|---|---|---|---|
| `RNF-001` | Rastro de cálculo de solo inserción y versión de fórmula | FR-009, FR-010 | Modificar y borrar un cálculo se rechaza |
| `RNF-004` | Bitácora de despachos de solo inserción | FR-009 | Modificar y borrar un despacho se rechaza |
| `RNF-009`, flujo `8a` | Llaves naturales y lote atómico | FR-006, FR-007 | Lote repetido y lote con conflicto |
| `RNF-016` | Puertos de repositorio | FR-013 | Sustituir la implementación sin tocar dominios |
| `RNF-017`, flujo `3a` | Sin campos de datos de socios; solo lotes anonimizados | FR-011, FR-010 | Inventario de columnas y lote no anonimizado rechazado |
| `RNF-018` (soporte) | Búsqueda por los 4 criterios | FR-012 | Filtro combinado por los puertos y consulta con índices sobre 5.000 registros |
| `RF-021`, `RF-022`, D-04 | Expediente sin tarea | FR-005, FR-006 | Guardar y repetir un expediente sin tarea |
| `RF-030`, D-02 | Sin cuentas de desarrolladores ni contraseñas | FR-011 | Inventario de columnas |
| D-01 | Caso de control 97 presente en la semilla | FR-015 | La semilla contiene sus entradas exactas |
| D-03 | Puertos en `utilitarios/` | FR-013 | Verificación de capas |
| D-05 | Retorno abstracto y 9 operaciones con `Promise` | FR-003, FR-004 | Tipos de las 40 firmas y verificación de capas |
| D-06 | Un expediente por tarea o ancla | FR-006 | Expediente repetido |
| D-07 | Un hito por visita | FR-005 | Dos visitas a la misma etapa y un solo hito abierto |
| D-08 | Datos incompletos o repetidos | FR-005, FR-007 | Lote con dos tickets en una tarea, ticket sin responsable y commit sin tipo |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 16 de 16 clases, 10 de 10 enumeraciones y 40 de 40 operaciones coinciden con el diccionario.
- **SC-002**: la verificación de capas informa 0 violaciones.
- **SC-003**: guardar 3 veces el mismo lote produce 0 registros duplicados.
- **SC-004**: el 100 % de los intentos de modificar o borrar historial de solo inserción se rechaza.
- **SC-005**: un integrante obtiene una base creada y sembrada con 2 órdenes en menos de 5 minutos.
- **SC-006**: una revisión automática encuentra 0 datos personales de socios en la semilla y en las pruebas.

## Assumptions

- Las operaciones se declaran aquí y se implementan en los specs `010` a `033`; este spec no calcula ni decide nada de negocio.
- Las multiplicidades `[1..6]` de `nombreCore` y `[1..5]` de `etapaOficial` describen el tamaño del catálogo: cada registro tiene un solo valor.
- El atributo único `totalProyectosPOA_REQ_INITI` se guarda como tres conteos separados (POA/PETI, REQ, INI.TI), porque su propia descripción exige separarlos.
- Se guardan datos técnicos que los requisitos exigen y el diccionario no lista, todos marcados con † en `data-model.md`:
  fechas de inicio y fin del proyecto; identificador del commit; expediente de la evidencia sin tarea; ticket activo y
  horas estimadas a mano; expediente que reemplaza a uno huérfano; versión de fórmula y entradas del cálculo; emisión,
  clave contra repetición y fecha de gestión de un aviso; fecha de despacho; y porcentaje de cumplimiento del reporte.
  Además, cada registro lleva identificador y fechas de creación y actualización. No añaden operaciones de dominio.
- La depuración programada y el enmascaramiento son de specs posteriores (`004`, `012`); aquí solo se habilitan.
