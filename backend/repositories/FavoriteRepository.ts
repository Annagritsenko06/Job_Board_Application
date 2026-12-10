import { FindOptions, Op } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Favorite, FavoriteAttributes, FavoriteCreationAttributes } from '../models/Favorite';
import { Job } from '../models/Job';
import { Company } from '../models/Company';
import { User } from '../models/User';


export class FavoriteRepository extends BaseRepository<Favorite, FavoriteAttributes, FavoriteCreationAttributes> {
  constructor() {
    super(Favorite);
  }

  async getFavoriteJobs(userId: string, options?: FindOptions): Promise<Favorite[]> {
    return this.findAll({
      where: {
        user_id: userId,
        job_id: { [Op.ne]: null }
      },
      include: [
        {
          model: Job,
          as: 'job',
          where: { status: 'published' }, 
          required: true, 
          include: [
            {
              model: Company,
              as: 'company',
              attributes: ['id', 'name']
            }
          ]
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

  
  async getFavoriteCandidates(userId: string, seekingOnly = false, options?: FindOptions): Promise<Favorite[]> {
    return this.findAll({
      where: {
        user_id: userId,
        candidate_id: { [Op.ne]: null }
      },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar', 'employment_status'],
          ...(seekingOnly ? { where: { employment_status: 'seeking' }, required: true } : {})
        }
      ],
      order: [['created_at', 'DESC']],
      ...options
    });
  }

  
  async addFavoriteJob(userId: string, jobId: string, notes?: string): Promise<Favorite> {
    // Проверяем, что вакансия существует и опубликована
    const job = await Job.findByPk(jobId);
    if (!job) {
      const err: any = new Error('Job not found');
      err.status = 404;
      throw err;
    }
    if (job.status !== 'published') {
      const err: any = new Error('Job is not available for favoriting');
      err.status = 422;
      throw err;
    }

    return this.create({
      user_id: userId,
      job_id: jobId,
      notes
    });
  }

  async addFavoriteCandidate(userId: string, candidateId: string, notes?: string): Promise<Favorite> {
    return this.create({
      user_id: userId,
      candidate_id: candidateId,
      notes
    });
  }

 
  async removeFavoriteJob(userId: string, jobId: string): Promise<number> {
    return this.model.destroy({
      where: {
        user_id: userId,
        job_id: jobId
      }
    });
  }

  
  async removeFavoriteCandidate(userId: string, candidateId: string): Promise<number> {
    return this.model.destroy({
      where: {
        user_id: userId,
        candidate_id: candidateId
      }
    });
  }

  
  async isFavoriteJob(userId: string, jobId: string): Promise<boolean> {
    const favorite = await this.findOne({
      where: {
        user_id: userId,
        job_id: jobId
      }
    });
    return !!favorite;
  }

  
  async isFavoriteCandidate(userId: string, candidateId: string): Promise<boolean> {
    const favorite = await this.findOne({
      where: {
        user_id: userId,
        candidate_id: candidateId
      }
    });
    return !!favorite;
  }

  
  async toggleFavoriteJob(userId: string, jobId: string): Promise<{ added: boolean; favorite?: Favorite }> {
    const existing = await this.findOne({
      where: {
        user_id: userId,
        job_id: jobId
      }
    });

    if (existing) {
      await this.delete(existing.id);
      return { added: false };
    } else {
      const favorite = await this.addFavoriteJob(userId, jobId);
      return { added: true, favorite };
    }
  }
}

export default new FavoriteRepository();
