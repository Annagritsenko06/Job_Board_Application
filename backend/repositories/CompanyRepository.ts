import { fn, col, literal } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Company, CompanyAttributes, CompanyCreationAttributes } from '../models/Company';
import { User } from '../models/User';

export class CompanyRepository extends BaseRepository<Company, CompanyAttributes, CompanyCreationAttributes> {
  constructor() {
    super(Company);
  }

  async findByName(name: string): Promise<Company | null> {
    return this.findOne({ where: { name } });
  }
async findByUnp(unp: string): Promise<Company | null> {
  return this.findOne({
    where: { unp }
  });
}

  async findWithMemberCount(): Promise<any[]> {
    return Company.findAll({
      attributes: [
        'id',
        'name',
        'logo_url',
        'description',
        'created_at',
        'updated_at',
        [fn('COUNT', col('members.id')), 'member_count']
      ],
      include: [
        {
          model: User,
          as: 'members',
          attributes: [],
          required: false
        }
      ],
      group: ['Company.id'],
      raw: true
    });
  }

 
  async countMembers(companyId: string): Promise<number> {
    return User.count({ where: { company_id: companyId } });
  }
}

export default new CompanyRepository();
