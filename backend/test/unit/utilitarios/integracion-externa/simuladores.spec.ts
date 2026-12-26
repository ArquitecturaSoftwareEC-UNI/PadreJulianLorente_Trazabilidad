import { casos } from '../../../../src/plataformas/postgres/semilla/casos';
import type { Fuente } from '../../../../src/utilitarios/integracion-externa/contratos/puerto';
import {
  ESCENARIOS,
  type Escenario,
  leerEscenarios,
} from '../../../../src/utilitarios/integracion-externa/simuladores/escenarios';
import { crearSimulador } from '../../../../src/utilitarios/integracion-externa/simuladores/simuladores';

// specs/003-contratos-puertos, contracts/extraccion-fuentes.md «Simuladores» (FR-007, FR-008, FR-026).
const FUENTES: Fuente[] = ['Redmine', 'GLPI', 'GitLab', 'SonarQube'];
const CREDENCIALES = { clave: 'clave-ficticia' };

const extraer = (fuente: Fuente, escenario: Escenario) =>
  crearSimulador(fuente, escenario, 3).extraerRegistrosSoloLectura(CREDENCIALES);

async function lote<F extends Fuente>(fuente: F, escenario: Escenario = 'normal') {
  const resultado = await crearSimulador(fuente, escenario, 3).extraerRegistrosSoloLectura(CREDENCIALES);
  if (!resultado.exito) throw new Error(`${fuente} falló: ${resultado.motivo}`);
  return resultado.lote;
}

const FALLOS = {
  esperaAgotada: 'EsperaAgotada',
  indisponible: 'Indisponible',
  credencialRechazada: 'CredencialRechazada',
  respuestaInvalida: 'RespuestaInvalida',
} as const;

describe.each(FUENTES)('simulador de %s', (fuente) => {
  it.each(['normal', 'datosPersonales'] as const)(
    'en «%s» entrega un lote válido con datos',
    async (nombre) => {
      const resultado = await extraer(fuente, nombre);
      expect(resultado).toMatchObject({ exito: true, fuente, extraidoEn: expect.any(Date) });
      if (resultado.exito)
        expect(Object.values(resultado.lote).every((filas) => filas.length > 0)).toBe(true);
    },
  );

  it('en «vacio» tiene éxito sin registros', async () => {
    const vacio = await lote(fuente, 'vacio');
    expect(Object.values(vacio).flat()).toEqual([]);
  });

  it.each(Object.entries(FALLOS))('en «%s» falla igual en cada reintento', async (nombre, motivo) => {
    const simulador = crearSimulador(fuente, nombre as Escenario, 3);
    const esperado = { exito: false, fuente, motivo, intentadoEn: expect.any(Date) };
    expect(await simulador.extraerRegistrosSoloLectura(CREDENCIALES)).toEqual(esperado);
    for (const intento of [1, 2, 3]) {
      expect(await simulador.reintentarExtraccionSoloLectura(intento)).toEqual(esperado);
    }
  });

  it('no admite más reintentos que los configurados', async () => {
    const simulador = crearSimulador(fuente, 'normal', 3);
    for (const intento of [0, 4, 1.5]) {
      await expect(simulador.reintentarExtraccionSoloLectura(intento)).rejects.toThrow(RangeError);
    }
    await expect(crearSimulador(fuente, 'normal', 0).reintentarExtraccionSoloLectura(1)).rejects.toThrow(
      RangeError,
    );
  });

  it('no ofrece ninguna operación de escritura', () => {
    const metodos = Object.getOwnPropertyNames(Object.getPrototypeOf(crearSimulador(fuente, 'normal', 3)));
    expect(
      metodos.filter((m) => /guardar|crear|escribir|actualizar|borrar|eliminar|enviar/i.test(m)),
    ).toEqual([]);
  });
});

describe('datos simulados', () => {
  const semilla = casos();

  it('usan los mismos códigos que la semilla', async () => {
    const redmine = await lote('Redmine');
    const glpi = await lote('GLPI');
    const gitlab = await lote('GitLab');
    const sonar = await lote('SonarQube');
    const codigos = <T>(filas: T[], campo: keyof T) => filas.map((fila) => fila[campo]).sort();

    expect(codigos(redmine.proyectos, 'codigoPoa')).toEqual(codigos(semilla.proyectos, 'codigoPoa'));
    expect(codigos(redmine.historias, 'codigoSpec')).toEqual(codigos(semilla.historias, 'codigoSpec'));
    expect(codigos(redmine.tareas, 'codigoIssue')).toEqual(codigos(semilla.tareas, 'codigoIssue'));
    expect(codigos(redmine.usuarios, 'usuario')).toEqual(
      codigos(semilla.desarrolladores, 'codigoDesarrollador'),
    );
    expect(codigos(glpi.incidentes, 'codigoGlpi')).toEqual(codigos(semilla.incidentes, 'codigoGlpi'));
    expect(codigos(gitlab.commits, 'hash')).toEqual(codigos(semilla.actividades, 'hashCommit'));
    expect(codigos(sonar.analisis, 'codigoAnalisis')).toEqual(
      codigos(semilla.reportesCalidad, 'codigoAnalisis'),
    );
  });

  it('traen los casos que los lotes necesitan probar', async () => {
    const redmine = await lote('Redmine');
    const glpi = await lote('GLPI');
    const gitlab = await lote('GitLab');

    const referencias = redmine.tareas.flatMap((tarea) => tarea.referenciaGlpi ?? []);
    expect(referencias.some((texto) => !/^GLPI #\d+$/.test(texto))).toBe(true); // 5a
    expect(gitlab.commits.some((c) => !/^(feat|fix|test|refactor)\(/.test(c.mensaje))).toBe(true); // D-08
    expect(glpi.incidentes.some((i) => i.usuarioTecnico === null)).toBe(true);
    expect(redmine.tareas.some((t) => t.horasEstimadas === null)).toBe(true); // D-09
    expect(redmine.tareas.some((t) => t.nivelComplejidad === null)).toBe(true);
    expect(redmine.historias.some((h) => h.horasEstimadas === null && h.fechaCompromiso === null)).toBe(true);
    expect(redmine.tareas.some((t) => t.predecesoras.length > 0)).toBe(true);
    expect(gitlab.solicitudesFusion.some((s) => s.estado === 'cerrada' && !s.aprobada)).toBe(true);
    expect(redmine.tareas.some((t) => t.cambiosEstado.some((c) => c.a === 'En curso' && c.motivo))).toBe(
      true,
    );
  });

  it('en «datosPersonales» cada texto libre lleva cédula, cuenta y correo ficticios', async () => {
    const redmine = await lote('Redmine', 'datosPersonales');
    const glpi = await lote('GLPI', 'datosPersonales');
    const gitlab = await lote('GitLab', 'datosPersonales');
    const sonar = await lote('SonarQube', 'datosPersonales');
    const textos = [
      ...redmine.proyectos.map((p) => p.nombre),
      ...redmine.tareas.map((t) => t.asunto),
      ...redmine.tareas.flatMap((t) => t.cambiosEstado.flatMap((c) => c.motivo ?? [])),
      ...glpi.incidentes.map((i) => i.asunto),
      ...gitlab.commits.flatMap((c) => [c.mensaje, c.rama]),
      ...gitlab.ramas.map((r) => r.nombre),
      ...gitlab.solicitudesFusion.flatMap((s) => [s.titulo, s.rama]),
      ...sonar.analisis.map((a) => a.rama),
    ];
    for (const texto of textos) {
      expect(texto).toMatch(/\b\d{10}\b/); // cédula
      expect(texto).toMatch(/\b\d{12}\b/); // cuenta
      expect(texto).toContain('@');
    }
  });

  it('cada extracción entrega un lote propio, que se puede alterar sin afectar a la siguiente', async () => {
    const primero = await lote('GLPI');
    primero.incidentes.length = 0;
    expect((await lote('GLPI')).incidentes.length).toBeGreaterThan(0);
  });
});

describe('SIMULADOR_ESCENARIOS', () => {
  it('sin texto, las 4 fuentes van en «normal»', () => {
    expect(leerEscenarios(undefined)).toEqual({
      Redmine: 'normal',
      GLPI: 'normal',
      GitLab: 'normal',
      SonarQube: 'normal',
    });
  });

  it('cambia solo las fuentes nombradas', () => {
    expect(leerEscenarios(' GitLab=esperaAgotada; GLPI=datosPersonales ;')).toMatchObject({
      Redmine: 'normal',
      GLPI: 'datosPersonales',
      GitLab: 'esperaAgotada',
    });
  });

  it.each(['Jira=normal', 'GitLab=roto', 'GitLab', 'GitLab=vacio=normal'])('rechaza «%s»', (texto) => {
    expect(() => leerEscenarios(texto)).toThrow(/SIMULADOR_ESCENARIOS/);
  });

  it('están los 7 escenarios del contrato', () => {
    expect([...ESCENARIOS].sort()).toEqual(
      ['normal', 'vacio', ...Object.keys(FALLOS), 'datosPersonales'].sort(),
    );
  });
});
