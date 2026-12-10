// @ts-nocheck
import { Request, Response } from 'express';
import { ApplicationController } from '../../../controllers/ApplicationController';
import { ApplicationService } from '../../../services/ApplicationService';
import { UserRepository } from '../../../repositories/UserRepository';
import { jest } from '@jest/globals';

jest.mock('../../../services/ApplicationService');
jest.mock('../../../repositories/UserRepository');

describe('ApplicationController', () => {
  let applicationController: ApplicationController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    applicationController = new ApplicationController();
    
    mockRequest = {
      body: {},
      params: {},
      query: {},
      user: null
    };
    
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    
    jest.clearAllMocks();
  });

  describe('createApplication', () => {
     it('should create a new application successfully', async () => {
    const applicationData = {
      job_id: 'job-123',
      candidate_id: 'candidate-123'
    };

    const mockUser = {
      id: 'candidate-123',
      email: 'candidate@example.com',
      role: 'candidate'
    };

    const mockApplication = {
      id: 'application-123',
      ...applicationData,
      status: 'pending',
      applied_at: new Date()
    };

    mockRequest.body = applicationData;
    (mockRequest as any).user = mockUser;

    (ApplicationService.prototype.createApplication as jest.Mock).mockResolvedValue(mockApplication);

    await applicationController.createApplication(mockRequest as Request, mockResponse as Response);

    expect(ApplicationService.prototype.createApplication).toHaveBeenCalledWith({
      job_id: 'job-123',
      candidate_id: 'candidate-123',
    
    });
    expect(mockResponse.status).toHaveBeenCalledWith(201);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: true,
      data: mockApplication
    });
  });

  it('should handle missing job_id', async () => {
    const applicationData = {
      candidate_id: 'candidate-123'
    };

    const mockUser = {
      id: 'candidate-123',
      email: 'candidate@example.com',
      role: 'candidate'
    };

    mockRequest.body = applicationData;
    (mockRequest as any).user = mockUser;

    await applicationController.createApplication(mockRequest as Request, mockResponse as Response);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      error: 'job_id is required'
    });
    });

    it('should handle duplicate application', async () => {
      const applicationData = {
        job_id: 'job-123',
        resume_id: 'resume-123'
      };

      const mockUser = {
        id: 'candidate-123',
        email: 'candidate@example.com',
        role: 'candidate'
      };

      mockRequest.body = applicationData;
      (mockRequest as any).user = mockUser;

      const error = new Error('You have already applied for this job');
      (ApplicationService.prototype.createApplication as jest.Mock).mockRejectedValue(error);

      await applicationController.createApplication(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'You have already applied for this job'
      });
    });

    it('should handle job not found', async () => {
      const applicationData = {
        job_id: 'nonexistent-job',
        resume_id: 'resume-123'
      };

      const mockUser = {
        id: 'candidate-123',
        email: 'candidate@example.com',
        role: 'candidate'
      };

      mockRequest.body = applicationData;
      (mockRequest as any).user = mockUser;

      const error = new Error('Job not found');
      (ApplicationService.prototype.createApplication as jest.Mock).mockRejectedValue(error);

      await applicationController.createApplication(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Job not found'
      });
    });

    it('should handle unavailable job', async () => {
      const applicationData = {
        job_id: 'closed-job',
        resume_id: 'resume-123'
      };

      const mockUser = {
        id: 'candidate-123',
        email: 'candidate@example.com',
        role: 'candidate'
      };

      mockRequest.body = applicationData;
      (mockRequest as any).user = mockUser;

      const error = new Error('Job is not available');
      (ApplicationService.prototype.createApplication as jest.Mock).mockRejectedValue(error);

      await applicationController.createApplication(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(422);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Job is not available'
      });
    });
  });

  describe('getMy', () => {
    it('should return applications for a candidate', async () => {
      const mockApplications = [
        {
          id: 'app-1',
          job_id: 'job-1',
          candidate_id: 'candidate-123',
          status: 'pending'
        },
        {
          id: 'app-2',
          job_id: 'job-2',
          candidate_id: 'candidate-123',
          status: 'reviewed'
        }
      ];

      const mockUser = {
        id: 'candidate-123',
        email: 'candidate@example.com',
        role: 'candidate'
      };

      (mockRequest as any).user = mockUser;

      (ApplicationService.prototype.getCandidateApplications as jest.Mock).mockResolvedValue(mockApplications);

      await applicationController.getMy(mockRequest as Request, mockResponse as Response);

      expect(ApplicationService.prototype.getCandidateApplications).toHaveBeenCalledWith('candidate-123');
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockApplications
      });
    });
  });

  describe('getMy', () => {
    it('does not expose internal recruiter notes in the candidate response', async () => {
      mockRequest.user = { id: 'candidate-123' } as any;
      (ApplicationService.prototype.getCandidateApplications as jest.Mock).mockResolvedValue([
        {
          get: () => ({
            id: 'app-123',
            status: 'offer',
            recruiter_notes: 'Внутренний комментарий'
          })
        }
      ]);

      await applicationController.getMy(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: [{ id: 'app-123', status: 'offer' }]
      });
    });
  });

  describe('getMyAsRecruiter', () => {
    it('should return applications for a recruiter', async () => {
      const mockApplications = [
        {
          id: 'app-1',
          job_id: 'job-1',
          candidate_id: 'candidate-1',
          status: 'pending'
        }
      ];

      const mockUser = {
        id: 'recruiter-123',
        email: 'recruiter@example.com',
        role: 'recruiter'
      };

      (mockRequest as any).user = mockUser;

      (ApplicationService.prototype.getRecruiterApplications as jest.Mock).mockResolvedValue(mockApplications);

      await applicationController.getMyAsRecruiter(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockApplications
      });
    });
  });

  describe('updateStatus', () => {
    it('should update application status successfully', async () => {
      const updateData = {
        status: 'accepted',
        recruiter_notes: 'Good candidate'
      };

      const mockUser = {
        id: 'recruiter-123',
        email: 'recruiter@example.com',
        role: 'recruiter'
      };

      const mockUpdatedApplication = {
        id: 'app-123',
        status: 'accepted'
      };

      mockRequest.params = { id: 'app-123' };
      mockRequest.body = updateData;
      (mockRequest as any).user = mockUser;

      (ApplicationService.prototype.updateApplicationStatus as jest.Mock).mockResolvedValue(mockUpdatedApplication);

      await applicationController.updateStatus(mockRequest as Request, mockResponse as Response);

      expect(ApplicationService.prototype.updateApplicationStatus).toHaveBeenCalledWith('app-123', 'accepted', 'Good candidate');
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockUpdatedApplication
      });
    });

    it('should handle missing status', async () => {
      const updateData = {
        recruiter_notes: 'Good candidate'
      };

      const mockUser = {
        id: 'recruiter-123',
        email: 'recruiter@example.com',
        role: 'recruiter'
      };

      mockRequest.params = { id: 'app-123' };
      mockRequest.body = updateData;
      (mockRequest as any).user = mockUser;

      await applicationController.updateStatus(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'status is required'
      });
    });

    it('should handle application errors', async () => {
      const updateData = {
        status: 'rejected'
      };

      const mockUser = {
        id: 'recruiter-123',
        email: 'recruiter@example.com',
        role: 'recruiter'
      };

      mockRequest.params = { id: 'nonexistent-app' };
      mockRequest.body = updateData;
      (mockRequest as any).user = mockUser;

      const error = new Error('Application not found');
      (ApplicationService.prototype.updateApplicationStatus as jest.Mock).mockRejectedValue(error);

      await applicationController.updateStatus(mockRequest as Request, mockResponse as Response);

      expect(ApplicationService.prototype.updateApplicationStatus).toHaveBeenCalled();
    });
  });
});
