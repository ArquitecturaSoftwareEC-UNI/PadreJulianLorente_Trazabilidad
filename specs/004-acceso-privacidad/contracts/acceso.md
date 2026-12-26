# Contrato: acceso y sesión

Se suma a `specs/003-contratos-puertos/contracts/api-web.md`. Las 10 operaciones existentes no cambian.

## Navegación (no son JSON y no van en `openapi.json`)

| Ruta | Pública | Hace |
|---|---|---|
| `GET /api/acceso/inicio` | sí | `302` al proveedor, con `prompt=login`; si no responde, `302` a `URL_WEB?acceso=no-disponible` |
| `GET /api/acceso/retorno` | sí | valida y `302` a `URL_WEB`; si falla, con `?acceso=<resultado>` |

`<resultado>`: `no-autorizado` (sin rol), `rechazado` (respuesta no válida, repetida o vencida), `no-disponible`
(proveedor o sesiones caídos). La web traduce cada uno.

## Operaciones (en `openapi.json`, con ejemplos; `implementa: '004'`)

| Operación | Ruta | Respuesta | Variantes |
|---|---|---|---|
| `consultarSesion` | `GET /api/sesion` | `{ nombre, rol, venceEn }` | `ok` y las 3 comunes |
| `avisarActividad` | `POST /api/sesion/actividad` | `{ nombre, rol, venceEn }` | `ok` y las 3 comunes |
| `cerrarSesion` | `POST /api/sesion/cierre` | `{ urlCierreProveedor }` (`null` si no hay) | `ok` y las 3 comunes |

`rol`: `Jefe de Desarrollo` o `PMO`. `cerrarSesion` es pública para que repetirla no falle: sin sesión responde `ok`
(la variante `sesion-requerida` no se produce), pero exige el origen correcto.

## Para quien implementa un lote

```ts
@Get('api/alertas')
listar(@SesionActual() sesion: SesionDeGestion) { … } // { usuarioInstitucional, nombre, rolAutorizado, vigenteYAutorizada() }
```

- No hay que marcar nada: toda ruta exige sesión.
- Para `UsuarioGestion`: `new UsuarioGestion({ usuarioInstitucional, rolAutorizado }, { sesion, tablero, alertas })`,
  con los puertos que use ([data-model](../data-model.md) «Dominio»).
- Las pruebas de un lote envían la cookie que entrega el apoyo de pruebas y, en `POST`, la cabecera `Origin`.

## En la web

`frontend/src/contratos/api.ts`:

- `pedirApi(ruta, opciones)`: envía la sesión; ante `401` o `403` avisa y la web vuelve a la pantalla de acceso.
- `abrirEventos(ruta)`: `EventSource` con sesión; al fallar, comprueba la sesión.

## Configuración (solo la API)

| Variable | Regla |
|---|---|
| `OIDC_EMISOR`, `OIDC_URL_RETORNO`, `URL_WEB` | obligatorias; `https` fuera de `local` |
| `OIDC_ID_CLIENTE`, `OIDC_VALOR_JEFE`, `OIDC_VALOR_PMO` | obligatorias; los dos valores, distintos |
| `OIDC_SECRETO_CLIENTE` | opcional (cliente público con PKCE) |
| `OIDC_ATRIBUTO_ROL` | defecto `groups` |
| `OIDC_ATRIBUTO_CUENTA` | defecto `preferred_username` |
| `SESION_INACTIVIDAD_MINUTOS` | 1 a 30; defecto 30 |
| `SESION_MAXIMA_HORAS` | 1 a 8; defecto 8 |

Con `ENTORNO` distinto de `local`, el navegador recibe además `Strict-Transport-Security`. Los errores nombran la
variable, nunca su valor. El worker no necesita ninguna.

La variable de la web `NEXT_PUBLIC_URL_API` sigue vacía en `.env.example` (`003`); `npm run dev` la completa.

En `docker compose` y en producción, web y API comparten origen: el proxy reenvía `/api/` a la API y no registra los
accesos ni los errores de `/api/acceso/`.
