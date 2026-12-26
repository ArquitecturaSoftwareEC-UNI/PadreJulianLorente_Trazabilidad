import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { SesionDeGestion } from './sesion-de-gestion';

export type { SesionDeGestion } from './sesion-de-gestion';

export const ES_PUBLICA = 'ruta-publica';

/** Sin sesión. Solo para el estado del proceso, el ingreso y el cierre: una prueba de arquitectura lo exige. */
export const Publico = () => SetMetadata(ES_PUBLICA, true);

export interface PeticionConSesion {
  sesion?: SesionDeGestion;
}

/** La sesión de quien pide, puesta por la guardia. */
export const SesionActual = createParamDecorator(
  (_: unknown, contexto: ExecutionContext) => contexto.switchToHttp().getRequest<PeticionConSesion>().sesion,
);
