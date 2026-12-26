// Ingreso institucional (specs/004-acceso-privacidad/contracts/acceso.md, «Navegación»). Los registros llevan frases
// fijas: nunca la cuenta, el nombre, el código de ingreso ni los parámetros (FR-024).
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Controller, Get, Inject, Logger, Req, Res } from '@nestjs/common';
import type {
  ConfiguracionAcceso,
  ConfiguracionEntorno,
} from '../../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../../plataformas/proveedores-externos/proveedores-externos.modulo';
import { IRepositorioConsolidado } from '../../persistencia/repositorio.puerto';
import { huella, IAlmacenSesiones, VIDA_INGRESO_MS } from '../sesion/almacen.puerto';
import { cabeceraDeCookie, leerCookie } from '../sesion/cookies';
import { Publico } from '../sesion/decoradores';
import { ErrorIngresoRechazado, ProveedorIdentidad } from './proveedor-identidad';
import { type Identidad, identidadDe } from './rol';

/** Lo que la web traduce cuando el ingreso no termina bien. */
type Resultado = 'no-autorizado' | 'rechazado' | 'no-disponible';

const nuevoValor = (): string => randomBytes(32).toString('base64url');

@Publico()
@Controller('api/acceso')
export class AccesoControlador {
  private readonly registro = new Logger('Acceso');
  private readonly acceso: ConfiguracionAcceso;
  private readonly local: boolean;

  constructor(
    @Inject(CONFIGURACION) configuracion: ConfiguracionEntorno,
    private readonly proveedor: ProveedorIdentidad,
    @Inject(IAlmacenSesiones) private readonly almacen: IAlmacenSesiones,
    @Inject(IRepositorioConsolidado) private readonly consolidado: IRepositorioConsolidado,
  ) {
    this.acceso = configuracion.acceso!;
    this.local = configuracion.ENTORNO === 'local';
  }

  @Get('inicio')
  async iniciar(@Res() respuesta: ServerResponse): Promise<void> {
    try {
      const { url, ingreso } = await this.proveedor.iniciar();
      const valor = nuevoValor();
      await this.almacen.guardarIngreso(huella(valor), ingreso);
      const cookie = cabeceraDeCookie('ingreso', valor, {
        local: this.local,
        duracionS: VIDA_INGRESO_MS / 1000,
      });
      this.redirigir(respuesta, url.toString(), [cookie]);
    } catch {
      this.terminarSin(respuesta, 'no-disponible');
    }
  }

  @Get('retorno')
  async retornar(@Req() peticion: IncomingMessage, @Res() respuesta: ServerResponse): Promise<void> {
    try {
      const identidad = await this.identificar(peticion);
      if (identidad.resultado !== 'autorizada') {
        this.terminarSin(respuesta, identidad.resultado === 'sin-rol' ? 'no-autorizado' : 'rechazado');
        return;
      }
      const { usuarioInstitucional, nombre, rolAutorizado } = identidad;
      await this.registrarUsuario(usuarioInstitucional, rolAutorizado);
      const valor = nuevoValor();
      const ahora = Date.now();
      await this.almacen.crear(huella(valor), {
        usuarioInstitucional,
        nombre,
        rolAutorizado,
        ingresoEn: ahora,
        actividadEn: ahora,
      });
      this.registro.log('Ingreso aceptado');
      this.redirigir(respuesta, this.acceso.urlWeb, [
        cabeceraDeCookie('sesion', valor, { local: this.local }),
        this.retirarIngreso(),
      ]);
    } catch (error) {
      this.terminarSin(respuesta, error instanceof ErrorIngresoRechazado ? 'rechazado' : 'no-disponible');
    }
  }

  private async identificar(peticion: IncomingMessage): Promise<Identidad> {
    const valor = leerCookie(peticion.headers.cookie, 'ingreso', this.local);
    // Se consume antes de validar: cada ingreso se intenta una sola vez.
    const ingreso = valor ? await this.almacen.consumirIngreso(huella(valor)) : null;
    if (!ingreso) throw new ErrorIngresoRechazado();
    const { search } = new URL(peticion.url ?? '', this.acceso.urlRetorno);
    return identidadDe(await this.proveedor.canjear(search, ingreso), this.acceso);
  }

  /** Por su llave natural, sin pisar los filtros que la persona tenía (FR-004). */
  private async registrarUsuario(usuarioInstitucional: string, rolAutorizado: string): Promise<void> {
    await this.consolidado.enTransaccion(async ({ usuarios }) => {
      const previo = await usuarios.buscar(usuarioInstitucional);
      await usuarios.guardar({
        usuarioInstitucional,
        rolAutorizado,
        filtrosCombinadosActivos: previo?.filtrosCombinadosActivos ?? null,
      });
    });
  }

  private terminarSin(respuesta: ServerResponse, resultado: Resultado): void {
    this.registro.warn(`Ingreso sin sesión: ${resultado}`);
    const destino = new URL(this.acceso.urlWeb);
    destino.searchParams.set('acceso', resultado);
    // Sin la barra final que agrega «URL»: la web puede estar publicada en la raíz o bajo una ruta.
    const base = this.acceso.urlWeb;
    this.redirigir(respuesta, `${base}${destino.search}`, [this.retirarIngreso()]);
  }

  private retirarIngreso(): string {
    return cabeceraDeCookie('ingreso', '', { local: this.local, duracionS: 0 });
  }

  private redirigir(respuesta: ServerResponse, destino: string, cookies: string[]): void {
    respuesta.writeHead(302, { location: destino, 'set-cookie': cookies, 'cache-control': 'no-store' });
    respuesta.end();
  }
}
