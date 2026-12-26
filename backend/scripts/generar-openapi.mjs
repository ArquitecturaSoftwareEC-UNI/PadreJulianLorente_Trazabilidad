// «npm run openapi:generar»: escribe «openapi/openapi.json» desde los contratos compilados.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const requerir = createRequire(import.meta.url);
const { documentoOpenApi } = requerir('../dist/utilitarios/contratos/openapi.js');
const destino = new URL('../openapi/openapi.json', import.meta.url);

writeFileSync(destino, `${JSON.stringify(documentoOpenApi(), null, 2)}\n`);
console.log('Escrito openapi/openapi.json');
