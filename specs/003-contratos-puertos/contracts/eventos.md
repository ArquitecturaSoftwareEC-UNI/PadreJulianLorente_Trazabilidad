# Contrato: avisos entre procesos (ADR-003)

Carpeta `backend/src/utilitarios/notificaciones/eventos/`, con su módulo `ModuloEventos` (lo exporta
`ModuloNotificaciones`).

```ts
export interface CicloConsolidadoEvento {
  tipo: 'CicloConsolidado';
  idCiclo: string; // marca del disparo; permite reconocer una entrega repetida
  consolidadoEn: string; // ISO 8601
  expedientes: string[]; // codigoExpediente que cambiaron
  desarrolladores: string[]; // codigoDesarrollador
  proyectos: string[]; // codigoPoa
  modulos: string[]; // codigoModulo
  retornosNuevos: string[]; // codigoRetorno (RF-015, RF-031)
  prioridadesCambiadas: string[]; // codigoPoa (RF-025)
  fuentesConRespaldo: Fuente[];
}

export type Suscriptor = 'alertas' | 'tablero';

export interface IBusEventosDominio {
  /** Nunca rechaza ni tarda más de 2 s; «false» si falló alguna de las dos entregas. Se llama después de consolidar. */
  publicar(evento: CicloConsolidadoEvento): Promise<boolean>;
  /**
   * «alertas» se consume en el worker y «tablero» en la API.
   * «alRecuperar» avisa que se perdió la conexión y ya volvió: pudo haber avisos sin recibir.
   */
  suscribir(
    suscriptor: Suscriptor,
    manejador: (evento: CicloConsolidadoEvento) => Promise<void>,
    alRecuperar?: () => Promise<void>,
  ): void;
}
export const IBusEventosDominio = Symbol('IBusEventosDominio');
```

## Dos formas de entrega

Producción tiene **2 instancias de la API** y un worker activo con otro en espera (`vista-fisica-despliegue`).

| Suscriptor | Entrega | Por qué | Mecanismo |
|---|---|---|---|
| `alertas` | **Una sola instancia**, al menos una vez | Una alerta no puede perderse ni enviarse dos veces (`RNF-004`, `RF-023`) | Cola |
| `tablero` | **Todas las instancias** conectadas, sin conservarse | Cada instancia atiende sus propias sesiones (`RF-034`) | Difusión (publicar y suscribir) |

Lo que el tablero se pierda no se reenvía: al abrir o reabrir el flujo, la web pide el estado completo. Si una instancia
pierde y recupera la suscripción, cierra sus flujos (`alRecuperar`) para que las webs reconecten.

## Garantías (mismas pruebas para memoria y Valkey)

1. Con dos instancias suscritas a `alertas`, cada aviso lo procesa exactamente una.
2. Con dos instancias suscritas a `tablero`, cada aviso lo reciben las dos.
3. `alertas`: un manejador que falla se reintenta hasta 3 veces y un suscriptor caído recibe el aviso al volver; usa
   `idCiclo` para no repetir efectos.
4. `tablero`: tras recuperar la conexión se llama `alRecuperar`.
5. El fallo de un suscriptor no afecta a otro ni a quien publica.
6. Solo viajan códigos y marcas de tiempo: nunca textos de origen ni datos personales.
7. Sin nada que cambió, se publica con las listas vacías.

Quien publica es `012`; `031` y `030` cargan lo que necesiten con los puertos de persistencia (la secuencia `cu02` pasa
expediente y puntaje al controlador, no al aviso). Para probar sin `012`, se publica un aviso de ejemplo con el bus en
memoria.
