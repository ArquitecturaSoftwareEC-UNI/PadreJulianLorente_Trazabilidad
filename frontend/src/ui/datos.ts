'use client';

// La única forma de pedir datos (specs/005, research R-04), sobre «pedirApi», que ya gestiona la sesión. Todo fallo
// sale como un código del contrato; lo desconocido, como «servicio-no-disponible».
import { useCallback, useEffect, useState } from 'react';
import type { CodigoError } from '../contratos';
import { pedirApi } from '../contratos/api';
import { textosDominio } from '../textos/dominio';

const NO_DISPONIBLE: CodigoError = 'servicio-no-disponible';

/** El código de una respuesta fallida; sirve también para las descargas hechas con «pedirApi». */
export async function codigoDeError(respuesta: Response): Promise<CodigoError> {
  try {
    const { codigo } = (await respuesta.json()) as { codigo?: string };
    return codigo && Object.hasOwn(textosDominio.errores, codigo) ? (codigo as CodigoError) : NO_DISPONIBLE;
  } catch {
    return NO_DISPONIBLE;
  }
}

export type Resultado<T> = { datos: T } | { codigo: CodigoError };

export async function pedirDatos<T>(
  ruta: string,
  { method, cuerpo, signal }: { method?: string; cuerpo?: unknown; signal?: AbortSignal } = {},
): Promise<Resultado<T>> {
  try {
    const conCuerpo =
      cuerpo === undefined
        ? {}
        : { body: JSON.stringify(cuerpo), headers: { 'content-type': 'application/json' } };
    const respuesta = await pedirApi(ruta, { method, signal, ...conCuerpo });
    if (!respuesta.ok) return { codigo: await codigoDeError(respuesta) };
    return { datos: (await respuesta.json()) as T };
  } catch {
    return { codigo: NO_DISPONIBLE };
  }
}

export interface Consulta<T> {
  datos: T | null;
  cargando: boolean;
  error: CodigoError | null;
  recargar: () => void;
}

/**
 * Los datos de una ruta («null» = no pedir nada). Una recarga fallida conserva los últimos; al cambiar de ruta se
 * descartan, porque eran de otra cosa. La petición reemplazada o la de una vista desmontada se cancela.
 */
export function useConsulta<T>(ruta: string | null): Consulta<T> {
  const [estado, setEstado] = useState<Omit<Consulta<T>, 'recargar'> & { ruta: string | null }>({
    ruta: null,
    datos: null,
    cargando: false,
    error: null,
  });
  const [vuelta, setVuelta] = useState(0);
  const recargar = useCallback(() => setVuelta((previa) => previa + 1), []);

  useEffect(() => {
    if (ruta === null) return;
    const control = new AbortController();
    setEstado((previo) => ({
      ruta,
      datos: previo.ruta === ruta ? previo.datos : null,
      cargando: true,
      error: null,
    }));
    void pedirDatos<T>(ruta, { signal: control.signal }).then((resultado) => {
      if (control.signal.aborted) return;
      setEstado((previo) =>
        'datos' in resultado
          ? { ruta, datos: resultado.datos, cargando: false, error: null }
          : { ruta, datos: previo.datos, cargando: false, error: resultado.codigo },
      );
    });
    return () => control.abort();
  }, [ruta, vuelta]);

  if (ruta === null) return { datos: null, cargando: false, error: null, recargar };
  // Entre el cambio de ruta y el efecto, lo guardado todavía es de la anterior.
  if (estado.ruta !== ruta) return { datos: null, cargando: true, error: null, recargar };
  return { datos: estado.datos, cargando: estado.cargando, error: estado.error, recargar };
}
