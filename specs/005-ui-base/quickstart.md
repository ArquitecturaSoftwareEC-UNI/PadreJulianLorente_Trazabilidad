# Quickstart: validar la base de la interfaz web

Contratos: [contracts/ui-base.md](./contracts/ui-base.md). Datos solo ficticios.

## Preparación

```bash
npm ci
cp .env.example .env        # si no existe
npx playwright install chromium
```

## Controles

```bash
npm run verificar                        # estilo, tipos, pruebas, arquitectura, fronteras, compilación
npm run dev                              # en otra consola
npm run e2e --workspace frontend         # 3 tamaños
npm run entorno:probar                   # imagen compilada y Nginx (requiere Docker: en la VM, por SSH)
```

**Esperado**: todo en verde, con una salvedad: contra `npm run dev` no pasan los casos de `004` que cuentan los
controles de la página (el modo desarrollo de Next agrega los suyos) ni «el ingreso responde desde la dirección de la
web», que exige el reenvío de Nginx. Se comprueban con `npm run entorno:probar`.

## Recorrido manual (`npm run dev`)

1. Ingresar con la cuenta ficticia de Jefatura y luego con la de PMO: la vista es la misma.
2. Cambiar entre «Resumen», «Equipo» y «Módulos y Proyectos»: no se recarga; dice que está en preparación.
3. Abrir y cerrar alertas y reporte con ratón, Esc y teclado.
4. Cerrar la sesión desde el menú, con otra pestaña abierta: ambas vuelven al acceso.
5. Detener la API y recargar: aparece la pantalla de acceso, sin errores técnicos.
6. Repetir 2 y 3 a 768x1024 y 360x640: sin desplazamiento horizontal.

## Banco fuera de producción

```bash
npm run compilar
test ! -e frontend/out/banco-ui.html     # no debe existir
```

## Capturas

Vista y paneles en los 3 tamaños en `specs/005-ui-base/capturas/`, comparadas con el prototipo; pantalla de acceso
comparada con las de `004`.
