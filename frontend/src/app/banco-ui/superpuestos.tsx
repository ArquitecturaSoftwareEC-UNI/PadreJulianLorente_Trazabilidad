'use client';

// Muestras del panel, la ventana y el aviso breve.
import { useState } from 'react';
import { ProveedorAviso, useAviso } from '../../ui/aviso';
import { Desplegable } from '../../ui/desplegable';
import { PanelLateral, Ventana } from '../../ui/panel';

const BOTON = 'cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px]';

type Muestra = 'auditoria' | 'alertas' | 'ventana';

function Contenido() {
  const { mostrar } = useAviso();
  return (
    <div className="space-y-3 p-6">
      <p>Contenido de muestra</p>
      <button type="button" className={BOTON} onClick={() => mostrar('Aviso desde un panel')}>
        Avisar desde aquí
      </button>
    </div>
  );
}

function Botones() {
  const [abierta, setAbierta] = useState<Muestra>();
  const { mostrar } = useAviso();
  const cerrar = () => setAbierta(undefined);

  return (
    <section data-muestra="superpuestos" className="flex flex-wrap gap-2">
      <button type="button" className={BOTON} onClick={() => setAbierta('auditoria')}>
        Abrir panel de auditoría
      </button>
      <button type="button" className={BOTON} onClick={() => setAbierta('alertas')}>
        Abrir panel de alertas
      </button>
      <button type="button" className={BOTON} onClick={() => setAbierta('ventana')}>
        Abrir ventana
      </button>
      <button type="button" className={BOTON} onClick={() => mostrar('Primer aviso')}>
        Mostrar aviso
      </button>
      <button type="button" className={BOTON} onClick={() => mostrar('Segundo aviso')}>
        Mostrar otro aviso
      </button>
      <Desplegable boton="Desplegar a la izquierda" etiqueta="Muestra izquierda" alineado="izquierda">
        {() => <p>Contenido</p>}
      </Desplegable>
      <div className="ml-auto">
        <Desplegable boton="Desplegar a la derecha" etiqueta="Muestra derecha">
          {() => <p>Contenido</p>}
        </Desplegable>
      </div>

      {(abierta === 'auditoria' || abierta === 'alertas') && (
        <PanelLateral
          titulo={`Muestra de panel de ${abierta === 'auditoria' ? 'auditoría' : 'alertas'}`}
          ancho={abierta}
          alCerrar={cerrar}
          antetitulo="Antetítulo de muestra"
          subtitulo="Subtítulo de muestra"
          encabezado={<p className="border-b border-slate-200/70 px-6 py-2">Encabezado de muestra</p>}
          pie={<p>Pie de muestra</p>}
        >
          <Contenido />
        </PanelLateral>
      )}
      {abierta === 'ventana' && (
        <Ventana
          titulo="Muestra de ventana"
          subtitulo="Subtítulo de muestra"
          alCerrar={cerrar}
          pie={<p>Pie de muestra</p>}
        >
          <Contenido />
        </Ventana>
      )}
    </section>
  );
}

export function Superpuestos() {
  return (
    <ProveedorAviso>
      <Botones />
    </ProveedorAviso>
  );
}
