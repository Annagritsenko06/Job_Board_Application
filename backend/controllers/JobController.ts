import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { JobService } from '../services/JobService';
import { UserRepository } from '../repositories/UserRepository';
import { serialize } from '../utils/serialize';

const getQueryValues = (value: unknown): string[] => {
  const values = Array.isArray(value) ? value : [value];
  return values.flatMap((item) =>
    typeof item === 'string'
      ? item.split(',').map((part) => part.trim()).filter(Boolean)
      : []
  );
};

const parseExperienceYears = (value: unknown): number | undefined | null => {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') return null;

  const years = Number(value);
  return Number.isInteger(years) && years >= 0 && years <= 60 ? years : null;
};

export class JobController {
  private jobService: JobService;
  private userRepository: UserRepository;

  constructor() {
    this.jobService = new JobService();
    this.userRepository = new UserRepository();
  }

  
  getJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        query,
        location,
        employment_type,
        salary_min,
        salary_max,
        is_remote,
        skills,
        qualification,
        experience_years_min,
        experience_years_max,
        social_package
      } = req.query;

      const filters: any = {};

      if (query) filters.query = query as string;
      if (location) filters.location = location as string;
      const employmentTypes = getQueryValues(employment_type);
      if (employmentTypes.length === 1) filters.employment_type = employmentTypes[0];
      else if (employmentTypes.length > 1) filters.employment_types = employmentTypes;

      const qualifications = getQueryValues(qualification);
      if (qualifications.length === 1) filters.qualification = qualifications[0];
      else if (qualifications.length > 1) filters.qualifications = qualifications;

      if (salary_min) filters.salary_min = parseInt(salary_min as string);
      if (salary_max) filters.salary_max = parseInt(salary_max as string);
      if (is_remote !== undefined) filters.is_remote = is_remote === 'true';
      if (skills) filters.skills = getQueryValues(skills);

      const experienceYearsMin = parseExperienceYears(experience_years_min);
      const experienceYearsMax = parseExperienceYears(experience_years_max);
      if (experienceYearsMin === null || experienceYearsMax === null) {
        res.status(400).json({
          success: false,
          error: 'Опыт должен быть целым числом от 0 до 60 лет.'
        });
        return;
      }
      if (experienceYearsMin !== undefined && experienceYearsMax !== undefined &&
        experienceYearsMin > experienceYearsMax) {
        res.status(400).json({
          success: false,
          error: 'Минимальный опыт не может быть больше максимального.'
        });
        return;
      }
      if (experienceYearsMin !== undefined) filters.experience_years_min = experienceYearsMin;
      if (experienceYearsMax !== undefined) filters.experience_years_max = experienceYearsMax;

      const jobs = await this.jobService.searchJobs(filters);

      res.json({
        success: true,
        data: serialize(jobs)
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  getJobById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userRole = (req as any).user?.role;
      const job = await this.jobService.getJobById(id, true);

      if (!job) {
        res.status(404).json({
          success: false,
          error: 'Job not found'
        });
        return;
      }

      if (userRole === 'candidate' && job.status === 'review') {
        res.status(404).json({
          success: false,
          error: 'Job not found'
        });
        return;
      }
      const serialized = serialize(job);
    
    if (serialized.skills && Array.isArray(serialized.skills)) {
      serialized.skills = serialized.skills.map((skill: any) => {
        if (skill && typeof skill === 'object' && !Array.isArray(skill)) {
         
          const values = Object.values(skill);
          if (values.length > 0 && typeof values[0] === 'string') {
            return values.join('');
          }
        }
        return skill;
      });
    }

      res.json({
        success: true,
        data: serialized
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 
  createJob = async (req: Request, res: Response): Promise<void> => {
    try {
      this.validateRequiredJobFields(req.body);
      const userId = (req as any).user.id;
      
      const defaultExpiresAt = new Date();
      defaultExpiresAt.setDate(defaultExpiresAt.getDate() + 30);
      const experienceYearsMin = this.readExperienceYears(req.body.experience_years_min, 'experience_years_min');
      const experienceYearsMax = this.readExperienceYears(req.body.experience_years_max, 'experience_years_max');
      this.validateExperienceRange(experienceYearsMin, experienceYearsMax);
      
      const jobData = {
        ...req.body,
        ...(experienceYearsMin !== undefined ? { experience_years_min: experienceYearsMin } : {}),
        ...(experienceYearsMax !== undefined ? { experience_years_max: experienceYearsMax } : {}),
        recruiter_id: userId,
        status: 'published' as const,
        expires_at: req.body.expires_at ? new Date(req.body.expires_at) : defaultExpiresAt
      };

      const job = await this.jobService.createJob(jobData);

      res.status(201).json({
        success: true,
        data: job
      });
    } catch (error: any) {
      const status = error.status || 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  };

 
  updateJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;
      const jobData = { ...req.body };
      this.validateRequiredJobFields(req.body, false);
      const hasExperienceMin = Object.prototype.hasOwnProperty.call(req.body, 'experience_years_min');
      const hasExperienceMax = Object.prototype.hasOwnProperty.call(req.body, 'experience_years_max');
      if (hasExperienceMin !== hasExperienceMax) {
        throw new Error('Для обновления диапазона укажите обе границы опыта.');
      }
      if (hasExperienceMin) {
        const experienceYearsMin = this.readExperienceYears(req.body.experience_years_min, 'experience_years_min');
        const experienceYearsMax = this.readExperienceYears(req.body.experience_years_max, 'experience_years_max');
        this.validateExperienceRange(experienceYearsMin, experienceYearsMax);
        jobData.experience_years_min = experienceYearsMin;
        jobData.experience_years_max = experienceYearsMax;
      }

      const job = await this.jobService.updateJob(id, userId, jobData);

      res.json({
        success: true,
        data: job
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  deleteJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.jobService.deleteJob(id, userId);

      res.json({
        success: true,
        message: 'Job deleted successfully'
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

 
  getMyJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const companyId = (req as any).user.company_id || req.query.company_id as string;
      const jobs = await this.jobService.getRecruiterJobs(userId, companyId);

      res.json({
        success: true,
        data: jobs
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  getMyPublishedJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const companyId = (req as any).user.company_id || req.query.company_id as string;
      const jobs = await this.jobService.getRecruiterPublishedJobs(userId, companyId);

      res.json({
        success: true,
        data: jobs
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  getMyReviewJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const companyId = (req as any).user.company_id || req.query.company_id as string;
      const jobs = await this.jobService.getReviewJobs(userId, companyId);

      res.json({
        success: true,
        data: jobs
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  sendToReview = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const job = await this.jobService.sendToReview(id, userId);

      res.json({
        success: true,
        data: job
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  renewJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;
      const { expires_at } = req.body;

      if (!expires_at) {
        res.status(400).json({
          success: false,
          error: 'expires_at is required'
        });
        return;
      }

      const job = await this.jobService.renewJob(id, userId, new Date(expires_at));

      res.json({
        success: true,
        data: job
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  checkExpiredJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const updatedCount = await this.jobService.checkAndUpdateExpiredJobs();

      res.json({
        success: true,
        data: { updatedCount }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };
getSystemStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { Application } = require('../models/Application');
    const { Job } = require('../models/Job');
    
    const [totalJobs, publishedJobs, reviewJobs, closedJobs] = await Promise.all([
      Job.count(),
      Job.count({ where: { status: 'published' } }),
      Job.count({ where: { status: 'review' } }),
      Job.count({ where: { status: 'closed' } })
    ]);

    const [totalApplications, totalHired] = await Promise.all([
      Application.count(),
      Application.count({ where: { status: 'accepted' } })
    ]);

    res.json({
      success: true,
      data: {
        totalJobs,
        totalApplications,
        totalHired,
        byStatus: {
          published: publishedJobs,
          review: reviewJobs,
          closed: closedJobs,
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const employerId = (req as any).user.id;
      const employer = await this.userRepository.findById(employerId);
      
      if (!employer || !employer.company_id) {
        res.status(422).json({
          success: false,
          error: 'Employer is not assigned to a company'
        });
        return;
      }

      const { Application } = require('../models/Application');
      const { Job } = require('../models/Job');
      
      const [totalJobs, publishedJobs, reviewJobs, closedJobs] = await Promise.all([
        Job.count({ where: { company_id: employer.company_id } }),
        Job.count({ where: { company_id: employer.company_id, status: 'published' } }),
        Job.count({ where: { company_id: employer.company_id, status: 'review' } }),
        Job.count({ where: { company_id: employer.company_id, status: 'closed' } })
      ]);

      const companyJobs = await Job.findAll({ 
        where: { company_id: employer.company_id },
        attributes: ['id']
      });
      const jobIds = companyJobs.map((job: { id: string }) => job.id);

      let totalApplications = 0;
      let totalHired = 0;
      
      if (jobIds.length > 0) {
        [totalApplications, totalHired] = await Promise.all([
          Application.count({ where: { job_id: { [Op.in]: jobIds } } }),
          Application.count({ where: { job_id: { [Op.in]: jobIds }, status: 'accepted' } })
        ]);
      }

      res.json({
        success: true,
        data: {
          totalJobs,
          totalApplications,
          totalHired,
          byStatus: {
            published: publishedJobs,
            review: reviewJobs,
            closed: closedJobs,
          }
        }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  private validateRequiredJobFields(data: Record<string, unknown>, requireAll = true): void {
    const requiredFields: Array<[string, string]> = [
      ['title', 'Название вакансии'],
      ['location', 'Локация'],
      ['qualification', 'Квалификация'],
      ['description', 'Описание вакансии'],
      ['requirements', 'Требования'],
      ['responsibilities', 'Обязанности']
    ];
    const missingFields = requiredFields
      .filter(([field]) => requireAll || Object.prototype.hasOwnProperty.call(data, field))
      .filter(([field]) => typeof data[field] !== 'string' || !data[field].trim())
      .map(([, label]) => label);

    if (missingFields.length > 0) {
      throw new Error(`Заполните обязательные поля: ${missingFields.join(', ')}.`);
    }
  }

  private readExperienceYears(value: unknown, field: string): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const years = Number(value);
    if (!Number.isInteger(years) || years < 0 || years > 60) {
      throw new Error(`Поле ${field} должно быть целым числом от 0 до 60 лет.`);
    }
    return years;
  }

  private validateExperienceRange(min: number | null | undefined, max: number | null | undefined): void {
    if (min != null && max != null && min > max) {
      throw new Error('Минимальный опыт не может быть больше максимального.');
    }
  }
}

export default new JobController();
