import type { Fuente } from '../../integracion-externa/contratos/puerto';

/** Aviso de que terminó una consolidación. Solo códigos y marcas de tiempo (contracts/eventos.md). */
export interface CicloConsolidadoEvento {
  tipo: 'CicloConsolidado';
  idCiclo: string; // marca del disparo; permite reconocer una entrega repetida
  consolidadoEn: string; // ISO 8601
  expedientes: string[]; // codigoExpediente que cambiaron
  desarrolladores: string[]; // codigoDesarrollador
  proyectos: string[]; // codigoPoa
  modulos: string[]; // codigoModulo
  retornosNuevos: string[]; // codigoRetorno (RF-015, RF-031)
  prioridadesCambiadas: string[]; // codigoPoa (RF-025)
  fuentesConRespaldo: Fuente[];
}

/** Copia con los campos declarados y nada más: lo que sobre no llega a viajar. */
export function soloElAviso(evento: CicloConsolidadoEvento): CicloConsolidadoEvento {
  return {
    tipo: evento.tipo,
    idCiclo: evento.idCiclo,
    consolidadoEn: evento.consolidadoEn,
    expedientes: [...evento.expedientes],
    desarrolladores: [...evento.desarrolladores],
    proyectos: [...evento.proyectos],
    modulos: [...evento.modulos],
    retornosNuevos: [...evento.retornosNuevos],
    prioridadesCambiadas: [...evento.prioridadesCambiadas],
    fuentesConRespaldo: [...evento.fuentesConRespaldo],
  };
}
