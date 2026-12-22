// @ts-nocheck
import { Request, Response } from 'express';
import { JobController } from '../../../controllers/JobController';
import { JobService } from '../../../services/JobService';
import { UserRepository } from '../../../repositories/UserRepository';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../../services/JobService');
jest.mock('../../../repositories/UserRepository');

describe('JobController', () => {
  let jobController: JobController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    jobController = new JobController();
    
    mockRequest = {
      query: {},
      params: {},
      body: {},
      user: null
    };
    
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      send: jest.fn()
    };
    
    jest.clearAllMocks();
  });

  describe('getJobs', () => {
    it('should return jobs with filters', async () => {
      const mockJobs = [
        { id: '1', title: 'Frontend Developer' },
        { id: '2', title: 'Backend Developer' }
      ];

      mockRequest.query = {
        query: 'developer',
        location: 'Минск',
        salary_min: '1000',
        salary_max: '3000'
      };

      (JobService.prototype.searchJobs as jest.Mock).mockResolvedValue(mockJobs);

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.searchJobs).toHaveBeenCalledWith({
        query: 'developer',
        location: 'Минск',
        salary_min: 1000,
        salary_max: 3000
      });
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockJobs
      });
    });

    it('should handle empty query parameters', async () => {
      const mockJobs = [];

      mockRequest.query = {};

      (JobService.prototype.searchJobs as jest.Mock).mockResolvedValue(mockJobs);

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.searchJobs).toHaveBeenCalledWith({});
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockJobs
      });
    });

    it('should pass multiple employment types, qualifications, and skills to the search', async () => {
      mockRequest.query = {
        employment_type: ['full-time', 'part-time'],
        qualification: ['Начальный уровень', 'Средний уровень'],
        skills: 'React, TypeScript'
      };

      (JobService.prototype.searchJobs as jest.Mock).mockResolvedValue([]);

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.searchJobs).toHaveBeenCalledWith({
        employment_types: ['full-time', 'part-time'],
        qualifications: ['Начальный уровень', 'Средний уровень'],
        skills: ['React', 'TypeScript']
      });
    });

    it('should pass zero-valued experience range filters to the search', async () => {
      mockRequest.query = {
        experience_years_min: '0',
        experience_years_max: '3'
      };
      (JobService.prototype.searchJobs as jest.Mock).mockResolvedValue([]);

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.searchJobs).toHaveBeenCalledWith({
        experience_years_min: 0,
        experience_years_max: 3
      });
    });

    it('should reject an inverted experience range', async () => {
      mockRequest.query = {
        experience_years_min: '4',
        experience_years_max: '2'
      };

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(JobService.prototype.searchJobs).not.toHaveBeenCalled();
    });

    it('should handle search errors', async () => {
      mockRequest.query = {};
      
      const error = new Error('Database error');
      (JobService.prototype.searchJobs as jest.Mock).mockRejectedValue(error);

      await jobController.getJobs(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Database error'
      });
    });
  });

  describe('getJobById', () => {
    it('should return job by id', async () => {
      const mockJob = {
        id: '1',
        title: 'Frontend Developer',
        description: 'Job description'
      };

      mockRequest.params = { id: '1' };

      (JobService.prototype.getJobById as jest.Mock).mockResolvedValue(mockJob);

      await jobController.getJobById(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.getJobById).toHaveBeenCalledWith('1', true);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockJob
      });
    });

    it('should handle job not found', async () => {
      mockRequest.params = { id: '999' };

      (JobService.prototype.getJobById as jest.Mock).mockResolvedValue(null);

      await jobController.getJobById(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Job not found'
      });
    });
  });

  describe('createJob', () => {
    it('should create a new job', async () => {
      const jobData = {
        title: 'Frontend Developer',
        location: 'Минск',
        qualification: 'Разработчик',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        experience_years_min: 0,
        experience_years_max: 15,
        salary_min: 1000,
        salary_max: 2000
      };

      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      const mockCreatedJob = {
        id: 'job-id',
        ...jobData,
        recruiter_id: 'user-id',
        status: 'published'
      };

      mockRequest.body = jobData;
      mockRequest.user = mockUser;

      (JobService.prototype.createJob as jest.Mock).mockResolvedValue(mockCreatedJob);

      await jobController.createJob(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.createJob).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Frontend Developer',
          recruiter_id: 'user-id',
          status: 'published',
          expires_at: expect.any(Date)
        })
      );
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCreatedJob
      });
    });

    it('should reject a job with more than 15 years of required experience', async () => {
      mockRequest.body = {
        title: 'Frontend Developer',
        location: 'Минск',
        qualification: 'Разработчик',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities',
        experience_years_max: 16
      };
      mockRequest.user = { id: 'user-id', role: 'recruiter' } as any;

      await jobController.createJob(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.createJob).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Поле experience_years_max должно быть целым числом от 0 до 15 лет.'
      });
    });

    it('should reject a job with missing required text fields', async () => {
      mockRequest.body = {
        title: 'Frontend Developer',
        location: 'Минск',
        qualification: 'Разработчик',
        description: '   ',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities'
      };
      mockRequest.user = { id: 'user-id', role: 'recruiter' } as any;

      await jobController.createJob(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.createJob).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Заполните обязательные поля: Описание вакансии.'
      });
    });

    it('should handle create job errors', async () => {
      const jobData = {
        title: 'Frontend Developer',
        location: 'Минск',
        qualification: 'Разработчик',
        description: 'Job description',
        requirements: 'Requirements',
        responsibilities: 'Responsibilities'
      };

      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      mockRequest.body = jobData;
      mockRequest.user = mockUser;

      const error = new Error('Validation error');
      (JobService.prototype.createJob as jest.Mock).mockRejectedValue(error);

      await jobController.createJob(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Validation error'
      });
    });
  });

  describe('updateJob', () => {
    it('should update a job', async () => {
      const updateData = {
        title: 'Updated Frontend Developer',
        salary_max: 2500
      };

      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      const mockUpdatedJob = {
        id: '1',
        ...updateData
      };

      mockRequest.params = { id: '1' };
      mockRequest.body = updateData;
      mockRequest.user = mockUser;

      (JobService.prototype.updateJob as jest.Mock).mockResolvedValue(mockUpdatedJob);

      await jobController.updateJob(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.updateJob).toHaveBeenCalledWith('1', 'user-id', updateData);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockUpdatedJob
      });
    });

    it('should handle update job errors', async () => {
      const updateData = {
        title: 'Updated Frontend Developer'
      };

      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      mockRequest.params = { id: '1' };
      mockRequest.body = updateData;
      mockRequest.user = mockUser;

      const error = new Error('Job not found');
      (JobService.prototype.updateJob as jest.Mock).mockRejectedValue(error);

      await jobController.updateJob(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Job not found'
      });
    });
  });

  describe('deleteJob', () => {
    it('should delete a job', async () => {
      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      mockRequest.params = { id: '1' };
      mockRequest.user = mockUser;

      (JobService.prototype.deleteJob as jest.Mock).mockResolvedValue(true);

      await jobController.deleteJob(mockRequest as Request, mockResponse as Response);

      expect(JobService.prototype.deleteJob).toHaveBeenCalledWith('1', mockUser.id);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        message: 'Job deleted successfully'
      });
    });

    it('should handle delete errors', async () => {
      const mockUser = {
        id: 'user-id',
        role: 'recruiter'
      };

      mockRequest.params = { id: '1' };
      mockRequest.user = mockUser;

      const error = new Error('Job not found');
      (JobService.prototype.deleteJob as jest.Mock).mockRejectedValue(error);

      await jobController.deleteJob(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Job not found'
      });
    });
  });
});
