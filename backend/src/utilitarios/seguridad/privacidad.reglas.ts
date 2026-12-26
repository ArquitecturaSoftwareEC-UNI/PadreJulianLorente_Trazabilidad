// Detección y sustitución de datos personales en texto libre (RNF-017; specs/004-acceso-privacidad, research R-09).
// Funciones puras: no registran, no guardan y no envían nada.

/** Lo que no se ve y partiría un número: caracteres ignorables y de formato. */
const INVISIBLES = /[\p{Default_Ignorable_Code_Point}\p{Cf}]/gu;
const MARCAS_EN_DIGITOS = /(?<=\p{Nd})\p{M}+/gu;

const CORREO = /[^\s@<>()[\]",;:]+@[^\s@<>()[\]",;:/]+\.\p{L}{2,}/gu;

/** 8 o más dígitos de cualquier escritura, con hasta 3 separadores entre uno y otro. */
const NUMERO = /\p{Nd}(?:[\s\p{Pd}\u2212._]{0,3}\p{Nd}){7,}/gu;

/**
 * Referencias de trabajo, que no se tocan ni se unen con los números vecinos: «#», «REQ», «INI.TI» y «GLPI» de hasta 7
 * dígitos, códigos POA y PETI, y huellas completas de commit (40 o 64 caracteres hexadecimales con alguna letra).
 */
const REFERENCIAS = new RegExp(
  [
    String.raw`(?:#|REQ-|INI\.TI-|GLPI[\s-]?#?)\d{1,7}(?!\d)`,
    String.raw`(?:POA|PETI)-\d{4}-\d{2}(?!\d)`,
    String.raw`(?<![\p{L}\p{N}])(?=\d*[a-f])(?:[\da-f]{64}|[\da-f]{40})(?![\p{L}\p{N}])`,
  ].join('|'),
  'giu',
);

const normalizar = (texto: string): string =>
  texto.normalize('NFKC').replace(INVISIBLES, '').replace(MARCAS_EN_DIGITOS, '');

/** Sustituye correos y, fuera de las referencias, números largos. */
function sustituir(texto: string): { texto: string; ocultados: number } {
  let ocultados = 0;
  const ocultar = (marca: string) => () => {
    ocultados += 1;
    return marca;
  };
  const sinCorreos = texto.replace(CORREO, ocultar('[correo oculto]'));
  const numeros = (tramo: string) => tramo.replace(NUMERO, ocultar('[número oculto]'));

  let salida = '';
  let desde = 0;
  for (const referencia of sinCorreos.matchAll(REFERENCIAS)) {
    salida += numeros(sinCorreos.slice(desde, referencia.index)) + referencia[0];
    desde = referencia.index + referencia[0].length;
  }
  return { texto: salida + numeros(sinCorreos.slice(desde)), ocultados };
}

export const tieneDatosPersonales = (texto: string): boolean => sustituir(normalizar(texto)).ocultados > 0;

/** Sin hallazgos, el texto sale idéntico; con ellos, sale normalizado y con una marca en su lugar. */
export function depurar(texto: string): { texto: string; ocultados: number } {
  const resultado = sustituir(normalizar(texto));
  return resultado.ocultados > 0 ? resultado : { texto, ocultados: 0 };
}
