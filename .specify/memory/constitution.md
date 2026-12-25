# Constitución de trazabilidad-web

Sistema de Trazabilidad TI de la COAC Padre Julián Lorente. Rige todo spec, plan, tarea y línea
de código del repositorio. DEBE y NO DEBE son obligatorios y verificables.

## Core Principles

### I. `docs/` es la fuente de verdad

- Todo requisito DEBE trazar a un `CU`, `RF` o `RNF` de `docs/especificaciones-casos-de-uso.md` y a
  las vistas `docs/vista-*.md`. NO DEBEN inventarse requisitos, umbrales, entidades ni operaciones.
- Clases, operaciones, parámetros y retornos del dominio DEBEN coincidir con `vista-logica` §4 y
  `vista-procesos` §3, salvo lo registrado en Decisiones Ratificadas.
- `docs/` es de solo lectura durante la fase de código.
- Ante una contradicción entre documentos, o entre `docs/` y el prototipo, DEBE detenerse el trabajo
  afectado y consultarse al Líder Técnico. La respuesta se registra en esta constitución.

**Razón:** tres personas trabajan en paralelo y solo una fuente común evita que diverjan.

### II. Privacidad por diseño (LOPDP Ecuador 2021)

- Todo texto extraído DEBE pasar por la compuerta de enmascaramiento antes de analizarse,
  persistirse, guardarse como snapshot o escribirse en logs (`RNF-017`).
- Si no se verifica el 100 % libre de cédulas, números de cuenta y correos particulares de socios,
  el lote completo DEBE abortarse sin persistir nada (`CU-01`, flujo `3a`).
- La retención técnica es de al menos 24 meses, con depuración al superarla.
- Semillas, pruebas, mocks y capturas DEBEN usar solo datos ficticios.
- Ningún secreto DEBE quedar en Git; solo se versiona `.env.example` con valores de ejemplo.

**Razón:** es una obligación legal y un dato ya persistido no se puede "des-filtrar".

### III. Solo lectura y tolerancia a fallos

- `Redmine`, `GLPI`, `GitLab` y `SonarQube` DEBEN consultarse sin ninguna operación de escritura
  (`RNF-003`). El tablero NO DEBE consultarlas en vivo.
- Cada fuente tiene límite de espera de 10 s y hasta 3 reintentos. Si cae una sola fuente, se reutiliza
  su último snapshot válido con su marca temporal (`RNF-008`).
- NO DEBE reclasificarse una actividad como «sin trazabilidad» o «sin respaldo en código» porque su
  fuente esté caída.
- Una falla de alertas o canales externos NO DEBE retrasar ni interrumpir el ciclo de `CU-01`.

**Razón:** una caída ajena no puede convertirse en un indicador falso sobre una persona.

### IV. Idempotencia y rastro inmutable

- La consolidación DEBE ser atómica y producir 0 % de duplicados mediante la llave natural compuesta;
  ante conflicto se revierte todo el lote (`RNF-009`, flujo `8a`).
- Cada cálculo DEBE conservar entradas, pesos y versión de fórmula en tablas de solo inserción durante
  al menos 12 meses, con 100 % de reproducibilidad (`RNF-001`).
- El 100 % de las alertas emitidas, suprimidas o fallidas DEBE quedar en bitácora (`RNF-004`).

**Razón:** toda cifra que vea la jefatura debe poder explicarse y recalcularse.

### V. Cero códigos técnicos en la interfaz

- Todo texto visible DEBE estar en español directo (`RNF-002`, `RF-006`).
- NO DEBEN mostrarse valores de enumeraciones (`SincronizacionParcialSnapshot`), códigos `CU/RF/RNF`,
  códigos HTTP, trazas, mensajes de excepción ni nombres internos de clases o tablas.
- Se permiten solo las referencias que el negocio necesita: `#ID`, `GLPI #ID`, códigos POA/PETI, REQ e
  INI.TI, rama, solicitud de fusión, tipos de commit, nombres de las herramientas de origen y los
  textos equivalentes ya visibles en el prototipo aprobado.
- Los textos DEBEN salir de un catálogo único, no de cadenas sueltas en los componentes.

**Razón:** los usuarios son Jefatura y PMO; deben entender la vista sin asistencia técnica.

### VI. Fidelidad al prototipo aprobado

- La interfaz DEBE reproducir `prototipo/trazabilidad-web.html`: colores, tipografía, espaciado,
  jerarquía, pestañas, paneles laterales, modal y estados vacíos.
- DEBE funcionar completa en 1920x1080, 768x1024 y 360x640 px (`RNF-012`).
- NO DEBEN portarse los controles de demostración, el simulador de tamaños, el selector de perfil, el
  botón de cambio de rol ni el script externo de estilos del prototipo.
- El prototipo rige la apariencia; las reglas, fórmulas y formatos los rige `docs/`.

**Razón:** la línea visual ya fue aprobada; rediseñarla en cada spec rompería la coherencia.

### VII. Capas y dependencias verificadas en CI

- Las dependencias DEBEN ir solo hacia abajo: `dominios` → `utilitarios` → `plataformas`.
- Entre dominios, el único orden permitido es `alertas-gobierno-pmo` → `trazabilidad-metricas` →
  `ejecucion-tecnica` → `planificacion-poa`. `CU-01` activa `CU-02` y el refresco del tablero solo
  mediante `CicloConsolidadoEvento`.
- Un dominio NO DEBE importar SQL, ORM, clientes HTTP ni colas.
- `dependency-cruiser` DEBE pasar con 0 violaciones para integrar cualquier PR.
- Las secuencias respetan ECB: actor ↔ boundary ↔ control → entity.

**Razón:** las fronteras permiten que tres lotes avancen sin pisarse.

### VIII. Pruebas primero y presupuestos medidos

- Toda fórmula, umbral y regla de negocio DEBE tener su prueba escrita y fallando antes del código.
- Los límites exactos DEBEN probarse: 30 h y 40 h (amarillo), más de 40 h (rojo); 25 % sin exigir
  evidencia y más de 25 % exigiéndola; 5 días hábiles sin alerta y más de 5 con alerta; ventana de 24 h.
- Cada flujo alterno y de excepción del CU DEBE tener al menos una prueba.
- Los presupuestos se miden, no se suponen, con 5.000 registros:

| Operación | Límite | Requisito |
|---|---|---|
| Carga inicial del tablero (25 sesiones) | `<= 2 s` p95 | `RNF-014` |
| Actualización incremental | `< 1 s` | `RNF-014` |
| Apertura de filtros | `< 300 ms` | `RNF-006` |
| Recálculo con filtros | `<= 400 ms` p95 | `RNF-018` |
| Evaluación de umbrales de alerta | `< 200 ms` | `RNF-010` |
| Cierre de sesión, 0 conexiones huérfanas | `< 200 ms` | `RNF-011` |

**Razón:** son compromisos de los requisitos y no metas deseables.

## Decisiones Ratificadas

Resuelven ambigüedades de la línea base. Solo el Líder Técnico las modifica.

### D-01. Fórmula de eficiencia (`RF-005`) — ratificación de la COAC pendiente

- **Decisión (2026-12-23):** rige `docs/vista-logica-clases.md`, clase `IndicadorDesempeno`:
  - `Avance = min(100, 100 × avance real verificado / avance planificado a la fecha)`
  - `Calidad = max(0, 100 − 10 × retornos − 5 × hallazgos)`, donde hallazgos son los bugs críticos y
    vulnerabilidades abiertas en `SonarQube`
  - `Eficiencia = 0,70 × Avance + 0,30 × Calidad`, sin contar horas de incidentes emergentes de `GLPI`
- **Caso de control obligatorio en pruebas:** avance completo, 1 retorno y 0 hallazgos = **97**.
- **Descartado:** el cálculo del prototipo (`30 − 10 × retornos − 5 × hallazgos`), que da 90. Los textos
  de su pestaña «Cálculo» DEBEN adaptarse a esta fórmula.
- **Precisión de escala:** el `× 100` y el tope de 100 no están escritos en el documento; se derivan de
  que el resultado está acotado a 0–100.
- **TODO(RATIFICACION_COAC):** la cooperativa debe confirmar la fórmula. Hasta entonces DEBE vivir en un
  solo lugar y guardar su versión con cada cálculo, para poder cambiarla sin alterar el histórico.

### D-02. Acceso institucional (`CU-03`, `RF-030`)

- La autenticación es por **OIDC**. La contraseña y el segundo factor se piden solo en el proveedor de
  identidad institucional.
- La pantalla de acceso conserva la estética del prototipo, pero NO DEBE tener campos de contraseña ni de
  código MFA, y la aplicación NO DEBE recibir ni guardar esas credenciales.
- Solo ingresan Jefe de Desarrollo y PMO, con la misma vista y permisos. Cualquier otra cuenta recibe un
  mensaje claro de acceso no autorizado.

### D-03. Ubicación de los puertos

- Las interfaces técnicas (`IExtractorSoloLectura`, `IBusEventosDominio` y similares) viven en
  `utilitarios/`. ADR-002 ubica `IExtractorSoloLectura` en el dominio, pero eso obligaría a un
  utilitario a importar un dominio, lo que prohíbe el Principio VII.

### D-04. Expedientes sin tarea

- `ExpedienteTrazabilidad` se asocia a **0..1** `TareaIssue`. El `1` del diccionario impediría guardar el
  trabajo sin trazabilidad que exigen `RF-021` y `RF-022`.

### D-05. Firmas del dominio en el código

- `ModuloFinanciero.consolidarPorModulo()` devuelve el tipo abstracto `ExpedienteConsolidable`, declarado en
  `planificacion-poa` y cumplido por `ExpedienteTrazabilidad`: el tipo del diccionario obligaría a importar un
  dominio superior (Principio VII).
- Devuelven `Promise<T>` del tipo del diccionario las 9 operaciones que guardan o llaman fuera:
  `IndicadorDesempeno.sellarRastroInmutable`, las 3 de `DespachoNotificacion`, las 3 de `UsuarioGestion` y las 2 de
  `ReporteTrimestral`.

### D-06. Grano y llave del expediente

- Hay un `ExpedienteTrazabilidad` por `TareaIssue`; el trabajo sin tarea tiene uno por ticket de GLPI o por rama.
- Su llave natural es ese ancla. POA, historia, ticket y commit de `RNF-009` se deduplican con la llave propia de cada
  tabla, así que la llave del expediente no cambia cuando llega un commit o se mueve la tarea.

### D-07. Hitos de etapa

- Hay un `HitoEtapa` por cada visita a una etapa. La multiplicidad `1..5` se lee como etapas distintas.

### D-08. Datos incompletos o repetidos

- Una tarea admite varios incidentes de GLPI, un incidente puede no tener responsable y un commit puede no tener tipo.
  Se guardan y no abortan el lote.
- Un commit sin tipo no respalda avance; un incidente sin responsable no suma carga a ninguna persona.

### D-09. Línea base y datos que el diccionario no cubre

- Se guardan además: por tarea, asunto, horas estimadas, fechas de inicio y fin y predecesoras; por incidente, asunto;
  por actividad de código, repositorio y si su solicitud de fusión sigue pendiente de revisión; y por fuente, la marca de
  su última sincronización. Los exigen `RF-002`, `RF-003`, `RF-004`, `RF-012`, `RF-033`, `CU-01` `6a` y `CU-04` `2a`.
- El asunto se guarda solo después de la compuerta de privacidad.
- Enlaces al origen: cada proyecto, historia, tarea, incidente, actividad de código y reporte de calidad guarda la
  dirección que entrega su herramienta (`RF-010`, `CU-06`).
- Alertas: se guardan su criticidad (`Critica`, `Alta`, `Media`) y su módulo. Qué nivel corresponde a cada motivo lo
  propone el spec `031` y lo aprueba el Líder.
- Datos ausentes: la complejidad de una tarea y las horas y la fecha compromiso de una historia son opcionales y se
  muestran «sin dato». El módulo sigue siendo obligatorio y se hereda del proyecto (`RF-033`).
- La carga se mide en horas estimadas. Una tarea sin estimación suma 0 h, sigue contando como tarea y se muestra
  «sin estimación»; las horas no se deducen de la complejidad. Sin complejidad, no suma puntos.
- No se muestran la especialidad del desarrollador, el diagnóstico con recomendación ni el conteo de datos enmascarados
  del prototipo: ningún requisito los define.

## Flujo de Trabajo y Fronteras del Equipo

- **Fase A (Líder):** specs `001` a `005`, implementados e integrados. Ningún lote empieza antes de la
  etiqueta `base-v1`.
- **Fase B:** tres lotes en paralelo con las carpetas, specs y dependencias de `AGENTS.md` §7.
- Cada spec sigue `specify` → `clarify` → `plan` → `tasks` → `analyze` → `implement` → `converge`, en su
  propia rama y PR. No se implementa con hallazgos críticos en `analyze`.
- Cada `spec.md` DEBE incluir una matriz que relacione cada RF, RNF, paso y flujo asignado con un requisito
  y una prueba, sin filas vacías.
- Los archivos de la zona congelada solo cambian mediante un PR `base/*` del Líder.
- Un lote NO DEBE modificar carpetas de otro. Cada PR lo revisa un integrante de otro lote.

## Governance

- Esta constitución prevalece sobre specs, planes y costumbres del equipo. No prevalece sobre `docs/`,
  salvo en lo que registran las Decisiones Ratificadas.
- **Enmiendas:** PR `base/*` del Líder con motivo, impacto en specs abiertos y nueva versión.
- **Versionado:** MAYOR al quitar o redefinir un principio; MENOR al agregar un principio, sección o
  decisión; PARCHE para aclaraciones.
- **Cumplimiento:** todo `plan.md` completa su «Constitution Check» y todo PR lo confirma. Una excepción
  exige justificación escrita y aprobación del Líder.
- La guía operativa diaria está en `AGENTS.md` y `CLAUDE.md`.

**Version**: 1.2.0 | **Ratified**: 2026-12-23 | **Last Amended**: 2026-12-25
