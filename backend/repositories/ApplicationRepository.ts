import { FindOptions, Transaction } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Application, ApplicationAttributes, ApplicationCreationAttributes } from '../models/Application';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { Resume } from '../models/Resume';
import { Company } from '../models/Company';


export class ApplicationRepository extends BaseRepository<Application, ApplicationAttributes, ApplicationCreationAttributes> {
  constructor() {
    super(Application);
  }

 
  async findByCandidate(candidateId: string, options?: FindOptions): Promise<Application[]> {
    return this.findAll({
      where: { candidate_id: candidateId },
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            {
              model: Company,
              as: 'company',
              attributes: ['id', 'name']
            }
          ]
        }
      ],
      order: [['applied_at', 'DESC']],
      ...options
    });
  }

 
  async findByJob(jobId: string, options?: FindOptions): Promise<Application[]> {
    return this.findAll({
      where: { job_id: jobId },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        },
        {
          model: Job,
          as: 'job',
          include: [
            {
              model: Company,
              as: 'company',
              attributes: ['id', 'name']
            }
          ]
        }
      ],
      order: [['applied_at', 'DESC']],
      ...options
    });
  }

  
  async findForOffer(jobId: string, options?: FindOptions): Promise<Application[]> {
    const { Op } = await import('sequelize');
    return this.findAll({
      where: { 
        job_id: jobId,
        status: {
          [Op.notIn]: ['offer', 'accepted', 'rejected']
        }
      },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      order: [['applied_at', 'DESC']],
      ...options
    });
  }

  
  async findByCompany(companyId: string, options?: FindOptions): Promise<Application[]> {
    return this.findAll({
      where: {
        '$job.company_id$': companyId
      },
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            {
              model: Company,
              as: 'company',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      order: [['applied_at', 'DESC']],
      ...options
    });
  }

 
  async findByStatus(
    status: ApplicationAttributes['status'],
    options?: FindOptions
  ): Promise<Application[]> {
    return this.findAll({
      where: { status },
      include: [
        {
          model: Job,
          as: 'job'
        },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      order: [['applied_at', 'DESC']],
      ...options
    });
  }

  async checkExisting(jobId: string, candidateId: string): Promise<boolean> {
    const application = await this.findOne({
      where: {
        job_id: jobId,
        candidate_id: candidateId
      }
    });
    return !!application;
  }


  async findExisting(jobId: string, candidateId: string): Promise<Application | null> {
    return this.findOne({
      where: {
        job_id: jobId,
        candidate_id: candidateId
      }
    });
  }

  
  async updateStatus(
    id: string,
    status: ApplicationAttributes['status'],
    notes?: string,
    transaction?: Transaction
  ): Promise<[number, Application[]]> {
    const updateData: any = {
      status,
      reviewed_at: new Date()
    };

    if (notes) {
      updateData.recruiter_notes = notes;
    }

    return this.update(id, updateData, transaction ? { where: { id }, transaction } : undefined);
  }

  
  async getStatsByJob(jobId: string): Promise<{
    total: number;
    pending: number;
    reviewing: number;
    interview: number;
    rejected: number;
  }> {
    const [total, pending, reviewing, interview, rejected] = await Promise.all([
      this.count({ where: { job_id: jobId } }),
      this.count({ where: { job_id: jobId, status: 'pending' } }),
      this.count({ where: { job_id: jobId, status: 'reviewing' } }),
      this.count({ where: { job_id: jobId, status: 'interview' } }),
      this.count({ where: { job_id: jobId, status: 'rejected' } })
    ]);

    return { total, pending, reviewing, interview, rejected };
  }


  async hasPassedEmployerInterview(applicationId: string): Promise<boolean> {
    const { Interview } = await import('../models/Interview');
    
    const interview = await Interview.findOne({
      where: {
        application_id: applicationId,
        type: 'employer',
        status: 'completed'
     }
    });

    return !!interview;
  }
}

export default new ApplicationRepository();
