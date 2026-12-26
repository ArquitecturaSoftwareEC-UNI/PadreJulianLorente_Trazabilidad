# Sistema de Trazabilidad TI — COAC Padre Julián Lorente

Tablero de solo lectura que consolida la información de Redmine, GLPI, GitLab y SonarQube para la Jefatura de
Desarrollo y la PMO.

Antes de escribir código, lea [`AGENTS.md`](AGENTS.md) y la [constitución](.specify/memory/constitution.md).

## Inicio rápido

Necesita Git, Node.js 22 LTS y Docker con Compose.

```text
cp .env.example .env
docker compose up -d --wait base-datos
npm ci
npm run bd:preparar
docker compose up --build --wait
```

| Servicio | Dirección |
|---|---|
| Web | `http://localhost:3001` |
| API | `http://localhost:3000/estado` |
| Proceso periódico (worker) | `http://localhost:3002/estado` |

Se apaga con `docker compose down`. Para usar un Docker en otra máquina por SSH, o desarrollar sin contenedores para el
código, vea la [guía completa](specs/001-monorepo-calidad/quickstart.md).

## Ingreso y sesión

Se ingresa solo con la cuenta institucional (OIDC), y todas las rutas de la API exigen sesión salvo el estado, el
ingreso y el cierre. **Si ya tenía un `.env`**, copie de `.env.example` las variables `OIDC_*`, `URL_WEB` y `SESION_*`.

| Variable | Regla |
|---|---|
| `OIDC_EMISOR`, `OIDC_URL_RETORNO`, `URL_WEB` | Obligatorias en la API; `https` fuera de `local` |
| `OIDC_ID_CLIENTE`, `OIDC_VALOR_JEFE`, `OIDC_VALOR_PMO` | Obligatorias; los dos valores, distintos |
| `OIDC_SECRETO_CLIENTE` | Opcional |
| `OIDC_ATRIBUTO_ROL`, `OIDC_ATRIBUTO_CUENTA` | Defecto `groups` y `preferred_username` |
| `SESION_INACTIVIDAD_MINUTOS`, `SESION_MAXIMA_HORAS` | Defecto 30 y 8; solo se pueden reducir |

En local, `npm run dev` arranca un **proveedor de identidad simulado** con tres cuentas ficticias y sin contraseñas:
`jefatura.ficticia`, `pmo.ficticia` y `desarrollo.ficticio` (sin acceso). Con `docker compose` no hay ingreso sin un
proveedor real.

Al escribir una ruta nueva no hay que hacer nada para protegerla. `@SesionActual()` entrega la cuenta, el nombre y el
rol; un error se responde con `new HttpException({ codigo }, estado)`. En la web, llame a la API con `pedirApi` y
abra los flujos con `abrirEventos` (`frontend/src/contratos/api.ts`).

## Base de datos

La aplicación se conecta con un usuario sin privilegios (`URL_BASE_DATOS`); las migraciones usan el propietario
(`URL_BASE_DATOS_MIGRACION`).

**Si ya tenía un `.env`**, añada desde `.env.example` `URL_BASE_DATOS_MIGRACION` y `CLAVE_BASE_DATOS_APLICACION`, y
cambie el usuario y la clave de `URL_BASE_DATOS`.

```text
docker compose up -d --wait base-datos
npm run bd:preparar     # migraciones y usuario de la aplicación; repetible
npm run bd:sembrar      # datos ficticios; repetible
```

| Comando | Qué hace |
|---|---|
| `npm run bd:sembrar -- --volumen 5000` | Añade 5.000 expedientes ficticios para medir tiempos |
| `npm run pruebas:integracion` | Prueba el esquema y la persistencia contra PostgreSQL, en una base propia que borra al terminar |

La semilla solo se carga con `ENTORNO` en `local` o `pruebas`.

## Trabajar sin fuentes, sin API y sin colas

Cada lote avanza con sustitutos, definidos en [`specs/003-contratos-puertos/contracts/`](specs/003-contratos-puertos/contracts/).

| Necesita | Use |
|---|---|
| La API para la web | `npm run api:ejemplo`: las 13 operaciones (incluidas las 3 de sesión) con datos ficticios, sin base ni ingreso, en `PUERTO_API`. Ponga `NEXT_PUBLIC_URL_API=http://localhost:3000`. `?variante=<nombre>` elige otro caso (`sinSincronizacion`, `sesion-requerida`…); los nombres están en `backend/openapi/openapi.json` (`x-variantes`) |
| Redmine, GLPI, GitLab y SonarQube | `FUENTES=simuladas` (defecto). `SIMULADOR_ESCENARIOS=GitLab=esperaAgotada;GLPI=datosPersonales` provoca casos: `normal`, `vacio`, `esperaAgotada`, `indisponible`, `credencialRechazada`, `respuestaInvalida`, `datosPersonales` |
| El aviso de una consolidación | `BusEnMemoria` (`utilitarios/notificaciones/eventos/`) |
| Canales, documentos y privacidad | `PasarelaSimulada`, `GeneradorSimulado` y `PrivacidadSimulada`, solo en pruebas. La privacidad real (`IServicioPrivacidad`) la provee `ModuloSeguridad` |

**Si ya tenía un `.env`**, copie de `.env.example` las variables nuevas: `FUENTES`, `SIMULADOR_ESCENARIOS`, las de las
fuentes reales (`URL_*`, `CLAVE_*`, obligatorias con `FUENTES=reales`), las de los canales de alerta (las exige `031`) y
`NEXT_PUBLIC_URL_API`.

**Si cambia un contrato** (`backend/src/utilitarios/contratos/`, zona congelada): actualice sus ejemplos en
`backend/openapi/ejemplos/`, ejecute `npm run openapi:generar --workspace backend` y suba `openapi.json`. Las pruebas
fallan si no coinciden. En la web, importe los tipos con `import type` desde `src/contratos/`, arme las direcciones con
`urlApi` y muestre cada código con su texto de `src/textos/dominio.ts`.

## Base de la interfaz web

La vista única, su sesión y las piezas comunes están en `frontend/src/ui/`. Cada lote reemplaza sus archivos
reservados sin tocar la base: el detalle está en el
[contrato de la base](specs/005-ui-base/contracts/ui-base.md).

`/banco-ui` es el banco donde se prueban las piezas comunes. Solo existe si la web se compila con `BANCO_UI=si`: lo
activan `npm run dev` y `npm run entorno:probar`; `npm run compilar` y la imagen por defecto no lo incluyen. La imagen
que deja `entorno:probar` sí lo tiene: para quitarlo, `docker compose up --build`.

`npm run e2e --workspace frontend` necesita la web arriba. Contra `npm run dev` no pasan las pruebas de `004` que
cuentan los controles de la página (Next agrega los suyos) ni la del reenvío de `/api/`: se comprueban con
`npm run entorno:probar`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm ci` | Instala las versiones fijadas |
| `npm run dev` | API, worker y web con recarga automática |
| `npm run verificar` | Los 6 controles que no requieren contenedores; ejecútelo antes de cada PR |
| `npm run entorno:probar` | Levanta los cinco servicios y los comprueba (requiere Docker y `npx playwright install chromium`) |

Cada PR hacia `main` pasa 9 controles: `estilo`, `tipos`, `pruebas`, `arquitectura`, `fronteras`, `compilacion`,
`secretos`, `entorno-local` y `base-de-datos`.

## Proteger `main` (una sola vez, con permisos de administración)

Sin este paso, un control en rojo no impide integrar.

1. Abra un primer PR hacia `main` para que GitHub conozca los 9 controles.
2. En GitHub: **Settings → Rules → Rulesets → New branch ruleset**, con destino `main` y estado **Active**.
3. Active **Require a pull request before merging** con 1 aprobación.
4. Active **Require status checks to pass**, marque **Require branches to be up to date** y agregue los 9 controles.
5. Active **Block force pushes** y **Restrict deletions**.

En un repositorio privado, GitHub solo aplica estas reglas con un plan de pago.
