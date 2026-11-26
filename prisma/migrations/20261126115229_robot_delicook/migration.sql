-- AlterTable
ALTER TABLE "recetas" ADD COLUMN     "pasos_robot" JSONB,
ADD COLUMN     "robot_nota" TEXT;

-- Escrito a mano: pasos_robot, si existe, debe ser una lista.
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_pasos_robot_check"
  CHECK (pasos_robot IS NULL OR jsonb_typeof(pasos_robot) = 'array');
