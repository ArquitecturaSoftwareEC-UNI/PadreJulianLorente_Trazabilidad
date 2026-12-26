# Data Model: cambios de almacenamiento y dominio

Sobre `specs/002-dominio-esquema-bd/data-model.md`. Todo lo de esta página son columnas **†** (exigidas por un requisito
y ausentes del diccionario), columnas del diccionario que pasan a opcionales o una tabla técnica. Lo ampara **D-09**. Las
formas de intercambio están en [contracts/](./contracts/).

## Migración `0004_linea_base`

### Columnas nuevas

| Tabla | Columna | Tipo y regla | La exige |
|---|---|---|---|
| `tarea_issue` | `asunto` | `text` opcional; solo tras la compuerta | Principio VI |
| `tarea_issue` | `horas_estimadas` | `numeric` opcional; `>= 0` | `RF-002`, `RF-012` |
| `tarea_issue` | `fecha_inicio`, `fecha_fin` | `timestamptz(3)` opcionales; sin regla de orden (un dato sucio no aborta el lote) | `RF-004`, `RF-033` |
| `tarea_issue` | `predecesoras` | `text[]` obligatorio, vacío por defecto; `#ID` sin llave foránea | `RF-033` |
| `incidente_soporte` | `asunto` | `text` opcional | Principio VI |
| `actividad_codigo` | `repositorio` | `text` opcional | `CU-01` `6a`, `CU-06` `2a` |
| `actividad_codigo` | `revision_pendiente` | `boolean` obligatorio, `false` por defecto | `RF-003` |
| `proyecto_poa`, `historia_spec`, `tarea_issue`, `incidente_soporte`, `actividad_codigo`, `reporte_calidad` | `enlace_origen` | `text` opcional; dirección validada en el contrato de extracción. En `actividad_codigo` es la del commit | `RF-010`, `CU-06` paso 5 |
| `alerta_operativa` | `criticidad` | `text` opcional: `Critica`, `Alta`, `Media`. Vacía hasta que `031` la asigne | `RF-023`, `RNF-007` |
| `alerta_operativa` | `modulo_financiero_id` | llave foránea opcional a `modulo_financiero`, con índice | `RF-006` |

### Columnas que pasan a opcionales

| Tabla | Columna | Motivo |
|---|---|---|
| `tarea_issue` | `complejidad` | El origen puede no traerla; sus valores permitidos no cambian |
| `historia_spec` | `horas_estimadas_base` | Ídem; sigue `> 0`, como en `002` |
| `historia_spec` | `fecha_compromiso` | Ídem |

El módulo sigue obligatorio en proyectos y expedientes (`RF-033`): una tarea toma el de su proyecto.

## Tabla nueva `sincronizacion_fuente`

| Columna | Tipo y regla |
|---|---|
| `fuente` | `text`, única: `Redmine`, `GLPI`, `GitLab`, `SonarQube` |
| `ultima_consolidacion` | `timestamptz(3)` opcional: último ciclo en que datos de esta fuente quedaron consolidados |
| `ultimo_intento` | `timestamptz(3)` |
| `resultado_ultimo_intento` | `text`: `Exito`, `EsperaAgotada`, `Indisponible`, `CredencialRechazada`, `RespuestaInvalida` |
| `usa_respaldo` | `boolean` |

Con `id`, `creado_en` y `actualizado_en` como las demás mutables. Permisos de la aplicación: leer, insertar y
actualizar. No se depura. «Sin sincronización inicial» (`CU-04` `2b`) = ninguna fila con `ultima_consolidacion`.

## Puertos de persistencia

- `TareaRegistro`, `IncidenteRegistro`, `ActividadRegistro`, `ProyectoRegistro`, `HistoriaRegistro`,
  `ReporteCalidadRegistro` y `AlertaRegistro` ganan los campos anteriores (`criticidad` y `codigoModulo` en la alerta).
- `complejidad`, `horasEstimadasBase` y `fechaCompromiso` admiten `null`.
- Aparece `SincronizacionFuenteRegistro` y `Repositorios.sincronizaciones: Repositorio<…, string>` (clave `fuente`).
- Las dos implementaciones comparan listas por contenido, para que guardar sin cambios siga sin escribir.

## Dominio (sin operaciones nuevas)

| Clase (dueño: Lote 2) | Cambio |
|---|---|
| `TareaIssue` | Datos opcionales `asunto`, `horasEstimadas`, `fechaInicio`, `fechaFin`, `predecesoras`; `complejidad` pasa a opcional |
| `HistoriaSpec` | `horasEstimadasBase` y `fechaCompromiso` pasan a opcionales |
| `IncidenteSoporte` | Dato opcional `asunto` |
| `ActividadCodigo` | Datos opcionales `repositorio`, `revisionPendiente` |

Los enlaces no entran en el dominio: la auditoría los lee del almacenamiento. `AlertaOperativa` no cambia aquí: `031`
es su dueño. Un dato ausente se conserva ausente; quien suma cuenta 0 horas y 0 puntos (`022`).

## Semilla

Se amplía con asuntos, horas y enlaces ficticios (dominios `.example`); al menos una tarea activa sin estimación, una sin
complejidad, una historia sin horas ni fecha, una tarea con predecesora, una solicitud cerrada sin aprobar, alertas con
criticidad y módulo y las 4 filas de sincronización (una con respaldo). Las cargas de 29, 30, 40 y 41 horas pasan a salir
de las horas de sus tareas.
