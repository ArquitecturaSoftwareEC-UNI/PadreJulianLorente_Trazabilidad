# Research: acceso y privacidad

## R-01. Biblioteca OIDC (aprobada por el Líder)

- **Decisión**: `openid-client` 6.9.1 fija. Flujo de código con PKCE (`S256`), `state`, `nonce` y `prompt=login`; se activa
  `enableNonRepudiationChecks` para que **verifique la firma** del token de identidad (por defecto no lo hace).
- **Motivo**: biblioteca certificada; no se escribe criptografía propia.
- **Comprobado el 2026-12-25**: es solo ESM. `require` funciona en Node 22.24 y los tipos compilan con la
  configuración actual (`commonjs`, `node10`). **Jest falla** sin ajuste; pasa transformando con `ts-jest`
  (`allowJs`) los paquetes `openid-client`, `oauth4webapi` y `jose` y sacándolos de `transformIgnorePatterns`.
- **Descartado**: `jose` con flujo propio; `node:crypto` a mano; Passport (agrega capas sin aportar).
- **Reingreso**: `prompt=login` depende de que el proveedor lo respete; no se comprueba `auth_time`.

## R-02. Sesión en el servidor

- **Decisión**: identificador aleatorio de 32 bytes en una cookie; los datos en Valkey bajo su huella `SHA-256`, con
  caducidad igual al menor de inactividad y máximo. Renovar usa «solo si existe», así no revive una sesión cerrada.
- **Motivo**: hay 2 instancias sin estado y el cierre debe invalidar al instante.
- **Descartado**: token autocontenido (no se puede revocar en `< 200 ms` sin estado); tabla en PostgreSQL (estado
  temporal en el almacenamiento consolidado, con retención de 24 meses).
- **Cookie**: `HttpOnly`, `SameSite=Lax`, `Path=/`, sin dominio ni duración. Fuera de `local`: nombre `__Host-sesion`
  y `Secure`. En `local` (`http`): `sesion`, porque no todos los navegadores aceptan `Secure` sin cifrado.
- **No se guardan** fichas del proveedor: ni de identidad, ni de acceso, ni de refresco.

## R-03. Actividad e inactividad

- **Decisión**: solo renueva la sesión el aviso de actividad que envía la web cuando la persona interactúa (puntero,
  teclado, rueda o toque), agrupado a uno por minuto e incluyendo el último. Ninguna otra petición renueva.
- **Motivo**: es la única forma de distinguir a la persona del refresco automático y de no vencer a quien recorre
  pestañas sin pedir datos.
- La web recibe `venceEn`, y a esa hora vuelve a consultar; si ya no hay sesión, retira los datos.

## R-04. Cortar las conexiones abiertas

- **Decisión**: cada instancia anota las respuestas en curso por sesión. Al cerrar, borra la sesión, publica su huella
  en el canal `sesiones:cerradas` y **destruye** las respuestas. Un temporizador por sesión con conexiones las corta al
  vencer.
- **Comprobado en el código de Nest 11.2.15**: el flujo de eventos se suelta cuando se cierra el *socket*; `end()` con
  conexión persistente no basta, hace falta `destroy()`.
- Los lotes no registran nada: la guardia anota toda respuesta protegida.
- Si se pierde la suscripción y vuelve, se revisan las sesiones con conexiones; si Valkey no responde, se cortan.
- La suscripción se abre con la primera conexión protegida: los procesos siguen arrancando sin colas (`001`).

## R-05. Guardia que niega por defecto

- **Decisión**: guardia y filtro de errores globales en `ModuloSeguridad` (API y worker, porque los módulos de dominio
  se cargan en ambos). `@Publico()` solo en `estado`, ingreso y cierre; una prueba de arquitectura lo impide en otro lugar.
  Los controladores de ingreso y sesión van en un módulo que la raíz registra **solo en la API**.
- **Errores**: cuerpo `{ codigo }`. Un error con código acordado pasa igual; otro `4xx` es `solicitud-invalida`; lo
  inesperado es `503 servicio-no-disponible` y se registra solo la clase del error y la ruta declarada.

## R-06. Origen de las peticiones

- **Decisión**: CORS con credenciales solo para el origen de `URL_WEB`; toda petición que no sea `GET`, `HEAD` u
  `OPTIONS` exige `Origin` igual a ese. En producción y en `docker compose` web y API comparten origen; con
  `npm run dev` son puertos distintos (R-10).

## R-07. Proveedor real y rol

- Todo sale de la configuración; el emisor se descubre en el primer ingreso, no al arrancar.
- El rol se lee del token de identidad en el atributo `OIDC_ATRIBUTO_ROL` (admite ruta con puntos y lista) y se compara
  con `OIDC_VALOR_JEFE` y `OIDC_VALOR_PMO`. El nombre visible es el atributo `name`; sin él, la cuenta.
- Un rol quitado en el proveedor surte efecto en el siguiente ingreso (como mucho 8 h).
- El cierre en el proveedor se hace si publica `end_session_endpoint`, sin enviar el token de identidad.
- El segundo factor es política del proveedor (`D-02`); la aplicación no la comprueba.

## R-08. Proveedor simulado

- **Decisión**: `backend/scripts/idp-simulado.mjs`, con `node:http` y `node:crypto`, tres cuentas ficticias y fallos
  provocables (firma, destinatario, `nonce`, vencimiento), con o sin cierre de sesión propio. No entra en la imagen (el `Dockerfile` copia solo `dist`) y
  solo habla `http`, que la configuración rechaza fuera de `local`.
- **Consecuencia**: el simulado corre solo con `npm run dev` y en las pruebas. En `docker compose` no hay ingreso sin
  un proveedor real; la web muestra la pantalla de acceso.

## R-09. Detección de datos personales

- **Decisión** (umbral del Líder): función pura en tres pasos.
  1. Si normalizando (NFKC, sin caracteres invisibles ni marcas pegadas a dígitos) no hay hallazgos, el texto se
     devuelve **sin tocar**.
  2. Se apartan las referencias de trabajo: `#`, `REQ-` e `INI.TI-` + 1–7 dígitos, y `GLPI` + 1–7 dígitos (con o sin
     `#`, guion o espacio), siempre que no siga otro dígito pegado; `POA-AAAA-NN` y `PETI-AAAA-NN`; y las huellas
     completas: bloques hexadecimales de exactamente 40 o 64 caracteres, sin letras ni números pegados a los lados y con
     al menos una letra. Sin esa excepción, el 27,8 % de las huellas de 40 caracteres (medido sobre 200.000 al azar)
     tiene 8 dígitos seguidos y su enlace se perdería.
  3. Se sustituyen correos por «[correo oculto]» y secuencias de 8 o más dígitos (cualquier escritura; hasta 3
     separadores entre dígitos: espacios, guiones, puntos, guion bajo) por «[número oculto]».
- **Verificación**: la salida se vuelve a analizar; cualquier resto, entrada que no sea texto o excepción da
  `garantizado: false`. Protege de fallos al sustituir, no de datos fuera de los patrones definidos.
- **Falsos positivos aceptados**: fechas con guiones, direcciones IP, teléfonos y números largos de cualquier tipo.
- **No se detecta**: datos escritos con palabras, importes con comas y nombres de socios.
- **Descartado**: exigir dígito verificador de cédula (una mal escrita pasaría); un servicio externo de detección.

## Límites conocidos para otros specs

- **`012`**: `verificarCompuertaLOPDP()` es síncrona y el puerto es asíncrono: el controlador llama a la compuerta y la
  entidad responde con `anonimizadoLOPDP`.
- **`012`** (decidido): además de los textos que enumera `003`, pasa por la compuerta `referenciaGlpi` y los textos de
  estado (`estado`, `cambiosEstado.de` y `.a`), y descarta (`null`) el `enlaceOrigen` que la compuerta altere. Los nombres
  y cuentas del personal no pasan: no son datos de socios. El puerto de `003` no cambia.
- **`012`** (decidido): programa la depuración a los 24 meses.
- **`030`**: abre el flujo de eventos con `abrirEventos` de `frontend/src/contratos/api.ts`, que envía la sesión.

## R-10. Dirección de la API según el entorno

- **Decisión**: `NEXT_PUBLIC_URL_API` sigue vacía en `.env.example`, como fija `003`. `npm run dev` la completa con
  `http://localhost:<PUERTO_API>` si está vacía. En `docker compose` el Nginx de la web reenvía `/api/` al servicio
  `api` (plantilla con `PUERTO_API` y resolución al atender, para arrancar aunque `api` no exista), sin almacenar el
  flujo de eventos y **sin registro de accesos ni de errores** en `/api/acceso/`, cuyos parámetros llevan el código de
  ingreso (el registro de errores de Nginx anota la petición completa si la API no responde).
- `OIDC_URL_RETORNO` apunta a la API (`npm run dev`) o a la web (con proxy).
- **Descartado**: fijar la dirección en `.env.example` (contradice `003`).

## R-11. Desbloqueo del dominio para los lotes

- **Decisión**: `UsuarioGestion` recibe dos puertos declarados en su propio archivo, porque usan tipos del dominio y un
  utilitario no puede importarlos (Principio VII; `D-03` habla de interfaces técnicas). La prueba de inventario deja de
  exigir que las operaciones fallen: está congelada y ningún lote habría podido implementar la suya.
- **Descartado**: un archivo de puertos aparte (crea un ciclo de tipos que `dependency-cruiser` rechaza); que cada lote
  pida un PR `base/*` por operación.
