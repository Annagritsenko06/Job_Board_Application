import { DataTypes, Model, Optional, Op } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';
import { Job } from './Job';

export interface FavoriteAttributes {
  id: string;
  user_id: string;
  job_id?: string; 
  candidate_id?: string; 
  notes?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface FavoriteCreationAttributes extends Optional<FavoriteAttributes, 'id' | 'created_at' | 'updated_at'> {}

// Модель Favorite
export class Favorite extends Model<FavoriteAttributes, FavoriteCreationAttributes> implements FavoriteAttributes {
  public id!: string;
  public user_id!: string;
  public job_id?: string;
  public candidate_id?: string;
  public notes?: string;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Favorite.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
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
    candidate_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'favorites',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'job_id'],
        where: {
          job_id: { [Op.ne]: null }
        }
      },
      {
        unique: true,
        fields: ['user_id', 'candidate_id'],
        where: {
          candidate_id: { [Op.ne]: null }
        }
      },
      {
        fields: ['user_id']
      }
    ],
    validate: {
      eitherJobOrCandidate() {
        if ((this.job_id && this.candidate_id) || (!this.job_id && !this.candidate_id)) {
          throw new Error('Favorite must have either job_id or candidate_id, but not both');
        }
      }
    }
  }
);

Favorite.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user'
});

Favorite.belongsTo(Job, {
  foreignKey: 'job_id',
  as: 'job'
});

Favorite.belongsTo(User, {
  foreignKey: 'candidate_id',
  as: 'candidate'
});

export default Favorite;
