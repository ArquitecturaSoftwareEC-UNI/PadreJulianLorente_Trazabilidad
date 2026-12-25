# Sistema de Trazabilidad TI — COAC Padre Julián Lorente

Tablero de solo lectura que consolida la información de Redmine, GLPI, GitLab y SonarQube para la Jefatura de
Desarrollo y la PMO.

Antes de escribir código, lea [`AGENTS.md`](AGENTS.md) y la [constitución](.specify/memory/constitution.md).

## Inicio rápido

Necesita Git, Node.js 22 LTS y Docker con Compose.

```text
cp .env.example .env
docker compose up --build --wait
```

| Servicio | Dirección |
|---|---|
| Web | `http://localhost:3001` |
| API | `http://localhost:3000/estado` |
| Proceso periódico (worker) | `http://localhost:3002/estado` |

Se apaga con `docker compose down`. Para usar un Docker en otra máquina por SSH, o desarrollar sin contenedores para el
código, vea la [guía completa](specs/001-monorepo-calidad/quickstart.md).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm ci` | Instala las versiones fijadas |
| `npm run dev` | API, worker y web con recarga automática |
| `npm run verificar` | Los 6 controles que no requieren contenedores; ejecútelo antes de cada PR |
| `npm run entorno:probar` | Levanta los cinco servicios y los comprueba (requiere Docker y `npx playwright install chromium`) |

Cada PR hacia `main` pasa 8 controles: `estilo`, `tipos`, `pruebas`, `arquitectura`, `fronteras`, `compilacion`,
`secretos` y `entorno-local`.

## Proteger `main` (una sola vez, con permisos de administración)

Sin este paso, un control en rojo no impide integrar.

1. Abra un primer PR hacia `main` para que GitHub conozca los 8 controles.
2. En GitHub: **Settings → Rules → Rulesets → New branch ruleset**, con destino `main` y estado **Active**.
3. Active **Require a pull request before merging** con 1 aprobación.
4. Active **Require status checks to pass**, marque **Require branches to be up to date** y agregue los 8 controles.
5. Active **Block force pushes** y **Restrict deletions**.

En un repositorio privado, GitHub solo aplica estas reglas con un plan de pago.
