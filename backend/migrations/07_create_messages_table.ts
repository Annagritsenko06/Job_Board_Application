import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('messages', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    sender_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    receiver_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    application_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'applications',
        key: 'id'
      }
    },
    interview_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'interviews',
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

  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_sender_id" ON "messages" ("sender_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_receiver_id" ON "messages" ("receiver_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_is_read" ON "messages" ("is_read")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_application_id" ON "messages" ("application_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_interview_id" ON "messages" ("interview_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_job_id" ON "messages" ("job_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "messages_created_at" ON "messages" ("created_at")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('messages');
}
