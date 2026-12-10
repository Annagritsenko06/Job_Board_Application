import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { ApplicationRepository } from '../repositories/ApplicationRepository';
import { JobRepository } from '../repositories/JobRepository';
import { UserRepository } from '../repositories/UserRepository';
import { Application, ApplicationCreationAttributes, ApplicationAttributes } from '../models/Application';
import { Favorite } from '../models/Favorite';
import { User } from '../models/User';
import { UserCompany } from '../models/UserCompany';
import { MessageRepository } from '../repositories/MessageRepository';
import { emitNewMessage } from '../realtime/socketServer';

export class ApplicationService {
  private applicationRepository: ApplicationRepository;
  private jobRepository: JobRepository;

  constructor() {
    this.applicationRepository = new ApplicationRepository();
    this.jobRepository = new JobRepository();
  }

  async createApplication(data: ApplicationCreationAttributes): Promise<Application> {
    const job = await this.jobRepository.findById(data.job_id);
    if (!job) {
      throw new Error('Job not found');
    }

    if (job.status !== 'published') {
      throw new Error('Job is not available for applications');
    }

    const existingApplication = await this.applicationRepository.checkExisting(
      data.job_id,
      data.candidate_id
    );

    if (existingApplication) {
      throw new Error('You have already applied to this job');
    }

    const application = await sequelize.transaction(async (transaction) => {
      const createdApplication = await this.applicationRepository.create({
        ...data,
        applied_at: new Date()
      }, { transaction });

      await this.jobRepository.incrementApplications(data.job_id, { transaction });

      return createdApplication;
    });

    const messageRepository = new MessageRepository();
    
    console.log(`Job details:`, {
      job_id: data.job_id,
      job_title: job?.title,
      candidate_id: data.candidate_id
    });
    
    if (job) {
      try {
        const userCompanies = await UserCompany.findAll({
          where: { company_id: job.company_id },
          attributes: ['user_id']
        });

        const recruiterIds = new Set(userCompanies.map(({ user_id }) => user_id));
        const [linkedRecruiters, directlyAssignedRecruiters] = await Promise.all([
          recruiterIds.size > 0
            ? User.findAll({
              where: { id: { [Op.in]: [...recruiterIds] }, role: 'recruiter', is_active: true }
              })
            : Promise.resolve([]),
          job.company_id
            ? User.findAll({
              where: { company_id: job.company_id, role: 'recruiter', is_active: true }
              })
            : Promise.resolve([])
        ]);
        const recruiters = [...new Map(
          [...linkedRecruiters, ...directlyAssignedRecruiters].map((recruiter) => [recruiter.id, recruiter])
        ).values()];

        if (recruiters.length === 0) {
          console.log(`No recruiters found for company ${job.company_id}`);
        } else {
          const messageResults = await Promise.allSettled(recruiters.map(async (recruiter) => {
            const message = await messageRepository.send({
              sender_id: data.candidate_id,
              receiver_id: recruiter.id,
              subject: `Новый отклик на вакансию "${job.title}"`,
              content: `Здравствуйте! Я откликнулся на вашу вакансию "${job.title}". Буду рад обсудить детали.`,
              application_id: application.id,
              job_id: job.id
            });
            emitNewMessage(message);
          }));

          for (const result of messageResults) {
            if (result.status === 'rejected') {
              console.error(`Failed to notify a recruiter about application ${application.id}:`, result.reason);
            }
          }
        }
      } catch (error) {
        console.error(` Error creating message for application ${application.id}:`, error);
      }
    }

    return application;
  }

  async getCandidateApplications(candidateId: string): Promise<Application[]> {
    const applications = await this.applicationRepository.findByCandidate(candidateId);

    return applications.filter(app => app.status !== 'rejected');
  }

  async getJobApplications(jobId: string): Promise<Application[]> {
    return this.applicationRepository.findByJob(jobId);
  }

  
  async getJobApplicationsForOffer(jobId: string): Promise<Application[]> {
    return this.applicationRepository.findForOffer(jobId);
  }

  async getEmployerStats(employerId: string): Promise<{
    pending: number;  
    hired: number;    
    rejected: number;  
    total: number;     
  }> {
    const userRepository = new UserRepository();
    const employer = await userRepository.findById(employerId);
    
    if (!employer || !employer.company_id) {
      return { pending: 0, hired: 0, rejected: 0, total: 0 };
    }

    const { Job } = await import('../models/Job');
    const { Application } = await import('../models/Application');
    const { Interview } = await import('../models/Interview');
    
    const jobs = await Job.findAll({ 
      where: { company_id: employer.company_id },
      attributes: ['id']
    });
    
    const jobIds = jobs.map(job => job.id);
    
    const applications = jobIds.length > 0
      ? await Application.findAll({ where: { job_id: jobIds } })
      : [];
    const rejectedApplicationIds = new Set(
      applications.filter((app) => app.status === 'rejected').map((app) => app.id)
    );
    const rejectedInterviews = await Interview.findAll({
      where: {
        company_id: employer.company_id,
        type: 'employer',
        employer_decision: 'rejected'
      },
      attributes: ['application_id']
    });

    const hired = applications.filter(app => app.status === 'accepted').length;
    const rejectedApplications = rejectedApplicationIds.size;
    const additionalRejectedInterviews = rejectedInterviews.filter((interview) =>
      !interview.application_id || !rejectedApplicationIds.has(interview.application_id)
    ).length;
    const rejected = rejectedApplications + additionalRejectedInterviews;
    const pending = applications.filter(app => 
      app.status === 'interview' || app.status === 'offer'
    ).length;

    return {
      pending,
      hired,
      rejected,
      total: applications.length
    };
  }

  
  async getRecruiterApplications(recruiterId: string, companyId?: string): Promise<Application[]> {
   
    return this.applicationRepository.findByCompany(companyId || '');
  }

  
  async updateApplicationStatus(
    id: string,
    status: ApplicationAttributes['status'],
    notes?: string
  ): Promise<Application> {
    const [, applications] = await this.applicationRepository.updateStatus(id, status, notes);
    if (applications.length === 0) {
      throw new Error('Application not found');
    }
    return applications[0];
  }

  
  async sendOffer(id: string, notes?: string): Promise<Application> {
    const application = await this.applicationRepository.findById(id);
    if (!application) {
      throw new Error('Application not found');
    }

    const hasPassedEmployerInterview = await this.applicationRepository.hasPassedEmployerInterview(id);
    if (!hasPassedEmployerInterview) {
      throw new Error('Candidate must complete employer interview before receiving offer');
    }

    const [, applications] = await this.applicationRepository.update(id, {
      status: 'offer',
      recruiter_notes: notes || 'Поздравляем! Мы готовы сделать вам предложение о работе.'
    } as any);

    if (applications.length === 0) {
      throw new Error('Failed to send offer');
    }
    return applications[0];
  }

 
  async acceptOffer(id: string, candidateId: string): Promise<Application> {
    const application = await this.applicationRepository.findById(id);
    if (!application || application.candidate_id !== candidateId) {
      throw new Error('Application not found or unauthorized');
    }

    if (application.status !== 'offer') {
      throw new Error('No offer to accept');
    }

    const [, applications] = await this.applicationRepository.update(id, {
      status: 'accepted'
    } as any);

    if (applications.length === 0) {
      throw new Error('Failed to accept offer');
    }
    return applications[0];
  }

 
  async declineOffer(id: string, candidateId: string): Promise<Application> {
    const application = await this.applicationRepository.findById(id);
    if (!application || application.candidate_id !== candidateId) {
      throw new Error('Application not found or unauthorized');
    }

    if (application.status !== 'offer') {
      throw new Error('No offer to decline');
    }

    const [, applications] = await this.applicationRepository.update(id, {
      status: 'rejected',
      recruiter_notes: (application.recruiter_notes || '') + '\n\nКандидат отклонил предложение о работе.'
    } as any);

    if (applications.length === 0) {
      throw new Error('Failed to decline offer');
    }
    return applications[0];
  }

  
  async redirectCandidate(
    applicationId: string,
    recruiterId: string,
    newJobId: string,
    notes?: string
  ): Promise<Application> {
    const application = await this.applicationRepository.findById(applicationId);
    if (!application) {
      throw new Error('Application not found');
    }

    const job = await this.jobRepository.findById(application.job_id);
    if (!job) {
      throw new Error('Job not found');
    }
    
    const newJob = await this.jobRepository.findById(newJobId);
    if (!newJob) {
      throw new Error('New job not found');
    }

    const existingApplication = await this.applicationRepository.checkExisting(
      newJobId,
      application.candidate_id
    );

    if (existingApplication) {
      throw new Error('Candidate has already applied to this job');
    }

    const newApplication = await this.applicationRepository.create({
      job_id: newJobId,
      candidate_id: application.candidate_id,
      status: 'pending',
      recruiter_notes: notes || `Перенаправлен с вакансии "${job.title}"`,
      applied_at: new Date()
    });

    await this.jobRepository.incrementApplications(newJobId);

    return newApplication;
  }


  async getCandidatesForInterview(
    jobId: string,
    recruiterId: string
  ): Promise<{
    applications: Array<{
      id: string;
      candidate_id: string;
      candidate_name: string;
      candidate_email: string;
      resume_id?: string;
      cover_letter?: string;
      status: string;
      applied_at: Date;
      is_favorite: boolean;
    }>;
    favorites: Array<{
      candidate_id: string;
      candidate_name: string;
      candidate_email: string;
      added_at: Date;
    }>;
  }> {
    const applications = await this.applicationRepository.findByJob(jobId);
    
    const favorites = await Favorite.findAll({
      where: {
        user_id: recruiterId
      },
      include: [{
        model: (await import('../models/User')).User,
        as: 'candidate',
        attributes: ['id', 'name', 'email']
      }]
    });

    const applicationCandidates = await Promise.all(
      applications.map(async (app) => {
        const userRepository = new UserRepository();
        const candidate = await userRepository.findById(app.candidate_id);
        
        const isFavorite = await Favorite.findOne({
          where: {
            user_id: recruiterId,
            candidate_id: app.candidate_id
          }
        });

        return {
          id: app.id,
          candidate_id: app.candidate_id,
          candidate_name: candidate?.name || 'Неизвестный кандидат',
          candidate_email: candidate?.email || '',
          status: app.status,
          applied_at: app.applied_at,
          is_favorite: !!isFavorite
        };
      })
    );

    const favoriteCandidates = favorites.map(fav => ({
      candidate_id: fav.candidate_id,
      candidate_name: (fav as any).candidate?.name || 'Неизвестный кандидат',
      candidate_email: (fav as any).candidate?.email || '',
      added_at: fav.created_at
    }));

    return {
      applications: applicationCandidates,
      favorites: favoriteCandidates
    };
  }

  
  async createApplicationFromInterview(data: ApplicationCreationAttributes): Promise<Application> {
    const job = await this.jobRepository.findById(data.job_id);
    if (!job) {
      throw new Error('Job not found');
    }

    const existingApplication = await this.applicationRepository.findExisting(
      data.job_id,
      data.candidate_id
    );

    if (existingApplication) {
      return existingApplication;
    }

    const newApplication = await this.applicationRepository.create({
      ...data,
      applied_at: new Date()
    });

    await this.jobRepository.incrementApplications(data.job_id);

    return newApplication;
  }
}

export default new ApplicationService();
