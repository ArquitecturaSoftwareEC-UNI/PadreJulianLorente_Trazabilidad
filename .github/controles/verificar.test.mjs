// FR-017: el comando único ejecuta todos los controles, aunque uno falle, y resume cada resultado.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTROLES, ejecutarComando, verificar } from './verificar.mjs';

const SIMULADOS = [
  { nombre: 'estilo', comando: 'uno' },
  { nombre: 'tipos', comando: 'dos' },
  { nombre: 'pruebas', comando: 'tres' },
];

function simular(codigos) {
  const ejecutados = [];
  const lineas = [];
  const codigo = verificar(
    SIMULADOS,
    (comando) => {
      ejecutados.push(comando);
      return comando in codigos ? codigos[comando] : 0;
    },
    (linea) => lineas.push(linea),
  );
  return { codigo, ejecutados, salida: lineas.join('\n') };
}

test('ejecuta todos aunque el primero falle y devuelve 1', () => {
  const { codigo, ejecutados, salida } = simular({ uno: 2 });
  assert.equal(codigo, 1);
  assert.deepEqual(ejecutados, ['uno', 'dos', 'tres']);
  assert.match(salida, /✗ estilo/);
  assert.match(salida, /✓ tipos/);
  assert.match(salida, /✓ pruebas/);
});

test('devuelve 0 cuando todos pasan', () => {
  const { codigo, salida } = simular({});
  assert.equal(codigo, 0);
  assert.doesNotMatch(salida, /✗/);
});

test('un comando interrumpido cuenta como fallo', () => {
  assert.equal(simular({ dos: null }).codigo, 1);
});

test('ejecuta comandos reales y devuelve su código', () => {
  assert.equal(ejecutarComando('node -e "process.exit(0)"'), 0);
  assert.equal(ejecutarComando('node -e "process.exit(3)"'), 3);
});

test('incluye los controles locales del contrato, sin los que requieren contenedores', () => {
  assert.deepEqual(
    CONTROLES.map((control) => control.nombre),
    ['estilo', 'tipos', 'pruebas', 'arquitectura', 'fronteras', 'compilacion'],
  );
});
