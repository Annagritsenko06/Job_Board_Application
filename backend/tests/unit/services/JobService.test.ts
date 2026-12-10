// @ts-nocheck
import { JobService } from '../../../services/JobService';
import { JobRepository } from '../../../repositories/JobRepository';
import { UserRepository } from '../../../repositories/UserRepository';
import { Job } from '../../../models/Job';
import { User } from '../../../models/User';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../../repositories/JobRepository');
jest.mock('../../../repositories/UserRepository');

// Mock the repository instances
const mockJobRepositoryInstance = {
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  findAll: jest.fn(),
  findReviewJobs: jest.fn(),
  findByRecruiter: jest.fn(),
  search: jest.fn(),
  incrementViews: jest.fn(),
  sendToReview: jest.fn(),
  renew: jest.fn(),
  findExpiredJobs: jest.fn()
};

const mockUserRepositoryInstance = {
  findById: jest.fn()
};

(JobRepository as jest.MockedClass<typeof JobRepository>).mockImplementation(() => mockJobRepositoryInstance as any);
(UserRepository as jest.MockedClass<typeof UserRepository>).mockImplementation(() => mockUserRepositoryInstance as any);

describe('JobService', () => {
  let jobService: JobService;
  let mockJobRepository: any;
  let mockUserRepository: any;

  beforeEach(() => {
    jest.clearAllMocks();
    jobService = new JobService();
  });

  describe('createJob', () => {
it('should create a job successfully', async () => {
  const jobData: any = {
    title: 'Developer',
    location: 'Remote',
     recruiter_id: 'recruiter-id', 
    salary_min: 50000,
    salary_max: 80000,
    description: 'Great job',
    requirements: 'Experience',
    responsibilities: 'Code',
    employment_type: 'full-time'
  };

  const mockRecruiter = { id: 'recruiter-id', company_id: 'company-id', role: 'recruiter' };
  const mockJob = { id: 'job-id', ...jobData };

  mockUserRepositoryInstance.findById.mockResolvedValue(mockRecruiter);
  mockJobRepositoryInstance.create.mockResolvedValue(mockJob);

  const result = await jobService.createJob(jobData, 'recruiter-id'); 

  expect(mockUserRepositoryInstance.findById).toHaveBeenCalledWith('recruiter-id');
  expect(mockJobRepositoryInstance.create).toHaveBeenCalled();
  expect(result).toEqual(mockJob);
});
    it('should use recruiter company if company_id not provided', async () => {
      const jobData: JobCreationAttributes = {
        title: 'Frontend Developer',
        location: 'Минск',
        employment_type: 'full-time',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        skills: ['React'],
        recruiter_id: 'recruiter-id'
      };

      const mockRecruiter = {
        id: 'recruiter-id',
        company_id: 'recruiter-company-id',
        role: 'recruiter'
      };

      const mockJob = {
        id: 'job-id',
        ...jobData,
        company_id: 'recruiter-company-id',
        status: 'draft'
      } as Job;

      mockUserRepositoryInstance.findById.mockResolvedValue(mockRecruiter);
      mockJobRepositoryInstance.create.mockResolvedValue(mockJob);

      const result = await jobService.createJob(jobData);

      expect(mockJobRepositoryInstance.create).toHaveBeenCalledWith(expect.objectContaining({
        company_id: 'recruiter-company-id'
      }));
      expect(result).toEqual(mockJob);
    });

    it('should throw error if recruiter not found', async () => {
      const jobData: JobCreationAttributes = {
        title: 'Frontend Developer',
        location: 'Минск',
        employment_type: 'full-time',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        skills: ['React'],
        recruiter_id: 'non-existent-id'
      };

      mockUserRepositoryInstance.findById.mockResolvedValue(null);

      await expect(jobService.createJob(jobData)).rejects.toThrow('Recruiter not found');
      expect(mockJobRepositoryInstance.create).not.toHaveBeenCalled();
    });

    it('should throw error if recruiter not assigned to company', async () => {
      const jobData: JobCreationAttributes = {
        title: 'Frontend Developer',
        location: 'Минск',
        employment_type: 'full-time',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        skills: ['React'],
        recruiter_id: 'recruiter-id'
      };

      const mockRecruiter = {
        id: 'recruiter-id',
        company_id: null,
        role: 'recruiter'
      };

      mockUserRepositoryInstance.findById.mockResolvedValue(mockRecruiter);

      await expect(jobService.createJob(jobData)).rejects.toThrow('Recruiter is not assigned to a company');
      expect(mockJobRepositoryInstance.create).not.toHaveBeenCalled();
    });

    it('should throw error if recruiter does not have access to company', async () => {
      const jobData: JobCreationAttributes = {
        title: 'Frontend Developer',
        location: 'Минск',
        employment_type: 'full-time',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        skills: ['React'],
        recruiter_id: 'recruiter-id',
        company_id: 'different-company-id'
      };

      const mockRecruiter = {
        id: 'recruiter-id',
        company_id: 'recruiter-company-id',
        role: 'recruiter'
      };

      mockUserRepositoryInstance.findById.mockResolvedValue(mockRecruiter);

      await expect(jobService.createJob(jobData)).rejects.toThrow('Recruiter does not have access to this company');
      expect(mockJobRepositoryInstance.create).not.toHaveBeenCalled();
    });
  });

  describe('updateJob', () => {
    it('should update a job successfully', async () => {
      const jobId = 'job-id';
      const updateData = {
        title: 'Updated Job Title',
        salary_min: 1500,
        salary_max: 2500
      };

      const existingJob = {
        id: jobId,
        recruiter_id: 'recruiter-id',
        company_id: 'company-id'
      } as Job;

      const mockRecruiter = {
        id: 'recruiter-id',
        company_id: 'company-id',
        role: 'recruiter'
      };

      const updatedJob = {
        ...existingJob,
        ...updateData
      } as Job;

      mockJobRepositoryInstance.findById.mockResolvedValue(existingJob);
      mockUserRepositoryInstance.findById.mockResolvedValue(mockRecruiter);
      mockJobRepositoryInstance.update.mockResolvedValue([1, [updatedJob]]);

      const result = await jobService.updateJob(jobId, 'recruiter-id', updateData);

      expect(mockJobRepositoryInstance.findById).toHaveBeenCalledWith(jobId);
      expect(mockJobRepositoryInstance.findById).toHaveBeenCalledWith('job-id');
      expect(mockJobRepositoryInstance.update).toHaveBeenCalledWith(jobId, updateData);
      expect(result).toEqual(updatedJob);
    });

    it('should throw error if job not found', async () => {
      const jobId = 'non-existent-job-id';
      const updateData = { title: 'Updated Title' };

      mockJobRepositoryInstance.findById.mockResolvedValue(null);

      await expect(jobService.updateJob(jobId, 'recruiter-id', updateData))
        .rejects.toThrow('Job not found');
      expect(mockJobRepositoryInstance.update).not.toHaveBeenCalled();
    });

   
  });

  describe('deleteJob', () => {
    it('should delete a job successfully', async () => {
      const jobId = 'job-id';
      const userId = 'recruiter-id';

      const existingJob = {
        id: jobId,
        recruiter_id: userId,
        company_id: 'company-id'
      } as Job;

      const updatedJob = {
        ...existingJob,
        status: 'closed'
      } as Job;

      mockJobRepositoryInstance.findById.mockResolvedValue(existingJob);
      mockJobRepositoryInstance.update.mockResolvedValue([1, [updatedJob]]);

      await jobService.deleteJob(jobId, userId);

      expect(mockJobRepositoryInstance.findById).toHaveBeenCalledWith(jobId);
      expect(mockJobRepositoryInstance.update).toHaveBeenCalledWith(jobId, { status: 'closed' });
    });

    it('should throw error if job not found', async () => {
      const jobId = 'non-existent-job-id';
      const userId = 'recruiter-id';

      mockJobRepositoryInstance.findById.mockResolvedValue(null);

      await expect(jobService.deleteJob(jobId, userId))
        .rejects.toThrow('Job not found');
      expect(mockJobRepositoryInstance.update).not.toHaveBeenCalled();
    });

    
  });

  describe('getJobById', () => {
    it('should return job by id', async () => {
      const jobId = 'job-id';
      const mockJob = {
        id: jobId,
        title: 'Frontend Developer'
      } as Job;

      mockJobRepositoryInstance.findById.mockResolvedValue(mockJob);

      const result = await jobService.getJobById(jobId);

      expect(mockJobRepositoryInstance.findById).toHaveBeenCalledWith(jobId);
      expect(result).toEqual(mockJob);
    });

    it('increments views only when requested', async () => {
      const mockJob = { id: 'job-id', title: 'Frontend Developer' } as Job;
      mockJobRepositoryInstance.findById.mockResolvedValue(mockJob);

      await expect(jobService.getJobById('job-id', true)).resolves.toEqual(mockJob);

      expect(mockJobRepositoryInstance.incrementViews).toHaveBeenCalledWith('job-id');
    });

    it('should return null if job not found', async () => {
      const jobId = 'non-existent-job-id';

      mockJobRepositoryInstance.findById.mockResolvedValue(null);

      const result = await jobService.getJobById(jobId);

      expect(result).toBeNull();
    });
  });

  describe('searchJobs', () => {
    it('should search jobs with filters', async () => {
      const filters = {
        location: 'Минск',
        employment_type: 'full-time',
        salary_min: 1000,
        skills: ['React']
      };

      const mockJobs = [
        { id: 'job-1', title: 'Frontend Developer' },
        { id: 'job-2', title: 'React Developer' }
      ] as Job[];

      mockJobRepositoryInstance.search.mockResolvedValue(mockJobs);

      const result = await jobService.searchJobs(filters);

      expect(mockJobRepositoryInstance.search).toHaveBeenCalledWith(filters);
      expect(result).toEqual(mockJobs);
    });

    it('should search jobs without filters', async () => {
      const mockJobs = [
        { id: 'job-1', title: 'Frontend Developer' }
      ] as Job[];

      mockJobRepositoryInstance.search.mockResolvedValue(mockJobs);

      const result = await jobService.searchJobs({});

      expect(mockJobRepositoryInstance.search).toHaveBeenCalledWith({});
      expect(result).toEqual(mockJobs);
    });
  });

  describe('getReviewJobs', () => {
    it('should return jobs in review status', async () => {
      const recruiterId = 'recruiter-id';
      const mockJobs = [
        { id: 'job-1', status: 'review', recruiter_id: recruiterId },
        { id: 'job-2', status: 'review', recruiter_id: recruiterId }
      ] as Job[];

      mockJobRepositoryInstance.findReviewJobs.mockResolvedValue(mockJobs);

      const result = await jobService.getReviewJobs(recruiterId);

      expect(mockJobRepositoryInstance.findReviewJobs).toHaveBeenCalledWith(recruiterId, undefined);
      expect(result).toEqual(mockJobs);
    });
  });

  describe('renewJob', () => {
    it('renews a job that is under review', async () => {
      const expiresAt = new Date('2026-12-31T00:00:00.000Z');
      const renewedJob = { id: 'job-id', status: 'published', expires_at: expiresAt } as Job;
      mockJobRepositoryInstance.findById.mockResolvedValue({ id: 'job-id', status: 'review' });
      mockJobRepositoryInstance.renew.mockResolvedValue([1, [renewedJob]]);

      await expect(jobService.renewJob('job-id', 'recruiter-id', expiresAt)).resolves.toEqual(renewedJob);

      expect(mockJobRepositoryInstance.renew).toHaveBeenCalledWith('job-id', expiresAt);
    });

    it('rejects renewal when the job is not under review', async () => {
      mockJobRepositoryInstance.findById.mockResolvedValue({ id: 'job-id', status: 'published' });

      await expect(jobService.renewJob('job-id', 'recruiter-id', new Date()))
        .rejects.toThrow('Only jobs in review status can be renewed');

      expect(mockJobRepositoryInstance.renew).not.toHaveBeenCalled();
    });
  });

  describe('checkAndUpdateExpiredJobs', () => {
    it('sends each expired job to review and returns the number updated', async () => {
      mockJobRepositoryInstance.findExpiredJobs.mockResolvedValue([
        { id: 'expired-1' },
        { id: 'expired-2' }
      ]);

      await expect(jobService.checkAndUpdateExpiredJobs()).resolves.toBe(2);

      expect(mockJobRepositoryInstance.sendToReview).toHaveBeenNthCalledWith(1, 'expired-1');
      expect(mockJobRepositoryInstance.sendToReview).toHaveBeenNthCalledWith(2, 'expired-2');
    });

    it('returns zero when no expired jobs are found', async () => {
      mockJobRepositoryInstance.findExpiredJobs.mockResolvedValue([]);

      await expect(jobService.checkAndUpdateExpiredJobs()).resolves.toBe(0);
      expect(mockJobRepositoryInstance.sendToReview).not.toHaveBeenCalled();
    });
  });
});
