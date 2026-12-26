import 'reflect-metadata';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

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
