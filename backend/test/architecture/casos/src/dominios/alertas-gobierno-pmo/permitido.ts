import { Injectable } from '@nestjs/common';
import { validar } from '../../utilitarios/validaciones/validar';
import { ejecucionTecnica } from '../ejecucion-tecnica/publico';
import { planificacionPoa } from '../planificacion-poa/publico';
import { trazabilidadMetricas } from '../trazabilidad-metricas/publico';

@Injectable()
export class Permitido {
  readonly origenes = [ejecucionTecnica, planificacionPoa, trazabilidadMetricas].filter(validar);
}
