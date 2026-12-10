import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';
import { Job } from './Job';

export interface ApplicationAttributes {
  id: string;
  job_id: string;
  candidate_id: string;
  status: 'pending' | 'reviewing' | 'interview' | 'offer' | 'accepted' | 'rejected';
  recruiter_notes?: string;
  applied_at: Date;
  reviewed_at?: Date;
  created_at?: Date;
  updated_at?: Date;
}

export interface ApplicationCreationAttributes extends Optional<ApplicationAttributes, 'id' | 'status' | 'applied_at' | 'created_at' | 'updated_at'> {}

export class Application extends Model<ApplicationAttributes, ApplicationCreationAttributes> implements ApplicationAttributes {
  public id!: string;
  public job_id!: string;
  public candidate_id!: string;
  public status!: 'pending' | 'reviewing' | 'interview' | 'offer' | 'accepted' | 'rejected';
  public recruiter_notes?: string;
  public applied_at!: Date;
  public reviewed_at?: Date;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Application.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
    }
  },
  {
    sequelize,
    tableName: 'applications',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['job_id', 'candidate_id']
      },
      {
        fields: ['candidate_id']
      },
      {
        fields: ['status']
      },
      {
        fields: ['applied_at']
      }
    ]
  }
);

Application.belongsTo(Job, {
  foreignKey: 'job_id',
  as: 'job'
});

Application.belongsTo(User, {
  foreignKey: 'candidate_id',
  as: 'candidate'
});

export default Application;
