# Research: Base común de la interfaz web

## R-01. Estilos

- **Decisión**: Tailwind 4.3.5 al compilar (`tailwindcss` y `@tailwindcss/postcss`), con `postcss.config.mjs`. Los colores
  y fuentes del prototipo van en `@theme`; `font-code` como utilidad; la animación de fila cambiada como `animate-delta`.
- **Por qué**: el prototipo está escrito con clases de la versión 4 (usa `shadow-xs` y `shadow-2xs`), así que los lotes
  las copian tal cual y agregan las suyas sin editar la base. Todo se compila: no hay recursos de otro origen.
- **Convivencia con `004`**: `acceso.css` no va en capas, así que gana al reinicio de estilos de Tailwind. Se comprueba
  contra las capturas de `004`.
- **Descartado**: CSS propio (cada lote traduciría las clases a mano); el script del prototipo (prohibido, Principio VI).

## R-02. Composición y dónde vive cada cosa

- **Decisión**: `ui/marco.tsx` recibe cada parte como propiedad; `app/vista-unica.tsx` es el único que importa las áreas.
  Las secciones son estado de la vista, no rutas.
- **Por qué**: cambiar de sección conserva filtros y canal en vivo, y el sitio sigue siendo una sola página estática.
- **Descartado**: una ruta por sección (los lotes tendrían que editar `app/`, y cambiar de sección reabriría el canal);
  un registro dinámico de partes (más código y sin comprobación de tipos).

## R-03. Comunicación entre áreas

- **Decisión**: dos almacenes en la base con contexto de React: filtros (combinación y búsqueda) y panel abierto. Para
  `CU-05`, el área de filtros entrega `useTableroFiltrado(ciclo)` y el proveedor del tablero la llama: es el único import
  entre áreas.
- **Por qué**: así `023` (lote 2) implementa completo `CU-05`, incluidos `4b` y `4c`, y `030` (lote 3) solo muestra.
- **Descartado**: que `030` pida `filtrarTablero` (repartiría `CU-05` entre dos lotes); una biblioteca de estado
  (dependencia sin necesidad).

## R-04. Datos

- **Decisión**: `pedirDatos` devuelve `{ datos }` o `{ codigo }`; `useConsulta` sobre ella cancela la petición anterior,
  conserva los últimos datos si una recarga falla y cancela al desmontar. Todo lo desconocido (sin red, respuesta que no
  es JSON, código no previsto) es `servicio-no-disponible`. La descarga del reporte usa `pedirApi` y `codigoDeError`.
- **Por qué**: se apoya en lo que ya gestiona la sesión (`004`), sin biblioteca de peticiones (`CLAUDE.md`).

## R-05. Canal en vivo

- **Decisión**: `useEnVivo` sobre `abrirEventos`, escuchando con `addEventListener`. Avisa en cada apertura. Si el
  navegador deja el canal cerrado (una respuesta que no es 200, por ejemplo un 503), lo vuelve a abrir tras 5 s,
  duplicando hasta 60 s. Se cierra al desmontar.
- **Por qué**: `EventSource` se reintenta solo ante cortes de red, pero no tras una respuesta de error. Desmontar al
  perder la sesión cierra el canal en el mismo ciclo (`RNF-011`).
- **Quién une los cambios**: `030`. La base no interpreta los eventos.

## R-06. Panel, ventana, desplegable y aviso

- **Decisión**: panel y ventana sobre `<dialog>` con `showModal()`, que ya da foco contenido, Esc y fondo inerte; la base
  agrega el cierre al pulsar el fondo y devuelve el foco al elemento que abrió el primero. Ambos reciben `alCerrar`, así no
  dependen del almacén de paneles. El desplegable es propio
  (Esc, pulsación fuera y un `cerrar` que entrega a su contenido); en menos de 640 px ocupa el ancho. El aviso es único, dura 4,2 s como en el prototipo y se
  dibuja dentro del diálogo abierto, si lo hay, para que se vea y se anuncie.
- **Descartado**: una biblioteca de componentes (dependencia); `popover` nativo (habría que calcular su posición).

## R-07. Sesión

- **Decisión**: `PuertaDeAcceso` conserva toda su lógica y, en vez de dibujar una barra, entrega sesión y cierre por
  contexto al menú de la cabecera. El aviso de cierre fallido se muestra en ese menú.
- **Consecuencia**: las pruebas de `004` abren el menú antes de buscar «Cerrar sesión», y pasan a interceptar todo
  `/api/`: cuando los lotes pidan datos, una respuesta real `401` las rompería.

## R-08. Banco de pruebas

- **Decisión**: `app/banco-ui/page.banco.tsx`, visible solo si `BANCO_UI=si` (`pageExtensions`), igual que `banco-ui/marco/page.banco.tsx`, el marco con partes de prueba. Lo activan `npm run dev`
  y `npm run entorno:probar` (este, con `docker compose build --build-arg BANCO_UI=si` y levantando después sin `--build`,
  sin tocar `docker-compose.yml` ni `.env.example`); la compilación normal y la imagen por defecto no lo incluyen.
- **Por qué**: las pruebas de la base no pueden depender de los archivos reservados, que los lotes reemplazan y cuyos PR no
  pueden tocar `e2e/base/`. CI ejecuta Playwright contra la imagen compilada, por eso no basta con el modo desarrollo.
- **Descartado**: pruebas de componentes (dependencias nuevas); dejar el banco en producción.

## R-09. Archivos reservados

- **Decisión**: cada uno muestra «en preparación» o nada. Búsqueda, filtros, etiquetas, sincronización y referencia
  global no dibujan nada hasta que su lote los haga; alertas y reporte muestran su botón, que abre su panel o ventana.
- **Por qué**: un buscador que no busca o una hora de sincronización inventada engañan; los botones permiten ver y probar
  el marco en `base-v1`.
