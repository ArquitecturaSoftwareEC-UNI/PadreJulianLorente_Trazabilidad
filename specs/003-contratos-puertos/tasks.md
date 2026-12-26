# Tasks: Contratos y puertos compartidos

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: obligatorias y **primero** (constitución, Principio VIII): escribirlas, verlas fallar y después implementar.

Rutas desde la raíz del repositorio. `[P]` = puede hacerse en paralelo. Cada fase deja `npm run verificar` en verde.

## Phase 1: Setup

- [X] T001 Condición previa: integrar en `main` el PR `base/enmienda-constitucion-1.2.0` (D-09) y traer `main` a la rama
- [X] T002 Agregar `bullmq` 5.81.6 e `ioredis` 5.11.1 (versiones exactas, aprobadas por el Líder) en `backend/package.json` y `package-lock.json`
- [X] T003 [P] Servicio `colas` (imagen de `docker-compose.yml`) en el trabajo `base-de-datos` de `.github/workflows/controles.yml`, para probar el bus contra Valkey

## Phase 2: Foundational

- [X] T004 Actualizar primero `backend/test/unit/plataformas/proveedores-externos/{configuracion,ejemplo-entorno}.spec.ts` y después `backend/src/plataformas/proveedores-externos/configuracion.ts`, `.env.example` y `docker-compose.yml` con las variables de `contracts/puertos-salida.md` «Configuración nueva»
- [X] T005 Prueba en `backend/test/unit/plataformas/proveedores-externos/modulo.spec.ts` y proveedor global de la configuración validada y del nombre del proceso en `proveedores-externos.modulo.ts`, `backend/src/modulo-raiz.ts`, `iniciar.ts`, `main-api.ts` y `main-worker.ts`, sin cambiar `GET /estado`
- [X] T006 Prueba y fábrica de conexiones a Valkey (una por uso, perezosas, cerradas al apagar) en `backend/test/unit/plataformas/valkey-redis/conexion.spec.ts` y `backend/src/plataformas/valkey-redis/`
- [X] T007 Agregar a `congelado` de `.github/controles/mapa-fronteras.json` las rutas de `contracts/puertos-salida.md` «Fronteras», con casos nuevos en `.github/controles/fronteras.test.mjs`, y actualizar `AGENTS.md` §7.4

**Checkpoint**: configuración, conexiones y fronteras listas.

## Phase 3: User Story 1 - Extracción con contrato único y fuentes simuladas (P1) — MVP

**Goal**: el puerto de las 4 fuentes, sus lotes, los simuladores y el almacenamiento de los datos nuevos.
**Independent Test**: cada fuente simulada devuelve su lote o su fallo, y lo extraído tiene dónde guardarse.

- [X] T008 [P] [US1] Prueba de los 4 esquemas de lote (válido, campo ausente = `null`, `enlaceOrigen` no `http(s)` o con clave = `null`, error que no repite el valor recibido) en `backend/test/unit/utilitarios/integracion-externa/contratos/lotes.spec.ts`
- [X] T009 [US1] Puerto `IExtractorSoloLectura`, tokens y los 4 lotes de `contracts/extraccion-fuentes.md` en `backend/src/utilitarios/integracion-externa/contratos/`
- [X] T010 [US1] Prueba común del puerto para los 4 simuladores y sus 7 escenarios (reintentos, `3` como máximo, ningún método de escritura, lotes válidos; `datosPersonales` en asuntos, motivos, mensajes y nombres de proyecto y rama) en `backend/test/unit/utilitarios/integracion-externa/simuladores.spec.ts`
- [X] T011 [US1] Los 4 simuladores y sus datos ficticios, con los códigos de la semilla, en `backend/src/utilitarios/integracion-externa/simuladores/`
- [X] T012 [US1] Enlazar los tokens a los simuladores con `FUENTES=simuladas` en `backend/src/utilitarios/integracion-externa/integracion-externa.modulo.ts`, con su prueba en `backend/test/unit/utilitarios/integracion-externa/modulo.spec.ts`
- [X] T013 [US1] Actualizar primero `backend/test/unit/dominios/{inventario,firmas}.spec.ts` y después las clases en `backend/src/dominios/` según `data-model.md` «Dominio»: `TareaIssue.{asunto,horasEstimadas,fechaInicio,fechaFin,predecesoras,complejidad}`, `HistoriaSpec.{horasEstimadasBase,fechaCompromiso}`, `IncidenteSoporte.asunto`, `ActividadCodigo.{repositorio,revisionPendiente}`, sin operaciones nuevas
- [X] T014 [US1] Ampliar primero `backend/test/unit/utilitarios/persistencia/contrato.ts` (campos nuevos y opcionales, listas comparadas por contenido, `sincronizaciones` por `fuente`)
- [X] T015 [US1] Actualizar primero las pruebas de integración en `backend/test/integration/` (`plataformas/postgres/{columnas-indices,deriva,reglas,semilla,solo-insercion}.spec.ts`, `utilitarios/persistencia/prisma.spec.ts` y `apoyo/`) para `data-model.md`; verlas fallar
- [X] T016 [US1] Migración `0004_linea_base` y `schema.prisma` en `backend/src/plataformas/postgres/` según `data-model.md`: `tarea_issue.{asunto,horas_estimadas,fecha_inicio,fecha_fin,predecesoras,enlace_origen,complejidad}`, `historia_spec.{horas_estimadas_base,fecha_compromiso,enlace_origen}`, `proyecto_poa.enlace_origen`, `incidente_soporte.{asunto,enlace_origen}`, `actividad_codigo.{repositorio,revision_pendiente,enlace_origen}`, `reporte_calidad.enlace_origen`, `alerta_operativa.{criticidad,modulo_financiero_id}`, `sincronizacion_fuente.{fuente,ultima_consolidacion,ultimo_intento,resultado_ultimo_intento,usa_respaldo}`, con `CHECK`, índices y permisos
- [X] T017 [US1] Registros, tabla nueva y comparación de listas en `backend/src/utilitarios/persistencia/{registros,tablas,repositorio.puerto}.ts`, `memoria/` y `prisma/`
- [X] T018 [US1] Ampliar `backend/src/plataformas/postgres/semilla/` según `data-model.md` «Semilla»

**Checkpoint**: `010`, `012` y `020`–`022` ya pueden trabajar contra los lotes y la semilla.

## Phase 4: User Story 2 - Contrato de las consultas web (P1)

**Goal**: esquemas, tipos, OpenAPI, ejemplos y servidor de ejemplo de `contracts/api-web.md`.
**Independent Test**: cada operación responde en el servidor de ejemplo y sus ejemplos cumplen el contrato.

- [X] T019 [US2] Prueba en `backend/test/unit/utilitarios/contratos/contratos.spec.ts`: las 10 operaciones; **cada respuesta declarada** (válida, vacía y error, incluidos los 3 errores comunes) tiene ejemplo válido contra su esquema; errores solo con `codigo`; códigos de catálogo iguales a las enumeraciones del dominio; `enlaces` solo `http(s)`; sin nombres de tabla ni campos internos
- [X] T020 [US2] Envoltorio de error, códigos de catálogo, lista de operaciones y ejemplos de errores comunes en `backend/src/utilitarios/contratos/{comun,rutas}.ts` y `backend/openapi/ejemplos/`
- [X] T021 [P] [US2] Esquemas y todas las variantes del tablero, su actualización y el filtrado en `backend/src/utilitarios/contratos/{tablero,filtrado}.ts` y `backend/openapi/ejemplos/`
- [X] T022 [P] [US2] Esquemas y todas las variantes de la auditoría en `backend/src/utilitarios/contratos/auditoria.ts` y `backend/openapi/ejemplos/`
- [X] T023 [P] [US2] Esquemas y todas las variantes de alertas en `backend/src/utilitarios/contratos/alertas.ts` y `backend/openapi/ejemplos/`
- [X] T024 [P] [US2] Esquemas y todas las variantes del reporte en `backend/src/utilitarios/contratos/reportes.ts` y `backend/openapi/ejemplos/`
- [X] T025 [US2] Prueba de desvío en `backend/test/unit/utilitarios/contratos/openapi.spec.ts`; armado del documento en `backend/src/utilitarios/contratos/openapi.ts`; `backend/scripts/generar-openapi.mjs` (sobre lo compilado en `dist/`) y script `openapi:generar` en `backend/package.json`; versionar `backend/openapi/openapi.json`
- [X] T026 [P] [US2] Prueba y `flujoDeEventos(suscribir)` (libera la suscripción al cerrar) en `backend/test/unit/utilitarios/contratos/flujo.spec.ts` y `backend/src/utilitarios/contratos/flujo.ts`
- [X] T027 [US2] Prueba y servidor de ejemplo con `node:http` en `backend/test/unit/utilitarios/contratos/api-ejemplo.spec.ts` y `backend/scripts/api-ejemplo.mjs`; script `api:ejemplo` en `package.json`
- [X] T028 [US2] Tipos para la web (`import type`) en `frontend/src/contratos/index.ts`, `urlApi` en `frontend/src/contratos/api.ts` y traducción de cada código en `frontend/src/textos/dominio.ts`; pruebas en `backend/test/unit/utilitarios/contratos/{textos-dominio,url-api}.spec.ts` (ningún código sin texto) y compilación de la imagen web comprobada
- [X] T029 [US2] Ampliar `backend/test/unit/plataformas/postgres/sin-datos-personales.spec.ts` para revisar también `backend/openapi` y `backend/src/utilitarios/integracion-externa/simuladores` (SC-006)

**Checkpoint**: `023`, `030`, `013`, `032` y `033` pueden construir su pantalla sin esperar datos.

## Phase 5: User Story 3 - Aviso de fin de ciclo (P1)

**Goal**: `CicloConsolidadoEvento` entre procesos, por cola para alertas y por difusión para el tablero.
**Independent Test**: con dos instancias, las dos reciben el aviso del tablero y una sola procesa el de alertas.

- [X] T030 [US3] Prueba común de las 7 garantías de `contracts/eventos.md` en `backend/test/unit/utilitarios/notificaciones/eventos/contrato-bus.ts`, ejecutada sobre memoria en `bus-memoria.spec.ts`
- [X] T031 [US3] `CicloConsolidadoEvento`, `IBusEventosDominio` y bus en memoria en `backend/src/utilitarios/notificaciones/eventos/`
- [X] T032 [US3] La misma prueba contra Valkey (dos instancias, suscriptor caído, conexión perdida y recuperada) en `backend/test/integration/utilitarios/notificaciones/bus-valkey.spec.ts`
- [X] T033 [US3] Bus sobre Valkey (cola `alertas`, difusión `tablero`) y `ModuloEventos` en `backend/src/utilitarios/notificaciones/eventos/`, exportado por `notificaciones.modulo.ts`; `backend/test/unit/iniciar.spec.ts` sigue verde sin Valkey

**Checkpoint**: `012`, `030` y `031` pueden trabajar por separado.

## Phase 6: User Story 4 - Canales, documentos y privacidad con sustitutos (P2)

**Goal**: 3 puertos sin proveedor. **Independent Test**: cada flujo alterno se provoca con el sustituto.

- [X] T034 [P] [US4] Prueba, `IPasarelaNotificaciones` y sustituto de `contracts/puertos-salida.md` en `backend/test/unit/utilitarios/notificaciones/pasarela.spec.ts` y `backend/src/utilitarios/notificaciones/`
- [X] T035 [P] [US4] Prueba, `IGeneradorReportes` y sustituto en `backend/test/unit/utilitarios/reportes/generador.spec.ts` y `backend/src/utilitarios/reportes/`
- [X] T036 [P] [US4] Prueba, `IServicioPrivacidad` y sustituto (incluido «no garantizado») en `backend/test/unit/utilitarios/seguridad/privacidad.spec.ts` y `backend/src/utilitarios/seguridad/`
- [X] T037 [US4] Prueba en `backend/test/architecture/estructura.spec.ts`: ningún módulo de la aplicación enlaza el sustituto de privacidad

## Phase 7: Polish

- [X] T038 [P] `README.md`: servidor de ejemplo, simuladores, variables nuevas y cómo regenerar OpenAPI
- [X] T039 Recorrer `quickstart.md` y la lista de cierre de `AGENTS.md` §7.7; `npm run verificar` y `npm run pruebas:integracion` en verde
- [ ] T040 Revisión cruzada de los contratos con Alex y Luis en el PR, antes de etiquetar `base-v1`

## Dependencias

- Phase 1 → 2 → historias. **T001 bloquea** T009 en adelante; T002 bloquea T006, T032 y T033.
- US1: T008 → T009 → T010 → T011 → T012; T013 → T014 → T015 → T016 → T017 → T018. Los simuladores (T011) reutilizan los códigos que ya tiene la semilla.
- US2 depende de Phase 2; T019 → T020 → T021–T024 → T025 → T027, T028; T029 necesita T011 y T021–T024.
- US3 depende de T006; usa el tipo `Fuente` de T009.
- US4 solo depende de Phase 2.

## En paralelo

- US1: T008 con T013. US2: T021, T022, T023, T024 y T026. US4: T034, T035 y T036.
- US2 y US4 pueden avanzar a la vez que US1.

## Estrategia

1. **MVP**: Setup + Foundational + US1 (desbloquea el Lote 2 y los specs `010`–`012`).
2. US2 (desbloquea pantallas y Lote 3) → US3 → US4.
3. Un solo PR al cerrar, porque `base-v1` exige el conjunto.

## Cobertura de los requisitos de la spec

| Requisito | Tareas | Requisito | Tareas |
|---|---|---|---|
| FR-001 | T009, T010 | FR-017 | T025, T028 |
| FR-002 | T008, T009 | FR-018 | T021 |
| FR-003 | T008, T009, T016 | FR-019 | T019, T028 |
| FR-004 | T008, T009 | FR-020 | T034 |
| FR-005 | T008, T009 | FR-021 | T035 |
| FR-006 | T008, T009 | FR-022 | T036, T037 |
| FR-007 | T009, T010 | FR-023 | T007 |
| FR-008 | T011, T012, T018 | FR-024 | T002, T004, T006 |
| FR-009 | T030, T031 | FR-025 | T013–T018 |
| FR-010 | T030, T032, T033 | FR-026 | T010, T036 |
| FR-011 | T030, T031 | FR-027 | T013, T016, T021 |
| FR-012 | T030 | FR-028 | T008, T016–T019, T022 |
| FR-013 | T014–T017 | FR-029 | T016–T018, T023 |
| FR-014 | T019–T024 | FR-030 | T013, T015–T018, T021 |
| FR-015 | T019, T020, T025 | FR-031 | T028 |
| FR-016 | T020–T024, T027 | SC-001..005 | T010, T019, T027, T007, T039 |
| | | SC-006 | T029 |

## Phase 8: Convergence

- [X] T041 Impedir que el mensaje y la traza del error de un manejador de alertas se guarden en Valkey, con prueba de integración, en `backend/src/utilitarios/notificaciones/eventos/bus-valkey.ts` per FR-012 (partial)
- [X] T042 Añadir una divergencia entre autor y asignado a `backend/openapi/ejemplos/auditarExpediente.brecha.json` per SC-003, CU-06 3a (partial)
- [X] T043 Exponer `content-disposition` a la web de otro origen en `backend/scripts/api-ejemplo.mjs`, con su prueba, per FR-016, contracts/api-web.md «Reporte» (partial)
