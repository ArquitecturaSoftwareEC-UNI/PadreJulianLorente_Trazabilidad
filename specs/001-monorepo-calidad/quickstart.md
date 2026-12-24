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
