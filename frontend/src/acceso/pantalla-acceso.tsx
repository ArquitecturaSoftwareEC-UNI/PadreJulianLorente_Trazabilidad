'use client';

// Pantalla de acceso como «screen-login» del prototipo, sin selector de perfil ni campos de credenciales (D-02).
import { useEffect, useState } from 'react';
import { urlApi } from '../contratos/api';
import { textos } from '../textos/catalogo';
import './acceso.css';

type Resultado = keyof typeof textos.acceso.avisos;

export function PantallaAcceso() {
  const { acceso } = textos;
  const [resultado, setResultado] = useState<Resultado>();

  // El sitio es estático: el resultado del ingreso solo se conoce en el navegador.
  useEffect(() => {
    const recibido = new URLSearchParams(window.location.search).get('acceso');
    if (recibido && Object.hasOwn(acceso.avisos, recibido)) setResultado(recibido as Resultado);
  }, [acceso]);

  const aviso = resultado && acceso.avisos[resultado];

  return (
    <main className="acceso">
      <div className="acceso-centro">
        <div className="acceso-marca">
          <div className="acceso-escudo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <span />
          </div>
          <div>
            <div className="acceso-entidad">{acceso.entidad}</div>
            <div className="acceso-sistema">{acceso.sistema}</div>
          </div>
        </div>

        <div className="acceso-tarjeta">
          <h1>{acceso.titulo}</h1>
          <p className="acceso-descripcion">{acceso.descripcion}</p>

          {aviso && (
            <div className="acceso-aviso" role="alert" data-aviso>
              <strong>{aviso.titulo}</strong>
              <p>{aviso.detalle}</p>
            </div>
          )}

          <button type="button" onClick={() => window.location.assign(urlApi('/api/acceso/inicio'))}>
            {acceso.boton}
          </button>

          <div className="acceso-garantias">
            <span>{acceso.cifrado}</span>
            <span>{acceso.proteccion}</span>
          </div>
        </div>
      </div>

      <footer>{acceso.pie}</footer>
    </main>
  );
}
