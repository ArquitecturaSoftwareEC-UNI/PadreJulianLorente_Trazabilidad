'use client';

// Aviso breve del prototipo («toast-box»): uno a la vez, 4,2 s. Con un diálogo abierto se dibuja dentro de él: el
// resto de la página está inerte y ahí no se vería ni se anunciaría (research R-06).
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

const DURACION_MS = 4_200;

interface Aviso {
  mensaje: { texto: string } | null;
  mostrar: (texto: string) => void;
  /** Un diálogo abierto se apunta para dibujar el aviso; devuelve cómo borrarse. */
  abrirDialogo: () => () => void;
}

const Contexto = createContext<Aviso | null>(null);

function CajaAviso({ texto }: { texto: string | undefined }) {
  // La región existe siempre, para que el lector de pantalla anuncie lo que entra.
  return (
    <div aria-live="polite" className="fixed right-4 bottom-4 z-50">
      {texto && (
        <p
          data-aviso-breve
          className="max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-[13px] leading-relaxed text-white shadow-xl"
        >
          {texto}
        </p>
      )}
    </div>
  );
}

export function ProveedorAviso({ children }: { children: ReactNode }) {
  const [mensaje, setMensaje] = useState<Aviso['mensaje']>(null);
  const [dialogos, setDialogos] = useState(0);

  // Cada aviso es un objeto nuevo: repetir el mismo texto vuelve a contar.
  useEffect(() => {
    if (!mensaje) return;
    const temporizador = setTimeout(() => setMensaje(null), DURACION_MS);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const acciones = useMemo(
    () => ({
      mostrar: (texto: string) => setMensaje({ texto }),
      abrirDialogo: () => {
        setDialogos((abiertos) => abiertos + 1);
        return () => setDialogos((abiertos) => abiertos - 1);
      },
    }),
    [],
  );

  return (
    <Contexto.Provider value={{ mensaje, ...acciones }}>
      {children}
      {dialogos === 0 && <CajaAviso texto={mensaje?.texto} />}
    </Contexto.Provider>
  );
}

/** Para los diálogos: dibuja el aviso mientras estén abiertos. */
export function AvisoEnDialogo() {
  const aviso = useContext(Contexto);
  const abrirDialogo = aviso?.abrirDialogo;
  useLayoutEffect(() => abrirDialogo?.(), [abrirDialogo]);
  return <CajaAviso texto={aviso?.mensaje?.texto} />;
}

export function useAviso(): { mostrar: (texto: string) => void } {
  const aviso = useContext(Contexto);
  if (!aviso) throw new Error('«useAviso» solo funciona dentro de «ProveedorAviso»');
  return { mostrar: aviso.mostrar };
}
