# Contrato: canales, documentos, privacidad y configuración

Ningún puerto depende de un proveedor. Los sustitutos solo se usan en pruebas y desarrollo.

## Notificaciones — `utilitarios/notificaciones/pasarela.puerto.ts`

Mensajes de la secuencia `cu02` (`AdaptadorCanalMensajeria`, `AdaptadorServicioCorreo`).

```ts
export interface ResultadoTransmision {
  entregada: boolean;
  motivo?: 'Rechazada' | 'Indisponible' | 'SinCifradoMinimo';
}

export interface IPasarelaNotificaciones {
  transmitirNotificacionMensajeria(destinatarios: string[], mensajeEjecutivoClaro: string, cifrado: 'TLS >= 1.2'): Promise<ResultadoTransmision>;
  transmitirNotificacionCorreo(destinatarios: string[], mensajeEjecutivoClaro: string, cifrado: 'TLS >= 1.2'): Promise<ResultadoTransmision>;
}
```

Nunca rechaza. Sin cifrado mínimo garantizado, `entregada: false` (`RNF-015`). Sustituto: falla a voluntad por canal y
guarda lo enviado. Implementación real: `031`.

## Documentos — `utilitarios/reportes/generador.puerto.ts`

```ts
export interface DocumentoTabular {
  titulo: string;
  secciones: { titulo: string; columnas: string[]; filas: (string | number)[][] }[];
}
export interface IGeneradorReportes {
  generar(nombreBase: string, documento: DocumentoTabular, formato: 'pdf' | 'xlsx'): Promise<Archivo>;
}
```

`Archivo` ya existe. Sustituto: devuelve un archivo de texto con el contenido. Implementación real: `033`.

## Privacidad — `utilitarios/seguridad/privacidad.puerto.ts`

```ts
export type ResultadoPrivacidad =
  | { garantizado: true; textos: string[]; enmascarados: number } // mismo orden que la entrada
  | { garantizado: false };

export interface IServicioPrivacidad {
  enmascarar(textos: string[]): Promise<ResultadoPrivacidad>;
}
```

`textos` son todos los textos libres del lote que se vayan a analizar o guardar: asuntos, motivos de cambio de estado,
nombres de proyecto, rama y repositorio, mensajes y títulos.
Sustituto: se configura para no garantizar (`3a`). **No se enlaza en la aplicación**: sin la implementación real de
`004`, ningún proceso puede consolidar.

## Configuración nueva — `plataformas/proveedores-externos/`

| Variable | Regla |
|---|---|
| `FUENTES` | `simuladas` (defecto) o `reales`; en producción, `reales` |
| `SIMULADOR_ESCENARIOS` | opcional |
| `URL_REDMINE`, `URL_GLPI`, `URL_GITLAB`, `URL_SONARQUBE` | `https`; obligatorias con `reales` |
| `CLAVE_REDMINE`, `CLAVE_GLPI`, `CLAVE_APLICACION_GLPI`, `CLAVE_GITLAB`, `CLAVE_SONARQUBE` | obligatorias con `reales`; vacías en `.env.example` |
| `URL_CANAL_MENSAJERIA`, `CLAVE_CANAL_MENSAJERIA`, `URL_CORREO`, `REMITENTE_CORREO`, `DESTINATARIOS_ALERTAS` | opcionales; las exige `031` |
| `NEXT_PUBLIC_URL_API` | solo de la web; vacía en `.env.example` |

Los errores de configuración siguen nombrando la variable, nunca su valor. La configuración validada y el nombre del
proceso quedan inyectables. `plataformas/valkey-redis/` ofrece conexiones a Valkey (una por uso, porque la difusión y las
colas no la comparten), abiertas al primer uso y cerradas con la aplicación.

## Fronteras — `.github/controles/mapa-fronteras.json`

Se agrega a `congelado`:

- `backend/src/utilitarios/integracion-externa/contratos/`
- `backend/test/unit/utilitarios/integracion-externa/contratos/`
- `backend/src/utilitarios/notificaciones/eventos/`
- `backend/test/unit/utilitarios/notificaciones/eventos/`
- `backend/src/utilitarios/notificaciones/pasarela.puerto`
- `backend/src/utilitarios/reportes/generador.puerto`
- `backend/src/utilitarios/reportes/archivo`

`utilitarios/contratos/` y `utilitarios/seguridad/` (con sus pruebas), `backend/openapi/`, `backend/scripts/`,
`backend/test/integration/` y `frontend/src/{contratos,textos}/` ya quedan congelados por no ser de ningún lote. Las
pruebas de los sustitutos siguen en la carpeta de su lote.
