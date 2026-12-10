import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('users', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('candidate', 'recruiter', 'employer', 'admin'),
      allowNull: false,
      defaultValue: 'candidate'
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    avatar: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    last_login: {
      type: DataTypes.DATE,
      allowNull: true
    },
    company_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id'
      }
    },
    google_id: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    employment_status: {
      type: DataTypes.ENUM('seeking', 'employed', 'not_seeking'),
      allowNull: true,
      defaultValue: 'seeking'
    },
    current_company: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    current_position: {
      type: DataTypes.STRING(255),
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

  await queryInterface.sequelize.query(`CREATE UNIQUE INDEX IF NOT EXISTS "users_email" ON "users" ("email")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "users_role" ON "users" ("role")`);
  await queryInterface.sequelize.query(`CREATE INDEX IF NOT EXISTS "users_company_id" ON "users" ("company_id")`);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('users');
}
