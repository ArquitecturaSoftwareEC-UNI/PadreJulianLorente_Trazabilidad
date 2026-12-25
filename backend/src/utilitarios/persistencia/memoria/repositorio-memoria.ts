// Implementación en memoria para las pruebas de los lotes: mismas garantías que la real, sin base de datos.
import { ErrorConflictoConsolidacion, ErrorReferenciaInexistente } from '../errores';
import type {
  FiltroExpedientes,
  IRepositorioConsolidado,
  Pagina,
  Rango,
  Repositorios,
} from '../repositorio.puerto';
import {
  type CriterioGenerico,
  exigirRango,
  type Fila,
  llaveDe,
  type NombreTabla,
  soloCampos,
  TABLAS,
} from '../tablas';
import { REGLAS } from './reglas';

type Estado = Record<NombreTabla, Fila[]>;

const estadoVacio = () =>
  Object.fromEntries(Object.keys(TABLAS).map((nombre) => [nombre, []])) as unknown as Estado;

/** Copia sin referencias compartidas, para que quien lee no altere lo guardado. */
function copiar<T>(valor: T): T {
  if (valor instanceof Date) return new Date(valor.getTime()) as T;
  if (Array.isArray(valor)) return valor.map(copiar) as T;
  if (valor === null || typeof valor !== 'object') return valor;
  return Object.fromEntries(Object.entries(valor).map(([clave, v]) => [clave, copiar(v)])) as T;
}

const mismoValor = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;

const coincide = (fila: Fila, igual: Fila) =>
  Object.entries(igual).every(([campo, valor]) => valor === undefined || mismoValor(fila[campo], valor));

function enRango(valor: unknown, { desde, hasta }: Rango): boolean {
  if (!desde && !hasta) return true;
  if (!(valor instanceof Date)) return false;
  return (!desde || valor >= desde) && (!hasta || valor <= hasta);
}

const paginar = (filas: Fila[], pagina: Pagina = {}) => {
  const desde = pagina.saltar ?? 0;
  return filas.slice(desde, pagina.limite === undefined ? undefined : desde + pagina.limite);
};

function exigirReferencias(estado: Estado, nombre: NombreTabla, datos: Fila): void {
  for (const referencia of TABLAS[nombre].referencias) {
    const propios = Object.keys(referencia.campos);
    if (propios.every((campo) => datos[campo] === null)) continue;
    const buscado = Object.fromEntries(propios.map((campo) => [referencia.campos[campo], datos[campo]]));
    const completa = propios.every((campo) => datos[campo] !== null);
    if (!completa || !estado[referencia.tabla].some((fila) => coincide(fila, buscado))) {
      throw new ErrorReferenciaInexistente(nombre, propios);
    }
  }
}

/** «actual» es la fila que se está actualizando, si la hay. */
function exigirReglas(filas: Fila[], nombre: NombreTabla, datos: Fila, actual?: Fila): void {
  const rota = REGLAS[nombre]?.find(([, cumple]) => !cumple(datos));
  if (rota) throw new ErrorConflictoConsolidacion(nombre, rota[0]);

  const otras = filas.filter((fila) => fila !== actual);
  for (const unica of TABLAS[nombre].otrasUnicas) {
    // Como en SQL, los vacíos no chocan entre sí.
    if (unica.some((campo) => datos[campo] === null)) continue;
    if (otras.some((fila) => unica.every((campo) => mismoValor(fila[campo], datos[campo])))) {
      throw new ErrorConflictoConsolidacion(nombre, unica.join(', '));
    }
  }
  // Índice parcial: un solo hito abierto por expediente.
  if (
    nombre === 'hitos' &&
    datos.fechaHoraSalida === null &&
    otras.some((f) => f.codigoExpediente === datos.codigoExpediente && f.fechaHoraSalida === null)
  ) {
    throw new ErrorConflictoConsolidacion(nombre, 'un solo hito abierto');
  }
}

function filtrarExpedientes(estado: Estado, filtro: FiltroExpedientes): Fila[] {
  const { codigoDesarrollador, codigoModulo, etapa, periodo } = filtro;
  const tareaDe = (x: Fila) => estado.tareas.find((t) => t.codigoIssue === x.codigoIssue);
  const autorODelTicket = (x: Fila) =>
    estado.actividades.some(
      (a) =>
        a.codigoExpediente === x.codigoExpediente &&
        estado.participantes.some(
          (p) =>
            p.hashCommit === a.hashCommit &&
            p.rol === 'autor' &&
            p.codigoDesarrollador === codigoDesarrollador,
        ),
    ) ||
    estado.incidentes.some(
      (i) => i.codigoExpediente === x.codigoExpediente && i.codigoDesarrollador === codigoDesarrollador,
    );
  const abarca = (hito: Fila) =>
    (!periodo?.hasta || (hito.fechaHoraIngreso as Date) <= periodo.hasta) &&
    (!periodo?.desde || hito.fechaHoraSalida === null || (hito.fechaHoraSalida as Date) >= periodo.desde);

  return estado.expedientes.filter(
    (x) =>
      x.codigoExpedienteReemplazo === null &&
      (codigoModulo === undefined || x.codigoModulo === codigoModulo) &&
      (etapa === undefined || tareaDe(x)?.etapaActual === etapa) &&
      (codigoDesarrollador === undefined ||
        (x.codigoIssue === null
          ? autorODelTicket(x)
          : tareaDe(x)?.codigoDesarrolladorAsignado === codigoDesarrollador)) &&
      (!(periodo?.desde || periodo?.hasta) ||
        estado.hitos.some((h) => h.codigoExpediente === x.codigoExpediente && abarca(h))),
  );
}

function crearRepositorio(estado: () => Estado, nombre: NombreTabla, alFallar: (error: unknown) => void) {
  const definicion = TABLAS[nombre];
  const buscarFila = (clave: Fila) => estado()[nombre].find((fila) => coincide(fila, clave));
  const escribir = async <T>(trabajo: () => T): Promise<T> => {
    try {
      return trabajo();
    } catch (error) {
      alFallar(error);
      throw error;
    }
  };
  const insertarFila = (datos: Fila) => {
    const ahora = new Date();
    estado()[nombre].push({
      ...datos,
      creadoEn: ahora,
      ...(definicion.actualizable && { actualizadoEn: ahora }),
    });
  };

  const lectura = {
    buscar: async (clave: unknown) => copiar(buscarFila(llaveDe(nombre, clave)) ?? null),
    listar: async (criterio: CriterioGenerico = {}, pagina?: Pagina) => {
      const rangos = Object.entries(criterio.rangos ?? {});
      rangos.forEach(([, rango]) => exigirRango(rango));
      const igual = criterio.igual ?? {};
      const omitirReemplazados = nombre === 'expedientes' && !('codigoExpedienteReemplazo' in igual);
      const filas = estado()[nombre].filter(
        (fila) =>
          (!omitirReemplazados || fila.codigoExpedienteReemplazo === null) &&
          coincide(fila, igual) &&
          rangos.every(([campo, rango]) => enRango(fila[campo], rango)),
      );
      return copiar(paginar(filas, pagina));
    },
  };

  if (definicion.soloInsercion) {
    return {
      ...lectura,
      insertar: (registro: object) =>
        escribir(() => {
          const datos = copiar(soloCampos(nombre, registro));
          const unicas = [definicion.llave, ...definicion.otrasUnicas];
          const existe = estado()[nombre].some((fila) =>
            unicas.some((unica) => unica.every((campo) => mismoValor(fila[campo], datos[campo]))),
          );
          if (existe) return false;
          exigirReferencias(estado(), nombre, datos);
          exigirReglas(estado()[nombre], nombre, datos);
          insertarFila(datos);
          return true;
        }),
    };
  }

  return {
    ...lectura,
    guardar: (registro: object) =>
      escribir(() => {
        const datos = copiar(soloCampos(nombre, registro));
        const actual = buscarFila(llaveDe(nombre, datos));
        if (actual && definicion.campos.every((campo) => mismoValor(actual[campo], datos[campo]))) return;
        exigirReferencias(estado(), nombre, datos);
        exigirReglas(estado()[nombre], nombre, datos, actual);
        if (actual) Object.assign(actual, datos, { actualizadoEn: new Date() });
        else insertarFila(datos);
      }),
    ...(nombre === 'expedientes' && {
      filtrar: async (filtro: FiltroExpedientes, pagina?: Pagina) => {
        exigirRango(filtro.periodo);
        return copiar(paginar(filtrarExpedientes(estado(), filtro), pagina));
      },
    }),
  };
}

const crearRepositorios = (estado: () => Estado, alFallar: (error: unknown) => void) =>
  Object.fromEntries(
    (Object.keys(TABLAS) as NombreTabla[]).map((nombre) => [
      nombre,
      crearRepositorio(estado, nombre, alFallar),
    ]),
  ) as unknown as Repositorios;

/**
 * Las transacciones se ejecutan de una en una sobre una copia, que reemplaza al estado al terminar. No escriba fuera
 * de la transacción mientras hay una en curso: ese cambio se perdería.
 */
export class RepositorioConsolidadoMemoria implements IRepositorioConsolidado {
  private estado = estadoVacio();
  private cola: Promise<unknown> = Promise.resolve();
  readonly repositorios: Repositorios = crearRepositorios(
    () => this.estado,
    () => undefined,
  );

  enTransaccion<T>(trabajo: (repositorios: Repositorios) => Promise<T>): Promise<T> {
    const turno = this.cola.then(async () => {
      const borrador = copiar(this.estado);
      // Una escritura fallida anula el lote aunque el trabajo la ignore, como en PostgreSQL.
      let fallo: unknown;
      const repositorios = crearRepositorios(
        () => borrador,
        (error) => (fallo ??= error),
      );
      const resultado = await trabajo(repositorios);
      if (fallo) throw fallo;
      this.estado = borrador;
      return resultado;
    });
    this.cola = turno.catch(() => undefined);
    return turno;
  }
}
