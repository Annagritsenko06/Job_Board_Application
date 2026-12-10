import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface CompanyAttributes {
  id: string;

  // Данные компании
  name: string;
  short_name?: string;
  unp?: string;
  status?: string;
  registration_date?: Date;
  legal_address?: string;
  oked?: string;
  oked_name?: string;

  // Данные нашего приложения
  logo_url?: string;
  description?: string;

  created_at?: Date;
  updated_at?: Date;
}

export interface CompanyCreationAttributes
  extends Optional<
    CompanyAttributes,
    | 'id'
    | 'short_name'
    | 'unp'
    | 'status'
    | 'registration_date'
    | 'legal_address'
    | 'oked'
    | 'oked_name'
    | 'logo_url'
    | 'description'
    | 'created_at'
    | 'updated_at'
  > {}

export class Company
  extends Model<CompanyAttributes, CompanyCreationAttributes>
  implements CompanyAttributes {

  public id!: string;

  // Данные компании
  public name!: string;
  public short_name?: string;
  public unp?: string;
  public status?: string;
  public registration_date?: Date;
  public legal_address?: string;
  public oked?: string;
  public oked_name?: string;
  // Данные нашего приложения
  public logo_url?: string;
  public description?: string;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Company.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },

    name: {
      type: DataTypes.STRING(500),
      allowNull: false
    },

    short_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },

    unp: {
      type: DataTypes.STRING(20),
      allowNull: true
    },

    status: {
      type: DataTypes.STRING(50),
      allowNull: true
    },

    registration_date: {
      type: DataTypes.DATE,
      allowNull: true
    },

    legal_address: {
      type: DataTypes.TEXT,
      allowNull: true
    },

    oked: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
     oked_name: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    logo_url: {
      type: DataTypes.TEXT,
      allowNull: true
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'companies',
    timestamps: true,
    underscored: true
  }
);

export default Company;