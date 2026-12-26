@AGENTS.md

# CLAUDE.md — Guía Operativa para Claude Code

**Fase actual: código.** Las reglas completas están en `@AGENTS.md`; el flujo, los lotes y las fronteras, en su Sección 7. Aquí solo está lo que debes tener presente en cada sesión.

## Antes de escribir código

**Primero identifica quién opera** (`gh api user --jq .login`), limítate a su lote y verifica en GitHub las dependencias del spec: `AGENTS.md` §7.8.

1. Lee la [constitución](.specify/memory/constitution.md). Sus principios y las decisiones `D-01` a `D-09` (versión 1.2.0) son obligatorios.
2. Confirma qué spec se trabaja y quién es su dueño (`AGENTS.md` §7.3). Toca solo las carpetas de ese lote (`AGENTS.md` §7.4).
3. Lee solo las secciones de `docs/` de ese caso de uso (`AGENTS.md` §7.6), nunca los documentos completos.
4. Trabaja un solo spec por sesión. Al terminarlo, sugiere hacer `/clear`.

## Reglas que no se negocian

- `docs/` y `prototipo/` son de solo lectura.
- No inventes requisitos, umbrales, entidades ni operaciones. Si dos fuentes se contradicen, detente y pregunta.
- Ningún dato personal de socios se persiste ni se registra en logs. Usa solo datos ficticios en pruebas y semillas.
- Ninguna escritura hacia `Redmine`, `GLPI`, `GitLab` o `SonarQube`.
- La interfaz habla en español claro: sin enumeraciones, códigos `CU/RF/RNF` ni errores técnicos.
- Eficiencia: usa la fórmula `D-01`; avance completo con 1 retorno da **97**. No copies el cálculo del prototipo.
- Acceso por OIDC: la aplicación no tiene campos de contraseña ni de MFA.
- Escribe primero la prueba en toda fórmula, umbral o regla.
- No edites la zona congelada, no agregues dependencias y no instales skills sin aprobación del Líder.

## Spec Kit

- Orden: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement` → `/speckit-converge`.
- Indica siempre la carpeta reservada, por ejemplo `SPECIFY_FEATURE_DIRECTORY=specs/020-jerarquia-linea-base`.
- No ejecutes `specify init`: Spec Kit ya está en el repositorio.

## Skills de tecnología: la constitución prevalece

Hay tres skills de apoyo: `supabase-postgres-best-practices`, `nestjs-best-practices` y `vercel-react-best-practices`. Son consejos generales. Si chocan con la constitución, `docs/` o el stack, **no se aplican**:

- **NestJS:** aquí hay un monolito modular con dos arranques, no microservicios (`micro-use-patterns`). Las carpetas siguen `dominios` → `utilitarios` → `plataformas`. Se usa Prisma, no TypeORM. El acceso es por OIDC (`D-02`), sin contraseñas propias. Los eventos entre dominios van por `IBusEventosDominio`, no por `@nestjs/event-emitter`.
- **PostgreSQL:** es PostgreSQL 16 propio. No uses RLS, `pg_cron` ni funciones exclusivas de Supabase; los permisos van por roles de base de datos y las tareas periódicas por BullMQ.
- **React:** la apariencia la rige el prototipo. No agregues librerías que sugieran las reglas (`swr`, `better-all`, `lru-cache`) ni scripts de analítica sin aprobación del Líder.

## Diagramas

Las vistas están cerradas. Solo si el Líder reabre una, sigue `AGENTS.md` §6 para validar PlantUML.
