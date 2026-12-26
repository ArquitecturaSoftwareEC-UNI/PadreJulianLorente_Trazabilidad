# Data model: Base común de la interfaz web

No hay entidades de dominio, tablas ni cambios de contrato. Solo estado en memoria del navegador, que desaparece al
recargar y al terminar la sesión.

## Filtros compartidos

| Campo | Tipo | Regla |
|---|---|---|
| `filtros` | `ConsultaFiltrado` (contrato de `003`) | un valor por dimensión; uno vacío se quita |
| `busqueda` | texto | se conserva como se escribe; en blanco cuenta como vacía |
| `hayFiltros` | sí/no | derivado: alguna dimensión o búsqueda no vacía |

`aplicar(cambios)` une con lo anterior · `quitar(dimension)` · `buscar(texto)` · `limpiar()` vacía ambos.
Ambos almacenes viven dentro de la sesión: al terminar, se pierden. La base no valida el rango de fechas: lo hace `023` antes de `aplicar` (`CU-05` `3a`).

## Panel abierto

| Estado | Datos |
|---|---|
| ninguno | — |
| auditoría | `codigo` del expediente y `relacionados: { codigo, etiqueta }[]` |
| alertas | — |
| reporte | — |

Solo uno a la vez. Abrir otro lo reemplaza; `cerrar()` vuelve a «ninguno» y devuelve el foco al elemento que abrió el
primero.

## Consulta

| Estado | `datos` | `cargando` | `error` |
|---|---|---|---|
| sin ruta | `null` | no | `null` |
| primera carga | `null` | sí | `null` |
| lista | datos | no | `null` |
| recargando | datos anteriores | sí | `null` |
| fallo sin datos | `null` | no | código |
| recarga fallida | datos anteriores | no | código |

Una respuesta de una petición ya reemplazada se descarta.

## Canal en vivo

cerrado → abriendo → abierto (avisa) → cortado (lo reintenta el navegador) o rechazado (lo reabre la base: 5, 10, 20,
40, 60 s; al abrir vuelve a 5) → cerrado al desmontar.
