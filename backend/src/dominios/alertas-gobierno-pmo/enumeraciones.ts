export enum EstadoAlerta {
  Emitida = 'Emitida',
  EnSeguimiento = 'EnSeguimiento',
  Atendida = 'Atendida',
  Suprimida24h = 'Suprimida24h',
}

export enum MotivoAlerta {
  SobrecargaMayor40h = 'SobrecargaMayor40h',
  CertificacionMayor5Dias = 'CertificacionMayor5Dias',
  RetornoPorFallo = 'RetornoPorFallo',
  IncidentePrioridad1 = 'IncidentePrioridad1',
  CambioPrioridadProyecto = 'CambioPrioridadProyecto',
}

export enum CanalNotificacion {
  CanalMensajeriaCorporativo = 'CanalMensajeriaCorporativo',
  ServicioCorreoCorporativo = 'ServicioCorreoCorporativo',
}
