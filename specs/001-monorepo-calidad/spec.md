# Feature Specification: Base del monorepo y controles de calidad

**Feature Branch**: `001-monorepo-calidad`, creada desde `base/spec-kit`, donde queda guardado este diseño

**Created**: 2026-12-23

**Status**: Aprobado por el Líder el 2026-12-23

**Input**: "Base del monorepo y controles de calidad de trazabilidad-web: backend con dos arranques (API y worker ETL), frontend, entorno local con contenedores, configuración validada, CI y verificación automática de fronteras de capas y de lotes."

## Contexto

Es el primer spec de la Fase A. No entrega funciones de negocio: entrega el terreno común para que tres
personas trabajen en paralelo sin romper la arquitectura ni pisarse. Sus usuarios son los integrantes del equipo.

## Clarifications

### Session 2026-12-23

- Q: ¿La web se entrega como sitio estático y las capas con reglas más estrictas que la muestra de `docs/`? → A: Sí, ambas aprobadas.
- Q: ¿Cuál es el usuario de GitHub del Líder? → A: `CarlosValladares215`.
- Q: Si el Líder toca `docs/`, ¿el control bloquea o advierte? → A: Solo advierte.
- Q: ¿Dónde corre Docker? → A: En `localhost` para el equipo; también debe servir un Docker remoto por SSH sin cambiar archivos versionados.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Levantar el sistema en un equipo nuevo (Priority: P1)

Un integrante clona el repositorio y pone en marcha todo el sistema en su computador: la web, el servicio de
consulta (API), el proceso periódico (worker ETL), la base de datos y el servicio de colas.

**Why this priority**: sin una base que arranque igual para los tres, ningún otro spec puede empezar.

**Independent Test**: en una copia limpia del repositorio, seguir la guía de inicio y comprobar que los cinco
servicios responden.

**Acceptance Scenarios**:

1. **Given** una copia limpia y las herramientas requeridas, **When** se sigue la guía de inicio, **Then** los cinco servicios quedan en estado operativo.
2. **Given** el sistema en marcha, **When** se detiene el worker, **Then** la API y la web siguen respondiendo, y viceversa.
3. **Given** el sistema en marcha, **When** se ordena detener un proceso, **Then** termina de forma ordenada, sin que el entorno tenga que forzarlo.
4. **Given** la web en marcha, **When** se abre en 1920x1080, 768x1024 y 360x640 px, **Then** muestra una página inicial en español, sin desplazamiento horizontal ni códigos técnicos.
5. **Given** solo la base de datos y las colas en contenedores, **When** se ejecutan los procesos directamente en el equipo, **Then** funcionan igual.
6. **Given** los contenedores en otra máquina accesible por SSH, **When** el integrante cambia solo su configuración local, **Then** el sistema levanta y se comprueba igual, sin cambios en archivos versionados.

---

### User Story 2 - Impedir dependencias prohibidas entre capas (Priority: P1)

Cuando alguien escribe una dependencia que la arquitectura prohíbe, una verificación automática la rechaza e
indica qué archivo y qué regla la causan.

**Why this priority**: es la garantía del Principio VII. Añadirla después obligaría a corregir código ya escrito.

**Independent Test**: introducir un caso de violación por cada regla y comprobar que todos se rechazan, y que la
base sin violaciones pasa.

**Acceptance Scenarios**:

1. **Given** la base sin cambios, **When** se ejecuta la verificación, **Then** informa 0 violaciones.
2. **Given** un utilitario que usa un dominio, **When** se ejecuta, **Then** falla y nombra archivo y regla.
3. **Given** un dominio que usa directamente una plataforma o una biblioteca de datos, red o colas, **When** se ejecuta, **Then** falla.
4. **Given** un dominio que usa otro en sentido contrario al orden permitido, **When** se ejecuta, **Then** falla.
5. **Given** una dependencia prohibida solo de tipos, **When** se ejecuta, **Then** también falla.

---

### User Story 3 - Revisar automáticamente cada propuesta de cambio (Priority: P1)

Cada propuesta de cambio (PR) recibe un resultado automático por control. El autor puede ejecutar los mismos
controles en su equipo antes de subir.

**Why this priority**: con tres ramas en paralelo, la revisión manual no basta para sostener la constitución.

**Independent Test**: evaluar un cambio válido y otro con un error por control, y comparar los resultados.

**Acceptance Scenarios**:

1. **Given** una propuesta válida, **When** se ejecutan los controles, **Then** todos quedan en verde.
2. **Given** una propuesta con un error de estilo, tipos, prueba, arquitectura, frontera, compilación, secreto o entorno local, **When** se ejecutan, **Then** falla el control correspondiente y los demás muestran su propio resultado.
3. **Given** un cambio local sin subir, **When** se ejecuta el comando único de verificación, **Then** se obtiene el mismo resultado que en la propuesta para los controles que no requieren contenedores.

---

### User Story 4 - Detectar una configuración incorrecta al arrancar (Priority: P2)

Si falta una variable o tiene un valor inválido, el proceso no arranca y dice cuáles son todas las que hay que
corregir, sin mostrar sus valores.

**Why this priority**: evita fallos tardíos y fugas de credenciales en registros, pero depende de que existan los procesos.

**Independent Test**: arrancar cada proceso con configuraciones incompletas o inválidas y revisar el mensaje.

**Acceptance Scenarios**:

1. **Given** dos variables ausentes, **When** arranca un proceso, **Then** termina con error y nombra las dos.
2. **Given** una credencial con formato inválido, **When** arranca, **Then** el mensaje nombra la variable y no muestra su valor.
3. **Given** un límite de espera mayor de 10 s o más de 3 reintentos, **When** arranca, **Then** se rechaza.
4. **Given** el entorno de producción, **When** el ciclo no es de 5 minutos, **Then** se rechaza; en local se admite uno más corto.

---

### User Story 5 - Impedir que un lote toque archivos ajenos (Priority: P2)

Si una rama de un lote modifica carpetas de otro lote o de la zona congelada, el control lo rechaza, lista los
archivos y dice de quién son.

**Why this priority**: solo actúa desde la Fase B, pero debe estar probado antes de `base-v1`.

**Independent Test**: evaluar listas de archivos simuladas por cada lote, sin necesidad de ramas reales.

**Acceptance Scenarios**:

1. **Given** una rama de un lote con cambios solo en sus carpetas, **When** se evalúa, **Then** pasa.
2. **Given** una rama del Lote 2 que modifica un archivo del Lote 3, **When** se evalúa, **Then** falla y nombra el archivo y su dueño.
3. **Given** una rama del Lote 3 que modifica `filtrado-tablero`, **When** se evalúa, **Then** falla, porque esa subcarpeta es del Lote 2.
4. **Given** una rama de lote que modifica `docs/`, `prototipo/` o la zona congelada, **When** se evalúa, **Then** falla.
5. **Given** una rama `base/*` propuesta por alguien distinto del Líder, **When** se evalúa, **Then** falla.

### Edge Cases

- Un archivo movido de una carpeta ajena a una propia cuenta como cambio en ambas.
- Un cambio que llegó desde la rama principal no se atribuye a la rama del lote.
- Una rama con un nombre no reconocido falla con un mensaje que explica los nombres válidos.
- Un archivo que no pertenece a ningún lote se trata como zona congelada.
- La versión del entorno de ejecución no es la requerida: la instalación se detiene y lo indica.
- Un puerto local ya está ocupado: se puede cambiar por configuración, sin editar código.
- La base de datos o las colas no están disponibles: este spec todavía no las usa; los procesos arrancan e informan solo su propio estado.
- Los integrantes trabajan en Windows y los controles corren en Linux: rutas y fines de línea no cambian el resultado.

## Requirements *(mandatory)*

### Functional Requirements

**Estructura y arranque**

- **FR-001**: El repositorio DEBE tener la estructura de `docs/vista-desarrollo-componentes.md` §6.1: 4 dominios, 7 utilitarios, 3 plataformas y 4 áreas web, cada una con su lugar ya creado y registrado para que ningún lote edite archivos comunes.
- **FR-002**: El backend DEBE tener dos arranques independientes desde el mismo código: `trazabilidad-api` y `trazabilidad-etl-worker`. Detener uno NO DEBE afectar al otro.
- **FR-003**: Cada proceso DEBE ofrecer una consulta de estado que solo diga si está operativo, sin revelar configuración, versiones ni secretos.
- **FR-004**: Cada proceso DEBE terminar de forma ordenada al recibir la orden de parada.
- **FR-005**: La web DEBE mostrar una página inicial neutra, en español y con textos tomados de un catálogo único, completa en los 3 tamaños oficiales y sin controles de demostración.

**Entorno local**

- **FR-006**: Todo el sistema DEBE levantarse en local con un solo comando, con los mismos artefactos previstos para producción y cambiando solo la configuración (`docs/vista-fisica-despliegue.md` §3.2).
- **FR-007**: DEBE poder levantarse solo la base de datos y las colas, para ejecutar los procesos directamente en el equipo.
- **FR-022**: El entorno DEBE usar `localhost` por defecto y admitir contenedores en una máquina remota cambiando solo configuración no versionada. NO DEBE depender de carpetas compartidas entre el equipo y los contenedores.
- **FR-008**: El repositorio DEBE declarar la versión exigida del entorno de ejecución y fijar todas las dependencias en un único archivo de bloqueo.
- **FR-009**: Los archivos de código nuevos DEBEN usar fines de línea uniformes, sin alterar ningún archivo de `docs/` ni `prototipo/`.

**Configuración**

- **FR-010**: Cada proceso DEBE validar toda su configuración antes de arrancar. Si hay errores, NO DEBE arrancar y DEBE nombrar todas las variables afectadas sin mostrar sus valores.
- **FR-011**: La configuración DEBE rechazar un límite de espera externo mayor de 10 s, más de 3 reintentos y, en producción, un ciclo distinto de 5 minutos. En local se admite un ciclo más corto.
- **FR-012**: DEBE existir un archivo de ejemplo versionado con el 100 % de las variables y solo valores ficticios. NO DEBE versionarse ningún secreto.

**Fronteras de capas**

- **FR-013**: DEBE rechazarse: (a) todo ciclo; (b) un dominio que use una plataforma o una biblioteca de datos, red o colas; (c) un utilitario que use un dominio; (d) una plataforma que use un dominio o un utilitario; (e) toda dependencia entre dominios contraria al orden `alertas-gobierno-pmo` → `trazabilidad-metricas` → `ejecucion-tecnica` → `planificacion-poa`.
- **FR-014**: La verificación DEBE incluir las dependencias solo de tipos y nombrar el archivo y la regla incumplida.
- **FR-015**: Cada regla de FR-013 DEBE tener una prueba con una violación deliberada que demuestre que se detecta.

**Controles automáticos**

- **FR-016**: Cada propuesta hacia la rama principal DEBE pasar 8 controles: estilo, tipos, pruebas, arquitectura, fronteras de lote, compilación, secretos y entorno local. Cada uno DEBE informar su resultado por separado.
- **FR-017**: DEBE existir un comando único que ejecute en local los 6 controles que no requieren contenedores (todos menos secretos y entorno local), con el mismo resultado. La identidad del autor solo se comprueba en la propuesta.

**Fronteras de lote**

- **FR-018**: Un único mapa DEBE relacionar cada spec con su lote, dueño y carpetas permitidas, igual que `AGENTS.md` §7.3 y §7.4. Lo no asignado es zona congelada.
- **FR-019**: Una rama de lote que modifique archivos fuera de sus carpetas DEBE fallar, indicando cada archivo y su dueño. Los archivos movidos o borrados también cuentan.
- **FR-020**: Solo el Líder DEBE poder proponer ramas `base/*` y las de los specs `001` a `005`. Si una de ellas toca `docs/` o `prototipo/`, el control DEBE advertirlo de forma visible.
- **FR-021**: Una rama con nombre no reconocido DEBE fallar con un mensaje que explique los nombres válidos.

### Key Entities

- **Configuración de entorno**: variables que cada proceso necesita, con su regla de validez y si son secretas.
- **Mapa de fronteras**: specs, lotes, dueños, carpetas permitidas y zona congelada.

No hay entidades de negocio en este spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un integrante nuevo pone en marcha los cinco servicios con un máximo de 3 comandos después de clonar.
- **SC-002**: Se detecta el 100 % de las violaciones de capa de prueba, con 0 falsos positivos sobre la base.
- **SC-003**: Se detecta el 100 % de los casos de prueba de frontera de lote, incluidos los de `filtrado-tablero`, archivos movidos y zona congelada.
- **SC-004**: El 100 % de las variables ausentes o inválidas se nombra en un solo intento de arranque, con 0 valores expuestos.
- **SC-005**: Cada propuesta de cambio muestra el resultado de los 8 controles en menos de 10 minutos.
- **SC-006**: 0 secretos y 0 datos personales reales en los archivos versionados por este spec.
- **SC-007**: La página inicial se ve completa en los 3 tamaños oficiales, con 0 códigos técnicos visibles.

## Matriz de trazabilidad

`AGENTS.md` §7.3 no asigna ningún RF ni RNF a este spec. La matriz cubre las obligaciones de arquitectura que sí le
tocan. Donde figura un RF o RNF, este spec **solo prepara** su cumplimiento; lo cierra el spec indicado.

| Fuente | Obligación | Requisito | Prueba |
|---|---|---|---|
| `vista-desarrollo` §6.1 | Árbol del repositorio | FR-001 | Estructura esperada presente y módulos registrados |
| `vista-desarrollo` §7 · Principio VII | Reglas de capas en CI | FR-013, FR-014, FR-015 | Una violación por regla y base limpia |
| `vista-física` §2 | Dos artefactos de backend y uno web | FR-002, FR-003, FR-004 | Arranque, estado y parada de cada proceso |
| `vista-física` §3.2 | Entorno local con los mismos artefactos | FR-006, FR-007, FR-022 | Cinco servicios operativos en `localhost` y en una máquina remota |
| `vista-desarrollo` §4 | Versiones del stack | FR-008 | Versión incorrecta rechazada; instalación desde el archivo de bloqueo |
| `RNF-008` (cierra `010`) | Espera de 10 s y 3 reintentos | FR-011 | 10 y 3 aceptados; 11 y 4 rechazados |
| `RF-029` (cierra `012`) | Ciclo de 5 minutos | FR-011 | 5 aceptado; otro valor rechazado en producción |
| `RNF-016` (cierran `010` y `031`) | Núcleo desacoplado de adaptadores | FR-013 | Dominio que usa una biblioteca de red, rechazado |
| Principio II | Sin secretos en Git | FR-010, FR-012, FR-016 | Secreto simulado detectado; mensajes sin valores |
| Principios V y VI · `RNF-012` | Interfaz sin códigos y en 3 tamaños | FR-005 | Página inicial revisada en los 3 tamaños |
| Principio I · `AGENTS.md` §4 | `docs/` y `prototipo/` protegidos | FR-009, FR-019, FR-020 | Cambio desde un lote rechazado |
| `AGENTS.md` §7.3 y §7.4 | Fronteras entre lotes | FR-018 a FR-021 | Casos por lote, zona congelada y nombre inválido |
| Principio VIII | Controles repetibles | FR-016, FR-017 | Un error por control produce un solo fallo esperado |

## Assumptions

- **Fuera de alcance**: esquema de datos y entidades (`002`), contratos, eventos y simuladores de las fuentes (`003`), acceso y privacidad (`004`), estética y componentes (`005`), despliegue en producción (proxy, bóveda, réplica).
- Cada spec de la Fase A agrega las variables y dependencias que necesita; el conjunto se congela en `base-v1`.
- Los límites de 3 comandos y 10 minutos son metas de trabajo del equipo, no requisitos de la COAC.
- El Líder se identifica en GitHub como `CarlosValladares215` (confirmado el 2026-12-23).
- Impedir la integración con un control en rojo exige activar la protección de `main` en GitHub. Lo hace a mano quien administre el repositorio.
- Los integrantes tienen Windows con la versión requerida de Node y acceso a Docker, local o remoto por SSH.
