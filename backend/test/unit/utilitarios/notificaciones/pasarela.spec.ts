import { PasarelaSimulada } from '../../../../src/utilitarios/notificaciones/pasarela.simulada';

// contracts/puertos-salida.md «Notificaciones»: nunca rechaza; falla a voluntad y guarda lo enviado.
const PARA = ['jefatura.ficticia'];
const MENSAJE = 'Aviso ficticio';

it('entrega por cada canal y guarda lo enviado', async () => {
  const pasarela = new PasarelaSimulada();
  await expect(pasarela.transmitirNotificacionMensajeria(PARA, MENSAJE, 'TLS >= 1.2')).resolves.toEqual({
    entregada: true,
  });
  await expect(pasarela.transmitirNotificacionCorreo(PARA, MENSAJE, 'TLS >= 1.2')).resolves.toEqual({
    entregada: true,
  });
  expect(pasarela.enviados).toEqual([
    { canal: 'CanalMensajeriaCorporativo', destinatarios: PARA, mensaje: MENSAJE, cifrado: 'TLS >= 1.2' },
    { canal: 'ServicioCorreoCorporativo', destinatarios: PARA, mensaje: MENSAJE, cifrado: 'TLS >= 1.2' },
  ]);
});

it.each(['Rechazada', 'Indisponible', 'SinCifradoMinimo'] as const)(
  'el canal que se hace fallar responde «%s» sin afectar al otro, hasta restablecerlo',
  async (motivo) => {
    const pasarela = new PasarelaSimulada();
    pasarela.fallar('CanalMensajeriaCorporativo', motivo);
    await expect(pasarela.transmitirNotificacionMensajeria(PARA, MENSAJE, 'TLS >= 1.2')).resolves.toEqual({
      entregada: false,
      motivo,
    });
    await expect(pasarela.transmitirNotificacionCorreo(PARA, MENSAJE, 'TLS >= 1.2')).resolves.toEqual({
      entregada: true,
    });
    expect(pasarela.enviados.map((e) => e.canal)).toEqual(['ServicioCorreoCorporativo']);

    pasarela.restablecer();
    await expect(pasarela.transmitirNotificacionMensajeria(PARA, MENSAJE, 'TLS >= 1.2')).resolves.toEqual({
      entregada: true,
    });
  },
);
