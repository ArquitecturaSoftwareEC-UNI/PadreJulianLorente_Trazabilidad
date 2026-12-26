# AGENTS.md — Guía Maestra de Arquitectura para Asistentes IA

> Este archivo define el contexto oficial, la línea base cerrada, las reglas metodológicas y las restricciones de no-regresión para cualquier asistente de IA (**Antigravity**, **Claude Code**, **Cursor**, **GitHub Copilot**) que trabaje en el repositorio **"Sistema de Trazabilidad TI — Reto 2 (COAC Padre Julián Lorente)"**.

> **FASE ACTUAL: CÓDIGO (desde 2026-12-23).** Las cinco vistas están cerradas. Lee primero la [constitución](.specify/memory/constitution.md) y luego la **Sección 7** (flujo, lotes y fronteras). **Antes de cualquier tarea, identifica quién opera (§7.8).** Las Secciones 1 a 4 siguen vigentes; las Secciones 5 y 6 solo aplican si el Líder reabre una vista.

---

## 1. Contexto del Proyecto y Resumen del Dominio

- **Organización:** Cooperativa de Ahorro y Crédito (COAC) **Padre Julián Lorente** (Loja, Ecuador) — Departamento de Desarrollo / TI y PMO.
- **Asignatura y Marco Normativo:** Arquitectura de Software (`DSOF_4069`), bajo los estándares **UML 2.5.1**, **ISO/IEC/IEEE 42010** (Modelo Arquitectónico 4+1 de Kruchten), **ISO/IEC 25010:2023** (Atributos de Calidad y Escenarios de 6 partes) y **TOGAF ADM**.
- **Problema y Operación del Sistema:** La información operativa de proyectos de software se encuentra fragmentada en cuatro plataformas externas sin correlación automatizada. El sistema ejecuta un proceso **ETL periódico cada 5 minutos**, disparado por `Tiempo (Temporizador CRON)` en modo **estrictamente de solo lectura** (`RF-029`, `RF-011`, `RNF-003`), que extrae información de:
  1. **Redmine** (épicas POA/PETI, historias/specs REQ/INI.TI, tareas/issues `#ID`, estimaciones, porcentajes reportados, fechas y dependencias)
  2. **GLPI** (tickets de incidentes de soporte asignados a tecnología e incidentes críticos del core financiero)
  3. **GitLab** (ramas, Merge Requests, commits tipados `feat(#ID)`, `fix(#ID)`, `test(#ID)`, `refactor(#ID)`, revisores de QA cruzado y estado de validaciones CI/CD)
  4. **SonarQube** (reportes de calidad técnica, bugs críticos y vulnerabilidades)
- **Modelo de Acceso y Salidas de Valor:**
  - Los desarrolladores operan únicamente en sus herramientas de origen (`Redmine`, `GLPI`, `GitLab`) y **no ingresan ni poseen cuentas en esta plataforma** (`RF-030`).
  - El **Jefe de Desarrollo / PMO** ingresa mediante autenticación institucional (`CU-03`) a una **única vista web compartida en modo solo lectura** (`RF-030`, `RF-032`).
  - El sistema consolida expedientes cronológicos por módulo financiero, calcula carga laboral, avance real y eficiencia, emite alertas proactivas con supresión anti-spam de 24 horas hacia el **Canal de Mensajería Corporativo** (`RF-024`) y el **Servicio de Correo Corporativo** (`RF-025`), permite auditoría causal (`CU-06`), gestión de alertas (`CU-07`) y exportación de reportes trimestrales (`CU-08`).

---

## 2. Línea Base Oficial Cerrada (Métricas, Épicas, Actores y Casos de Uso)

### 2.1 Cobertura Cuantitativa y las 6 Épicas Oficiales
Tomadas textualmente de las hojas `Épicas y Desglose` y `Resumen y Reglas Reto 2` de `docs/historias-usuario-padre-julian-lorente.xlsx`:

- **Total de Requisitos Oficiales:** `58` requisitos (`40 RF` continuos `RF-001`..`RF-040` + `18 RNF` continuos `RNF-001`..`RNF-018` bajo ISO/IEC 25010:2023).
- **Total de Historias de Usuario:** `40 HU` (`HU-001`..`HU-040`, relación `1:1` con `RF-001`..`RF-040`), sumando **225 puntos Fibonacci**.

| ID | Nombre Oficial de la Épica | HU / Puntos | Requisitos Funcionales (1:1) | Casos de Uso |
|---|---|---|---|---|
| `EP-01` | **Acceso Unificado (Jefe de Desarrollo / PMO) e Ingesta Periódica (Extract)** | `4 HU` (`28 pts`) | `RF-011`, `RF-029`, `RF-030`, `RF-032` | `CU-01`, `CU-03`, `CU-04` |
| `EP-02` | **Transformación ETL: Línea Base de 4 Niveles, Commits Tipados y Trazabilidad** | `11 HU` (`68 pts`) | `RF-012`..`RF-018`, `RF-020`..`RF-022`, `RF-033` | `CU-01` |
| `EP-03` | **Transformación ETL: Carga Laboral (40h / Fibonacci) y Avance Real en Código** | `7 HU` (`43 pts`) | `RF-001`..`RF-005`, `RF-037`, `RF-038` | `CU-01` |
| `EP-04` | **Detección de Desviaciones y Alertas Multicanal Corporativas** | `5 HU` (`22 pts`) | `RF-006`, `RF-023`, `RF-024`, `RF-025`, `RF-031` | `CU-02` |
| `EP-05` | **Consolidación de Carga (Load), Embudo de 5 Etapas y Tablero en Tiempo Real** | `3 HU` (`23 pts`) | `RF-007`, `RF-019`, `RF-034` | `CU-01`, `CU-04` |
| `EP-06` | **Vista Única de Carga/Avance, Filtros Combinados, Decisiones y Reportes** | `10 HU` (`41 pts`) | `RF-008`..`RF-010`, `RF-026`..`RF-028`, `RF-035`, `RF-036`, `RF-039`, `RF-040` | `CU-04`..`CU-08` |

### 2.2 Vista de Escenarios (+1) Cerrada — Actores y 8 Casos de Uso de Nivel del Mar
Tomados textualmente de `docs/uml/casos-de-uso.puml` y `docs/especificaciones-casos-de-uso.md`:

- **Actores Primarios (2):** `Tiempo (Temporizador CRON)` y `Jefe de Desarrollo / PMO`.
- **Actores Secundarios / Sistemas Externos (6):** `Redmine`, `GLPI`, `GitLab`, `SonarQube`, `Canal de Mensajería Corporativo` y `Servicio de Correo Corporativo`.

#### A. Los 5 Casos Arquitectónicamente Significativos (Sección 3 — Especificación Alistair Cockburn Completa)
| ID | Nombre Oficial del Caso de Uso | Actor Primario | Actores Secundarios / Relación UML | Cobertura (`RF` / `RNF`) |
|---|---|---|---|---|
| `CU-01` | **Sincronizar y consolidar trazabilidad e indicadores** | `Tiempo (Temporizador CRON)` | `Redmine`, `GLPI`, `GitLab`, `SonarQube` | `21 RF` (`RF-001`..`005`, `011`..`022`, `029`, `033`, `037`, `038`) · `6 RNF` (`001`, `003`, `008`, `009`, `016`, `017`) |
| `CU-02` | **Emitir alerta operativa** | `Tiempo (Temporizador CRON)` *(vía `CU-01`)* | `Canal de Mensajería Corporativo`, `Servicio de Correo Corporativo` · `«extend» CU-01 [umbral crítico superado]` | `5 RF` (`RF-006`, `023`, `024`, `025`, `031`) · `4 RNF` (`004`, `010`, `015`, `016`) |
| `CU-04` | **Consultar tablero de control** | `Jefe de Desarrollo / PMO` | Ninguno *(lee almacenamiento consolidado de `CU-01`)* | `5 RF` (`RF-007`, `032`, `034`, `035`, `036`) · `7 RNF` (`002`, `005`, `008`, `011`, `012`, `013`, `014`) |
| `CU-05` | **Filtrar indicadores del tablero** | `Jefe de Desarrollo / PMO` | `«extend» CU-04 [análisis focalizado]` | `4 RF` (`RF-008`, `009`, `028`, `039`) · `4 RNF` (`006`, `012`, `013`, `018`) |
| `CU-06` | **Auditar trazabilidad de causa raíz** | `Jefe de Desarrollo / PMO` | Ninguno *(lee expedientes consolidados históricos de `CU-01`)* | `1 RF` (`RF-010` / `HU-037` sobre integridad de `CU-01`) · `4 RNF` (`001`, `007`, `012`, `013`) |

#### B. Los 3 Casos Complementarios (Sección 4.1 de `docs/especificaciones-casos-de-uso.md` — Fichas Resumidas)
| ID | Nombre Oficial del Caso de Uso | Actor Primario | Requisitos Trazados (`RF` / `HU` / `RNF`) | Propósito Verificable |
|---|---|---|---|---|
| `CU-03` | **Autenticar usuario** | `Jefe de Desarrollo / PMO` | `RF-030` (`HU-001`) · `RNF-011`, `RNF-012`, `RNF-013` | Autentica con credenciales institucionales sobre `TLS 1.3` entregando a Jefatura y PMO la misma vista web única en solo lectura (desarrolladores sin cuentas). Precondición de `CU-04`..`CU-08`. Libera recursos al cierre en `< 200 ms`. |
| `CU-07` | **Gestionar alerta operativa** | `Jefe de Desarrollo / PMO` | `RF-026` (`HU-038`), `RF-027` (`HU-040`) · `RNF-004`, `RNF-007`, `RNF-011`, `RNF-012`, `RNF-013` | Permite marcar alertas priorizadas como «atendida» o «en seguimiento» deteniendo recordatorios y persistiendo quién y cuándo la gestionó; confirma consolidación íntegra al cierre de sesión (`< 200 ms`). |
| `CU-08` | **Exportar reporte trimestral** | `Jefe de Desarrollo / PMO` | `RF-040` (`HU-039`) · `RNF-001`, `RNF-002`, `RNF-012`, `RNF-013` | Genera y exporta en lenguaje ejecutivo el informe trimestral con totales de proyectos `POA/PETI`, requerimientos `REQ`, iniciativas `INI.TI`, incidentes `GLPI`, `%` cumplimiento y certificaciones a tiempo vs. atrasadas (`> 5 días hábiles`). |

---

## 3. Reglas de Negocio, Fórmulas e Invariantes Oficiales (Obligatorias en Diseño y Código)

Cualquier modelo de clases (Vista Lógica — Semana 4) o secuencia (Vista de Procesos — Semana 5) **debe** respetar exactamente estos contratos verificados en `docs/especificaciones-casos-de-uso.md`:

### 3.1 `CU-01` — Sincronizar y consolidar trazabilidad e indicadores
1. **Disparo y Modo Estricto de Solo Lectura (`RF-029`, `RF-011`, `RNF-003`):** Ejecución automática cada **5 minutos** por `Tiempo (Temporizador CRON)` mediante credenciales institucionales de solo lectura (`0` operaciones de escritura, alteración o borrado en `Redmine`, `GLPI`, `GitLab` o `SonarQube`).
2. **Tolerancia a Fallos, Timeout 10 s y Snapshot Parcial (`RNF-008`, `RNF-016`):** Adaptadores desacoplados con límite de espera externo de **10 segundos** y hasta **3 reintentos automáticos** en segundo plano. Si una única plataforma permanece inalcanzable tras los 3 reintentos (Flujo Alterno `2a`), el sistema **conserva y reutiliza el último snapshot válido consolidado** de esa fuente para los cruces dependientes (`RF-014`, `RF-016`, `RF-038`), registra un estado de **sincronización parcial** con su última marca temporal exitosa y **prohíbe degradar o reclasificar falsamente** sus actividades como «sin trazabilidad» o «sin respaldo en código». Si fallan todas las fuentes o se rechazan credenciales (Excepción `2b`), aborta sin sobreescribir datos previos.
3. **Compuerta Obligatoria LOPDP 2021 (`RNF-017`, Excepción `3a`):** Antes de analizar o persistir cualquier dato, el sistema enmascara o elimina el **100 %** de datos personales sensibles (PII) de socios (`cédulas`, `números de cuenta`, `correos particulares`), con retención histórica técnica mínima de **24 meses**. Si la verificación al 100 % falla, se aborta de inmediato todo el lote antes de persistir.
4. **Jerarquía de 4 Niveles y 6 Módulos del Core Financiero (`RF-033`, `RF-012`, `RF-018`):** Clasifica cada petición en la jerarquía `Épica (POA/PETI)` ➔ `Historia/Spec (REQ o INI.TI)` ➔ `Tarea/Issue (#ID)` ➔ `Rama / Merge Request / Commits tipados (feat(#ID), fix(#ID), test(#ID), refactor(#ID))` e identifica obligatoriamente el módulo financiero: **`FitSwitch`**, **`SWI`**, **`Canales Electrónicos`**, **`Crédito`**, **`Antifraude`** o **`Nómina`**.
5. **Correlación Tolerante, Retornos, Divergencia y Actividades sin Trazabilidad (`RF-013`..`RF-017`, `RF-021`, `RF-022`):**
   - Cruce tolerante a errores tipográficos de `GLPI #ID` dentro de `Redmine` (`RF-013`, Flujo Alterno `5a`).
   - Detección de retorno por fallo cuando una tarea retrocede en `Redmine` a «En curso» desde pruebas CI/CD o Certificación (`RF-015`, Flujo Alterno `5b`).
   - Segregación explícita de **«Trabajo en código sin trazabilidad planificada»** para ramas/commits/MR en `GitLab` sin tarea en `Redmine` (`RF-021`, Flujo Alterno `6a`) y de **«Incidente de soporte sin trazabilidad en desarrollo»** para tickets activos en `GLPI` sin espejo `GLPI #ID` en `Redmine` (`RF-022`, Flujo Alterno `6b`), sumando igualmente su esfuerzo en carga.
   - Registro de divergencia cuando el autor de commits difiere del desarrollador asignado en `Redmine` y captura de revisores reales de **QA cruzado** (`RF-017`, Flujo Alterno `7b`).
6. **Complejidad Fibonacci, Carga Semanal Base 40 h y Semáforo (`RF-001`, `RF-002`, `RF-003`):**
   - Conversión Fibonacci (`RF-001`): **`Nivel 1 Baja = 2 puntos`**, **`Nivel 2 Media = 5 puntos`**, **`Nivel 3 Alta = 13 puntos`**.
   - Base semanal lunes a viernes (`40 horas = 8 h/día`, `RF-002`): **Disponible (Verde)** `< 75 %` (`< 30 h`), **Carga Óptima (Amarillo)** `75 %–100 %` (`30 h–40 h`), **Sobreasignado (Rojo)** `> 100 %` (`> 40 h`).
   - Carga laboral efectiva (`RF-003`): tareas `Redmine` en «Análisis» o «En curso» + incidentes activos `GLPI` (**`4 h / 3 pts`** por incidente estándar y **`8 h / 5 pts`** por incidente crítico del core financiero cuando carecen de estimación manual) + revisiones activas de QA cruzado en `GitLab` (**`2 h / 1 pt`** por revisión).
7. **Avance Real Respaldado en Código, Eficiencia y 5 Etapas (`RF-004`, `RF-005`, `RF-019`, `RF-037`, `RF-038`):**
   - Validación de evidencia (`RF-038`, Flujo Alterno `7a`): reportar **`> 25 %`** exige rama activa y commits tipados (`feat(#ID)`, `fix(#ID)`, `test(#ID)`, `refactor(#ID)`); reportar **`100 %`** exige Merge Request aprobado y pipeline CI/CD exitoso. Sin respaldo, se marca brecha de evidencia y se usa el progreso verificable en código.
   - Fórmula de eficiencia (`0–100 %`, `RF-005`): **`70 %`** avance real verificado frente al planificado a la fecha + **`30 %`** calidad técnica (**`-10 pts`** por cada retorno desde pruebas/Certificación y **`-5 pts`** por cada bug crítico o vulnerabilidad en `SonarQube`), excluyendo horas de incidentes emergentes de `GLPI`. **Cálculo exacto y caso de control (`97`): decisión `D-01` de la constitución**, pendiente de ratificación por la COAC.
   - Normalización estricta en las **5 etapas oficiales** (`RF-019`): `1. Análisis`, `2. Desarrollo`, `3. Certificación`, `4. Despliegue`, `5. Estabilización`.
8. **Idempotencia, Atomicidad y Rastro Matemático Inmutable (`RNF-009`, `RNF-001`, Excepción `8a`):** Persistencia atómica e idempotente (**`0 %` de duplicados**) mediante llaves naturales compuestas (`Épica POA + Historia/Spec + Tarea #ID + Ticket GLPI + Commit`), conservando al menos **12 meses** de registro inmutable de fórmulas, pesos y entradas para **100 % de reproducibilidad matemática** (`RNF-001`). Ante conflicto al persistir (Excepción `8a`), se revierte completamente el lote sin actualizar la línea vigente.

### 3.2 `CU-02` — Emitir alerta operativa (`«extend» CU-01`)
1. **Eficiencia de Evaluación y Disparadores (`RNF-010`, `RF-031`, `RF-025`, Excepción `1a`):** Evalúa el conjunto de reglas en **`< 200 ms`** (`RNF-010`). Disparadores: carga semanal **`> 40 horas`**, permanencia **`> 5 días hábiles` en Certificación**, retorno por fallo (`RF-031`), incidente de **Prioridad 1** o **cambio de prioridad de proyecto** (`RF-025`). Redacción directa con desarrollador responsable, módulo financiero y dato exacto sin códigos técnicos crudos (`RF-006`).
2. **Supresión Anti-Spam 24 h y Estado de `CU-07` (`RF-023`, `RF-026`, Flujo Alterno `3a`):** Bloquea alertas idénticas emitidas en las últimas **24 horas** (mismo incidente/tarea, causa y severidad) o marcadas como «atendida» / «en seguimiento» en `CU-07` sin agravamiento nuevo.
3. **Canales Corporativos, Escalamiento, Cifrado y Bitácora (`RF-024`, `RF-025`, `RNF-015`, `RNF-004`):** Despacho al **`Canal de Mensajería Corporativo`** (`RF-024`) y mediante el **`Servicio de Correo Corporativo`** cuando exista `> 5 días hábiles` en Certificación, Prioridad 1, cambio de prioridad o **fallo de entrega en el canal de mensajería** (`RF-025`, Flujo Alterno `4a`). Todo despacho externo exige cifrado **`>= TLS 1.2`** (`RNF-015`) y persistencia del **100 %** de eventos aprobados, suprimidos o fallidos con ID único, fecha/hora, categoría, destinatarios y resultado real (`RNF-004`, Excepción `5a`).

### 3.3 `CU-04` — Consultar tablero de control (`«base»` de `CU-05`)
1. **Vista Única Consolidada y Rendimiento (`RF-032`, `RF-007`, `RF-035`, `RF-036`, `RNF-014`):** Vista compartida de solo lectura para `Jefe de Desarrollo / PMO` leyendo el almacenamiento consolidado de `CU-01` (desacoplado de las herramientas origen, Flujo Alterno `2a`). Carga inicial en **`<= 2 s` (p95, hasta 25 sesiones activas y 5.000 registros)** y actualización incremental automática cada 5 minutos en **`< 1 s`** únicamente de elementos cambiados (`RF-034`, `RNF-014`).
2. **Visualización, Cuellos de Botella, Seguridad y Cierre (`RNF-002`, `RNF-005`, `RNF-011`, `RNF-012`, `RNF-013`):** Semáforos sobre 40 h, tarjetas por desarrollador, mapas de calor por módulo financiero, embudo de 5 etapas resaltando cuellos de botella en rojo (`> 35 %` tareas activas, `> 5 días` en Certificación o `> 2 días` en Despliegue — `RF-036`, identificación en máximo 5 segundos según `RNF-005`), adaptabilidad (`1920x1080 px`, `768x1024 px`, `360x640 px` — `RNF-012`), tráfico `HTTPS TLS 1.3` (`RNF-013`) y liberación determinista de recursos al cerrar sesión en **`< 200 ms`** con `0` conexiones huérfanas (`RNF-011`, Flujo Alterno `5a`). Contempla ausencia de sincronización inicial (`2b`) e indisponibilidad de lectura o sesión caducada (`2c`).

### 3.4 `CU-05` — Filtrar indicadores del tablero (`«extend» CU-04`)
1. **Apertura y Recálculo Multidimensional (`RF-008`, `RF-009`, `RNF-006`, `RNF-018`):** Despliegue de controles en **`< 300 ms`** conservando métricas generales de contexto (`RNF-006`). Combinación simultánea por desarrollador, módulo financiero, etapa oficial y rango de fechas recalculando la intersección exacta en **`<= 400 ms` (p95 sobre 5.000 registros)** sin parpadeos (`RNF-018`).
2. **Etiquetas Individuales, Cero Coincidencias y Validaciones (`RF-028`, `RF-039`, Flujos `3a`, `4a`, `4b`, `4c`, `6a`):** Validación de rango temporal (Excepción `3a`: fecha inicial posterior a final o formato inválido rechazado sin alterar la vista), aviso claro ante cero coincidencias con limpieza directa (`4a`, `RF-039`), preservación de filtros activos ante actualización de 5 min (`4b`), etiquetas individuales con retiro selectivo sin reiniciar (`RF-028`) y retorno al estado global (`6a`).

### 3.5 `CU-06` — Auditar trazabilidad de causa raíz
1. **Desglose Causal Completo y Operabilidad (`RF-010`, `RNF-007`, `RNF-001`, `RNF-017`):** Consulta cronológica en solo lectura de los 4 niveles + `GLPI #ID` + conteo de commits tipados + QA cruzado + `SonarQube` + historial en 5 etapas + retornos y entradas exactas del cálculo de eficiencia, jerarquizada por criticidad para decidir acciones correctivas en **`< 10 s`** (`RNF-007`).
2. **Brechas, Expedientes sin Trazabilidad y Excepciones Reales (`RF-021`, `RF-022`, `RF-038`, `RF-017`, Flujos `2a`, `3a`, `2b`, `4a`):** Despliega expedientes parciales de trabajo sin trazabilidad (`RF-021`/`RF-022`, Flujo Alterno `2a`) y exhibe lado a lado brechas de evidencia (`RF-038`) o divergencia autor/asignado (`RF-017`, Flujo Alterno `3a`). Si un expediente fue depurado (`> 24 meses`) o no existe (`2b`), o si falla/se corrompe el rastro auditable inmutable (`4a`), aborta sin mostrar datos incompletos ni exponer información sin enmascarar (`RNF-001`, `RNF-017`).

---

## 4. Inventario de Archivos Protegidos (NO MODIFICAR NI SOBRESCRIBIR)

Está **estrictamente prohibido** editar, regenerar o sobrescribir los artefactos cerrados de las fases anteriores sin una instrucción explícita del usuario. **Durante la fase de código, toda la carpeta `docs/` es de solo lectura**, no solo los archivos de esta tabla:

| Archivo Protegido en el Repositorio | Rol / Entregable Cerrado | Nota |
|---|---|---|
| `docs/historias-usuario-padre-julian-lorente.xlsx` | Matriz oficial de `40 HU` (225 pts Fibonacci), `6 Épicas` y equivalencia histórica | Antes `historias-usuario-padre-julian-lorente-v2.xlsx` |
| `docs/Requisitos-padre-julian-lorente.xlsx` | Matriz oficial de `40 RF` + `18 RNF` (ISO 25010:2023) y trazabilidad | Antes `trazabilidad-proyecto-padre-julian-lorente.xlsx` |
| `docs/uml/casos-de-uso.puml` | Diagrama maestro consolidado de Casos de Uso (`CU-01`..`CU-08`) | Vista de Escenarios (+1) cerrada |
| `docs/especificaciones-casos-de-uso.md` | Especificaciones Cockburn completas (`CU-01`, `CU-02`, `CU-04`, `CU-05`, `CU-06`) y Sección 4.1 (`CU-03`, `CU-07`, `CU-08`) | Fuente textual oficial para Semana 4 y Semana 5 |
| `docs/uml/cadena-de-valor-togaf-adm.puml` | Fuente PlantUML de la Cadena de Valor TOGAF ADM construida con bloques `rectangle` y `card` estándar | Diseño ejecutivo de dos bloques cerrado |
| `docs/cadena-de-valor-togaf-adm.png` | Imagen renderizada oficial de la Cadena de Valor TOGAF ADM | Ubicada en `docs/` |
| `docs/Diagrama_Actividades_Reto2.png` | Diagrama de actividades de referencia del Reto 2 | Referencia histórica protegida |
| `docs/Diagrama de Casos de Uso - Padre Julian.drawio.png` | Referencia visual previa de Casos de Uso | Referencia histórica protegida |
| `docs/referencias/Guia_Maestra_Arquitectura_de_Software_Semanas_1_a_6.pdf` | Guía oficial del curso (`DSOF_4069`) | Referencia normativa inmutable |
| `docs/referencias/reglas-vista-logica-y-procesos.md` | Compendio de reglas verificables (Semanas 4, 5 y DAS v3.0) | Reglas maestras de diseño |
| `prototipo/trazabilidad-web.html` | Línea base visual aprobada de la interfaz | Se consulta y se reproduce; no se edita |
| `skills-lock.json` | Lockfile de skills instaladas (`plantuml` y las 3 de tecnología) | Solo lo cambia el Líder mediante un PR `base/*` |

---

## 5. Dependencia Secuencial Obligatoria y Agnosticismo (Semanas 4 y 5 — CERRADAS)

> Reglas de las vistas de diseño ya cerradas. La prohibición tecnológica del punto 4 se refiere a esos documentos, **no al código fuente**. La coincidencia 1:1 de nombres del punto 3 sí obliga al código.

1. **PRIMERO — Vista Lógica (Semana 4):** Debe completarse, auditarse y cerrarse el modelo de dominio (`docs/vista-logica-clases.md`, `docs/uml/diagrama-clases.puml` + `.png` y `docs/uml/diagrama-estados.puml` + `.png`).
2. **DESPUÉS — Vista de Procesos (Semana 5):** Solo puede ejecutarse y cerrarse cuando la Vista Lógica exista y esté aprobada en el repositorio.
3. **Sincronización 1:1 Obligatoria (Semana 4 ↔ Semana 5):**
   - Cada participante `«entity»` en los Diagramas de Secuencia (`docs/uml/secuencia-*.puml`) debe tener el **mismo nombre exacto** de clase definida en `docs/uml/diagrama-clases.puml`.
   - Cada flecha/mensaje enviado a una entidad o controlador en los Diagramas de Secuencia debe existir como **operación pública (`+`) con firma coincidente** (nombre, parámetros y tipo de retorno) en `docs/uml/diagrama-clases.puml` y `docs/vista-logica-clases.md`.
   - Si al diseñar la Vista de Procesos surge una nueva operación necesaria, es obligatorio **actualizar primero la Vista Lógica** antes de cerrar la secuencia.
4. **Prohibición de Contaminación Tecnológica, Física y de UI:** En las Vistas Lógica y de Procesos está **terminantemente prohibido** mencionar frameworks o productos concretos (`NestJS`, `Express`, `React`, `Angular`, `Prisma`, `TypeORM`, `BullMQ`, `Redis`, `Supabase`, `PostgreSQL`, marcas comerciales de chat o protocolos físicos de correo), modelar tablas SQL físicas o claves foráneas (`VARCHAR`, `INT8`, `JSONB`, `id_tarea_fk`), o introducir componentes visuales UI como entidades del dominio; en Vista de Procesos, toda interacción externa se encapsula tras participantes `«boundary»` agnósticos.

*(De las skills de `docs/handoff/skills-fase-codigo.md` se instalaron tres: `supabase-postgres-best-practices`, `nestjs-best-practices` y `vercel-react-best-practices`. Son apoyo: la constitución prevalece, con las excepciones de `CLAUDE.md`. Las otras tres se descartaron. Solo el Líder instala o actualiza skills).*

---

## 6. Flujo Obligatorio de Validación PlantUML (solo si el Líder reabre una vista)

- **Skill para diagramas:** `.agents/skills/plantuml`. No se carga en sesiones de código.
- El veto a `npm`/`npx` de la fase de diseño **queda levantado** para `backend/` y `frontend/`; las dependencias nuevas siguen la regla de zona congelada (Sección 7.4).
- Antes de redactar nuevos `.puml`, consultar las guías de sintaxis en:
  - `.agents/skills/plantuml/references/class_diagrams.md`
  - `.agents/skills/plantuml/references/state_diagrams.md`
  - `.agents/skills/plantuml/references/sequence_diagrams.md`
  - `.agents/skills/plantuml/references/common_syntax_errors.md`
- **Todo archivo `.puml` nuevo debe cumplir obligatoriamente los 3 pasos siguientes antes de dar la tarea por terminada:**
  1. Verificar entorno local (Java, Graphviz y `plantuml.jar`):
     ```bash
     python .agents/skills/plantuml/scripts/check_setup.py
     ```
  2. Validar sintaxis y renderizar la imagen `.png` dentro de `docs/uml/`:
     ```bash
     python .agents/skills/plantuml/scripts/convert_puml.py <ruta/archivo.puml> --format png --output-dir docs/uml/
     ```
  3. **Inspección visual obligatoria del `.png` generado** para comprobar legibilidad, ausencia de superposiciones y cumplimiento estricto de la notación UML 2.5.1 exigida en `docs/referencias/reglas-vista-logica-y-procesos.md`.

---

## 7. Fase de Código: Flujo, Lotes y Fronteras

### 7.1 Documentos que mandan, en este orden
1. `docs/especificaciones-casos-de-uso.md` y `docs/vista-*.md`, con las aclaraciones `D-01` a `D-09` de la constitución (versión 1.2.0).
2. `.specify/memory/constitution.md` (principios obligatorios).
3. `prototipo/trazabilidad-web.html` (solo apariencia).

Si dos fuentes se contradicen, detente y consulta al Líder. No elijas por tu cuenta.

### 7.2 Stack y estructura
- Backend `NestJS 11` con dos arranques (API y worker ETL), `TypeScript 5.7`, `Node.js 22 LTS`, `PostgreSQL 16`, `Prisma 6`, `Valkey 8.0`, `BullMQ 5`. Frontend `React 19` / `Next.js 15`.
- El árbol de carpetas es el de `docs/vista-desarrollo-componentes.md` §6.1 (`backend/`, `frontend/`), en la raíz de este repositorio.
- La web se compila como **sitio estático** (`output: 'export'`, servido por Nginx): no hay componentes de servidor con datos en vivo, acciones de servidor ni rutas de API en Next.js. Los datos se piden a la API desde el navegador, así que las reglas `server-*` de la skill de React no aplican.

### 7.3 Specs y lotes
**Fase A — Base global (Carlos, Líder):** `001-monorepo-calidad`, `002-dominio-esquema-bd`, `003-contratos-puertos`, `004-acceso-privacidad` (`CU-03`, `RF-030`), `005-ui-base`. Se cierra con la etiqueta `base-v1`; antes no empieza ningún lote.

**Fase B — Tres lotes en paralelo:**

| Lote y dueño | Spec | CU | RF | RNF | Flujos |
|---|---|---|---|---|---|
| **1 — Carlos** | `010-ingesta-solo-lectura` | `CU-01` | `011` | `003`, `008`, `016` | `2a`, `2b` |
| | `011-expediente-etapas-eficiencia` | `CU-01` | `005`, `015`, `018`, `019` | `001` | `5b` |
| | `013-auditoria-causa-raiz` | `CU-06` | `010` | `001`, `007`, `012`, `013` | `2a`, `2b`, `3a`, `4a` |
| | `012-orquestacion-consolidacion` | `CU-01` | `014`, `020`, `029` | `008`, `009`, `017` | `3a`, `8a` |
| **2 — Alex** | `020-jerarquia-linea-base` | `CU-01` | `001`, `004`, `012`, `033`, `037` | — | — |
| | `021-correlacion-evidencia` | `CU-01` | `013`, `016`, `017`, `021`, `022`, `038` | — | `5a`, `6a`, `6b`, `7a`, `7b` |
| | `022-carga-semaforo` | `CU-01` | `002`, `003` | — | — |
| | `023-filtrado-tablero` | `CU-05` | `008`, `009`, `028`, `039` | `006`, `012`, `013`, `018` | `3a`, `4a`, `4b`, `4c`, `6a` |
| **3 — Luis** | `030-tablero-control` | `CU-04` | `007`, `032`, `034`, `035`, `036` | `002`, `005`, `008`, `011`, `012`, `013`, `014` | `2a`, `2b`, `2c`, `3a`, `5a` |
| | `031-emision-alertas` | `CU-02` | `006`, `023`, `024`, `025`, `031` | `004`, `010`, `015`, `016` | `1a`, `3a`, `4a`, `5a` |
| | `032-gestion-alertas` | `CU-07` | `026`, `027` | `004`, `007`, `011`, `012`, `013` | ficha §4.1 |
| | `033-reporte-trimestral` | `CU-08` | `040` | `001`, `002`, `012`, `013` | ficha §4.1 |

- **Las filas están en orden de ejecución.** El Lote 1 hace `010`, `011` y `013` **antes** que `012`, para no quedar bloqueado por `020`–`022` de Alex.
- **Privacidad en `012`:** pasa por la compuerta de `004` todo texto libre, incluidos `referenciaGlpi` y los textos de estado; descarta los enlaces que la compuerta altere y programa la depuración del histórico.
- **Dependencias entre lotes:** `012` necesita `020`, `021` y `022`; `023` necesita el ensamblador de métricas de `030`; `031` se prueba con eventos simulados hasta que cierre `012`. Todo lo demás avanza con los mocks y la semilla de `base-v1`.
- **Reparto vigente:** `CU-05` es de Alex. Reemplaza en ese punto a `docs/vista-desarrollo-componentes.md` §6.2.

### 7.4 Fronteras de archivos
- **Lote 1:** `backend/src/dominios/trazabilidad-metricas/`, `backend/src/utilitarios/{integracion-externa,auditoria}/`, `frontend/src/auditoria/`.
- **Lote 2:** `backend/src/dominios/{planificacion-poa,ejecucion-tecnica}/`, `backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/`, `backend/src/utilitarios/validaciones/`, `frontend/src/filtros/`.
- **Lote 3:** el resto de `backend/src/dominios/alertas-gobierno-pmo/`, `backend/src/utilitarios/{notificaciones,reportes}/`, `frontend/src/{tablero,alertas-reportes}/`.
- **Cada lote** también es dueño de sus carpetas `specs/NNN-*` y de sus propias pruebas.
- **Zona congelada (solo el Líder, con PR `base/*`):** esquema y migraciones, contratos OpenAPI y eventos, `UsuarioGestion`, `backend/src/utilitarios/{persistencia,seguridad}/`, `backend/src/plataformas/`, módulo raíz, dependencias y lockfile, UI base, CI, constitución, `AGENTS.md` y `CLAUDE.md`.
- La «UI base» es `frontend/src/ui/` y sus pruebas, `frontend/e2e/base/`. Los archivos que cada lote reemplaza, ya colocados en la vista, están en `specs/005-ui-base/contracts/ui-base.md`. El único import entre áreas es `tablero` → `filtros/use-tablero-filtrado`.
- `frontend/src/acceso/` también es zona congelada. `UsuarioGestion` ya está implementado: `030` (con `023`) y `032` le entregan sus puertos (`IConsultaTableroUsuario`, `IGestionAlertasUsuario`) desde sus carpetas, sin editarlo.
- **Contratos compartidos (también zona congelada, con sus pruebas):** `backend/src/utilitarios/contratos/`, `backend/openapi/`, `backend/scripts/` y `frontend/src/{contratos,textos}/`. Aunque estén dentro de una carpeta de lote: `utilitarios/integracion-externa/contratos/`, `utilitarios/notificaciones/eventos/`, `utilitarios/notificaciones/pasarela.puerto.ts`, `utilitarios/reportes/generador.puerto.ts` y `utilitarios/reportes/archivo.ts`. Los simuladores y sustitutos sí son del lote.
- Si tu spec necesita un cambio en la zona congelada o en otro lote, pídelo a su dueño. No lo edites.
- Las pruebas repiten la ruta del código: `backend/test/unit/dominios/…`, `backend/test/unit/utilitarios/…` y `frontend/e2e/<área>/`. Así el dueño de una carpeta también lo es de sus pruebas.
- Todo archivo de `UsuarioGestion` empieza por `usuario-gestion`, porque es zona congelada dentro de una carpeta del Lote 3.
- Cada área web pone sus textos en su `textos.ts`; no se editan `frontend/src/app/` ni `frontend/src/textos/catalogo.ts`.
- El control `fronteras` aplica `.github/controles/mapa-fronteras.json`: si cambian estas fronteras, se cambian allí y aquí en el mismo PR.

### 7.5 Flujo de cada spec
1. Parte de `main` actualizado y crea la rama con el nombre del spec, por ejemplo `020-jerarquia-linea-base`. Única excepción: la dependencia del mismo lote pendiente de fusión (§7.8).
2. **Sesión de diseño:** `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze`. Commit al aprobarse.
3. `/clear`.
4. **Sesión de código:** `/speckit-implement` → pruebas → `/speckit-converge` → `npm run verificar` en verde → PR.
5. `/clear` antes del siguiente spec.

**Numeración reservada:** en `/speckit-specify` indica siempre la carpeta, por ejemplo `SPECIFY_FEATURE_DIRECTORY=specs/020-jerarquia-linea-base`. La numeración automática repetiría números entre ramas. No ejecutes `specify init`: Spec Kit ya viene en el repositorio.

### 7.6 Qué leer en cada sesión (cuidar el contexto)
- Siempre: la constitución y los archivos de tu spec.
- De `docs/especificaciones-casos-de-uso.md`: solo tu bloque `### CU-NN` (o la ficha de §4.1).
- De `docs/vista-logica-clases.md`: solo las clases de tu spec en §4. De `docs/vista-procesos-ecb-secuencia.md`: la tabla ECB de tu CU en §2 y sus filas en §3.
- Del prototipo: busca por identificador (`drawer-audit`, `drawer-alerts`, `modal-report`, `filter-popover`, `view-resumen`, `view-equipo`, `view-modulos`) y lee solo ese bloque.
- No leas `docs/entregables/`, `docs/plantillas/`, `docs/referencias/` ni `.agents/skills/plantuml/`.

### 7.7 Lista de cierre de un spec
- [ ] Matriz completa: cada RF, RNF, paso y flujo asignado tiene requisito y prueba.
- [ ] Clases, operaciones y retornos idénticos a `vista-logica` §4 y `vista-procesos` §3, salvo lo que registran `D-03` a `D-09`.
- [ ] Límites y flujos alternos probados; tiempos del Principio VIII medidos si aplican.
- [ ] `dependency-cruiser` con 0 violaciones y ninguna carpeta ajena modificada.
- [ ] Si hay interfaz: capturas en los 3 tamaños comparadas con el prototipo y textos sin códigos técnicos.
- [ ] `/speckit-analyze` sin hallazgos críticos y revisión cruzada: Carlos revisa a Alex, Alex revisa a Luis, Luis revisa a Carlos.

### 7.8 Identidad y dependencias entre lotes (obligatorio para cualquier IA)

#### Equipo y autodetección de identidad

| Integrante | Usuario de GitHub | Rol | Lote y specs |
|---|---|---|---|
| Carlos | `CarlosValladares215` | Líder. Único autorizado para fusionar a `main`, etiquetar y abrir PRs `base/*` | Lote 1: `010` a `013`, además de la base |
| Alex | `alexdgutierrezcordova-nila` | Desarrollo | Lote 2: `020` a `023` |
| Luis | `luiscarrion75` | Desarrollo | Lote 3: `030` a `033` |

Al iniciar una sesión, y antes de empezar cualquier tarea, identifica quién opera con `gh api user --jq .login`; si falla, con `git config user.name` y `git config user.email`. Si coincide con la tabla, confirma sin preguntar: *«Eres [Nombre] (Lote X); te corresponden [specs] y tus carpetas permitidas son [...]»*, con las carpetas de §7.4, y limítate estrictamente a ese lote. Si no puedes identificarlo, pregunta **una sola vez** si es Carlos, Alex o Luis.

#### Señal oficial de spec terminado

Un spec está listo para que otro lote lo use solo cuando se cumple **todo** esto: su rama está subida, sus 9 controles de CI están en verde, todas las tareas de `specs/NNN-*/tasks.md` están cerradas y su PR ha sido **fusionado en `main`** por el Líder. La tarea de revisión cruzada se cierra con la fusión: no cuenta como pendiente.

Cuando tu rama esté terminada y los 9 controles pasen, deja el PR contra `main` con el prefijo `[LISTO]` en el título (con `gh pr create`, o `gh pr edit --title` si ya existe) y avisa: *«Tu rama [NNN] ya está terminada y con PR listo; avísale al Líder para que la pase a main»*. No lo fusiones si no eres el Líder.

#### Verificar las dependencias en GitHub antes de diseñar o implementar

Antes de iniciar un spec que dependa de otro, del mismo lote o de otro (§7.3; por ejemplo, `023` depende de `030`, y la integración real de `031` depende de `012`), ejecuta `git fetch origin` y comprueba el estado de la dependencia en `origin/main`, y en las ramas remotas y los PRs con `gh` si está disponible:

- **Ya está en `origin/main`:** ejecuta `git merge origin/main` en tu rama y continúa.
- **Está terminada en una rama o PR (abierto o `[LISTO]`), pero no en `origin/main`:** salvo la excepción de abajo, detente y di literalmente: *«La parte de [Nombre] ([spec NNN]) ya está subida pero falta pasarla a main; avísale al Líder»*.
- **No hay rama terminada ni está en `origin/main`:** detente y di literalmente: *«Necesito que [Nombre] termine su parte ([spec NNN]), avísale al grupo»*.

**Excepción, solo dentro del mismo lote:** si la dependencia es de **tu propio lote** y su PR está abierto con `[LISTO]` y los 9 controles en verde, pero aún sin fusionar, puedes abrir la rama siguiente de tu lote partiendo de esa rama terminada (`git switch -c <rama-nueva> <rama-terminada>`). Si la rama terminada cambia, tráela con `git merge`; los PRs se fusionan en el orden de la cadena. Una dependencia de **otro lote** (como `023` con `030`, o `012` con `020` a `022`) exige siempre que esté en `origin/main`.

El trabajo que §7.3 permite hacer con simulados (como `031` hasta que cierre `012`) no se detiene: la regla aplica a lo que necesita la parte real.

#### Ritual de toda sesión (Claude Code, Cursor, Copilot u otra)

1. Antes de tocar código lee `CLAUDE.md`, `AGENTS.md`, `.specify/memory/constitution.md` y `specs/005-ui-base/contracts/ui-base.md`.
2. Respeta estrictamente las carpetas de tu lote (§7.4).
3. Separa siempre el diseño (`specify → clarify → plan → tasks → analyze → commit`) de la implementación (`implement → converge → npm run verificar → PR`) con un `/clear` obligatorio antes de `implement`; en otras herramientas, una conversación nueva. Los pasos de Spec Kit están en `.claude/skills/speckit-*/SKILL.md`.
