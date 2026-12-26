# Contrato: base de la interfaz web

Para quien implementa un lote. Se suma a `specs/003-contratos-puertos/contracts/api-web.md` y a
`specs/004-acceso-privacidad/contracts/acceso.md`, que no cambian.

## Archivos reservados

Cada archivo ya existe y ya está colocado en la vista: se reemplaza su contenido y se conserva el nombre exportado y su
firma. Se pueden agregar los archivos que hagan falta en la misma carpeta.

| Archivo (`frontend/src/`) | Exporta | Spec | Dónde aparece | Al entregar `005` |
|---|---|---|---|---|
| `tablero/proveedor-tablero.tsx` | `ProveedorTablero({ children })` | `030` | envuelve toda la vista | solo deja pasar |
| `tablero/indicador-sincronizacion.tsx` | `IndicadorSincronizacion()` | `030` | cabecera, izquierda (desde 1280 px) | nada |
| `tablero/aviso-sincronizacion.tsx` | `AvisoSincronizacion()` | `030` | bajo la cabecera (`CU-04` `2a`) | nada |
| `tablero/referencia-global.tsx` | `ReferenciaGlobal()` | `030` | derecha de las etiquetas (`RNF-006`) | nada |
| `tablero/vista-resumen.tsx` | `VistaResumen()` | `030` | sección «Resumen» | en preparación |
| `tablero/vista-equipo.tsx` | `VistaEquipo()` | `030` | sección «Equipo» | en preparación |
| `tablero/vista-modulos.tsx` | `VistaModulos()` | `030` | sección «Módulos y Proyectos» | en preparación |
| `filtros/busqueda.tsx` | `Busqueda()` | `023` | cabecera, derecha (desde 1024 px) | nada |
| `filtros/boton-filtros.tsx` | `BotonFiltros()` | `023` | cabecera; incluye la búsqueda en menos de 1024 px | nada |
| `filtros/etiquetas-activas.tsx` | `EtiquetasActivas()` | `023` | fila de filtros; solo si `hayFiltros` | nada |
| `filtros/use-tablero-filtrado.ts` | `useTableroFiltrado(ciclo)` | `023` | lo llama el tablero | sin datos |
| `alertas-reportes/alertas.tsx` | `BotonAlertas()`, `PanelAlertas()` | `032` | cabecera y panel | botón y panel en preparación |
| `alertas-reportes/reporte.tsx` | `BotonExportar()`, `ModalReporte()` | `033` | cabecera y ventana | botón y ventana en preparación |
| `auditoria/panel-auditoria.tsx` | `PanelAuditoria({ codigo, relacionados })` | `013` | panel | en preparación |

`PanelAlertas`, `ModalReporte` y `PanelAuditoria` solo se montan mientras están abiertos y dibujan su propio
`<PanelLateral>` o `<Ventana>`, con
`alCerrar={usePaneles().cerrar}`.

## Entre áreas

Los dos almacenes y el aviso viven en `ui/proveedor-base.tsx`, por fuera de `ProveedorTablero` y dentro de la sesión: al
terminar esta, se vacían.

```ts
// ui/paneles.tsx
usePaneles(): {
  abrirAuditoria(codigo: string, relacionados?: { codigo: string; etiqueta: string }[]): void;
  abrirAlertas(): void;
  abrirReporte(): void;
  cerrar(): void;
}

// ui/filtros-compartidos.tsx
useFiltros(): {
  filtros: ConsultaFiltrado;
  busqueda: string;
  hayFiltros: boolean;
  aplicar(cambios: ConsultaFiltrado): void;   // un valor «undefined» quita esa dimensión
  quitar(dimension: keyof ConsultaFiltrado): void;
  buscar(texto: string): void;
  limpiar(): void;
}

// filtros/use-tablero-filtrado.ts — único import entre áreas: tablero → filtros
useTableroFiltrado(ciclo: string | null): {
  datos: TableroFiltrado | null;   // «null» sin filtros, o si aún no llegó la primera respuesta
  cargando: boolean;
  error: CodigoError | null;       // con error se conservan los últimos datos (`4c`)
  recargar(): void;
}
```

`ciclo` es el `generadoEn` de lo último que el tablero recibió: al cambiar, el filtrado se vuelve a pedir con los mismos
filtros (`4b`). El tablero muestra `datos` del filtrado cuando los hay y, sin filtros, los suyos. El módulo elegido en su
cuadrícula se publica con `aplicar({ modulo })`; «Restablecer filtros» es `limpiar()`.

## Datos

```ts
// ui/datos.ts
pedirDatos<T>(ruta, opciones?: { method?, cuerpo?, signal? }): Promise<{ datos: T } | { codigo: CodigoError }>
codigoDeError(respuesta: Response): Promise<CodigoError>          // para descargas, con «pedirApi»
useConsulta<T>(ruta: string | null): { datos: T | null; cargando: boolean; error: CodigoError | null; recargar(): void }

// ui/en-vivo.ts
useEnVivo(ruta: string | null, { evento, alAbrir, alRecibir }): void
```

- No use `fetch` ni `EventSource` directamente: sin estas funciones la sesión no se comprueba.
- El texto de un error es `textos.base.errores(codigo)`; nunca se muestra el código.
- `alAbrir` se llama en cada apertura y reapertura: pida ahí el estado completo. Si llega un evento mientras esa petición
  sigue en curso, vuelva a pedirlo al terminar (ver `api-web.md` «`seguirTablero`»).

## Piezas

| Pieza | Uso |
|---|---|
| `PanelLateral({ titulo, ancho, alCerrar, antetitulo?, subtitulo?, encabezado?, pie?, children })` | `ancho`: `auditoria` (650/580 px) o `alertas` (560/500 px); en móvil, todo el ancho. `antetitulo` y `subtitulo`: líneas sobre y bajo el título; `encabezado`: zona fija bajo la cabecera |
| `Ventana({ titulo, subtitulo?, alCerrar, pie?, children })` | ventana centrada (hasta 768 px de ancho) |
| `Desplegable({ boton, etiqueta, claseBoton?, clase?, alineado?, children: (cerrar) => … })` | `boton`: contenido del botón; `etiqueta`: su nombre; `clase`: ancho desde 640 px; `alineado`: `derecha` (por defecto) o `izquierda`. Se cierra con Esc, al pulsar fuera o con `cerrar()` desde dentro (el «Listo» de los filtros) |
| `useAviso()` → `mostrar(texto)` | aviso breve, uno a la vez |
| `Cargando()`, `Vacio({ titulo, detalle?, accion? })`, `Fallo({ codigo, reintentar? })` | estados |
| `formato.ts`: `sinDato`, `horas`, `porcentaje`, `fecha`, `fechaHora`, `hora` | un valor `null` se escribe «sin dato» |

Los estilos son clases de Tailwind copiadas del prototipo; `font-code` y `animate-delta` ya están. Los textos van en el
`textos.ts` de cada área.

## Banco de pruebas y apoyo

- `/banco-ui` existe solo con `BANCO_UI=si`; es de la base.
- `frontend/e2e/base/apoyo.ts`: `simularApi(page, rutas?)` da una sesión ficticia vigente, responde lo indicado y deja el
  resto de `/api/` como «no disponible». Las pruebas de un lote lo importan.
