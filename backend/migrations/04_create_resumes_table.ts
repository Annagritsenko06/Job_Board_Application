import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('resumes', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    candidate_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    skills: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: []
    },
    experience: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: []
    },
    education: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: []
    },
    languages: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: []
    },
    certifications: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    is_public: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    file_url: {
      type: DataTypes.STRING(500),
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

  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "resumes_candidate_id" ON "resumes" ("candidate_id")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "resumes_is_primary" ON "resumes" ("is_primary")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "resumes_is_public" ON "resumes" ("is_public")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('resumes');
}
