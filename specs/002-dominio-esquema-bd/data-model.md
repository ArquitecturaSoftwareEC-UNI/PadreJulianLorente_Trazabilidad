# Data Model: Dominio común y esquema de datos

Fuente: `docs/vista-logica-clases.md` §2.3 y §4, con D-04 a D-08. Tipos: `Texto` → `text`, `Entero` → `integer`, `Decimal` → `numeric`,
`FechaHora` → `timestamptz(3)`, `Booleano` → `boolean`. Nombres en `snake_case`.

Todas las tablas tienen `id uuid` (v7) y `creado_en`; las mutables, además, `actualizado_en`.

**Marcas**: **†** columna que exige un requisito y que el diccionario no lista (no es un atributo nuevo del dominio
público). **/** atributo derivado que se guarda porque lo escribe la consolidación y lo lee el tablero.

## Enumeraciones (10)

| Enumeración | Valores |
|---|---|
| `ModuloCoreFinanciero` | `FitSwitch`, `SWI`, `CanalesElectronicos`, `Credito`, `Antifraude`, `Nomina` |
| `EtapaOficial` | `1_Analisis`, `2_Desarrollo`, `3_Certificacion`, `4_Despliegue`, `5_Estabilizacion` |
| `NivelComplejidad` | `Baja_2pts`, `Media_5pts`, `Alta_13pts` |
| `NivelSemaforo` | `Verde_Disponible`, `Amarillo_CargaOptima`, `Rojo_Sobreasignado` |
| `TipoCommit` | `feat`, `fix`, `test`, `refactor` |
| `TipoEspecificacion` | `REQ_Requerimiento`, `INI_TI_Iniciativa` |
| `EstadoAlerta` | `Emitida`, `EnSeguimiento`, `Atendida`, `Suprimida24h` |
| `MotivoAlerta` | `SobrecargaMayor40h`, `CertificacionMayor5Dias`, `RetornoPorFallo`, `IncidentePrioridad1`, `CambioPrioridadProyecto` |
| `CanalNotificacion` | `CanalMensajeriaCorporativo`, `ServicioCorreoCorporativo` |
| `EstadoSincronizacion` | `ConsolidadoCompleto`, `SincronizacionParcialSnapshot`, `TrabajoSinTrazabilidad`, `AbortadoPorRiesgoLOPDP` |

## Planificación POA

| Tabla | Columnas | Llave natural y reglas |
|---|---|---|
| `modulo_financiero` | `codigo_modulo`, `nombre_core` | únicos cada uno |
| `proyecto_poa` | `modulo_financiero_id`, `codigo_poa`, `nombre_proyecto`, `prioridad_estrategica`, `avance_planificado_vs_real?` /, `fecha_inicio?` †, `fecha_fin?` † | único `codigo_poa` |
| `historia_spec` | `proyecto_poa_id`, `codigo_spec`, `tipo_requerimiento`, `horas_estimadas_base`, `fecha_compromiso`, `porcentaje_cumplimiento?` / | único `codigo_spec`; horas `> 0`; % `0..100` |
| `tarea_issue` | `historia_spec_id?`, `desarrollador_asignado_id?`, `codigo_issue`, `complejidad`, `etapa_actual`, `porcentaje_reportado`, `avance_real_verificado?` / | único `codigo_issue`; % `0..100` |

`ModuloFinanciero.totalTareasActivas` y `tieneCuelloBotella` se calculan al leer.

## Ejecución Técnica

| Tabla | Columnas | Llave natural y reglas |
|---|---|---|
| `desarrollador` | `codigo_desarrollador`, `nombre_completo`, `capacidad_base_semanal` (40), `horas_efectivas_semana?` /, `semaforo?` / | único `codigo_desarrollador` |
| `actividad_codigo` | `tarea_issue_id?`, `expediente_id?` † (solo huérfanas), `hash_commit` †, `rama_activa`, `codigo_merge_request?`, `tipo_commit?`, `mr_aprobado`, `pipeline_cicd_exitoso` | único `hash_commit`; no tarea y expediente a la vez; `tipo_commit` puede faltar (D-08) y entonces no respalda avance |
| `actividad_desarrollador` | `actividad_codigo_id`, `desarrollador_id`, `rol` (`autor`, `revisor`) | único (actividad, desarrollador, rol) |
| `incidente_soporte` | `tarea_issue_id?`, `expediente_id?` † (solo huérfanos), `desarrollador_id?`, `codigo_glpi` (normalizado), `es_critico_core_financiero`, `activo` †, `horas_estimadas_manual?` † | único `codigo_glpi`; una tarea admite varios tickets y un ticket puede no tener responsable (D-08) |
| `reporte_calidad` | `actividad_codigo_id`, `codigo_analisis`, `bugs_criticos_abiertos`, `vulnerabilidades_abiertas`, `fecha_inspeccion` | único `codigo_analisis`; conteos `>= 0` |

Horas estándar, puntos, espejo Redmine y penalización se calculan al leer.

## Trazabilidad y Métricas

| Tabla | Columnas | Llave natural y reglas |
|---|---|---|
| `expediente_trazabilidad` | `modulo_financiero_id`, `tarea_issue_id?` (D-04), `codigo_expediente`, `llave_natural_compuesta`, `estado_sincronizacion`, `anonimizado_lopdp`, `tiene_brecha_evidencia` /, `reemplazado_por_id?` † | únicos código, llave y `tarea_issue_id`; `CHECK (anonimizado_lopdp)`; solo un expediente sin tarea puede estar reemplazado, y nunca por sí mismo |
| `hito_etapa` | `expediente_id`, `etapa_oficial`, `fecha_hora_ingreso`, `fecha_hora_salida?`, `dias_habiles_permanencia?` / | único (expediente, etapa, ingreso); un solo abierto por expediente; salida `>=` ingreso |
| `retorno_fallo` | `hito_etapa_id`, `codigo_retorno`, `etapa_origen_rechazo`, `motivo_rechazo`, `fecha_hora_retorno`, `penalizacion_calidad` (-10) | único `codigo_retorno` y (hito, fecha) |
| `indicador_desempeno` **(solo inserción)** | `expediente_id`, `codigo_indicador`, `peso_avance_real` (70), `peso_calidad_tecnica` (30), `puntaje_eficiencia`, `huella_inmutable`, `version_formula` †, `entradas` † (`jsonb`) | único código y (expediente, huella); puntaje `0..100` |
| `indicador_retorno` **(solo inserción)** | `indicador_id`, `retorno_id` | única la pareja |
| `indicador_reporte_calidad` **(solo inserción)** | `indicador_id`, `reporte_calidad_id` | única la pareja |

Las dos tablas de unión existen porque un cálculo nunca se reescribe: un mismo retorno participa en cada versión posterior.

## Alertas y Gobierno PMO

| Tabla | Columnas | Llave natural y reglas |
|---|---|---|
| `alerta_operativa` | `hito_etapa_id?`, `desarrollador_id?`, `gestionada_por_id?`, `gestionada_en?` †, `codigo_alerta`, `motivo`, `mensaje_ejecutivo_claro`, `estado`, `emitida_en` †, `clave_antispam` † | único `codigo_alerta`; quién y cuándo van juntos |
| `despacho_notificacion` **(solo inserción)** | `alerta_id`, `codigo_despacho`, `canal`, `destinatario_institucional`, `cifrado_tls_minimo12`, `resultado_entrega`, `registrado_en` † | único código; resultado `Enviada`, `ConmutadaACorreo`, `Suprimida24h`, `EntregaFallida` |
| `usuario_gestion` | `usuario_institucional`, `rol_autorizado`, `filtros_combinados_activos?` | único usuario; rol `Jefe de Desarrollo` o `PMO`. Sin contraseña ni MFA |
| `reporte_trimestral` | `usuario_gestion_id`, `codigo_informe`, `periodo_trimestre`, `total_proyectos_poa`, `total_requerimientos_req`, `total_iniciativas_ini_ti`, `total_incidentes_glpi`, `porcentaje_cumplimiento` †, `certificaciones_a_tiempo`, `certificaciones_atrasadas` | único `codigo_informe` |
| `reporte_indicador` | `reporte_id`, `indicador_id` | única la pareja |

Los tres totales de proyectos separan el atributo `totalProyectosPOA_REQ_INITI`, y los dos de certificaciones, el
derivado `certificacionesATiempoVsAtrasadas`.

`vistaUnicaSoloLectura`, `cierreSesionMenos200ms` (constantes) y `suprimidaAntiSpam24h` (derivado) no se guardan.

## Trabajo sin tarea que luego recibe una

Su evidencia pasa a la tarea (`expediente_id` queda vacío) y el expediente huérfano apunta en `reemplazado_por_id` al de
la tarea. No se borra, y deja de listarse como «sin trazabilidad».

## Retención y depuración (R-09)

En las tablas de la lista, un disparador rechaza cualquier borrado anterior al plazo, lo pida quien lo pida. Las demás tablas
hijas solo se borran en cascada desde una raíz: ni la aplicación ni la depuración tienen permiso directo sobre ellas.

| Tabla | El rol de depuración borra | Antigüedad exigida | Cae en cascada |
|---|---|---|---|
| `expediente_trazabilidad` | sí | 24 meses desde `actualizado_en` | hitos, retornos, cálculos y sus uniones |
| `alerta_operativa` | sí | 24 meses desde `emitida_en` | despachos |
| `actividad_codigo` | sí | 24 meses desde `actualizado_en` | participantes y reportes de calidad |
| `incidente_soporte` | sí | 24 meses desde `actualizado_en` | — |
| `reporte_trimestral` | sí | 24 meses desde `creado_en` | `reporte_indicador` |
| `indicador_desempeno` | solo en cascada | 12 meses desde `creado_en` | uniones |
| `indicador_retorno`, `indicador_reporte_calidad` | solo en cascada | 12 meses desde `creado_en` | — |
| `despacho_notificacion` | solo en cascada | 24 meses desde `registrado_en` | — |

Las uniones hacia `retorno_fallo`, `reporte_calidad` e `indicador_desempeno` desde otra raíz no caen en cascada
(`NO ACTION`): no se puede borrar algo que un cálculo o reporte vigente todavía cita. `depurar_retencion()` (sin
parámetros, usa la hora del servidor) borra en este orden: reportes, expedientes, alertas y evidencia. Salta, sin abortar,
toda raíz con algo aún no vencido: un expediente con un cálculo vigente o citado por un reporte, una alerta con un
despacho vigente y la evidencia que tenga un expediente (propio o de su tarea) o un cálculo que la cite.
`alerta.hito_etapa_id` queda vacío si se borra el hito. Módulos, proyectos, historias, tareas, desarrolladores y
usuarios no se depuran.

## Índices

Una por cada columna de relación (skill `schema-foreign-key-indexes`; las cubiertas por el prefijo de una única no se
repiten) y además:

| Índice | Para |
|---|---|
| `tarea_issue (desarrollador_asignado_id, etapa_actual)`, `tarea_issue (etapa_actual)` | filtros por desarrollador y etapa |
| `expediente_trazabilidad (modulo_financiero_id)` | filtro por módulo |
| `hito_etapa (fecha_hora_ingreso)`, `hito_etapa (fecha_hora_salida)` | filtro por fechas |
| `expediente_trazabilidad (actualizado_en)` | actualización incremental y depuración |
| parcial único `hito_etapa (expediente_id) WHERE fecha_hora_salida IS NULL` | una sola etapa actual |
| `alerta_operativa (clave_antispam, emitida_en DESC)` | ventana de 24 h |

## Estados

- `EstadoAlerta`: la base solo valida el valor; las transiciones son de `031` y `032`.
- `HitoEtapa`: abierto (sin salida) → cerrado. Un retorno cierra el hito y abre otro.
