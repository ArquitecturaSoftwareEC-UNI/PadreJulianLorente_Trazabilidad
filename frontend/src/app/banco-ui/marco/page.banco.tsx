// El marco con partes de prueba: no depende de lo que entreguen los lotes (FR-021).
import { PuertaDeAcceso } from '../../../acceso/puerta-de-acceso';
import { MarcoDePrueba } from './marco-de-prueba';

export default function BancoDelMarco() {
  return (
    <PuertaDeAcceso>
      <MarcoDePrueba />
    </PuertaDeAcceso>
  );
}
