# Tasks: Base del monorepo y controles de calidad

**Input**: documentos de diseño en `specs/001-monorepo-calidad/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: obligatorios y antes del código (Principio VIII). Cada prueba DEBE fallar antes de implementar.

**Format**: `[ID] [P?] [Story?] Descripción con ruta`. `[P]` = otro archivo y sin dependencias pendientes.

## Phase 1: Setup

**Purpose**: repositorio instalable con versiones fijas

- [X] T001 Crear `package.json` raíz con workspaces `backend` y `frontend`, `engines.node` en `22.x` y los comandos de `contracts/controles.md` y `quickstart.md`; crear `.nvmrc` con `22` y `.npmrc` con `engine-strict=true` y `save-exact=true` (FR-008)
- [X] T002 [P] Crear `.gitattributes` con `eol=lf` solo para `backend/`, `frontend/`, `.github/` y los archivos nuevos de la raíz (FR-009)
- [X] T003 [P] Crear `backend/package.json`, `backend/tsconfig.json` (estricto), `backend/tsconfig.build.json`, `backend/nest-cli.json` y `backend/jest.config.cjs` con las dependencias de `plan.md` y dos proyectos de Jest separados, `unit` y `architecture`, según el reparto de `contracts/controles.md`
- [X] T004 [P] Crear `frontend/package.json`, `frontend/tsconfig.json` y `frontend/next.config.ts` con `output: 'export'` (R-04)
- [X] T005 Instalar con Node 22 y generar el único `package-lock.json` en la raíz; comprobar que `npm ci` funciona y que otra versión de Node se rechaza (FR-008)
- [X] T006 Crear `eslint.config.mjs`, `.prettierrc.json` y `.prettierignore`, sin revisar `docs/`, `prototipo/`, `.claude/`, `.agents/`, `.specify/` ni `specs/`

---

## Phase 2: Foundational

**Purpose**: árbol del proyecto y configuración, que usan todas las historias

- [X] T007 [P] Escribir la prueba `backend/test/architecture/estructura.spec.ts`: existen las 4 carpetas de dominio, `filtrado-tablero`, las 7 de utilitarios, las 3 de plataformas y las 4 áreas web, y el módulo raíz registra los módulos de backend (FR-001)
- [X] T008 [P] Escribir la prueba `backend/test/unit/plataformas/proveedores-externos/configuracion.spec.ts` con los valores límite de cada campo de `data-model.md`: puertos 0, 1, 65535 y 65536; espera 10000 y 10001; reintentos 3 y 4; intervalo 5 y 1 en `local`, y 1 en `produccion` (FR-011)
- [X] T009 [P] Crear un módulo vacío por dominio en `backend/src/dominios/*/`, con los nombres de `plan.md`, y `backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/filtrado-tablero.modulo.ts`, ya importado por `ModuloAlertasYGobiernoPMO`
- [X] T010 [P] Crear un módulo vacío por utilitario en `backend/src/utilitarios/*/`
- [X] T011 [P] Crear un módulo vacío por plataforma en `backend/src/plataformas/*/`
- [X] T012 [P] Crear `textos.ts` en `frontend/src/{tablero,filtros,auditoria,alertas-reportes}/` y unirlos en `frontend/src/textos/catalogo.ts`
- [X] T013 Crear `backend/src/modulo-raiz.ts`, que registra los módulos de T009 a T011; la prueba T007 pasa
- [X] T014 Implementar `backend/src/plataformas/proveedores-externos/configuracion.ts` según `data-model.md` `ConfiguracionEntorno.ENTORNO`, `data-model.md` `ConfiguracionEntorno.PUERTO_API`, `data-model.md` `ConfiguracionEntorno.PUERTO_WORKER`, `data-model.md` `ConfiguracionEntorno.URL_BASE_DATOS`, `data-model.md` `ConfiguracionEntorno.URL_COLAS`, `data-model.md` `ConfiguracionEntorno.INTERVALO_SINCRONIZACION_MINUTOS`, `data-model.md` `ConfiguracionEntorno.LIMITE_ESPERA_EXTERNA_MS` y `data-model.md` `ConfiguracionEntorno.REINTENTOS_EXTERNOS`; la prueba T008 pasa
- [X] T015 Crear `.env.example` con todas las variables de `data-model.md`, incluidas las del entorno de contenedores, con `localhost` por defecto, un comentario sobre qué cambiar para un Docker remoto y solo valores ficticios (FR-012, FR-022)

**Checkpoint**: `npm ci` y las pruebas T007 y T008 en verde

---

## Phase 3: User Story 1 - Levantar el sistema en un equipo nuevo (P1) 🎯 MVP

**Goal**: los cinco servicios operativos con 2 comandos

**Independent Test**: `npm run entorno:probar`

### Tests

- [X] T016 [P] [US1] Escribir la prueba `backend/test/unit/iniciar.spec.ts`: la API y el worker responden `/estado` según `contracts/estado-http.md`, sin campos extra ni `X-Powered-By`; otra ruta da `404`; cerrar la aplicación libera el puerto (FR-002 a FR-004)
- [X] T017 [P] [US1] Crear `frontend/playwright.config.ts` con los 3 tamaños oficiales y la prueba `frontend/e2e/inicio.spec.ts`: título en español, sin desplazamiento horizontal, sin códigos `CU/RF/RNF` ni controles de demostración (FR-005)

### Implementation

- [X] T018 [US1] Implementar `backend/src/estado.controlador.ts` y `backend/src/iniciar.ts` con cierre ordenado; la prueba T016 pasa
- [X] T019 [US1] Crear `backend/src/main-api.ts` y `backend/src/main-worker.ts`, que llaman a `iniciar` con su proceso
- [X] T020 [P] [US1] Crear `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx` y `frontend/src/app/base.css` con una página neutra y textos de `frontend/src/textos/catalogo.ts`
- [X] T021 [P] [US1] Crear `backend/Dockerfile` con destinos `api` y `worker`, usuario sin privilegios y arranque directo con `node` para recibir señales; crear `.dockerignore`
- [X] T022 [P] [US1] Crear `frontend/Dockerfile` y `frontend/nginx.conf` para servir el sitio estático con Nginx 1.26
- [X] T023 [US1] Crear `docker-compose.yml` con `web`, `api`, `worker`, `base-datos` y `colas`, comprobaciones de salud, puertos tomados de `.env` y publicados en `DIRECCION_PUBLICACION`, reemplazo de las dos URL, nombre de proyecto `trazabilidad`, volúmenes con nombre y ninguna carpeta montada (FR-006, FR-007, FR-022)
- [X] T024 [US1] Implementar `.github/controles/entorno-local.mjs` con las comprobaciones 1, 2 y 4 de `contracts/controles.md`, incluida la prueba T017 contra la web en contenedor; usa el contexto de Docker activo y `HOST_SERVICIOS` (FR-022)
- [X] T025 [US1] Agregar `npm run dev` en `package.json` para la API, el worker y la web con recarga, leyendo `.env`

**Checkpoint**: MVP. El sistema arranca igual en los tres equipos

---

## Phase 4: User Story 2 - Impedir dependencias prohibidas entre capas (P1)

**Goal**: 8 reglas activas y demostradas

**Independent Test**: `npm run arquitectura`

### Tests

- [X] T026 [P] [US2] Crear en `backend/test/architecture/casos/` al menos una violación por regla de `contracts/reglas-capas.md`, una de ellas solo de tipos, y excluir la carpeta de compilación, estilo y pruebas
- [X] T027 [US2] Escribir la prueba `backend/test/architecture/capas.spec.ts`: detecta cada caso con su archivo y regla, y halla 0 violaciones en `backend/src`; corre solo en `arquitectura` (FR-013 a FR-015, SC-002)
- [X] T028 [P] [US2] Escribir la prueba `.github/controles/estilo.test.mjs`: ESLint rechaza `fetch` en una ruta de `dominios/` y lo admite en `utilitarios/integracion-externa/`; corre en `pruebas`

### Implementation

- [X] T029 [US2] Implementar `backend/.dependency-cruiser.cjs` con las 8 reglas y las dependencias de tipos; la prueba T027 pasa
- [X] T030 [US2] Agregar a `eslint.config.mjs` la prohibición de `fetch` en `dominios/`; la prueba T028 pasa

**Checkpoint**: la arquitectura se protege sola

---

## Phase 5: User Story 3 - Revisar automáticamente cada propuesta (P1)

**Goal**: un resultado por control en cada PR y el mismo en local

**Independent Test**: `npm run verificar` con un cambio válido y con un error por control

- [X] T031 [P] [US3] Escribir la prueba `.github/controles/verificar.test.mjs`: con comandos simulados, ejecuta todos aunque uno falle, muestra un resumen por control y devuelve `1` (FR-017)
- [X] T032 [US3] Implementar `.github/controles/verificar.mjs`; la prueba T031 pasa
- [X] T033 [P] [US3] Crear `.gitleaks.toml` y comprobar el control de secretos con una clave falsa generada en una carpeta temporal, que debe detectarse; copiar los archivos con `docker cp`, sin montar carpetas (R-12); la historia actual debe quedar sin hallazgos
- [X] T034 [US3] Crear `.github/workflows/controles.yml` con trabajos paralelos para `estilo`, `tipos`, `pruebas`, `arquitectura`, `compilacion`, `secretos` y `entorno-local`, permisos de solo lectura, límite de 10 minutos y versiones fijas de acciones e imágenes (FR-016)
- [X] T035 [US3] Introducir en local un error por control, confirmar que falla solo el esperado y revertirlo; anotar el resultado en `specs/001-monorepo-calidad/quickstart.md`

**Checkpoint**: 7 de los 8 controles activos

---

## Phase 6: User Story 4 - Detectar una configuración incorrecta (P2)

**Goal**: un solo mensaje con todas las variables y ningún valor

**Independent Test**: arrancar con variables ausentes e inválidas

- [X] T036 [P] [US4] Escribir la prueba `backend/test/unit/configuracion-invalida.spec.ts`: dos variables ausentes producen un mensaje con ambas; una credencial inválida no aparece en el mensaje ni en los registros; no se abre ningún puerto (FR-010, SC-004)
- [X] T037 [P] [US4] Escribir la prueba `backend/test/unit/plataformas/proveedores-externos/ejemplo-entorno.spec.ts`: `.env.example` contiene todas las variables de `data-model.md`, ninguna de más, y supera la validación (FR-012)
- [X] T038 [US4] Implementar en `backend/src/iniciar.ts` el mensaje de `contracts/estado-http.md` y la salida con código `1`; las pruebas T036 y T037 pasan
- [X] T039 [US4] Agregar a `.github/controles/entorno-local.mjs` la comprobación 3 de `contracts/controles.md`

**Checkpoint**: ningún proceso arranca mal configurado

---

## Phase 7: User Story 5 - Impedir que un lote toque archivos ajenos (P2)

**Goal**: fronteras de `AGENTS.md` §7.4 verificadas en cada PR

**Independent Test**: `node --test .github/controles/fronteras.test.mjs`

- [X] T040 [P] [US5] Escribir la prueba `.github/controles/fronteras.test.mjs`: por lote, cambio propio y ajeno; `filtrado-tablero` desde el Lote 3; `usuario-gestion`; `docs/`, `prototipo/` y zona congelada; archivo movido y borrado; cambio llegado desde `main`; autor distinto del Líder; aviso de `docs/` en `base/*`; nombre inválido (FR-018 a FR-021, SC-003)
- [X] T041 [US5] Crear `.github/controles/mapa-fronteras.json` según `data-model.md` `MapaFronteras.lider`, `data-model.md` `MapaFronteras.lotes[].id`, `data-model.md` `MapaFronteras.lotes[].duenio`, `data-model.md` `MapaFronteras.lotes[].specs`, `data-model.md` `MapaFronteras.lotes[].rutas` y `data-model.md` `MapaFronteras.congelado`
- [X] T042 [US5] Implementar `.github/controles/fronteras.mjs` según `contracts/controles.md`, con la validación del mapa; la prueba T040 pasa
- [X] T043 [US5] Agregar el trabajo `fronteras` a `.github/workflows/controles.yml`, con la historia completa y los datos del PR, y a `.github/controles/verificar.mjs`

**Checkpoint**: los 8 controles activos

---

## Phase 8: Polish

- [X] T044 [P] Crear `README.md` en la raíz con el inicio rápido y un enlace a `AGENTS.md` y a la constitución
- [X] T045 [P] Actualizar `AGENTS.md` §7: sitio web estático (R-04), convención de pruebas y de `usuario-gestion`, y `npm run verificar` antes de cada PR
- [X] T046 Ejecutar `quickstart.md` completo en una copia limpia, contar los comandos y guardar los resultados en ese archivo (SC-001, SC-007)
- [X] T047 Comprobar que `docs/` y `prototipo/` no cambiaron y que no hay secretos ni datos personales en los archivos nuevos (SC-006)
- [ ] T048 Con autorización del Líder para subir la rama: abrir el PR, confirmar los 8 controles de `.github/workflows/controles.yml` en verde en menos de 10 minutos y dejar indicados los pasos para proteger `main` (SC-005)

---

## Dependencies & Execution Order

- **Setup → Foundational** bloquean todo lo demás.
- **US1 y US2** son independientes entre sí después de Foundational.
- **US3** necesita T024 (entorno local) y T029 (arquitectura).
- **US4** necesita T018 y T024.
- **US5** necesita solo Foundational; T043 necesita T032 y T034.
- **Polish** va al final. T048 depende de que se autorice el push.
- Dentro de cada historia: prueba que falla → código → prueba que pasa.

### Parallel Opportunities

- Setup: T002, T003 y T004.
- Foundational: T007 a T012.
- US1: T016 con T017; después T020, T021 y T022.
- US2 completa junto a US1. T040 en cualquier momento después de Foundational.

## Implementation Strategy

1. **MVP**: Phases 1 a 3. Detenerse y comprobar que el sistema arranca.
2. **Protección**: US2 y US3.
3. **Cierre**: US4, US5 y Polish.

**Condiciones previas**

- **Rama**: `001-monorepo-calidad`, creada desde `base/spec-kit`. El PR de `base/spec-kit` se integra antes que el de T048.
- **Node 22**: desde T005.
- **Docker, local o remoto por SSH**: T024, T033, T035, T039 y T046. Antes de T024, comprobar con `docker version` y
  `docker compose version` que el contexto activo responde. Si no hay Docker, esas tareas quedan sin marcar.

## Phase 9: Convergence

- [ ] T049 Indicar en `quickstart.md` que `npm run entorno:probar` necesita antes `npm ci` y `npx playwright install chromium`, para que la prueba independiente de US1 funcione siguiendo solo la guía per US1 / FR-005 (partial)
