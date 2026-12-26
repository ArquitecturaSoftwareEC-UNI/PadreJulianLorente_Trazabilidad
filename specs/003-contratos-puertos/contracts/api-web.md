# Contrato: consultas y acciones de la web

Esquemas en `backend/src/utilitarios/contratos/`; documento generado en `backend/openapi/openapi.json`; ejemplos en
`backend/openapi/ejemplos/<operacion>.<variante>.json`. La web importa los tipos desde `frontend/src/contratos/`.

## Operaciones

Son 10: 9 peticiones y 1 flujo de eventos. Todas exigen sesión (`CU-03`, la implementa `004`) y responden además
`401 sesion-requerida`, `403 acceso-no-autorizado` y `503 servicio-no-disponible` (también `CU-04` `2c` y `CU-05` `4c`).
Esos tres comparten un ejemplo cada uno (`error.<codigo>.json`).

| Operación | Ruta | Implementa | Variantes de ejemplo | Errores propios |
|---|---|---|---|---|
| `consultarTablero` | `GET /api/tablero` | `030` | `ok`, `respaldo` (`2a`), `sinSincronizacion` (`2b`) | — |
| `seguirTablero` | `GET /api/tablero/actualizaciones` (eventos del servidor) | `030` | `ok` | — |
| `consultarDimensiones` | `GET /api/tablero/filtrado/dimensiones` | `023` | `ok`, `vacio` | — |
| `filtrarTablero` | `GET /api/tablero/filtrado?desarrollador&modulo&etapa&desde&hasta` | `023` | `ok`, `sinCoincidencias` (`4a`), `rangoInvalido` | `400 rango-fechas-invalido` (`3a`) |
| `auditarExpediente` | `GET /api/auditoria/expedientes/{codigo}` | `013` | `ok`, `brecha` (`3a`), `sinTarea` (`2a`), `noDisponible`, `noVerificable` | `404 expediente-no-disponible` (`2b`), `409 rastro-no-verificable` (`4a`) |
| `listarAlertas` | `GET /api/alertas?vista=todas\|pendientes\|gestionadas` | `032` | `ok`, `vacio` | — |
| `gestionarAlerta` | `POST /api/alertas/{codigo}/gestion` `{ estado }` | `032` | `ok`, `solicitudInvalida`, `noEncontrada` | `400 solicitud-invalida`, `404 alerta-no-encontrada` |
| `listarPeriodos` | `GET /api/reportes/periodos` | `033` | `ok`, `vacio` | — |
| `previsualizarReporte` | `GET /api/reportes/trimestral?periodo=2026-T4` | `033` | `ok`, `vacio`, `periodoInvalido` | `400 periodo-invalido` |
| `exportarReporte` | `GET /api/reportes/trimestral/archivo?periodo&formato=pdf\|xlsx` | `033` | `ok`, `periodoInvalido` | `400 periodo-invalido` |

Dos ejemplos no son una respuesta JSON: `seguirTablero.ok.json` es la lista de eventos que el servidor de ejemplo emite
en orden, y `exportarReporte.ok.json` describe el archivo (nombre, tipo y contenido de texto) que entrega.

## Convenciones

- Error: `{ "codigo": "<codigo-estable>" }`, sin texto, traza ni datos consultados. La web lo traduce (`RNF-002`).
- Valores de catálogo: los del diccionario (`3_Certificacion`, `Rojo_Sobreasignado`…), que la web traduce con
  `frontend/src/textos/dominio.ts`. Una prueba los compara con las enumeraciones del dominio. Criticidad: `Critica`,
  `Alta`, `Media`.
- Fechas ISO 8601. Un dato ausente es `null`, no `0` ni cadena vacía; la web lo muestra «sin dato».
- El servidor manda datos, no frases, salvo `mensaje` de una alerta (`RF-006`) y los asuntos.
- Los controladores declaran la ruta completa, con `api/`. No hay prefijo global.

## `consultarTablero`

`{ "estado": "sin-sincronizacion" }` o `{ "estado": "disponible", … }` con:

| Sección | Contenido |
|---|---|
| `generadoEn`, `fuentes` | por fuente: `ultimaConsolidacion?`, `conRespaldo` |
| `resumen` | capacidad (`horas`, `horasBase`, `porcentaje`, `sobre40h`), avance (`verificado`, `reportado`, `entregasAjustadas`), `eficienciaPromedio?`, `bloqueos`, `sinVinculo` |
| `embudo` | las 5 etapas: `total`, `porcentaje`, `maxDiasHabiles`, `plazoSuperado`, `concentracion` (`> 35 %`), `expedienteDestacado?` |
| `atencion` | `tipo` (`certificacion-detenida`, `sobrecarga`, `brecha-evidencia`, `despliegue-retenido`), `criticidad?`, códigos relacionados y cifras |
| `desarrolladores` | `codigo`, `nombre`, horas (`proyectos`, `soporte`, `qa`, `total`), `porcentaje`, `semaforo`, `puntos`, `tareas`, `tareasSinEstimacion`, `tareasSinComplejidad`, `incidentes`, `revisionesQa`, `eficiencia?` (`puntaje`, `avance`, `calidad`), marcas (`brecha`, `sinVinculo`, `divergencia`) |
| `modulos` | los 6: `horas`, `expedientes`, `incidentes`, `hallazgosCalidad`, `estado` (`estable`, `atencion`, `bloqueo`, `sin-actividad`), `expedienteDestacado?` |
| `proyectos` | `codigoPoa`, `nombre`, `modulo`, `prioridad`, `avanceVerificado`, `avancePlanificado?`, `avanceReportado`, `tareas[]` (`codigoExpediente`, `codigoSpec`, `tipo`, `codigoIssue`, `asunto?`, `desarrollador?`, `etapa`, `diasHabiles`, `horas?`, `situacion`) |
| `sinVinculo` | `codigoExpediente`, `tipo` (`codigo`, `soporte`), `codigoGlpi?`, `rama?`, `repositorio?`, `asunto?`, `desarrollador?`, `modulo`, `horas?` |
| `alertasPendientes` | entero |

## `seguirTablero`

Evento `actualizacion`: `idCiclo`, `generadoEn`, `cambios` (las mismas secciones, **solo con los elementos cambiados**;
cada elemento se reconoce por su código) y `eliminados` (códigos por sección). Sin cambios no hay evento.

Al abrir o reabrir el flujo, la web pide `consultarTablero` (o `filtrarTablero`, si hay filtros) antes de aplicar eventos:
el servidor no conserva lo que no llegó (ver [eventos](./eventos.md)). Los dominios no pueden importar `rxjs`: el flujo
se arma con `flujoDeEventos(suscribir)` de `utilitarios/contratos/flujo.ts`.

## Filtrado

`consultarDimensiones`: `desarrolladores`, `modulos`, `etapas`, `periodo?`. `filtrarTablero`: la forma de
`consultarTablero` disponible, más `filtros` (los aplicados, uno por dimensión) y `sinCoincidencias`. La búsqueda de texto
del prototipo, si `023` la incluye, se hace en la web sobre lo recibido.

## `auditarExpediente`

`expediente` (`codigo`, `modulo`, `etapa?`, `diasHabiles`, `estadoSincronizacion`), `responsable?`, `cadena` (`proyecto?`,
`especificacion?` con `horasEstimadas?` y `fechaCompromiso?`, `tarea?` con `complejidad?`, `puntos?`, `horasEstimadas?`,
fechas y `predecesoras`; `incidentes[]`; `codigo` con `repositorios`, `ramas`, `solicitudes`, conteo de commits por tipo y
`revisoresQa`; `calidad`), `eslabonesFaltantes`, `brecha?`, `divergencia?`, `historial[]` (etapa, ingreso, salida, días,
retorno, cuello de botella), `eficiencia?` (`puntaje`, `versionFormula`, `huella`, `entradas`, `componentes`),
`puntosBloqueo[]` con `criticidad`, y `enlaces[]` (`herramienta`, `referencia`, `url`), tomados del enlace guardado de
cada elemento y solo `http`/`https`. O la respuesta completa o un error: nunca parcial (`4a`).

## Alertas

`listarAlertas`: `alertas[]` (`codigo`, `motivo`, `criticidad?`, `modulo?`, `mensaje`, `emitidaEn`, `estado`, `entregas[]`
con canal, resultado y marca, `gestionadaPor?`, `gestionadaEn?`, `codigoExpediente?`), `pendientes`, `suprimidas24h`.
`gestionarAlerta`: `estado` = `EnSeguimiento` o `Atendida`; devuelve la alerta. Repetirla no falla.

## Reporte

`previsualizarReporte`: `codigoInforme`, `periodo`, `totales` (`proyectosPoa`, `requerimientos`, `iniciativas`,
`incidentes`), `cumplimiento?`, `certificaciones` (`aTiempo`, `atrasadas`), `porModulo[]` con las mismas cifras.
`exportarReporte`: el archivo (`pdf` o `xlsx`, según `vista-desarrollo`; el rótulo «Excel (.CSV)» del prototipo no manda),
con nombre en la cabecera de descarga.

## Dirección del servidor en la web

`frontend/src/contratos/api.ts` exporta `urlApi(ruta)`: antepone `NEXT_PUBLIC_URL_API` (vacía = mismo origen). Es el único
lugar donde se arma una dirección; para trabajar con el servidor de ejemplo se pone su dirección en `.env`.

## Servidor de ejemplo

`npm run api:ejemplo` atiende las rutas anteriores en `PUERTO_API` con los ejemplos, sin base de datos ni sesión;
`?variante=<nombre>` elige otra (incluidos los códigos de error comunes). Permite cualquier origen: es solo local.
