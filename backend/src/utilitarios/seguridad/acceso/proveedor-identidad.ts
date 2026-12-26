// Proveedor de identidad institucional con OIDC (specs/004-acceso-privacidad, research R-01 y R-07; D-02).
import { Inject, Injectable } from '@nestjs/common';
import * as oidc from 'openid-client';
import type {
  ConfiguracionAcceso,
  ConfiguracionEntorno,
} from '../../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../../plataformas/proveedores-externos/proveedores-externos.modulo';
import type { IngresoEnCurso } from '../sesion/almacen.puerto';

export class ErrorProveedorNoDisponible extends Error {}
export class ErrorIngresoRechazado extends Error {}

/** La biblioteca no distingue con un tipo «no responde» de «respondió mal»; a veces envuelve el error de la red. */
function noResponde(error: unknown): boolean {
  const { code, status, message, cause } = (error ?? {}) as {
    code?: unknown;
    status?: unknown;
    message?: unknown;
    cause?: { message?: unknown; status?: unknown };
  };
  // Por el texto y no por el tipo: el «TypeError» de la red puede venir de otro contexto de ejecución.
  if (message === 'fetch failed' || cause?.message === 'fetch failed') return true;
  if (code === 'OAUTH_TIMEOUT') return true;
  const estado = typeof status === 'number' ? status : cause?.status;
  return typeof estado === 'number' && estado >= 500;
}

/** Al cerrar, la persona no espera a un proveedor lento. */
const LIMITE_AL_CERRAR_MS = 1000;

@Injectable()
export class ProveedorIdentidad {
  private readonly acceso: ConfiguracionAcceso;
  private readonly local: boolean;
  private readonly limiteS: number;
  private descubierto?: Promise<oidc.Configuration>;

  constructor(@Inject(CONFIGURACION) configuracion: ConfiguracionEntorno) {
    // Solo se registra en la API, que no arranca sin estas variables.
    this.acceso = configuracion.acceso!;
    this.local = configuracion.ENTORNO === 'local';
    this.limiteS = Math.max(1, Math.ceil(configuracion.LIMITE_ESPERA_EXTERNA_MS / 1000));
  }

  /** La dirección a la que ir y lo que hay que recordar para aceptar el retorno. */
  async iniciar(): Promise<{ url: URL; ingreso: IngresoEnCurso }> {
    const configuracion = await this.descubrir();
    const ingreso = {
      state: oidc.randomState(),
      nonce: oidc.randomNonce(),
      verificador: oidc.randomPKCECodeVerifier(),
    };
    const url = oidc.buildAuthorizationUrl(configuracion, {
      redirect_uri: this.acceso.urlRetorno,
      scope: 'openid profile',
      state: ingreso.state,
      nonce: ingreso.nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(ingreso.verificador),
      code_challenge_method: 'S256',
      // Cada ingreso exige identificarse de nuevo, aunque el proveedor recuerde a la persona.
      prompt: 'login',
    });
    return { url, ingreso };
  }

  /** Los datos de la credencial, ya verificados: emisor, firma, destinatario, vigencia, «state» y «nonce». */
  async canjear(consulta: string, ingreso: IngresoEnCurso): Promise<object> {
    const configuracion = await this.descubrir();
    // La dirección de retorno sale de la configuración, no de la petición recibida.
    const retorno = new URL(this.acceso.urlRetorno);
    retorno.search = consulta;
    try {
      const respuesta = await oidc.authorizationCodeGrant(configuracion, retorno, {
        pkceCodeVerifier: ingreso.verificador,
        expectedState: ingreso.state,
        expectedNonce: ingreso.nonce,
        idTokenExpected: true,
      });
      return respuesta.claims()!;
    } catch (error) {
      if (noResponde(error)) throw new ErrorProveedorNoDisponible();
      throw new ErrorIngresoRechazado();
    }
  }

  /**
   * Dónde cerrar también la sesión del proveedor, sin enviarle la credencial de identidad; «null» si no lo ofrece o no
   * responde a tiempo: la sesión de la plataforma ya quedó cerrada.
   */
  async urlCierre(): Promise<string | null> {
    let limite: NodeJS.Timeout | undefined;
    const sinEspera = new Promise<never>((_, rechazar) => {
      limite = setTimeout(() => rechazar(new ErrorProveedorNoDisponible()), LIMITE_AL_CERRAR_MS);
    });
    try {
      const configuracion = await Promise.race([this.descubrir(), sinEspera]);
      if (!configuracion.serverMetadata().end_session_endpoint) return null;
      const retorno = { post_logout_redirect_uri: this.acceso.urlWeb };
      return oidc.buildEndSessionUrl(configuracion, retorno).toString();
    } catch {
      return null;
    } finally {
      clearTimeout(limite);
    }
  }

  /** El emisor se consulta en el primer ingreso, no al arrancar; si falla, se reintenta en el siguiente. */
  private descubrir(): Promise<oidc.Configuration> {
    this.descubierto ??= this.consultarEmisor().catch(() => {
      this.descubierto = undefined;
      throw new ErrorProveedorNoDisponible();
    });
    return this.descubierto;
  }

  private async consultarEmisor(): Promise<oidc.Configuration> {
    const { emisor, idCliente, secretoCliente } = this.acceso;
    const configuracion = await oidc.discovery(
      new URL(emisor),
      idCliente,
      undefined,
      secretoCliente ? oidc.ClientSecretPost(secretoCliente) : oidc.None(),
      { timeout: this.limiteS, ...(this.local && { execute: [oidc.allowInsecureRequests] }) },
    );
    // Sin esto, la biblioteca no verifica la firma de la credencial de identidad.
    oidc.enableNonRepudiationChecks(configuracion);
    return configuracion;
  }
}
