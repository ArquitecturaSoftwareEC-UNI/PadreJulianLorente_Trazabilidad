'use client';

// Sin sesión no se monta nada de lo que envuelve: al cerrar o vencer, los datos desaparecen de la pantalla.
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import type { Sesion } from '../contratos';
import { alPerderSesion } from '../contratos/api';
import { textos } from '../textos/catalogo';
import './acceso.css';
import { ContextoSesion } from './contexto-sesion';
import { PantallaAcceso } from './pantalla-acceso';
import { alVencer, cerrarSesion, consultarSesion, vigilarActividad, vigilarOtrasPestanas } from './sesion';

export function PuertaDeAcceso({ children }: { children: ReactNode }) {
  const { acceso } = textos;
  // «undefined»: todavía no se sabe.
  const [sesion, setSesion] = useState<Sesion | null>();
  const [sinCerrar, setSinCerrar] = useState(false);
  const activa = Boolean(sesion);

  const comprobar = useCallback(() => void consultarSesion().then(setSesion), []);

  useEffect(() => {
    comprobar();
    const dejarDeEscuchar = alPerderSesion(() => setSesion(null));
    // Al volver con «atrás», el navegador puede restaurar la página tal como estaba.
    const alMostrar = (evento: PageTransitionEvent) => {
      if (!evento.persisted) return;
      setSesion(undefined);
      comprobar();
    };
    window.addEventListener('pageshow', alMostrar);
    return () => {
      dejarDeEscuchar();
      window.removeEventListener('pageshow', alMostrar);
    };
  }, [comprobar]);

  // Renueva solo lo que sigue abierto: una respuesta atrasada no devuelve una sesión ya perdida.
  useEffect(
    () => (activa ? vigilarActividad((nueva) => setSesion((previa) => previa && nueva)) : undefined),
    [activa],
  );

  useEffect(
    () => (activa ? vigilarOtrasPestanas(() => setSesion(null), comprobar) : undefined),
    [activa, comprobar],
  );

  useEffect(() => (sesion ? alVencer(sesion.venceEn, comprobar) : undefined), [sesion, comprobar]);

  async function cerrar() {
    setSinCerrar(false);
    try {
      const { urlCierreProveedor } = await cerrarSesion();
      setSesion(null);
      if (urlCierreProveedor) window.location.assign(urlCierreProveedor);
    } catch {
      setSinCerrar(true);
    }
  }

  if (sesion === undefined)
    return <p className="p-6 text-center text-sm text-slate-600">{acceso.comprobando}</p>;
  if (!sesion) return <PantallaAcceso />;

  return (
    <ContextoSesion.Provider value={{ sesion, cerrar: () => void cerrar(), sinCerrar }}>
      {children}
    </ContextoSesion.Provider>
  );
}
