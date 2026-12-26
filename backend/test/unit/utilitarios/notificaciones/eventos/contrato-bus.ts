// Las 7 garantías de contracts/eventos.md, iguales para el bus en memoria y el de Valkey.
import type { CicloConsolidadoEvento } from '../../../../../src/utilitarios/notificaciones/eventos/ciclo-consolidado';
import type { IBusEventosDominio } from '../../../../../src/utilitarios/notificaciones/eventos/bus.puerto';

/** El medio que comparten las instancias de un proceso. */
export interface Banco {
  /** Otra instancia sobre el mismo medio. */
  instancia(): IBusEventosDominio;
  /** Espera a que la difusión tenga esa cantidad de suscriptores. */
  asentar(deTablero: number): Promise<void>;
  /** Corta la difusión y la deja volver. */
  cortar(): Promise<void>;
  cerrar(): Promise<void>;
}

export function aviso(idCiclo: string): CicloConsolidadoEvento {
  return {
    tipo: 'CicloConsolidado',
    idCiclo,
    consolidadoEn: '2026-12-18T17:00:00.000Z',
    expedientes: ['EXP-106'],
    desarrolladores: ['DEV-06'],
    proyectos: ['POA-2026-04'],
    modulos: ['Antifraude'],
    retornosNuevos: [],
    prioridadesCambiadas: [],
    fuentesConRespaldo: ['SonarQube'],
  };
}

export async function hasta(condicion: () => boolean | Promise<boolean>, ms = 8000): Promise<void> {
  const fin = Date.now() + ms;
  while (!(await condicion())) {
    if (Date.now() > fin) throw new Error('La condición no se cumplió a tiempo');
    await reposo(20);
  }
}
export const reposo = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

function anotador() {
  const recibidos: CicloConsolidadoEvento[] = [];
  const manejador = (evento: CicloConsolidadoEvento) => {
    recibidos.push(evento);
    return Promise.resolve();
  };
  const ciclos = () => recibidos.map((e) => e.idCiclo).sort();
  return { recibidos, manejador, ciclos };
}

export function contratoDelBus(crear: () => Promise<Banco>): void {
  let banco: Banco;
  beforeEach(async () => {
    banco = await crear();
  });
  afterEach(async () => {
    await banco.cerrar();
  });

  it('1. «alertas»: con dos instancias, cada aviso lo procesa exactamente una', async () => {
    const [una, otra] = [anotador(), anotador()];
    banco.instancia().suscribir('alertas', una.manejador);
    banco.instancia().suscribir('alertas', otra.manejador);
    const emisor = banco.instancia();
    for (const id of ['c1', 'c2', 'c3', 'c4']) await expect(emisor.publicar(aviso(id))).resolves.toBe(true);

    await hasta(() => una.recibidos.length + otra.recibidos.length >= 4);
    await reposo(200);
    expect([...una.ciclos(), ...otra.ciclos()].sort()).toEqual(['c1', 'c2', 'c3', 'c4']);
  });

  it('2. «tablero»: con dos instancias, cada aviso lo reciben las dos', async () => {
    const [una, otra] = [anotador(), anotador()];
    banco.instancia().suscribir('tablero', una.manejador);
    banco.instancia().suscribir('tablero', otra.manejador);
    await banco.asentar(2);
    await banco.instancia().publicar(aviso('c1'));

    await hasta(() => una.recibidos.length === 1 && otra.recibidos.length === 1);
    expect(otra.recibidos[0]).toEqual(aviso('c1'));
  });

  it('3. «alertas»: un manejador que falla se reintenta hasta 3 veces', async () => {
    const intentos: string[] = [];
    banco.instancia().suscribir('alertas', ({ idCiclo }) => {
      intentos.push(idCiclo);
      const fallaSiempre = idCiclo === 'malo';
      const esElTercero = intentos.filter((id) => id === idCiclo).length === 3;
      return fallaSiempre || !esElTercero ? Promise.reject(new Error('fallo ficticio')) : Promise.resolve();
    });
    const emisor = banco.instancia();
    await emisor.publicar(aviso('bueno'));
    await emisor.publicar(aviso('malo'));

    await hasta(() => intentos.length >= 6);
    await reposo(300);
    expect(intentos.filter((id) => id === 'bueno')).toHaveLength(3);
    expect(intentos.filter((id) => id === 'malo')).toHaveLength(3);
  });

  it('3. «alertas»: un suscriptor caído recibe el aviso al volver', async () => {
    await expect(banco.instancia().publicar(aviso('c1'))).resolves.toBe(true);
    const alVolver = anotador();
    banco.instancia().suscribir('alertas', alVolver.manejador);

    await hasta(() => alVolver.recibidos.length === 1);
    expect(alVolver.ciclos()).toEqual(['c1']);
  });

  it('3. «tablero»: lo publicado sin escucha no se conserva', async () => {
    await banco.instancia().publicar(aviso('perdido'));
    const tarde = anotador();
    banco.instancia().suscribir('tablero', tarde.manejador);
    await banco.asentar(1);
    await banco.instancia().publicar(aviso('c2'));

    await hasta(() => tarde.recibidos.length > 0);
    await reposo(200);
    expect(tarde.ciclos()).toEqual(['c2']);
  });

  it('4. «tablero»: al recuperar la conexión llama «alRecuperar» y vuelve a recibir', async () => {
    const tablero = anotador();
    let recuperaciones = 0;
    banco.instancia().suscribir('tablero', tablero.manejador, () => {
      recuperaciones += 1;
      return Promise.resolve();
    });
    await banco.asentar(1);
    expect(recuperaciones).toBe(0);

    await banco.cortar();
    await hasta(() => recuperaciones === 1);
    await banco.instancia().publicar(aviso('c1'));
    await hasta(() => tablero.recibidos.length === 1);
  });

  it('5. el fallo de un suscriptor no afecta a otro ni a quien publica', async () => {
    const sano = anotador();
    const instancia = banco.instancia();
    instancia.suscribir(
      'tablero',
      () => Promise.reject(new Error('fallo ficticio')),
      () => Promise.reject(new Error('fallo ficticio')),
    );
    instancia.suscribir('tablero', sano.manejador);
    instancia.suscribir('alertas', sano.manejador);
    await banco.asentar(1);

    await expect(banco.instancia().publicar(aviso('c1'))).resolves.toBe(true);
    await hasta(() => sano.recibidos.length === 2);
    await banco.cortar();
    await banco.instancia().publicar(aviso('c2'));
    await hasta(() => sano.recibidos.length === 4);
  });

  it('6. solo viajan los códigos y las marcas de tiempo declarados', async () => {
    const [alertas, tablero] = [anotador(), anotador()];
    const instancia = banco.instancia();
    instancia.suscribir('alertas', alertas.manejador);
    instancia.suscribir('tablero', tablero.manejador);
    await banco.asentar(1);
    const conSobrantes = { ...aviso('c1'), asunto: 'Texto de origen que no debe viajar' };
    await banco.instancia().publicar(conSobrantes);

    await hasta(() => alertas.recibidos.length === 1 && tablero.recibidos.length === 1);
    expect(alertas.recibidos[0]).toStrictEqual(aviso('c1'));
    expect(tablero.recibidos[0]).toStrictEqual(aviso('c1'));
  });

  it('7. sin nada que cambió, se publica con las listas vacías', async () => {
    const sinCambios: CicloConsolidadoEvento = {
      ...aviso('c1'),
      expedientes: [],
      desarrolladores: [],
      proyectos: [],
      modulos: [],
      fuentesConRespaldo: [],
    };
    const alertas = anotador();
    banco.instancia().suscribir('alertas', alertas.manejador);
    await expect(banco.instancia().publicar(sinCambios)).resolves.toBe(true);

    await hasta(() => alertas.recibidos.length === 1);
    expect(alertas.recibidos[0]).toStrictEqual(sinCambios);
  });
}
