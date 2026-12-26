# Feature Specification: Base común de la interfaz web

**Feature Branch**: `005-ui-base`, creada desde `main` con `004` integrado

**Created**: 2026-12-26

**Status**: Diseño aprobado por el Líder (2026-12-26)

**Input**: "Spec de Fase A (base global, dueño: Carlos, Líder). Base de interfaz web compartida: maqueta base,
navegación, estructura común, cliente HTTP y de actualizaciones en vivo, manejo de sesión y roles, y estados vacíos, de
carga y de error. Respeta los contratos web de `003`, el flujo de sesión y cierre entre pestañas y el reenvío `/api/` de
`004`, y las omisiones de `D-09`."

## Contexto

Es el quinto y último spec de la Fase A; al integrarlo se etiqueta `base-v1`. Entrega la vista única vacía pero completa,
con un lugar reservado para cada parte que construirán los tres lotes. Tras `base-v1` esta base es zona congelada: lo que
no quede resuelto aquí obligaría a un lote a pedir un cambio al Líder.

No implementa ningún caso de uso ni muestra datos del negocio: da la estructura, las piezas comunes y los puntos donde se
conectan los lotes.

## Clarifications

### Session 2026-12-26

- Q: ¿Cómo se da estilo a la web, si el prototipo usa un script externo que no se puede portar? → A: Con Tailwind al compilar (`tailwindcss` y `@tailwindcss/postcss`, con versión fija), aprobado por el Líder.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - La vista única con su estructura y su sesión (Priority: P1)

El Jefe de Desarrollo o la PMO, ya identificados, ven la vista aprobada: cabecera, tres secciones (Resumen, Equipo,
Módulos y Proyectos) y su menú de sesión, desde el que salen. Ambos roles ven lo mismo.

**Why this priority**: es el armazón sobre el que se monta todo lo demás y lo primero que se ve en `base-v1`.

**Independent Test**: con una sesión simulada, recorrer las tres secciones y cerrar la sesión en los 3 tamaños.

**Acceptance Scenarios**:

1. **Given** una sesión vigente, **When** se abre la plataforma, **Then** se ve la cabecera aprobada y la sección «Resumen».
2. **Given** la vista abierta, **When** se elige otra sección, **Then** cambia el contenido sin recargar la página y la sección activa queda marcada.
3. **Given** la vista abierta, **When** se abre el menú de sesión, **Then** se ven el nombre, el rol, «Solo lectura» y «Cerrar sesión», sin cambio de rol ni selector de perfil.
4. **Given** una sesión cerrada, vencida o no aceptada, **When** ocurre, **Then** vuelve la pantalla de acceso y no queda en pantalla ningún dato, panel ni ventana (también en las demás pestañas).
5. **Given** cualquiera de los 3 tamaños, **When** se usa la vista, **Then** no hay desplazamiento horizontal ni controles ocultos (`RNF-012`).
6. **Given** la vista abierta, **When** se revisa, **Then** no hay controles de demostración, simulador de tamaños ni códigos técnicos.

---

### User Story 2 - Paneles, ventana y avisos comunes (Priority: P1)

Los detalles se abren en un panel lateral o en una ventana centrada, y las confirmaciones en un aviso breve, con el
aspecto y el comportamiento del prototipo.

**Why this priority**: los usan la auditoría, las alertas y el reporte, y sin ellos no se puede conectar la parte de ningún lote.

**Independent Test**: abrir y cerrar cada uno con ratón y teclado en los 3 tamaños.

**Acceptance Scenarios**:

1. **Given** un panel o ventana abierta, **When** se pulsa Esc, el fondo o el botón de cerrar, **Then** se cierra y el foco vuelve a donde estaba.
2. **Given** un panel abierto, **When** se abre otro, **Then** queda solo el último.
3. **Given** un panel o ventana abierta, **When** se navega con el teclado, **Then** el foco no sale de ella.
4. **Given** un aviso breve, **When** pasan unos segundos, **Then** desaparece solo.

---

### User Story 3 - Cada lote conecta su parte sin tocar la base (Priority: P1)

Quien desarrolla un lote reemplaza el contenido reservado de su área y queda integrado en la vista. Cuando dos áreas de
lotes distintos deben hablarse (filtros que cambian las secciones, una fila que abre la auditoría), la base ya define cómo.

**Why this priority**: tres personas trabajan en paralelo y no pueden editar la base.

**Independent Test**: sustituir el contenido de un lugar reservado sin tocar ningún archivo fuera de su carpeta y comprobar
que aparece; comprobar en un banco de pruebas que lo que un área publica llega a otra.

**Acceptance Scenarios**:

1. **Given** un lugar reservado, **When** su área cambia su contenido, **Then** la vista lo muestra sin cambios en la base.
2. **Given** un filtro elegido desde el área de filtros, **When** otra área lo consulta, **Then** recibe la misma combinación, y retirarlo se refleja en ambas.
3. **Given** un código de expediente, **When** cualquier área pide auditarlo, **Then** se abre el panel de auditoría con ese código.
4. **Given** una sección, un panel o la ventana aún sin construir, **When** se abre, **Then** dice en español claro que está en preparación; las demás partes sin construir no se dibujan, y ninguna muestra cifras ni datos inventados.

---

### User Story 4 - Pedir datos, esperar y fallar de una sola forma (Priority: P2)

Todas las áreas piden datos al servidor, muestran la espera, el vacío y el fallo de la misma manera, y reciben las
actualizaciones en vivo sin ocuparse de la sesión ni de las reconexiones.

**Why this priority**: sin esto cada lote lo resolvería distinto y alguno mostraría un error técnico o dejaría una
conexión abierta.

**Independent Test**: en un banco de pruebas con el servidor interceptado, provocar espera, respuesta, respuesta vacía,
cada error, falta de red, corte del canal en vivo y pérdida de sesión.

**Acceptance Scenarios**:

1. **Given** una petición en curso, **When** aún no responde, **Then** se ve un estado de carga.
2. **Given** un error del servidor o la falta de red, **When** ocurre, **Then** se ve un mensaje en español claro con opción de reintentar, sin códigos ni detalles técnicos.
3. **Given** datos ya en pantalla, **When** falla una recarga, **Then** se conservan los últimos datos y se avisa (`CU-04` `2c`, `CU-05` `4c`).
4. **Given** dos peticiones seguidas de lo mismo, **When** la primera responde después, **Then** se ignora.
5. **Given** el canal en vivo cortado o rechazado, **When** el servidor vuelve, **Then** se reabre solo y primero se pide el estado completo.
6. **Given** una sesión que termina, **When** ocurre, **Then** en menos de 200 ms no queda ningún canal abierto ni petición pendiente que pinte datos (`RNF-011`).

### Edge Cases

- La sesión termina con un panel abierto o con una petición en curso: no debe aparecer nada después.
- El servidor responde algo que no es lo esperado (por ejemplo, una página de error del proxy): se trata como «no disponible».
- La API está detenida: la web abre igual y muestra la pantalla de acceso.
- Nombre de usuario muy largo o de una sola palabra: el menú y las iniciales no se rompen.
- Un aviso breve reemplaza al anterior en lugar de apilarse.

## Requirements *(mandatory)*

### Functional Requirements

**Estructura y aspecto**

- **FR-001**: Con sesión, la web DEBE mostrar una sola vista con la cabecera y las tres secciones del prototipo, iguales para ambos roles (`RF-030`, `RF-032`).
- **FR-002**: Cambiar de sección NO DEBE recargar la página ni perder filtros, paneles ni el canal en vivo.
- **FR-003**: Colores, tipografía, espaciado, jerarquía, cabecera, pestañas, paneles, ventana y estados vacíos DEBEN seguir el prototipo en 1920x1080, 768x1024 y 360x640 px, sin desplazamiento horizontal (`RNF-012`).
- **FR-004**: NO DEBEN portarse los controles de demostración, el simulador de tamaños, el selector de perfil, el cambio de rol ni el script externo de estilos; la web NO DEBE cargar recursos de otro origen.
- **FR-005**: NO DEBEN mostrarse los elementos que `D-09` omite.
- **FR-006**: Todo texto DEBE salir del catálogo único, en español, sin códigos técnicos (`RNF-002`).

**Sesión**

- **FR-007**: El menú de sesión DEBE mostrar nombre, rol, «Solo lectura», las garantías del prototipo y «Cerrar sesión».
- **FR-008**: DEBE conservarse sin cambios de comportamiento lo entregado por `004`: comprobación al abrir, actividad, vencimiento, cierre propio y del proveedor, aviso entre pestañas y vuelta a la pantalla de acceso.
- **FR-009**: Al perderse la sesión NO DEBE quedar montado nada que contenga datos.

**Datos y actualizaciones**

- **FR-010**: Las áreas DEBEN pedir datos por un único mecanismo que informe carga, datos o error, conserve los últimos datos si una recarga falla e ignore respuestas atrasadas.
- **FR-011**: Todo fallo DEBE traducirse a uno de los códigos de error del contrato; lo desconocido, como «no disponible».
- **FR-012**: Las actualizaciones en vivo DEBEN reabrirse solas tras un corte o rechazo, avisar de cada apertura para que se pida primero el estado completo, y cerrarse al salir o al perder la sesión en menos de 200 ms (`RNF-011`).
- **FR-013**: La base NO DEBE cambiar los contratos de `003` y `004` ni la forma de dirigir las peticiones (mismo origen con reenvío `/api/`, o la dirección configurada en desarrollo).

**Estados y piezas comunes**

- **FR-014**: DEBE haber un estado de carga, uno vacío y uno de error reutilizables, y una forma única de escribir un dato ausente («sin dato»), horas, porcentajes y fechas.
- **FR-015**: DEBE haber un panel lateral, una ventana centrada, un desplegable de cabecera y un aviso breve reutilizables, operables con teclado.

**Puntos de conexión de los lotes**

- **FR-016**: DEBE haber un lugar reservado, dentro de la carpeta de su dueño, para: las tres secciones, el estado de sincronización y su aviso parcial (lote 3); la búsqueda, los filtros y sus etiquetas (lote 2); las alertas y el reporte (lote 3); y la auditoría (lote 1).
- **FR-017**: La combinación de filtros y el texto de búsqueda DEBEN vivir en la base, de modo que el área de filtros los escriba y las demás los lean.
- **FR-018**: Cualquier área DEBE poder abrir la auditoría de un expediente, las alertas o el reporte sin depender del código de otra.
- **FR-019**: El área de filtros DEBE poder entregar el tablero filtrado al área del tablero, de modo que `023` implemente completo `CU-05` y `030` solo lo muestre.
- **FR-020**: Mientras no estén construidas, las secciones, los paneles y la ventana DEBEN decir que están en preparación; la búsqueda, los filtros y sus etiquetas, la sincronización y la referencia global NO DEBEN dibujar nada. Ninguna parte muestra cifras inventadas.

**Pruebas**

- **FR-021**: Las piezas comunes DEBEN probarse sin depender del contenido de los lugares reservados, que los lotes van a reemplazar.
- **FR-022**: El banco de pruebas de esas piezas NO DEBE existir en una compilación de producción.

### Key Entities *(include if feature involves data)*

- **Filtros aplicados**: un valor por dimensión (desarrollador, módulo, etapa, desde, hasta) y el texto buscado; solo en memoria del navegador.
- **Panel abierto**: cuál de auditoría, alertas o reporte está a la vista y, en auditoría, el expediente y sus relacionados.

No se persiste nada ni se agregan entidades de dominio.

## Matriz de trazabilidad *(constitución, Flujo de Trabajo)*

`005` no tiene `RF` asignados: da soporte a los que implementan los lotes. Ninguna fila da por cumplido el `RF` de un lote.

| Origen | Requisito | Prueba |
|---|---|---|
| `RF-030`, `RF-032`: misma vista en solo lectura para ambos roles | FR-001, FR-007 | Ambos roles ven la misma estructura |
| `CU-04` `3a`; `RNF-012` | FR-003 | Los 3 tamaños sin desplazamiento; capturas comparadas |
| `CU-04` `5a`; `RNF-011` | FR-009, FR-012 | Fin de sesión con canal y petición abiertos, medido |
| `CU-04` `2c`, `CU-05` `4c`: fallo de lectura | FR-010, FR-011 | Cada error; recarga fallida conserva datos |
| `CU-04` `2a`, `2b` (los implementa `030`) | FR-014, FR-016 | Estados reutilizables y lugar del aviso parcial |
| `CU-04` paso 5, `RF-034` (los implementa `030`) | FR-012 | Corte y rechazo del canal, reapertura |
| `CU-05` (lo implementa `023`) | FR-017, FR-019 | Publicar, leer y retirar filtros |
| `CU-06`, `CU-07`, `CU-08` (lotes 1 y 3) | FR-015, FR-016, FR-018 | Abrir cada panel desde fuera de su área |
| `RNF-002`; Principio V | FR-005, FR-006, FR-020 | Revisión de textos visibles |
| `CU-04` paso 5 y `CU-05` `4b`: la vista no se reinicia | FR-002 | Cambiar de sección conserva filtros y lo que mantiene el canal |
| Principio VI | FR-004 | Sin controles de demostración ni recursos ajenos |
| Contratos de `003` y `004` | FR-008, FR-013 | Pruebas de sesión y peticiones de `004` en verde |
| `AGENTS.md` §7.3–§7.4: lotes sin editar la base | FR-016, FR-018, FR-021, FR-022 | Lugar reemplazado; banco ausente en producción |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: cada uno de los 12 specs de los lotes puede construir su parte web editando solo sus carpetas.
- **SC-002**: la vista se usa completa en los 3 tamaños, con 0 desplazamientos horizontales.
- **SC-003**: tras terminar la sesión, en menos de 200 ms quedan 0 canales abiertos y 0 datos en pantalla.
- **SC-004**: 0 textos visibles con códigos técnicos y 0 recursos cargados de otro origen.
- **SC-005**: el 100 % de los errores del contrato tiene mensaje en español.

## Assumptions

- **Secciones sin dirección propia**: cambiar de sección no cambia la dirección; al recargar se vuelve a «Resumen», como en el prototipo.
- **Tipografía**: la del prototipo es una lista de fuentes del sistema; no se descarga ninguna.
- **Actualizaciones**: unir los cambios con lo mostrado (`RF-034`) lo hace `030`; la base solo entrega el canal.
- **Contenido de cada parte**: tablas, tarjetas, embudo, filtros, auditoría, alertas y reporte son de sus lotes.
- **Validar el rango de fechas** (`CU-05` `3a`) es de `023`.
- **Fuera de alcance**: nuevas operaciones del servidor, cambios de contratos, modo oscuro, otros idiomas y funcionamiento sin conexión.
