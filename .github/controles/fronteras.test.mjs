// FR-018 a FR-021 y SC-003: cada lote solo toca sus carpetas (AGENTS.md §7.3 y §7.4).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, test } from 'node:test';
import { duenioDe, evaluar, validarMapa } from './fronteras.mjs';

const PROGRAMA = join(import.meta.dirname, 'fronteras.mjs');
const MAPA = JSON.parse(readFileSync(join(import.meta.dirname, 'mapa-fronteras.json'), 'utf8'));
const LIDER = 'CarlosValladares215';

const PROPIOS = {
  '010-ingesta-solo-lectura': [
    'backend/src/dominios/trazabilidad-metricas/x.ts',
    'backend/src/utilitarios/integracion-externa/x.ts',
    'backend/src/utilitarios/integracion-externa/simuladores/x.ts',
    'backend/src/utilitarios/auditoria/x.ts',
    'backend/test/unit/dominios/trazabilidad-metricas/x.spec.ts',
    'backend/test/unit/utilitarios/auditoria/x.spec.ts',
    'frontend/src/auditoria/x.tsx',
    'frontend/e2e/auditoria/x.spec.ts',
    'specs/013-auditoria-causa-raiz/spec.md',
  ],
  '020-jerarquia-linea-base': [
    'backend/src/dominios/planificacion-poa/x.ts',
    'backend/src/dominios/ejecucion-tecnica/x.ts',
    'backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/x.ts',
    'backend/test/unit/dominios/alertas-gobierno-pmo/filtrado-tablero/x.spec.ts',
    'backend/src/utilitarios/validaciones/x.ts',
    'frontend/src/filtros/textos.ts',
    'frontend/e2e/filtros/x.spec.ts',
    'specs/023-filtrado-tablero/plan.md',
  ],
  '030-tablero-control': [
    'backend/src/dominios/alertas-gobierno-pmo/x.ts',
    'backend/src/utilitarios/notificaciones/x.ts',
    'backend/src/utilitarios/notificaciones/pasarela.simulada.ts',
    'backend/src/utilitarios/reportes/x.ts',
    'backend/test/unit/utilitarios/reportes/x.spec.ts',
    'frontend/src/tablero/x.tsx',
    'frontend/src/alertas-reportes/x.tsx',
    'frontend/e2e/tablero/x.spec.ts',
    'frontend/e2e/alertas-reportes/x.spec.ts',
    'specs/033-reporte-trimestral/tasks.md',
  ],
};

const CONGELADOS = [
  'docs/especificaciones-casos-de-uso.md',
  'prototipo/trazabilidad-web.html',
  'backend/src/modulo-raiz.ts',
  'backend/src/utilitarios/persistencia/x.ts',
  'backend/src/utilitarios/seguridad/x.ts',
  'backend/src/plataformas/postgres/x.ts',
  'backend/src/dominios/alertas-gobierno-pmo/usuario-gestion.ts',
  'backend/src/dominios/alertas-gobierno-pmo/usuario-gestion/x.ts',
  'backend/test/unit/dominios/alertas-gobierno-pmo/usuario-gestion.spec.ts',
  // Contratos compartidos de specs/003, aunque algunos viven dentro de carpetas de un lote.
  'backend/src/utilitarios/integracion-externa/contratos/x.ts',
  'backend/test/unit/utilitarios/integracion-externa/contratos/x.spec.ts',
  'backend/src/utilitarios/notificaciones/eventos/x.ts',
  'backend/test/unit/utilitarios/notificaciones/eventos/x.spec.ts',
  'backend/src/utilitarios/notificaciones/pasarela.puerto.ts',
  'backend/src/utilitarios/reportes/generador.puerto.ts',
  'backend/src/utilitarios/reportes/archivo.ts',
  'backend/src/utilitarios/contratos/x.ts',
  'backend/openapi/openapi.json',
  'backend/scripts/api-ejemplo.mjs',
  'frontend/src/contratos/index.ts',
  'frontend/src/textos/dominio.ts',
  'backend/package.json',
  'package-lock.json',
  '.github/controles/mapa-fronteras.json',
  'AGENTS.md',
  'specs/001-monorepo-calidad/spec.md',
  'archivo-nuevo-sin-duenio.txt',
];

const evaluarRama = (rama, archivos, autor) => evaluar({ mapa: MAPA, rama, autor, archivos });

describe('mapa de fronteras', () => {
  test('es válido y coincide con data-model.md', () => {
    assert.deepEqual(validarMapa(MAPA), []);
    assert.equal(MAPA.lider, LIDER);
    assert.deepEqual(
      MAPA.lotes.map(({ id, duenio, specs }) => [id, duenio, specs.join(' ')]),
      [
        ['lote-1', 'Carlos', '010 011 012 013'],
        ['lote-2', 'Alex', '020 021 022 023'],
        ['lote-3', 'Luis', '030 031 032 033'],
      ],
    );
  });

  const DEFECTOS = {
    'sin Líder': (mapa) => (mapa.lider = ''),
    'un lote repetido': (mapa) => (mapa.lotes[1].id = 'lote-1'),
    'un lote desconocido': (mapa) => (mapa.lotes[1].id = 'lote-9'),
    'un lote sin dueño': (mapa) => delete mapa.lotes[0].duenio,
    'un spec en dos lotes': (mapa) => mapa.lotes[1].specs.push('010'),
    'un spec sin tres cifras': (mapa) => mapa.lotes[1].specs.push('24'),
    'una ruta en dos lotes': (mapa) => mapa.lotes[1].rutas.push(mapa.lotes[0].rutas[0]),
    'una ruta con «\\»': (mapa) => mapa.lotes[1].rutas.push('backend\\src\\'),
  };

  for (const [nombre, estropear] of Object.entries(DEFECTOS)) {
    test(`se rechaza ${nombre}`, () => {
      const copia = structuredClone(MAPA);
      estropear(copia);
      assert.notDeepEqual(validarMapa(copia), []);
    });
  }

  test('gana el prefijo más largo y lo no asignado es zona congelada', () => {
    assert.equal(duenioDe(MAPA, 'backend/src/dominios/alertas-gobierno-pmo/x.ts').id, 'lote-3');
    assert.equal(
      duenioDe(MAPA, 'backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/x.ts').id,
      'lote-2',
    );
    assert.equal(duenioDe(MAPA, 'backend/src/dominios/alertas-gobierno-pmo/usuario-gestion.ts'), null);
    assert.equal(duenioDe(MAPA, 'backend/src/iniciar.ts'), null);
  });
});

describe('ramas de lote', () => {
  for (const [rama, archivos] of Object.entries(PROPIOS)) {
    test(`${rama} pasa con cambios solo en sus carpetas`, () => {
      const { correcto, errores } = evaluarRama(rama, archivos, 'otra-persona');
      assert.deepEqual(errores, []);
      assert.equal(correcto, true);
    });

    const ajenos = [...Object.entries(PROPIOS).flatMap(([otra, suyos]) => (otra === rama ? [] : suyos))];
    test(`${rama} falla con cada archivo de otro lote o congelado, y lo nombra`, () => {
      for (const archivo of [...ajenos, ...CONGELADOS]) {
        const { correcto, errores } = evaluarRama(rama, [archivos[0], archivo]);
        assert.equal(correcto, false, archivo);
        assert.ok(errores.join('\n').includes(`- ${archivo} → `), archivo);
        assert.ok(!errores.join('\n').includes(`- ${archivos[0]} `), archivo);
      }
    });
  }

  test('el mensaje dice de quién es cada archivo', () => {
    const { errores } = evaluarRama('030-tablero-control', [
      'backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/x.ts',
      'backend/src/modulo-raiz.ts',
    ]);
    assert.deepEqual(errores, [
      'La rama 030-tablero-control (Lote 3, Luis) cambia archivos que no le pertenecen:',
      '- backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/x.ts → Lote 2, Alex',
      '- backend/src/modulo-raiz.ts → zona congelada, pídalo al Líder',
    ]);
  });
});

describe('ramas del Líder', () => {
  for (const rama of ['base/spec-kit', '001-monorepo-calidad', '005-ui-base']) {
    test(`${rama} puede cambiarlo todo si la propone el Líder`, () => {
      const { correcto, avisos } = evaluarRama(rama, ['backend/src/modulo-raiz.ts'], LIDER.toLowerCase());
      assert.equal(correcto, true);
      assert.deepEqual(avisos, []);
    });

    test(`${rama} falla si la propone otra persona`, () => {
      const { correcto, errores } = evaluarRama(rama, ['backend/src/modulo-raiz.ts'], 'otra-persona');
      assert.equal(correcto, false);
      assert.match(errores.join('\n'), /solo puede proponerla el Líder/);
    });
  }

  test('advierte y no bloquea si toca docs/ o prototipo/', () => {
    const archivos = ['docs/vista.md', 'prototipo/trazabilidad-web.html', 'README.md'];
    const { correcto, avisos } = evaluarRama('base/ajuste', archivos, LIDER);
    assert.equal(correcto, true);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0], /docs\/vista\.md, prototipo\/trazabilidad-web\.html/);
    assert.doesNotMatch(avisos[0], /README/);
  });
});

describe('nombres de rama', () => {
  for (const rama of ['main', 'feat/filtros', 'base/', '20-x', '006-x', '014-x', '040-x', '020', 'HEAD']) {
    test(`«${rama}» falla y explica los nombres válidos`, () => {
      const { correcto, errores } = evaluarRama(rama, [], LIDER);
      assert.equal(correcto, false);
      assert.match(errores.join('\n'), /base\/<texto>/);
      assert.match(errores.join('\n'), /010, 011, 012, 013/);
    });
  }
});

describe('programa sobre un repositorio real', () => {
  const carpetas = [];
  after(() => carpetas.forEach((carpeta) => rmSync(carpeta, { recursive: true, force: true })));

  const FILTROS = 'backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/filtro.ts';
  const TABLERO = 'backend/src/dominios/alertas-gobierno-pmo/tablero.ts';

  /** Repositorio con «main» y una rama nueva. */
  function repositorio(rama) {
    const carpeta = mkdtempSync(join(tmpdir(), 'fronteras-'));
    carpetas.push(carpeta);
    const git = (...argumentos) =>
      execFileSync(
        'git',
        ['-c', 'user.name=Prueba', '-c', 'user.email=prueba@ejemplo.invalid', ...argumentos],
        { cwd: carpeta, stdio: 'pipe' },
      );
    const escribir = (ruta, texto = 'contenido\n') => {
      mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
      writeFileSync(join(carpeta, ruta), texto);
    };
    const confirmar = () => {
      git('add', '-A');
      git('commit', '--quiet', '--allow-empty', '-m', 'cambio');
    };
    git('init', '--quiet', '--initial-branch=main');
    escribir(FILTROS, 'filtro\n');
    escribir(TABLERO, 'tablero\n');
    confirmar();
    git('checkout', '--quiet', '-b', rama);
    const correr = (...argumentos) => ejecutar(PROGRAMA, argumentos);
    const ejecutar = (programa, argumentos = []) =>
      spawnSync(process.execPath, [programa, ...argumentos], {
        cwd: carpeta,
        encoding: 'utf8',
        env: { ...process.env, GITHUB_ACTIONS: '' },
      });
    return { carpeta, git, escribir, confirmar, correr, ejecutar };
  }

  test('pasa con cambios propios y avisa de que no comprobó el autor', () => {
    const { escribir, confirmar, correr } = repositorio('030-tablero-control');
    escribir('frontend/src/tablero/vista.tsx');
    confirmar();
    const { status, stdout } = correr();
    assert.equal(status, 0, stdout);
    assert.match(stdout, /no se comprobó quién es el autor/);
  });

  test('un archivo movido desde una carpeta ajena cuenta en origen y destino', () => {
    const { carpeta, escribir, confirmar, correr } = repositorio('030-tablero-control');
    escribir('frontend/src/tablero/.marcador');
    renameSync(join(carpeta, FILTROS), join(carpeta, 'frontend/src/tablero/filtro.ts'));
    confirmar();
    const { status, stderr } = correr();
    assert.equal(status, 1);
    assert.ok(stderr.includes(`- ${FILTROS} → Lote 2, Alex`), stderr);
  });

  test('un archivo ajeno borrado también cuenta', () => {
    const { carpeta, confirmar, correr } = repositorio('030-tablero-control');
    rmSync(join(carpeta, FILTROS));
    confirmar();
    assert.equal(correr().status, 1);
  });

  test('cuentan los cambios sin confirmar y los archivos sin seguimiento', () => {
    const { escribir, correr } = repositorio('030-tablero-control');
    escribir(FILTROS, 'editado sin confirmar\n');
    escribir('backend/src/nuevo.ts');
    const { status, stderr } = correr();
    assert.equal(status, 1);
    assert.ok(stderr.includes(FILTROS), stderr);
    assert.ok(stderr.includes('backend/src/nuevo.ts → zona congelada'), stderr);
  });

  test('lo que llegó desde main no se atribuye a la rama', () => {
    const { git, escribir, confirmar, correr } = repositorio('030-tablero-control');
    git('checkout', '--quiet', 'main');
    escribir(FILTROS, 'cambio de otro lote\n');
    confirmar();
    git('checkout', '--quiet', '030-tablero-control');
    escribir(TABLERO, 'cambio propio\n');
    confirmar();
    assert.equal(correr().status, 0);
    git('merge', '--quiet', '--no-edit', 'main');
    assert.equal(correr().status, 0);
  });

  test('tampoco si solo «origin/main» está al día', () => {
    const { git, escribir, confirmar, correr } = repositorio('030-tablero-control');
    git('checkout', '--quiet', '-b', 'remoto', 'main');
    escribir(FILTROS, 'cambio de otro lote\n');
    confirmar();
    git('update-ref', 'refs/remotes/origin/main', 'remoto');
    git('checkout', '--quiet', '030-tablero-control');
    git('merge', '--quiet', '--no-edit', 'remoto');
    assert.equal(correr().status, 0);
  });

  test('rige el mapa de la base: una rama no puede darse permisos', () => {
    // El programa y el mapa viven en el propio repositorio, como en una propuesta real.
    const { carpeta, git, escribir, confirmar, ejecutar } = repositorio('provisional');
    git('checkout', '--quiet', 'main');
    escribir('.github/controles/fronteras.mjs', readFileSync(PROGRAMA, 'utf8'));
    escribir('.github/controles/mapa-fronteras.json', JSON.stringify(MAPA));
    confirmar();
    git('checkout', '--quiet', '-b', '030-tablero-control');
    const ampliado = structuredClone(MAPA);
    ampliado.lotes[2].rutas.push('.github/', 'backend/src/');
    escribir('.github/controles/mapa-fronteras.json', JSON.stringify(ampliado));
    confirmar();
    const { status, stderr } = ejecutar(join(carpeta, '.github/controles/fronteras.mjs'));
    assert.equal(status, 1);
    assert.match(stderr, /mapa-fronteras\.json → zona congelada/);
  });

  test('en CI usa la rama, la base y el autor de la propuesta', () => {
    const { escribir, confirmar, correr } = repositorio('provisional');
    escribir('backend/src/modulo-raiz.ts');
    confirmar();
    assert.equal(correr('--rama', 'base/ajuste', '--base', 'main', '--autor', LIDER).status, 0);
    assert.equal(correr('--rama', 'base/ajuste', '--base', 'main', '--autor', 'otra').status, 1);
  });

  test('en «main» no hay rama que evaluar', () => {
    const { git, correr } = repositorio('provisional');
    git('checkout', '--quiet', 'main');
    const { status, stdout } = correr();
    assert.equal(status, 0);
    assert.match(stdout, /no hay rama que evaluar/);
  });

  test('devuelve 2 si no puede comparar las ramas', () => {
    const { correr } = repositorio('030-tablero-control');
    assert.equal(correr('--base', 'no-existe').status, 2);
  });
});
