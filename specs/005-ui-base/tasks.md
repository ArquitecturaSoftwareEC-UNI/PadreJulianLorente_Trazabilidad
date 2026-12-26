# Tasks: Base común de la interfaz web

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/ui-base.md](./contracts/ui-base.md), [quickstart.md](./quickstart.md)

**Tests**: obligatorias y **primero** (constitución, Principio VIII): escribirlas, verlas fallar y después implementar.

Rutas desde la raíz del repositorio. `[P]` = puede hacerse en paralelo. `…/web/` = `frontend/src/`; `…/e2e/` =
`frontend/e2e/base/`. Las pruebas de la base interceptan la API: no necesitan la API ni datos reales. Ninguna depende
del contenido de los archivos reservados (FR-021). No se toca `docs/`, `prototipo/`, contratos ni backend de `src/`.

## Phase 1: Setup

- [X] T001 Agregar `tailwindcss` 4.3.5 y `@tailwindcss/postcss` 4.3.5 (versiones exactas, aprobadas) como `devDependencies` en `frontend/package.json` y `package-lock.json`, con `frontend/postcss.config.mjs`
- [X] T002 Estilos base en `…/web/app/base.css` (research R-01): importar Tailwind; colores del prototipo (`canvas`, `navy`, `navy-hover`, `gold`, tinta) y sus listas de fuentes en `@theme`; utilidad `font-code`; `animate-delta`; barras de desplazamiento; quitar el `body` centrado. Comprobar con `frontend/e2e/acceso/pantalla.spec.ts` y las capturas de `specs/004-acceso-privacidad/capturas/` que la pantalla de acceso no cambió

## Phase 2: Foundational

- [X] T003 Pruebas en `backend/test/architecture/estructura.spec.ts`: `…/web/ui/` no importa ninguna área ni `app/`; entre áreas solo `tablero` → `filtros/use-tablero-filtrado`; `frontend/Dockerfile` declara `ARG BANCO_UI=` vacío, `docker-compose.yml` no lo define y `next.config.ts` solo incluye `banco.tsx` con `BANCO_UI=si`
- [X] T004 Banco de pruebas (research R-08): `pageExtensions` en `frontend/next.config.ts`; `…/web/app/banco-ui/page.banco.tsx` dentro de `PuertaDeAcceso`; `ARG`/`ENV BANCO_UI` en `frontend/Dockerfile`; `BANCO_UI ||= 'si'` en `.github/controles/dev.mjs`; en `.github/controles/entorno-local.mjs`, `compose build --build-arg BANCO_UI=si` y después levantar **sin** `--build`, que reconstruiría la web sin el banco
- [X] T005 Apoyo de pruebas en `…/e2e/apoyo.ts`: `simularApi(page, rutas?)` con sesión ficticia vigente, rol elegible, cierre, rutas propias y el resto de `**/api/**` como `503 servicio-no-disponible`, con las cabeceras de origen cruzado de `frontend/e2e/acceso/sesion.spec.ts`; y un `EventSource` sustituto controlable (abrir, emitir, cortar, rechazar, anotar cierre)
- [X] T006 Pruebas en `…/e2e/piezas.spec.ts` de estados y formatos (`Cargando`, `Vacio` con y sin acción, `Fallo` para cada código del contrato con reintento; `null` → «sin dato»; horas, porcentajes, fechas en `es-EC`) sobre el banco
- [X] T007 Textos comunes en `…/web/ui/textos.ts` (añadidos como `base` a `…/web/textos/catalogo.ts`; quitar `inicio.estado`), iconos del prototipo en `…/web/ui/iconos.tsx`, `…/web/ui/estados.tsx` y `…/web/ui/formato.ts`, mostrados en `…/web/app/banco-ui/piezas.tsx`

**Checkpoint**: hay estilos, banco, apoyo y estados.

## Phase 3: User Story 1 - La vista única con su estructura y su sesión (P1) — MVP

**Goal**: cabecera, tres secciones y menú de sesión, sin cambiar el comportamiento de `004`.
**Independent Test**: con sesión simulada, recorrer las secciones y cerrar la sesión en los 3 tamaños.

- [X] T008 [P] [US1] Pruebas en `…/e2e/marco.spec.ts`: cabecera y «Resumen» al entrar; cambiar de sección sin recargar y con la activa marcada (`aria-current`); «Módulos» en móvil; Jefatura y PMO ven lo mismo; menú con nombre, rol, «Solo lectura», «TLS 1.3», «Datos de socios: Anonimizados» y «Cerrar sesión», sin cambio de rol; iniciales con nombre largo, de una palabra y con título; el menú se cierra con Esc y al pulsar fuera, y en móvil ocupa el ancho sin salirse; sin desplazamiento horizontal, controles de demostración, códigos técnicos ni peticiones a otro origen
- [X] T009 [P] [US1] Adaptar `frontend/e2e/acceso/sesion.spec.ts` (research R-07): usar `simularApi` para interceptar todo `/api/`, abrir el menú antes de «Cerrar sesión» o del nombre, y cambiar `inicio.estado` por la sección visible, sin quitar ningún caso
- [X] T010 [US1] Desplegable de cabecera (Esc, pulsación fuera, `cerrar` entregado a su contenido, ancho completo bajo 640 px) en `…/web/ui/desplegable.tsx`
- [X] T011 [US1] `…/web/acceso/puerta-de-acceso.tsx` entrega sesión, cierre y fallo de cierre por contexto en `…/web/acceso/contexto-sesion.ts` y deja de dibujar su barra; quitar los estilos `.sesion*` de `…/web/acceso/acceso.css`
- [X] T012 [US1] Menú de sesión en `…/web/ui/menu-sesion.tsx` y marco (cabecera de 56 px, marca, pestañas de escritorio y móvil, contenido a 1280 px) en `…/web/ui/marco.tsx`, según `screen-dashboard` del prototipo
- [X] T013 [US1] Vistas reservadas `…/web/tablero/{vista-resumen,vista-equipo,vista-modulos}.tsx` («en preparación», `contracts/ui-base.md`), composición en `…/web/app/vista-unica.tsx` y `…/web/app/page.tsx`

**Checkpoint**: la vista se recorre y se cierra sesión.

## Phase 4: User Story 2 - Paneles, ventana y avisos comunes (P1)

**Goal**: piezas superpuestas únicas, con teclado.
**Independent Test**: abrirlas y cerrarlas en el banco en los 3 tamaños. Que solo quede un panel a la vez (escenario 2)
lo da el almacén de la historia 3 y se prueba en T017.

- [X] T014 [US2] Pruebas en `…/e2e/piezas.spec.ts`: `PanelLateral` (anchos 650/580/completo y 560/500/completo) y `Ventana` se cierran con Esc, fondo y botón; el foco vuelve al origen y no sale; aviso único que se reemplaza y desaparece a los 4,2 s, visible también con un panel abierto
- [X] T015 [US2] `PanelLateral` y `Ventana` sobre `<dialog>`, con `alCerrar` y cerrando el diálogo al desmontar, en `…/web/ui/panel.tsx` (research R-06), con las medidas de `drawer-audit`, `drawer-alerts` y `modal-report`
- [X] T016 [US2] Aviso breve en `…/web/ui/aviso.tsx` y ejemplos en `…/web/app/banco-ui/piezas.tsx`

## Phase 5: User Story 3 - Cada lote conecta su parte sin tocar la base (P1)

**Goal**: todos los archivos reservados colocados y la comunicación entre áreas.
**Independent Test**: en el banco, publicar y leer filtros y abrir los tres paneles desde fuera de su área.

- [X] T017 [P] [US3] Pruebas en `…/e2e/conexiones.spec.ts`: `aplicar`, `quitar`, `buscar`, `limpiar` y `hayFiltros` entre dos componentes (`data-model.md` «Filtros compartidos»: `filtros`, `busqueda`, `hayFiltros`); la fila de etiquetas solo existe con filtros; `abrirAuditoria(codigo, relacionados)`, `abrirAlertas`, `abrirReporte` y `cerrar`, con un solo panel a la vez y foco devuelto al primero (`data-model.md` «Panel abierto»: `codigo`, `relacionados`). En `/banco-ui/marco`: al cambiar de sección se conservan los filtros y no se vuelve a montar lo que envuelve al marco, donde va el canal del tablero (FR-002). Al terminar la sesión y recuperarla sin recargar, no quedan filtros, búsqueda ni panel (FR-009)
- [X] T018 [P] [US3] Pruebas en `backend/test/architecture/estructura.spec.ts`: existe cada archivo de la tabla de `contracts/ui-base.md` y exporta esos nombres; `page.tsx` monta `VistaUnica` dentro de `PuertaDeAcceso`, y `vista-unica.tsx` monta `ProveedorBase` por fuera de `ProveedorTablero`
- [X] T019 [US3] Almacenes en `…/web/ui/{filtros-compartidos,paneles}.tsx` (`data-model.md` «Filtros compartidos».`filtros` y `busqueda`; «Panel abierto».`codigo` y `relacionados`), reunidos con el aviso en `…/web/ui/proveedor-base.tsx`, que solo se monta con sesión; muestra en `…/web/app/banco-ui/conexiones.tsx`
- [X] T020 [P] [US3] Reservados del lote 2: `…/web/filtros/{busqueda,boton-filtros,etiquetas-activas}.tsx` (no dibujan nada) y `…/web/filtros/use-tablero-filtrado.ts` (sin datos, sin petición)
- [X] T021 [P] [US3] Reservados del lote 3: `…/web/tablero/{proveedor-tablero,indicador-sincronizacion,aviso-sincronizacion,referencia-global}.tsx` y `…/web/alertas-reportes/{alertas,reporte}.tsx` (botones del prototipo que abren panel o ventana «en preparación», con `alCerrar={usePaneles().cerrar}`)
- [X] T022 [P] [US3] Reservado del lote 1: `…/web/auditoria/panel-auditoria.tsx` (panel con el código recibido y «en preparación», con `alCerrar={usePaneles().cerrar}`)
- [X] T023 [US3] Colocar todas las partes en `…/web/ui/marco.tsx` (propiedades, fila de etiquetas y referencia, panel abierto) y `…/web/app/vista-unica.tsx` (`ProveedorBase` por fuera de `ProveedorTablero`); marco con partes de prueba en `…/web/app/banco-ui/marco/page.banco.tsx`
- [X] T024 [US3] Probar en `…/e2e/marco.spec.ts`, sin depender de su contenido, que la vista sigue sin desplazamiento horizontal con todas las partes colocadas

**Checkpoint**: cada lote tiene su sitio.

## Phase 6: User Story 4 - Pedir datos, esperar y fallar de una sola forma (P2)

**Goal**: datos y canal en vivo únicos sobre `pedirApi` y `abrirEventos`.
**Independent Test**: en el banco, con API y canal sustituidos.

- [X] T025 [US4] Pruebas en `…/e2e/datos.spec.ts` de `pedirDatos`, `codigoDeError` y `useConsulta` (`data-model.md` «Consulta»: `datos`, `cargando`, `error`, cada fila): éxito; cada código; sin red, HTML de error y código desconocido → «no disponible»; `POST` con cuerpo; respuesta atrasada ignorada; recarga fallida conserva los datos; `401` vuelve al acceso
- [X] T026 [US4] Pruebas en `…/e2e/datos.spec.ts` de `useEnVivo` con reloj controlado (`data-model.md` «Canal en vivo»): avisa en cada apertura; entrega el evento nombrado e ignora uno ilegible; rechazado se reabre a los 5, 10, 20, 40 y 60 s y vuelve a 5; cortado no abre otro; al cerrar sesión, en esta pestaña o en otra, queda cerrado en menos de 200 ms, sin reaperturas pendientes ni peticiones que pinten datos (`RNF-011`)
- [X] T027 [US4] `…/web/ui/datos.ts` (research R-04)
- [X] T028 [US4] `…/web/ui/en-vivo.ts` (research R-05) y muestra de ambos en `…/web/app/banco-ui/datos.tsx`

## Phase 7: Polish

- [X] T029 [P] Documentar en `README.md` la base web y `BANCO_UI`; en `AGENTS.md` §7.4, que la «UI base» es `frontend/src/ui/` y `frontend/e2e/base/`, los archivos reservados de `specs/005-ui-base/contracts/ui-base.md` y el único import entre áreas
- [X] T030 Capturas de la vista, el menú, un panel y la ventana en 1920x1080, 768x1024 y 360x640 en `specs/005-ui-base/capturas/`, comparadas con el prototipo; corregir diferencias
- [ ] T031 Ejecutar `quickstart.md`, `npm run verificar`, `npm run e2e --workspace frontend`, `npm run pruebas:integracion` y `npm run entorno:probar` (comprueba los binarios de Linux de Tailwind), y que `frontend/out/banco-ui.html` no existe tras `npm run compilar`
- [ ] T032 Revisión cruzada sobre el PR (`AGENTS.md` §7.7) y, al integrar, etiqueta `base-v1` por el Líder

## Dependencies & Execution Order

- Setup → Foundational → US1 → US2 → US3 → US4 → Polish.
- US3 necesita el marco (US1) y los paneles (US2). US4 solo necesita Foundational y el banco: puede ir antes de US2.
- Pruebas antes que su implementación dentro de cada fase. `marco.spec.ts`, `piezas.spec.ts` y `estructura.spec.ts` se
  tocan en varias tareas: en orden.

## Parallel Opportunities

- T008 y T009; T017 y T018; T020, T021 y T022.

## Implementation Strategy

MVP: hasta la historia 1, que ya muestra la vista con su sesión. `base-v1` exige las cuatro: sin la 2 a la 4 los lotes no
pueden empezar. Un commit por fase.

## Phase 8: Convergence

- [ ] T033 Cabecera de `PanelLateral` (`antetitulo?`, `subtitulo?`) y de `Ventana` (`subtitulo?`) como en el prototipo, en `frontend/src/ui/panel.tsx`, con prueba y contrato per FR-003 (partial)
- [ ] T034 `Desplegable` con `alineado?` a la izquierda o a la derecha en `frontend/src/ui/desplegable.tsx`, con prueba y contrato per FR-003 (partial)
