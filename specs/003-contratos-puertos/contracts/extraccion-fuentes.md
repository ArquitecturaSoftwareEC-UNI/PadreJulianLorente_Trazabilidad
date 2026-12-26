# Contrato: extracción de las 4 fuentes

Carpeta `backend/src/utilitarios/integracion-externa/contratos/`. Solo lectura (`RNF-003`). Cada forma se declara como
esquema, de donde sale su tipo; adaptadores y simuladores la validan.

## Puerto

```ts
export type Fuente = 'Redmine' | 'GLPI' | 'GitLab' | 'SonarQube';
export type MotivoFalloExtraccion = 'EsperaAgotada' | 'Indisponible' | 'CredencialRechazada' | 'RespuestaInvalida';

export interface CredencialesLectura {
  clave: string;
  claveAplicacion?: string; // GLPI
}

export type ResultadoExtraccion<L> =
  | { exito: true; fuente: Fuente; extraidoEn: Date; lote: L }
  | { exito: false; fuente: Fuente; intentadoEn: Date; motivo: MotivoFalloExtraccion };

export interface IExtractorSoloLectura<L> {
  readonly fuente: Fuente;
  extraerRegistrosSoloLectura(credenciales: CredencialesLectura): Promise<ResultadoExtraccion<L>>;
  reintentarExtraccionSoloLectura(intentoActual: number): Promise<ResultadoExtraccion<L>>;
}
```

Tokens: `EXTRACTOR_REDMINE`, `EXTRACTOR_GLPI`, `EXTRACTOR_GITLAB`, `EXTRACTOR_SONARQUBE`.

Reglas:

- Un fallo **nunca** se entrega como lote vacío; un lote vacío con éxito es válido.
- Límite de espera y reintentos salen de la configuración (`<= 10 s`, `<= 3`).
- El lote es crudo: **no se escribe en registros, colas ni almacenamiento antes de la compuerta de privacidad**, que
  cubre todos sus textos libres (asuntos, motivos, nombres de proyecto, rama y repositorio, mensajes y títulos). Un error de validación nunca incluye el valor
  recibido.
- `?` = el origen puede no traerlo; se entrega `null`, nunca un valor de relleno.
- `enlaceOrigen?` = dirección de la herramienta para abrir el elemento: solo `https` o `http`, sin usuario ni clave. Una
  dirección que no cumpla se entrega como `null` (no invalida el lote).
- `0` horas en `historias.horasEstimadas` o `incidentes.horasEstimadasManual` se entrega como `null`: el almacenamiento
  solo admite valores mayores que cero. En una tarea, `0` es un dato y se conserva.
- Usuarios: la cuenta institucional, igual en las 3 herramientas.

## `LoteRedmine`

| Colección | Campos |
|---|---|
| `proyectos` | `codigoPoa`, `nombre`, **`modulo`** (obligatorio, `RF-033`), **`prioridad`** (obligatoria), `fechaInicio?`, `fechaFin?`, `enlaceOrigen?` |
| `historias` | `codigoSpec`, `tipo` (`REQ`, `INI.TI`), `codigoPoa`, `horasEstimadas?`, `fechaCompromiso?`, `enlaceOrigen?` |
| `tareas` | `codigoIssue`, `codigoSpec?`, `asunto`, `esIncidente`, `usuarioAsignado?`, `nivelComplejidad?` (1, 2, 3), `estado` (texto de origen), `porcentajeReportado`, `prioridad?`, `modulo?` (solo cuenta si no hay proyecto del que heredar), **`horasEstimadas?`**, **`fechaInicio?`**, **`fechaFin?`**, **`predecesoras`** (`#ID[]`), `referenciaGlpi?` (texto tal como se escribió), `cambiosEstado` (`de`, `a`, `fecha`, `motivo?`), `enlaceOrigen?` |
| `usuarios` | `usuario`, `nombre` |

`estado` y `cambiosEstado` permiten normalizar etapas (`RF-019`), armar hitos y detectar retornos (`5b`).

## `LoteGLPI`

| Colección | Campos |
|---|---|
| `incidentes` | `codigoGlpi` (tal como llega), `asunto`, `critico`, `prioridad?`, `activo`, `usuarioTecnico?`, `modulo?`, **`horasEstimadasManual?`**, `abiertoEn`, `enlaceOrigen?` |

## `LoteGitLab`

| Colección | Campos |
|---|---|
| `ramas` | `repositorio`, `nombre`, `activa` |
| `commits` | `hash`, `repositorio`, `rama`, `mensaje` (de él salen tipo y `#ID`), `usuarioAutor?`, `fecha`, `enlaceOrigen?` |
| `solicitudesFusion` | `codigo`, `repositorio`, `rama`, `titulo`, `estado` (`abierta`, `fusionada`, `cerrada`), `aprobada`, `revisores[]`, `validaciones?` (`exitosa`, `fallida`, `pendiente`) |

## `LoteSonarQube`

| Colección | Campos |
|---|---|
| `analisis` | `codigoAnalisis`, `repositorio`, `rama`, `codigoSolicitudFusion?`, `hashCommit?`, `bugsCriticos`, `vulnerabilidades`, `fechaInspeccion`, `enlaceOrigen?` |

## Simuladores

`utilitarios/integracion-externa/simuladores/`. Datos ficticios con los códigos de la semilla y direcciones `.example`.
Se enlazan a los tokens con `FUENTES=simuladas`. `SIMULADOR_ESCENARIOS` (p. ej.
`GitLab=esperaAgotada;GLPI=datosPersonales`):

| Escenario | Qué hace | Sirve para |
|---|---|---|
| `normal` | Lote completo, con referencia `GLPI` mal escrita, commit sin tipo, ticket sin responsable, tarea sin estimación, tarea sin complejidad e historia sin horas ni fecha | `5a`, D-08, D-09 |
| `vacio` | Éxito sin registros | borde |
| `esperaAgotada`, `indisponible` | Falla siempre, incluidos los reintentos | `2a`, `2b` |
| `credencialRechazada` | Falla sin reintento útil | `2b` |
| `respuestaInvalida` | La fuente responde algo que no cumple el contrato | `2a` |
| `datosPersonales` | Asuntos, motivos, mensajes y nombres de proyecto y de rama con cédula, cuenta y correo **ficticios**, armados en ejecución (no escritos en el código) | `3a` |
