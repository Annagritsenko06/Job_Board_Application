import { col, FindOptions, fn, Op, Transaction, where as sequelizeWhere, WhereOptions } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Job, JobAttributes, JobCreationAttributes } from '../models/Job';
import { User } from '../models/User';
import { Company } from '../models/Company';


export class JobRepository extends BaseRepository<Job, JobAttributes, JobCreationAttributes> {
  constructor() {
    super(Job);
  }


  async findById(id: string, options?: FindOptions): Promise<Job | null> {
    return super.findById(id, {
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      ...options
    });
  }

  async findPublished(options?: FindOptions): Promise<Job[]> {
    return this.findAll({
      where: { status: 'published' },
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

 

  async findByCompany(companyId: string, options?: FindOptions): Promise<Job[]> {
    return this.findAll({
      where: { company_id: companyId },
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

  
  async findPublishedByCompany(companyId: string, options?: FindOptions): Promise<Job[]> {
    return this.findAll({
      where: { company_id: companyId, status: 'published' },
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

 
  async search(filters: {
    query?: string;
    location?: string;
    employment_type?: string;
    employment_types?: string[];
    qualification?: string;
    qualifications?: string[];
    salary_min?: number;
    salary_max?: number;
    is_remote?: boolean;
    skills?: string[];
    experience_years_min?: number;
    experience_years_max?: number;
  }, options?: FindOptions): Promise<Job[]> {
    const where: any = { status: 'published' };

    const textMatchGroups: WhereOptions[] = [];
    if (filters.query) {
      textMatchGroups.push({ [Op.or]: [
        { title: { [Op.iLike]: `%${filters.query}%` } },
        { description: { [Op.iLike]: `%${filters.query}%` } },
        { '$company.name$': { [Op.iLike]: `%${filters.query}%` } } 
      ] });
    }
    if (filters.location) {
      where.location = { [Op.iLike]: `%${filters.location}%` };
    }
    if (filters.employment_types?.length) {
      where.employment_type = { [Op.in]: filters.employment_types };
    } else if (filters.employment_type) {
      where.employment_type = filters.employment_type;
    }
    if (filters.qualifications?.length) {
      textMatchGroups.push({
        [Op.or]: filters.qualifications.map((qualification) => ({
          qualification: { [Op.iLike]: `%${qualification}%` }
        }))
      });
    } else if (filters.qualification) {
      where.qualification =  { [Op.iLike]: `%${filters.qualification}%` };
    }
    if (filters.salary_min !== undefined) {
      where.salary_max = { [Op.gte]: filters.salary_min };
    }
    if (filters.salary_max !== undefined) {
      where.salary_min = { [Op.lte]: filters.salary_max };
    }

    if (filters.is_remote !== undefined) {
      where.is_remote = filters.is_remote;
    }

    if (filters.experience_years_min !== undefined) {
      textMatchGroups.push({
        [Op.or]: [
          { experience_years_max: { [Op.gte]: filters.experience_years_min } },
          { experience_years_max: null }
        ]
      });
    }
    if (filters.experience_years_max !== undefined) {
      textMatchGroups.push({
        [Op.or]: [
          { experience_years_min: { [Op.lte]: filters.experience_years_max } },
          { experience_years_min: null }
        ]
      });
    }

    const skills = filters.skills?.map((skill) => skill.trim()).filter(Boolean) ?? [];
    if (skills.length > 0) {
      textMatchGroups.push({
        [Op.or]: skills.map((skill) =>
          sequelizeWhere(fn('array_to_string', col('skills'), ','), {
            [Op.iLike]: `%${skill}%`
          })
        )
      });
    }
    if (textMatchGroups.length) {
      where[Op.and] = textMatchGroups;
    }

    return this.findAll({
      where,
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

  
  async incrementViews(id: string): Promise<void> {
    await this.model.increment('views_count', {
      where: { id }
    });
  }

  
  async incrementApplications(id: string, options?: { transaction?: Transaction }): Promise<void> {
    await this.model.increment('applications_count', {
      where: { id },
      ...options
    });
  }

  
  async close(id: string): Promise<[number, Job[]]> {
    return this.update(id, {
      status: 'closed'
    } as any);
  }

 
  async sendToReview(id: string): Promise<[number, Job[]]> {
    return this.update(id, {
      status: 'review'
    } as any);
  }


  async renew(id: string, expiresAt: Date): Promise<[number, Job[]]> {
    return this.update(id, {
      status: 'published',
      expires_at: expiresAt
    } as any);
  }

  
  async findReviewJobs(recruiterId?: string, companyId?: string, options?: FindOptions): Promise<Job[]> {
    const where: any = { status: 'review' };
    
    if (companyId) {
      where.company_id = companyId;
    }

    return this.findAll({
      where,
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

  
  async findExpiredJobs(): Promise<Job[]> {
    const { Op } = await import('sequelize');
    return this.findAll({
      where: {
        status: 'published',
        expires_at: {
          [Op.not]: null,
          [Op.lt]: new Date()
        }
      }
    });
  }

  
  async getStats(): Promise<{
    total: number;
    published: number;
    review: number;
    closed: number;
  }> {
    const [total, published, review, closed] = await Promise.all([
      this.count(),
      this.count({ where: { status: 'published' } }),
      this.count({ where: { status: 'review' } }),
      this.count({ where: { status: 'closed' } })
    ]);

    return { total, published, review, closed };
  }
}

export default new JobRepository();
