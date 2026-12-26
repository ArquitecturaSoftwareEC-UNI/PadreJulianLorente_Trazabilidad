import { PuertaDeAcceso } from '../acceso/puerta-de-acceso';
import { VistaUnica } from './vista-unica';

export default function PaginaInicial() {
  return (
    <PuertaDeAcceso>
      <VistaUnica />
    </PuertaDeAcceso>
  );
}
