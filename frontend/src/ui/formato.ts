// Una sola forma de escribir los datos (FR-014). Un dato ausente es «null» y se escribe «sin dato», nunca 0.
import { textosBase } from './textos';

const LOCAL = 'es-EC';
const ZONA = 'America/Guayaquil';
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export const sinDato = textosBase.sinDato;

const numero = new Intl.NumberFormat(LOCAL, { maximumFractionDigits: 1 });
const dia = { day: 'numeric', month: 'short', year: 'numeric' } as const;
const diaLocal = new Intl.DateTimeFormat(LOCAL, { ...dia, timeZone: ZONA });
// «2026-12-26» se lee como medianoche UTC: en la zona de Ecuador sería el día anterior.
const diaExacto = new Intl.DateTimeFormat(LOCAL, { ...dia, timeZone: 'UTC' });
const reloj = new Intl.DateTimeFormat(LOCAL, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONA,
});

export const horas = (valor: number | null | undefined): string =>
  valor == null ? sinDato : `${numero.format(valor)} h`;

export const porcentaje = (valor: number | null | undefined): string =>
  valor == null ? sinDato : `${numero.format(valor)}%`;

export const fecha = (iso: string | null | undefined): string =>
  iso ? (SOLO_FECHA.test(iso) ? diaExacto : diaLocal).format(new Date(iso)) : sinDato;

export const hora = (iso: string | null | undefined): string => (iso ? reloj.format(new Date(iso)) : sinDato);

export const fechaHora = (iso: string | null | undefined): string =>
  iso ? `${fecha(iso)}, ${hora(iso)}` : sinDato;
