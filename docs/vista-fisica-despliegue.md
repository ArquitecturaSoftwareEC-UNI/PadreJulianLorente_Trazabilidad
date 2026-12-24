# Vista Física (Despliegue) — Topología de Producción, Artefactos, SPOF e Infraestructura

**Proyecto:** Sistema de Trazabilidad TI — Reto 2 (COAC Padre Julián Lorente)  
**Marco Normativo:** Modelo Arquitectónico `4+1` de Kruchten (ISO/IEC/IEEE 42010) · UML 2.5.1 · ISO/IEC 25010:2023 · LOPDP Ecuador (2021)  
**Equipo de Arquitectura y Desarrollo:** Carlos Valladares *(Líder Técnico)* · Alex Gutiérrez · Luis Carrión  

**Artefactos UML de Despliegue Asociados:**
- **Manifestación de Componentes en Artefactos (`«manifest»`):** [diagrama-artefactos-manifest.puml](uml/diagrama-artefactos-manifest.puml) · [diagrama-artefactos-manifest.png](uml/diagrama-artefactos-manifest.png)
- **Topología de Producción (Seguridad Reforzada · Sin VPN con ZTNA + MFA · 3 Subredes + Vault + SIEM · Mitigación SPOF):** [diagrama-despliegue-produccion.puml](uml/diagrama-despliegue-produccion.puml) · [diagrama-despliegue-produccion.png](uml/diagrama-despliegue-produccion.png)
- **Topología Simplificada de Desarrollo Local (Docker Compose):** [diagrama-despliegue-desarrollo.puml](uml/diagrama-despliegue-desarrollo.puml) · [diagrama-despliegue-desarrollo.png](uml/diagrama-despliegue-desarrollo.png)

**Convergencia Completa del Modelo 4+1:**
- **Vista de Escenarios (+1):** [especificaciones-casos-de-uso.md](especificaciones-casos-de-uso.md) · [casos-de-uso.puml](uml/casos-de-uso.puml) (`CU-01`..`CU-08`, `40 RF`, `18 RNF`)
- **Vista Lógica:** [vista-logica-clases.md](vista-logica-clases.md) · [diagrama-clases.puml](uml/diagrama-clases.puml) · [diagrama-estados.puml](uml/diagrama-estados.puml) (`16 entidades`, `40 operaciones`)
- **Vista de Procesos:** [vista-procesos-ecb-secuencia.md](vista-procesos-ecb-secuencia.md) · 6 diagramas de secuencia (`3 procesos`, `0` violaciones ECB)
- **Vista de Desarrollo:** [vista-desarrollo-componentes.md](vista-desarrollo-componentes.md) · [diagrama-paquetes-desarrollo.puml](uml/diagrama-paquetes-desarrollo.puml) · [diagrama-componentes-desarrollo.puml](uml/diagrama-componentes-desarrollo.puml)

---

## 1. Propósito, Interesados y Convergencia del Modelo 4+1

La **Vista Física (Vista de Despliegue)** cierra el Modelo `4+1` de Kruchten mapeando los artefactos instalables de software hacia los nodos físicos/virtuales de procesamiento, entornos de ejecución, zonas de red y protocolos de comunicación, asegurando flexibilidad entre entornos sin alterar el código fuente.

### Interesados y Atributos de Calidad Atendidos
- **Interesados (ISO/IEC/IEEE 42010):** Administradores de Sistemas (SysAdmins TI de la COAC), Operaciones / DevOps / SRE, Oficial de Seguridad de la Información y Cumplimiento (`LOPDP 2021`) y Jefatura de TI / FinOps.
- **Atributos de Calidad Prioritarios:** Disponibilidad (redundancia de nodos y réplicas activas), Fiabilidad y Tolerancia a Fallos (eliminación de Puntos Únicos de Falla — SPOF), Rendimiento (`<= 2 s` p95 en carga inicial, `<= 400 ms` p95 en filtros, `< 1 s` en push incremental), Escalabilidad horizontal (*stateless*), Seguridad en Profundidad (acceso remoto sin VPN vía `ZTNA + WAF + MFA`, cifrado extremo a extremo `TLS 1.3 / mTLS` interno, 3 subredes segmentadas con firewalls, `Vault/KMS`, `SIEM` inmutable y cumplimiento `LOPDP 2021`) y Costo (aprovechamiento del centro de datos institucional de la COAC).

### Convergencia Directa desde las Cuatro Vistas Previas
| Vista de Origen | Aporte Arquitectónico a la Vista Física | Materialización en la Topología de Producción |
|---|---|---|
| **Vista de Procesos** | Define **3 procesos independientes** (Orquestador ETL `CU-01`, Motor de Alertas `CU-02` y Servicio Consultivo `CU-04`..`CU-06`) y las comunicaciones asíncronas (`->>`). | Separa físicamente `Servidor de Aplicaciones Web (2 instancias)` del `Servidor Worker ETL y Alertas`, comunicados mediante `Valkey 8.0` para que la ingesta de 5 min nunca afecte al tablero. |
| **Vista de Desarrollo** | Entrega los **4 Dominios**, **7 Utilitarios** y **6 Niveles de Plataformas** (`NestJS 11`, `PostgreSQL 16`, `Valkey 8.0`, `Nginx 1.26`, `React 19`, `Docker 27`). | Los módulos de código se empaquetan en **5 artefactos físicos (`«artifact»`)** + **especificaciones (`«deployment spec»`)**; las plataformas se convierten en los nodos `«executionEnvironment»`. |
| **Vista Lógica** | Aporta las **16 entidades del dominio** y sus restricciones (`0 %` duplicados, `LOPDP 100 %`, retención `12–24 meses`). | Las entidades corren compiladas dentro de `trazabilidad-api` y `trazabilidad-etl-worker`; su estructura relacional e índices se materializan en el artefacto `esquema-trazabilidad`. |
| **Vista de Escenarios (+1)** | Aporta los casos significativos (`CU-01`, `CU-02`, `CU-04`..`CU-06`) y sus flujos alternos/excepciones (`2a`, `3a`, `4a`, `5a`, `8a`). | Sirve como base directa para las **5 Pruebas de Estrés Arquitectónicas** (caída de nodo web, caída de Redmine/GitLab, fallo de mensajería, escaneo externo y SPOF de base de datos). |

---

## 2. Cadena de Trazabilidad en 5 Eslabones y Matriz de Artefactos (`«manifest»`)

Bajo el estándar **OMG UML 2.5.1**, los componentes lógicos no se instalan directamente en el hardware: primero se materializan mediante **`«manifest»`** en artefactos físicos concretos (`«artifact»`), y son dichos artefactos (junto con su **`«deployment spec»`**) los que se alojan mediante **`«deploy»`** dentro del **`«executionEnvironment»`** de cada nodo **`«device»`**:

$$\text{Clase (Vista Lógica)} \longrightarrow \text{Paquete (Desarrollo)} \longrightarrow \text{Componente (Interfaces)} \xleftarrow{\text{«manifest»}} \text{Artefacto} \xrightarrow{\text{«deploy»}} \text{Nodo Físico}$$

### Matriz de Artefactos Físicos y Cobertura Total de Componentes (`0` huérfanos)
| Artefacto Físico | Estereotipo UML 2.5.1 | Naturaleza Técnica | Componentes que Manifiesta (`«manifest»`) | Entorno y Nodo Destino (`«deploy»`) |
|---|---|---|---|---|
| **`trazabilidad-web`** | `«artifact»` | Bundle web estático HTML5/CSS3/JS (`React 19` / `Next.js 15`) | `WebAppTableroUnico` (`CU-03`..`CU-08`) | `Navegador Web Estándar` dentro de `Estación / Dispositivo Directivo` |
| **`trazabilidad-api`** | `«artifact»` | Imagen OCI / ejecutable backend consultivo (`NestJS 11` / `Node.js 22 LTS`, *stateless*) | `ModuloPlanificacionPOA`, `ModuloEjecucionTecnica`, `ModuloTrazabilidadYMetricas`, `ModuloAlertasYGobiernoPMO`, `CapaPersistenciaYAuditoria`, `ComponenteSeguridadYLOPDP`, `MotorExportacionEjecutiva`, `BusEventosYPushIncremental` | `Docker Engine 27 / Node.js 22 LTS` en `Servidor de Aplicaciones Web (2 instancias)` |
| **`trazabilidad-etl-worker`** | `«artifact»` | Imagen OCI / ejecutable desacoplado de ingesta periódica y despacho de alertas (`NestJS 11` + `BullMQ 5`) | `AdaptadoresIngestaETL` (`CU-01`), `AdaptadoresNotificacionTLS` (`CU-02`), `ComponenteSeguridadYLOPDP`, `CapaPersistenciaYAuditoria` y los 4 módulos de dominio para correlación y fórmulas | `Docker Engine 27 / Node.js 22 LTS` en `Servidor Worker ETL y Alertas` |
| **`config-produccion`** *(y `config-dev` en local)* | `«deployment spec»` | Configuración externalizada **sin secretos en disco** (pool BD, timeout `10 s`, 3 reintentos, CRON `5 min`, límites operativos) | Parametriza en ejecución a `trazabilidad-api` y `trazabilidad-etl-worker` sin recompilar código entre entornos | Anidado junto a `trazabilidad-api` y `trazabilidad-etl-worker` |
| **`secretos-cifrados`** | `«deployment spec»` | Bóveda cifrada con tokens de solo lectura (`Redmine`, `GLPI`, `GitLab`, `SonarQube`), credenciales BD por rol, secretos OIDC y certificados `mTLS` con rotación automática | Inyecta credenciales en memoria vía `HTTPS mTLS (:8200)` sin almacenar secretos estáticos en archivos `.env` | `Vault / KMS Institucional` en `Gestor de Secretos / Vault` |
| **`config-proxy-tls13`** | `«deployment spec»` | Reglas de enrutamiento inverso, `WAF`, `ZTNA`, `Rate Limit`, filtrado `Geo-IP`, certificados `HTTPS TLS 1.3` externos y certificados `mTLS` internos | Parametriza el proxy inverso perimetral rechazando tráfico en texto plano (`RNF-013`) y re-cifrando hacia la subred de aplicación | `Nginx 1.26 LTS + WAF + Gateway ZTNA` en `Servidor Web / Proxy Inverso` |
| **`esquema-trazabilidad`** | `«artifact»` | Scripts SQL DDL, migraciones `Prisma 6`, llaves compuestas idempotentes (`RNF-009`), índices multidimensionales (`RNF-018`), roles de menor privilegio y tablas *append-only* (`12–24 meses`) | `ModeloDatosConsolidado` (`16` entidades de la Vista Lógica) | `RDBMS PostgreSQL 16` en `Servidor de Base de Datos Primario` (+ replicación a `Réplica Hot Standby` con backups `PITR WORM`) |
| **`colas-bullmq-snapshot`** | `«artifact»` | Definición de colas asíncronas, ACL por servicio, estructura de caché de lectura y almacén de último snapshot válido por fuente (`RNF-008`) | `BusEventosYPushIncremental` | `Valkey 8.0` en `Servidor de Colas y Caché` |
| **`bitacora-seguridad-inmutable`** | `«artifact»` | Flujo centralizado e inmutable de eventos de seguridad (`WAF`, `IDS/IPS`, intentos `CU-03`, auditoría BD y contenedores) | Observabilidad SOC y cumplimiento de trazabilidad forense `LOPDP 2021` | `Colector SIEM / Syslog TLS` en `Servidor SIEM y Logs Inmutables` |

![Manifestación de Componentes en Artefactos UML 2.5.1](uml/diagrama-artefactos-manifest.png)

---

## 3. Diagramas de Despliegue por Entorno (Producción y Desarrollo Local)

### 3.1 Entorno de Producción (Acceso Remoto sin VPN · ZTNA + MFA · Defensa en Profundidad en 3 Subredes · Mitigación de SPOF)
La topología productiva mantiene el portal web **accesible de forma remota sin requerir cliente VPN** (para que la PMO y Jefatura puedan consultar desde casa, móvil u oficina), pero sustituye la exposición directa por un esquema de **Defensa en Profundidad** con **Zero Trust (`ZTNA`) + `MFA` obligatorio**, cifrado interno `mTLS`, segmentación estricta mediante firewalls en **3 subredes internas**, bóveda de secretos (`Vault/KMS`) y auditoría inmutable (`SIEM`):
1. **Zona 1 — Internet Público / Acceso Remoto sin VPN (Casa · Móvil · Oficina):** `Estación / Dispositivo Directivo` del `Jefe de Desarrollo / PMO` (hasta 25 sesiones concurrentes) ejecutando `trazabilidad-web` en navegador estándar (`1920x1080`, `768x1024`, `360x640 px`) y conectándose mediante **`HTTPS TLS 1.3 (:443)`** (`RNF-013`) sin VPN tradicional, validado en el borde por **Gateway ZTNA + WAF + Anti-DDoS + Geo-IP** y autenticado mediante **`CU-03` (`OIDC/LDAPS` + `MFA` obligatorio)**.
2. **Zona 2 — Infraestructura COAC (Firewall Perimetral + Firewall Interno ACL en 3 Subredes Segmentadas):**
   - **Subred 2A — Borde DMZ Público (único punto expuesto a Internet · Solo `:443`):** `Servidor Web / Proxy Inverso` en **Par HA Activo-Pasivo (VIP Pública)** con `Nginx 1.26 LTS + WAF + Gateway ZTNA`, `Anti-DDoS`, `IDS/IPS`, `Rate Limiting` y filtrado `Geo-IP`. Termina `TLS 1.3` externo y **re-cifra el tráfico hacia la subred de aplicación mediante `HTTPS TLS 1.3 / mTLS (:8443)`** (cero tráfico en texto plano al cruzar la DMZ).
   - **Subred 2B — Aplicación, ETL y Secretos (Firewall Interno ACL · Contenedores *Non-Root* · *Egress* Restringido):**
     - `Servidor de Aplicaciones Web (2 instancias activas, stateless)` con `trazabilidad-api` en contenedores *non-root*, filesystem de solo lectura e imágenes OCI firmadas/escaneadas, garantizando `<= 2 s` p95 (`RNF-014`) y `<= 400 ms` p95 en filtros (`RNF-018`). Sin salida (*egress*) hacia las plataformas origen TI.
     - `Servidor Worker ETL y Alertas (Activo-Pasivo)` con `trazabilidad-etl-worker` en contenedores *non-root*, aislando el ciclo cada 5 minutos (`CU-01`) y el despacho externo (`CU-02`); es el **único nodo con regla de salida (*egress*) autorizada** hacia `Redmine`, `GLPI`, `GitLab`, `SonarQube`, Mensajería y Correo.
     - `Gestor de Secretos / Vault (KMS Interno)` que inyecta tokens de solo lectura, credenciales de BD, secretos OIDC y certificados `mTLS` en memoria vía `HTTPS mTLS (:8200)` con rotación automática (**`0` secretos estáticos en disco**).
   - **Subred 2C — Datos y Auditoría (Firewall Interno Estricto · `0` Acceso desde DMZ · LOPDP 2021):**
     - `Servidor de Colas y Caché` (`Valkey 8.0` con ACL por servicio y autenticación `RESP/TLS :6379`) soportando colas `BullMQ`, snapshots de contingencia (`RNF-008`) y canal push incremental `< 1 s` (`RF-034`).
     - `Servidor de Base de Datos Primario` (`PostgreSQL 16` con cifrado en reposo `AES-256`, **roles separados de menor privilegio** entre API y Worker ETL, y permisos `append-only` sin `UPDATE/DELETE` en tablas de auditoría `RNF-001`), replicado en tiempo real hacia `Servidor de Base de Datos Réplica (Hot Standby)` con respaldos **`PITR` cifrados e inmutables (`WORM` / anti-ransomware)**.
     - `Servidor SIEM y Logs Inmutables` que recibe por `Syslog TLS (:6514)` los eventos del `WAF/IDS-IPS`, accesos `CU-03` y auditoría de `PostgreSQL` fuera de los servidores de aplicación.
3. **Zona 3 — Servicios Institucionales y Plataformas Externas:** `Plataformas Origen TI` (`Redmine`, `GLPI`, `GitLab`, `SonarQube`) accedidas exclusivamente desde el Worker ETL en **solo lectura (`RNF-003`)**, `Directorio de Identidad COAC (IdP + MFA)` para `CU-03`, y canales salientes `Canal de Mensajería Corporativo` y `Servicio de Correo Corporativo` sobre `TLS >= 1.2` (`RNF-015`).

![Diagrama de Despliegue en Producción UML 2.5.1](uml/diagrama-despliegue-produccion.png)

### 3.2 Entorno Simplificado de Desarrollo Local (Flexibilidad de Asignación)
Para demostrar que el mapeo físico es flexible sin modificar código fuente, los **mismos artefactos** (`trazabilidad-web`, `trazabilidad-api`, `trazabilidad-etl-worker`, `colas-bullmq-snapshot` y `esquema-trazabilidad`) se despliegan en un único `«device»` `Estación del Desarrollador` mediante `Docker Compose` sustituyendo únicamente `config-produccion` por **`config-dev`**:

![Diagrama de Despliegue en Desarrollo Local UML 2.5.1](uml/diagrama-despliegue-desarrollo.png)

---

## 4. Tabla Formal de Nodos y Especificación de Hardware Base (Producción)

| Nodo Físico (`«device»`) | Entorno Anidado (`«executionEnvironment»`) | Artefactos Alojados (`«deploy»`) | Multiplicidad / Zona | Protocolos y Puertos | Hardware Base Recomendado y SO |
|---|---|---|---|---|---|
| **Estación / Dispositivo Directivo** | Navegador Web estándar (Chrome, Edge, Firefox) | `trazabilidad-web` | `1..25` sesiones simultáneas (Zona 1 — Internet sin VPN · ZTNA + MFA) | Salida: `HTTPS TLS 1.3` (`:443`) | PC personal/institucional, tableta o móvil desde casa u oficina (`1920x1080`, `768x1024`, `360x640 px`, mín. 4 GB RAM). |
| **Servidor Web / Proxy Inverso** | `Nginx 1.26 LTS + WAF + Gateway ZTNA` | `config-proxy-tls13` | `2` nodos HA Activo-Pasivo con VIP Pública (Subred 2A — DMZ) | Entrada pública: `HTTPS TLS 1.3` (`:443`) · Salida interna: `HTTPS TLS 1.3 / mTLS` (`:8443`), `Syslog TLS` (`:6514`) | `2 vCPU`, `4 GB RAM`, `40 GB SSD`, `Ubuntu Server 24.04 LTS` + Firewall Perimetral / `Anti-DDoS` / `IDS-IPS` / `Geo-IP` (solo `:443` expuesto). |
| **Servidor de Aplicaciones Web** | `Docker Engine 27` / `Node.js 22 LTS` (*Non-Root*, FS solo lectura) | `trazabilidad-api` + `config-produccion` | `2` instancias activas *stateless* (Subred 2B — Aplicación) | Entrada: `HTTPS mTLS` (`:8443`) · Salida: `TCP/TLS` (`:5432` rol lectura + `CU-07`), `RESP/TLS` (`:6379`), `HTTPS mTLS` (`:8200`), `OIDC/LDAPS` (`:443/:636`), `Syslog TLS` (`:6514`) | `4 vCPU`, `8 GB RAM`, `60 GB SSD` por instancia, `Ubuntu 24.04 LTS`. Sin *egress* hacia Zona 3 (salvo IdP). |
| **Servidor Worker ETL y Alertas** | `Docker Engine 27` / `Node.js 22 LTS` (*Non-Root*, FS solo lectura) | `trazabilidad-etl-worker` + `config-produccion` | `1` activo + `1` standby (Subred 2B — Aplicación/ETL) | Salida: `HTTPS mTLS` (`:8200`), `HTTPS Solo Lectura` (`:443` *egress* exclusivo), `TCP/TLS` (`:5432` rol ETL *append-only*), `RESP/TLS` (`:6379`), `HTTPS TLS ≥ 1.2` (`:443`), `SMTP/TLS` (`:587`) | `4 vCPU`, `8 GB RAM`, `60 GB SSD`, `Ubuntu 24.04 LTS`. Ejecuta extracción paralela (`par`) de 4 fuentes con timeout `10 s`. |
| **Gestor de Secretos / Vault** | `Vault / KMS Institucional` | `secretos-cifrados` | `1` clúster HA interno (Subred 2B — Secretos) | Entrada: `HTTPS mTLS` (`:8200` solo desde App y Worker) | `2 vCPU`, `4 GB RAM`, `40 GB SSD` cifrado, `Ubuntu 24.04 LTS`. Inyección en memoria y rotación automática de tokens/certificados. |
| **Servidor de Colas y Caché** | `Docker Engine 27` / `Valkey 8.0` (ACL por servicio) | `colas-bullmq-snapshot` | `1` instancia con persistencia AOF (+ Sentinel opcional) (Subred 2C — Datos) | Entrada: `RESP/TLS` (`:6379` solo desde App y Worker) | `2 vCPU`, `4 GB RAM`, `40 GB SSD NVMe`, `Ubuntu 24.04 LTS`. |
| **Servidor de Base de Datos Primario** | `RDBMS PostgreSQL 16` (Roles mínimos · *Append-Only*) | `esquema-trazabilidad` | `1` primario (Subred 2C — Datos) | Entrada: `TCP/IP TLS` (`:5432` solo desde App, Worker y Réplica) · Salida: `Syslog TLS` (`:6514`) | `4–8 vCPU`, `16 GB RAM`, `250 GB SSD NVMe` RAID-10, cifrado en reposo `AES-256` (`LOPDP 2021`), `Ubuntu 24.04 LTS`. |
| **Servidor de Base de Datos Réplica** | `RDBMS PostgreSQL 16` (*Hot Standby*) | `esquema-trazabilidad-replica` | `1` réplica dedicada (Subred 2C — Contingencia SPOF) | Entrada: `Streaming Replication TLS` (`:5432` desde Primario) | Misma capacidad que Primario (`4–8 vCPU`, `16 GB RAM`, `250 GB SSD NVMe`) + almacenamiento externo inmutable (`WORM`) para backups `PITR`. |
| **Servidor SIEM y Logs Inmutables** | `Colector SIEM / Syslog TLS` | `bitacora-seguridad-inmutable` | `1` nodo centralizado SOC (Subred 2C — Auditoría) | Entrada: `Syslog TLS` (`:6514` desde Proxy, App y BD) | `2–4 vCPU`, `8 GB RAM`, `200 GB SSD` inmutable, retención forense `24 meses` (`LOPDP 2021`). |
| **Plataformas Origen TI** | APIs REST (`Redmine`, `GLPI`, `GitLab`, `SonarQube`) | Servicios corporativos existentes | Gestionados por TI COAC (Zona 3) | Entrada: `HTTPS` (`:443`, solo lectura y solo desde Worker ETL) | Infraestructura existente de TI COAC; `0` modificaciones de escritura permitidas (`RNF-003`). |
| **IdP Institucional + MFA / Mensajería / Correo** | `OIDC/LDAPS + MFA`, Pasarela Mensajería, MTA Correo | Servicios institucionales / externos | Gestionados (Zona 3) | `OIDC/LDAPS` (`:443/:636`), `HTTPS TLS ≥ 1.2` (`:443`), `SMTP/TLS` (`:587`) | Servicios institucionales con SLA `>= 99.9 %` y `MFA` obligatorio para acceso remoto sin VPN. |

---

## 5. Validación de Calidad, Pruebas de Estrés y Diagnóstico de SPOF

### 5.1 Cinco Pruebas de Estrés Arquitectónicas sobre la Topología de Producción
| Escenario de Estrés Simulado | Atributo / RNF Validado | Diagnóstico y Comportamiento Verificado en la Topología |
|---|---|---|
| **1. Cae una instancia del `Servidor de Aplicaciones Web`** | Disponibilidad y Escalabilidad (`RNF-014`) | **SUPERADA:** El par HA de `Nginx` detecta la falla mediante *health check* y redirige las hasta 25 sesiones activas hacia la segunda instancia viva. Al ser `trazabilidad-api` 100 % *stateless* (sesiones e índices compartidos en `Valkey`/`PostgreSQL`), ningún directivo pierde su consulta ni sus filtros. |
| **2. Cae o supera `10 s` una fuente origen (`Redmine`, `GLPI`, `GitLab` o `SonarQube`)** | Fiabilidad y Tolerancia a Fallos (`RNF-008`) | **SUPERADA:** El `Servidor Worker ETL` ejecuta hasta `3` reintentos acotados; si persiste la caída, reutiliza el último snapshot válido en `Valkey`/`PostgreSQL` (`SincronizacionParcialSnapshot`) y el tablero en `Servidor de Aplicaciones Web` mantiene el **100 %** de disponibilidad en `<= 2 s` sin reclasificar actividades falsamente. |
| **3. Falla el `Canal de Mensajería Corporativo` (o ambos canales)** | Resiliencia de Notificaciones (`RF-025`, `RNF-004`, `RNF-016`) | **SUPERADA:** El despacho corre desacoplado en `trazabilidad-etl-worker` vía colas `BullMQ`; ante rechazo del canal primario, conmuta automáticamente al `Servicio de Correo Corporativo` (`SMTP/TLS :587`, Flujo `4a`). Si ambos caen (`5a`), la alerta queda persistida al `100 %` en `PostgreSQL` (`EntregaFallida`) y visible en la vista única sin afectar a `CU-01`. |
| **4. Escáner malicioso, robo de credenciales o movimiento lateral desde Internet/DMZ** | Seguridad en Profundidad y `LOPDP 2021` (`RNF-013`, `RNF-017`) | **SUPERADA:** Aunque el portal es accesible remotamente sin VPN, el borde DMZ (`Nginx + WAF + Gateway ZTNA + Anti-DDoS + Geo-IP + IDS/IPS`) exige `HTTPS TLS 1.3 (:443)` y `CU-03` con **`MFA` obligatorio**. El salto DMZ → Aplicación viaja re-cifrado en **`HTTPS TLS 1.3 / mTLS (:8443)`**; un Firewall Interno separa la Subred de Datos (`PostgreSQL`/`Valkey`) de la DMZ; los secretos residen únicamente en memoria vía `Vault/KMS` (`0` en disco); `trazabilidad-api` corre *non-root* sin *egress* hacia Zona 3 y con rol de BD de menor privilegio; y todos los eventos quedan en el `SIEM` inmutable. |
| **5. Detección de Puntos Únicos de Falla (SPOF internos y ocultos)** | Continuidad Operativa (`RNF-008`, `RNF-009`) | **VULNERABILIDADES IDENTIFICADAS Y MITIGADAS:** (a) Un único `Servidor de Base de Datos` habría sido un SPOF total ➔ mitigado con **`Servidor de Base de Datos Réplica (Hot Standby)`** y backups diarios `PITR`; (b) Un único proxy de borde habría sido SPOF de entrada ➔ mitigado con **Par HA Activo-Pasivo (VIP)** en `Nginx`; (c) **SPOF ocultos en dependencias externas** de la cooperativa (`IdP`, `Redmine`, `GitLab`, `GLPI`, `SonarQube`, `Mensajería`) ➔ mitigados mediante aislamiento asíncrono, timeouts `<= 10 s`, preservación de último snapshot válido y conmutación automática a correo corporativo. |

### 5.2 Plan de Contingencia y Recuperación
1. **Failover de Base de Datos (`PostgreSQL 16`):** Replicación continua (*Streaming Replication TLS*) hacia el nodo *Hot Standby* con promoción automática (*Automatic Failover*) para recuperar servicio en segundos, respaldado por copias incrementales diarias *Point-in-Time Recovery (PITR)* **cifradas e inmutables (`WORM` / off-site, anti-ransomware)** preservando la ventana legal de `12–24 meses`.
2. **Conmutación del Borde y Worker ETL:** Par activo-pasivo con IP Virtual (`VIP`) en `Nginx 1.26` y nodo standby del `Servidor Worker ETL` capaz de retomar las tareas CRON cada 5 minutos desde las colas persistidas en `Valkey 8.0` sin duplicar registros gracias a las llaves compuestas idempotentes (`RNF-009`).

---

## 6. Comparativa Arquitectónica: On-Premise COAC vs. Nube en Contenedores (IaC)

Para la toma de decisiones de infraestructura de la COAC Padre Julián Lorente se evaluaron dos modelos de despliegue utilizando **exactamente los mismos artefactos OCI (`Docker`)** y automatización reproducible mediante Infraestructura como Código (**OpenTofu**):

| Dimensión Evaluada | Alternativa A: On-Premise en Contenedores (Data Center COAC + Docker + OpenTofu) | Alternativa B: Nube en Contenedores (Cloud + Kubernetes + OpenTofu) |
|---|---|---|
| **1. Costo (`CapEx` vs. `OpEx`)** | **Aprovecha capacidad existente (`CapEx` ya amortizado):** Costo marginal muy bajo al reutilizar servidores virtualizados internos de la cooperativa y software 100 % de código abierto (`PostgreSQL`, `Valkey`, `Nginx`, `Docker`, `OpenTofu`). Sin facturación mensual variable por tráfico o almacenamiento. | **Modelo `OpEx` recurrente:** Cero compra de hardware inicial, pero exige presupuesto mensual continuo para clúster gestionado (`Kubernetes`), base de datos Multi-AZ gestionada, balanceador y enlaces VPN privados hacia el `Redmine`/`GLPI`/`GitLab` internos de la cooperativa. |
| **2. Seguridad y Cumplimiento (`LOPDP 2021`)** | **Máxima soberanía de datos financieros:** Toda la base consolidada y el rastro histórico (`24 meses`) permanecen físicamente dentro de la red privada de la cooperativa, sin abrir túneles salientes hacia nubes públicas para consultar `Redmine`, `GLPI`, `GitLab` o `SonarQube` internos. | **Responsabilidad compartida + túneles VPN:** Exige configurar VPN Site-to-Site o enlaces dedicados hacia la red interna de la COAC para que el ETL en nube lea las herramientas locales, ampliando la superficie de red y la complejidad de auditoría regulatoria financiera. |
| **3. Disponibilidad y Escalabilidad** | **Alta disponibilidad controlada:** El par HA de `Nginx`, las 2 instancias de `trazabilidad-api` y la réplica `Hot Standby` de `PostgreSQL` cubren con holgura el perfil real del sistema (`<= 25` sesiones directivas, `<= 5.000` registros). Si el tráfico creciera drásticamente, añadir hardware físico requiere planificación previa. | **Autoscaling Multi-AZ (`SLA >= 99.95 %`):** `Kubernetes` reprograma Pods caídos (*self-healing*) y escala réplicas automáticamente, ideal para aplicaciones masivas de banca móvil con miles de socios concurrentes (sobre-dimensionado para 25 usuarios internos de Jefatura/PMO). |

### Recomendación Arquitectónica para la COAC Padre Julián Lorente
Se recomienda la **Alternativa A: Despliegue On-Premise en Contenedores (`Docker Engine 27` + `OpenTofu` IaC)** en el centro de datos de la COAC **con publicación remota sin VPN tradicional reforzada mediante Zero Trust (`ZTNA + WAF + MFA`), `mTLS` interno, 3 subredes segmentadas, `Vault/KMS` y `SIEM` inmutable**, porque:
1. **Cumple la necesidad operativa de la PMO y Jefatura sin fricción de VPN:** permite consultar el tablero desde casa, oficina o móvil mediante `HTTPS TLS 1.3 (:443)`, pero compensando la ausencia de VPN con **Gateway ZTNA, Anti-DDoS, Geo-IP, WAF y `MFA` obligatorio en `CU-03`**.
2. **Garantiza Defensa en Profundidad y cumplimiento `LOPDP Ecuador (2021)` (`RNF-017`):** elimina tráfico interno sin cifrar (`mTLS :8443`), aísla `PostgreSQL` y `Valkey` en una subred de datos inaccesible desde la DMZ, evita secretos en disco mediante `Vault/KMS`, aplica roles mínimos en BD / contenedores *non-root* y centraliza la auditoría en un `SIEM` inmutable con respaldos `PITR WORM`.
3. **Mantiene latencia mínima (`< 1 ms` en red local)** hacia las fuentes de origen y la base consolidada, cumpliendo sobradamente `<= 2 s` p95 (`RNF-014`) y `<= 400 ms` p95 (`RNF-018`).
4. **Portabilidad futura sin reescritura:** al empaquetar cada componente como **imagen OCI inmutable** (`«artifact»`) y describir la topología con **OpenTofu** (IaC), el sistema queda **100 % preparado para migrar en el futuro a Kubernetes en nube pública** sin reescribir el código de dominio ni alterar las reglas de negocio.
