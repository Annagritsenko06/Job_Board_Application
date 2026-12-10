import { FindOptions } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Resume, ResumeAttributes, ResumeCreationAttributes } from '../models/Resume';
import { User } from '../models/User';


export class ResumeRepository extends BaseRepository<Resume, ResumeAttributes, ResumeCreationAttributes> {
  constructor() {
    super(Resume);
  }

  async findByCandidate(candidateId: string, options?: FindOptions): Promise<Resume[]> {
    return this.findAll({
      where: { candidate_id: candidateId },
      order: [['is_primary', 'DESC'], ['created_at', 'DESC']],
      ...options
    });
  }

 
  async findPrimaryByCandidate(candidateId: string): Promise<Resume | null> {
    return this.findOne({
      where: {
        candidate_id: candidateId,
        is_primary: true
      }
    });
  }

 
  async findPublic(options?: FindOptions): Promise<Resume[]> {
    return this.findAll({
      where: { is_public: true },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      ...options
    });
  }

  
  async setPrimary(id: string, candidateId: string): Promise<[number, Resume[]]> {
    await this.model.update(
      { is_primary: false },
      { where: { candidate_id: candidateId } }
    );

    return this.update(id, {
      is_primary: true
    } as any);
  }

  
  async updateVisibility(id: string, isPublic: boolean): Promise<[number, Resume[]]> {
    return this.update(id, {
      is_public: isPublic
    } as any);
  }

  
  async searchBySkills(skills: string[], options?: FindOptions): Promise<Resume[]> {
    const { Op } = require('sequelize');
    return this.findAll({
      where: {
        is_public: true,
        skills: { [Op.overlap]: skills }
      },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      ...options
    });
  }

  
  async search(query: string, options?: FindOptions): Promise<Resume[]> {
    const { Op } = require('sequelize');
    return this.findAll({
      where: {
        is_public: true,
        [Op.or]: [
          { title: { [Op.iLike]: `%${query}%` } },
          { summary: { [Op.iLike]: `%${query}%` } }
        ]
      },
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email', 'phone', 'avatar']
        }
      ],
      ...options
    });
  }
}

export default new ResumeRepository();
