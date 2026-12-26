# Contrato: compuerta de privacidad (implementación)

El puerto `IServicioPrivacidad` de `specs/003-contratos-puertos/contracts/puertos-salida.md` **no cambia**.
`ModuloSeguridad` lo provee y exporta en la API y en el worker.

## Garantías

1. Misma cantidad y orden que la entrada.
2. Un texto sin hallazgos sale idéntico.
3. Determinista e idempotente: depurar dos veces da lo mismo.
4. `garantizado: false` no trae textos; la compuerta nunca lanza.
5. No registra, no guarda y no envía nada.

## Casos de referencia (datos ficticios, armados al ejecutar)

| Entrada | Salida |
|---|---|
| `socio` + 10 dígitos | `socio [número oculto]` |
| 7 dígitos | sin cambios |
| 8 dígitos | `[número oculto]` |
| 10 dígitos en grupos separados por espacios o guiones | `[número oculto]` |
| dirección de correo | `[correo oculto]` |
| `feat(#106): …`, `GLPI #4521`, `GLPI 4521`, `REQ-101`, `POA-2026-01` | sin cambios |
| `POA-2026-01 100%` | sin cambios |
| `#123456789` | `#[número oculto]` |
| `INI.TI-201` | sin cambios |
| `REQ-` + 10 dígitos | `REQ-[número oculto]` |
| huella de 40 caracteres hexadecimales con letras y 8 dígitos seguidos, sola o dentro de un enlace | sin cambios |
| 40 dígitos sin ninguna letra | `[número oculto]` |

## Uso previsto por `012`

Reúne en una sola llamada todos los textos libres del lote que se vayan a analizar o guardar:

- asuntos, motivos de cambio de estado, nombres de proyecto, rama y repositorio, mensajes y títulos (`003`);
- `referenciaGlpi` y los textos de estado (`estado`, `cambiosEstado.de` y `.a`);
- los `enlaceOrigen`, solo para compararlos: el que salga distinto se guarda como `null`.

No pasan los nombres ni las cuentas del personal. Si `garantizado` es `false`, aborta antes de transformar o persistir
(`CU-01` `3a`); si es `true`, usa los textos devueltos **también** como nombre de rama y repositorio en todos los cruces,
para que las llaves coincidan.
