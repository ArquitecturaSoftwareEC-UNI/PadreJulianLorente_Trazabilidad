// Banco de pruebas de las piezas comunes: solo existe con BANCO_UI=si (specs/005, research R-08).
import { PuertaDeAcceso } from '../../acceso/puerta-de-acceso';
import { Piezas } from './piezas';
import { Superpuestos } from './superpuestos';

export default function BancoDePruebas() {
  return (
    <PuertaDeAcceso>
      <main className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-7 sm:px-6">
        <h1 className="text-base font-semibold text-slate-950">Banco de pruebas</h1>
        <Superpuestos />
        <Piezas />
      </main>
    </PuertaDeAcceso>
  );
}
