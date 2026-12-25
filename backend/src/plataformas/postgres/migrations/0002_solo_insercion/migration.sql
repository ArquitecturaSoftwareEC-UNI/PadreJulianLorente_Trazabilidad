-- Permisos, solo inserción y retención (specs/002-dominio-esquema-bd: research R-09, data-model.md «Retención»).

-- Roles de grupo sin acceso directo. Son de todo el servidor, así que se crean solo si faltan.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'trazabilidad_app') THEN
    CREATE ROLE trazabilidad_app NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'trazabilidad_depuracion') THEN
    CREATE ROLE trazabilidad_depuracion NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO trazabilidad_app, trazabilidad_depuracion;

-- La aplicación nunca borra; en el historial, además, no modifica.
GRANT SELECT, INSERT, UPDATE ON
  "modulo_financiero", "proyecto_poa", "historia_spec", "tarea_issue", "desarrollador", "actividad_codigo",
  "actividad_desarrollador", "incidente_soporte", "reporte_calidad", "expediente_trazabilidad", "hito_etapa",
  "retorno_fallo", "alerta_operativa", "usuario_gestion", "reporte_trimestral", "reporte_indicador"
  TO trazabilidad_app;
GRANT SELECT, INSERT ON
  "indicador_desempeno", "indicador_retorno", "indicador_reporte_calidad", "despacho_notificacion"
  TO trazabilidad_app;

-- La depuración solo toca las raíces; el resto sale en cascada.
GRANT SELECT, DELETE ON
  "expediente_trazabilidad", "alerta_operativa", "actividad_codigo", "incidente_soporte", "reporte_trimestral"
  TO trazabilidad_depuracion;

-- Solo inserción: nadie reescribe el historial, ni el propietario.
CREATE FUNCTION rechazar_cambio() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% es de solo inserción', TG_TABLE_NAME;
END $$;

CREATE TRIGGER "solo_insercion" BEFORE UPDATE ON "indicador_desempeno"
  FOR EACH ROW EXECUTE FUNCTION rechazar_cambio();
CREATE TRIGGER "solo_insercion" BEFORE UPDATE ON "indicador_retorno"
  FOR EACH ROW EXECUTE FUNCTION rechazar_cambio();
CREATE TRIGGER "solo_insercion" BEFORE UPDATE ON "indicador_reporte_calidad"
  FOR EACH ROW EXECUTE FUNCTION rechazar_cambio();
CREATE TRIGGER "solo_insercion" BEFORE UPDATE ON "despacho_notificacion"
  FOR EACH ROW EXECUTE FUNCTION rechazar_cambio();

-- Antigüedad mínima: todo borrado anterior al plazo se rechaza, lo pida quien lo pida (también en cascada).
-- Argumentos: columna con la fecha del registro y plazo.
CREATE FUNCTION exigir_antiguedad() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(OLD) ->> TG_ARGV[0])::timestamptz > now() - TG_ARGV[1]::interval THEN
    RAISE EXCEPTION 'Retención: un registro de % no puede borrarse antes de %', TG_TABLE_NAME, TG_ARGV[1];
  END IF;
  RETURN OLD;
END $$;

CREATE TRIGGER "retencion" BEFORE DELETE ON "expediente_trazabilidad"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('actualizado_en', '24 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "alerta_operativa"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('emitida_en', '24 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "actividad_codigo"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('actualizado_en', '24 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "incidente_soporte"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('actualizado_en', '24 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "reporte_trimestral"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('creado_en', '24 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "indicador_desempeno"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('creado_en', '12 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "indicador_retorno"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('creado_en', '12 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "indicador_reporte_calidad"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('creado_en', '12 months');
CREATE TRIGGER "retencion" BEFORE DELETE ON "despacho_notificacion"
  FOR EACH ROW EXECUTE FUNCTION exigir_antiguedad('registrado_en', '24 months');

-- TRUNCATE no dispara los disparadores de fila: se rechaza siempre (también el que llega en cascada).
CREATE FUNCTION rechazar_vaciado() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Retención: % no puede vaciarse', TG_TABLE_NAME;
END $$;

CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "expediente_trazabilidad" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "alerta_operativa" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "actividad_codigo" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "incidente_soporte" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "reporte_trimestral" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "indicador_desempeno" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "indicador_retorno" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "indicador_reporte_calidad" EXECUTE FUNCTION rechazar_vaciado();
CREATE TRIGGER "sin_vaciado" BEFORE TRUNCATE ON "despacho_notificacion" EXECUTE FUNCTION rechazar_vaciado();

-- Depuración: sin parámetros y con la hora del servidor, para que nadie pueda adelantar la fecha. Borra reportes,
-- expedientes, alertas y evidencia, en ese orden, y salta (sin abortar) toda raíz con algo aún no vencido o citado.
-- SECURITY DEFINER porque para decidir lee tablas que la depuración no puede tocar; la antigüedad la exigen además los
-- disparadores.
CREATE FUNCTION depurar_retencion() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  linea_base timestamptz := now() - interval '24 months';
  calculos timestamptz := now() - interval '12 months';
BEGIN
  DELETE FROM reporte_trimestral WHERE creado_en <= linea_base;

  WITH RECURSIVE
  -- Si «quien» se conserva, «citado» también: un cálculo cita retornos, y un expediente reemplazado, a su reemplazo.
  cita (quien, citado) AS (
    SELECT i.expediente_id, h.expediente_id
    FROM indicador_retorno u
    JOIN indicador_desempeno i ON i.id = u.indicador_id
    JOIN retorno_fallo r ON r.id = u.retorno_id
    JOIN hito_etapa h ON h.id = r.hito_etapa_id
    UNION
    SELECT id, reemplazado_por_id FROM expediente_trazabilidad WHERE reemplazado_por_id IS NOT NULL
  ),
  conservado (id) AS (
    SELECT id FROM expediente_trazabilidad WHERE actualizado_en > linea_base
    UNION
    SELECT expediente_id FROM hito_etapa WHERE actualizado_en > linea_base
    UNION
    SELECT h.expediente_id FROM retorno_fallo r JOIN hito_etapa h ON h.id = r.hito_etapa_id
    WHERE r.actualizado_en > linea_base
    UNION
    SELECT expediente_id FROM indicador_desempeno WHERE creado_en > calculos
    UNION
    SELECT i.expediente_id FROM indicador_retorno u JOIN indicador_desempeno i ON i.id = u.indicador_id
    WHERE u.creado_en > calculos
    UNION
    SELECT i.expediente_id FROM indicador_reporte_calidad u JOIN indicador_desempeno i ON i.id = u.indicador_id
    WHERE u.creado_en > calculos
    UNION
    -- Los reportes vencidos ya se borraron: lo que aún cita uno sigue vigente.
    SELECT i.expediente_id FROM reporte_indicador u JOIN indicador_desempeno i ON i.id = u.indicador_id
    UNION
    SELECT expediente_id FROM actividad_codigo WHERE expediente_id IS NOT NULL AND actualizado_en > linea_base
    UNION
    SELECT expediente_id FROM incidente_soporte WHERE expediente_id IS NOT NULL AND actualizado_en > linea_base
    UNION
    SELECT c.citado FROM conservado k JOIN cita c ON c.quien = k.id
  )
  DELETE FROM expediente_trazabilidad WHERE id NOT IN (SELECT id FROM conservado);

  DELETE FROM alerta_operativa a
  WHERE a.emitida_en <= linea_base
    AND NOT EXISTS (
      SELECT 1 FROM despacho_notificacion d WHERE d.alerta_id = a.id AND d.registrado_en > linea_base);

  DELETE FROM actividad_codigo a
  WHERE a.actualizado_en <= linea_base
    AND a.expediente_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM expediente_trazabilidad e WHERE e.tarea_issue_id = a.tarea_issue_id)
    AND NOT EXISTS (
      SELECT 1 FROM actividad_desarrollador p WHERE p.actividad_codigo_id = a.id AND p.creado_en > linea_base)
    AND NOT EXISTS (
      SELECT 1 FROM reporte_calidad c
      WHERE c.actividad_codigo_id = a.id
        AND (c.actualizado_en > linea_base
          OR EXISTS (SELECT 1 FROM indicador_reporte_calidad u WHERE u.reporte_calidad_id = c.id)));

  DELETE FROM incidente_soporte s
  WHERE s.actualizado_en <= linea_base
    AND s.expediente_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM expediente_trazabilidad e WHERE e.tarea_issue_id = s.tarea_issue_id);
END $$;

REVOKE ALL ON FUNCTION depurar_retencion() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depurar_retencion() TO trazabilidad_depuracion;
