'use client';

// Una parte de prueba en cada sitio del marco. Todos los datos son ficticios.
import { type ReactNode, useState } from 'react';
import { useFiltros } from '../../../ui/filtros-compartidos';
import { Marco } from '../../../ui/marco';
import { PanelLateral, Ventana } from '../../../ui/panel';
import { type Relacionado, usePaneles } from '../../../ui/paneles';
import { ProveedorBase } from '../../../ui/proveedor-base';

const BOTON = 'cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[13px]';

/** Donde un lote pondría su canal en vivo: no debe volver a montarse al usar el marco. */
function Envoltorio({ children }: { children: ReactNode }) {
  // Cambia solo si se vuelve a montar.
  const [montaje] = useState(() => Math.random().toString(36).slice(2));
  return (
    <>
      {children}
      <p className="px-4 text-xs">
        Montaje: <span data-montaje>{montaje}</span>
      </p>
    </>
  );
}

function Filtrar() {
  const { hayFiltros, aplicar, buscar, limpiar } = useFiltros();
  return (
    <button
      type="button"
      className={BOTON}
      onClick={() => {
        if (hayFiltros) return limpiar();
        aplicar({ modulo: 'SWI' });
        buscar('#4812');
      }}
    >
      Filtrar
    </button>
  );
}

function Vista({ nombre }: { nombre: string }) {
  const { busqueda } = useFiltros();
  const { abrirAuditoria } = usePaneles();
  return (
    <div className="space-y-3">
      <p>Vista de prueba: {nombre}</p>
      <p data-busqueda>{busqueda}</p>
      <button
        type="button"
        className={BOTON}
        onClick={() => abrirAuditoria('EXP-1', [{ codigo: 'EXP-2', etiqueta: 'Ficticio' }])}
      >
        Auditar
      </button>
    </div>
  );
}

function BotonAlertas() {
  const { abrirAlertas } = usePaneles();
  return (
    <button type="button" className={BOTON} onClick={abrirAlertas}>
      Ver alertas
    </button>
  );
}

function BotonReporte() {
  const { abrirReporte } = usePaneles();
  return (
    <button type="button" className={BOTON} onClick={abrirReporte}>
      Ver reporte
    </button>
  );
}

function Alertas() {
  const { cerrar, abrirAuditoria } = usePaneles();
  return (
    <PanelLateral titulo="Panel de alertas de prueba" ancho="alertas" alCerrar={cerrar}>
      <p>Panel de alertas de prueba</p>
      <button type="button" className={BOTON} onClick={() => abrirAuditoria('EXP-9')}>
        Auditar desde aquí
      </button>
    </PanelLateral>
  );
}

function Auditoria({ codigo, relacionados }: { codigo: string; relacionados: Relacionado[] }) {
  const { cerrar, abrirReporte } = usePaneles();
  return (
    <PanelLateral titulo="Auditoría de prueba" ancho="auditoria" alCerrar={cerrar}>
      <p>Código {codigo}</p>
      {relacionados.map((uno) => (
        <p key={uno.codigo}>
          Relacionado {uno.codigo} ({uno.etiqueta})
        </p>
      ))}
      <button type="button" className={BOTON} onClick={abrirReporte}>
        Ver reporte desde aquí
      </button>
    </PanelLateral>
  );
}

function Reporte() {
  const { cerrar } = usePaneles();
  return (
    <Ventana titulo="Reporte de prueba" alCerrar={cerrar}>
      <p>Reporte de prueba</p>
    </Ventana>
  );
}

export function MarcoDePrueba() {
  return (
    <ProveedorBase>
      <Envoltorio>
        <Marco
          vistas={{
            resumen: <Vista nombre="resumen" />,
            equipo: <Vista nombre="equipo" />,
            modulos: <Vista nombre="modulos" />,
          }}
          indicadorSincronizacion={<span className="text-[13px] text-slate-600">Actualizado 14:50</span>}
          avisoSincronizacion={<p className="px-4 py-2 text-[13px]">Aviso de sincronización de prueba</p>}
          referenciaGlobal={<span>Referencia de prueba</span>}
          busqueda={<input aria-label="Búsqueda de prueba" className="h-8 w-48 rounded-lg border" />}
          botonFiltros={<Filtrar />}
          etiquetasActivas={<span>Etiquetas de prueba</span>}
          botonAlertas={<BotonAlertas />}
          botonExportar={<BotonReporte />}
          panelAlertas={<Alertas />}
          modalReporte={<Reporte />}
          panelAuditoria={(codigo, relacionados) => <Auditoria codigo={codigo} relacionados={relacionados} />}
        />
      </Envoltorio>
    </ProveedorBase>
  );
}
