# Implementation Plan: Acceso institucional y compuerta de privacidad

**Branch**: `004-acceso-privacidad` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

Entregas en zona congelada, todas del Líder:

1. **Acceso** (`CU-03`): ingreso OIDC con `openid-client`, sesión de servidor en Valkey, guardia global que niega por
   defecto, cierre que corta las conexiones abiertas en todas las instancias y pantalla de acceso del prototipo.
2. **Privacidad** (`RNF-017`): implementación real de `IServicioPrivacidad` (función pura, sin estado), con
   verificación de su propia salida.
3. **Desbloqueo de los lotes**: puertos en `UsuarioGestion` y prueba de inventario sin exigir fallos (R-11).

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js 22 (`>= 22.12`, por `require` de módulos ESM)

**Primary Dependencies**: NestJS 11, `ioredis`, `zod`, React 19 / Next.js 15 estático. **Nueva y única**:
`openid-client` 6.9.1 (trae `oauth4webapi` y `jose`), aprobada por el Líder

**Storage**: Valkey 8.0 para sesiones e ingresos en curso; PostgreSQL solo `usuario_gestion`. Sin migraciones

**Testing**: Jest (unit, integration, architecture) y Playwright en los 3 tamaños

**Target Platform**: contenedores Linux; navegador estándar

**Project Type**: aplicación web (API + worker + sitio estático)

**Performance Goals**: cierre de sesión `< 200 ms` con 0 conexiones abiertas (`RNF-011`)

**Constraints**: 2 instancias de API sin estado propio de sesión; sin datos personales en registros, errores ni colas;
la compuerta no hace entrada ni salida

**Scale/Scope**: hasta 25 sesiones; lotes de miles de textos cada 5 minutos

## Constitution Check

*Evaluado antes de la investigación y después del diseño: sin violaciones.*

| Principio | Cómo se cumple |
|---|---|
| I. `docs/` manda | `CU-03`, `RF-030`, `RNF-011/012/013/017`. Lo que `docs/` no fija lo decidió el Líder (spec, Clarifications). Las 3 operaciones de `UsuarioGestion` conservan las firmas de `D-05`; los puertos no son operaciones del dominio |
| II. Privacidad | Compuerta real; registros con frases fijas; sesión sin fichas del proveedor; errores sin mensajes |
| III. Solo lectura | No toca las herramientas de origen |
| IV. Idempotencia | El usuario de gestión se guarda por su llave natural; la compuerta es determinista |
| V. Sin códigos técnicos | Textos en `frontend/src/acceso/textos.ts`; el servidor solo manda códigos estables |
| VI. Prototipo | Pantalla de acceso sin selector de perfil, sin contraseña ni código (`D-02`) |
| VII. Capas | Acceso y privacidad en `utilitarios/seguridad/`; `UsuarioGestion` recibe interfaces y los puertos que usan tipos del dominio se declaran en él. `dependency-cruiser` sin cambios |
| VIII. Pruebas primero | Límites de 30 min, 8 h, 7 y 8 dígitos; cierre medido |
| Zona congelada | Spec del Líder: seguridad, contratos, configuración, módulo raíz, dependencias, UI base |

## Project Structure

### Documentation (this feature)

```text
specs/004-acceso-privacidad/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md
├── contracts/   acceso.md · privacidad.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/utilitarios/seguridad/
│   ├── seguridad.modulo.ts            # privacidad, guardia y filtro (API y worker)
│   ├── privacidad.puerto.ts           # sin cambios (003)
│   ├── privacidad.reglas.ts           # detección y sustitución
│   ├── privacidad.servicio.ts         # IServicioPrivacidad real
│   ├── sesion/                        # almacén (puerto, Valkey, memoria), conexiones abiertas,
│   │                                  # guardia, decoradores, origen, filtro de errores
│   └── acceso/                        # módulo solo de la API: proveedor, rol, controladores
├── src/dominios/alertas-gobierno-pmo/usuario-gestion.ts   # autenticarSesionTLS13 y puertos
├── src/plataformas/proveedores-externos/configuracion.ts  # variables OIDC y de sesión
├── src/utilitarios/contratos/{sesion,rutas}.ts            # 3 operaciones nuevas
├── src/{iniciar,modulo-raiz}.ts
├── openapi/ · scripts/{api-ejemplo,idp-simulado}.mjs
└── test/{unit,integration,architecture}/
frontend/
├── src/acceso/                        # puerta de acceso, pantalla, sesión, actividad, textos
├── src/contratos/api.ts               # peticiones con sesión y aviso de sesión perdida
├── src/{app/page.tsx,textos/catalogo.ts}
├── e2e/acceso/
└── nginx.conf · Dockerfile            # reenvío de /api/
.env.example · docker-compose.yml · .github/controles/dev.mjs
```

**Structure Decision**: el árbol de `vista-desarrollo` §6.1; `seguridad/` es el utilitario aprobado para
autenticación, sesiones y enmascaramiento. `frontend/src/acceso/` es nueva y queda congelada (no es de ningún lote).

## Complexity Tracking

Sin violaciones que justificar.
