import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';
import { Application } from './Application';
import { Job } from './Job';

export interface InterviewAttributes {
  id: string;
  application_id?: string; 
  job_id?: string; 
  interviewer_id: string; 
  candidate_id: string;
  company_id?: string; 
  type: 'phone' | 'video' | 'onsite' | 'technical' | 'employer';
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled' | 'no-show';
  employer_decision?: 'hired' | 'rejected' | null; 
  scheduled_at: Date;
  duration_minutes: number;
  location?: string; 
  notes?: string;
    created_at?: Date;
  updated_at?: Date;
}

export interface InterviewCreationAttributes extends Optional<InterviewAttributes, 'id' | 'status' | 'application_id' | 'job_id' | 'company_id' | 'created_at' | 'updated_at'> {}

export class Interview extends Model<InterviewAttributes, InterviewCreationAttributes> implements InterviewAttributes {
  public id!: string;
  public application_id?: string;
  public job_id?: string;
  public interviewer_id!: string;
  public candidate_id!: string;
  public company_id?: string;
  public type!: 'phone' | 'video' | 'onsite' | 'technical' | 'employer';
  public status!: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled' | 'no-show';
  public scheduled_at!: Date;
  public duration_minutes!: number;
  public location?: string;
  public notes?: string;
  
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Interview.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
    }
  },
  {
    sequelize,
    tableName: 'interviews',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['application_id']
      },
      {
        fields: ['interviewer_id']
      },
      {
        fields: ['candidate_id']
      },
      {
        fields: ['status']
      },
      {
        fields: ['scheduled_at']
      }
    ]
  }
);

Interview.belongsTo(Application, {
  foreignKey: 'application_id',
  as: 'application'
});

Interview.belongsTo(Job, {
  foreignKey: 'job_id',
  as: 'job'
});

Interview.belongsTo(User, {
  foreignKey: 'interviewer_id',
  as: 'interviewer'
});

Interview.belongsTo(User, {
  foreignKey: 'candidate_id',
  as: 'candidate'
});

import { Company } from './Company';
Interview.belongsTo(Company, {
  foreignKey: 'company_id',
  as: 'company'
});

export default Interview;
