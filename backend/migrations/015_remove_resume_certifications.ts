import { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(
    'ALTER TABLE "resumes" DROP COLUMN IF EXISTS "certifications"'
  );
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(`
    ALTER TABLE "resumes"
    ADD COLUMN IF NOT EXISTS "certifications" JSONB
  `);
}
