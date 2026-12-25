-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "modulo_financiero" (
    "id" UUID NOT NULL,
    "codigo_modulo" TEXT NOT NULL,
    "nombre_core" TEXT NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "modulo_financiero_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proyecto_poa" (
    "id" UUID NOT NULL,
    "modulo_financiero_id" UUID NOT NULL,
    "codigo_poa" TEXT NOT NULL,
    "nombre_proyecto" TEXT NOT NULL,
    "prioridad_estrategica" INTEGER NOT NULL,
    "avance_planificado_vs_real" DECIMAL,
    "fecha_inicio" TIMESTAMPTZ(3),
    "fecha_fin" TIMESTAMPTZ(3),
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "proyecto_poa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historia_spec" (
    "id" UUID NOT NULL,
    "proyecto_poa_id" UUID NOT NULL,
    "codigo_spec" TEXT NOT NULL,
    "tipo_requerimiento" TEXT NOT NULL,
    "horas_estimadas_base" DECIMAL NOT NULL,
    "fecha_compromiso" TIMESTAMPTZ(3) NOT NULL,
    "porcentaje_cumplimiento" DECIMAL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "historia_spec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarea_issue" (
    "id" UUID NOT NULL,
    "historia_spec_id" UUID,
    "desarrollador_asignado_id" UUID,
    "codigo_issue" TEXT NOT NULL,
    "complejidad" TEXT NOT NULL,
    "etapa_actual" TEXT NOT NULL,
    "porcentaje_reportado" DECIMAL NOT NULL,
    "avance_real_verificado" DECIMAL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tarea_issue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "desarrollador" (
    "id" UUID NOT NULL,
    "codigo_desarrollador" TEXT NOT NULL,
    "nombre_completo" TEXT NOT NULL,
    "capacidad_base_semanal" DECIMAL NOT NULL,
    "horas_efectivas_semana" DECIMAL,
    "semaforo" TEXT,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "desarrollador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad_codigo" (
    "id" UUID NOT NULL,
    "tarea_issue_id" UUID,
    "expediente_id" UUID,
    "hash_commit" TEXT NOT NULL,
    "rama_activa" TEXT NOT NULL,
    "codigo_merge_request" TEXT,
    "tipo_commit" TEXT,
    "mr_aprobado" BOOLEAN NOT NULL,
    "pipeline_cicd_exitoso" BOOLEAN NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "actividad_codigo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad_desarrollador" (
    "id" UUID NOT NULL,
    "actividad_codigo_id" UUID NOT NULL,
    "desarrollador_id" UUID NOT NULL,
    "rol" TEXT NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actividad_desarrollador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidente_soporte" (
    "id" UUID NOT NULL,
    "tarea_issue_id" UUID,
    "expediente_id" UUID,
    "desarrollador_id" UUID,
    "codigo_glpi" TEXT NOT NULL,
    "es_critico_core_financiero" BOOLEAN NOT NULL,
    "activo" BOOLEAN NOT NULL,
    "horas_estimadas_manual" DECIMAL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "incidente_soporte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reporte_calidad" (
    "id" UUID NOT NULL,
    "actividad_codigo_id" UUID NOT NULL,
    "codigo_analisis" TEXT NOT NULL,
    "bugs_criticos_abiertos" INTEGER NOT NULL,
    "vulnerabilidades_abiertas" INTEGER NOT NULL,
    "fecha_inspeccion" TIMESTAMPTZ(3) NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reporte_calidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expediente_trazabilidad" (
    "id" UUID NOT NULL,
    "modulo_financiero_id" UUID NOT NULL,
    "tarea_issue_id" UUID,
    "codigo_expediente" TEXT NOT NULL,
    "llave_natural_compuesta" TEXT NOT NULL,
    "estado_sincronizacion" TEXT NOT NULL,
    "anonimizado_lopdp" BOOLEAN NOT NULL,
    "tiene_brecha_evidencia" BOOLEAN NOT NULL,
    "reemplazado_por_id" UUID,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "expediente_trazabilidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hito_etapa" (
    "id" UUID NOT NULL,
    "expediente_id" UUID NOT NULL,
    "etapa_oficial" TEXT NOT NULL,
    "fecha_hora_ingreso" TIMESTAMPTZ(3) NOT NULL,
    "fecha_hora_salida" TIMESTAMPTZ(3),
    "dias_habiles_permanencia" DECIMAL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "hito_etapa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retorno_fallo" (
    "id" UUID NOT NULL,
    "hito_etapa_id" UUID NOT NULL,
    "codigo_retorno" TEXT NOT NULL,
    "etapa_origen_rechazo" TEXT NOT NULL,
    "motivo_rechazo" TEXT NOT NULL,
    "fecha_hora_retorno" TIMESTAMPTZ(3) NOT NULL,
    "penalizacion_calidad" DECIMAL NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "retorno_fallo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicador_desempeno" (
    "id" UUID NOT NULL,
    "expediente_id" UUID NOT NULL,
    "codigo_indicador" TEXT NOT NULL,
    "peso_avance_real" DECIMAL NOT NULL,
    "peso_calidad_tecnica" DECIMAL NOT NULL,
    "puntaje_eficiencia" DECIMAL NOT NULL,
    "huella_inmutable" TEXT NOT NULL,
    "version_formula" TEXT NOT NULL,
    "entradas" JSONB NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "indicador_desempeno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicador_retorno" (
    "id" UUID NOT NULL,
    "indicador_id" UUID NOT NULL,
    "retorno_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "indicador_retorno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicador_reporte_calidad" (
    "id" UUID NOT NULL,
    "indicador_id" UUID NOT NULL,
    "reporte_calidad_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "indicador_reporte_calidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerta_operativa" (
    "id" UUID NOT NULL,
    "hito_etapa_id" UUID,
    "desarrollador_id" UUID,
    "gestionada_por_id" UUID,
    "gestionada_en" TIMESTAMPTZ(3),
    "codigo_alerta" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "mensaje_ejecutivo_claro" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "emitida_en" TIMESTAMPTZ(3) NOT NULL,
    "clave_antispam" TEXT NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "alerta_operativa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "despacho_notificacion" (
    "id" UUID NOT NULL,
    "alerta_id" UUID NOT NULL,
    "codigo_despacho" TEXT NOT NULL,
    "canal" TEXT NOT NULL,
    "destinatario_institucional" TEXT NOT NULL,
    "cifrado_tls_minimo12" BOOLEAN NOT NULL,
    "resultado_entrega" TEXT NOT NULL,
    "registrado_en" TIMESTAMPTZ(3) NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "despacho_notificacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario_gestion" (
    "id" UUID NOT NULL,
    "usuario_institucional" TEXT NOT NULL,
    "rol_autorizado" TEXT NOT NULL,
    "filtros_combinados_activos" TEXT,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "usuario_gestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reporte_trimestral" (
    "id" UUID NOT NULL,
    "usuario_gestion_id" UUID NOT NULL,
    "codigo_informe" TEXT NOT NULL,
    "periodo_trimestre" TEXT NOT NULL,
    "total_proyectos_poa" INTEGER NOT NULL,
    "total_requerimientos_req" INTEGER NOT NULL,
    "total_iniciativas_ini_ti" INTEGER NOT NULL,
    "total_incidentes_glpi" INTEGER NOT NULL,
    "porcentaje_cumplimiento" DECIMAL NOT NULL,
    "certificaciones_a_tiempo" INTEGER NOT NULL,
    "certificaciones_atrasadas" INTEGER NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reporte_trimestral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reporte_indicador" (
    "id" UUID NOT NULL,
    "reporte_id" UUID NOT NULL,
    "indicador_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reporte_indicador_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "modulo_financiero_codigo_modulo_key" ON "modulo_financiero"("codigo_modulo");

-- CreateIndex
CREATE UNIQUE INDEX "modulo_financiero_nombre_core_key" ON "modulo_financiero"("nombre_core");

-- CreateIndex
CREATE UNIQUE INDEX "proyecto_poa_codigo_poa_key" ON "proyecto_poa"("codigo_poa");

-- CreateIndex
CREATE INDEX "proyecto_poa_modulo_financiero_id_idx" ON "proyecto_poa"("modulo_financiero_id");

-- CreateIndex
CREATE UNIQUE INDEX "historia_spec_codigo_spec_key" ON "historia_spec"("codigo_spec");

-- CreateIndex
CREATE INDEX "historia_spec_proyecto_poa_id_idx" ON "historia_spec"("proyecto_poa_id");

-- CreateIndex
CREATE UNIQUE INDEX "tarea_issue_codigo_issue_key" ON "tarea_issue"("codigo_issue");

-- CreateIndex
CREATE INDEX "tarea_issue_historia_spec_id_idx" ON "tarea_issue"("historia_spec_id");

-- CreateIndex
CREATE INDEX "tarea_issue_desarrollador_asignado_id_etapa_actual_idx" ON "tarea_issue"("desarrollador_asignado_id", "etapa_actual");

-- CreateIndex
CREATE INDEX "tarea_issue_etapa_actual_idx" ON "tarea_issue"("etapa_actual");

-- CreateIndex
CREATE UNIQUE INDEX "desarrollador_codigo_desarrollador_key" ON "desarrollador"("codigo_desarrollador");

-- CreateIndex
CREATE UNIQUE INDEX "actividad_codigo_hash_commit_key" ON "actividad_codigo"("hash_commit");

-- CreateIndex
CREATE INDEX "actividad_codigo_tarea_issue_id_idx" ON "actividad_codigo"("tarea_issue_id");

-- CreateIndex
CREATE INDEX "actividad_codigo_expediente_id_idx" ON "actividad_codigo"("expediente_id");

-- CreateIndex
CREATE INDEX "actividad_desarrollador_desarrollador_id_idx" ON "actividad_desarrollador"("desarrollador_id");

-- CreateIndex
CREATE UNIQUE INDEX "actividad_desarrollador_actividad_codigo_id_desarrollador_i_key" ON "actividad_desarrollador"("actividad_codigo_id", "desarrollador_id", "rol");

-- CreateIndex
CREATE UNIQUE INDEX "incidente_soporte_codigo_glpi_key" ON "incidente_soporte"("codigo_glpi");

-- CreateIndex
CREATE INDEX "incidente_soporte_tarea_issue_id_idx" ON "incidente_soporte"("tarea_issue_id");

-- CreateIndex
CREATE INDEX "incidente_soporte_expediente_id_idx" ON "incidente_soporte"("expediente_id");

-- CreateIndex
CREATE INDEX "incidente_soporte_desarrollador_id_idx" ON "incidente_soporte"("desarrollador_id");

-- CreateIndex
CREATE UNIQUE INDEX "reporte_calidad_codigo_analisis_key" ON "reporte_calidad"("codigo_analisis");

-- CreateIndex
CREATE INDEX "reporte_calidad_actividad_codigo_id_idx" ON "reporte_calidad"("actividad_codigo_id");

-- CreateIndex
CREATE UNIQUE INDEX "expediente_trazabilidad_tarea_issue_id_key" ON "expediente_trazabilidad"("tarea_issue_id");

-- CreateIndex
CREATE UNIQUE INDEX "expediente_trazabilidad_codigo_expediente_key" ON "expediente_trazabilidad"("codigo_expediente");

-- CreateIndex
CREATE UNIQUE INDEX "expediente_trazabilidad_llave_natural_compuesta_key" ON "expediente_trazabilidad"("llave_natural_compuesta");

-- CreateIndex
CREATE INDEX "expediente_trazabilidad_modulo_financiero_id_idx" ON "expediente_trazabilidad"("modulo_financiero_id");

-- CreateIndex
CREATE INDEX "expediente_trazabilidad_actualizado_en_idx" ON "expediente_trazabilidad"("actualizado_en");

-- CreateIndex
CREATE INDEX "expediente_trazabilidad_reemplazado_por_id_idx" ON "expediente_trazabilidad"("reemplazado_por_id");

-- CreateIndex
CREATE INDEX "hito_etapa_fecha_hora_ingreso_idx" ON "hito_etapa"("fecha_hora_ingreso");

-- CreateIndex
CREATE UNIQUE INDEX "hito_etapa_expediente_id_etapa_oficial_fecha_hora_ingreso_key" ON "hito_etapa"("expediente_id", "etapa_oficial", "fecha_hora_ingreso");

-- CreateIndex
CREATE UNIQUE INDEX "retorno_fallo_codigo_retorno_key" ON "retorno_fallo"("codigo_retorno");

-- CreateIndex
CREATE UNIQUE INDEX "retorno_fallo_hito_etapa_id_fecha_hora_retorno_key" ON "retorno_fallo"("hito_etapa_id", "fecha_hora_retorno");

-- CreateIndex
CREATE UNIQUE INDEX "indicador_desempeno_codigo_indicador_key" ON "indicador_desempeno"("codigo_indicador");

-- CreateIndex
CREATE UNIQUE INDEX "indicador_desempeno_expediente_id_huella_inmutable_key" ON "indicador_desempeno"("expediente_id", "huella_inmutable");

-- CreateIndex
CREATE INDEX "indicador_retorno_retorno_id_idx" ON "indicador_retorno"("retorno_id");

-- CreateIndex
CREATE UNIQUE INDEX "indicador_retorno_indicador_id_retorno_id_key" ON "indicador_retorno"("indicador_id", "retorno_id");

-- CreateIndex
CREATE INDEX "indicador_reporte_calidad_reporte_calidad_id_idx" ON "indicador_reporte_calidad"("reporte_calidad_id");

-- CreateIndex
CREATE UNIQUE INDEX "indicador_reporte_calidad_indicador_id_reporte_calidad_id_key" ON "indicador_reporte_calidad"("indicador_id", "reporte_calidad_id");

-- CreateIndex
CREATE UNIQUE INDEX "alerta_operativa_codigo_alerta_key" ON "alerta_operativa"("codigo_alerta");

-- CreateIndex
CREATE INDEX "alerta_operativa_hito_etapa_id_idx" ON "alerta_operativa"("hito_etapa_id");

-- CreateIndex
CREATE INDEX "alerta_operativa_desarrollador_id_idx" ON "alerta_operativa"("desarrollador_id");

-- CreateIndex
CREATE INDEX "alerta_operativa_gestionada_por_id_idx" ON "alerta_operativa"("gestionada_por_id");

-- CreateIndex
CREATE INDEX "alerta_operativa_clave_antispam_emitida_en_idx" ON "alerta_operativa"("clave_antispam", "emitida_en" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "despacho_notificacion_codigo_despacho_key" ON "despacho_notificacion"("codigo_despacho");

-- CreateIndex
CREATE INDEX "despacho_notificacion_alerta_id_idx" ON "despacho_notificacion"("alerta_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_gestion_usuario_institucional_key" ON "usuario_gestion"("usuario_institucional");

-- CreateIndex
CREATE UNIQUE INDEX "reporte_trimestral_codigo_informe_key" ON "reporte_trimestral"("codigo_informe");

-- CreateIndex
CREATE INDEX "reporte_trimestral_usuario_gestion_id_idx" ON "reporte_trimestral"("usuario_gestion_id");

-- CreateIndex
CREATE INDEX "reporte_indicador_indicador_id_idx" ON "reporte_indicador"("indicador_id");

-- CreateIndex
CREATE UNIQUE INDEX "reporte_indicador_reporte_id_indicador_id_key" ON "reporte_indicador"("reporte_id", "indicador_id");

-- AddForeignKey
ALTER TABLE "proyecto_poa" ADD CONSTRAINT "proyecto_poa_modulo_financiero_id_fkey" FOREIGN KEY ("modulo_financiero_id") REFERENCES "modulo_financiero"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historia_spec" ADD CONSTRAINT "historia_spec_proyecto_poa_id_fkey" FOREIGN KEY ("proyecto_poa_id") REFERENCES "proyecto_poa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_historia_spec_id_fkey" FOREIGN KEY ("historia_spec_id") REFERENCES "historia_spec"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_desarrollador_asignado_id_fkey" FOREIGN KEY ("desarrollador_asignado_id") REFERENCES "desarrollador"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_codigo" ADD CONSTRAINT "actividad_codigo_tarea_issue_id_fkey" FOREIGN KEY ("tarea_issue_id") REFERENCES "tarea_issue"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_codigo" ADD CONSTRAINT "actividad_codigo_expediente_id_fkey" FOREIGN KEY ("expediente_id") REFERENCES "expediente_trazabilidad"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_desarrollador" ADD CONSTRAINT "actividad_desarrollador_actividad_codigo_id_fkey" FOREIGN KEY ("actividad_codigo_id") REFERENCES "actividad_codigo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_desarrollador" ADD CONSTRAINT "actividad_desarrollador_desarrollador_id_fkey" FOREIGN KEY ("desarrollador_id") REFERENCES "desarrollador"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidente_soporte" ADD CONSTRAINT "incidente_soporte_tarea_issue_id_fkey" FOREIGN KEY ("tarea_issue_id") REFERENCES "tarea_issue"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidente_soporte" ADD CONSTRAINT "incidente_soporte_expediente_id_fkey" FOREIGN KEY ("expediente_id") REFERENCES "expediente_trazabilidad"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidente_soporte" ADD CONSTRAINT "incidente_soporte_desarrollador_id_fkey" FOREIGN KEY ("desarrollador_id") REFERENCES "desarrollador"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte_calidad" ADD CONSTRAINT "reporte_calidad_actividad_codigo_id_fkey" FOREIGN KEY ("actividad_codigo_id") REFERENCES "actividad_codigo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_modulo_financiero_id_fkey" FOREIGN KEY ("modulo_financiero_id") REFERENCES "modulo_financiero"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_tarea_issue_id_fkey" FOREIGN KEY ("tarea_issue_id") REFERENCES "tarea_issue"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_reemplazado_por_id_fkey" FOREIGN KEY ("reemplazado_por_id") REFERENCES "expediente_trazabilidad"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hito_etapa" ADD CONSTRAINT "hito_etapa_expediente_id_fkey" FOREIGN KEY ("expediente_id") REFERENCES "expediente_trazabilidad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retorno_fallo" ADD CONSTRAINT "retorno_fallo_hito_etapa_id_fkey" FOREIGN KEY ("hito_etapa_id") REFERENCES "hito_etapa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicador_desempeno" ADD CONSTRAINT "indicador_desempeno_expediente_id_fkey" FOREIGN KEY ("expediente_id") REFERENCES "expediente_trazabilidad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicador_retorno" ADD CONSTRAINT "indicador_retorno_indicador_id_fkey" FOREIGN KEY ("indicador_id") REFERENCES "indicador_desempeno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicador_retorno" ADD CONSTRAINT "indicador_retorno_retorno_id_fkey" FOREIGN KEY ("retorno_id") REFERENCES "retorno_fallo"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicador_reporte_calidad" ADD CONSTRAINT "indicador_reporte_calidad_indicador_id_fkey" FOREIGN KEY ("indicador_id") REFERENCES "indicador_desempeno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicador_reporte_calidad" ADD CONSTRAINT "indicador_reporte_calidad_reporte_calidad_id_fkey" FOREIGN KEY ("reporte_calidad_id") REFERENCES "reporte_calidad"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_hito_etapa_id_fkey" FOREIGN KEY ("hito_etapa_id") REFERENCES "hito_etapa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_desarrollador_id_fkey" FOREIGN KEY ("desarrollador_id") REFERENCES "desarrollador"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_gestionada_por_id_fkey" FOREIGN KEY ("gestionada_por_id") REFERENCES "usuario_gestion"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "despacho_notificacion" ADD CONSTRAINT "despacho_notificacion_alerta_id_fkey" FOREIGN KEY ("alerta_id") REFERENCES "alerta_operativa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte_trimestral" ADD CONSTRAINT "reporte_trimestral_usuario_gestion_id_fkey" FOREIGN KEY ("usuario_gestion_id") REFERENCES "usuario_gestion"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte_indicador" ADD CONSTRAINT "reporte_indicador_reporte_id_fkey" FOREIGN KEY ("reporte_id") REFERENCES "reporte_trimestral"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte_indicador" ADD CONSTRAINT "reporte_indicador_indicador_id_fkey" FOREIGN KEY ("indicador_id") REFERENCES "indicador_desempeno"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- A mano: reglas de data-model.md e índice parcial (research R-08 y R-11).
-- ---------------------------------------------------------------------------

-- Una sola etapa actual por expediente (D-07).
CREATE UNIQUE INDEX "hito_etapa_abierto_key" ON "hito_etapa"("expediente_id") WHERE "fecha_hora_salida" IS NULL;

-- Enumeraciones: texto con los valores exactos del diccionario de clases.
ALTER TABLE "modulo_financiero" ADD CONSTRAINT "modulo_financiero_nombre_core_check"
  CHECK ("nombre_core" IN ('FitSwitch', 'SWI', 'CanalesElectronicos', 'Credito', 'Antifraude', 'Nomina'));
ALTER TABLE "historia_spec" ADD CONSTRAINT "historia_spec_tipo_requerimiento_check"
  CHECK ("tipo_requerimiento" IN ('REQ_Requerimiento', 'INI_TI_Iniciativa'));
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_complejidad_check"
  CHECK ("complejidad" IN ('Baja_2pts', 'Media_5pts', 'Alta_13pts'));
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_etapa_actual_check"
  CHECK ("etapa_actual" IN ('1_Analisis', '2_Desarrollo', '3_Certificacion', '4_Despliegue', '5_Estabilizacion'));
ALTER TABLE "desarrollador" ADD CONSTRAINT "desarrollador_semaforo_check"
  CHECK ("semaforo" IN ('Verde_Disponible', 'Amarillo_CargaOptima', 'Rojo_Sobreasignado'));
ALTER TABLE "actividad_codigo" ADD CONSTRAINT "actividad_codigo_tipo_commit_check"
  CHECK ("tipo_commit" IN ('feat', 'fix', 'test', 'refactor'));
ALTER TABLE "actividad_desarrollador" ADD CONSTRAINT "actividad_desarrollador_rol_check"
  CHECK ("rol" IN ('autor', 'revisor'));
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_estado_sincronizacion_check"
  CHECK ("estado_sincronizacion" IN ('ConsolidadoCompleto', 'SincronizacionParcialSnapshot', 'TrabajoSinTrazabilidad', 'AbortadoPorRiesgoLOPDP'));
ALTER TABLE "hito_etapa" ADD CONSTRAINT "hito_etapa_etapa_oficial_check"
  CHECK ("etapa_oficial" IN ('1_Analisis', '2_Desarrollo', '3_Certificacion', '4_Despliegue', '5_Estabilizacion'));
ALTER TABLE "retorno_fallo" ADD CONSTRAINT "retorno_fallo_etapa_origen_rechazo_check"
  CHECK ("etapa_origen_rechazo" IN ('1_Analisis', '2_Desarrollo', '3_Certificacion', '4_Despliegue', '5_Estabilizacion'));
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_motivo_check"
  CHECK ("motivo" IN ('SobrecargaMayor40h', 'CertificacionMayor5Dias', 'RetornoPorFallo', 'IncidentePrioridad1', 'CambioPrioridadProyecto'));
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_estado_check"
  CHECK ("estado" IN ('Emitida', 'EnSeguimiento', 'Atendida', 'Suprimida24h'));
ALTER TABLE "despacho_notificacion" ADD CONSTRAINT "despacho_notificacion_canal_check"
  CHECK ("canal" IN ('CanalMensajeriaCorporativo', 'ServicioCorreoCorporativo'));
ALTER TABLE "despacho_notificacion" ADD CONSTRAINT "despacho_notificacion_resultado_entrega_check"
  CHECK ("resultado_entrega" IN ('Enviada', 'ConmutadaACorreo', 'Suprimida24h', 'EntregaFallida'));
ALTER TABLE "usuario_gestion" ADD CONSTRAINT "usuario_gestion_rol_autorizado_check"
  CHECK ("rol_autorizado" IN ('Jefe de Desarrollo', 'PMO'));

-- Rangos, porcentajes, conteos y horas (FR-008).
ALTER TABLE "historia_spec" ADD CONSTRAINT "historia_spec_horas_estimadas_base_check"
  CHECK ("horas_estimadas_base" > 0);
ALTER TABLE "historia_spec" ADD CONSTRAINT "historia_spec_porcentaje_cumplimiento_check"
  CHECK ("porcentaje_cumplimiento" BETWEEN 0 AND 100);
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_porcentaje_reportado_check"
  CHECK ("porcentaje_reportado" BETWEEN 0 AND 100);
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_avance_real_verificado_check"
  CHECK ("avance_real_verificado" BETWEEN 0 AND 100);
ALTER TABLE "desarrollador" ADD CONSTRAINT "desarrollador_capacidad_base_semanal_check"
  CHECK ("capacidad_base_semanal" = 40);
ALTER TABLE "incidente_soporte" ADD CONSTRAINT "incidente_soporte_horas_estimadas_manual_check"
  CHECK ("horas_estimadas_manual" > 0);
ALTER TABLE "reporte_calidad" ADD CONSTRAINT "reporte_calidad_bugs_criticos_abiertos_check"
  CHECK ("bugs_criticos_abiertos" >= 0);
ALTER TABLE "reporte_calidad" ADD CONSTRAINT "reporte_calidad_vulnerabilidades_abiertas_check"
  CHECK ("vulnerabilidades_abiertas" >= 0);
ALTER TABLE "hito_etapa" ADD CONSTRAINT "hito_etapa_dias_habiles_permanencia_check"
  CHECK ("dias_habiles_permanencia" >= 0);
ALTER TABLE "indicador_desempeno" ADD CONSTRAINT "indicador_desempeno_puntaje_eficiencia_check"
  CHECK ("puntaje_eficiencia" BETWEEN 0 AND 100);
-- Los pesos y el descuento son parámetros de la fórmula D-01, que vive en el código: aquí solo se exige coherencia.
ALTER TABLE "indicador_desempeno" ADD CONSTRAINT "indicador_desempeno_peso_avance_real_check"
  CHECK ("peso_avance_real" BETWEEN 0 AND 100);
ALTER TABLE "indicador_desempeno" ADD CONSTRAINT "indicador_desempeno_peso_calidad_tecnica_check"
  CHECK ("peso_calidad_tecnica" BETWEEN 0 AND 100);
ALTER TABLE "indicador_desempeno" ADD CONSTRAINT "indicador_desempeno_pesos_check"
  CHECK ("peso_avance_real" + "peso_calidad_tecnica" = 100);
ALTER TABLE "retorno_fallo" ADD CONSTRAINT "retorno_fallo_penalizacion_calidad_check"
  CHECK ("penalizacion_calidad" <= 0);
ALTER TABLE "reporte_trimestral" ADD CONSTRAINT "reporte_trimestral_porcentaje_cumplimiento_check"
  CHECK ("porcentaje_cumplimiento" BETWEEN 0 AND 100);
ALTER TABLE "reporte_trimestral" ADD CONSTRAINT "reporte_trimestral_conteos_check"
  CHECK ("total_proyectos_poa" >= 0 AND "total_requerimientos_req" >= 0 AND "total_iniciativas_ini_ti" >= 0
    AND "total_incidentes_glpi" >= 0 AND "certificaciones_a_tiempo" >= 0 AND "certificaciones_atrasadas" >= 0);

-- Coherencia entre columnas.
ALTER TABLE "hito_etapa" ADD CONSTRAINT "hito_etapa_fecha_hora_salida_check"
  CHECK ("fecha_hora_salida" >= "fecha_hora_ingreso");
-- LOPDP (flujo 3a): no se guarda un expediente sin anonimizar.
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_anonimizado_lopdp_check"
  CHECK ("anonimizado_lopdp");
-- Solo un expediente sin tarea puede estar reemplazado, y nunca por sí mismo (R-15).
ALTER TABLE "expediente_trazabilidad" ADD CONSTRAINT "expediente_trazabilidad_reemplazado_por_id_check"
  CHECK ("reemplazado_por_id" IS NULL OR ("tarea_issue_id" IS NULL AND "reemplazado_por_id" <> "id"));
-- La evidencia cuelga de su tarea o, si no la tiene, de su expediente.
ALTER TABLE "actividad_codigo" ADD CONSTRAINT "actividad_codigo_expediente_id_check"
  CHECK ("tarea_issue_id" IS NULL OR "expediente_id" IS NULL);
ALTER TABLE "incidente_soporte" ADD CONSTRAINT "incidente_soporte_expediente_id_check"
  CHECK ("tarea_issue_id" IS NULL OR "expediente_id" IS NULL);
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_gestionada_en_check"
  CHECK (("gestionada_por_id" IS NULL) = ("gestionada_en" IS NULL));
