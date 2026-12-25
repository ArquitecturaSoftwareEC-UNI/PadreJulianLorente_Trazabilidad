import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// contracts/reglas-capas.md (FR-013 a FR-015, SC-002).
const BACKEND = join(__dirname, '..', '..');
const CASOS = join(__dirname, 'casos');
const CONFIGURACION = join(BACKEND, '.dependency-cruiser.cjs');
// dependency-cruiser es un módulo ESM que no exporta su programa: se busca en node_modules y se ejecuta igual
// que desde la consola.
const PROGRAMA = (require.resolve.paths('dependency-cruiser') ?? [])
  .map((carpeta) => join(carpeta, 'dependency-cruiser', 'bin', 'dependency-cruise.mjs'))
  .find((ruta) => existsSync(ruta)) as string;

interface Violacion {
  from: string;
  to: string;
  rule: { name: string; severity: string };
}

function analizar(carpeta: string): Violacion[] {
  const ejecucion = spawnSync(
    process.execPath,
    [PROGRAMA, '--config', CONFIGURACION, '--output-type', 'json', 'src'],
    { cwd: carpeta, encoding: 'utf8' },
  );
  if (!ejecucion.stdout) throw new Error(`dependency-cruiser no respondió: ${ejecucion.stderr}`);
  return JSON.parse(ejecucion.stdout).summary.violations;
}

/** Nombra la regla y el archivo, para que el fallo diga qué corregir (FR-014). */
const describir = ({ rule, from, to }: Violacion) => `${rule.name}: ${from} → ${to}`;

const porReglaYArchivo = (violaciones: readonly Violacion[]) =>
  [...new Set(violaciones.map(({ rule, from }) => `${rule.name} ${from}`))].sort();

// Una o más violaciones deliberadas por regla (FR-015).
const ESPERADAS: Record<string, string[]> = {
  // Un ciclo se informa una sola vez, desde uno de sus archivos hacia el otro.
  'sin-ciclos': ['utilitarios/auditoria/ciclo-a.ts'],
  'dominio-sin-plataforma': [
    'dominios/planificacion-poa/usa-plataforma.ts',
    'dominios/planificacion-poa/usa-plataforma-solo-tipos.ts',
  ],
  'dominio-solo-bibliotecas-permitidas': [
    'dominios/ejecucion-tecnica/usa-red.ts',
    'dominios/ejecucion-tecnica/usa-otra-biblioteca.ts',
    'dominios/ejecucion-tecnica/usa-orm.ts',
  ],
  'utilitario-sin-dominio': ['utilitarios/reportes/usa-dominio.ts'],
  'plataforma-es-la-base': [
    'plataformas/valkey-redis/usa-dominio.ts',
    'plataformas/valkey-redis/usa-utilitario.ts',
  ],
  'orden-planificacion': ['dominios/planificacion-poa/usa-ejecucion.ts'],
  'orden-ejecucion': ['dominios/ejecucion-tecnica/usa-trazabilidad.ts'],
  'orden-trazabilidad': ['dominios/trazabilidad-metricas/usa-alertas.ts'],
};

describe('fronteras de capas', () => {
  let violaciones: Violacion[];
  let detectadas: string[];
  beforeAll(() => {
    violaciones = analizar(CASOS);
    detectadas = porReglaYArchivo(violaciones);
  });

  it('cada regla configurada es un error y tiene su caso', () => {
    const { forbidden } = jest.requireActual(CONFIGURACION);
    expect(forbidden.map((regla: { name: string }) => regla.name).sort()).toEqual(
      Object.keys(ESPERADAS).sort(),
    );
    for (const regla of forbidden) expect(regla.severity).toBe('error');
  });

  it.each(Object.entries(ESPERADAS))('%s detecta sus casos y nombra cada archivo', (regla, archivos) => {
    expect(detectadas).toEqual(expect.arrayContaining(archivos.map((archivo) => `${regla} src/${archivo}`)));
  });

  it('el mensaje de un ciclo nombra los dos archivos', () => {
    expect(violaciones.map(describir)).toContain(
      'sin-ciclos: src/utilitarios/auditoria/ciclo-a.ts → src/utilitarios/auditoria/ciclo-b.ts',
    );
  });

  it('no rechaza ninguna dependencia permitida', () => {
    const esperadas = Object.entries(ESPERADAS).flatMap(([regla, archivos]) =>
      archivos.map((archivo) => `${regla} src/${archivo}`),
    );
    expect(detectadas).toEqual(esperadas.sort());
  });

  it('el código del backend no tiene violaciones', () => {
    expect(analizar(BACKEND).map(describir)).toEqual([]);
  });
});
