'use client';

// Único sitio que junta la base con las áreas de los lotes (research R-02).
import { VistaEquipo } from '../tablero/vista-equipo';
import { VistaModulos } from '../tablero/vista-modulos';
import { VistaResumen } from '../tablero/vista-resumen';
import { Marco } from '../ui/marco';

export function VistaUnica() {
  return <Marco vistas={{ resumen: <VistaResumen />, equipo: <VistaEquipo />, modulos: <VistaModulos /> }} />;
}
