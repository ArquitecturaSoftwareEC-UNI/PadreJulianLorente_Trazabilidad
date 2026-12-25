# Research: Contratos y puertos compartidos

Cada entrada: decisión, motivo y alternativas. **(Líder)** = decidido en `/speckit-clarify` el 2026-12-25;
las demás propuestas del plan las aprobó el Líder ese día.

## R-01. Carga semanal: horas estimadas, no Fibonacci (Líder, D-09)

- **Decisión**: el puerto y el almacenamiento llevan las horas estimadas por tarea, con fechas y predecesoras.
- **Motivo**: `RF-002` define la ocupación como «las horas requeridas por sus tareas en Análisis o En curso» entre 40;
  `RF-003` suma a las «horas y puntos» de Redmine el soporte y el QA; el desglose de `RF-033` (`HU-005`) y el de `RF-004`
  piden leer horas estimadas, fechas y dependencias. `docs/` no define ninguna equivalencia de puntos a horas: los puntos
  (`RF-001`) son una medida paralela. El prototipo también suma horas de Redmine.
- **Hueco encontrado**: `TareaIssue` no tiene esos atributos en `vista-logica` §4, así que `002` no los guardó.
- **Descartado**: derivar horas de la complejidad (inventa cifras).

## R-02. Asunto y extras del prototipo (Líder, D-09)

- **Decisión**: se guarda el asunto de tareas e incidentes tras la compuerta. No se llevan especialidad, diagnóstico con
  recomendación ni conteo de enmascarados.
- **Motivo**: el prototipo identifica el trabajo por su asunto; los otros tres no tienen requisito.

## R-03. Tarea sin estimación (Líder, D-09)

- **Decisión**: suma 0 h, cuenta en número y puntos, se marca «sin estimación».

## R-04. Otros datos que exige un requisito y no se guardaban (Líder, D-09)

- **Decisión**: `repositorio` y `revision_pendiente` en la actividad de código, y una tabla con la marca por fuente.
- **Motivo**: `CU-01` `6a` y `CU-06` `2a` exigen mostrar el repositorio; `RF-003` suma solo las revisiones **activas**, y
  con `mr_aprobado` solo, una solicitud cerrada sin aprobar contaría para siempre; `CU-04` `2a`/`2b` exigen la marca de
  la última sincronización.

## R-05. Predecesoras como lista (Líder)

- **Decisión**: columna `text[]` con los `#ID` predecesores en `tarea_issue`.
- **Motivo**: los puertos no borran filas, así que una dependencia quitada en Redmine no se podría eliminar de una tabla
  de relación; una referencia a una tarea no extraída no debe abortar el lote (criterio de D-08).
- **Descartado**: tabla `dependencia_tarea` con dos llaves foráneas.
- **Consecuencia**: el guardado «sin cambios no escribe» debe comparar listas por contenido.

## R-06. Una sola definición de la API (Líder)

- **Decisión**: esquemas Zod en `utilitarios/contratos/`; los tipos salen de ellos; `openapi.json` se arma con la
  función de esquema JSON de Zod y se versiona; una prueba falla si difiere. El generador corre sobre lo compilado
  (un guion `.mjs` no puede importar TypeScript). La web usa `import type`.
- **Motivo**: 0 dependencias nuevas, validación y documentación desde el mismo sitio. `import type` desaparece al
  compilar, así que la imagen web no necesita el backend.
- **Descartado**: OpenAPI a mano (se desvía); `@nestjs/swagger` (exige controladores de cada lote); generador de tipos
  (otra dependencia).

## R-07. Avisos entre procesos (Líder)

- **Decisión**: dos formas de entrega. `alertas`: cola de BullMQ 5 con 3 intentos. `tablero`: publicar y suscribir de
  Valkey. Sustituto en memoria con las mismas garantías.
- **Motivo**: producción tiene 2 instancias de la API. Una cola entrega cada trabajo a un solo consumidor, justo lo que
  necesita una alerta (no perderse ni duplicarse, `RNF-004`, `RF-023`) y lo contrario de lo que necesita el tablero,
  donde cada instancia atiende sus propias sesiones (`RF-034`). Lo perdido en el tablero se recupera pidiendo el estado.
- **Descartado**: una cola por suscriptor (solo una instancia se enteraría); una cola por instancia (registrar y limpiar
  instancias); difundir también las alertas (se perderían con el worker caído).

## R-08. Marca por fuente en PostgreSQL (Líder)

- **Decisión**: tabla `sincronizacion_fuente` detrás del puerto de persistencia.
- **Motivo**: el tablero lee solo el almacenamiento consolidado y la marca se escribe en la misma transacción que los datos.
- **Descartado**: Valkey (segunda fuente de verdad).

## R-09. Instantáneas de respaldo

- **Decisión**: son internas de `010` (ADR-002). `003` solo entrega la conexión a Valkey, ya inyectable.

## R-10. Simuladores en el puerto (Líder)

- **Decisión**: un simulador por fuente que cumple el puerto, activado con `FUENTES=simuladas` (prohibido en producción) y
  con escenarios de fallo por variable. Usan los mismos códigos que la semilla.
- **Descartado**: servidores HTTP que imiten las 4 herramientas (son pruebas de los adaptadores de `010`).

## R-11. Actualización incremental (Líder)

- **Decisión**: flujo de eventos del servidor (SSE) en `/api/tablero/actualizaciones`, con solo lo cambiado.
- **Motivo**: un solo sentido, sin biblioteca nueva (`@nestjs/common` lo trae). `@Sse` exige un `Observable` y los
  dominios no pueden importar `rxjs`, así que `utilitarios/contratos/flujo.ts` ofrece `flujoDeEventos`.
- **Descartado**: WebSocket (dependencia y canal de vuelta que nadie usa); sondeo (no cumple «solo lo que cambió»).

## R-12. Rutas separadas por lote

- **Decisión**: el tablero (`030`) y el filtrado (`023`) usan rutas distintas con la misma forma de respuesta. Con filtros
  activos, la web vuelve a pedir el filtrado cuando llega un evento (`CU-05` `4b`).
- **Motivo**: una sola ruta obligaría a dos lotes a editar el mismo controlador.

## R-13. Dependencias nuevas (Líder)

- **Decisión**: `bullmq` 5.81.6 e `ioredis` 5.11.1, versiones exactas. `redis` es dependencia opcional de `bullmq` y no se
  instala. Correo, PDF y XLSX quedan para `031`/`033` (Líder).

## R-14. Enlaces al origen (Líder, D-09)

- **Decisión**: cada lote trae `enlaceOrigen` y se guarda en una columna.
- **Motivo**: `CU-06` dice que los enlaces los genera `CU-01`.
- **Descartado**: armarlos desde la configuración (no alcanza para SonarQube ni para las rutas de GitLab).

## R-15. Criticidad y módulo de la alerta (Líder, D-09)

- **Decisión**: dos columnas opcionales; niveles `Critica`, `Alta`, `Media`; el mapeo desde el motivo lo propone `031`.

## R-16. Datos que el origen puede no traer (Líder, D-09)

- **Decisión**: complejidad, horas y fecha compromiso de la historia pasan a opcionales; el módulo y la prioridad del
  proyecto son obligatorios en el lote (en Redmine la prioridad siempre existe).

## R-17. Dirección del servidor en la web (Líder)

- **Decisión**: `NEXT_PUBLIC_URL_API` y `urlApi(ruta)`; vacía = mismo origen.
- **Motivo**: el sitio estático no tiene servidor propio y sin un punto común cada lote inventaría el suyo.

## R-18. Formato de hoja de cálculo (Líder)

- **Decisión**: `XLSX`, como dice `vista-desarrollo`; el rótulo «Excel (.CSV)» del prototipo es apariencia.

## Pendiente para otros specs (no se decide aquí)

| Hueco | Quién lo decide |
|---|---|
| Módulo del trabajo sin proyecto del que heredar (tarea sin historia, ticket o commit sin tarea) | `012` / `021` |
| Análisis de SonarQube sin commit (el almacenamiento lo exige) | `012` / `021` |
| Enlace de una alerta a su expediente cuando no nace de un hito (el almacenamiento solo llega por el hito) | `031` (si lo necesita, PR `base/*`) |
| Cómo se agrega la eficiencia por persona, proyecto y equipo (D-01 la define por expediente) | `030` |
| Qué criticidad corresponde a cada motivo de alerta | `031`, con aprobación del Líder |
| Esfuerzo que suma el código sin tarea (`CU-01` `6a`): GitLab no trae horas | `022` |
| Origen permitido, cookies y ruta `/api` detrás del servidor web | `004` |
