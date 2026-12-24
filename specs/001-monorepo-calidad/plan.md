# Implementation Plan: Base del monorepo y controles de calidad

**Branch**: `001-monorepo-calidad` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

Un repositorio con dos paquetes (`backend/`, `frontend/`) y un solo archivo de bloqueo. El backend compila una vez y
arranca como API o como worker. La web se compila como sitio estático. Docker Compose levanta los cinco servicios.
Ocho controles independientes corren en cada PR; seis de ellos también con `npm run verificar`.

## Technical Context

**Language/Version**: TypeScript 5.7 sobre Node.js 22 LTS

**Primary Dependencies**: NestJS 11, Zod 4 (validación de configuración), Next.js 15, React 19

**Storage**: PostgreSQL 16 y Valkey 8.0, solo como contenedores. Las conexiones llegan en `002` y `003`

**Testing**: Jest 30 con ts-jest y Supertest (backend), `node:test` (controles), Playwright (web en 3 tamaños), dependency-cruiser 16 (arquitectura)

**Target Platform**: contenedores Linux; desarrollo en Windows 11

**Project Type**: aplicación web (backend + frontend)

**Performance Goals**: los 8 controles de un PR en menos de 10 minutos (SC-005)

**Constraints**: sin escritura en `docs/` ni `prototipo/`; sin secretos en Git; puertos en `127.0.0.1` por defecto; Docker local o remoto por SSH, sin carpetas montadas (R-12)

**Scale/Scope**: 3 personas, 17 specs, 4 dominios, 7 utilitarios, 3 plataformas, 4 áreas web

No queda ningún punto por aclarar; las decisiones están en [research.md](./research.md).

## Constitution Check

*GATE: revisado antes de la investigación y otra vez después del diseño.*

| Principio | Cumplimiento en este spec | Estado |
|---|---|---|
| I. `docs/` es la fuente | Árbol de §6.1, stack de §4, artefactos y entorno de `vista-física`. Los lotes no pueden tocar `docs/` | Cumple |
| II. Privacidad | Solo datos ficticios; `.env` ignorado; errores sin valores; búsqueda de secretos en cada PR | Cumple |
| III. Solo lectura y fallos | No hay conexión externa. La configuración impide superar 10 s y 3 reintentos | Cumple |
| IV. Idempotencia y rastro | No aplica: no se guardan datos | No aplica |
| V. Cero códigos técnicos | Página inicial en español con textos del catálogo único | Cumple |
| VI. Fidelidad al prototipo | Página neutra y en 3 tamaños; la apariencia llega en `005`. Sin controles de demostración | Cumple |
| VII. Capas en CI | 8 reglas probadas con violaciones deliberadas | Cumple |
| VIII. Pruebas primero | Cada control y cada límite tiene su prueba antes del código | Cumple |
| Flujo de trabajo | El código va en su propia rama y PR, `001-monorepo-calidad`; el diseño se guarda en `base/spec-kit` | Cumple |
| D-02. OIDC | Sin campos ni variables de contraseña de usuarios | Cumple |
| D-03. Puertos en `utilitarios/` | Las reglas prohíben que un utilitario use un dominio | Cumple |

**Resultado**: sin violaciones. No hace falta Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-monorepo-calidad/
├── spec.md
├── plan.md
├── research.md
├── data-model.md        # Configuración de entorno y mapa de fronteras
├── quickstart.md
├── contracts/
│   ├── estado-http.md
│   ├── reglas-capas.md
│   └── controles.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json · package-lock.json · .nvmrc · .npmrc · .gitattributes · .dockerignore
.env.example · docker-compose.yml · eslint.config.mjs · .prettierrc.json · .prettierignore · .gitleaks.toml
.github/
├── workflows/controles.yml
└── controles/                        # Scripts de Node sin dependencias
    ├── mapa-fronteras.json
    ├── fronteras.mjs + fronteras.test.mjs
    ├── estilo.test.mjs
    ├── verificar.mjs                 # Los 6 controles locales
    └── entorno-local.mjs
backend/
├── package.json · tsconfig.json · tsconfig.build.json · nest-cli.json · jest.config.cjs
├── .dependency-cruiser.cjs · Dockerfile
├── src/
│   ├── main-api.ts · main-worker.ts · iniciar.ts
│   ├── modulo-raiz.ts · estado.controlador.ts
│   ├── dominios/{planificacion-poa,ejecucion-tecnica,trazabilidad-metricas,alertas-gobierno-pmo}/
│   │   └── alertas-gobierno-pmo/filtrado-tablero/       # Lote 2
│   ├── utilitarios/{seguridad,persistencia,auditoria,integracion-externa,notificaciones,validaciones,reportes}/
│   └── plataformas/{postgres,valkey-redis,proveedores-externos}/
└── test/
    ├── unit/                         # Repite las carpetas de src/
    └── architecture/                 # Reglas de capas, casos/ y estructura
frontend/
├── package.json · tsconfig.json · next.config.ts · playwright.config.ts · Dockerfile · nginx.conf
├── src/
│   ├── app/{layout.tsx,page.tsx,base.css}
│   ├── textos/catalogo.ts            # Une los textos de cada área
│   └── {tablero,filtros,auditoria,alertas-reportes}/textos.ts
└── e2e/inicio.spec.ts
```

**Structure Decision**: el árbol de `vista-desarrollo` §6.1 se respeta completo. Solo se agrega lo que las herramientas
exigen:

- `frontend/src/app/`: Next.js obliga a tener las rutas ahí. Es zona congelada; cada pantalla vive en su área.
- `frontend/src/textos/catalogo.ts`: es el catálogo único del Principio V. Une un `textos.ts` por área, para que cada lote
  agregue textos sin tocar un archivo compartido.
- `.github/` y los archivos de la raíz: controles, contenedores y dependencias.

**Convenciones que los lotes heredan**

- Las pruebas repiten la ruta del código: `backend/test/unit/dominios/planificacion-poa/…` y `frontend/e2e/filtros/…`. Así
  el dueño de una carpeta también lo es de sus pruebas.
- Todo archivo de `UsuarioGestion` empieza por `usuario-gestion`, porque es zona congelada dentro de una carpeta de Luis.
- Los módulos se llaman como los componentes de `vista-física` §2: `ModuloPlanificacionPOA`, `ModuloEjecucionTecnica`,
  `ModuloTrazabilidadYMetricas` y `ModuloAlertasYGobiernoPMO`.
