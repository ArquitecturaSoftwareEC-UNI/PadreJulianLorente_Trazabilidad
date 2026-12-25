// Complemento de la regla (b) de contracts/reglas-capas.md: «fetch» es global y dependency-cruiser no lo ve.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const RAIZ = join(import.meta.dirname, '..', '..');
const eslint = new ESLint({ cwd: RAIZ });

async function reglasIncumplidas(codigo, ruta) {
  const [resultado] = await eslint.lintText(codigo, { filePath: join(RAIZ, ruta) });
  return resultado.messages.map((mensaje) => mensaje.ruleId);
}

const DOMINIO = 'backend/src/dominios/ejecucion-tecnica/consulta.ts';
const ADAPTADOR = 'backend/src/utilitarios/integracion-externa/consulta.ts';

const USOS = {
  'fetch directo': "export const pedir = () => fetch('http://ejemplo.invalid');\n",
  'fetch por globalThis': "export const pedir = () => globalThis.fetch('http://ejemplo.invalid');\n",
};

for (const [nombre, codigo] of Object.entries(USOS)) {
  test(`${nombre} se rechaza en un dominio`, async () => {
    assert.deepEqual(await reglasIncumplidas(codigo, DOMINIO), ['no-restricted-globals']);
  });

  test(`${nombre} se admite en integración externa`, async () => {
    assert.deepEqual(await reglasIncumplidas(codigo, ADAPTADOR), []);
  });
}
