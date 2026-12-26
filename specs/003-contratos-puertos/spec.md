# Feature Specification: Contratos y puertos compartidos

**Feature Branch**: `003-contratos-puertos`, creada desde `main` con `002` integrado

**Created**: 2026-12-25

**Status**: Diseño aprobado por el Líder (2026-12-25)

**Input**: "Contratos y puertos compartidos (Fase A, Líder): contratos HTTP/OpenAPI y DTOs, contratos de eventos, puertos de
integración externa en `utilitarios/` (D-03, D-05) y los contratos y simuladores que consumirán los tres lotes en Fase B.
Evaluar si el puerto de Redmine/GLPI debe contemplar horas estimadas para `022` o si la carga semanal se calcula con otro
criterio definido en `docs/`."

## Contexto

Es el tercer spec de la Fase A. No entrega comportamiento de negocio: entrega **lo que un lote le promete a otro**, para
que los tres trabajen en paralelo sin esperarse. Todo lo que aquí se define queda congelado en `base-v1` y después solo
cambia con un PR `base/*` del Líder. Sus usuarios son los integrantes del equipo.

Hay cuatro fronteras que acordar:

1. **Entrada**: qué entrega cada una de las 4 herramientas de origen al proceso de sincronización.
2. **Entre procesos**: cómo avisa la sincronización a las alertas y al tablero (ADR-003).
3. **Pantalla**: qué pide la web al servidor y qué recibe (`CU-04` a `CU-08`).
4. **Salida**: cómo se enmascara, se notifica y se genera un documento.

## Clarifications

### Session 2026-12-25

- Q: ¿Qué se hace con las horas, fechas y dependencias por tarea que exigen `RF-002` y `RF-033` y que ni el diccionario ni el esquema guardan? → A: Se guardan las cuatro: en el contrato, en el almacenamiento y como datos de `TareaIssue` (D-09).
- Q: ¿Se guarda el asunto de tareas e incidentes que muestra el prototipo? → A: Sí, siempre después de la compuerta de privacidad (D-09).
- Q: ¿Cuánto suma a la carga una tarea activa sin horas estimadas? → A: 0 horas; sigue contando como tarea y en puntos, y se marca «sin estimación».
- Q: ¿Se instalan ya las bibliotecas de correo y documentos de `031` y `033`? → A: No. `003` agrega solo lo que sus contratos usan; las otras entran con un PR `base/*` cuando su dueño las proponga.
- Q: ¿Entran los textos del prototipo sin respaldo en `docs/` (especialidad, diagnóstico con recomendación, conteo de datos enmascarados)? → A: No. Se omiten de los contratos y de la pantalla.
- Q: ¿De dónde salen los enlaces al origen que pide `CU-06`? → A: Cada herramienta los entrega en su lote y se guardan (D-09).
- Q: ¿Se guardan la criticidad y el módulo de una alerta? → A: Sí; qué nivel corresponde a cada motivo lo propone `031` y lo aprueba el Líder (D-09).
- Q: ¿Qué pasa si el origen no trae complejidad, horas o fecha compromiso? → A: Se admiten vacíos y se muestran «sin dato»; el módulo sigue obligatorio y se hereda del proyecto (D-09).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entrada acordada de las cuatro herramientas (Priority: P1)

Quien construye la sincronización y quien implementa las reglas saben exactamente qué dato llega de `Redmine`, `GLPI`,
`GitLab` y `SonarQube`, con qué nombre y cuándo puede faltar. Pueden probar su trabajo con simuladores que entregan datos
ficticios y reproducen los fallos previstos, sin acceso a los sistemas reales.

**Why this priority**: todo indicador nace de estos datos; un campo que falte aquí no puede calcularse después.

**Independent Test**: cada simulador entrega un lote que cumple el contrato; los escenarios de fuente caída, respuesta
lenta, credencial rechazada y datos con datos personales ficticios se pueden activar a voluntad.

**Acceptance Scenarios**:

1. **Given** un simulador de fuente, **When** se pide el lote, **Then** recibe los datos en la forma acordada y la marca temporal de la extracción.
2. **Given** el contrato de extracción, **When** se revisa, **Then** no ofrece ninguna operación que cree, cambie o borre datos en el origen (`RNF-003`).
3. **Given** una fuente configurada para fallar, **When** se pide el lote, **Then** la respuesta distingue espera agotada, indisponibilidad, credencial rechazada y respuesta inválida, sin entregar un lote vacío como si fuera válido.
4. **Given** un dato opcional ausente en el origen (responsable, tipo de commit, estimación), **When** llega el lote, **Then** se entrega como ausente y nunca como cero, vacío inventado o texto de relleno.

---

### User Story 2 - La pantalla se construye sin esperar al servidor (Priority: P1)

Quien construye el tablero, los filtros, la auditoría, las alertas y el reporte dispone de la descripción de cada
consulta y acción, con ejemplos válidos y un servidor de ejemplo, y trabaja contra ellos hasta que exista el real.

**Why this priority**: los lotes 2 y 3 tienen interfaz; sin contrato, pantalla y servidor se descubren incompatibles al
integrar.

**Independent Test**: todos los ejemplos cumplen su contrato; el servidor de ejemplo responde cada consulta declarada;
un cambio de contrato sin actualizar ejemplos o tipos de la web hace fallar la verificación.

**Acceptance Scenarios**:

1. **Given** el contrato del tablero, **When** la web pide el estado consolidado, **Then** recibe todo lo que la vista aprobada muestra, con la marca de última sincronización de cada fuente (`CU-04`, flujo `2a`).
2. **Given** que aún no hubo ninguna sincronización, **When** se consulta, **Then** la respuesta lo dice de forma distinta a «cero resultados» (`CU-04` `2b`).
3. **Given** un rango de fechas invertido, **When** se filtra, **Then** se rechaza con un motivo que la web traduce a español claro (`CU-05` `3a`).
4. **Given** una combinación sin coincidencias, **When** se filtra, **Then** la respuesta es válida y marca cero resultados (`CU-05` `4a`).
5. **Given** un expediente depurado o con rastro corrupto, **When** se audita, **Then** la respuesta no contiene datos parciales (`CU-06` `2b`, `4a`).
6. **Given** cualquier respuesta de error, **When** llega a la web, **Then** no contiene trazas, mensajes internos ni datos consultados (Principio V).

---

### User Story 3 - La sincronización avisa sin conocer a quién (Priority: P1)

Al terminar un ciclo, la sincronización publica que hubo cambios. Las alertas y el tablero se enteran, cada uno por su
cuenta, aunque corran en otro proceso, y ninguno puede frenar la sincronización.

**Why this priority**: `031` y `030` dependen de este aviso y `012` se construye al final; sin contrato quedan bloqueados.

**Independent Test**: publicar un aviso de ejemplo y comprobar que dos suscriptores lo reciben una vez cada uno; un
suscriptor que falla no afecta al otro ni a quien publica.

**Acceptance Scenarios**:

1. **Given** dos suscriptores, **When** se publica el fin de un ciclo, **Then** ambos lo reciben con los identificadores de lo que cambió.
2. **Given** un suscriptor caído o que falla, **When** se publica, **Then** la publicación termina bien y el otro recibe el aviso (Principio III).
3. **Given** un lote sin terminar la sincronización, **When** publica un aviso simulado, **Then** los demás lotes reaccionan igual que ante uno real.
4. **Given** dos instancias que atienden sesiones, **When** se publica, **Then** ambas reciben el aviso del tablero y solo una procesa el de alertas.

---

### User Story 4 - Canales, documentos y privacidad intercambiables (Priority: P2)

Quien envía avisos o genera el informe usa un contrato que no depende del proveedor y tiene sustitutos para probar
fallos. Quien sincroniza tiene el contrato de la compuerta de privacidad antes de que exista.

**Why this priority**: permite probar la conmutación a correo (`RF-025`) y el aborto del lote (`3a`) sin proveedores
reales.

**Independent Test**: con los sustitutos se provoca fallo de mensajería, fallo de ambos canales y compuerta que no
garantiza el enmascaramiento.

**Acceptance Scenarios**:

1. **Given** el canal de mensajería configurado para fallar, **When** se envía, **Then** el resultado informa el fallo sin lanzar un error sin control.
2. **Given** un canal que no garantiza el cifrado mínimo, **When** se usa, **Then** el envío se informa como fallido (`RNF-015`).
3. **Given** la compuerta configurada para no garantizar el 100 %, **When** se le entrega un lote, **Then** lo informa y no devuelve contenido (`CU-01` `3a`).

### Edge Cases

- Una fuente responde correctamente con cero registros: es un lote válido y distinto de una fuente caída.
- La referencia `GLPI #ID` llega mal escrita: se entrega el texto original; normalizarla no es tarea del contrato.
- El mismo commit o ticket llega en dos ciclos: el contrato entrega la llave que permite reconocerlo.
- Un incidente no tiene responsable, una tarea no tiene historia o un commit no tiene tipo (D-08).
- El aviso de fin de ciclo se entrega dos veces: el suscriptor puede reconocerlo.
- Una sesión ausente o caducada en cualquier consulta (`CU-04` `2c`).
- La instancia que atiende pierde y recupera la conexión de avisos: sus sesiones vuelven a pedir el estado completo.
- El origen entrega una dirección que no es `http` ni `https`, o con clave: se descarta la dirección, no el lote.

## Requirements *(mandatory)*

### Functional Requirements

**Entrada desde las fuentes**

- **FR-001**: DEBE existir un contrato de extracción por cada fuente que solo permita leer.
- **FR-002**: El contrato de `Redmine` DEBE incluir la jerarquía (iniciativa POA/PETI, historia o iniciativa TI, tarea), responsable, estado, complejidad, porcentaje reportado, prioridad y módulo del core.
- **FR-003**: El contrato DEBE incluir por tarea la línea base que exigen `RF-002`, `RF-004`, `RF-012` y `RF-033`: horas estimadas, fecha de inicio, fecha de fin y dependencias («precede a»). Cada una puede faltar.
- **FR-004**: El contrato de `GLPI` DEBE incluir código de ticket, criticidad, prioridad, si está activo, responsable y estimación manual cuando exista (`RF-003`).
- **FR-005**: El contrato de `GitLab` DEBE incluir ramas, solicitudes de fusión y su aprobación, commits con autor y tipo, revisores de QA cruzado y resultado de las validaciones automáticas.
- **FR-006**: El contrato de `SonarQube` DEBE incluir bugs críticos y vulnerabilidades abiertas por análisis, y a qué trabajo pertenece.
- **FR-007**: El resultado de una extracción DEBE distinguir éxito, espera agotada, indisponibilidad, credencial rechazada y respuesta inválida, y llevar la marca temporal.
- **FR-008**: DEBE existir un simulador por fuente, con datos solo ficticios y coherentes con la semilla de `002`, capaz de reproducir los fallos de FR-007.

**Datos que quedan guardados** *(D-09)*

- **FR-025**: El almacenamiento DEBE guardar por tarea las horas estimadas, las fechas de inicio y fin, las dependencias y el asunto; por incidente el asunto; y por actividad de código el repositorio y si la revisión sigue pendiente. Las clases del dominio correspondientes DEBEN recibir esos datos, sin operaciones nuevas.
- **FR-026**: Todo texto libre de origen (asunto, motivo de cambio de estado, nombre de proyecto, de rama y de repositorio, mensaje y título) DEBE analizarse y guardarse solo después de pasar la compuerta de privacidad.
- **FR-027**: Una estimación ausente DEBE conservarse como ausente; para la carga vale 0 horas y la web la puede distinguir de un cero real.
- **FR-028**: Cada lote de origen DEBE traer la dirección de los elementos que la auditoría enlaza y el almacenamiento DEBE guardarla para la auditoría (`RF-010`).
- **FR-029**: El almacenamiento DEBE guardar la criticidad y el módulo de cada alerta.
- **FR-030**: La complejidad de una tarea y las horas y la fecha compromiso de una historia DEBEN admitirse vacías; el módulo es obligatorio y se hereda del proyecto.

**Avisos entre procesos**

- **FR-009**: DEBE existir un contrato de publicación y suscripción de avisos del dominio y un aviso de fin de ciclo con la marca del ciclo, los identificadores de lo que cambió y las fuentes que usaron respaldo.
- **FR-010**: El aviso de alertas DEBE procesarlo una sola instancia sin perderse, y el del tablero DEBE llegar a todas las instancias que atienden sesiones; el fallo de un suscriptor no afecta a quien publica ni a los demás.
- **FR-011**: DEBE existir un sustituto en memoria del contrato de avisos, con el mismo comportamiento.
- **FR-012**: Los avisos y todo lo que se guarde para entregarlos NO DEBEN contener textos de origen ni datos personales.

**Estado de la sincronización**

- **FR-013**: DEBE existir un contrato para registrar y leer, por fuente, la marca de la última consolidación exitosa y si el ciclo vigente usó un respaldo (`RNF-008`, `CU-04` `2a`/`2b`).

**Consultas y acciones de la web**

- **FR-014**: DEBE existir un contrato publicado y versionado para: estado consolidado del tablero y sus actualizaciones (`CU-04`), filtrado (`CU-05`), auditoría de un expediente (`CU-06`), lista y gestión de alertas (`CU-07`) y generación del informe trimestral (`CU-08`).
- **FR-015**: Cada operación DEBE declarar sus respuestas válidas, vacías y de error, incluida la sesión ausente.
- **FR-016**: Cada operación DEBE tener ejemplos ficticios que cumplan el contrato y un servidor de ejemplo que los entregue.
- **FR-017**: Los tipos que usan el servidor y la web DEBEN salir de una sola definición; una divergencia DEBE hacer fallar la verificación.
- **FR-018**: La actualización incremental DEBE entregar solo lo que cambió, sin que la web recargue la vista (`RF-034`).
- **FR-019**: Las respuestas NO DEBEN exponer mensajes internos, trazas ni nombres de tablas o clases; los valores de catálogo viajan como códigos estables que la web traduce desde su catálogo de textos.
- **FR-031**: La web DEBE tener un único punto donde se configura la dirección del servidor.

**Salidas**

- **FR-020**: DEBE existir un contrato de envío de notificaciones independiente del proveedor, con un sustituto capaz de fallar por canal.
- **FR-021**: DEBE existir un contrato de generación de documentos (PDF y hoja de cálculo) con un sustituto.
- **FR-022**: DEBE existir el contrato de la compuerta de privacidad, con un sustituto; la implementación real es de `004`.

**Congelación**

- **FR-023**: Todo contrato de este spec DEBE quedar en zona congelada: un lote lo usa y no puede editarlo.
- **FR-024**: `base-v1` DEBE traer las dependencias y conexiones que los contratos necesitan, para que ningún lote tenga que tocar la zona congelada para empezar. Las bibliotecas que solo necesita la implementación real de `031` y `033` quedan fuera.

### Key Entities *(include if feature involves data)*

No crea entidades de dominio. Define **formas de intercambio**:

| Forma | Quién produce | Quién consume |
|---|---|---|
| Lote de cada fuente (4) y resultado de extracción | `010` | `012`, `020`–`022` |
| Aviso de fin de ciclo | `012` | `031`, `030` |
| Estado de sincronización por fuente | `010`/`012` | `030` |
| Tablero, filtro, auditoría, alertas, informe | `030`, `023`, `013`, `032`, `033` | la web de cada lote |
| Notificación, documento, resultado de la compuerta | `031`, `033`, `004` | `031`, `033`, `012` |

## Matriz de trazabilidad *(constitución, Flujo de Trabajo)*

`AGENTS.md` §7.3 no asigna `RF` a este spec. La matriz recoge lo que los contratos deben sostener; el comportamiento lo
prueba el spec de lote indicado.

| Origen | Qué aporta `003` | Requisito | Prueba |
|---|---|---|---|
| `RF-011`, `RNF-003` (cierra `010`) | Extracción sin operaciones de escritura | FR-001 | Inventario de operaciones del contrato |
| `RF-012`, `RF-033` (`020`) | Línea base en el contrato de entrada | FR-002, FR-003 | Lote simulado con la jerarquía completa |
| `RF-002`, `RF-003` (`022`) | Horas de tareas e incidentes | FR-003, FR-004, FR-025, FR-027 | Lote con y sin estimación, guardado y leído |
| `RF-004` (`020`) | Fechas y dependencias guardadas | FR-003, FR-025 | Guardar y leer una tarea con dependencia |
| `RF-010`, `CU-06` paso 5 (`013`) | Enlaces al origen guardados | FR-028 | Guardar y leer el enlace de cada elemento |
| `RF-006`, `RF-023`, `RNF-007` (`031`, `032`) | Criticidad y módulo de la alerta | FR-029 | Guardar y leer una alerta con ambos |
| `RF-033`, D-09 (`012`, `020`) | Datos ausentes admitidos | FR-030 | Tarea sin complejidad e historia sin horas ni fecha |
| Principios II y VI | Textos libres enmascarados | FR-025, FR-026 | Textos ficticios con dato personal en el simulador |
| `RF-014`, `RF-017` (`012`, `021`) | Evidencia de código y QA | FR-005, FR-006 | Lote simulado con revisor y pipeline |
| `CU-01` `2a`, `2b`; `RNF-008` (`010`) | Fallos distinguibles y marca por fuente | FR-007, FR-008, FR-013 | Simulador caído, lento y con credencial rechazada |
| `CU-01` `3a`; `RNF-017` (`004`, `012`) | Contrato de la compuerta; avisos sin textos | FR-012, FR-022 | Sustituto que no garantiza; inventario del aviso |
| ADR-003, `RNF-016` | Avisos desacoplados | FR-009, FR-010, FR-011 | Dos suscriptores, uno fallando |
| `RF-034`, `RNF-014` (`030`) | Actualización incremental en cada instancia | FR-010, FR-018, FR-031 | Dos instancias reciben; ejemplo con solo lo cambiado |
| `CU-04` `2a`, `2b`, `2c` (`030`) | Respuestas del tablero | FR-014, FR-015 | Ejemplo por cada flujo |
| `CU-05` `3a`, `4a`, `4b`, `4c`, `6a`; `RF-028`, `RF-039` (`023`) | Contrato de filtrado | FR-014, FR-015 | Ejemplo por cada flujo |
| `CU-06` `2a`, `2b`, `3a`, `4a` (`013`) | Contrato de auditoría | FR-014, FR-015 | Ejemplo por cada flujo |
| `RF-026`, `RF-027` (`032`) | Gestión de alertas | FR-014 | Ejemplo de atender y seguir |
| `RF-040` (`033`) | Informe trimestral | FR-014, FR-021 | Ejemplo y sustituto del generador |
| `RF-024`, `RF-025`, `RNF-015` (`031`) | Contrato de canales | FR-020 | Fallo de mensajería y de ambos canales |
| `RF-030`, `CU-03` (`004`) | Toda consulta exige sesión | FR-015 | Respuesta sin sesión en cada operación |
| Principio V · `RNF-002` | Sin códigos ni mensajes internos en errores | FR-019 | Revisión de ejemplos de error |
| Principio VII · `AGENTS.md` §7.4 | Zona congelada | FR-023 | Cambio desde un lote rechazado |
| `AGENTS.md` §7.3 (arranque de los lotes) | Ejemplos, servidor de ejemplo, tipos únicos y dependencias | FR-016, FR-017, FR-024 | Servidor de ejemplo; desvío de tipos detectado; lote sin tocar la zona congelada |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 4 de 4 fuentes tienen contrato y simulador; 0 operaciones de escritura.
- **SC-002**: 100 % de las operaciones de la web tienen ejemplo válido para cada respuesta declarada.
- **SC-003**: cada flujo alterno o de excepción de la matriz se puede provocar con un simulador o un ejemplo.
- **SC-004**: un integrante levanta el servidor de ejemplo con una sola orden.
- **SC-005**: 100 % de los intentos de un lote de modificar un contrato son rechazados por los controles.
- **SC-006**: 0 datos personales reales o de socios en simuladores y ejemplos, salvo los ficticios que prueban la compuerta.

## Assumptions

- **Fuera de alcance**: adaptadores reales hacia las 4 herramientas (`010`), envío real de avisos (`031`), generación real de documentos (`033`), acceso, sesiones y enmascaramiento real (`004`), componentes visuales (`005`) y toda regla de negocio.
- Los simuladores sustituyen a la fuente en el contrato de extracción. Imitar las respuestas HTTP de cada herramienta es parte de las pruebas de `010`.
- El acceso y la sesión (`CU-03`) los define `004`; aquí solo se declara que cada consulta los exige.
- La auditoría de `CU-06` no incluye exportación: ningún `RF` ni flujo la pide.
- Los contratos no añaden operaciones ni clases al dominio; las firmas de `vista-procesos` §3 no cambian. FR-025 y FR-030 añaden o vuelven opcionales datos de cuatro clases y del almacenamiento; FR-028 y FR-029 solo tocan el almacenamiento. Lo ampara D-09 (`enmienda-constitucion.md`).
- El prototipo muestra la especialidad del desarrollador, un diagnóstico con recomendación y el conteo de datos enmascarados: se omiten.
- El nombre de la historia o iniciativa no se guarda: la vista aprobada muestra su código y tipo.
