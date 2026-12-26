import { urlApi } from '../../../../../frontend/src/contratos/api';

const anterior = process.env.NEXT_PUBLIC_URL_API;
afterAll(() => {
  if (anterior === undefined) delete process.env.NEXT_PUBLIC_URL_API;
  else process.env.NEXT_PUBLIC_URL_API = anterior;
});

it.each([
  [undefined, '/api/tablero'],
  ['', '/api/tablero'],
  ['http://localhost:3000', 'http://localhost:3000/api/tablero'],
  ['http://localhost:3000/', 'http://localhost:3000/api/tablero'],
])('con NEXT_PUBLIC_URL_API = %o la dirección es %s', (servidor, esperada) => {
  if (servidor === undefined) delete process.env.NEXT_PUBLIC_URL_API;
  else process.env.NEXT_PUBLIC_URL_API = servidor;
  expect(urlApi('/api/tablero')).toBe(esperada);
});
