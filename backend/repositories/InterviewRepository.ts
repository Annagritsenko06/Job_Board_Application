import { FindOptions, Op, Transaction } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Interview, InterviewAttributes, InterviewCreationAttributes } from '../models/Interview';
import { User } from '../models/User';
import { Application } from '../models/Application';
import { Job } from '../models/Job';


export class InterviewRepository extends BaseRepository<Interview, InterviewAttributes, InterviewCreationAttributes> {
  constructor() {
    super(Interview);
  }

 
  async findByCandidate(candidateId: string, options?: FindOptions): Promise<Interview[]> {
    console.log(`[InterviewRepository] findByCandidate called with candidateId: ${candidateId}`);
    
    const interviews = await this.findAll({
      where: { candidate_id: candidateId },
      include: [
        {
          model: Application,
          as: 'application',
          attributes: { exclude: ['recruiter_notes'] },
          include: [
            {
              model: Job,
              as: 'job',
              attributes: ['id', 'title']
            }
          ],
          required: false 
        },
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title']
        },
        {
          model: User,
          as: 'interviewer',
          attributes: ['id', 'name', 'email', 'phone']
        }
      ],
      order: [['scheduled_at', 'ASC']],
      ...options
    });
    
    console.log(`[InterviewRepository] Query returned ${interviews.length} interviews for candidate ${candidateId}`);
    
    interviews.forEach((interview, index) => {
      const interviewWithIncludes = interview as any;
      console.log(`[InterviewRepository] Interview ${index + 1}:`, {
        id: interviewWithIncludes.id,
        type: interviewWithIncludes.type,
        status: interviewWithIncludes.status,
        application_id: interviewWithIncludes.application_id,
        job_id: interviewWithIncludes.job_id,
        application_title: interviewWithIncludes.application?.job?.title,
        job_title: interviewWithIncludes.job?.title,
        direct_job_title: interviewWithIncludes.job?.title
      });
    });
    
    return interviews;
  }

 
  async findByInterviewer(interviewerId: string, companyId?: string, options?: FindOptions): Promise<Interview[]> {
    const whereClause: any = { interviewer_id: interviewerId };
    if (companyId) {
      whereClause.company_id = companyId;
    }

    return this.findAll({
      where: whereClause,
      include: [
        {
          model: Application,
          as: 'application',
          include: [
            {
              model: Job,
              as: 'job',
              attributes: ['id', 'title']
            }
          ]
        },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['scheduled_at', 'ASC']],
      ...options
    });
  }

  
  async findByEmployer(employerId: string, companyId?: string, options?: FindOptions): Promise<Interview[]> {
    const whereClause: any = { 
      [Op.or]: [
        { interviewer_id: employerId },
        { candidate_id: employerId }
      ]
    };
    if (companyId) {
      whereClause.company_id = companyId;
    }

    return this.findAll({
      where: whereClause,
      include: [
        {
          model: Application,
          as: 'application',
          include: [
            {
              model: Job,
              as: 'job',
              attributes: ['id', 'title']
            }
          ]
        },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['scheduled_at', 'ASC']],
      ...options
    });
  }

   
  async findAllEmployerType(companyId: string, options?: FindOptions): Promise<Interview[]> {
    const { Op } = await import('sequelize');
    return this.findAll({
      where: {
        company_id: companyId,
        type: 'employer',
        status: 'completed',
        employer_decision: null
      },
      include: [
        {
          model: Application,
          as: 'application',
          include: [
            {
              model: Job,
              as: 'job',
              attributes: ['id', 'title']
            }
          ],
          required: false
        },
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title']
        },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['scheduled_at', 'ASC']],
      ...options
    });
  }


async findByInterviewerWithDetails(interviewerId: string, companyId?: string) {
  const where: any = { interviewer_id: interviewerId };
  if (companyId) where.company_id = companyId;
  
  return this.model.findAll({
    where,
    include: [
      {
        model: User,
        as: 'candidate',
        attributes: ['id', 'name', 'email', 'phone']
      },
      {
        model: Job,
        as: 'job',
        attributes: ['id', 'title']
      },
      {
        model: Application,
        as: 'application',
        attributes: ['id'],
        include: [
          {
            model: Job,
            as: 'job',
            attributes: ['id', 'title']
          }
        ]
      }
    ],
    order: [['scheduled_at', 'DESC']]
  });
}


  async findByApplicationId(applicationId: string): Promise<Interview | null> {
    return this.findOne({
      where: { application_id: applicationId }
    });
  }

  async findSchedulingConflicts(
    candidateId: string,
    interviewerId: string,
    scheduledBefore: Date,
    transaction: Transaction
  ): Promise<Interview[]> {
    return this.findAll({
      attributes: ['id', 'candidate_id', 'interviewer_id', 'type', 'scheduled_at', 'duration_minutes'],
      where: {
        status: 'scheduled',
        [Op.or]: [
          { candidate_id: candidateId },
          { interviewer_id: interviewerId }
        ],
        scheduled_at: { [Op.lt]: scheduledBefore }
      },
      transaction
    });
  }

  async findExistingCandidateInterviewForJob(
    candidateId: string,
    type: InterviewAttributes['type'],
    jobId: string | undefined,
    transaction: Transaction
  ): Promise<Interview | null> {
    const where: any = {
      candidate_id: candidateId,
      type,
      status: { [Op.in]: ['scheduled', 'completed'] }
    };

    if (jobId) {
      where[Op.or] = [
        { job_id: jobId },
        { '$application.job_id$': jobId }
      ];
    }

    return this.findOne({
      attributes: ['id', 'status'],
      where,
      include: [
        {
          model: Application,
          as: 'application',
          attributes: ['id', 'job_id'],
          required: false
        }
      ],
      transaction
    });
  }
 }

export default new InterviewRepository();
