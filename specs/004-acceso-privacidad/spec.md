# Feature Specification: Acceso institucional y compuerta de privacidad

**Feature Branch**: `004-acceso-privacidad`, creada desde `main` con `003` integrado

**Created**: 2026-12-25

**Status**: Diseño aprobado por el Líder (2026-12-25)

**Input**: "Spec de Fase A (base global, dueño: Carlos, Líder). Acceso institucional por OIDC (CU-03, RF-030, HU-001,
RNF-011, RNF-012, RNF-013; D-02), gestión de sesiones y cierre con liberación de recursos en menos de 200 ms, control de
acceso de Jefe de Desarrollo y PMO a la única vista en solo lectura, y la compuerta real de enmascaramiento LOPDP
(RNF-017, CU-01 flujo 3a) que sustituye al sustituto dejado por 003. Sin campos de contraseña ni MFA; sin datos
personales en registros, errores ni colas."

## Contexto

Es el cuarto spec de la Fase A. Entrega dos barreras que los tres lotes dan por hechas y no pueden editar, y quita dos
bloqueos que les impedirían implementar el dominio:

1. **Quién entra**: solo Jefatura de Desarrollo y PMO, con su cuenta institucional. Toda consulta y acción queda
   protegida sin que cada lote tenga que hacerlo.
2. **Qué datos entran**: ningún texto extraído de las herramientas se analiza ni se guarda con cédulas, números de cuenta
   o correos.

## Clarifications

### Session 2026-12-25

- Q: ¿Cuándo vence una sesión, dado que `docs/` no fija el tiempo y el tablero se refresca solo? → A: Tras 30 minutos sin acciones de la persona (el refresco automático no cuenta) y, en todo caso, a las 8 horas del ingreso.
- Q: ¿Qué números de un texto libre se ocultan, si no se conoce el formato de cuenta de la COAC? → A: Toda secuencia de 8 o más dígitos, aunque venga separada por espacios o guiones.
- Q: ¿Qué se agrega para hablar con el proveedor de identidad? → A: La biblioteca `openid-client`, con versión fija.
- Q: ¿Con qué proveedor de identidad se desarrolla y se prueba? → A: Uno simulado dentro del repositorio, que corre solo con `npm run dev` y en las pruebas, con cuentas ficticias.
- Q: ¿Qué textos entrega `012` a la compuerta, además de los que enumera `003`? → A: También `referenciaGlpi` y los textos de estado; y descarta el enlace al origen que la compuerta altere. Los nombres y cuentas del personal quedan fuera.
- Q: ¿Se ocultan los dígitos dentro de una huella de commit completa? → A: No: un bloque hexadecimal de exactamente 40 o 64 caracteres con al menos una letra se respeta (si no, se perdería más de 1 de cada 4 enlaces a commits).
- Q: ¿Los puntos y el guion bajo también separan dígitos? → A: Sí, con hasta 3 separadores seguidos; se acepta que se oculten fechas como `2026-12-25`.
- Q: ¿El proveedor puede volver a dejar entrar sin identificarse? → A: No: cada ingreso lo exige (`prompt=login`).
- Q: ¿Cómo implementan los lotes las operaciones de `UsuarioGestion`, congelada, sin romper la prueba de inventario? → A: `004` le da dos puertos y quita de la prueba la exigencia de que las operaciones fallen.
- Q: ¿Quién programa la depuración a 24 meses y quién comprueba TLS 1.3? → A: La depuración, `012`; TLS 1.3 se comprueba en el despliegue.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ingreso con la cuenta institucional (Priority: P1)

El Jefe de Desarrollo o la PMO pulsa un único botón, se identifica en el proveedor institucional y llega a la vista
única. La plataforma no le pide ni conoce su contraseña ni su segundo factor. Cualquier otra persona recibe un mensaje
claro y no entra.

**Why this priority**: es la precondición de `CU-04` a `CU-08` y lo único que separa la información del área de quien no
debe verla.

**Independent Test**: con el proveedor simulado, ingresar con una cuenta de Jefatura, una de PMO y una de desarrollador.

**Acceptance Scenarios**:

1. **Given** una persona sin sesión, **When** abre la plataforma, **Then** ve la pantalla de acceso con la estética aprobada, un solo botón de ingreso institucional y ningún campo de usuario, contraseña ni código.
2. **Given** una cuenta con rol de Jefe de Desarrollo, **When** completa el ingreso, **Then** accede a la vista y la plataforma conoce su nombre y rol.
3. **Given** una cuenta con rol de PMO, **When** completa el ingreso, **Then** accede exactamente a la misma vista y con los mismos permisos (`RF-030`, `RF-032`).
4. **Given** una cuenta institucional sin ninguno de los dos roles, **When** completa el ingreso, **Then** ve «cuenta sin autorización de ingreso», no se crea sesión y no queda registrada como usuario.
5. **Given** un retorno del proveedor alterado, repetido, vencido o que la plataforma no pidió, **When** llega, **Then** se rechaza sin crear sesión y sin explicar el motivo técnico.
6. **Given** el proveedor de identidad caído, **When** se intenta ingresar, **Then** se muestra un mensaje de reintento en español claro.
7. **Given** la pantalla de acceso, **When** se abre en 1920x1080, 768x1024 y 360x640, **Then** se usa completa sin desplazamiento horizontal ni controles ocultos (`RNF-012`).
8. **Given** una persona que cerró o dejó vencer su sesión y cuyo proveedor aún la recuerda, **When** vuelve a ingresar, **Then** el proveedor le pide identificarse de nuevo.

---

### User Story 2 - Nada personal cruza hacia el almacenamiento (Priority: P1)

Todo texto libre que llega de las herramientas pasa por una compuerta que oculta cédulas, números de cuenta y correos. Si
no puede asegurar que quedó limpio, lo dice y no entrega ningún texto, para que el lote completo se aborte.

**Why this priority**: es obligación legal (`RNF-017`) y ningún proceso puede consolidar hasta que exista.

**Independent Test**: entregar textos ficticios con datos personales, incluidos los del simulador de `003`, y revisar la
salida; provocar un fallo interno y comprobar que no devuelve contenido.

**Acceptance Scenarios**:

1. **Given** textos con una cédula, un número de cuenta y un correo ficticios, **When** pasan la compuerta, **Then** salen sin ellos, en el mismo orden, con una marca legible en su lugar y con el conteo de lo ocultado.
2. **Given** el mismo número separado por espacios o guiones, pegado a letras o escrito con dígitos de ancho completo o caracteres invisibles intercalados, **When** pasa, **Then** también se oculta.
3. **Given** textos con referencias de trabajo (`#106`, `GLPI #4521`, `feat(#106)`, `REQ-101`, `POA-2026-01`), **When** pasan, **Then** salen sin cambios.
4. **Given** que la compuerta no puede verificar el resultado de un solo texto, **When** procesa el lote, **Then** informa que no garantiza y no devuelve ningún texto (`CU-01` `3a`).
5. **Given** un texto ya depurado, **When** vuelve a pasar, **Then** no cambia.
6. **Given** la aplicación en ejecución, **When** se revisan sus registros, errores y colas tras depurar textos con datos personales, **Then** ninguno los contiene.
7. **Given** un enlace o un mensaje con una huella de commit completa que contiene 8 dígitos seguidos, **When** pasa, **Then** sale sin cambios.

---

### User Story 3 - Todo queda protegido por defecto (Priority: P1)

Quien construye un lote agrega una consulta y ya exige sesión, sin escribir nada. Puede saber quién hace la petición para
registrar, por ejemplo, quién atendió una alerta.

**Why this priority**: tres personas añadirán operaciones en paralelo; una sola sin proteger expone la información.

**Independent Test**: agregar una operación de prueba sin ninguna marca y llamarla sin sesión.

**Acceptance Scenarios**:

1. **Given** cualquier operación no declarada pública, **When** se llama sin sesión o con una vencida, **Then** responde «sesión requerida» sin datos (`CU-04` `2c`, `CU-05` `4c`).
2. **Given** una sesión cuyo rol guardado no es ninguno de los dos autorizados, **When** se llama, **Then** responde «acceso no autorizado».
3. **Given** que no se puede comprobar la sesión, **When** se llama, **Then** responde «servicio no disponible» y no entrega datos.
4. **Given** una petición que cambia algo y no se originó en la plataforma, **When** llega con la sesión de la persona, **Then** se rechaza.
5. **Given** un fallo inesperado en cualquier operación, **When** responde, **Then** solo lleva un código estable, sin texto, traza ni datos.
6. **Given** una operación protegida, **When** se atiende, **Then** dispone de la cuenta institucional, el nombre y el rol de quien la pide.
7. **Given** un lote que implementa en su carpeta una operación del dominio, incluidas las de `UsuarioGestion`, **When** corre la verificación, **Then** ninguna prueba congelada falla por ello.

---

### User Story 4 - Cerrar y vencer liberan todo (Priority: P2)

La persona cierra su sesión, o la sesión vence, y en el acto se cortan las actualizaciones en vivo y desaparecen los
datos de la pantalla.

**Why this priority**: evita que un equipo compartido o abandonado siga mostrando información (`RNF-011`).

**Independent Test**: abrir una actualización en vivo en cada una de dos instancias con la misma sesión y cerrarla.

**Acceptance Scenarios**:

1. **Given** una sesión con actualizaciones abiertas en cualquier instancia, **When** se cierra, **Then** en menos de 200 ms no queda ninguna abierta ni la sesión utilizable (`CU-04` `5a`).
2. **Given** 30 minutos sin acciones de la persona con el tablero abierto, **When** se cumplen, **Then** la sesión vence aunque el refresco automático haya seguido.
3. **Given** una persona que recorre las pestañas sin pedir datos nuevos, **When** pasa el tiempo, **Then** su sesión no vence por inactividad.
4. **Given** 8 horas desde el ingreso, **When** se cumplen, **Then** la sesión vence aunque haya actividad.
5. **Given** una sesión cerrada o vencida, **When** la persona usa «atrás» o la pestaña sigue abierta, **Then** ve la pantalla de acceso y ningún dato anterior.
6. **Given** la misma cuenta en dos dispositivos, **When** cierra en uno, **Then** el otro sigue activo.

### Edge Cases

- Se cierra una sesión ya cerrada o vencida: no es un error.
- El proveedor no ofrece cierre de su propia sesión: se cierra la de la plataforma igualmente.
- La cuenta cambia de rol entre dos ingresos: se guarda el rol del último.
- La cuenta trae los dos roles: entra una vez, como Jefe de Desarrollo; la vista y los permisos son los mismos.
- El rol se quita en el proveedor con la sesión abierta: surte efecto en el siguiente ingreso, como mucho a las 8 horas.
- La cuenta llega sin nombre: se muestra la cuenta institucional.
- Una cédula partida justo detrás de una referencia (`#110 0000001`) deja 7 dígitos sueltos y **no se oculta**; es un caso rebuscado que se acepta.
- Una fecha escrita con guiones dentro de un texto libre (`2026-12-25`) son 8 dígitos y **se oculta**. Las fechas estructuradas (inicio, fin, compromiso) no son texto libre y no se tocan.
- Dos números de ticket escritos seguidos sin `#` («4521 4522») suman 8 dígitos y se ocultan.
- Dos ramas que solo difieren en una cédula quedan con el mismo nombre depurado.
- Un texto vacío o un lote sin textos: se garantiza, con cero ocultados.
- Un dato escrito con palabras («arroba», números en letras) o el nombre de un socio no se detecta: `RNF-017` enumera cédulas, cuentas y correos.

## Requirements *(mandatory)*

### Functional Requirements

**Ingreso** *(`CU-03`, `RF-030`, `D-02`)*

- **FR-001**: El ingreso DEBE hacerse solo mediante el proveedor de identidad institucional con OIDC; la plataforma NO DEBE pedir, recibir ni guardar contraseñas ni códigos de segundo factor.
- **FR-002**: Solo DEBEN ingresar cuentas que el proveedor declare como Jefe de Desarrollo o PMO; el dato que lo indica y sus valores se configuran. Ambos roles DEBEN tener la misma vista y los mismos permisos, en solo lectura sobre los datos de las herramientas.
- **FR-003**: Una cuenta sin rol autorizado NO DEBE obtener sesión ni quedar registrada, y DEBE ver un mensaje claro de acceso no autorizado.
- **FR-004**: Al ingresar DEBE registrarse o actualizarse el usuario de gestión con su cuenta institucional y rol; no se guarda ningún otro dato de la persona en el almacenamiento consolidado.
- **FR-005**: La respuesta del proveedor DEBE verificarse (origen, destinatario, firma, vigencia y correspondencia con la petición hecha) y usarse una sola vez.
- **FR-006**: La pantalla de acceso DEBE conservar la estética del prototipo, tomar sus textos del catálogo, no tener selector de perfil ni campos de credenciales y funcionar en 1920x1080, 768x1024 y 360x640 px.
- **FR-007**: La operación `autenticarSesionTLS13` de `UsuarioGestion` DEBE responder si esa sesión está vigente y autorizada.

**Sesión y protección** *(`RNF-011`, `RNF-013`)*

- **FR-008**: Toda operación DEBE exigir sesión salvo las declaradas públicas (estado del proceso, inicio y retorno del ingreso, y cierre de sesión, que sigue exigiendo el origen correcto). Una operación nueva queda protegida sin hacer nada.
- **FR-009**: Las respuestas sin sesión, sin autorización o sin poder comprobarla DEBEN usar los códigos ya acordados en `003` (`sesion-requerida`, `acceso-no-autorizado`, `servicio-no-disponible`); ante la duda no se entregan datos.
- **FR-010**: La sesión DEBE ser válida en cualquiera de las instancias que atienden y la credencial del navegador NO DEBE ser legible por código de la página ni contener datos de la persona.
- **FR-011**: La sesión DEBE vencer a los 30 minutos sin acciones de la persona y a las 8 horas del ingreso. El refresco automático no cuenta como actividad; la interacción de la persona con la pantalla sí. Los dos tiempos pueden reducirse por configuración, no ampliarse.
- **FR-012**: Cerrar la sesión o vencer DEBE invalidarla y cortar todas sus actualizaciones abiertas, en cualquier instancia, en menos de 200 ms y sin conexiones huérfanas. Si el proveedor lo ofrece, también se cierra su sesión.
- **FR-013**: Al quedar sin sesión, la web DEBE volver a la pantalla de acceso y retirar los datos mostrados.
- **FR-014**: Las peticiones que cambian algo DEBEN rechazarse si no se originan en la plataforma.
- **FR-015**: Fuera del entorno local, las direcciones del proveedor de identidad, del retorno del ingreso y de la web DEBEN ser `https`, la credencial de sesión DEBE viajar solo cifrada y el navegador DEBE quedar obligado a usar canal cifrado.
- **FR-016**: Las operaciones protegidas DEBEN disponer de la cuenta, el nombre y el rol de la sesión. El nombre es el que declara el proveedor y, si no lo declara, la cuenta.
- **FR-017**: Las operaciones de consultar la sesión, avisar actividad y cerrarla DEBEN sumarse a la API acordada en `003` con ejemplos, sin cambiar las 10 existentes; la web y el servidor de ejemplo DEBEN seguir funcionando juntos.

**Compuerta de privacidad** *(`RNF-017`, `CU-01` `3a`)*

- **FR-018**: DEBE existir la implementación real del contrato de privacidad de `003`, sin cambiarlo, disponible para los procesos; el sustituto sigue sin poder usarse en la aplicación.
- **FR-019**: DEBE ocultar toda dirección de correo y, salvo lo que protege FR-020, toda secuencia de 8 o más dígitos, aunque venga separada por espacios, guiones, puntos o guiones bajos (hasta 3 seguidos), pegada a letras, con dígitos de otras escrituras o con caracteres invisibles intercalados.
- **FR-020**: NO DEBE alterar las referencias `#ID`, `GLPI #ID`, `REQ` e `INI.TI` de hasta 7 dígitos, los códigos POA y PETI, los tipos de commit ni las huellas de commit completas (40 o 64 caracteres hexadecimales con al menos una letra).
- **FR-021**: DEBE ser determinista e idempotente, conservar el orden y la cantidad de textos e informar cuántos datos ocultó.
- **FR-022**: DEBE verificar su propia salida; si algo queda, si una entrada no es texto o si ocurre cualquier error, DEBE responder que no garantiza, sin devolver ningún texto.
- **FR-023**: NO DEBE escribir los textos en registros, colas, errores ni almacenamiento, ni enviarlos fuera del proceso.

**Registros** *(Principio II)*

- **FR-024**: Ingresos, rechazos, cierres e intentos de usar una sesión que ya no vale DEBEN quedar registrados sin cuenta, nombre, correo, credenciales, códigos de ingreso ni parámetros de dirección. Los avisos entre instancias solo llevan una referencia opaca de la sesión.
- **FR-025**: El proveedor simulado DEBE usar solo cuentas ficticias y NO DEBE poder usarse en producción.

**Reingreso**

- **FR-026**: Cada ingreso DEBE pedir al proveedor que la persona se identifique de nuevo, aunque este conserve su propia sesión.

**Desbloqueo de los lotes** *(`base-v1`)*

- **FR-027**: Las operaciones `consultarYFiltrarTablero` y `gestionarAlertaOperativa` DEBEN poder implementarse desde las carpetas de los lotes, sin editar la zona congelada y sin cambiar sus firmas; mientras nadie las implemente, siguen fallando a la vista.
- **FR-028**: La prueba de inventario del dominio DEBE seguir comprobando atributos y nombres de operaciones, sin exigir que las operaciones fallen.

### Key Entities *(include if feature involves data)*

- **Usuario de gestión** (`UsuarioGestion`, ya en `001`/`002`): cuenta institucional y rol autorizado. Sin cambios de atributos ni de almacenamiento.
- **Sesión**: estado temporal, fuera del almacenamiento consolidado: cuenta, nombre, rol, momento del ingreso y de la última actividad. Desaparece al cerrar o vencer.

## Matriz de trazabilidad *(constitución, Flujo de Trabajo)*

| Origen | Requisito | Prueba |
|---|---|---|
| `RF-030`, `HU-001`: ambos roles, misma vista, solo lectura | FR-002 | Ingreso de Jefatura y de PMO con el mismo resultado |
| `RF-030`: desarrolladores sin acceso | FR-003 | Cuenta de desarrollador rechazada y no registrada |
| `CU-03`: identificación en cada ingreso | FR-026 | La petición al proveedor la exige |
| `vista-logica` §4.15: usuario de gestión | FR-004 | Usuario creado o actualizado, con sus filtros intactos |
| `AGENTS.md` §7.4: los lotes implementan el dominio | FR-027, FR-028 | Operación con un puerto de prueba y sin él; inventario sin exigir fallos |
| `CU-03`: valida credenciales institucionales; `D-02` | FR-001, FR-005, FR-010, FR-014 | Ingreso simulado; retornos alterados o repetidos; atributos de la credencial; origen ajeno rechazado; pantalla sin campos |
| `CU-03`: precondición de `CU-04`–`CU-08` | FR-008, FR-009, FR-016 | Cada operación sin sesión; operación nueva protegida |
| `CU-03`: libera recursos al cierre; `RNF-011` | FR-012 | Cierre medido con actualizaciones en dos instancias |
| `CU-04` `5a`: cierre o expiración por inactividad | FR-011, FR-012, FR-013 | Límites de 30 min y 8 h con reloj controlado |
| `CU-04` `2c`, `CU-05` `4c`: sesión caducada | FR-009, FR-013 | Respuesta y vuelta a la pantalla de acceso |
| `RNF-012` | FR-006 | Capturas en los 3 tamaños comparadas con el prototipo |
| `RNF-013`: tráfico cifrado | FR-015 | Configuración de producción con `http` rechazada; atributos de la credencial. La terminación TLS 1.3 se comprueba en el despliegue (ver Assumptions) |
| `vista-logica` §4.15 `autenticarSesionTLS13` | FR-007 | Sesión vigente, vencida y no autorizada |
| `RNF-017`, `CU-01` paso 3 | FR-018–FR-021 | Corpus ficticio, incluido el simulador `datosPersonales` |
| `CU-01` `3a` | FR-022 | Fallo provocado: no garantiza y no devuelve textos |
| `RNF-002`, Principio V | FR-006, FR-009 | Revisión de textos y de respuestas de error |
| Principio II: sin datos personales en registros ni colas | FR-023, FR-024, FR-025 | Captura de registros y avisos tras cada flujo |
| `CU-03`: operaciones para la web | FR-017 | Las 13 operaciones con sus ejemplos |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: el 100 % de las operaciones no públicas responde sin datos cuando no hay sesión vigente y autorizada.
- **SC-002**: la plataforma tiene 0 campos de contraseña o de segundo factor.
- **SC-003**: tras cerrar sesión, en menos de 200 ms quedan 0 actualizaciones abiertas y 0 peticiones aceptadas con ella.
- **SC-004**: el 100 % de los datos personales ficticios del corpus de prueba queda oculto y el 100 % de las referencias de trabajo del corpus queda intacto.
- **SC-005**: 0 datos personales en registros, errores y colas capturados durante las pruebas.
- **SC-006**: la pantalla de acceso se usa completa en los 3 tamaños.

## Assumptions

- **Proveedor real**: la COAC aún no entregó sus datos (dirección, cliente y cómo declara el rol). Todo eso se configura; cambiarlos no cambia el código. El segundo factor lo exige el proveedor.
- **TLS 1.3** se termina en el proxy de producción (`vista-fisica-despliegue`), cuyo despliegue quedó fuera desde `001`. Aquí se cumple lo que depende de la aplicación; la versión se comprueba al desplegar.
- **Puertos de `UsuarioGestion`**: `consultarYFiltrarTablero` la implementa `030` (con `023`) y `gestionarAlertaOperativa`, `032`.
- **Depuración a los 24 meses**: `002` ya la habilita con su identidad propia; la programa `012`.
- **Quién aplica la compuerta** y aborta el lote es `012`, que le entrega todos los textos libres (asunto, motivo, nombres de proyecto, rama y repositorio, mensajes, títulos, `referenciaGlpi` y los textos de estado) y descarta el enlace al origen que la compuerta altere. `verificarCompuertaLOPDP` es de su clase `ExpedienteTrazabilidad`.
- **Identificadores estructurados** (códigos, huellas, cuentas institucionales y nombres del personal) no son texto libre y no pasan por la compuerta: `RNF-017` protege datos de socios y la correlación los necesita intactos.
- **Cierre con confirmación de bitácora** (`RF-027`) es de `032`.
- **Fuera de alcance**: cabecera, menú de usuario y componentes visuales compartidos (`005`); gestión de cuentas y roles (vive en el proveedor); bitácora de seguridad en el `SIEM` (despliegue).
