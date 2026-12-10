import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('jobs', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    company_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id'
      }
    },
    location: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    salary_min: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    salary_max: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    employment_type: {
      type: DataTypes.ENUM('full-time', 'part-time', 'contract', 'internship'),
      allowNull: false
    },
    qualification: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    requirements: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    responsibilities: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    benefits: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    social_package: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    skills: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: []
    },
    status: {
      type: DataTypes.ENUM('draft', 'published', 'review', 'closed'),
      allowNull: false,
      defaultValue: 'draft'
    },
    is_remote: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    views_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    applications_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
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

  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "jobs_status" ON "jobs" ("status")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "jobs_company_id" ON "jobs" ("company_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "jobs_location" ON "jobs" ("location")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "jobs_employment_type" ON "jobs" ("employment_type")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "jobs_qualification" ON "jobs" ("qualification")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('jobs');
}
