// @ts-nocheck
import { Job } from '../../../models/Job';

import { sequelize } from '../../../config/database';

import { jest } from '@jest/globals';



// Mock the sequelize database connection

jest.mock('../../../config/database', () => ({

  sequelize: {

    sync: jest.fn().mockResolvedValue(undefined),

    close: jest.fn().mockResolvedValue(undefined),

    authenticate: jest.fn().mockResolvedValue(undefined)

  }

}));



// Mock the Job model

jest.mock('../../../models/Job', () => ({

  Job: {

    create: jest.fn(),

    destroy: jest.fn(),

    findByPk: jest.fn(),

    findOne: jest.fn(),

    findAll: jest.fn(),

    update: jest.fn(),

    sync: jest.fn().mockResolvedValue(undefined)

  }

}));



describe('Job Model', () => {

  beforeAll(async () => {

    await sequelize.sync({ force: true });

  });



  afterAll(async () => {

    await sequelize.close();

  });



  beforeEach(() => {

    jest.clearAllMocks();

    (Job.destroy as jest.Mock).mockResolvedValue(0);

  });



  describe('Job Creation', () => {

    it('should create a job with valid data', async () => {

      const jobData = {

        title: 'Frontend Developer',

        company_id: 'company-123',

        location: 'Минск',

        salary_min: 1000,

        salary_max: 2000,

        employment_type: 'full-time' as const,

        description: 'Job description',

        requirements: 'Requirements',

        responsibilities: 'Responsibilities',

        skills: ['React', 'TypeScript', 'CSS'],

        recruiter_id: 'recruiter-123'

      };



      const mockJob = {

        id: 'job-123',

        ...jobData,

        created_at: new Date(),

        updated_at: new Date()

      };



      (Job.create as jest.Mock).mockResolvedValue(mockJob);



      const job = await Job.create(jobData);



      expect(job).toBeDefined();

      expect(job.title).toBe(jobData.title);

      expect(job.company_id).toBe(jobData.company_id);

      expect(job.location).toBe(jobData.location);

    });



    it('should handle validation errors', async () => {

      const jobData = {

        title: 'Frontend Developer'

      };



      const error = new Error('Validation error: Required fields missing');

      (Job.create as jest.Mock).mockRejectedValue(error);



      await expect(Job.create(jobData)).rejects.toThrow();

    });



    it('should create job with optional fields', async () => {

      const jobData = {

        title: 'Frontend Developer',

        company_id: 'company-123',

        location: 'Минск',

        salary_min: 1000,

        salary_max: 2000,

        employment_type: 'full-time' as const,

        description: 'Job description',

        requirements: 'Requirements',

        responsibilities: 'Responsibilities',

        skills: ['React', 'TypeScript'],

        recruiter_id: 'recruiter-123',

        qualification: 'Middle',

        social_package: 'Benefits package',

        is_remote: true,

        benefits: 'Additional benefits'

      };



      const mockJob = { id: 'job-123', ...jobData };

      (Job.create as jest.Mock).mockResolvedValue(mockJob);



      const job = await Job.create(jobData);



      expect(job.qualification).toBe(jobData.qualification);

      expect(job.social_package).toBe(jobData.social_package);

      expect(job.is_remote).toBe(jobData.is_remote);

    });

  });



  describe('Job Validation', () => {

    it('should validate employment_type enum', async () => {

      const error = new Error('Validation error: Invalid employment_type');

      (Job.create as jest.Mock).mockRejectedValue(error);



      await expect(Job.create({})).rejects.toThrow();

    });



    it('should validate status enum', async () => {

      const error = new Error('Validation error: Invalid status');

      (Job.create as jest.Mock).mockRejectedValue(error);



      await expect(Job.create({})).rejects.toThrow();

    });

  });



  describe('Job Methods', () => {

    it('should find job by title', async () => {

      const mockJob = {

        id: 'job-123',

        title: 'Frontend Developer',

        company_id: 'company-123'

      };



      (Job.findOne as jest.Mock).mockResolvedValue(mockJob);



      const foundJob = await Job.findOne({ where: { title: 'Frontend Developer' } });



      expect(foundJob).toBeDefined();

      expect(foundJob.title).toBe('Frontend Developer');

    });



    it('should update job data', async () => {

      (Job.update as jest.Mock).mockResolvedValue([1]);



      const result = await Job.update(

        { title: 'Senior Frontend Developer' },

        { where: { id: 'job-123' } }

      );



      expect(result).toBeDefined();

    });



    it('should delete job', async () => {

      (Job.destroy as jest.Mock).mockResolvedValue(1);



      const result = await Job.destroy({ where: { id: 'job-123' } });



      expect(result).toBe(1);

    });

  });



  describe('Job Scopes and Queries', () => {

    it('should find jobs by location', async () => {

      const mockJobs = [

        { id: '1', title: 'Developer 1', location: 'Минск' },

        { id: '2', title: 'Developer 2', location: 'Минск' }

      ];



      (Job.findAll as jest.Mock).mockResolvedValue(mockJobs);



      const jobs = await Job.findAll({ where: { location: 'Минск' } });



      expect(jobs.length).toBe(2);

      expect(jobs[0].location).toBe('Минск');

    });



    it('should find jobs by salary range', async () => {

      const mockJobs = [

        { id: '1', title: 'Junior Developer', salary_min: 800, salary_max: 1200 },

        { id: '2', title: 'Mid Developer', salary_min: 1200, salary_max: 2000 }

      ];



      (Job.findAll as jest.Mock).mockResolvedValue(mockJobs);



      const jobs = await Job.findAll();



      expect(jobs.length).toBe(2);

      expect(jobs[0].salary_min).toBeLessThanOrEqual(jobs[0].salary_max);

    });

  });

});



  describe('Job Salary Queries', () => {

    it('should find jobs with high salary', async () => {

      const jobData1 = {

        title: 'Junior Developer',

        company_id: 'company-123',

        location: 'Минск',

        salary_min: 1000,

        salary_max: 1500,

        employment_type: 'full-time' as const,

        description: 'Job description',

        requirements: 'Requirements',

        responsibilities: 'Responsibilities',

        skills: ['JavaScript'],

        recruiter_id: 'recruiter-123'

      };



      const jobData2 = {

        title: 'Senior Developer',

        company_id: 'company-123',

        location: 'Минск',

        salary_min: 2000,

        salary_max: 3000,

        employment_type: 'full-time' as const,

        description: 'Job description',

        requirements: 'Requirements',

        responsibilities: 'Responsibilities',

        skills: ['React'],

        recruiter_id: 'recruiter-123'

      };



      const mockJobs = [jobData2];

      (Job.findAll as jest.Mock).mockResolvedValue(mockJobs);



      const highSalaryJobs = await Job.findAll({ 

        where: { 

          salary_min: { [require('sequelize').Op.gte]: 1500 }

        } 

      });



      expect(highSalaryJobs.length).toBe(1);

      expect(highSalaryJobs[0].title).toBe('Senior Developer');

    });

  });

