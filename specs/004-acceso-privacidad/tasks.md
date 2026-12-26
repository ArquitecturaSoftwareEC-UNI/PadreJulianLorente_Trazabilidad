# Tasks: Acceso institucional y compuerta de privacidad

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: obligatorias y **primero** (constitución, Principio VIII): escribirlas, verlas fallar y después implementar.

Rutas desde la raíz del repositorio. `[P]` = puede hacerse en paralelo. `…/seguridad/` =
`backend/src/utilitarios/seguridad/`; `…/pruebas-seguridad/` = `backend/test/unit/utilitarios/seguridad/`. Los datos
personales de prueba se arman al ejecutar: el repositorio no contiene ninguno.

## Phase 1: Setup

- [X] T001 Agregar `openid-client` 6.9.1 (versión exacta, aprobada) en `backend/package.json` y `package-lock.json`, y exigir Node `>= 22.12` en `engines` de `package.json`
- [X] T002 Prueba en `…/pruebas-seguridad/acceso/biblioteca.spec.ts` que cargue `openid-client`, y ajustar `backend/jest.config.cjs` para transformar `openid-client`, `oauth4webapi` y `jose` (research R-01)

## Phase 2: Foundational

- [X] T003 Pruebas de las variables de `contracts/acceso.md` «Configuración» (límites 1/30 y 1/8, `https` fuera de `local`, valores de rol distintos, el worker sin ninguna, errores sin valores, `NEXT_PUBLIC_URL_API` vacía en el ejemplo) en `backend/test/unit/plataformas/proveedores-externos/{configuracion,ejemplo-entorno}.spec.ts`; completar los juegos de variables de `backend/test/unit/{iniciar,configuracion-invalida}.spec.ts` y de los `modulo.spec.ts` que arrancan la configuración
- [X] T004 Implementar esas variables en `backend/src/plataformas/proveedores-externos/configuracion.ts`, `.env.example` (valores ficticios hacia el proveedor simulado; `NEXT_PUBLIC_URL_API` sigue vacía) y `docker-compose.yml`
- [X] T005 [P] Pruebas del almacén de sesiones e ingresos, una misma batería para memoria y Valkey, con reloj controlado: 30 min y 8 h justos, renovar no revive, ingreso de un solo uso, llaves con huella (`data-model.md` «Estado temporal en Valkey») en `…/pruebas-seguridad/sesion/almacen.spec.ts` y `backend/test/integration/utilitarios/seguridad/almacen-valkey.spec.ts`
- [X] T006 Puerto y las dos implementaciones del almacén (`data-model.md` «Estado temporal en Valkey») en `…/seguridad/sesion/{almacen.puerto,almacen.memoria,almacen.valkey}.ts`
- [X] T007 [P] Prueba en `…/pruebas-seguridad/acceso/idp-simulado.spec.ts` y proveedor simulado en `backend/scripts/idp-simulado.mjs` (descubrimiento, autorización con 3 cuentas ficticias, token RS256, claves, cierre y fallos provocables de R-08)
- [X] T008 [P] Pruebas de las 3 operaciones nuevas (13 en total, ejemplos válidos, servidor de ejemplo con credenciales desde otro origen) en `backend/test/unit/utilitarios/contratos/{contratos,openapi,api-ejemplo}.spec.ts`
- [X] T009 Esquemas en `backend/src/utilitarios/contratos/sesion.ts` y `rutas.ts`, ejemplos en `backend/openapi/ejemplos/`, `backend/openapi/openapi.json` regenerado y CORS con credenciales en `backend/scripts/api-ejemplo.mjs`

**Checkpoint**: configuración, sesiones, proveedor simulado y contratos listos.

## Phase 3: User Story 1 - Ingreso con la cuenta institucional (P1) — MVP

**Goal**: ingreso OIDC de Jefatura y PMO, rechazo del resto y pantalla de acceso.
**Independent Test**: con el proveedor simulado, ingresar con las 3 cuentas ficticias.

- [X] T010 [P] [US1] Pruebas de la lectura de cuenta, nombre y rol (atributo con puntos, texto o lista, ambos roles, ninguno, sin cuenta, sin nombre) en `…/pruebas-seguridad/acceso/rol.spec.ts`
- [X] T011 [P] [US1] Pruebas del flujo completo contra el proveedor simulado en `…/pruebas-seguridad/acceso/ingreso.spec.ts`: Jefatura y PMO; desarrollador sin sesión ni registro; la petición lleva `prompt=login`; `state` alterado, repetido o sin cookie de ingreso; emisor, firma, destinatario, `nonce` y vigencia inválidos; proveedor caído; atributos de las cookies (`HttpOnly`, `SameSite=Lax`, `Path=/`, sin `Domain` ni `Max-Age`; fuera de `local`, `__Host-` y `Secure`); `data-model.md` `usuario_gestion.filtros_combinados_activos` conservado
- [X] T012 [US1] Cuenta, nombre y rol (`data-model.md` `usuario_gestion.usuario_institucional`, `usuario_gestion.rol_autorizado`) en `…/seguridad/acceso/rol.ts`
- [X] T013 [US1] Proveedor de identidad con `openid-client` (descubrimiento perezoso, PKCE, `state`, `nonce`, `prompt=login`, firma verificada, `http` solo en `local`) en `…/seguridad/acceso/proveedor-identidad.ts`
- [X] T014 [US1] `GET /api/acceso/inicio` y `/retorno`, registro del usuario de gestión sin pisar `data-model.md` `usuario_gestion.filtros_combinados_activos`, cookies (R-02) y registros con frases fijas en `…/seguridad/acceso/{acceso.controlador,acceso.modulo}.ts`; registrar el módulo solo en la API desde `backend/src/modulo-raiz.ts`
- [X] T015 [P] [US1] Pruebas de la pantalla de acceso en los 3 tamaños (un botón, sin campos ni selector, mensaje por cada `?acceso=`, sin códigos, sin desplazamiento horizontal) en `frontend/e2e/acceso/pantalla.spec.ts`; adaptar `frontend/e2e/inicio.spec.ts`, que hoy exige que no haya botones
- [X] T016 [US1] Pantalla de acceso como en `screen-login` del prototipo en `frontend/src/acceso/{pantalla-acceso.tsx,acceso.css,textos.ts}`, `frontend/src/textos/catalogo.ts` y `frontend/src/app/page.tsx`; guardar capturas y compararlas con el prototipo
- [X] T017 [US1] En `.github/controles/dev.mjs`, arrancar el proveedor simulado y completar `NEXT_PUBLIC_URL_API` cuando esté vacía (R-10)
- [X] T018 [US1] Pruebas en `backend/test/architecture/estructura.spec.ts` (reenvío de `/api/` sin registro de accesos ni de errores en `/api/acceso/`) y en `frontend/e2e/acceso/pantalla.spec.ts` (`/api/acceso/inicio`, pedido a la dirección de la web y sin seguirlo, responde `302`); reenvío en `frontend/nginx.conf`, `frontend/Dockerfile` y `docker-compose.yml` (R-10)

**Checkpoint**: se puede ingresar y el rol se respeta.

## Phase 4: User Story 2 - Nada personal cruza hacia el almacenamiento (P1)

**Goal**: implementación real de `IServicioPrivacidad`. No depende de las fases 2 ni 3.
**Independent Test**: depurar el corpus ficticio y provocar un fallo interno.

- [X] T019 [P] [US2] Pruebas de `contracts/privacidad.md` en `…/pruebas-seguridad/privacidad.spec.ts`: tabla de casos, 7 y 8 dígitos justos, separadores (hasta 3), escrituras y caracteres invisibles, referencias intactas, `REQ-` e `INI.TI-` con más de 7 dígitos ocultos, huellas de 40 y 64 caracteres intactas, determinismo, idempotencia, entrada que no es texto, fallo provocado sin textos, nada en los registros y tiempo de 5.000 textos informado
- [X] T020 [P] [US2] Prueba de que los 4 lotes del escenario `datosPersonales` quedan sin datos personales en todos sus textos libres, en `…/pruebas-seguridad/privacidad-simuladores.spec.ts`
- [X] T021 [US2] Detección y sustitución (R-09) en `…/seguridad/privacidad.reglas.ts`
- [X] T022 [US2] Servicio con verificación de la salida en `…/seguridad/privacidad.servicio.ts`, provisto y exportado por `…/seguridad/seguridad.modulo.ts`; en `backend/test/architecture/estructura.spec.ts`, comprobar que el módulo enlaza el real

**Checkpoint**: `012` ya puede consolidar.

## Phase 5: User Story 3 - Todo queda protegido por defecto (P1)

**Goal**: guardia global, identidad de la sesión, origen, errores sin detalle y dominio implementable por los lotes.
**Independent Test**: una ruta de prueba sin marcas responde `401` sin sesión.

- [X] T023 [P] [US3] Pruebas en `…/pruebas-seguridad/sesion/guardia.spec.ts`: sin cookie, desconocida o vencida (`401`, y queda registrado el intento); rol guardado no autorizado y `POST` sin `Origin` o con otro (`403`); almacén caído (`503`); `GET /estado` público; error inesperado y de validación solo con `{codigo}`; la ruta recibe la sesión, cuyo `vigenteYAutorizada()` responde `true` vigente y `false` cerrada, vencida o con otro rol
- [X] T024 [P] [US3] Regla en `backend/test/architecture/estructura.spec.ts`: `@Publico` solo en `estado.controlador.ts`, el ingreso y el cierre
- [X] T025 [US3] Guardia, `@Publico`, `@SesionActual`, control de origen y filtro de errores (R-05, R-06) en `…/seguridad/sesion/`, registrados en `…/seguridad/seguridad.modulo.ts`; marcar `backend/src/estado.controlador.ts` e ingreso
- [X] T026 [US3] Pruebas y `GET /api/sesion` (no renueva) y `POST /api/sesion/actividad` (renueva) en `…/pruebas-seguridad/sesion/controlador.spec.ts` y `…/seguridad/acceso/sesion.controlador.ts`
- [X] T027 [US3] Prueba en `backend/test/unit/iniciar.spec.ts` y CORS con credenciales solo para `URL_WEB`, con `Strict-Transport-Security` fuera de `local`, en `backend/src/iniciar.ts`
- [X] T028 [US3] Pruebas en `backend/test/unit/dominios/alertas-gobierno-pmo/usuario-gestion-sesion.spec.ts` y `IVerificadorSesion` en `…/seguridad/sesion/verificador.puerto.ts`; implementar `autenticarSesionTLS13` (`data-model.md` «Dominio») en `backend/src/dominios/alertas-gobierno-pmo/usuario-gestion.ts`
- [X] T029 [US3] Pruebas en `backend/test/unit/dominios/alertas-gobierno-pmo/usuario-gestion-puertos.spec.ts` (con y sin puerto) y en `backend/test/unit/dominios/inventario.spec.ts` quitar la exigencia de que las operaciones fallen, conservando atributos y nombres; puertos `IConsultaTableroUsuario` e `IGestionAlertasUsuario` (`data-model.md` «Dominio») en `usuario-gestion.ts`, sin cambiar firmas
- [X] T030 [US3] Prueba en `frontend/e2e/acceso/peticiones.spec.ts` (`fetch` y `EventSource` sustituidos: envían la sesión, avisan ante `401` y `403`, y el flujo que falla comprueba la sesión) y `pedirApi` y `abrirEventos` (`contracts/acceso.md` «En la web») en `frontend/src/contratos/api.ts`

**Checkpoint**: los lotes pueden agregar operaciones protegidas e implementar el dominio sin tocar la zona congelada.

## Phase 6: User Story 4 - Cerrar y vencer liberan todo (P2)

**Goal**: cierre y vencimiento cortan todo en menos de 200 ms y la web retira los datos.
**Independent Test**: dos instancias con un flujo abierto y la misma sesión; cerrar.

- [X] T031 [P] [US4] Pruebas en `…/pruebas-seguridad/sesion/conexiones.spec.ts`: cierre destruye, vencimiento corta y queda registrado, renovada no se corta, suscripción recuperada revisa, almacén caído corta, sin conexiones no se abre ninguna a las colas
- [X] T032 [P] [US4] Prueba en `backend/test/integration/utilitarios/seguridad/cierre.spec.ts`: dos instancias y un flujo de prueba; tras `POST /api/sesion/cierre`, 0 abiertas y el flujo soltado en `< 200 ms` medidos; repetir el cierre no falla; otra sesión de la misma cuenta sigue
- [X] T033 [US4] Registro de conexiones por sesión, canal `sesiones:cerradas` y temporizadores (R-04) en `…/seguridad/sesion/conexiones-abiertas.ts`, alimentado por la guardia
- [X] T034 [US4] Pruebas en `…/pruebas-seguridad/sesion/controlador.spec.ts` (con y sin cierre en el proveedor, sin sesión, origen ajeno) y `POST /api/sesion/cierre` público con control de origen y `urlCierreProveedor` en `…/seguridad/acceso/sesion.controlador.ts`
- [X] T035 [P] [US4] Pruebas en `frontend/e2e/acceso/sesion.spec.ts` con la API interceptada: cierre (que va a `urlCierreProveedor` si llega) y `401` vuelven al acceso sin datos, «atrás» no los muestra, a la hora `venceEn` se comprueba, el aviso de actividad sale al interactuar, como máximo uno por minuto y con el último
- [X] T036 [US4] Puerta de acceso, sesión, actividad (R-03), textos y botón «Cerrar sesión» en `frontend/src/acceso/{puerta-de-acceso.tsx,sesion.ts,textos.ts}` y `frontend/src/app/page.tsx`

## Phase 7: Polish

- [X] T037 [P] Prueba en `…/pruebas-seguridad/sin-datos-en-registros.spec.ts`: ingreso, rechazo, cierre e intento con sesión no válida **quedan registrados**, y ni los registros ni los avisos contienen cuenta, nombre, cookie, código ni parámetros (`FR-024`)
- [X] T038 [P] Documentar en `README.md` las variables nuevas, el proveedor simulado y el uso de la sesión; en `AGENTS.md`: §7.3, que `012` pasa además `referenciaGlpi` y textos de estado por la compuerta, descarta los enlaces alterados y programa la depuración; §7.4, que `frontend/src/acceso/` es zona congelada y que `UsuarioGestion` se implementa con sus puertos
- [X] T039 Ejecutar `quickstart.md`, `npm run verificar`, `npm run pruebas:integracion` y `npm run entorno:probar`
- [ ] T040 Revisión cruzada de Luis sobre el PR (`AGENTS.md` §7.7)

## Dependencies

- Fase 1 → Fase 2 → US1 → US3 → US4 → Fase 7.
- **US2 es independiente**: solo necesita `main`; puede ir en paralelo con todo lo demás.
- US3 usa el almacén (Fase 2); US4 usa la guardia (US3).

## Parallel Examples

- Fase 2: T005, T007 y T008.
- US1: T010, T011 y T015.
- US2 (T019–T022) a la vez que US1.
- US4: T031, T032 y T035.

## Implementation Strategy

1. **MVP**: fases 1 a 3 (se ingresa y el rol se respeta).
2. US2 pronto: desbloquea `012`.
3. US3 antes de `base-v1`: sin ella las operaciones de los lotes quedarían abiertas y el dominio, bloqueado.
4. US4 y cierre. Un commit por fase, con `npm run verificar` en verde.

## Phase 8: Convergence

- [X] T041 Retirar los datos de una pestaña que sigue abierta: avisar el cierre a las demás pestañas y comprobar la sesión al volver a verlas, en `frontend/src/acceso/{puerta-de-acceso.tsx,sesion.ts}`, con pruebas en `frontend/e2e/acceso/sesion.spec.ts` per US4/AC5, FR-013 (partial)
- [X] T042 Registrar las escuchas de `sesiones:cerradas` una sola vez aunque la suscripción falle y se reintente, en `…/seguridad/sesion/canal.valkey.ts`, con su prueba per FR-012, research R-04 (partial)
- [X] T043 Corregir en `README.md` la descripción de `npm run api:ejemplo`: 13 operaciones, incluidas las de sesión per FR-017 (partial)
