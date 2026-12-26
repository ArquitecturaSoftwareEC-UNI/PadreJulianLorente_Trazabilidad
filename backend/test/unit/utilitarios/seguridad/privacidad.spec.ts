// Reemplaza la prueba del sustituto de «003» y agrega la de la compuerta real (specs/004, contracts/privacidad.md).
// Los datos personales se arman al ejecutar: el repositorio no contiene ninguno.
import { Logger } from '@nestjs/common';
import { ServicioPrivacidad } from '../../../../src/utilitarios/seguridad/privacidad.servicio';
import { PrivacidadSimulada } from '../../../../src/utilitarios/seguridad/privacidad.simulada';

const NUMERO = '[número oculto]';
const CORREO = '[correo oculto]';

const cedula = '11' + '0'.repeat(7) + '1';
const correo = ['socio.ficticio', 'correo-particular.com'].join('@');
const siete = '1234567';
const ocho = siete + '8';
/** Huella de commit ficticia con letras y 8 dígitos seguidos. */
const huella40 = ('ab' + ocho).padEnd(40, 'c');
const huella64 = ('de' + ocho).padEnd(64, 'f');

const compuerta = new ServicioPrivacidad();

async function depurar(...textos: string[]) {
  const resultado = await compuerta.enmascarar(textos);
  if (!resultado.garantizado) throw new Error('La compuerta no garantizó');
  return resultado;
}
const limpio = async (texto: string) => (await depurar(texto)).textos[0];

describe('casos de referencia', () => {
  it.each([
    ['una cédula', `socio ${cedula}`, `socio ${NUMERO}`],
    ['8 dígitos justos', ocho, NUMERO],
    [
      'grupos separados por espacios',
      `${cedula.slice(0, 3)} ${cedula.slice(3, 6)} ${cedula.slice(6)}`,
      NUMERO,
    ],
    ['grupos separados por guiones', `${cedula.slice(0, 4)}-${cedula.slice(4)}`, NUMERO],
    ['puntos y guion bajo', '1234.56_78', NUMERO],
    ['3 separadores seguidos', '1234 - 5678', NUMERO],
    ['un guion largo y un salto de línea', '1234–\n5678', NUMERO],
    ['un número pegado a letras', `cta${cedula}ahorros`, `cta${NUMERO}ahorros`],
    ['un correo', `escribir a ${correo}.`, `escribir a ${CORREO}.`],
    ['un correo con dígitos', `<${ocho}.${correo}>`, `<${CORREO}>`],
    [
      'dígitos de ancho completo',
      [...cedula].map((d) => String.fromCharCode(0xff10 + Number(d))).join(''),
      NUMERO,
    ],
    [
      'dígitos de otra escritura',
      [...cedula].map((d) => String.fromCharCode(0x0660 + Number(d))).join(''),
      NUMERO,
    ],
    ['caracteres invisibles intercalados', [...cedula].join('\u200b'), NUMERO],
    ['marcas pegadas a los dígitos', [...cedula].join('\u0301'), NUMERO],
    ['un número tras una referencia', `#106 ${cedula}`, `#106 ${NUMERO}`],
    ['una referencia de 9 dígitos', `#${ocho}9`, `#${NUMERO}`],
    ['un requerimiento de 10 dígitos', `REQ-${cedula}`, `REQ-${NUMERO}`],
    ['una iniciativa de 8 dígitos', `INI.TI-${ocho}`, `INI.TI-${NUMERO}`],
    ['un ticket de 8 dígitos', `GLPI #${ocho}`, `GLPI #${NUMERO}`],
    ['40 dígitos sin ninguna letra', '1'.repeat(40), NUMERO],
    ['41 caracteres hexadecimales', `${huella40}c`, `ab${NUMERO}${'c'.repeat(31)}`],
    ['dos tickets seguidos sin «#»', '4521 4522', NUMERO],
    ['una fecha escrita en un texto', 'entrega 2026-12-25', `entrega ${NUMERO}`],
  ])('oculta %s', async (_caso, entrada, salida) => {
    await expect(limpio(entrada)).resolves.toBe(salida);
  });

  it.each([
    ['7 dígitos', `monto ${siete}`],
    ['4 separadores seguidos', '1234    5678'],
    ['un tipo de commit y su tarea', 'feat(#106): validación de montos'],
    ['un ticket con «#»', 'GLPI #4521'],
    ['un ticket sin «#»', 'GLPI 4521 en revisión'],
    ['un ticket con guion', 'glpi-4521 y GLPI4521'],
    ['un requerimiento y una iniciativa', 'REQ-101 e INI.TI-201'],
    ['códigos POA y PETI', 'POA-2026-01 y PETI-2026-02'],
    ['un código POA junto a un porcentaje', 'POA-2026-01 100%'],
    ['referencias seguidas', '#1234567 #7654321 GLPI 1234567 REQ-1234567'],
    ['una huella de 40 caracteres', huella40],
    ['una huella de 64 caracteres', huella64],
    ['una huella dentro de un enlace', `https://gitlab.example/core/-/commit/${huella40}`],
    ['un texto con marcas y sin datos', 'Ａpertura de cuenta nº 3'],
    ['un texto vacío', ''],
  ])('no toca %s', async (_caso, texto) => {
    await expect(depurar(texto)).resolves.toMatchObject({ textos: [texto], enmascarados: 0 });
  });
});

it('conserva orden y cantidad, y cuenta lo ocultado', async () => {
  await expect(depurar('sin datos', `${cedula} y ${correo}`, '', ocho)).resolves.toEqual({
    garantizado: true,
    textos: ['sin datos', `${NUMERO} y ${CORREO}`, '', NUMERO],
    enmascarados: 3,
  });
  await expect(depurar()).resolves.toEqual({ garantizado: true, textos: [], enmascarados: 0 });
});

it('es determinista e idempotente', async () => {
  const entrada = `#106 ${cedula} ${correo} REQ-${cedula} ${huella40} GLPI 4521 ${ocho}`;
  const una = await limpio(entrada);
  expect(await limpio(entrada)).toBe(una);
  await expect(depurar(una)).resolves.toMatchObject({ textos: [una], enmascarados: 0 });
  expect(una).not.toContain(cedula);
});

it.each([null, undefined, 12345678, { texto: cedula }])(
  'con una entrada que no es texto (%j) no garantiza ni devuelve textos',
  async (intrusa) => {
    const entrada = [cedula, intrusa] as string[];
    await expect(compuerta.enmascarar(entrada)).resolves.toStrictEqual({ garantizado: false });
  },
);

it.each([
  [
    'falla al sustituir',
    {
      depurar: (): never => {
        throw new Error(`no pude con ${cedula}`);
      },
      tieneDatosPersonales: () => false,
    },
  ],
  [
    'no puede verificar la salida',
    { depurar: (texto: string) => ({ texto, ocultados: 0 }), tieneDatosPersonales: () => true },
  ],
])('si %s, no garantiza, no devuelve textos y no lanza', async (_caso, reglas) => {
  await expect(new ServicioPrivacidad(reglas).enmascarar(['uno', 'dos'])).resolves.toStrictEqual({
    garantizado: false,
  });
});

it('no escribe nada en los registros', async () => {
  const escrito: unknown[] = [];
  const anotar = (...datos: unknown[]) => {
    escrito.push(...datos);
    return true;
  };
  for (const nivel of ['log', 'warn', 'error', 'debug', 'verbose'] as const) {
    jest.spyOn(Logger.prototype, nivel).mockImplementation(anotar);
  }
  for (const nivel of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    jest.spyOn(console, nivel).mockImplementation(anotar);
  }
  jest.spyOn(process.stdout, 'write').mockImplementation(anotar);
  jest.spyOn(process.stderr, 'write').mockImplementation(anotar);

  await compuerta.enmascarar([cedula, correo]);
  await compuerta.enmascarar([cedula, null as unknown as string]);
  jest.restoreAllMocks();

  expect(escrito).toEqual([]);
});

it('informa el tiempo de 5.000 textos', async () => {
  const textos = Array.from({ length: 5000 }, (_, i) =>
    i % 10 === 0 ? `Ajuste para socio ${cedula} (${correo})` : `feat(#${i}): ajuste de la pantalla de montos`,
  );
  const inicio = performance.now();
  await depurar(...textos);
  console.info(`Compuerta: 5.000 textos en ${Math.round(performance.now() - inicio)} ms`);
});

// contracts/puertos-salida.md «Privacidad»: el sustituto de «003» sigue sirviendo a las pruebas de los lotes.
describe('PrivacidadSimulada', () => {
  const textos = ['Asunto ficticio', 'feature/106'];

  it('garantiza y devuelve los textos en el mismo orden', async () => {
    await expect(new PrivacidadSimulada().enmascarar(textos)).resolves.toEqual({
      garantizado: true,
      textos,
      enmascarados: 0,
    });
  });

  it('configurado para no garantizar, no devuelve ningún texto', async () => {
    const privacidad = new PrivacidadSimulada();
    privacidad.noGarantizar();
    await expect(privacidad.enmascarar(textos)).resolves.toStrictEqual({ garantizado: false });
  });
});
