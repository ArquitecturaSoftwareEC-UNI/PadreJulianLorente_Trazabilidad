# Contrato: consulta de estado

Consulta técnica para contenedores y diagnóstico. No es una operación de negocio ni la usa la interfaz.

| Proceso | Petición | Respuesta |
|---|---|---|
| `trazabilidad-api` | `GET /estado` en `PUERTO_API` | `200` con `{"estado":"operativo"}` |
| `trazabilidad-etl-worker` | `GET /estado` en `PUERTO_WORKER` | `200` con `{"estado":"operativo"}` |

- El cuerpo tiene **exactamente** un campo. Sin versiones, nombres de equipo, variables ni tiempos (FR-003).
- La respuesta no lleva la cabecera `X-Powered-By`.
- Solo informa del propio proceso. El estado de la base de datos y las colas se agrega cuando existan las conexiones.
- Cualquier otra ruta responde `404`.

## Arranque y parada

| Situación | Resultado |
|---|---|
| Configuración válida | Atiende peticiones y registra que el proceso está operativo |
| Configuración inválida | No abre el puerto, escribe el mensaje y termina con código `1` |
| Señal `SIGTERM` o `SIGINT` | Deja de aceptar peticiones, cierra y termina con código `0` |

Mensaje de configuración inválida, con una línea por variable y sin valores:

```text
No se puede iniciar: revise estas variables de entorno.
- URL_BASE_DATOS: falta o no es una dirección de PostgreSQL válida
- REINTENTOS_EXTERNOS: debe ser un entero de 0 a 3
```
