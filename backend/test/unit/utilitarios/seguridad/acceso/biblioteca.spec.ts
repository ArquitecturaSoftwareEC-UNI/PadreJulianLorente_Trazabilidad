import * as oidc from 'openid-client';

// research R-01: la biblioteca es solo ESM; si Jest deja de transformarla, falla aquí y no en cada prueba del ingreso.
it('carga «openid-client»', () => {
  expect(typeof oidc.discovery).toBe('function');
  expect(typeof oidc.authorizationCodeGrant).toBe('function');
});
