import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('applications', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    job_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'jobs',
        key: 'id'
      }
    },
    candidate_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'reviewing', 'interview', 'offer', 'accepted', 'rejected'),
      allowNull: false,
      defaultValue: 'pending'
    },
    recruiter_notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    applied_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    reviewed_at: {
      type: DataTypes.DATE,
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

  await queryInterface.sequelize.query(`CREATE UNIQUE INDEX IF NOT EXISTS "applications_job_id_candidate_id" ON "applications" ("job_id", "candidate_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "applications_candidate_id" ON "applications" ("candidate_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "applications_status" ON "applications" ("status")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "applications_applied_at" ON "applications" ("applied_at")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('applications');
}
