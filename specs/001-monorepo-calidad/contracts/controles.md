# Contrato: controles y comandos

## Los 8 controles

Cada uno es un trabajo independiente en `.github/workflows/controles.yml`.

| Control | Comando | En local con `npm run verificar` |
|---|---|---|
| `estilo` | `npm run estilo` | Sí |
| `tipos` | `npm run tipos` | Sí |
| `pruebas` | `npm run pruebas` | Sí |
| `arquitectura` | `npm run arquitectura` | Sí |
| `fronteras` | `npm run fronteras` | Sí |
| `compilacion` | `npm run compilar` | Sí |
| `secretos` | Contenedor de Gitleaks | No |
| `entorno-local` | `npm run entorno:probar` | No (requiere Docker) |

### Qué prueba cada control

Ninguna prueba corre en dos controles, para que un error haga fallar solo el que corresponde.

| Control | Incluye |
|---|---|
| `pruebas` | `backend/test/unit/` con Jest y `.github/controles/*.test.mjs` con `node:test` |
| `arquitectura` | `backend/test/architecture/`: reglas de capas, sus casos deliberados y la estructura del repositorio |
| `entorno-local` | `frontend/e2e/` con Playwright, contra la web en contenedor |

`npm run verificar` ejecuta los 6 primeros, no se detiene en el primer fallo y termina con un resumen por control. Devuelve `1`
si alguno falla.

El flujo corre en cada PR hacia `main` y en cada integración a `main`. En este último caso se omite `fronteras`, porque ya no
hay rama que evaluar.

## Control de fronteras

```text
node .github/controles/fronteras.mjs [--rama <nombre>] [--base <ref>] [--autor <usuario>]
```

Sin argumentos usa la rama actual y `main`. En CI recibe los tres datos del PR.

| Rama | Puede cambiar |
|---|---|
| `base/<texto>` | Todo. Exige que el autor sea el Líder. Si toca `docs/` o `prototipo/`, **advierte y no bloquea** |
| Empieza por `001-` a `005-` | Igual que `base/*` |
| Empieza por un número de un lote, por ejemplo `020-` | Solo los archivos de ese lote |
| Otro nombre | Nada: falla y explica los nombres válidos |

- **Autor**: solo se comprueba en CI. En local el script avisa de que no lo comprobó.
- **Mapa**: rige el de la rama base, para que una propuesta no pueda darse permisos a sí misma.
- **Local**: también cuentan los cambios sin confirmar. En `main`, sin `--rama`, no hay rama que evaluar.
- **Salida**: `0` si todo es correcto, `1` si hay archivos ajenos o nombre inválido, `2` si no pudo comparar las ramas.

```text
La rama 030-tablero-control (Lote 3, Luis) cambia archivos que no le pertenecen:
- backend/src/dominios/alertas-gobierno-pmo/filtrado-tablero/x.ts → Lote 2, Alex
- backend/src/modulo-raiz.ts → zona congelada, pídalo al Líder
```

## Control del entorno local

`entorno-local.mjs` levanta los cinco servicios, espera a que estén sanos y comprueba:

1. `/estado` en la API y el worker, y la página inicial en los 3 tamaños.
2. Detener el worker no afecta a la API ni a la web, y termina con código `0`. Lo mismo al revés con la API.
3. Un arranque con variables inválidas termina con código `1` y nombra todas.
4. Al final apaga todo, también si algo falló. No borra volúmenes que ya existieran.

Usa el contexto de Docker activo y se conecta a `HOST_SERVICIOS`, así que sirve igual con Docker local, remoto por SSH o en CI.
Solo actúa sobre el proyecto `trazabilidad`; nunca sobre otros contenedores de la máquina.
