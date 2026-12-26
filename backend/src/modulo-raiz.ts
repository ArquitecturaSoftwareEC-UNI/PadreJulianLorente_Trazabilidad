// Registra una vez todos los módulos, para que ningún lote tenga que editar este archivo (FR-001).
import { type DynamicModule, Module } from '@nestjs/common';
import { ModuloAlertasYGobiernoPMO } from './dominios/alertas-gobierno-pmo/alertas-gobierno-pmo.modulo';
import { ModuloEjecucionTecnica } from './dominios/ejecucion-tecnica/ejecucion-tecnica.modulo';
import { ModuloPlanificacionPOA } from './dominios/planificacion-poa/planificacion-poa.modulo';
import { ModuloTrazabilidadYMetricas } from './dominios/trazabilidad-metricas/trazabilidad-metricas.modulo';
import { EstadoControlador } from './estado.controlador';
import { ModuloPostgres } from './plataformas/postgres/postgres.modulo';
import type { ConfiguracionEntorno } from './plataformas/proveedores-externos/configuracion';
import { ModuloProveedoresExternos } from './plataformas/proveedores-externos/proveedores-externos.modulo';
import { ModuloValkeyRedis } from './plataformas/valkey-redis/valkey-redis.modulo';
import { ModuloAuditoria } from './utilitarios/auditoria/auditoria.modulo';
import { ModuloIntegracionExterna } from './utilitarios/integracion-externa/integracion-externa.modulo';
import { ModuloNotificaciones } from './utilitarios/notificaciones/notificaciones.modulo';
import { ModuloPersistencia } from './utilitarios/persistencia/persistencia.modulo';
import { ModuloReportes } from './utilitarios/reportes/reportes.modulo';
import { ModuloAcceso } from './utilitarios/seguridad/acceso/acceso.modulo';
import { ModuloSeguridad } from './utilitarios/seguridad/seguridad.modulo';
import { ModuloValidaciones } from './utilitarios/validaciones/validaciones.modulo';

@Module({
  imports: [
    ModuloPlanificacionPOA,
    ModuloEjecucionTecnica,
    ModuloTrazabilidadYMetricas,
    ModuloAlertasYGobiernoPMO,
    ModuloSeguridad,
    ModuloPersistencia,
    ModuloAuditoria,
    ModuloIntegracionExterna,
    ModuloNotificaciones,
    ModuloValidaciones,
    ModuloReportes,
    ModuloPostgres,
    ModuloValkeyRedis,
    ModuloProveedoresExternos,
  ],
  controllers: [EstadoControlador],
})
export class ModuloRaiz {
  /** La raíz con la configuración validada del proceso que arranca. El ingreso solo existe en la API. */
  static registrar(configuracion: ConfiguracionEntorno): DynamicModule {
    const acceso = configuracion.proceso === 'api' ? [ModuloAcceso] : [];
    return {
      module: ModuloRaiz,
      imports: [ModuloProveedoresExternos.registrar(configuracion), ...acceso],
    };
  }
}
