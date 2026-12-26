import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { casos, volumen } from '../../../../src/plataformas/postgres/semilla/casos';

// SC-006: ni la semilla, los simuladores, los ejemplos de la API o las pruebas contienen cédulas, números de cuenta o
// correos particulares de socios.
const RAIZ = join(__dirname, '..', '..', '..', '..', '..');
const CARPETAS = [
  'backend/src/plataformas/postgres/semilla',
  // El escenario «datosPersonales» arma sus datos ficticios al ejecutarse: en el código no queda ninguno.
  'backend/src/utilitarios/integracion-externa/simuladores',
  'backend/openapi',
  'backend/test',
  'frontend/e2e',
];

// Cédulas y cuentas: 10 o más dígitos seguidos (o cédula con guion). Los tramos de un UUID no cuentan.
const NUMERO = /(?<![\w-])(\d{10,}|\d{9}-\d)(?![\w-])/g;
// Cualquier correo cuyo dominio no sea de ejemplo.
const CORREO = /[\w.+-]+@(?![\w.-]*\b(example|invalid|test)\b)[\w-]+(\.[\w-]+)+/g;

const hallazgos = (texto: string) => [...texto.matchAll(NUMERO), ...texto.matchAll(CORREO)].map((m) => m[0]);

const archivos = (carpeta: string): string[] =>
  readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile() && /\.(ts|tsx|js|json|sql|csv)$/.test(entrada.name))
    .map((entrada) => join(entrada.parentPath, entrada.name));

describe('sin datos personales', () => {
  // Los ejemplos se arman en ejecución para que este archivo no se denuncie a sí mismo.
  it('el detector reconoce cédulas, cuentas y correos particulares', () => {
    const cedula = '11' + '0000000' + '1';
    expect(hallazgos(`cédula ${cedula}`)).toEqual([cedula]);
    expect(hallazgos(`cuenta ${'29' + '0'.repeat(10)}`)).toHaveLength(1);
    expect(hallazgos('persona' + '@' + 'correo-particular.com')).toHaveLength(1);
    expect(hallazgos('00000000-0000-7000-8000-000000000000 y alguien@example.com')).toEqual([]);
  });

  it('las carpetas revisadas existen', () => {
    for (const carpeta of CARPETAS)
      expect([carpeta, existsSync(join(RAIZ, carpeta))]).toEqual([carpeta, true]);
  });

  it.each(CARPETAS)('%s no contiene datos personales', (carpeta) => {
    const encontrados = archivos(join(RAIZ, carpeta)).flatMap((archivo) =>
      hallazgos(readFileSync(archivo, 'utf8')).map((valor) => `${relative(RAIZ, archivo)}: ${valor}`),
    );
    expect(encontrados).toEqual([]);
  });

  it('tampoco los datos que la semilla genera', () => {
    expect(hallazgos(JSON.stringify([casos(), volumen(100)]))).toEqual([]);
  });
});
