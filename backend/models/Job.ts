import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export interface JobAttributes {
  id: string;
  title: string;
  company_id: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  employment_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  qualification?: string;
  experience_years_min?: number | null;
  experience_years_max?: number | null;
  description: string;
  requirements: string;
  responsibilities: string;
  benefits?: string;
  social_package?: string;
  skills: string[]; 
  status: 'draft' | 'published' | 'review' | 'closed';
  is_remote: boolean;
  expires_at?: Date; 
  views_count: number;
  applications_count: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface JobCreationAttributes extends Optional<JobAttributes, 'id' | 'company_id' | 'status' | 'is_remote' | 'expires_at' | 'views_count' | 'applications_count' | 'qualification' | 'experience_years_min' | 'experience_years_max' | 'social_package' | 'created_at' | 'updated_at'> {}

export class Job extends Model<JobAttributes, JobCreationAttributes> implements JobAttributes {
  public id!: string;
  public title!: string;
  public company_id!: string;
  public location!: string;
  public salary_min?: number;
  public salary_max?: number;
  public employment_type!: 'full-time' | 'part-time' | 'contract' | 'internship';
  public qualification?: string;
  public experience_years_min?: number | null;
  public experience_years_max?: number | null;
  public description!: string;
  public requirements!: string;
  public responsibilities!: string;
  public benefits?: string;
  public social_package?: string;
  public skills!: string[];
  public status!: 'draft' | 'published' | 'review' | 'closed';
  public is_remote!: boolean;
  public expires_at?: Date;
  public views_count!: number;
  public applications_count!: number;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Job.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
    experience_years_min: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 0,
        max: 60,
        isInt: true
      }
    },
    experience_years_max: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 0,
        max: 60,
        isInt: true
      }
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
      defaultValue: false
    },
        expires_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    views_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    applications_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    }
  },
  {
    sequelize,
    tableName: 'jobs',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['status']
      },
      {
        fields: ['company_id']
      },
      {
        fields: ['location']
      },
      {
        fields: ['employment_type']
      },
      {
        fields: ['qualification']
      }
    ]
  }
);

Job.belongsTo(User, {
  foreignKey: 'company_id',
  as: 'recruiter'
});

export default Job;
