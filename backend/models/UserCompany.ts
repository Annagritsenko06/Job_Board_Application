import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface UserCompanyAttributes {
  id: string;
  user_id: string;
  company_id: string;
  is_primary: boolean; 
  created_at?: Date;
  updated_at?: Date;
}

export interface UserCompanyCreationAttributes extends Optional<UserCompanyAttributes, 'id' | 'is_primary' | 'created_at' | 'updated_at'> {}

export class UserCompany extends Model<UserCompanyAttributes, UserCompanyCreationAttributes> implements UserCompanyAttributes {
  public id!: string;
  public user_id!: string;
  public company_id!: string;
  public is_primary!: boolean;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

UserCompany.init(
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
    company_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'companies',
        key: 'id'
      }
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  },
  {
    sequelize,
    tableName: 'user_companies',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['user_id']
      },
      {
        fields: ['company_id']
      },
      {
        fields: ['user_id', 'company_id'],
        unique: true
      }
    ]
  }
);

export default UserCompany;