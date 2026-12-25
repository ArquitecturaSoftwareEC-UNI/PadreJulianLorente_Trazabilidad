// Control «fronteras» (specs/001-monorepo-calidad/contracts/controles.md). Sin dependencias.
// Uso: node .github/controles/fronteras.mjs [--rama <nombre>] [--base <ref>] [--autor <usuario>]
// Salida: 0 correcto, 1 archivos ajenos o nombre inválido, 2 no pudo comparar las ramas.
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const MAPA = '.github/controles/mapa-fronteras.json';
const LOTES = ['lote-1', 'lote-2', 'lote-3'];
const SPECS_DEL_LIDER = ['001', '002', '003', '004', '005'];
const SOLO_LECTURA = /^(docs|prototipo)\//;

const nombreDeLote = (lote) => `Lote ${lote.id.replace('lote-', '')}`;

/** Devuelve los defectos del mapa; una lista vacía significa que es válido. */
export function validarMapa(mapa) {
  const defectos = [];
  const exigir = (condicion, defecto) => condicion || defectos.push(defecto);
  const vistos = new Set();
  const sinRepetir = (tipo, valor) => {
    exigir(!vistos.has(`${tipo} ${valor}`), `${tipo} repetido: ${valor}`);
    vistos.add(`${tipo} ${valor}`);
  };
  const esRuta = (ruta) => typeof ruta === 'string' && !ruta.includes('\\') && !ruta.startsWith('/');

  exigir(typeof mapa.lider === 'string' && mapa.lider !== '', 'falta el Líder');
  for (const lote of mapa.lotes ?? []) {
    exigir(LOTES.includes(lote.id), `lote desconocido: ${lote.id}`);
    sinRepetir('lote', lote.id);
    exigir(typeof lote.duenio === 'string' && lote.duenio !== '', `falta el dueño de ${lote.id}`);
    for (const spec of lote.specs ?? []) {
      exigir(/^\d{3}$/.test(spec), `spec sin tres cifras: ${spec}`);
      sinRepetir('spec', spec);
    }
    for (const ruta of lote.rutas ?? []) {
      exigir(esRuta(ruta) && ruta.endsWith('/'), `ruta inválida: ${ruta}`);
      sinRepetir('ruta', ruta);
    }
  }
  for (const ruta of mapa.congelado ?? []) exigir(esRuta(ruta), `ruta congelada inválida: ${ruta}`);
  return defectos;
}

/** Lote dueño de un archivo, o «null» si es zona congelada. Gana el prefijo más largo (R-07). */
export function duenioDe(mapa, archivo) {
  const prefijos = [
    ...mapa.lotes.flatMap((lote) =>
      [...lote.rutas, ...lote.specs.map((spec) => `specs/${spec}-`)].map((prefijo) => ({ prefijo, lote })),
    ),
    ...mapa.congelado.map((prefijo) => ({ prefijo, lote: null })),
  ];
  const coincidencias = prefijos.filter(({ prefijo }) => archivo.startsWith(prefijo));
  coincidencias.sort((a, b) => b.prefijo.length - a.prefijo.length);
  return coincidencias[0]?.lote ?? null;
}

function nombresValidos(mapa, rama) {
  return [
    `Nombre de rama no reconocido: «${rama}». Nombres válidos:`,
    `- base/<texto>, o un spec de ${SPECS_DEL_LIDER[0]} a ${SPECS_DEL_LIDER.at(-1)} seguido de «-nombre»: solo el Líder.`,
    ...mapa.lotes.map(
      (lote) => `- ${nombreDeLote(lote)} (${lote.duenio}): ${lote.specs.join(', ')}, seguido de «-nombre».`,
    ),
  ];
}

/** Decide si una rama puede cambiar esos archivos. */
export function evaluar({ mapa, rama, autor, archivos }) {
  const resultado = (errores, avisos = []) => ({ correcto: errores.length === 0, errores, avisos });
  const spec = /^(\d{3})-./.exec(rama)?.[1];

  if (/^base\/./.test(rama) || SPECS_DEL_LIDER.includes(spec)) {
    if (autor && autor.toLowerCase() !== mapa.lider.toLowerCase()) {
      return resultado([`La rama ${rama} solo puede proponerla el Líder (${mapa.lider}), no ${autor}.`]);
    }
    const protegidos = archivos.filter((archivo) => SOLO_LECTURA.test(archivo));
    const aviso = `La rama ${rama} cambia archivos de solo lectura: ${protegidos.join(', ')}`;
    return resultado([], protegidos.length > 0 ? [aviso] : []);
  }

  const propio = mapa.lotes.find((lote) => lote.specs.includes(spec));
  if (!propio) return resultado(nombresValidos(mapa, rama));

  const ajenos = archivos.flatMap((archivo) => {
    const lote = duenioDe(mapa, archivo);
    if (lote?.id === propio.id) return [];
    const de = lote ? `${nombreDeLote(lote)}, ${lote.duenio}` : 'zona congelada, pídalo al Líder';
    return [`- ${archivo} → ${de}`];
  });
  if (ajenos.length === 0) return resultado([]);
  return resultado([
    `La rama ${rama} (${nombreDeLote(propio)}, ${propio.duenio}) cambia archivos que no le pertenecen:`,
    ...ajenos,
  ]);
}

function git(carpeta, ...argumentos) {
  return execFileSync('git', argumentos, {
    cwd: carpeta,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1e8,
  });
}

function intentar(accion) {
  try {
    return accion();
  } catch {
    return null;
  }
}

/** Cambios desde que la rama salió de la base, incluidos los que aún no se han confirmado. */
function archivosCambiados(raiz, bases) {
  // Con varias bases, Git compara contra su unión: lo que llegó desde cualquiera no es de la rama.
  const comun = git(raiz, 'merge-base', 'HEAD', ...bases).trim();
  const lista = [
    // Sin detectar movimientos: un archivo movido cuenta en origen y en destino.
    git(raiz, 'diff', '--name-only', '--no-renames', '-z', comun),
    git(raiz, 'ls-files', '--others', '--exclude-standard', '-z'),
  ].flatMap((salida) => salida.split('\0').filter(Boolean));
  return [...new Set(lista)].sort();
}

/** Rige el mapa de la base, para que una rama no pueda darse permisos; si aún no existe, el local. */
function leerMapa(raiz, bases) {
  for (const base of bases.toReversed()) {
    const texto = intentar(() => git(raiz, 'show', `${base}:${MAPA}`));
    if (texto !== null) return JSON.parse(texto);
  }
  return JSON.parse(readFileSync(join(import.meta.dirname, 'mapa-fronteras.json'), 'utf8'));
}

function principal() {
  const { values: opciones } = parseArgs({
    options: { rama: { type: 'string' }, base: { type: 'string' }, autor: { type: 'string' } },
  });
  const enCI = process.env.GITHUB_ACTIONS === 'true';

  const raiz = git(process.cwd(), 'rev-parse', '--show-toplevel').trim();
  const rama = opciones.rama ?? git(raiz, 'rev-parse', '--abbrev-ref', 'HEAD').trim();
  if (!opciones.rama && rama === 'main') {
    console.log('En «main» no hay rama que evaluar. Cree la rama del spec antes de confirmar cambios.');
    return 0;
  }

  const existe = (ref) => intentar(() => git(raiz, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`));
  const bases = opciones.base ? [opciones.base] : ['main', 'origin/main'].filter(existe);
  if (bases.length === 0) throw new Error('no existe «main» ni «origin/main»');
  const archivos = archivosCambiados(raiz, bases);

  const mapa = leerMapa(raiz, bases);
  const defectos = validarMapa(mapa);
  if (defectos.length > 0) throw new Error(`el mapa de fronteras es inválido: ${defectos.join('; ')}`);

  const { correcto, errores, avisos } = evaluar({ mapa, rama, autor: opciones.autor, archivos });
  if (!opciones.autor)
    console.log('Aviso: no se comprobó quién es el autor; solo se comprueba en la propuesta.');
  for (const aviso of avisos) console.log(`${enCI ? '::warning::' : 'AVISO: '}${aviso}`);
  if (correcto) console.log(`Fronteras correctas en la rama ${rama} (${archivos.length} archivos).`);
  else console.error(errores.join('\n'));
  return correcto ? 0 : 1;
}

const invocado = process.argv[1] && realpathSync.native(process.argv[1]);
if (invocado === realpathSync.native(import.meta.filename)) {
  try {
    process.exitCode = principal();
  } catch (error) {
    console.error(`No se pudieron comparar las ramas: ${error.message}`);
    process.exitCode = 2;
  }
}
