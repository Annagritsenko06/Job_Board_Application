import { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "experience_years_min" INTEGER'
  );
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "experience_years_max" INTEGER'
  );
  await queryInterface.sequelize.query(
    'UPDATE "jobs" SET "experience_years_min" = "experience_years" WHERE "experience_years" IS NOT NULL AND "experience_years_min" IS NULL'
  );
  await queryInterface.sequelize.query(
    'UPDATE "jobs" SET "experience_years_max" = 0 WHERE "experience_years" = 0 AND "experience_years_max" IS NULL'
  );
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" DROP COLUMN IF EXISTS "experience_years_min"'
  );
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" DROP COLUMN IF EXISTS "experience_years_max"'
  );
}
