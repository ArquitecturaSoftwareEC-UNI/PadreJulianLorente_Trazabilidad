import { flujoDeEventos } from '../../../../src/utilitarios/contratos/flujo';

// Los dominios no pueden importar «rxjs»: el flujo de eventos del servidor se arma aquí (research R-11).
type Emitir = (datos: { idCiclo: string }) => void;

function preparar() {
  let emitir: Emitir = () => undefined;
  const cancelar = jest.fn();
  const flujo = flujoDeEventos<{ idCiclo: string }>('actualizacion', (entregar) => {
    emitir = entregar;
    return cancelar;
  });
  return { flujo, cancelar, emitir: (idCiclo: string) => emitir({ idCiclo }) };
}

it('entrega cada aviso como evento con su nombre', () => {
  const { flujo, emitir } = preparar();
  const recibidos: unknown[] = [];
  const suscripcion = flujo.subscribe((evento) => recibidos.push(evento));
  emitir('uno');
  emitir('dos');
  suscripcion.unsubscribe();
  expect(recibidos).toEqual([
    { type: 'actualizacion', data: { idCiclo: 'uno' } },
    { type: 'actualizacion', data: { idCiclo: 'dos' } },
  ]);
});

it('no se suscribe hasta que alguien escucha', () => {
  const suscribir = jest.fn(() => () => undefined);
  flujoDeEventos('actualizacion', suscribir);
  expect(suscribir).not.toHaveBeenCalled();
});

it('al cerrar la conexión libera la suscripción, una sola vez (RNF-011)', () => {
  const { flujo, cancelar, emitir } = preparar();
  const recibidos: unknown[] = [];
  const suscripcion = flujo.subscribe((evento) => recibidos.push(evento));
  expect(cancelar).not.toHaveBeenCalled();
  suscripcion.unsubscribe();
  suscripcion.unsubscribe();
  emitir('tarde');
  expect(cancelar).toHaveBeenCalledTimes(1);
  expect(recibidos).toEqual([]);
});
