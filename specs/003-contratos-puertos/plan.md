# Implementation Plan: Contratos y puertos compartidos

**Branch**: `003-contratos-puertos` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

Se escriben los contratos que un lote le promete a otro: el puerto de extracción y los lotes de las 4 fuentes, el aviso
de fin de ciclo y su bus entre procesos, los esquemas de las consultas web (una sola definición, con OpenAPI generado,
ejemplos y servidor de ejemplo) y los puertos de salida. Cada puerto trae un sustituto. Se amplía el almacenamiento con
los datos que faltaban (D-09). Ninguna regla de negocio.

## Technical Context

**Language/Version**: TypeScript 5.7 sobre Node.js 22 LTS

**Primary Dependencies**: NestJS 11, Zod 4.6.7 (ya instalado). **Nuevas, aprobadas**: `bullmq` 5.81.6 e `ioredis`
5.11.1 (la que arrastra `bullmq`), en `backend/`

**Storage**: PostgreSQL 16 (migración `0004`) y Valkey 8.0 (cola y difusión de avisos; instantáneas de `010`)

**Testing**: Jest 30 (`unit`, `architecture`, `integration` contra PostgreSQL y Valkey); Playwright sin cambios

**Target Platform**: contenedores Linux (alpine), 2 instancias de la API en producción; desarrollo en Windows 11

**Project Type**: aplicación web (backend; en la web solo tipos y textos compartidos)

**Performance Goals**: publicar un aviso nunca tarda más de 2 s ni falla hacia quien publica. Los presupuestos del
Principio VIII los miden los lotes

**Constraints**: dominios sin bibliotecas nuevas; conexiones perezosas (el arranque no exige base ni colas); sin
escribir en `docs/` ni `prototipo/`

**Scale/Scope**: 4 fuentes, 1 aviso con 2 formas de entrega, 10 operaciones web, 5 puertos de salida o entrada con su sustituto, 1 migración

## Constitution Check

*GATE: revisado antes de la investigación y otra vez después del diseño.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. `docs/` es la fuente | Nombres de `vista-desarrollo` y mensajes de `vista-procesos`; lo que falta queda en D-09 | Cumple con D-09 |
| II. Privacidad | Todo texto libre solo tras la compuerta; avisos sin textos; simuladores ficticios; errores sin valores | Cumple |
| III. Solo lectura y fallos | Puerto sin escritura; fallos distinguibles; publicar no interrumpe `CU-01` | Cumple |
| IV. Idempotencia y rastro | El aviso lleva identificador de ciclo; las columnas nuevas entran en el guardado idempotente | Cumple |
| V. Cero códigos técnicos | Errores con códigos estables que la web traduce; sin mensajes internos | Cumple |
| VI. Fidelidad al prototipo | Contratos revisados contra las vistas; 3 extras omitidos (D-09) | Cumple con D-09 |
| VII. Capas en CI | Dominios solo importan `utilitarios`; nada importa hacia arriba | Cumple (ver seguimiento) |
| VIII. Pruebas primero | Cada requisito tiene su prueba antes del código | Cumple |
| Flujo de trabajo | Spec del Líder: puede tocar zona congelada y carpetas de lote antes de `base-v1` | Cumple |
| D-01 | No se implementa la fórmula; el contrato lleva entradas, componentes y versión | Cumple |
| D-02 | El acceso es de `004`; aquí solo se exige sesión | Cumple |
| D-03 / D-05 | Puertos en `utilitarios/`; firmas del dominio sin cambios | Cumple |

**Resultado**: pasa. D-09 y las 2 dependencias están aprobadas (2026-12-25); falta integrar
[enmienda-constitucion.md](./enmienda-constitucion.md) antes de implementar.

## Project Structure

### Documentation (this feature)

```text
specs/003-contratos-puertos/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md · tasks.md
├── enmienda-constitucion.md
├── checklists/requirements.md
└── contracts/  (extraccion-fuentes.md · eventos.md · api-web.md · puertos-salida.md)
```

### Source Code (repository root)

```text
backend/
├── openapi/                       # openapi.json generado y ejemplos/                     [congelado]
├── scripts/                       # servidor de ejemplo y generador de OpenAPI            [congelado]
├── src/
│   ├── utilitarios/
│   │   ├── contratos/             # esquemas, rutas, openapi y flujo de eventos           [congelado]
│   │   ├── integracion-externa/
│   │   │   ├── contratos/         # puerto y lotes de las 4 fuentes                       [congelado]
│   │   │   └── simuladores/       #                                                       [Lote 1]
│   │   ├── notificaciones/
│   │   │   ├── eventos/           # aviso, puerto, bus en memoria y sobre Valkey          [congelado]
│   │   │   ├── pasarela.puerto.ts #                                                       [congelado]
│   │   │   └── pasarela.simulada.ts                                                       # [Lote 3]
│   │   ├── reportes/              # generador.puerto.ts y archivo.ts [congelados]; simulado [Lote 3]
│   │   ├── seguridad/             # privacidad.puerto.ts y simulado                       [congelado]
│   │   └── persistencia/          # campos y tabla nuevos                                 [congelado]
│   ├── dominios/                  # solo datos de TareaIssue, HistoriaSpec, IncidenteSoporte y ActividadCodigo
│   └── plataformas/
│       ├── postgres/              # migración 0004 y semilla
│       ├── valkey-redis/          # conexión perezosa
│       └── proveedores-externos/  # variables nuevas
└── test/{unit,integration}/       # espejo de las rutas
frontend/src/
├── contratos/{index,api}.ts       # tipos reexportados y urlApi()                         [congelado]
└── textos/dominio.ts              # traducción de los códigos compartidos                 [congelado]
```

**Structure Decision**: árbol de `vista-desarrollo` §6.1. Lo que es contrato queda fuera de las rutas de lote o entra en
`congelado` de `.github/controles/mapa-fronteras.json`; `AGENTS.md` §7.4 se actualiza en el mismo PR.

## Complexity Tracking

| Desviación | Por qué hace falta | Alternativa descartada |
|---|---|---|
| Carpeta `utilitarios/contratos/`, que no es uno de los 7 utilitarios y conoce nombres de la COAC | Trazabilidad y Alertas comparten los tipos web; en una carpeta de lote quedarían editables y el orden de capas impide que Trazabilidad importe de Alertas | `backend/src/contratos/` fuera de las 3 capas (rompe el árbol de §6.1); copiar tipos en cada dominio |
| `reintentarExtraccionSoloLectura` en el puerto aunque ADR-002 encapsula los reintentos | La secuencia `cu01a` lo dibuja como mensaje al adaptador | Un solo método (se apartaría del diagrama) |
| Datos nuevos u opcionales en 4 clases de Lote 2 | Sin ellos `020`–`022` no calculan carga ni avance planificado | Que cada lote abra la zona congelada después |
