# Quickstart: comprobar `001-monorepo-calidad`

## Requisitos

- Node.js 22 LTS. Con nvm: `nvm install 22` y `nvm use 22`.
- Docker con Compose: local, por ejemplo Docker Desktop, o remoto por SSH (ver abajo).
- Git.

## Levantar todo (2 comandos después de clonar)

```text
cp .env.example .env
docker compose up --build --wait
```

| Servicio | Dirección | Resultado esperado |
|---|---|---|
| Web | `http://localhost:3001` | Página inicial en español |
| API | `http://localhost:3000/estado` | `{"estado":"operativo"}` |
| Worker | `http://localhost:3002/estado` | `{"estado":"operativo"}` |
| PostgreSQL y Valkey | `docker compose ps` | Ambos `healthy` |

Si un puerto está ocupado, se cambia en `.env`.

## Usar un Docker remoto por SSH (opcional)

Para quien tiene Docker en otra máquina, por ejemplo una VM. No cambia ningún archivo versionado. Requiere el cliente `docker`
con Compose en el equipo y acceso SSH con clave.

```text
docker context create trazabilidad-remoto --docker "host=ssh://USUARIO@IP_DE_LA_VM"
docker context use trazabilidad-remoto
```

Después, una de estas dos opciones:

- **Con la IP**: en `.env`, poner la IP de la VM en `DIRECCION_PUBLICACION`, `HOST_SERVICIOS`, `URL_BASE_DATOS` y `URL_COLAS`.
  Solo en una red privada, porque la base y las colas quedan visibles en ella.
- **Con túnel**: dejar `.env` como está y mantener abierta esta conexión. Todo sigue en `localhost`.

```text
ssh -N -L 3000:localhost:3000 -L 3001:localhost:3001 -L 3002:localhost:3002 -L 5432:localhost:5432 -L 6379:localhost:6379 USUARIO@IP_DE_LA_VM
```

Para volver al Docker local: `docker context use default`.

## Desarrollar sin contenedores para el código

```text
npm ci
docker compose up --wait base-datos colas
npm run dev
```

`npm run dev` inicia la API, el worker y la web con recarga automática.

## Validar cada historia

| Historia | Cómo comprobarla | Esperado |
|---|---|---|
| US1 | `npm run entorno:probar` | Todas las comprobaciones de [controles.md](./contracts/controles.md) en verde |
| US2 | `npm run arquitectura` | 0 violaciones en `src` y todos los casos detectados |
| US3 | `npm run verificar` | Resumen con 6 controles en verde |
| US4 | Borrar dos variables de `.env` y ejecutar `npm run dev` | Mensaje con las dos variables y ningún valor |
| US5 | `npm run fronteras -- --rama 030-tablero-control` con un cambio en `filtrado-tablero` | Falla y nombra a Alex |

Detalles en [reglas-capas.md](./contracts/reglas-capas.md), [estado-http.md](./contracts/estado-http.md) y
[data-model.md](./data-model.md).

## Apagar

```text
docker compose down
```

## Resultados: un error por control (T035, 2026-12-25)

Cada error se introdujo solo, se ejecutaron todos los controles y después se restauró el archivo.

| Control | Error introducido | Falla | Los demás |
|---|---|---|---|
| `estilo` | Archivo con comillas dobles | Solo `estilo` | En verde |
| `tipos` | Texto asignado a un número | Solo `tipos` | En verde |
| `pruebas` | Máximo de reintentos cambiado de 3 a 4 | Solo `pruebas` | En verde |
| `arquitectura` | Un utilitario que usa un dominio | Solo `arquitectura` | En verde |
| `compilacion` | Página dinámica en un sitio estático | Solo `compilacion` | En verde |
| `fronteras` | Una rama de lote con un archivo de otro lote (43 casos en `fronteras.test.mjs`) | Solo `fronteras` | En verde |
| `secretos` | Clave falsa confirmada en un clon temporal | Solo `secretos` | Los 5 locales en verde |
| `entorno-local` | Nginx escuchando en otro puerto | Solo `entorno-local` | Los 5 locales en verde |

`secretos` tiene una única excepción en `.gitleaks.toml`: el nombre de una clave de caché en la documentación de la skill
de PlantUML, que no es un secreto. Una clave falsa puesta en ese mismo archivo se sigue detectando.
