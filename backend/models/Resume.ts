import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export interface ResumeAttributes {
  id: string;
  candidate_id: string;
  title: string;
  summary?: string;
  skills: string[];
  experience: Array<{
    company: string;
    position: string;
    start_date: string;
    end_date?: string;
    description: string;
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    start_date: string;
    end_date?: string;
  }>;
  languages: Array<{
    language: string;
    level: string;
  }>;
  certifications?: Array<{
    name: string;
    issuer: string;
    date: string;
  }>;
  is_primary: boolean;
  is_public: boolean;
  file_url?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface ResumeCreationAttributes extends Optional<ResumeAttributes, 'id' | 'is_primary' | 'is_public' | 'created_at' | 'updated_at'> {}

export class Resume extends Model<ResumeAttributes, ResumeCreationAttributes> implements ResumeAttributes {
  public id!: string;
  public candidate_id!: string;
  public title!: string;
  public summary?: string;
  public skills!: string[];
  public experience!: Array<{
    company: string;
    position: string;
    start_date: string;
    end_date?: string;
    description: string;
  }>;
  public education!: Array<{
    institution: string;
    degree: string;
    field: string;
    start_date: string;
    end_date?: string;
  }>;
  public languages!: Array<{
    language: string;
    level: string;
  }>;
  public certifications?: Array<{
    name: string;
    issuer: string;
    date: string;
  }>;
  public is_primary!: boolean;
  public is_public!: boolean;
  public file_url?: string;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Resume.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
      defaultValue: false
    },
    is_public: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    file_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'resumes',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['candidate_id']
      },
      {
        fields: ['is_primary']
      },
      {
        fields: ['is_public']
      }
    ]
  }
);

Resume.belongsTo(User, {
  foreignKey: 'candidate_id',
  as: 'candidate'
});

export default Resume;
