// Un error solo lleva un código estable: sin texto, traza ni datos (RNF-002, FR-009; research R-05). Para responder
// con un código acordado, lance «new HttpException({ codigo }, estado)».
import type { ServerResponse } from 'node:http';
import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { CODIGOS_ERROR, type CodigoError } from '../../contratos/comun';

function codigoDe(error: HttpException): CodigoError | undefined {
  const cuerpo = error.getResponse();
  const codigo = typeof cuerpo === 'object' ? (cuerpo as { codigo?: unknown }).codigo : undefined;
  return CODIGOS_ERROR.find((conocido) => conocido === codigo);
}

/** El estado de un error del cliente: de Nest o del lector del cuerpo, que no usa sus clases. */
function estadoDe(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  const { status, expose } = (error ?? {}) as { status?: unknown; expose?: unknown };
  return expose === true && typeof status === 'number' ? status : 500;
}

@Catch()
export class FiltroErrores implements ExceptionFilter {
  private readonly registro = new Logger('Errores');

  catch(error: unknown, contexto: ArgumentsHost): void {
    const http = contexto.switchToHttp();
    const respuesta = http.getResponse<ServerResponse>();
    let estado = estadoDe(error);
    let codigo = error instanceof HttpException ? codigoDe(error) : undefined;

    if (!codigo && estado >= 400 && estado < 500) codigo = 'solicitud-invalida';
    if (!codigo) {
      estado = 503;
      codigo = 'servicio-no-disponible';
      // Solo la clase y la ruta declarada: el mensaje y la dirección pedida podrían llevar datos.
      const ruta = http.getRequest<{ route?: { path?: string } }>().route?.path ?? 'ruta desconocida';
      const clase = (error as object | undefined)?.constructor?.name ?? 'desconocido';
      this.registro.error(`Fallo inesperado (${clase}) en ${ruta}`);
    }

    // Un flujo ya empezado solo se puede cortar.
    if (respuesta.headersSent) {
      respuesta.end();
      return;
    }
    respuesta.writeHead(estado, { 'content-type': 'application/json; charset=utf-8' });
    respuesta.end(JSON.stringify({ codigo }));
  }
}
