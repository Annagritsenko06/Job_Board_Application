import { JobRepository } from '../repositories/JobRepository';
import { UserRepository } from '../repositories/UserRepository';
import { Job, JobCreationAttributes, JobAttributes } from '../models/Job';


export class JobService {
  private jobRepository: JobRepository;
  private userRepository: UserRepository;

  constructor() {
    this.jobRepository = new JobRepository();
    this.userRepository = new UserRepository();
  }

 
  async createJob(data: JobCreationAttributes): Promise<Job> {
    // TODO: Реализовать проверку прав доступа после удаления recruiter_id
    const recruiterId = (data as any).recruiter_id;
    if (!recruiterId) {
      const err: any = new Error('recruiter_id is required');
      err.status = 400;
      throw err;
    }
    const recruiter = await this.userRepository.findById(recruiterId);
    if (!recruiter) {
      const err: any = new Error('Recruiter not found');
      err.status = 404;
      throw err;
    }

    let companyId = (data as any).company_id;
    
    if (!companyId) {
      if (!recruiter.company_id) {
        const err: any = new Error('Recruiter is not assigned to a company');
        err.status = 422;
        throw err;
      }
      companyId = recruiter.company_id;
    } else {
      if (recruiter.company_id !== companyId) {
        const err: any = new Error('Recruiter does not have access to this company');
        err.status = 403;
        throw err;
      }
    }

    const { ...jobData } = data as any;
    delete jobData.company;
    jobData.company_id = companyId;
    
    return this.jobRepository.create(jobData);
  }


  async getJobById(id: string, incrementViews = false): Promise<Job | null> {
    const job = await this.jobRepository.findById(id);

    if (job && incrementViews) {
      await this.jobRepository.incrementViews(id);
    }

    return job;
  }

 
  async getRecruiterJobs(recruiterId: string, companyId?: string): Promise<Job[]> {
    // Если companyId передан - используем его для фильтрации
    if (companyId) {
      return this.jobRepository.findByCompany(companyId);
    }
  }


  async getRecruiterPublishedJobs(recruiterId: string, companyId?: string): Promise<Job[]> {
    // Если companyId передан - используем его для фильтрации
    if (companyId) {
      return this.jobRepository.findPublishedByCompany(companyId);
    }
    return [];
  }

  
  async searchJobs(filters: {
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
  }): Promise<Job[]> {
   return this.jobRepository.search(filters) || [];
  }

  
  async updateJob(
    id: string,
    recruiterId: string,
    data: Partial<JobAttributes>
  ): Promise<Job> {
    const job = await this.jobRepository.findById(id);
    if (!job) {
      throw new Error('Job not found');
    }
  
    const [, jobs] = await this.jobRepository.update(id, data);
    return jobs[0];
  }

  
  async deleteJob(id: string, recruiterId: string): Promise<void> {
    const job = await this.jobRepository.findById(id);
    if (!job) {
      throw new Error('Job not found');
    }

   
    await this.jobRepository.update(id, { status: 'closed' });
  }


  async sendToReview(id: string, recruiterId: string): Promise<Job> {
    // Проверяем права доступа
    const job = await this.jobRepository.findById(id);
    if (!job) {
      throw new Error('Job not found');
    }

    const { UserCompany } = await import('../models/UserCompany');
    const hasAccess = await UserCompany.findOne({
      where: { user_id: recruiterId, company_id: job.company_id }
    });

    if (!hasAccess) {
      throw new Error('Unauthorized');
    }

    const [, jobs] = await this.jobRepository.sendToReview(id);
    return jobs[0];
  }

 
  async renewJob(id: string, recruiterId: string, expiresAt: Date): Promise<Job> {
    // Проверяем права доступа
    const job = await this.jobRepository.findById(id);
    if (!job) {
      throw new Error('Job not found');
    }


    if (job.status !== 'review') {
      throw new Error('Only jobs in review status can be renewed');
    }

    const [, jobs] = await this.jobRepository.renew(id, expiresAt);
    return jobs[0];
  }

 
  async getReviewJobs(recruiterId?: string, companyId?: string): Promise<Job[]> {
    return this.jobRepository.findReviewJobs(recruiterId, companyId);
  }

 
  async checkAndUpdateExpiredJobs(): Promise<number> {
    const expiredJobs = await this.jobRepository.findExpiredJobs();
    let updatedCount = 0;

    for (const job of expiredJobs) {
      await this.jobRepository.sendToReview(job.id);
      updatedCount++;
    }

    return updatedCount;
  }
}

export default new JobService();
