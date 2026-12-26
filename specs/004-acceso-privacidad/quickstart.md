# Quickstart: comprobar acceso y privacidad

## Preparación

1. `npm ci`
2. Copiar a `.env` las variables nuevas de `.env.example` (`OIDC_*`, `URL_WEB`, `SESION_*`); `NEXT_PUBLIC_URL_API` queda vacía.
3. Con PostgreSQL y Valkey disponibles: `npm run bd:preparar` y `npm run dev` (arranca también el proveedor simulado).

## Recorrido manual

| Paso | Esperado |
|---|---|
| Abrir la web | Pantalla de acceso, un botón, sin campos |
| Ingresar como `jefatura.ficticia`; cerrar; ingresar como `pmo.ficticia` | Misma vista con ambas |
| Ingresar como `desarrollo.ficticio` | «Cuenta sin autorización de ingreso» |
| Cerrar sesión y volver a ingresar | El proveedor pide identificarse de nuevo |
| `curl -i http://localhost:3000/api/sesion` | `401` y `{"codigo":"sesion-requerida"}` |
| Cerrar sesión y pulsar «atrás» | Pantalla de acceso, sin datos |

## Controles

```bash
npm run verificar
npm run pruebas:integracion   # cierre en dos instancias, medido; ingreso completo con el simulador
npm run entorno:probar        # pantalla de acceso en los 3 tamaños, con la API detrás del proxy /api/
```

## Compuerta

Las pruebas de `backend/test/unit/utilitarios/seguridad/` cubren la tabla de [privacidad](./contracts/privacidad.md) y
los lotes `datosPersonales` de los 4 simuladores.

## Pendiente del despliegue

`RNF-013`: comprobar en el proxy de producción que solo acepta TLS 1.3, por ejemplo con
`openssl s_client -connect <host>:443 -tls1_2`, que debe fallar.
