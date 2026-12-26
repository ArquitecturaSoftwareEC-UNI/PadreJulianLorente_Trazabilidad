import { PrivacidadSimulada } from '../../../../src/utilitarios/seguridad/privacidad.simulada';

// contracts/puertos-salida.md «Privacidad»: se configura para no garantizar (flujo «3a»).
const TEXTOS = ['Asunto ficticio', 'feature/106'];

it('garantiza y devuelve los textos en el mismo orden', async () => {
  await expect(new PrivacidadSimulada().enmascarar(TEXTOS)).resolves.toEqual({
    garantizado: true,
    textos: TEXTOS,
    enmascarados: 0,
  });
});

it('configurado para no garantizar, no devuelve ningún texto', async () => {
  const privacidad = new PrivacidadSimulada();
  privacidad.noGarantizar();
  await expect(privacidad.enmascarar(TEXTOS)).resolves.toStrictEqual({ garantizado: false });
});
