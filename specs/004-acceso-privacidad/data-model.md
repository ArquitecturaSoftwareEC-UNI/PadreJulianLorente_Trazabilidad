# Data Model: acceso y privacidad

Sin migraciones ni cambios de tablas.

## `usuario_gestion` (ya existe)

| Columna | Al ingresar |
|---|---|
| `usuario_institucional` | atributo `OIDC_ATRIBUTO_CUENTA` del token (por defecto `preferred_username`); llave natural |
| `rol_autorizado` | `Jefe de Desarrollo` o `PMO`; con ambos, `Jefe de Desarrollo` |
| `filtros_combinados_activos` | **se conserva** (se lee antes de guardar) |

Sin cuenta en el token, el ingreso se rechaza. El nombre visible no se guarda en la base de datos: sale del atributo `name`
del token y, si falta, es la cuenta.

## Estado temporal en Valkey

| Llave | Contenido | Caduca |
|---|---|---|
| `ingreso:<huella>` | `state`, `nonce`, verificador PKCE | 5 min; se lee y borra en una sola orden |
| `sesion:<huella>` | `usuarioInstitucional`, `nombre`, `rolAutorizado`, `ingresoEn`, `actividadEn` | `min(actividadEn + inactividad, ingresoEn + máximo)` |

`<huella>` = `SHA-256` del valor que tiene el navegador. El ingreso en curso se ata al navegador con su propia cookie de
5 minutos.

## Estados de una sesión

```text
(sin sesión) ── ingreso válido y rol autorizado ──► vigente
vigente ── aviso de actividad ──► vigente
vigente ── cierre · 30 min sin actividad · 8 h desde el ingreso ──► (sin sesión)
```

No hay reactivación: tras salir solo se vuelve con un ingreso nuevo.

## Dominio

`UsuarioGestion` recibe, además de sus datos, tres puertos opcionales: `new UsuarioGestion(datos, puertos?)`.

```ts
// utilitarios/seguridad/sesion/verificador.puerto.ts (interfaz técnica, D-03)
export interface IVerificadorSesion {
  vigenteYAutorizada(): Promise<boolean>;
}

// en usuario-gestion.ts (usan tipos del dominio)
export interface IConsultaTableroUsuario {
  consultarYFiltrarTablero(usuario: UsuarioGestion): Promise<ExpedienteTrazabilidad[]>;
}
export interface IGestionAlertasUsuario {
  gestionarAlertaOperativa(usuario: UsuarioGestion): Promise<boolean>;
}

export interface PuertosUsuarioGestion {
  sesion?: IVerificadorSesion;
  tablero?: IConsultaTableroUsuario; // lo implementa 030, con 023
  alertas?: IGestionAlertasUsuario; // lo implementa 032
}
```

| Operación | Con su puerto | Sin él |
|---|---|---|
| `autenticarSesionTLS13` | la respuesta del verificador | `false` |
| `consultarYFiltrarTablero` | la del puerto, que recibe el usuario y sus filtros | falla con `ErrorOperacionNoImplementada` |
| `gestionarAlertaOperativa` | la del puerto | falla con `ErrorOperacionNoImplementada` |

Atributos y firmas del dominio, sin cambios. La prueba de inventario conserva atributos y nombres de operaciones y deja de
exigir que las operaciones fallen.
