# Contrato: las 40 operaciones del dominio

Cada clase vive en `backend/src/dominios/<dominio>/<clase-en-kebab>.ts`, sin subcarpetas (así
`usuario-gestion.ts` queda en la zona congelada). Las enumeraciones de cada dominio, en `enumeraciones.ts`.

`Texto` → `string` · `Entero`, `Decimal` → `number` · `Booleano` → `boolean` · `FechaHora` → `Date` ·
`Lista<T>` → `T[]` · `Vacio` → `void` · `Archivo` → tipo de `utilitarios/reportes/archivo.ts`.

Reglas:

- `IncidenteSoporte` puede no tener responsable y `ActividadCodigo` no tener tipo de commit; una tarea admite varios
  incidentes (D-08).
- En `002` toda operación lanza `ErrorOperacionNoImplementada` (con la clase y la operación).
- Los atributos son privados con lectura pública; los derivados no se reciben en el constructor.
- Las asociaciones se entregan en el constructor. Hacia arriba se usan los tipos abstractos de `planificacion-poa`.
- `ExpedienteTrazabilidad.anonimizadoLOPDP` es obligatorio al construir: el `= verdadero` del diccionario no se asume sin
  verificación (decisión del Líder, 2026-12-25).

**Columna «Implementa»**: cada operación la implementa el dueño de su carpeta (decisión del Líder, 2026-12-25). Cuando
el `RF` es de otro spec según `AGENTS.md` §7.3, se indica: ese spec la usa, no la edita. El spec sugerido dentro del lote
puede ajustarlo su dueño.

Las 31 operaciones que invoca `vista-procesos` §3 coinciden en nombre, parámetros y retorno; las otras 9 no aparecen en
los diagramas.

## `planificacion-poa` (carpeta: Lote 2, Alex)

| Operación | Retorno | Implementa |
|---|---|---|
| `ModuloFinanciero.consolidarPorModulo()` | `ExpedienteConsolidable` (D-05) | Alex · `020` (`RF-018` de `011`) |
| `ModuloFinanciero.evaluarCuelloBotellaEmbudo()` | `boolean` | Alex · `020` (`RF-036` de `030`) |
| `ProyectoPOA.calcularDesviacionAvance()` | `number` | Alex · `020` |
| `ProyectoPOA.registrarCambioPrioridad(nueva: number)` | `boolean` | Alex · `020` (`RF-025` de `031`) |
| `HistoriaSpec.desglosarTareasPlanificadas()` | `TareaIssue[]` | Alex · `020` |
| `HistoriaSpec.calcularAvancePonderado()` | `number` | Alex · `020` |
| `TareaIssue.validarRespaldoEnCodigo()` | `number` | Alex · `021` |
| `TareaIssue.cambiarEtapaOficial()` | `EtapaOficial` | Alex · `020` (`RF-019` de `011`) |
| `TareaIssue.enlazarIncidenteGLPI()` | `boolean` | Alex · `021` |

## `ejecucion-tecnica` (carpeta: Lote 2, Alex)

| Operación | Retorno | Implementa |
|---|---|---|
| `Desarrollador.calcularCargaLaboral40h()` | `number` | Alex · `022` |
| `Desarrollador.determinarSemaforoCapacidad()` | `NivelSemaforo` | Alex · `022` |
| `Desarrollador.auditarDivergenciaAutoria()` | `boolean` | Alex · `021` |
| `ActividadCodigo.verificarCommitsTipados25PorCiento()` | `boolean` | Alex · `021` |
| `ActividadCodigo.validarCierreCienPorCiento()` | `boolean` | Alex · `021` |
| `ActividadCodigo.clasificarCodigoSinTrazabilidad()` | `boolean` | Alex · `021` |
| `IncidenteSoporte.normalizarReferenciaGLPI()` | `string` | Alex · `021` |
| `IncidenteSoporte.asignarEsfuerzoAutomatico()` | `number` | Alex · `022` |
| `IncidenteSoporte.clasificarSoporteSinTrazabilidad()` | `boolean` | Alex · `021` |
| `ReporteCalidad.calcularPenalizacionCalidad()` | `number` | Alex · `021` (`RF-005` de `011`) |
| `ReporteCalidad.verificarCompuertaCalidad()` | `boolean` | Alex · `021` (`RF-005` de `011`) |

## `trazabilidad-metricas` (carpeta: Lote 1, Carlos)

| Operación | Retorno | Implementa |
|---|---|---|
| `ExpedienteTrazabilidad.unificarHistorial4Niveles()` | `ExpedienteTrazabilidad` | Carlos · `012` |
| `ExpedienteTrazabilidad.verificarCompuertaLOPDP()` | `boolean` | Carlos · `012` |
| `ExpedienteTrazabilidad.reconstruirCausaRaiz()` | `ExpedienteTrazabilidad` | Carlos · `013` |
| `HitoEtapa.calcularDiasHabiles()` | `number` | Carlos · `011` |
| `HitoEtapa.detectarAtrasoCertificacion()` | `boolean` | Carlos · `011` (`RF-031` de `031`, `RF-036` de `030`) |
| `RetornoFallo.registrarRetornoADesarrollo()` | `number` | Carlos · `011` |
| `RetornoFallo.aplicarDescuentoDiezPuntos()` | `number` | Carlos · `011` |
| `IndicadorDesempeno.calcularEficiencia7030()` | `number` | Carlos · `011` |
| `IndicadorDesempeno.sellarRastroInmutable()` | `Promise<boolean>` | Carlos · `011` |

## `alertas-gobierno-pmo` (carpeta: Lote 3, Luis; `usuario-gestion`: Líder)

| Operación | Retorno | Implementa |
|---|---|---|
| `AlertaOperativa.evaluarUmbralEn200ms()` | `boolean` | Luis · `031` |
| `AlertaOperativa.verificarSupresion24Horas()` | `boolean` | Luis · `031` |
| `AlertaOperativa.marcarEstadoGestion()` | `EstadoAlerta` | Luis · `032` |
| `DespachoNotificacion.despacharCanalMensajeria()` | `Promise<boolean>` | Luis · `031` |
| `DespachoNotificacion.escalarACorreoPorFallo()` | `Promise<boolean>` | Luis · `031` |
| `DespachoNotificacion.registrarBitacora100PorCiento()` | `Promise<void>` | Luis · `031` |
| `UsuarioGestion.autenticarSesionTLS13()` | `Promise<boolean>` | Líder · `004` |
| `UsuarioGestion.consultarYFiltrarTablero()` | `Promise<ExpedienteTrazabilidad[]>` | Líder, PR `base/*` (lo usan `030` y `023`) |
| `UsuarioGestion.gestionarAlertaOperativa()` | `Promise<boolean>` | Líder, PR `base/*` (lo usa `032`) |
| `ReporteTrimestral.consolidarMetricasTrimestre()` | `Promise<ReporteTrimestral>` | Luis · `033` |
| `ReporteTrimestral.exportarInformeEjecutivo()` | `Promise<Archivo>` | Luis · `033` |

Total: 9 + 11 + 9 + 11 = **40**.
