# Contrato: reglas de capas

Las aplica `backend/.dependency-cruiser.cjs` sobre `backend/src`, incluidas las dependencias solo de tipos. Todas son errores.

| Regla | Desde | Prohibido | FR-013 |
|---|---|---|---|
| `sin-ciclos` | Cualquier archivo | Cualquier ciclo | a |
| `dominio-sin-plataforma` | `dominios/` | `plataformas/` | b |
| `dominio-solo-bibliotecas-permitidas` | `dominios/` | Toda biblioteca o módulo de Node que no sea `@nestjs/common` | b |
| `utilitario-sin-dominio` | `utilitarios/` | `dominios/` | c |
| `plataforma-es-la-base` | `plataformas/` | `dominios/` y `utilitarios/` | d |
| `orden-planificacion` | `planificacion-poa/` | Los otros tres dominios | e |
| `orden-ejecucion` | `ejecucion-tecnica/` | `trazabilidad-metricas/` y `alertas-gobierno-pmo/` | e |
| `orden-trazabilidad` | `trazabilidad-metricas/` | `alertas-gobierno-pmo/` | e |

ESLint complementa la regla (b): prohíbe el `fetch` global dentro de `dominios/`.

Ampliar la lista de bibliotecas permitidas en dominios es un cambio de zona congelada: lo decide el Líder.

## Casos de prueba

`backend/test/architecture/casos/` contiene un árbol en miniatura con al menos una violación por regla, una de ellas solo de
tipos. La prueba exige que se detecten **todas** y que cada mensaje nombre el archivo y la regla. Una segunda prueba exige 0
violaciones en `backend/src`.
