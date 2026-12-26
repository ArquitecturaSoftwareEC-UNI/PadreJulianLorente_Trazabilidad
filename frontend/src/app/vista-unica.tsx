'use client';

// Único sitio que junta la base con las áreas de los lotes (research R-02).
import { BotonAlertas, PanelAlertas } from '../alertas-reportes/alertas';
import { BotonExportar, ModalReporte } from '../alertas-reportes/reporte';
import { PanelAuditoria } from '../auditoria/panel-auditoria';
import { BotonFiltros } from '../filtros/boton-filtros';
import { Busqueda } from '../filtros/busqueda';
import { EtiquetasActivas } from '../filtros/etiquetas-activas';
import { AvisoSincronizacion } from '../tablero/aviso-sincronizacion';
import { IndicadorSincronizacion } from '../tablero/indicador-sincronizacion';
import { ProveedorTablero } from '../tablero/proveedor-tablero';
import { ReferenciaGlobal } from '../tablero/referencia-global';
import { VistaEquipo } from '../tablero/vista-equipo';
import { VistaModulos } from '../tablero/vista-modulos';
import { VistaResumen } from '../tablero/vista-resumen';
import { Marco } from '../ui/marco';
import { ProveedorBase } from '../ui/proveedor-base';

export function VistaUnica() {
  return (
    <ProveedorBase>
      <ProveedorTablero>
        <Marco
          vistas={{ resumen: <VistaResumen />, equipo: <VistaEquipo />, modulos: <VistaModulos /> }}
          indicadorSincronizacion={<IndicadorSincronizacion />}
          avisoSincronizacion={<AvisoSincronizacion />}
          referenciaGlobal={<ReferenciaGlobal />}
          busqueda={<Busqueda />}
          botonFiltros={<BotonFiltros />}
          etiquetasActivas={<EtiquetasActivas />}
          botonAlertas={<BotonAlertas />}
          botonExportar={<BotonExportar />}
          panelAlertas={<PanelAlertas />}
          modalReporte={<ModalReporte />}
          panelAuditoria={(codigo, relacionados) => (
            <PanelAuditoria codigo={codigo} relacionados={relacionados} />
          )}
        />
      </ProveedorTablero>
    </ProveedorBase>
  );
}
