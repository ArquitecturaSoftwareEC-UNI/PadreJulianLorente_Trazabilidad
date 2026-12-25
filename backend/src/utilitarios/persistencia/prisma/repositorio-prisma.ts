// Implementación real sobre PostgreSQL. Traduce los códigos de negocio de los registros a las llaves internas.
import { Prisma, type PrismaClient } from '@prisma/client';
import { ErrorConflictoConsolidacion, ErrorReferenciaInexistente } from '../errores';
import type { FiltroExpedientes, IRepositorioConsolidado, Pagina, Repositorios } from '../repositorio.puerto';
import {
  type CriterioGenerico,
  exigirRango,
  type Fila,
  llaveDe,
  type NombreTabla,
  type Referencia,
  soloCampos,
  TABLAS,
} from '../tablas';

/** Un lote de consolidación de 5.000 registros cabe de sobra. */
const PLAZO_LOTE_MS = 60_000;

type Cliente = Prisma.TransactionClient;
interface Delegado {
  findFirst(argumentos: object): Promise<Fila | null>;
  findMany(argumentos: object): Promise<Fila[]>;
  create(argumentos: object): Promise<unknown>;
  update(argumentos: object): Promise<unknown>;
}

const delegado = (db: Cliente, nombre: NombreTabla) =>
  (db as unknown as Record<string, Delegado>)[TABLAS[nombre].modelo];

const referenciaDe = (nombre: NombreTabla, campo: string): Referencia | undefined =>
  TABLAS[nombre].referencias.find((referencia) => campo in referencia.campos);

/** Igualdades sobre campos del registro, expresadas como filtro de la base. */
function donde(nombre: NombreTabla, igual: Fila): Fila {
  const filtro: Fila = {};
  for (const [campo, valor] of Object.entries(igual)) {
    if (valor === undefined) continue;
    const referencia = referenciaDe(nombre, campo);
    if (!referencia) filtro[campo] = valor;
    else if (valor === null) filtro[referencia.columna] = null;
    else {
      filtro[referencia.relacion] = {
        ...(filtro[referencia.relacion] as Fila | undefined),
        ...donde(referencia.tabla, { [referencia.campos[campo]]: valor }),
      };
    }
  }
  return filtro;
}

/** Lo que hay que pedir para reconstruir esos campos, con los códigos de las relaciones. */
function seleccion(nombre: NombreTabla, campos: readonly string[]): Fila {
  const pedido: Fila = {};
  for (const campo of campos) if (!referenciaDe(nombre, campo)) pedido[campo] = true;
  for (const referencia of TABLAS[nombre].referencias) {
    const referidos = campos.filter((c) => c in referencia.campos).map((c) => referencia.campos[c]);
    if (referidos.length) pedido[referencia.relacion] = { select: seleccion(referencia.tabla, referidos) };
  }
  return pedido;
}

function valorDe(nombre: NombreTabla, fila: Fila, campo: string): unknown {
  const referencia = referenciaDe(nombre, campo);
  if (!referencia) {
    const valor = fila[campo];
    return Prisma.Decimal.isDecimal(valor) ? Number(valor) : valor;
  }
  const referida = fila[referencia.relacion] as Fila | null;
  return referida ? valorDe(referencia.tabla, referida, referencia.campos[campo]) : null;
}

const mismoValor = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;

/** Las columnas a escribir: los campos propios y la llave interna de cada registro referido. */
async function columnas(db: Cliente, nombre: NombreTabla, datos: Fila): Promise<Fila> {
  const escritura = Object.fromEntries(
    Object.entries(datos).filter(([campo]) => !referenciaDe(nombre, campo)),
  );
  for (const referencia of TABLAS[nombre].referencias) {
    const propios = Object.keys(referencia.campos);
    if (propios.every((campo) => datos[campo] === null)) {
      escritura[referencia.columna] = null;
      continue;
    }
    const buscado = Object.fromEntries(propios.map((campo) => [referencia.campos[campo], datos[campo]]));
    const referida = propios.some((campo) => datos[campo] === null)
      ? null
      : await delegado(db, referencia.tabla).findFirst({
          where: donde(referencia.tabla, buscado),
          select: { id: true },
        });
    if (!referida) throw new ErrorReferenciaInexistente(nombre, propios);
    escritura[referencia.columna] = referida.id;
  }
  return escritura;
}

/** Errores de la base sin su detalle, que puede llevar valores de los datos. Los de conexión pasan como están. */
function traducir(error: unknown, nombre: NombreTabla): unknown {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2003') return new ErrorReferenciaInexistente(nombre);
    if (['P2000', 'P2002', 'P2004', 'P2011', 'P2020', 'P2025'].includes(error.code)) {
      return new ErrorConflictoConsolidacion(nombre);
    }
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    return new ErrorConflictoConsolidacion(nombre, 'registro mal formado');
  }
  if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    // SQLSTATE 22 (dato no representable) y 23 (regla de integridad).
    if (/code: "2[23]/.test(error.message)) {
      return new ErrorConflictoConsolidacion(nombre, /constraint \\?"(\w+)/.exec(error.message)?.[1]);
    }
  }
  return error;
}

/** Filtros de «filtrar»; los reemplazados nunca salen. */
function filtroDeExpedientes({ codigoDesarrollador, codigoModulo, etapa, periodo }: FiltroExpedientes): Fila {
  const condiciones: Fila[] = [{ reemplazadoPorId: null }];
  if (codigoDesarrollador !== undefined) {
    const persona = { desarrollador: { codigoDesarrollador } };
    condiciones.push({
      OR: [
        { tarea: { desarrolladorAsignado: { codigoDesarrollador } } },
        {
          tareaIssueId: null,
          OR: [
            { actividades: { some: { participantes: { some: { rol: 'autor', ...persona } } } } },
            { incidentes: { some: persona } },
          ],
        },
      ],
    });
  }
  if (codigoModulo !== undefined) condiciones.push({ modulo: { codigoModulo } });
  if (etapa !== undefined) condiciones.push({ tarea: { etapaActual: etapa } });
  if (periodo?.desde || periodo?.hasta) {
    const abierto: Fila[] = [];
    if (periodo.hasta) abierto.push({ fechaHoraIngreso: { lte: periodo.hasta } });
    if (periodo.desde)
      abierto.push({ OR: [{ fechaHoraSalida: null }, { fechaHoraSalida: { gte: periodo.desde } }] });
    condiciones.push({ hitos: { some: { AND: abierto } } });
  }
  return { AND: condiciones };
}

function crearRepositorio(cliente: () => Cliente, nombre: NombreTabla, alFallar: (error: unknown) => void) {
  const definicion = TABLAS[nombre];
  const select = {
    ...seleccion(nombre, definicion.campos),
    id: true,
    creadoEn: true,
    ...(definicion.actualizable && { actualizadoEn: true }),
  };

  const aRegistro = (fila: Fila): Fila => ({
    ...Object.fromEntries(definicion.campos.map((campo) => [campo, valorDe(nombre, fila, campo)])),
    creadoEn: fila.creadoEn,
    ...(definicion.actualizable && { actualizadoEn: fila.actualizadoEn }),
  });
  const operar = async <T>(trabajo: (db: Cliente) => Promise<T>): Promise<T> => {
    try {
      return await trabajo(cliente());
    } catch (causa) {
      const error = traducir(causa, nombre);
      alFallar(error);
      throw error;
    }
  };
  const buscarFila = (db: Cliente, igual: Fila) =>
    delegado(db, nombre).findFirst({ where: donde(nombre, igual), select });
  const listarDonde = async (db: Cliente, where: Fila, pagina?: Pagina) => {
    const filas = await delegado(db, nombre).findMany({
      where,
      select,
      // Los identificadores (uuid v7) desempatan los registros creados en la misma transacción.
      orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
      skip: pagina?.saltar,
      take: pagina?.limite,
    });
    return filas.map(aRegistro);
  };

  const lectura = {
    buscar: (clave: unknown) =>
      operar(async (db) => {
        const fila = await buscarFila(db, llaveDe(nombre, clave));
        return fila ? aRegistro(fila) : null;
      }),
    listar: async (criterio: CriterioGenerico = {}, pagina?: Pagina) => {
      const rangos = Object.entries(criterio.rangos ?? {});
      rangos.forEach(([, rango]) => exigirRango(rango));
      const igual = criterio.igual ?? {};
      const condiciones: Fila[] = [
        donde(nombre, igual),
        ...rangos.map(([campo, { desde, hasta }]) =>
          desde || hasta ? { [campo]: { gte: desde, lte: hasta } } : {},
        ),
      ];
      if (nombre === 'expedientes' && !('codigoExpedienteReemplazo' in igual)) {
        condiciones.push({ reemplazadoPorId: null });
      }
      return operar((db) => listarDonde(db, { AND: condiciones }, pagina));
    },
  };

  if (definicion.soloInsercion) {
    return {
      ...lectura,
      insertar: (registro: object) =>
        operar(async (db) => {
          const datos = soloCampos(nombre, registro);
          // Se consulta antes: en PostgreSQL un choque de unicidad anularía la transacción.
          for (const unica of [definicion.llave, ...definicion.otrasUnicas]) {
            const igual = Object.fromEntries(unica.map((campo) => [campo, datos[campo]]));
            if (await buscarFila(db, igual)) return false;
          }
          await delegado(db, nombre).create({ data: await columnas(db, nombre, datos) });
          return true;
        }),
    };
  }

  return {
    ...lectura,
    guardar: (registro: object) =>
      operar(async (db) => {
        const datos = soloCampos(nombre, registro);
        const actual = await buscarFila(db, llaveDe(nombre, datos));
        if (actual) {
          // Sin cambios no se escribe, para no mover «actualizado_en».
          const guardado = aRegistro(actual);
          if (definicion.campos.every((campo) => mismoValor(guardado[campo], datos[campo]))) return;
          await delegado(db, nombre).update({
            where: { id: actual.id },
            data: await columnas(db, nombre, datos),
          });
          return;
        }
        await delegado(db, nombre).create({ data: await columnas(db, nombre, datos) });
      }),
    ...(nombre === 'expedientes' && {
      filtrar: async (filtro: FiltroExpedientes, pagina?: Pagina) => {
        exigirRango(filtro.periodo);
        return operar((db) => listarDonde(db, filtroDeExpedientes(filtro), pagina));
      },
    }),
  };
}

const crearRepositorios = (cliente: () => Cliente, alFallar: (error: unknown) => void) =>
  Object.fromEntries(
    (Object.keys(TABLAS) as NombreTabla[]).map((nombre) => [
      nombre,
      crearRepositorio(cliente, nombre, alFallar),
    ]),
  ) as unknown as Repositorios;

export class RepositorioConsolidadoPrisma implements IRepositorioConsolidado {
  readonly repositorios: Repositorios;

  /** El cliente se pide al usarlo, para que los procesos arranquen sin base. */
  constructor(private readonly cliente: () => PrismaClient) {
    this.repositorios = crearRepositorios(cliente, () => undefined);
  }

  enTransaccion<T>(trabajo: (repositorios: Repositorios) => Promise<T>): Promise<T> {
    return this.cliente().$transaction(
      async (tx) => {
        // PostgreSQL convierte en «rollback» silencioso el «commit» de una transacción con un error: si el trabajo
        // lo ignora, hay que lanzarlo igualmente.
        let fallo: unknown;
        const repositorios = crearRepositorios(
          () => tx,
          (error) => (fallo ??= error),
        );
        try {
          const resultado = await trabajo(repositorios);
          if (fallo) throw fallo;
          return resultado;
        } catch (error) {
          throw fallo ?? error;
        }
      },
      { timeout: PLAZO_LOTE_MS },
    );
  }
}
