-- Línea base, datos de origen y sincronización por fuente (specs/003-contratos-puertos, data-model.md; D-09).

-- AlterTable
ALTER TABLE "proyecto_poa" ADD COLUMN     "enlace_origen" TEXT;

-- AlterTable
ALTER TABLE "historia_spec" ADD COLUMN     "enlace_origen" TEXT,
ALTER COLUMN "horas_estimadas_base" DROP NOT NULL,
ALTER COLUMN "fecha_compromiso" DROP NOT NULL;

-- AlterTable
ALTER TABLE "tarea_issue" ADD COLUMN     "asunto" TEXT,
ADD COLUMN     "enlace_origen" TEXT,
ADD COLUMN     "fecha_fin" TIMESTAMPTZ(3),
ADD COLUMN     "fecha_inicio" TIMESTAMPTZ(3),
ADD COLUMN     "horas_estimadas" DECIMAL,
ADD COLUMN     "predecesoras" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "complejidad" DROP NOT NULL;

-- AlterTable
ALTER TABLE "actividad_codigo" ADD COLUMN     "enlace_origen" TEXT,
ADD COLUMN     "repositorio" TEXT,
ADD COLUMN     "revision_pendiente" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "incidente_soporte" ADD COLUMN     "asunto" TEXT,
ADD COLUMN     "enlace_origen" TEXT;

-- AlterTable
ALTER TABLE "reporte_calidad" ADD COLUMN     "enlace_origen" TEXT;

-- AlterTable
ALTER TABLE "alerta_operativa" ADD COLUMN     "criticidad" TEXT,
ADD COLUMN     "modulo_financiero_id" UUID;

-- CreateTable
CREATE TABLE "sincronizacion_fuente" (
    "id" UUID NOT NULL,
    "fuente" TEXT NOT NULL,
    "ultima_consolidacion" TIMESTAMPTZ(3),
    "ultimo_intento" TIMESTAMPTZ(3) NOT NULL,
    "resultado_ultimo_intento" TEXT NOT NULL,
    "usa_respaldo" BOOLEAN NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sincronizacion_fuente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sincronizacion_fuente_fuente_key" ON "sincronizacion_fuente"("fuente");

-- CreateIndex
CREATE INDEX "alerta_operativa_modulo_financiero_id_idx" ON "alerta_operativa"("modulo_financiero_id");

-- AddForeignKey
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_modulo_financiero_id_fkey" FOREIGN KEY ("modulo_financiero_id") REFERENCES "modulo_financiero"("id") ON DELETE NO ACTION ON UPDATE CASCADE;


-- Reglas que Prisma no describe.
ALTER TABLE "tarea_issue" ADD CONSTRAINT "tarea_issue_horas_estimadas_check"
  CHECK ("horas_estimadas" >= 0);
ALTER TABLE "alerta_operativa" ADD CONSTRAINT "alerta_operativa_criticidad_check"
  CHECK ("criticidad" IN ('Critica', 'Alta', 'Media'));
ALTER TABLE "sincronizacion_fuente" ADD CONSTRAINT "sincronizacion_fuente_fuente_check"
  CHECK ("fuente" IN ('Redmine', 'GLPI', 'GitLab', 'SonarQube'));
ALTER TABLE "sincronizacion_fuente" ADD CONSTRAINT "sincronizacion_fuente_resultado_ultimo_intento_check"
  CHECK ("resultado_ultimo_intento" IN
    ('Exito', 'EsperaAgotada', 'Indisponible', 'CredencialRechazada', 'RespuestaInvalida'));

-- La marca se actualiza en cada ciclo y no se depura.
GRANT SELECT, INSERT, UPDATE ON "sincronizacion_fuente" TO trazabilidad_app;
