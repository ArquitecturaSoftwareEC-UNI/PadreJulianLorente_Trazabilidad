# Quickstart: validar `003`

## Preparación

Node 22, `npm ci`, `.env` copiado de `.env.example` y, para las pruebas de integración, PostgreSQL y Valkey (guía de
`001`/`002`; en este equipo, contenedores en la VM por SSH).

## Validaciones

| Orden | Esperado |
|---|---|
| `npm run verificar` | todos los controles en verde; incluye ejemplos válidos, OpenAPI sin desvío, sustitutos y fronteras |
| `npm run pruebas:integracion` | migración `0004` sobre base vacía y sobre la de `002`; guardar 2 veces sin duplicar; bus sobre Valkey con las 7 garantías |
| `npm run api:ejemplo` | el servidor responde cada operación de [api-web](./contracts/api-web.md); `?variante=` cambia el caso |
| `npm run bd:preparar` y `npm run bd:sembrar` | semilla con asuntos, horas, enlaces, datos ausentes, alertas con criticidad y sincronización con respaldo |
| `npm run openapi:generar --workspace backend` | `openapi.json` sin cambios |

## Comprobaciones por escenario de la spec

1. **Fuentes**: con `SIMULADOR_ESCENARIOS`, cada escenario de [extraccion-fuentes](./contracts/extraccion-fuentes.md) da el
   resultado de su fila.
2. **Pantalla**: cambiar un campo de un esquema sin regenerar OpenAPI ni ejemplos hace fallar `npm run pruebas`.
3. **Avisos**: con dos instancias, las dos reciben el del tablero y una sola procesa el de alertas; un manejador que falla
   no impide que la publicación devuelva `true`.
4. **Congelación**: un cambio en un contrato desde una rama de lote hace fallar `npm run fronteras`.
