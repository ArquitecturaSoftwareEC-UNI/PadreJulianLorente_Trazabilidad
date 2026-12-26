// Textos del acceso, tomados de la pantalla aprobada del prototipo («screen-login»).
export const textosAcceso = {
  entidad: 'COAC Padre Julián Lorente',
  sistema: 'Gobierno y Trazabilidad TI',
  titulo: 'Iniciar sesión',
  descripcion: 'Acceso exclusivo en modo solo lectura para Jefatura de Desarrollo y PMO.',
  boton: 'Ingresar con cuenta institucional',
  cifrado: 'Conexión cifrada TLS 1.3',
  proteccion: 'Solo lectura · Datos protegidos',
  pie: 'Cooperativa de Ahorro y Crédito Padre Julián Lorente · Loja, Ecuador',
  comprobando: 'Comprobando la sesión…',
  soloLectura: 'Solo lectura',
  cerrar: 'Cerrar sesión',
  sinCerrar: 'No se pudo cerrar la sesión. Intente de nuevo.',
  /** Por el resultado que devuelve el servidor en «?acceso=». */
  avisos: {
    'no-autorizado': {
      titulo: 'Cuenta sin autorización de ingreso',
      detalle:
        'Los desarrolladores registran su trabajo directamente en Redmine, GLPI y GitLab y no requieren cuentas en este tablero ejecutivo.',
    },
    rechazado: {
      titulo: 'No se pudo completar el ingreso',
      detalle: 'La solicitud venció o no es válida. Vuelva a ingresar.',
    },
    'no-disponible': {
      titulo: 'El ingreso no está disponible',
      detalle:
        'No se pudo contactar con el servicio de identidad institucional. Intente de nuevo en unos minutos.',
    },
  },
} as const;
