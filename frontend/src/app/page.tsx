import { PuertaDeAcceso } from '../acceso/puerta-de-acceso';
import { textos } from '../textos/catalogo';

export default function PaginaInicial() {
  const { inicio } = textos;
  return (
    <PuertaDeAcceso>
      <main className="inicio">
        <p className="institucion">{inicio.institucion}</p>
        <h1>{inicio.titulo}</h1>
        <p>{inicio.descripcion}</p>
        <p className="estado">{inicio.estado}</p>
      </main>
    </PuertaDeAcceso>
  );
}
