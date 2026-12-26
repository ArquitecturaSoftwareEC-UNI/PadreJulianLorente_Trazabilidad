# Implementation Plan: Base común de la interfaz web

**Branch**: `005-ui-base` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Se arma la vista única sobre lo que dejó `004`: un marco con la cabecera y las tres secciones del prototipo, piezas
comunes (panel, ventana, desplegable, aviso, estados, formatos), un acceso a datos único sobre `pedirApi` y `abrirEventos`,
y un archivo por cada parte de los lotes, ya colocado en su carpeta. Los lotes se hablan solo a través de dos almacenes en
memoria (filtros y panel abierto). El estilo es Tailwind al compilar. Las piezas se prueban en un banco que no existe en
producción. El diseño está en [research.md](./research.md) y [contracts/ui-base.md](./contracts/ui-base.md).

## Technical Context

**Language/Version**: TypeScript 5.7, React 19.3.1, Next.js 15.5.31 (sitio estático), Node.js 22

**Primary Dependencies**: nuevas, de desarrollo y con versión exacta, en `frontend`: `tailwindcss` 4.3.5 y
`@tailwindcss/postcss` 4.3.5 (aprobadas por el Líder, 2026-12-26). Ninguna de ejecución.

**Storage**: N/A. Todo el estado es memoria del navegador.

**Testing**: Playwright en 3 tamaños (ya existente), con la API interceptada; pruebas de estructura en
`backend/test/architecture`.

**Target Platform**: navegador; sitio estático servido por Nginx 1.26, mismo origen que la API

**Project Type**: aplicación web (solo cambia `frontend/`, más el arranque y la compilación)

**Performance Goals**: canales y peticiones cerrados en menos de 200 ms al terminar la sesión (`RNF-011`)

**Constraints**: sin recursos de otro origen; sin componentes de servidor con datos, acciones de servidor ni rutas de API

**Scale/Scope**: 1 vista, 3 secciones, 2 paneles, 1 ventana, 14 archivos reservados para los lotes

## Constitution Check

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I. `docs/` es la fuente | Sin requisitos, operaciones ni umbrales nuevos; no se tocan contratos ni dominio | Cumple |
| II. Privacidad | Nada se persiste en el navegador ni se escribe en la consola; datos de prueba ficticios | Cumple |
| III. Solo lectura y fallos | La web solo habla con la API; conserva los últimos datos si una recarga falla | Cumple |
| IV. Idempotencia y rastro | No aplica: no hay escrituras ni cálculos | N/A |
| V. Cero códigos técnicos | Todo error se traduce con el catálogo; textos solo en `textos.ts` | Cumple |
| VI. Fidelidad al prototipo | Clases del prototipo con Tailwind al compilar; sin demo, cambio de rol ni script externo | Cumple |
| VII. Capas | `ui/` no importa áreas; un solo import entre áreas (`tablero` → `filtros`), probado | Cumple |
| VIII. Pruebas primero | Pruebas antes de cada pieza; cierre de canales medido | Cumple |
| D-02, D-09 | Sin credenciales ni selector de perfil; sin especialidad, diagnóstico ni conteo de enmascarados | Cumple |

Sin violaciones. Revisado de nuevo tras el diseño: igual.

## Project Structure

### Documentation (this feature)

```text
specs/005-ui-base/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md · tasks.md
├── contracts/ui-base.md     # lo que usan los lotes
├── checklists/requirements.md
└── capturas/                # se crean al implementar
```

### Source Code (repository root)

```text
frontend/
├── package.json · postcss.config.mjs · next.config.ts · Dockerfile
├── src/
│   ├── app/
│   │   ├── base.css · layout.tsx · page.tsx
│   │   ├── vista-unica.tsx            # único sitio que junta la base con las áreas
│   │   └── banco-ui/                  # page.banco.tsx y marco/page.banco.tsx, solo con BANCO_UI=si
│   ├── ui/                            # «UI base»: zona congelada
│   │   ├── marco.tsx · menu-sesion.tsx · textos.ts · iconos.tsx · formato.ts
│   │   ├── panel.tsx · desplegable.tsx · aviso.tsx · estados.tsx
│   │   ├── filtros-compartidos.tsx · paneles.tsx · proveedor-base.tsx
│   │   └── datos.ts · en-vivo.ts
│   ├── acceso/                        # se ajusta: entrega la sesión, ya no dibuja su barra
│   ├── tablero/          # reservados (lote 3): proveedor-tablero, indicador-sincronizacion,
│   │                     #   aviso-sincronizacion, referencia-global, vista-{resumen,equipo,modulos}
│   ├── filtros/          # reservados (lote 2): busqueda, boton-filtros, etiquetas-activas,
│   │                     #   use-tablero-filtrado
│   ├── alertas-reportes/ # reservados (lote 3): alertas, reporte
│   └── auditoria/        # reservado (lote 1): panel-auditoria
└── e2e/base/             # zona congelada: apoyo (API simulada), marco, piezas, datos
.github/controles/{dev,entorno-local}.mjs                        # activan el banco en local y en CI
backend/test/architecture/estructura.spec.ts                     # reglas de la web
README.md · AGENTS.md
```

**Structure Decision**: la base vive en `frontend/src/ui/`, que por no figurar en ningún lote del mapa de fronteras ya es
zona congelada; el mapa no cambia. Cada parte de un lote es un archivo en su carpeta, con la firma del contrato.

## Orden de trabajo

1. Tailwind y estilos base, comprobando que la pantalla de acceso no cambia.
2. Banco de pruebas y apoyo de Playwright.
3. Marco, secciones y menú de sesión (historia 1).
4. Panel, ventana y aviso (historia 2).
5. Puntos de conexión y archivos reservados (historia 3).
6. Datos y canal en vivo (historia 4).
7. Capturas, documentación, controles y `entorno:probar`.

## Riesgos

- **Compilación en Alpine**: Tailwind trae binarios por plataforma; el archivo de bloqueo debe incluir los de Linux. Lo
  comprueba `npm run entorno:probar`.
- **Archivos de `004`**: cambian `puerta-de-acceso.tsx` y sus pruebas; el comportamiento no cambia (FR-008).
- **Firmas reservadas**: si un lote necesita otra, la pide al Líder en un PR `base/*`.

## Complexity Tracking

Sin excepciones que justificar.
