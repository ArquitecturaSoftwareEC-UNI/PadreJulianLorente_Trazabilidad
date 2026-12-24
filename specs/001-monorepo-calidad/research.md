# Research: decisiones técnicas de `001-monorepo-calidad`

Las versiones mayores las fija `docs/vista-desarrollo-componentes.md` §4. La versión exacta queda en `package-lock.json`.

## R-01. Un repositorio con npm workspaces

- **Decisión**: `backend` y `frontend` como workspaces de npm, con un solo `package-lock.json` y versiones exactas.
- **Motivo**: npm viene con Node; nadie instala otra herramienta. Un solo archivo de bloqueo cumple `AGENTS.md` §7.4.
- **Descartado**: pnpm (otra instalación por equipo), dos archivos de bloqueo (el doble de conflictos), Nx o Turborepo
  (demasiado para dos paquetes).

## R-02. Un código, dos arranques

- **Decisión**: `main-api.ts` y `main-worker.ts` llaman a `iniciar(proceso)`. Ambos cargan el mismo módulo raíz. La
  configuración lleva el campo `proceso` para que más adelante el ciclo periódico se active solo en el worker.
- **Motivo**: `vista-física` §2 pide dos artefactos con los mismos dominios y utilitarios.
- **Descartado**: dos proyectos separados (duplican módulos) y microservicios (ADR-001 los rechaza).

## R-03. El worker también responde `/estado`

- **Decisión**: el worker abre un puerto interno (`3002`) que solo sirve `GET /estado`.
- **Motivo**: sin trabajo asignado, el proceso terminaría solo, y el contenedor necesita una comprobación de salud.
- **Descartado**: un temporizador vacío que lo mantenga vivo: no permite saber si funciona.

## R-04. La web se compila como sitio estático

- **Decisión**: Next.js con `output: 'export'`. En local la sirve Nginx 1.26, el mismo de producción.
- **Motivo**: `vista-física` §2 define `trazabilidad-web` como «bundle web estático» y la topología no tiene ningún servidor
  Node para la web.
- **Consecuencia para `005` y los lotes**: no hay componentes de servidor con datos en vivo, acciones de servidor ni rutas de
  API en Next.js. Los datos se piden a la API desde el navegador. Las reglas `server-*` de la skill de React no aplican.
- **Descartado**: `output: 'standalone'`, porque agregaría un nodo que `docs/` no contempla.

## R-05. Configuración validada con Zod

- **Decisión**: un esquema en `plataformas/proveedores-externos/`, revisado antes de crear la aplicación. El mensaje usa el
  nombre de la variable y un texto propio; nunca el valor recibido ni el mensaje de la biblioteca.
- **Motivo**: §6.1 ubica ahí las variables de entorno. Un esquema reúne todos los errores en un intento.
- **Descartado**: `@nestjs/config` con Joi (dos dependencias) y comprobaciones a mano (se dispersan).

## R-06. Reglas de capas más estrictas que la muestra de `docs/`

- **Decisión**: 8 reglas en `.dependency-cruiser.cjs`, en [contracts/reglas-capas.md](./contracts/reglas-capas.md).
- **Motivo**: la configuración de muestra de §7 expresa la intención, pero deja tres huecos frente al Principio VII:
  1. No impide que `ejecucion-tecnica` use `trazabilidad-metricas` o `alertas-gobierno-pmo`.
  2. Su lista de bibliotecas prohibidas omite otras, como `node:https`. Se cambia por una lista de permitidas.
  3. No analiza dependencias solo de tipos.
- **Comprobado** el 2026-12-23 en una carpeta temporal, con dependency-cruiser 16 y TypeScript 5.7: 9 de 9 violaciones
  deliberadas detectadas. Sin las dependencias de tipos, solo 6 de 9.
- **Complemento**: `fetch` es global y dependency-cruiser no lo ve. ESLint lo prohíbe dentro de `dominios/`.

## R-07. Fronteras de lote con un mapa de prefijos

- **Decisión**: un JSON de prefijos de ruta y un script de Node sin dependencias. **Gana el prefijo más largo**; lo que no
  figura es zona congelada.
- **Motivo**: resuelve sin excepciones que `filtrado-tablero` sea de Alex dentro de una carpeta de Luis. Funciona igual en
  Windows y en CI.
- **Detalle**: se comparan los cambios desde el punto en que la rama salió de `main` y sin detectar movimientos, para que un
  archivo movido cuente en origen y destino.
- **Descartado**: `CODEOWNERS` solo: pide revisores, pero no rechaza el cambio ni se puede probar en local.

## R-08. Búsqueda de secretos con el ejecutable de Gitleaks

- **Decisión**: imagen de contenedor de Gitleaks con versión fija (`v8.30.1` es la última publicada) sobre la historia completa.
- **Motivo**: el repositorio pertenece a una organización de GitHub, y la acción oficial `gitleaks-action` exige una clave de
  licencia en ese caso. El ejecutable no.

## R-09. Pruebas

- **Decisión**: Jest 30 con ts-jest en el backend, `node:test` en los controles y Playwright en la web.
- **Motivo**: Jest es el estándar de NestJS y entiende sus decoradores sin complementos. `node:test` evita dependencias.
- **Límite conocido**: Windows no entrega `SIGTERM` a un proceso hijo. La parada ordenada se prueba cerrando la aplicación en
  la prueba unitaria y con la señal real dentro del contenedor.

## R-10. Integración continua en GitHub Actions

- **Decisión**: un flujo con 8 trabajos paralelos, límite de 10 minutos y permisos de solo lectura.
- **Motivo**: el repositorio está en GitHub. Trabajos separados cumplen FR-016 y reducen la espera.
- **Pendiente externo**: activar la protección de `main` con esos 8 controles.

## R-11. Fines de línea

- **Decisión**: `.gitattributes` con `eol=lf` limitado a `backend/`, `frontend/`, `.github/` y archivos nuevos de la raíz.
- **Motivo**: con Windows, los guiones y archivos de contenedor con `CRLF` fallan en Linux. Una regla global podría marcar como
  modificados archivos de `docs/`.

## R-12. Docker local o remoto con los mismos archivos

- **Decisión**: Compose usa `localhost` por defecto. Para un Docker remoto, cada quien configura en su equipo un contexto
  (`docker context` con `ssh://`) y ajusta su `.env`, que no se versiona.
- **Variables**: `DIRECCION_PUBLICACION` (dónde abre los puertos la máquina con Docker) y `HOST_SERVICIOS` (a dónde se conectan
  las comprobaciones). Las dos URL de `ConfiguracionEntorno` ya admiten cualquier host.
- **Consecuencias para el diseño**:
  1. Sin carpetas montadas: el servidor remoto no ve los archivos del equipo. `nginx.conf` y el código se copian en la imagen;
     los datos van en volúmenes con nombre.
  2. El control de secretos no monta el repositorio: lo copia al contenedor con `docker cp`.
  3. Nombre de proyecto fijo, `trazabilidad`, para no tocar otros contenedores de esa máquina.
- **Seguridad**: publicar en la IP de la máquina remota expone la base y las colas a esa red. Solo se usa en una red privada y
  con datos ficticios. La alternativa es un túnel SSH, que conserva `127.0.0.1` y `localhost` en ambos lados.
- **Para `004`**: los navegadores tratan `localhost` como origen seguro, pero no una IP por HTTP. El acceso OIDC podría exigir el
  túnel; se decide en ese spec.
