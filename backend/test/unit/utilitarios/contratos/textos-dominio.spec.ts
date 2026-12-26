import { textosDominio } from '../../../../../frontend/src/textos/dominio';
import * as catalogo from '../../../../src/utilitarios/contratos/comun';

// Principio V: todo código que manda el servidor tiene su texto en español claro.
const CATALOGOS: [keyof typeof textosDominio, readonly string[]][] = [
  ['errores', catalogo.CODIGOS_ERROR],
  ['etapas', catalogo.ETAPAS],
  ['modulos', catalogo.MODULOS],
  ['semaforos', catalogo.SEMAFOROS],
  ['complejidades', catalogo.COMPLEJIDADES],
  ['tiposEspecificacion', catalogo.TIPOS_ESPECIFICACION],
  ['estadosSincronizacion', catalogo.ESTADOS_SINCRONIZACION],
  ['estadosAlerta', catalogo.ESTADOS_ALERTA],
  ['motivosAlerta', catalogo.MOTIVOS_ALERTA],
  ['canales', catalogo.CANALES],
  ['tiposCommit', catalogo.TIPOS_COMMIT],
  ['resultadosEntrega', catalogo.RESULTADOS_ENTREGA],
  ['criticidades', catalogo.CRITICIDADES],
  ['fuentes', catalogo.FUENTES],
  ['situaciones', catalogo.SITUACIONES],
  ['atenciones', catalogo.ATENCIONES],
  ['estadosModulo', catalogo.ESTADOS_MODULO],
];

it('cubre todos los catálogos', () => {
  expect(Object.keys(textosDominio).sort()).toEqual(CATALOGOS.map(([nombre]) => nombre).sort());
});

it.each(CATALOGOS)('%s: un texto por código, sin códigos técnicos', (nombre, codigos) => {
  const textos: Record<string, string> = textosDominio[nombre];
  expect(Object.keys(textos).sort()).toEqual([...codigos].sort());
  for (const texto of Object.values(textos)) {
    expect(texto.trim()).toBe(texto);
    expect(texto).not.toMatch(/^$|_|\b(RF|CU|RNF)\b|Mayor\d|Exception|HTTP/);
  }
});
