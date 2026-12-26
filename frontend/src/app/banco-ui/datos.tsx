'use client';

// Muestras del acceso a datos y del canal en vivo. Las rutas «/api/muestra/*» solo existen en las pruebas.
import { useState } from 'react';
import { useSesion } from '../../acceso/contexto-sesion';
import { pedirApi } from '../../contratos/api';
import { codigoDeError, pedirDatos, useConsulta } from '../../ui/datos';
import { useEnVivo } from '../../ui/en-vivo';

const BOTON = 'cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px]';
const SALIDA = 'break-all whitespace-pre-wrap';

const Boton = ({ nombre, alPulsar }: { nombre: string; alPulsar: () => void }) => (
  <button type="button" className={BOTON} onClick={alPulsar}>
    {nombre}
  </button>
);

function Canal() {
  const [recibido, setRecibido] = useState<unknown[]>([]);
  useEnVivo('/api/muestra/eventos', {
    evento: 'actualizacion',
    alAbrir: () => setRecibido((previos) => [...previos, 'abierto']),
    alRecibir: (datos) => setRecibido((previos) => [...previos, datos]),
  });
  return (
    <pre data-canal className={SALIDA}>
      {JSON.stringify(recibido)}
    </pre>
  );
}

export function Datos() {
  const [ruta, setRuta] = useState<string | null>(null);
  const { datos, cargando, error, recargar } = useConsulta(ruta);
  const [envio, setEnvio] = useState('');
  const [descarga, setDescarga] = useState('');
  const [conCanal, setConCanal] = useState(false);
  const { cerrar } = useSesion();

  const enviar = async () =>
    setEnvio(
      JSON.stringify(
        await pedirDatos('/api/muestra/envio', { method: 'POST', cuerpo: { estado: 'Atendida' } }),
      ),
    );
  const descargar = async () => {
    const respuesta = await pedirApi('/api/muestra/archivo');
    setDescarga(respuesta.ok ? 'descargado' : await codigoDeError(respuesta));
  };

  return (
    <section data-muestra="datos" className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Boton nombre="Pedir A" alPulsar={() => setRuta('/api/muestra/a')} />
        <Boton nombre="Pedir B" alPulsar={() => setRuta('/api/muestra/b')} />
        <Boton nombre="Recargar" alPulsar={recargar} />
        <Boton nombre="Enviar" alPulsar={() => void enviar()} />
        <Boton nombre="Descargar" alPulsar={() => void descargar()} />
        <Boton nombre="Abrir canal" alPulsar={() => setConCanal(true)} />
        <Boton nombre="Cerrar sesión de prueba" alPulsar={cerrar} />
      </div>
      <pre data-consulta className={SALIDA}>
        {JSON.stringify({ datos, cargando, error })}
      </pre>
      <pre data-envio className={SALIDA}>
        {envio}
      </pre>
      <pre data-descarga className={SALIDA}>
        {descarga}
      </pre>
      {conCanal && <Canal />}
    </section>
  );
}
