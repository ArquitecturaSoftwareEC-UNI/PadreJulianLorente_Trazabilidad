import { textos } from '../textos/catalogo';

// Página neutra: la apariencia del prototipo llega en 005-ui-base.
export default function PaginaInicial() {
  return (
    <main className="inicio">
      <p className="institucion">{textos.inicio.institucion}</p>
      <h1>{textos.inicio.titulo}</h1>
      <p>{textos.inicio.descripcion}</p>
      <p className="estado">{textos.inicio.estado}</p>
    </main>
  );
}
