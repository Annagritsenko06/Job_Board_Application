import { QueryInterface, DataTypes, Op } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('favorites', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    job_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'jobs',
        key: 'id'
      }
    },
    candidate_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  });

  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "favorites_user_id" ON "favorites" ("user_id")`);
  await queryInterface.sequelize.query(`CREATE UNIQUE INDEX IF NOT EXISTS "favorites_user_id_job_id" ON "favorites" ("user_id", "job_id") WHERE "job_id" IS NOT NULL`);
  await queryInterface.sequelize.query(`CREATE UNIQUE INDEX IF NOT EXISTS "favorites_user_id_candidate_id" ON "favorites" ("user_id", "candidate_id") WHERE "candidate_id" IS NOT NULL`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('favorites');
}
