import type { Fuente } from '../../../../src/utilitarios/integracion-externa/contratos/puerto';
import type { Escenario } from '../../../../src/utilitarios/integracion-externa/simuladores/escenarios';
import { crearSimulador } from '../../../../src/utilitarios/integracion-externa/simuladores/simuladores';
import { ServicioPrivacidad } from '../../../../src/utilitarios/seguridad/privacidad.servicio';

// Los lotes que entregan las 4 fuentes, con datos personales ficticios o sin ellos (SC-004).
const FUENTES: Fuente[] = ['Redmine', 'GLPI', 'GitLab', 'SonarQube'];

function textosDe(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor];
  if (typeof valor !== 'object' || valor === null || valor instanceof Date) return [];
  return Object.values(valor).flatMap(textosDe);
}

async function textos(fuente: Fuente, escenario: Escenario): Promise<string[]> {
  const resultado = await crearSimulador(fuente, escenario, 1).extraerRegistrosSoloLectura({ clave: 'x' });
  if (!resultado.exito) throw new Error(`${fuente} no entregó su lote`);
  return textosDe(resultado.lote);
}

const PERSONALES = /\d{8}|@correo-particular/;

it.each(FUENTES)('%s: el lote con datos personales sale sin ninguno', async (fuente) => {
  const entrada = await textos(fuente, 'datosPersonales');
  const resultado = await new ServicioPrivacidad().enmascarar(entrada);
  if (!resultado.garantizado) throw new Error('La compuerta no garantizó');

  expect(resultado.textos).toHaveLength(entrada.length);
  expect(resultado.textos.filter((texto) => PERSONALES.test(texto))).toEqual([]);
  // La prueba no vale si el lote no trajera datos que ocultar.
  expect(entrada.some((texto) => PERSONALES.test(texto))).toBe(true);
});

it.each(FUENTES)('%s: en un lote sin datos personales no cambia nada', async (fuente) => {
  const entrada = await textos(fuente, 'normal');
  await expect(new ServicioPrivacidad().enmascarar(entrada)).resolves.toEqual({
    garantizado: true,
    textos: entrada,
    enmascarados: 0,
  });
});
