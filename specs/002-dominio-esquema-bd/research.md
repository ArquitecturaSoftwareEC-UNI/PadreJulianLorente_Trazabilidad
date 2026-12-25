# Research: Dominio común y esquema de datos

Cada entrada: decisión, motivo y alternativas. Las marcadas **(Líder)** se decidieron en `/speckit-clarify`; las
marcadas **(aprobada)** son propuestas de este plan que el Líder aprobó el 2026-12-25.

## R-01. Grano del expediente y llave natural (Líder, D-06)

- **Decisión**: un expediente por `TareaIssue`; el trabajo sin tarea tiene uno por ticket GLPI o por rama. La llave
  natural es el ancla estable: `tarea:<#ID>`, `glpi:<código normalizado>` o `rama:<nombre>`. POA, Spec, ticket y commit
  de `RNF-009` se deduplican con la llave propia de su tabla y se alcanzan por relaciones.
- **Motivo**: cumple `TareaIssue 1 — 1 ExpedienteTrazabilidad` y la llave no cambia al llegar un commit o mover la tarea.
- **Descartado**: llave con los 5 componentes (cada commit crearía otro expediente).

## R-02. Hitos de etapa (Líder, D-07)

- **Decisión**: un `HitoEtapa` por visita; `1..5` son etapas distintas. Un solo hito abierto por expediente.
- **Descartado**: uno por etapa, que pierde la cronología de `CU-06`.

## R-03. `consolidarPorModulo()` y las capas (Líder, D-05)

- **Decisión**: `planificacion-poa` declara `ExpedienteConsolidable`; la operación lo devuelve y
  `ExpedienteTrazabilidad` lo implementa. El mismo recurso (`EvidenciaCodigo`, `IncidenteReferenciado`) permite que
  `TareaIssue` use evidencia e incidentes sin importar `ejecucion-tecnica`.
- **Descartado**: retorno genérico (no verificable) y excepción en la regla de capas.

## R-04. Operaciones de repositorio

- **Decisión**: contratos técnicos genéricos (`buscar`, `listar`, `guardar`, `insertar`, transacción) y el `filtrar` de R-14.
- **Motivo**: `vista-procesos` §3 (leído con permiso, solo lo referente a repositorios) no define ninguna operación de
  repositorio; `vista-desarrollo` §3 pide un «adaptador genérico de repositorios, transacciones atómicas».
- **Consecuencia**: las consultas específicas (tablero, filtros) las pedirá cada lote al Líder, porque
  `utilitarios/persistencia` es zona congelada.

## R-05. Operaciones con entrada o salida (aprobada)

- **Decisión**: las que persisten o llaman fuera devuelven `Promise<T>` del tipo del diccionario: `sellarRastroInmutable`,
  las 3 de `DespachoNotificacion`, las 3 de `UsuarioGestion` y las 2 de `ReporteTrimestral`. Las demás son síncronas sobre
  datos ya cargados.
- **Motivo**: en TypeScript no se puede enviar ni guardar de forma síncrona; fijarlo ahora evita cambiar firmas después.

## R-06. ORM y versiones (dependencias nuevas, aprobadas)

- **Decisión**: `prisma` 6.19.3 (desarrollo) y `@prisma/client` 6.19.3 (ejecución), en `backend/`. Ninguna otra.
- **Motivo**: stack aprobado (Prisma 6). `save-exact` fija la versión.

## R-07. Identificadores

- **Decisión**: clave primaria `uuid` v7 generada por Prisma (`@default(uuid(7)) @db.Uuid`); la identidad de negocio son
  restricciones únicas aparte.
- **Motivo**: ordenada en el tiempo (skill `schema-primary-keys`) y sin `BigInt` en JavaScript.
- **Descartado**: `bigserial` (`BigInt` no se serializa a JSON) y código de negocio como clave (cambia en origen).

## R-08. Enumeraciones en la base

- **Decisión**: columna `text` con `CHECK` y los valores exactos del diccionario (skill `schema-data-types`).
- **Motivo**: hay valores que empiezan por número (`1_Analisis`), que un `enum` de Prisma solo admite con alias y doble
  conversión. Una prueba compara cada `CHECK` con la enumeración del dominio.
- **Descartado**: tipos `enum` con `@map`.

## R-09. Solo inserción y depuración (aprobada)

- **Decisión**: dos roles sin acceso directo creados en la migración. `trazabilidad_app`: `SELECT`, `INSERT`, `UPDATE`;
  en historial solo `SELECT`, `INSERT`; nunca `DELETE`. `trazabilidad_depuracion`: `SELECT` y `DELETE` solo sobre las
  tablas raíz (las cascadas se ejecutan como su propietario). Un disparador rechaza todo `UPDATE` en historial y todo
  `DELETE` anterior al plazo de retención, sea quien sea. La función `depurar_retencion()` no admite parámetros.
- **Motivo**: privilegio mínimo (skill `security-privileges`); la retención no depende de quién borre ni de una fecha que
  se le pase. Sin RLS ni `pg_cron`.
- **Descartado**: función con la fecha como parámetro y permiso de borrado en todas las tablas (permitía borrar dentro
  del plazo); particionar por fecha (skill `schema-partitioning` lo recomienda desde 100 M de filas; aquí hay miles).
- **Consecuencia**: la aplicación deja de conectarse como superusuario. Nuevas variables `URL_BASE_DATOS_MIGRACION` y
  `CLAVE_BASE_DATOS_APLICACION`; cada quien actualiza su `.env`.

## R-10. Atomicidad e idempotencia

- **Decisión**: `IRepositorioConsolidado.enTransaccion` sobre transacción interactiva (límite 60 s; el predeterminado de
  5 s no alcanza para 5.000 registros); `guardar` es un *upsert* por llave natural. Cualquier violación de unicidad o
  `CHECK` sale como `ErrorConflictoConsolidacion` y revierte todo.
- **Pendiente para `012`**: medir y, si hace falta, insertar por bloques (skill `data-batch-inserts`).

## R-11. Índices parciales y deriva de Prisma

- **Decisión**: índices parciales, `CHECK`, disparadores, roles y la función se escriben a mano en el SQL de la migración.
  Una prueba exige que `prisma migrate diff` entre migraciones y esquema salga vacío.
- **Riesgo**: si Prisma 6 intentara borrar un índice parcial, esa prueba lo detecta antes de integrar.

## R-12. Generación del cliente, imágenes y CI

- **Decisión**: `prisma generate` en `pretipos`, `prepruebas`, `preintegracion` y `precompilar`. El `Dockerfile` instala
  `openssl` y copia `node_modules/.prisma` de la etapa de compilación. Un trabajo nuevo `base-de-datos` en CI con un
  PostgreSQL 16 de servicio; `npm run verificar` sigue sin requerir contenedores.
- **Conexión perezosa**: no se llama a `$connect` al arrancar, para que los procesos de `001` sigan arrancando sin base.

## R-13. Semilla

- **Decisión**: código en `plataformas/postgres/semilla/`, que escribe con el cliente generado (una plataforma no puede
  importar dominios ni utilitarios). Códigos y fecha de referencia fijos (2026-12-18), repetible, se niega a correr con
  `ENTORNO=produccion`. `--volumen 5000` añade los registros de medición.

## R-14. Filtro por fechas y por los 4 criterios (aprobada)

- **Decisión**: rangos sobre campos de fecha en `listar` y un `filtrar` propio de expedientes (desarrollador, módulo,
  etapa y periodo). Un periodo abarca un hito si estuvo abierto dentro de él.
- **Motivo**: `utilitarios/persistencia` es zona congelada; sin esto `023` y `030` dependerían de un PR `base/*`.

## R-15. Trabajo sin tarea que recibe una (aprobada)

- **Decisión**: el expediente huérfano queda con `reemplazado_por_id`; no se borra.
- **Motivo**: la aplicación no tiene permiso de borrado y el expediente vacío se vería como «sin trazabilidad».

## R-16. Datos incompletos o repetidos (aprobada, D-08)

- **Decisión**: varios tickets por tarea, ticket sin responsable y commit sin tipo se admiten.
- **Motivo**: con la multiplicidad del diccionario, un solo registro abortaría todos los ciclos. Un commit sin tipo no
  respalda avance y un ticket sin responsable no suma carga a nadie.

## Riesgos que no se resuelven aquí

| Riesgo | Efecto | Quién decide |
|---|---|---|
| Trabajo sin tarea cuyo módulo no se puede identificar (`RN-01`) | No se puede guardar su expediente | `021` |
| Último snapshot válido y marca por fuente (`RNF-008`) | No es una de las 16 entidades; necesitará tabla | `010` (Líder) |
| Dependencias entre tareas (`RF-012`) | El diccionario no tiene atributo; no se guardan | Líder |
