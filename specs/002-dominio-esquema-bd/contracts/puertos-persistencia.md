# Contrato: puertos de persistencia (D-03)

Carpeta `backend/src/utilitarios/persistencia/`. No importa ningún dominio.

## Piezas

| Archivo | Contenido |
|---|---|
| `registros.ts` | Un tipo plano por tabla de `data-model.md`. Las relaciones se expresan con el **código de negocio** (`codigoSpec`), nunca con `id`. Decimales como `number`, enumeraciones como `string`. |
| `repositorio.puerto.ts` | Los puertos de abajo. |
| `errores.ts` | `ErrorConflictoConsolidacion`, `ErrorReferenciaInexistente`. Mensajes sin valores de los datos. |
| `prisma/` | Implementación real. |
| `memoria/` | Implementación en memoria para pruebas de los lotes. |

## Puertos

```ts
export interface Rango {
  desde?: Date; // incluido
  hasta?: Date; // incluido
}

export interface Criterio<R> {
  igual?: Partial<R>;
  rangos?: { [K in keyof R]?: NonNullable<R[K]> extends Date ? Rango : never }; // solo campos de fecha
}

export interface FiltroExpedientes {
  codigoDesarrollador?: string; // asignado a la tarea; sin tarea, autor del commit o responsable del ticket
  codigoModulo?: string;
  etapa?: string; // etapa actual de la tarea
  periodo?: Rango; // algún hito estuvo abierto dentro del periodo
}

export interface RepositorioExpedientes extends Repositorio<ExpedienteRegistro, string> {
  filtrar(filtro: FiltroExpedientes, pagina?: Pagina): Promise<ExpedienteRegistro[]>; // criterios unidos con «y»
}

export interface Repositorio<R, C> {
  buscar(clave: C): Promise<R | null>;
  listar(criterio?: Criterio<R>, pagina?: Pagina): Promise<R[]>;
  guardar(registro: R): Promise<void>; // inserta o actualiza por llave natural
}

export interface RepositorioSoloInsercion<R, C> {
  buscar(clave: C): Promise<R | null>;
  listar(criterio?: Criterio<R>, pagina?: Pagina): Promise<R[]>;
  insertar(registro: R): Promise<boolean>; // false si ya existía; nunca modifica
}

export interface IRepositorioConsolidado {
  readonly repositorios: Repositorios; // uno por tabla, fuera de transacción
  enTransaccion<T>(trabajo: (repositorios: Repositorios) => Promise<T>): Promise<T>; // todo o nada
}
```

## Garantías (mismas pruebas para las dos implementaciones)

1. Guardar el mismo registro 3 veces deja 1.
2. Si `trabajo` lanza, o hay conflicto de unicidad o de regla, no queda ningún cambio.
3. `indicador_desempeno`, sus uniones y `despacho_notificacion` solo ofrecen `RepositorioSoloInsercion`.
4. Guardar un expediente con `anonimizadoLopdp = false` se rechaza.
5. Referenciar un código que no existe lanza `ErrorReferenciaInexistente`.
6. `filtrar` combina desarrollador, módulo, etapa y periodo; `desde` posterior a `hasta` se rechaza.
7. `listar` y `filtrar` de expedientes omiten los reemplazados, salvo que el criterio los pida.

Un periodo abarca un hito si `ingreso <= hasta` y el hito sigue abierto o `salida >= desde`.

El módulo `ModuloPersistencia` exporta `IRepositorioConsolidado` (token) con la implementación real.
