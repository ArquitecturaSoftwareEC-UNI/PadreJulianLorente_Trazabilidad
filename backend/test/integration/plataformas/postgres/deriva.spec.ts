import { spawnSync } from 'node:child_process';
import { BACKEND, ESQUEMA, MIGRACIONES, recrearBase, urlDe } from '../../apoyo/base-de-datos';

// R-11: las migraciones (con su SQL escrito a mano) y el esquema de Prisma describen la misma base.
const SOMBRA = 'trazabilidad_sombra';

beforeAll(async () => recrearBase(SOMBRA), 60_000);
afterAll(async () => recrearBase(SOMBRA, false), 60_000);

it('no hay diferencias entre las migraciones y el esquema', () => {
  const resultado = spawnSync(
    process.execPath,
    [
      require.resolve('prisma/build/index.js'),
      'migrate',
      'diff',
      '--from-migrations',
      MIGRACIONES,
      '--to-schema-datamodel',
      ESQUEMA,
      '--shadow-database-url',
      urlDe(SOMBRA),
      '--exit-code',
    ],
    { cwd: BACKEND, encoding: 'utf8', env: { ...process.env, URL_BASE_DATOS_MIGRACION: urlDe(SOMBRA) } },
  );
  // 0: sin diferencias; 2: hay diferencias (la salida las lista); 1: error.
  expect({ estado: resultado.status, salida: `${resultado.stdout}${resultado.stderr}` }).toMatchObject({
    estado: 0,
  });
}, 60_000);
