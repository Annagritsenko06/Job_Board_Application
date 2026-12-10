import { FindOptions } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { User, UserAttributes, UserCreationAttributes } from '../models/User';

export class UserRepository extends BaseRepository<User, UserAttributes, UserCreationAttributes> {
  constructor() {
    super(User);
  }

  
  async findByGoogleId(googleId: string): Promise<User | null> {
    return User.findOne({ where: { google_id: googleId } });
  }

  
  async findByEmail(email: string, options?: FindOptions): Promise<User | null> {
    return this.findOne({
      where: { email },
      ...options
    });
  }

  
  async findByRole(role: UserAttributes['role'], options?: FindOptions): Promise<User[]> {
    return this.findAll({
      where: { role },
      ...options
    });
  }

  
  async findActiveUsers(options?: FindOptions): Promise<User[]> {
    return this.findAll({
      where: { is_active: true },
      ...options
    });
  }

 
  async updateLastLogin(id: string): Promise<[number, User[]]> {
    return this.update(id, {
      last_login: new Date()
    } as any);
  }

  
  async deactivate(id: string): Promise<[number, User[]]> {
    return this.update(id, {
      is_active: false
    } as any);
  }

  
  async activate(id: string): Promise<[number, User[]]> {
    return this.update(id, {
      is_active: true
    } as any);
  }

 
  async search(query: string, options?: FindOptions): Promise<User[]> {
    const { Op } = require('sequelize');
    return this.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.iLike]: `%${query}%` } },
          { email: { [Op.iLike]: `%${query}%` } }
        ]
      },
      ...options
    });
  }

  
  async getStatsByRole(): Promise<Array<{ role: string; count: number }>> {
    return this.model.findAll({
      attributes: [
        'role',
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
      ],
      group: ['role'],
      raw: true
    }) as any;
  }

 
  async findRecruiterByCompany(companyId: string): Promise<User | null> {
    return this.findOne({
      where: {
        role: 'recruiter',
        company_id: companyId,
        is_active: true
      }
    });
  }
}

export default new UserRepository();
