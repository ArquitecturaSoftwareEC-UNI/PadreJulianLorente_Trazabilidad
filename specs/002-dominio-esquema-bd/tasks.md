# Tasks: Dominio común y esquema de datos

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: obligatorias y **primero** (constitución, Principio VIII): escribirlas, verlas fallar y después implementar.

Rutas desde la raíz del repositorio. `[P]` = puede hacerse en paralelo. Cada fase deja `npm run verificar` en verde.

## Phase 1: Setup

- [x] T001 Condición previa: registrar D-05 a D-08 en `.specify/memory/constitution.md` con el PR `base/*` descrito en `specs/002-dominio-esquema-bd/enmienda-constitucion.md`, integrarlo y traer `main` a la rama
- [X] T002 Agregar `@prisma/client` (dependencia) y `prisma` (desarrollo) 6.19.3 en `backend/package.json` y `package-lock.json`, sin scripts todavía
- [X] T003 Agregar el proyecto `integration` (`test/integration/**/*.spec.ts`, en serie) en `backend/jest.config.cjs`
- [X] T004 Actualizar primero `backend/test/unit/plataformas/proveedores-externos/ejemplo-entorno.spec.ts` y después `.env.example` con las variables nuevas `URL_BASE_DATOS_MIGRACION` y `CLAVE_BASE_DATOS_APLICACION` (R-09); `URL_BASE_DATOS` cambia en T032

## Phase 2: Foundational

- [X] T005 [P] Prueba y clase `ErrorOperacionNoImplementada` en `backend/test/unit/utilitarios/validaciones/operacion-no-implementada.spec.ts` y `backend/src/utilitarios/validaciones/operacion-no-implementada.ts`
- [X] T006 [P] Tipo `Archivo` en `backend/src/utilitarios/reportes/archivo.ts`

## Phase 3: User Story 1 - Vocabulario de dominio único (P1) — MVP

**Goal**: 16 clases, 10 enumeraciones y 40 operaciones declaradas. **Independent Test**: `npm run verificar` en verde.

- [X] T007 [US1] Prueba de inventario en `backend/test/unit/dominios/inventario.spec.ts`: clases, atributos del diccionario con lectura pública, valores exactos de las enumeraciones y 40 operaciones que fallan explícitamente, según `contracts/operaciones-dominio.md`
- [X] T008 [US1] Prueba de tipos en `backend/test/unit/dominios/firmas.spec.ts`: parámetros y retornos de las 40 operaciones y constructores que rechazan atributos derivados (`@ts-expect-error`), comprobados por `npm run tipos`
- [X] T009 [P] [US1] Las 10 enumeraciones de `data-model.md` «Enumeraciones» en `backend/src/dominios/{planificacion-poa,ejecucion-tecnica,trazabilidad-metricas,alertas-gobierno-pmo}/enumeraciones.ts`
- [X] T010 [US1] Tipos abstractos `ExpedienteConsolidable`, `EvidenciaCodigo` e `IncidenteReferenciado` (R-03; una tarea admite varios incidentes, D-08) en `backend/src/dominios/planificacion-poa/asociaciones.ts`
- [X] T011 [P] [US1] `ModuloFinanciero`, `ProyectoPOA`, `HistoriaSpec` y `TareaIssue` (un archivo por clase) en `backend/src/dominios/planificacion-poa/`
- [X] T012 [P] [US1] `Desarrollador`, `ActividadCodigo` (tipo de commit opcional), `IncidenteSoporte` (responsable opcional) y `ReporteCalidad` en `backend/src/dominios/ejecucion-tecnica/`
- [X] T013 [US1] `ExpedienteTrazabilidad` (con `0..1` `TareaIssue`, D-04), `HitoEtapa`, `RetornoFallo` e `IndicadorDesempeno` en `backend/src/dominios/trazabilidad-metricas/`
- [X] T014 [US1] `AlertaOperativa`, `DespachoNotificacion`, `usuario-gestion.ts` y `ReporteTrimestral` en `backend/src/dominios/alertas-gobierno-pmo/`
- [X] T015 [US1] Ejecutar `npm run verificar` y confirmar 0 violaciones de capas

## Phase 4: User Story 2 - Guardar sin duplicados y todo o nada (P1)

**Goal**: esquema con llaves naturales y reglas. **Independent Test**: repetir y romper un lote contra la base.

- [X] T016 [US2] Apoyo de pruebas que crea, migra y borra la base `trazabilidad_pruebas` con `URL_BASE_DATOS_MIGRACION` en `backend/test/integration/apoyo/base-de-datos.ts`
- [X] T017 [P] [US2] Pruebas en `backend/test/integration/plataformas/postgres/llaves.spec.ts`: llaves naturales; multiplicidades y composiciones (un expediente por tarea, un hito abierto, y cascadas y `NO ACTION` con registros fechados fuera de la retención); expediente sin tarea repetido y reemplazado; lote revertido por conflicto; y lote con dos tickets en una tarea, un ticket sin responsable y un commit sin tipo que se guarda entero (D-08)
- [X] T018 [P] [US2] Pruebas de rechazo de rangos, de `anonimizado_lopdp = false` y de cada `CHECK` de enumeración igual a la del dominio en `backend/test/integration/plataformas/postgres/reglas.spec.ts`
- [X] T019 [P] [US2] Pruebas de inventario sin columnas de cédula, cuenta, correo, contraseña o MFA y de uso de índices para desarrollador, módulo, etapa y fechas (`enable_seqscan = off`) en `backend/test/integration/plataformas/postgres/columnas-indices.spec.ts`
- [X] T020 [P] [US2] Prueba de deriva (`prisma migrate diff` entre migraciones y esquema vacío, con base sombra) en `backend/test/integration/plataformas/postgres/deriva.spec.ts`
- [X] T021 [US2] Modelos de Planificación POA, con sus relaciones, únicos, opcionales e índices de `data-model.md`, en `backend/src/plataformas/postgres/schema.prisma`: `modulo_financiero.codigo_modulo`, `modulo_financiero.nombre_core`; `proyecto_poa.modulo_financiero_id`, `proyecto_poa.codigo_poa`, `proyecto_poa.nombre_proyecto`, `proyecto_poa.prioridad_estrategica`, `proyecto_poa.avance_planificado_vs_real`, `proyecto_poa.fecha_inicio`, `proyecto_poa.fecha_fin`; `historia_spec.proyecto_poa_id`, `historia_spec.codigo_spec`, `historia_spec.tipo_requerimiento`, `historia_spec.horas_estimadas_base`, `historia_spec.fecha_compromiso`, `historia_spec.porcentaje_cumplimiento`; `tarea_issue.historia_spec_id`, `tarea_issue.desarrollador_asignado_id`, `tarea_issue.codigo_issue`, `tarea_issue.complejidad`, `tarea_issue.etapa_actual`, `tarea_issue.porcentaje_reportado`, `tarea_issue.avance_real_verificado`
- [X] T022 [US2] Modelos de Ejecución Técnica en `backend/src/plataformas/postgres/schema.prisma` según `data-model.md`: `desarrollador.codigo_desarrollador`, `desarrollador.nombre_completo`, `desarrollador.capacidad_base_semanal`, `desarrollador.horas_efectivas_semana`, `desarrollador.semaforo`; `actividad_codigo.tarea_issue_id`, `actividad_codigo.expediente_id`, `actividad_codigo.hash_commit`, `actividad_codigo.rama_activa`, `actividad_codigo.codigo_merge_request`, `actividad_codigo.tipo_commit`, `actividad_codigo.mr_aprobado`, `actividad_codigo.pipeline_cicd_exitoso`; `actividad_desarrollador.actividad_codigo_id`, `actividad_desarrollador.desarrollador_id`, `actividad_desarrollador.rol`; `incidente_soporte.tarea_issue_id`, `incidente_soporte.expediente_id`, `incidente_soporte.desarrollador_id`, `incidente_soporte.codigo_glpi`, `incidente_soporte.es_critico_core_financiero`, `incidente_soporte.activo`, `incidente_soporte.horas_estimadas_manual`; `reporte_calidad.actividad_codigo_id`, `reporte_calidad.codigo_analisis`, `reporte_calidad.bugs_criticos_abiertos`, `reporte_calidad.vulnerabilidades_abiertas`, `reporte_calidad.fecha_inspeccion`
- [X] T023 [US2] Modelos de Trazabilidad y Métricas en `backend/src/plataformas/postgres/schema.prisma` según `data-model.md`: `expediente_trazabilidad.modulo_financiero_id`, `expediente_trazabilidad.tarea_issue_id`, `expediente_trazabilidad.codigo_expediente`, `expediente_trazabilidad.llave_natural_compuesta`, `expediente_trazabilidad.estado_sincronizacion`, `expediente_trazabilidad.anonimizado_lopdp`, `expediente_trazabilidad.tiene_brecha_evidencia`, `expediente_trazabilidad.reemplazado_por_id`; `hito_etapa.expediente_id`, `hito_etapa.etapa_oficial`, `hito_etapa.fecha_hora_ingreso`, `hito_etapa.fecha_hora_salida`, `hito_etapa.dias_habiles_permanencia`; `retorno_fallo.hito_etapa_id`, `retorno_fallo.codigo_retorno`, `retorno_fallo.etapa_origen_rechazo`, `retorno_fallo.motivo_rechazo`, `retorno_fallo.fecha_hora_retorno`, `retorno_fallo.penalizacion_calidad`; `indicador_desempeno.expediente_id`, `indicador_desempeno.codigo_indicador`, `indicador_desempeno.peso_avance_real`, `indicador_desempeno.peso_calidad_tecnica`, `indicador_desempeno.puntaje_eficiencia`, `indicador_desempeno.huella_inmutable`, `indicador_desempeno.version_formula`, `indicador_desempeno.entradas`; `indicador_retorno.indicador_id`, `indicador_retorno.retorno_id`; `indicador_reporte_calidad.indicador_id`, `indicador_reporte_calidad.reporte_calidad_id`
- [X] T024 [US2] Modelos de Alertas y Gobierno PMO en `backend/src/plataformas/postgres/schema.prisma` según `data-model.md`: `alerta_operativa.hito_etapa_id`, `alerta_operativa.desarrollador_id`, `alerta_operativa.gestionada_por_id`, `alerta_operativa.gestionada_en`, `alerta_operativa.codigo_alerta`, `alerta_operativa.motivo`, `alerta_operativa.mensaje_ejecutivo_claro`, `alerta_operativa.estado`, `alerta_operativa.emitida_en`, `alerta_operativa.clave_antispam`; `despacho_notificacion.alerta_id`, `despacho_notificacion.codigo_despacho`, `despacho_notificacion.canal`, `despacho_notificacion.destinatario_institucional`, `despacho_notificacion.cifrado_tls_minimo12`, `despacho_notificacion.resultado_entrega`, `despacho_notificacion.registrado_en`; `usuario_gestion.usuario_institucional`, `usuario_gestion.rol_autorizado`, `usuario_gestion.filtros_combinados_activos`; `reporte_trimestral.usuario_gestion_id`, `reporte_trimestral.codigo_informe`, `reporte_trimestral.periodo_trimestre`, `reporte_trimestral.total_proyectos_poa`, `reporte_trimestral.total_requerimientos_req`, `reporte_trimestral.total_iniciativas_ini_ti`, `reporte_trimestral.total_incidentes_glpi`, `reporte_trimestral.porcentaje_cumplimiento`, `reporte_trimestral.certificaciones_a_tiempo`, `reporte_trimestral.certificaciones_atrasadas`; `reporte_indicador.reporte_id`, `reporte_indicador.indicador_id`. En todas las tablas, `id` y `creado_en`; `actualizado_en` en las mutables
- [X] T025 [US2] Migración inicial en `backend/src/plataformas/postgres/migrations/0001_base/migration.sql` con el índice parcial de hito abierto y, a mano, las reglas `CHECK` de `data-model.md`: `modulo_financiero.nombre_core`, `historia_spec.tipo_requerimiento`, `tarea_issue.complejidad`, `tarea_issue.etapa_actual`, `desarrollador.semaforo`, `actividad_codigo.tipo_commit`, `expediente_trazabilidad.estado_sincronizacion`, `hito_etapa.etapa_oficial`, `retorno_fallo.etapa_origen_rechazo`, `alerta_operativa.motivo`, `alerta_operativa.estado`, `despacho_notificacion.canal`, `actividad_desarrollador.rol`, `despacho_notificacion.resultado_entrega`, `usuario_gestion.rol_autorizado`, `historia_spec.horas_estimadas_base`, `historia_spec.porcentaje_cumplimiento`, `tarea_issue.porcentaje_reportado`, `tarea_issue.avance_real_verificado`, `desarrollador.capacidad_base_semanal`, `reporte_calidad.bugs_criticos_abiertos`, `reporte_calidad.vulnerabilidades_abiertas`, `indicador_desempeno.puntaje_eficiencia`, `indicador_desempeno.peso_avance_real`, `indicador_desempeno.peso_calidad_tecnica`, `retorno_fallo.penalizacion_calidad`, `hito_etapa.fecha_hora_salida`, `expediente_trazabilidad.anonimizado_lopdp`, `expediente_trazabilidad.reemplazado_por_id`, `actividad_codigo.expediente_id`, `incidente_soporte.expediente_id`, `alerta_operativa.gestionada_en`
- [X] T026 [US2] Con el esquema ya creado, agregar los scripts `generar`, `pretipos`, `prepruebas`, `preintegracion`, `precompilar` y `pruebas:integracion` en `backend/package.json` y `package.json` (R-12)
- [X] T027 [US2] Instalar `openssl`, generar el cliente en la compilación y copiar `node_modules/.prisma` a la imagen final en `backend/Dockerfile` (R-12)
- [X] T028 [US2] Cliente con conexión perezosa y cierre ordenado en `backend/src/plataformas/postgres/cliente.ts`, registrado en `postgres.modulo.ts`; comprobar que `backend/test/unit/iniciar.spec.ts` y `npm run verificar` siguen en verde sin base

## Phase 5: User Story 3 - Historial que no se puede reescribir (P2)

**Goal**: solo inserción y retención. **Independent Test**: modificar y borrar con la aplicación, depuración y propietario.

- [X] T029 [US3] Pruebas en `backend/test/integration/plataformas/postgres/solo-insercion.spec.ts` con registros fechados en el pasado: rechazo de `UPDATE` en historial y de todo `DELETE` de la aplicación; rechazo de borrar dentro del plazo de `data-model.md` «Retención» con cualquier identidad; y `depurar_retencion()` borra solo lo vencido, sin tocar lo que un reporte o cálculo vigente cita
- [X] T030 [US3] Roles, permisos, disparadores de solo inserción y antigüedad mínima, y función `depurar_retencion()` sin parámetros (R-09) en `backend/src/plataformas/postgres/migrations/0002_solo_insercion/migration.sql`
- [X] T031 [US3] Migrar y crear el usuario `trazabilidad_aplicacion` sin escribir claves en SQL ni en logs en `backend/src/plataformas/postgres/preparar.ts`, con el script `bd:preparar` en `backend/package.json` y `package.json`
- [X] T032 [US3] Actualizar primero `backend/test/unit/plataformas/proveedores-externos/ejemplo-entorno.spec.ts` y después `URL_BASE_DATOS` para usar `trazabilidad_aplicacion` en `.env.example` y `docker-compose.yml`

## Phase 6: User Story 4 - Puertos de persistencia (P2)

**Goal**: los dominios no conocen el almacenamiento. **Independent Test**: la misma batería pasa en memoria y en la base.

- [X] T033 [US4] Batería de las 7 garantías de `contracts/puertos-persistencia.md` (incluidos el filtro combinado y los bordes del periodo) en `backend/test/unit/utilitarios/persistencia/contrato.ts`, ejecutada por `backend/test/unit/utilitarios/persistencia/memoria.spec.ts` y `backend/test/integration/utilitarios/persistencia/prisma.spec.ts`
- [X] T034 [US4] Registros planos de las 20 tablas en `backend/src/utilitarios/persistencia/registros.ts`
- [X] T035 [US4] Puertos (con `Rango`, `Criterio` y `RepositorioExpedientes.filtrar`) y errores sin valores de datos en `backend/src/utilitarios/persistencia/repositorio.puerto.ts` y `errores.ts`
- [X] T036 [P] [US4] Implementación en memoria en `backend/src/utilitarios/persistencia/memoria/`
- [X] T037 [P] [US4] Implementación con Prisma (upsert por llave natural, filtro, transacción de 60 s, traducción de errores) en `backend/src/utilitarios/persistencia/prisma/`
- [X] T038 [US4] Proveer y exportar `IRepositorioConsolidado` en `backend/src/utilitarios/persistencia/persistencia.modulo.ts`

## Phase 7: User Story 5 - Datos ficticios (P2)

**Goal**: semilla repetible con todos los casos. **Independent Test**: sembrar dos veces una base vacía.

- [X] T039 [US5] Pruebas en `backend/test/integration/plataformas/postgres/semilla.spec.ts`: casos de FR-015, repetición sin duplicados, entradas del caso 97, `--volumen 5000` y rechazo en producción
- [X] T040 [P] [US5] Prueba de SC-006 en `backend/test/unit/plataformas/postgres/sin-datos-personales.spec.ts`: ninguna semilla ni prueba contiene cédulas, números de cuenta o correos particulares
- [X] T041 [US5] Casos ficticios con fecha de referencia 2026-12-18 en `backend/src/plataformas/postgres/semilla/casos.ts`
- [X] T042 [US5] Carga repetible, volumen y guarda de producción en `backend/src/plataformas/postgres/semilla/sembrar.ts`, con el script `bd:sembrar` en `backend/package.json` y `package.json`

## Phase 8: Polish

- [X] T043 [P] Trabajo `base-de-datos` (PostgreSQL 16 de servicio, `pruebas:integracion`) en `.github/workflows/controles.yml`
- [X] T044 [P] Guía local en `README.md`: actualizar el `.env`, `bd:preparar`, `bd:sembrar` y `pruebas:integracion`
- [X] T045 Seguir `specs/002-dominio-esquema-bd/quickstart.md` completo, incluido `npm run entorno:probar` (con Docker en la máquina remota) y SC-005
- [X] T046 Ejecutar `npm run verificar`, `npm run pruebas:integracion` y `/speckit-converge`

## Dependencies

Setup → Foundational → US1 → US2 → US3 → US4 → US5 → Polish.

- US1 no necesita base de datos.
- Los scripts que generan el cliente (T026) y la imagen (T027) van después del esquema (T021 a T024).
- `URL_BASE_DATOS` cambia de usuario (T032) después de poder crearlo (T031).
- US4 y US5 necesitan el esquema de US2 y los permisos de US3.

## Parallel Opportunities

- US1: T011 y T012 tras T009 y T010.
- US2: T017 a T020 (4 archivos de prueba).
- US4: T036 y T037, tras T034 y T035.
- Polish: T043 y T044.

## Implementation Strategy

1. **MVP**: Phases 1–3. Los lotes ya tienen nombres y firmas.
2. Phase 4 y 5: datos íntegros.
3. Phase 6 y 7: puertos y semilla. Solo entonces `002` queda listo para `base-v1`.

## Phase 9: Convergence

- [ ] T047 [US4] Escribir primero, y ver fallar, una prueba en `backend/test/integration/utilitarios/persistencia/planes-filtrar.spec.ts`: con 5.000 registros e hitos ya cerrados repartidos en el tiempo, los planes de las consultas que `filtrar` emite de verdad, con un desarrollador o un periodo que selecciona pocos, no leen todas las filas de `expediente_trazabilidad`, `tarea_issue` ni `hito_etapa`. La prueba de T019 solo cubre consultas escritas a mano sobre una base vacía per FR-012 (partial)
- [ ] T048 [US4] Reescribir la condición por desarrollador de `filtrar` en `backend/src/utilitarios/persistencia/prisma/repositorio-prisma.ts`: el «o» entre la tarea asignada, el autor del commit y el responsable del ticket cruza tablas unidas y obliga a leer 5.019 expedientes para devolver 200. Sin cambiar el puerto ni los resultados (la batería del contrato sigue en verde) per FR-012 (partial)
- [ ] T049 [US4] Antes de `base-v1`, indexar `hito_etapa (fecha_hora_salida)` con una migración nueva y en `backend/src/plataformas/postgres/schema.prisma`, y añadirlo a «Índices» de `data-model.md`: un periodo de una semana que devuelve 84 expedientes lee hoy casi todos los hitos per FR-012 (partial)
