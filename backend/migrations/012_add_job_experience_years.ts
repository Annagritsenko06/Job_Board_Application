import { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "experience_years" INTEGER'
  );
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(
    'ALTER TABLE "jobs" DROP COLUMN IF EXISTS "experience_years"'
  );
}
