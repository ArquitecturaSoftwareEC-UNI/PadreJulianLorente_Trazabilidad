# Data Model: configuración y fronteras

Este spec no tiene entidades de negocio ni tablas. Define dos estructuras técnicas.

## ConfiguracionEntorno

Se valida completa antes de arrancar la API o el worker. **Ningún campo tiene valor por defecto**: si falta, es un error. El
archivo `.env.example` trae todos con valores ficticios.

| Campo | Regla | Secreto | Valor de ejemplo |
|---|---|---|---|
| `ENTORNO` | `local`, `pruebas` o `produccion` | No | `local` |
| `PUERTO_API` | Entero de 1 a 65535 | No | `3000` |
| `PUERTO_WORKER` | Entero de 1 a 65535 | No | `3002` |
| `URL_BASE_DATOS` | URL con protocolo `postgresql:` | Sí | Usuario y clave ficticios en `localhost:5432` |
| `URL_COLAS` | URL con protocolo `redis:` o `rediss:` | Sí | `redis://localhost:6379` |
| `INTERVALO_SINCRONIZACION_MINUTOS` | Entero de 1 a 5; si `ENTORNO` es `produccion`, exactamente 5 (`RF-029`) | No | `5` |
| `LIMITE_ESPERA_EXTERNA_MS` | Entero de 1 a 10000 (`RNF-008`) | No | `10000` |
| `REINTENTOS_EXTERNOS` | Entero de 0 a 3 (`RNF-008`) | No | `3` |

`proceso` (`api` o `worker`) no es una variable: lo fija cada arranque y acompaña a la configuración ya validada.

### Variables que solo usa el entorno de contenedores

También figuran en `.env.example`. No las lee el backend. `HOST_SERVICIOS` la usan las comprobaciones del entorno y Playwright.

| Campo | Uso | Secreto | Valor de ejemplo |
|---|---|---|---|
| `DIRECCION_PUBLICACION` | Dirección en la que la máquina con Docker abre los puertos | No | `127.0.0.1` |
| `HOST_SERVICIOS` | Host al que se conectan las comprobaciones y el navegador | No | `localhost` |
| `PUERTO_WEB` | Puerto local de la web | No | `3001` |
| `PUERTO_BASE_DATOS` | Puerto local de PostgreSQL | No | `5432` |
| `PUERTO_COLAS` | Puerto local de Valkey | No | `6379` |
| `CLAVE_BASE_DATOS` | Clave del contenedor local | Sí | Texto ficticio |

Dentro de Compose, `URL_BASE_DATOS` y `URL_COLAS` se reemplazan para apuntar a los contenedores.

**Docker remoto**: en el `.env` propio se cambian cuatro valores: `DIRECCION_PUBLICACION`, `HOST_SERVICIOS` y el host de
`URL_BASE_DATOS` y de `URL_COLAS`. Con un túnel SSH no se cambia ninguno. Pasos en [quickstart.md](./quickstart.md).

## MapaFronteras

Archivo `.github/controles/mapa-fronteras.json`.

| Campo | Regla |
|---|---|
| `lider` | Usuario de GitHub del Líder. Obligatorio, no vacío |
| `lotes[].id` | `lote-1`, `lote-2` o `lote-3`; sin repetir |
| `lotes[].duenio` | Nombre visible en los mensajes. Obligatorio |
| `lotes[].specs` | Números reservados de tres cifras; ninguno en dos lotes |
| `lotes[].rutas` | Prefijos de ruta con `/`; ninguno en dos lotes |
| `congelado` | Prefijos congelados que están dentro de la carpeta de un lote |

### Contenido inicial

| Lote | Specs | Código | Pruebas |
|---|---|---|---|
| `lote-1` Carlos | 010, 011, 012, 013 | `backend/src/dominios/trazabilidad-metricas/`, `backend/src/utilitarios/{integracion-externa,auditoria}/`, `frontend/src/auditoria/` | Las mismas carpetas en `backend/test/unit/`; `frontend/e2e/auditoria/` |
| `lote-2` Alex | 020, 021, 022, 023 | `backend/src/dominios/{planificacion-poa,ejecucion-tecnica}/`, `backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/`, `backend/src/utilitarios/validaciones/`, `frontend/src/filtros/` | Las mismas carpetas en `backend/test/unit/`; `frontend/e2e/filtros/` |
| `lote-3` Luis | 030, 031, 032, 033 | `backend/src/dominios/alertas-gobierno-pmo/`, `backend/src/utilitarios/{notificaciones,reportes}/`, `frontend/src/{tablero,alertas-reportes}/` | Las mismas carpetas en `backend/test/unit/`; `frontend/e2e/{tablero,alertas-reportes}/` |

Cada lote incluye además `specs/NNN-` de sus números.

`congelado`: `backend/src/dominios/alertas-gobierno-pmo/usuario-gestion` y su equivalente en `backend/test/unit/`.

**Resolución de dueño**: se busca el prefijo más largo entre `lotes[].rutas`, `specs/NNN-` y `congelado`. Sin coincidencia, el
archivo es zona congelada.
