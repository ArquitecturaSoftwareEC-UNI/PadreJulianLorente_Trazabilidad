'use client';

// Muestras de las piezas comunes para sus pruebas. Todos los datos son ficticios.
import { type ReactNode, useState } from 'react';
import type { CodigoError } from '../../contratos';
import { textosDominio } from '../../textos/dominio';
import { Cargando, Fallo, Vacio } from '../../ui/estados';
import { fecha, fechaHora, hora, horas, porcentaje } from '../../ui/formato';

const INSTANTE = '2026-12-26T19:05:00Z';
const FORMATOS: [string, string][] = [
  ['horas', horas(12.5)],
  ['horas-cero', horas(0)],
  ['horas-vacio', horas(null)],
  ['porcentaje', porcentaje(85.44)],
  ['porcentaje-vacio', porcentaje(null)],
  ['fecha', fecha('2026-12-26')],
  ['fecha-vacio', fecha(null)],
  ['fecha-hora', fechaHora(INSTANTE)],
  ['fecha-hora-vacio', fechaHora(null)],
  ['hora', hora(INSTANTE)],
  ['hora-vacio', hora(null)],
];

const Muestra = ({ nombre, children }: { nombre: string; children: ReactNode }) => (
  <section data-muestra={nombre}>{children}</section>
);

export function Piezas() {
  const [ejecutada, setEjecutada] = useState(false);
  const [reintentos, setReintentos] = useState(0);

  return (
    <>
      <Muestra nombre="cargando">
        <Cargando />
      </Muestra>
      <Muestra nombre="vacio">
        <Vacio titulo="Sin resultados" />
      </Muestra>
      <Muestra nombre="vacio-accion">
        <Vacio
          titulo="Sin coincidencias"
          detalle="Ningún expediente coincide."
          accion={{ texto: 'Restablecer', alPulsar: () => setEjecutada(true) }}
        />
        {ejecutada && <p>Acción ejecutada</p>}
      </Muestra>
      {(Object.keys(textosDominio.errores) as CodigoError[]).map((codigo) => (
        <Muestra key={codigo} nombre={`fallo-${codigo}`}>
          <Fallo codigo={codigo} reintentar={() => setReintentos((previos) => previos + 1)} />
        </Muestra>
      ))}
      <Muestra nombre="fallo-sin-reintento">
        <Fallo codigo="servicio-no-disponible" />
      </Muestra>
      <p>
        Reintentos: <span data-reintentos>{reintentos}</span>
      </p>
      <Muestra nombre="formatos">
        <dl>
          {FORMATOS.map(([nombre, texto]) => (
            <div key={nombre} className="flex gap-2">
              <dt>{nombre}</dt>
              <dd data-formato={nombre}>{texto}</dd>
            </div>
          ))}
        </dl>
      </Muestra>
    </>
  );
}
