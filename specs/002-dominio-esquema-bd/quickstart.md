# Quickstart: validar `002`

## Requisitos

El entorno de `001`, Docker (local o remoto con túnel) y un `.env` actualizado desde `.env.example`
(nuevas: `URL_BASE_DATOS_MIGRACION`, `CLAVE_BASE_DATOS_APLICACION`; cambia el usuario de `URL_BASE_DATOS`).

## Crear y sembrar (SC-005)

```bash
docker compose up -d --wait base-datos
npm ci
npm run bd:preparar     # migraciones y usuario de la aplicación
npm run bd:sembrar      # datos ficticios; repetible
```

## Comprobaciones

| Orden | Qué demuestra | Esperado |
|---|---|---|
| `npm run verificar` | dominio, tipos de las 40 firmas, capas (sin contenedores) | todo en verde |
| `npm run pruebas:integracion` | llaves naturales, atomicidad, datos incompletos (D-08), solo inserción, retención, filtros, semilla, índices, deriva | todo en verde |
| `npm run bd:sembrar` dos veces | idempotencia | mismos conteos |
| `npm run bd:sembrar -- --volumen 5000` | volumen de medición | 5.000 expedientes ficticios |
| `npm run entorno:probar` | las imágenes siguen arrancando con el cliente generado | 5 servicios operativos |

Las pruebas de integración crean y borran su propia base (`trazabilidad_pruebas`); no tocan la de desarrollo.

Detalle de tablas en [data-model.md](./data-model.md) y de firmas y puertos en [contracts/](./contracts/).
