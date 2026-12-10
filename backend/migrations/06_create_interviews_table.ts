import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('interviews', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    application_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'applications',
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
    interviewer_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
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
    company_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id'
      }
    },
    type: {
      type: DataTypes.ENUM('phone', 'video', 'onsite', 'technical', 'employer'),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('scheduled', 'completed', 'cancelled', 'rescheduled', 'no-show'),
      allowNull: false,
      defaultValue: 'scheduled'
    },
    employer_decision: {
      type: DataTypes.ENUM('hired', 'rejected'),
      allowNull: true
    },
    scheduled_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 60
    },
    location: {
      type: DataTypes.STRING(500),
      allowNull: true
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

  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "interviews_application_id" ON "interviews" ("application_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "interviews_interviewer_id" ON "interviews" ("interviewer_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "interviews_candidate_id" ON "interviews" ("candidate_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "interviews_status" ON "interviews" ("status")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "interviews_scheduled_at" ON "interviews" ("scheduled_at")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('interviews');
}
