'use client';

// Muestra de los filtros compartidos: un componente escribe y otro lee.
import { useFiltros } from '../../ui/filtros-compartidos';

const BOTON = 'cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px]';

function Escribe() {
  const { aplicar, quitar, buscar, limpiar } = useFiltros();
  const botones: [string, () => void][] = [
    ['Filtrar módulo', () => aplicar({ modulo: 'SWI' })],
    ['Filtrar etapa', () => aplicar({ etapa: '2_Desarrollo' })],
    ['Vaciar módulo', () => aplicar({ modulo: undefined })],
    ['Quitar etapa', () => quitar('etapa')],
    ['Quitar módulo', () => quitar('modulo')],
    ['Buscar texto', () => buscar('#4812')],
    ['Buscar espacios', () => buscar('   ')],
    ['Limpiar todo', limpiar],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {botones.map(([nombre, alPulsar]) => (
        <button key={nombre} type="button" className={BOTON} onClick={alPulsar}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

function Lee() {
  const { filtros, busqueda, hayFiltros } = useFiltros();
  return (
    <pre data-estado className="break-all whitespace-pre-wrap">
      {JSON.stringify({ filtros, busqueda, hayFiltros })}
    </pre>
  );
}

export function Conexiones() {
  return (
    <section data-muestra="conexiones" className="space-y-2">
      <Escribe />
      <Lee />
    </section>
  );
}
