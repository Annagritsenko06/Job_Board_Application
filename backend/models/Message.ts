import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export interface MessageAttributes {
  id: string;
  sender_id: string;
  receiver_id: string;
  subject?: string;
  content: string;
  is_read: boolean;
  read_at?: Date;
  application_id?: string; 
  interview_id?: string; 
  job_id?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface MessageCreationAttributes extends Optional<MessageAttributes, 'id' | 'is_read' | 'created_at' | 'updated_at'> {}

export class Message extends Model<MessageAttributes, MessageCreationAttributes> implements MessageAttributes {
  public id!: string;
  public sender_id!: string;
  public receiver_id!: string;
  public subject?: string;
  public content!: string;
  public is_read!: boolean;
  public read_at?: Date;
  public application_id?: string;
  public interview_id?: string;
  public job_id?: string;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Message.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    sender_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    receiver_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true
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
    interview_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'interviews',
        key: 'id'
      }
    },
  },
  {
    sequelize,
    tableName: 'messages',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['sender_id']
      },
      {
        fields: ['receiver_id']
      },
      {
        fields: ['is_read']
      },
      {
        fields: ['application_id']
      },
      {
        fields: ['interview_id']
      },
      {
        fields: ['job_id']
      },
      {
        fields: ['created_at']
      }
    ]
  }
);

Message.belongsTo(User, {
  foreignKey: 'sender_id',
  as: 'sender'
});

Message.belongsTo(User, {
  foreignKey: 'receiver_id',
  as: 'receiver'
});

export default Message;
