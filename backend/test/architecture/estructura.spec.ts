import 'reflect-metadata';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { transpileModule, ModuleKind } from 'typescript';

// FR-001: árbol de docs/vista-desarrollo-componentes.md §6.1.
const BACKEND = join(__dirname, '..', '..');
const FRONTEND = join(BACKEND, '..', 'frontend');

const DOMINIOS = {
  'planificacion-poa': 'ModuloPlanificacionPOA',
  'ejecucion-tecnica': 'ModuloEjecucionTecnica',
  'trazabilidad-metricas': 'ModuloTrazabilidadYMetricas',
  'alertas-gobierno-pmo': 'ModuloAlertasYGobiernoPMO',
};
const UTILITARIOS = {
  seguridad: 'ModuloSeguridad',
  persistencia: 'ModuloPersistencia',
  auditoria: 'ModuloAuditoria',
  'integracion-externa': 'ModuloIntegracionExterna',
  notificaciones: 'ModuloNotificaciones',
  validaciones: 'ModuloValidaciones',
  reportes: 'ModuloReportes',
};
const PLATAFORMAS = {
  postgres: 'ModuloPostgres',
  'valkey-redis': 'ModuloValkeyRedis',
  'proveedores-externos': 'ModuloProveedoresExternos',
};
const AREAS_WEB = ['tablero', 'filtros', 'auditoria', 'alertas-reportes'];

const CAPAS: [string, Record<string, string>][] = [
  ['dominios', DOMINIOS],
  ['utilitarios', UTILITARIOS],
  ['plataformas', PLATAFORMAS],
];

type Modulo = { name: string };
const importados = (modulo: object): Modulo[] => Reflect.getMetadata('imports', modulo) ?? [];

describe('estructura del repositorio', () => {
  describe.each(CAPAS)('capa %s', (capa, carpetas) => {
    it.each(Object.entries(carpetas))('%s tiene su carpeta y su módulo', (carpeta, nombre) => {
      const archivo = join(BACKEND, 'src', capa, carpeta, `${carpeta}.modulo.ts`);
      expect(existsSync(archivo)).toBe(true);
      expect(Object.keys(jest.requireActual(archivo))).toContain(nombre);
    });
  });

  it('el módulo raíz registra los módulos de las tres capas', () => {
    const { ModuloRaiz } = jest.requireActual(join(BACKEND, 'src', 'modulo-raiz'));
    const nombres = importados(ModuloRaiz).map((modulo) => modulo.name);
    const esperados = CAPAS.flatMap(([, carpetas]) => Object.values(carpetas));
    expect(nombres.sort()).toEqual(esperados.sort());
  });

  it('el filtrado del tablero ya está registrado en Alertas y Gobierno PMO', () => {
    const base = join(BACKEND, 'src', 'dominios', 'alertas-gobierno-pmo');
    const { ModuloFiltradoTablero } = jest.requireActual(
      join(base, 'filtrado-tablero', 'filtrado-tablero.modulo'),
    );
    const { ModuloAlertasYGobiernoPMO } = jest.requireActual(join(base, 'alertas-gobierno-pmo.modulo'));
    expect(importados(ModuloAlertasYGobiernoPMO)).toContain(ModuloFiltradoTablero);
  });

  // El sustituto da por bueno cualquier texto: enlazado, se guardarían datos sin enmascarar.
  it('ningún archivo de la aplicación usa el sustituto de privacidad', () => {
    const fuentes = join(BACKEND, 'src');
    const usan = (readdirSync(fuentes, { recursive: true }) as string[])
      .filter((archivo) => archivo.endsWith('.ts') && !archivo.endsWith('privacidad.simulada.ts'))
      .filter((archivo) =>
        /privacidad\.simulada|PrivacidadSimulada/.test(readFileSync(join(fuentes, archivo), 'utf8')),
      );
    expect(usan).toEqual([]);
  });

  it('el módulo de seguridad enlaza la compuerta de privacidad real y la exporta', () => {
    const base = join(BACKEND, 'src', 'utilitarios', 'seguridad');
    const { ModuloSeguridad } = jest.requireActual(join(base, 'seguridad.modulo'));
    const { IServicioPrivacidad } = jest.requireActual(join(base, 'privacidad.puerto'));
    const { ServicioPrivacidad } = jest.requireActual(join(base, 'privacidad.servicio'));
    const proveedores = Reflect.getMetadata('providers', ModuloSeguridad) as {
      provide?: unknown;
      useFactory?: () => unknown;
    }[];
    const compuerta = proveedores.find((proveedor) => proveedor.provide === IServicioPrivacidad);
    expect(compuerta?.useFactory?.()).toBeInstanceOf(ServicioPrivacidad);
    expect(Reflect.getMetadata('exports', ModuloSeguridad)).toContain(IServicioPrivacidad);
  });

  it.each(AREAS_WEB)('el área web %s tiene su archivo de textos en el catálogo', (area) => {
    expect(existsSync(join(FRONTEND, 'src', area, 'textos.ts'))).toBe(true);
    const catalogo = readFileSync(join(FRONTEND, 'src', 'textos', 'catalogo.ts'), 'utf8');
    expect(catalogo).toContain(`../${area}/textos`);
  });
});

// specs/004, research R-10: en contenedores, web y API comparten origen.
describe('reenvío de «/api/» en la web', () => {
  const nginx = readFileSync(join(FRONTEND, 'nginx.conf'), 'utf8');
  const bloque = (ruta: string) => new RegExp(`location ${ruta} \\{([^}]*)\\}`).exec(nginx)?.[1] ?? '';

  it('reenvía a la API, que se resuelve al atender y con el puerto de la configuración', () => {
    expect(nginx).toContain('resolver 127.0.0.11');
    expect(nginx).toContain('set $api http://api:${PUERTO_API};');
    expect(bloque('/api/')).toContain('proxy_pass $api;');
    expect(bloque('/api/')).toContain('proxy_buffering off;');
  });

  // Los parámetros del retorno llevan el código de ingreso (FR-024).
  it('del ingreso no registra accesos ni errores', () => {
    expect(bloque('/api/acceso/')).toContain('proxy_pass $api;');
    expect(bloque('/api/acceso/')).toContain('access_log off;');
    expect(bloque('/api/acceso/')).toContain('error_log /dev/null;');
  });
});

// specs/004, FR-008: toda ruta exige sesión; dejar una abierta es una decisión del Líder.
describe('rutas públicas', () => {
  const fuentes = join(BACKEND, 'src');
  const marcas = (readdirSync(fuentes, { recursive: true }) as string[])
    .filter((archivo) => archivo.endsWith('.ts') && !archivo.endsWith('decoradores.ts'))
    .flatMap((archivo) => {
      const texto = readFileSync(join(fuentes, archivo), 'utf8');
      // Lo que sigue a cada marca: la siguiente línea que no es otro decorador.
      return [
        ...texto.matchAll(/@Publico\(\)\s+(?:@\w+\([^\n]*\)\s+)*(?:export class )?(?:async )?(\w+)/g),
      ].map(([, nombre]) => `${archivo.replaceAll('\\', '/')}:${nombre}`);
    });

  it('solo son el estado del proceso, el ingreso y el cierre', () => {
    expect(marcas.sort()).toEqual([
      'estado.controlador.ts:EstadoControlador',
      'utilitarios/seguridad/acceso/acceso.controlador.ts:AccesoControlador',
      'utilitarios/seguridad/acceso/sesion.controlador.ts:cerrar',
    ]);
  });
});

// specs/005: la base no conoce a los lotes y los lotes solo se cruzan por un punto (FR-016, FR-019).
describe('imports de la web', () => {
  const SRC = join(FRONTEND, 'src');
  const archivos = (existsSync(SRC) ? (readdirSync(SRC, { recursive: true }) as string[]) : [])
    .map((archivo) => archivo.replaceAll('\\', '/'))
    .filter((archivo) => /\.tsx?$/.test(archivo));

  /** Lo que importa cada archivo, como ruta dentro de «src/» y sin extensión. */
  const imports = archivos.flatMap((archivo) =>
    [...readFileSync(join(SRC, archivo), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map(
      ([, ruta]) => ({
        origen: archivo,
        destino: relative(SRC, resolve(SRC, dirname(archivo), ruta)).replaceAll('\\', '/'),
      }),
    ),
  );
  const carpeta = (ruta: string) => ruta.split('/')[0];

  it('la base de la interfaz no importa ningún área ni «app/»', () => {
    expect(archivos.some((archivo) => archivo.startsWith('ui/'))).toBe(true);
    const prohibidos = imports.filter(
      ({ origen, destino }) => carpeta(origen) === 'ui' && [...AREAS_WEB, 'app'].includes(carpeta(destino)),
    );
    expect(prohibidos).toEqual([]);
  });

  it('entre áreas solo «tablero» usa «filtros/use-tablero-filtrado»', () => {
    const cruces = imports.filter(
      ({ origen, destino }) =>
        AREAS_WEB.includes(carpeta(origen)) &&
        AREAS_WEB.includes(carpeta(destino)) &&
        carpeta(origen) !== carpeta(destino) &&
        !(carpeta(origen) === 'tablero' && destino === 'filtros/use-tablero-filtrado'),
    );
    expect(cruces).toEqual([]);
  });
});

// specs/005, research R-08: el banco de pruebas no existe en producción (FR-022).
describe('banco de pruebas de la web', () => {
  const extensiones = (banco?: string): string[] => {
    const fuente = readFileSync(join(FRONTEND, 'next.config.ts'), 'utf8');
    const { outputText } = transpileModule(fuente, { compilerOptions: { module: ModuleKind.CommonJS } });
    const modulo = { exports: {} as { default?: { pageExtensions?: string[] } } };
    new Function('module', 'exports', 'process', outputText)(modulo, modulo.exports, {
      env: { BANCO_UI: banco },
    });
    return modulo.exports.default?.pageExtensions ?? [];
  };

  it('solo se compila con «BANCO_UI=si»', () => {
    expect(extensiones('si')).toContain('banco.tsx');
    for (const valor of [undefined, '', 'no']) expect(extensiones(valor)).not.toContain('banco.tsx');
  });

  it('la imagen no lo incluye salvo que se pida', () => {
    const dockerfile = readFileSync(join(FRONTEND, 'Dockerfile'), 'utf8').replaceAll('\r', '');
    expect(dockerfile).toMatch(/^ARG BANCO_UI=$/m);
    expect(dockerfile).toMatch(/^ENV BANCO_UI=\$BANCO_UI$/m);
    expect(readFileSync(join(BACKEND, '..', 'docker-compose.yml'), 'utf8')).not.toContain('BANCO_UI');
  });
});

// specs/005, contracts/ui-base.md: los sitios que los lotes reemplazan, con su nombre y su firma.
describe('partes reservadas de la web', () => {
  const SRC = join(FRONTEND, 'src');
  const leer = (archivo: string) =>
    existsSync(join(SRC, archivo)) ? readFileSync(join(SRC, archivo), 'utf8') : '';

  it.each([
    ['tablero/proveedor-tablero.tsx', 'ProveedorTablero'],
    ['tablero/indicador-sincronizacion.tsx', 'IndicadorSincronizacion'],
    ['tablero/aviso-sincronizacion.tsx', 'AvisoSincronizacion'],
    ['tablero/referencia-global.tsx', 'ReferenciaGlobal'],
    ['tablero/vista-resumen.tsx', 'VistaResumen'],
    ['tablero/vista-equipo.tsx', 'VistaEquipo'],
    ['tablero/vista-modulos.tsx', 'VistaModulos'],
    ['filtros/busqueda.tsx', 'Busqueda'],
    ['filtros/boton-filtros.tsx', 'BotonFiltros'],
    ['filtros/etiquetas-activas.tsx', 'EtiquetasActivas'],
    ['filtros/use-tablero-filtrado.ts', 'useTableroFiltrado'],
    ['alertas-reportes/alertas.tsx', 'BotonAlertas'],
    ['alertas-reportes/alertas.tsx', 'PanelAlertas'],
    ['alertas-reportes/reporte.tsx', 'BotonExportar'],
    ['alertas-reportes/reporte.tsx', 'ModalReporte'],
    ['auditoria/panel-auditoria.tsx', 'PanelAuditoria'],
  ])('%s exporta %s', (archivo, nombre) => {
    expect(leer(archivo)).toMatch(new RegExp(`export function ${nombre}\\b`));
  });

  const enOrden = (texto: string, ...partes: string[]) => {
    const posiciones = partes.map((parte) => texto.indexOf(parte));
    expect(posiciones).not.toContain(-1);
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
  };

  it('la página monta la vista dentro de la puerta de acceso', () => {
    enOrden(leer('app/page.tsx'), '<PuertaDeAcceso', '<VistaUnica', '</PuertaDeAcceso>');
  });

  it('los almacenes de la base envuelven al tablero', () => {
    enOrden(
      leer('app/vista-unica.tsx'),
      '<ProveedorBase',
      '<ProveedorTablero',
      '</ProveedorTablero>',
      '</ProveedorBase>',
    );
  });
});
