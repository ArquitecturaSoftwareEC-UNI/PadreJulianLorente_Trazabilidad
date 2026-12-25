-- El filtro por periodo busca los hitos que salieron desde una fecha (FR-012).
-- CreateIndex
CREATE INDEX "hito_etapa_fecha_hora_salida_idx" ON "hito_etapa"("fecha_hora_salida");
