# Implementation Plan: Dominio común y esquema de datos

**Branch**: `002-dominio-esquema-bd` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

Se declaran las 16 clases, 10 enumeraciones y 40 operaciones en los 4 dominios, sin comportamiento. El esquema de
PostgreSQL se crea con dos migraciones de Prisma más SQL a mano para lo que Prisma no expresa (reglas, índices parciales,
roles, solo inserción, depuración). Los dominios acceden por puertos genéricos de `utilitarios/persistencia`, con una
implementación real y otra en memoria. Una semilla ficticia cubre los casos límite.

## Technical Context

**Language/Version**: TypeScript 5.7 sobre Node.js 22 LTS

**Primary Dependencies**: NestJS 11; **nuevas y aprobadas**: `prisma` y `@prisma/client` 6.19.3 (R-06)

**Storage**: PostgreSQL 16

**Testing**: Jest 30: proyectos `unit` y `architecture` existentes; nuevo `integration` contra PostgreSQL

**Target Platform**: contenedores Linux (alpine); desarrollo en Windows 11

**Project Type**: aplicación web (solo backend en este spec)

**Performance Goals**: índices para que `023`/`030` cumplan `<= 400 ms` y `<= 2 s` con 5.000 registros; aquí no se miden esos presupuestos

**Constraints**: sin RLS, `pg_cron` ni extensiones; dominios sin ORM; sin escribir en `docs/` ni `prototipo/`; la base de la VM de Docker tiene poco disco y red lenta

**Scale/Scope**: 16 entidades en 20 tablas (16 de entidad y 4 de unión), 40 operaciones

## Constitution Check

*GATE: revisado antes de la investigación y otra vez después del diseño.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. `docs/` es la fuente | Nombres del diccionario; desviaciones D-05 a D-08 aprobadas | **Condicionado** a registrarlas en la constitución |
| II. Privacidad | Sin campos de PII; `CHECK (anonimizado_lopdp)`; semilla ficticia; errores sin valores | Cumple |
| III. Solo lectura y fallos | Sin conexiones externas | No aplica |
| IV. Idempotencia y rastro | Llaves naturales, transacción todo o nada, historial de solo inserción con huella, entradas y versión | Cumple |
| V. Cero códigos técnicos | Sin interfaz | No aplica |
| VI. Fidelidad al prototipo | Sin interfaz | No aplica |
| VII. Capas en CI | Dominios sin ORM; utilitarios sin dominios; tipos abstractos para no importar hacia arriba | Cumple |
| VIII. Pruebas primero | Cada requisito tiene su prueba antes del código | Cumple |
| Flujo de trabajo | Rama propia; spec del Líder, puede tocar zona congelada y carpetas de lote | Cumple |
| D-01 | La semilla trae el caso de control 97; no se implementa la fórmula | Cumple |
| D-02 | Sin contraseñas ni MFA | Cumple |
| D-03 / D-04 | Puertos en `utilitarios/`; expediente `0..1` tarea | Cumple |

**Resultado**: aprobado por el Líder el 2026-12-25. **Antes de `/speckit-implement`** se registran D-05 a D-08 en la
constitución con un PR `base/*` (versión 1.1.0), según [enmienda-constitucion.md](./enmienda-constitucion.md).

## Project Structure

### Documentation (this feature)

```text
specs/002-dominio-esquema-bd/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md · tasks.md
├── contracts/ (operaciones-dominio.md · puertos-persistencia.md)
├── checklists/requirements.md
└── enmienda-constitucion.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── dominios/
│   │   ├── planificacion-poa/     # 4 clases, enumeraciones.ts, asociaciones.ts (tipos abstractos)
│   │   ├── ejecucion-tecnica/     # 4 clases, enumeraciones.ts
│   │   ├── trazabilidad-metricas/ # 4 clases, enumeraciones.ts
│   │   └── alertas-gobierno-pmo/  # 4 clases (usuario-gestion.ts), enumeraciones.ts
│   ├── utilitarios/
│   │   ├── persistencia/          # registros, puertos, errores, prisma/, memoria/
│   │   ├── validaciones/          # operacion-no-implementada.ts
│   │   └── reportes/              # archivo.ts
│   └── plataformas/postgres/      # schema.prisma, migrations/, cliente, preparar.ts, semilla/
└── test/
    ├── unit/{dominios,utilitarios,plataformas}/
    └── integration/

Cambian: backend/package.json, backend/jest.config.cjs, backend/Dockerfile, package.json, package-lock.json,
docker-compose.yml, .env.example, .github/workflows/controles.yml, README.md y las pruebas de .env.example.
```

**Structure Decision**: árbol de `vista-desarrollo` §6.1, ya creado en `001`.

## Complexity Tracking

| Desviación | Por qué | Alternativa descartada |
|---|---|---|
| D-05: `consolidarPorModulo()` devuelve `ExpedienteConsolidable` y 9 operaciones devuelven `Promise<T>` | El tipo del diccionario obliga a importar un dominio superior; enviar y guardar no puede ser síncrono | Relajar la regla de capas; firmas imposibles de implementar |
| D-06: la llave del expediente es su ancla, no los 5 componentes | La llave de `RNF-009` contradice `1` expediente por tarea | Un expediente por commit |
| D-07: un hito por visita | `1..5` contradice los retornos de `RF-015` | Reabrir el hito |
| D-08: varios tickets por tarea, ticket sin responsable, commit sin tipo | Un solo registro abortaría cada ciclo | Cumplir `0..1` y `1` |
| Columnas † en `data-model.md` | Las exigen `RNF-001`, `RNF-004`, `RNF-009`, `RF-003`, `RF-021`, `RF-023`, `RF-026`; el diccionario no las lista | Cambiar el esquema en cada lote |
