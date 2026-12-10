import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface UserAttributes {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: 'candidate' | 'recruiter' | 'employer' | 'admin';
  phone?: string;
  avatar?: string;
  is_active: boolean;
  last_login?: Date;
  company_id?: string;
  google_id?: string;
  employment_status?: 'seeking' | 'employed' | 'not_seeking';
  current_company?: string;
  current_position?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'is_active' | 'company_id' | 'google_id' | 'created_at' | 'updated_at'> {}

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: string;
  public email!: string;
  public password_hash!: string;
  public name!: string;
  public role!: 'candidate' | 'recruiter' | 'employer' | 'admin';
  public phone?: string;
  public avatar?: string;
  public is_active!: boolean;
  public last_login?: Date;
  public company_id?: string;
  public google_id?: string;
  public employment_status?: 'seeking' | 'employed' | 'not_seeking';
  public current_company?: string;
  public current_position?: string;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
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
    }
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['email']
      },
      {
        fields: ['role']
      }
    ]
  }
);

export default User;
