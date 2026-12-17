// @ts-nocheck
import { ApplicationService } from '../../../services/ApplicationService';
import { ApplicationRepository } from '../../../repositories/ApplicationRepository';
import { JobRepository } from '../../../repositories/JobRepository';
import { Application, ApplicationCreationAttributes } from '../../../models/Application';
import { Interview } from '../../../models/Interview';
import { Job } from '../../../models/Job';
import { UserRepository } from '../../../repositories/UserRepository';
import { UserCompany } from '../../../models/UserCompany';
import { User } from '../../../models/User';
import { MessageRepository } from '../../../repositories/MessageRepository';
import { sequelize } from '../../../config/database';
import { jest } from '@jest/globals';

jest.mock('../../../repositories/ApplicationRepository');
jest.mock('../../../repositories/JobRepository');

const mockApplicationRepositoryInstance = {
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  updateStatus: jest.fn(),
  delete: jest.fn(),
  findAll: jest.fn(),
  findByCandidate: jest.fn(),
  findByJob: jest.fn(),
  checkExisting: jest.fn(),
  findExisting: jest.fn(),
  getEmployerStats: jest.fn()
};

const mockJobRepositoryInstance = {
  findById: jest.fn(),
  incrementApplications: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  findAll: jest.fn()
};

ApplicationRepository.mockImplementation(() => mockApplicationRepositoryInstance);
JobRepository.mockImplementation(() => mockJobRepositoryInstance);

describe('ApplicationService', () => {
  let applicationService;
  let mockApplicationRepository;
  let mockJobRepository;
  const transaction = { id: 'application-transaction' };

  beforeEach(() => {
    jest.clearAllMocks();
    mockJobRepositoryInstance.incrementApplications.mockResolvedValue(undefined);
    (sequelize as any).transaction = jest.fn(async (callback: (transaction: object) => Promise<unknown>) =>
      callback(transaction)
    );
    applicationService = new ApplicationService();
  });

  describe('createApplication', () => {
    it('notifies every recruiter assigned to the job company', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      };
      const linkedRecruiters = [{ id: 'recruiter-1' }, { id: 'recruiter-2' }];
      const directRecruiters = [{ id: 'recruiter-2' }];
      const findCompanyMembers = jest.spyOn(UserCompany, 'findAll')
        .mockResolvedValue([{ user_id: 'recruiter-1' }, { user_id: 'recruiter-2' }] as any);
      const findRecruiters = jest.spyOn(User, 'findAll')
        .mockResolvedValueOnce(linkedRecruiters as any)
        .mockResolvedValueOnce(directRecruiters as any);
      const sendMessage = jest.spyOn(MessageRepository.prototype, 'send')
        .mockImplementation(async (data) => ({ ...data, id: `message-${data.receiver_id}` } as any));

      mockJobRepositoryInstance.findById.mockResolvedValue({
        id: 'job-id',
        title: 'Frontend Developer',
        company_id: 'company-id',
        status: 'published'
      } as Job);
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue(null);
      mockApplicationRepositoryInstance.create.mockResolvedValue({
        id: 'application-id',
        ...applicationData
      } as Application);
      mockJobRepositoryInstance.incrementApplications.mockResolvedValue(undefined);

      try {
        await applicationService.createApplication(applicationData);

        expect(sendMessage).toHaveBeenCalledTimes(2);
        expect(sendMessage.mock.calls.map(([message]) => message.receiver_id).sort())
          .toEqual(['recruiter-1', 'recruiter-2']);
      } finally {
        findCompanyMembers.mockRestore();
        findRecruiters.mockRestore();
        sendMessage.mockRestore();
      }
    });

    it('should create an application successfully', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'job-id',
        candidate_id: 'candidate-id',
        cover_letter: 'I am interested in this position'
      };

      const mockJob = {
        id: 'job-id',
        title: 'Frontend Developer',
        status: 'published'
      } as Job;

      const mockApplication = {
        id: 'application-id',
        ...applicationData,
        applied_at: new Date()
      } as Application;

      mockJobRepositoryInstance.findById.mockResolvedValue(mockJob);
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue(null);
      mockApplicationRepositoryInstance.create.mockResolvedValue(mockApplication);
      mockJobRepositoryInstance.incrementApplications.mockResolvedValue(undefined);

      const result = await applicationService.createApplication(applicationData);

      expect(mockJobRepositoryInstance.findById).toHaveBeenCalledWith('job-id');
      expect(mockApplicationRepositoryInstance.checkExisting).toHaveBeenCalledWith('job-id', 'candidate-id');
      expect(mockApplicationRepositoryInstance.create).toHaveBeenCalledWith({
        ...applicationData,
        applied_at: expect.any(Date)
      }, { transaction });
      expect(mockJobRepositoryInstance.incrementApplications).toHaveBeenCalledWith(
        'job-id',
        { transaction }
      );
      expect(result).toEqual(mockApplication);
    });

    it('rolls back the application transaction if incrementing the counter fails', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      };
      mockJobRepositoryInstance.findById.mockResolvedValue({
        id: 'job-id',
        status: 'published'
      });
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue(false);
      mockApplicationRepositoryInstance.create.mockResolvedValue({ id: 'application-id' });
      mockJobRepositoryInstance.incrementApplications.mockRejectedValue(new Error('Counter update failed'));

      await expect(applicationService.createApplication(applicationData))
        .rejects.toThrow('Counter update failed');

      expect(mockApplicationRepositoryInstance.create).toHaveBeenCalledWith(
        expect.objectContaining({ job_id: 'job-id', candidate_id: 'candidate-id' }),
        { transaction }
      );
      expect(mockJobRepositoryInstance.incrementApplications).toHaveBeenCalledWith(
        'job-id',
        { transaction }
      );
    });

    it('should throw error if job not found', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'non-existent-job-id',
        candidate_id: 'candidate-id'
      };

      mockJobRepositoryInstance.findById.mockResolvedValue(null);

      await expect(applicationService.createApplication(applicationData))
        .rejects.toThrow('Job not found');
      expect(mockApplicationRepositoryInstance.create).not.toHaveBeenCalled();
      expect(mockJobRepositoryInstance.incrementApplications).not.toHaveBeenCalled();
    });

    it('should throw error if job is not published', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      };

      const mockJob = {
        id: 'job-id',
        status: 'draft'
      } as Job;

      mockJobRepositoryInstance.findById.mockResolvedValue(mockJob);

      await expect(applicationService.createApplication(applicationData))
        .rejects.toThrow('Job is not available for applications');
      expect(mockApplicationRepositoryInstance.create).not.toHaveBeenCalled();
      expect(mockJobRepositoryInstance.incrementApplications).not.toHaveBeenCalled();
    });

    it('should throw error if application already exists', async () => {
      const applicationData: ApplicationCreationAttributes = {
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      };

      const mockJob = {
        id: 'job-id',
        status: 'published'
      } as Job;

      const existingApplication = {
        id: 'existing-application-id'
      } as Application;

      mockJobRepositoryInstance.findById.mockResolvedValue(mockJob);
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue(existingApplication);

      await expect(applicationService.createApplication(applicationData))
        .rejects.toThrow('You have already applied to this job');
      expect(mockApplicationRepositoryInstance.create).not.toHaveBeenCalled();
      expect(mockJobRepositoryInstance.incrementApplications).not.toHaveBeenCalled();
    });
  });

  describe('getJobApplications', () => {
    it('should return applications for a job', async () => {
      const jobId = 'job-id';
      const mockApplications = [
        { id: 'app-1', job_id: jobId, candidate_id: 'candidate-1' },
        { id: 'app-2', job_id: jobId, candidate_id: 'candidate-2' }
      ] as Application[];

      mockApplicationRepositoryInstance.findByJob.mockResolvedValue(mockApplications);

      const result = await applicationService.getJobApplications(jobId);

      expect(mockApplicationRepositoryInstance.findByJob).toHaveBeenCalledWith(jobId);
      expect(result).toEqual(mockApplications);
    });
  });

  describe('getCandidateApplications', () => {
    it('should include rejected applications for a candidate', async () => {
      const candidateId = 'candidate-id';
      const mockApplications = [
        { id: 'app-1', candidate_id: candidateId, job_id: 'job-1' },
        { id: 'app-2', candidate_id: candidateId, job_id: 'job-2', status: 'rejected' }
      ] as Application[];

      mockApplicationRepositoryInstance.findByCandidate.mockResolvedValue(mockApplications);

      const result = await applicationService.getCandidateApplications(candidateId);

      expect(mockApplicationRepositoryInstance.findByCandidate).toHaveBeenCalledWith(candidateId);
      expect(result).toEqual(mockApplications);
    });
  });

  describe('updateApplicationStatus', () => {
    it('should update application status successfully', async () => {
      const applicationId = 'application-id';
      const newStatus = 'accepted';
      const recruiterId = 'recruiter-id';

      const existingApplication = {
        id: applicationId,
        job_id: 'job-id',
        candidate_id: 'candidate-id',
        status: 'pending'
      } as Application;

      const updatedApplication = {
        ...existingApplication,
        status: newStatus
      } as Application;

      mockApplicationRepositoryInstance.updateStatus.mockResolvedValue([1, [updatedApplication]]);

      const result = await applicationService.updateApplicationStatus(applicationId, newStatus, recruiterId);

      expect(mockApplicationRepositoryInstance.updateStatus).toHaveBeenCalledWith(applicationId, newStatus, recruiterId);
      expect(result).toEqual(updatedApplication);
    });

    it('should throw error if application not found', async () => {
      const applicationId = 'non-existent-id';
      const newStatus = 'accepted';
      const recruiterId = 'recruiter-id';

      mockApplicationRepositoryInstance.updateStatus.mockResolvedValue([0, []]);

      await expect(applicationService.updateApplicationStatus(applicationId, newStatus, recruiterId))
        .rejects.toThrow('Application not found');
    });
  });

  describe('getEmployerStats', () => {
    it('returns zeroed statistics when the employer has no company', async () => {
      const findEmployer = jest.spyOn(UserRepository.prototype, 'findById')
        .mockResolvedValue({ company_id: null } as any);

      try {
        await expect(applicationService.getEmployerStats('employer-1')).resolves.toEqual({
          pending: 0,
          hired: 0,
          rejected: 0,
          total: 0
        });
      } finally {
        findEmployer.mockRestore();
      }
    });

    it('counts rejected interviews without double-counting rejected applications', async () => {
      const findEmployer = jest.spyOn(UserRepository.prototype, 'findById')
        .mockResolvedValue({ company_id: 'company-1' } as any);
      const findJobs = jest.spyOn(Job, 'findAll')
        .mockResolvedValue([{ id: 'job-1' }] as any);
      const findApplications = jest.spyOn(Application, 'findAll')
        .mockResolvedValue([
          { id: 'application-1', status: 'rejected' },
          { id: 'application-2', status: 'interview' }
        ] as any);
      const findRejectedInterviews = jest.spyOn(Interview, 'findAll')
        .mockResolvedValue([
          { application_id: 'application-1' },
          { application_id: null },
          { application_id: 'application-3' }
        ] as any);

      try {
        await expect(applicationService.getEmployerStats('employer-1')).resolves.toEqual({
          pending: 1,
          hired: 0,
          rejected: 3,
          total: 2
        });
      } finally {
        findEmployer.mockRestore();
        findJobs.mockRestore();
        findApplications.mockRestore();
        findRejectedInterviews.mockRestore();
      }
    });
  });

  describe('sendOffer', () => {
    it('sends an offer only after a passed employer interview', async () => {
      const application = { id: 'application-id', status: 'interview' };
      const offeredApplication = { ...application, status: 'offer', recruiter_notes: 'Offer details' };
      mockApplicationRepositoryInstance.findById.mockResolvedValue(application);
      mockApplicationRepositoryInstance.hasPassedEmployerInterview = jest.fn().mockResolvedValue(true);
      mockApplicationRepositoryInstance.update.mockResolvedValue([1, [offeredApplication]]);

      await expect(applicationService.sendOffer('application-id', 'Offer details'))
        .resolves.toEqual(offeredApplication);

      expect(mockApplicationRepositoryInstance.update).toHaveBeenCalledWith('application-id', {
        status: 'offer',
        recruiter_notes: 'Offer details'
      });
    });

    it('rejects an offer when the employer interview has not been passed', async () => {
      mockApplicationRepositoryInstance.findById.mockResolvedValue({ id: 'application-id' });
      mockApplicationRepositoryInstance.hasPassedEmployerInterview = jest.fn().mockResolvedValue(false);

      await expect(applicationService.sendOffer('application-id'))
        .rejects.toThrow('Candidate must complete employer interview before receiving offer');

      expect(mockApplicationRepositoryInstance.update).not.toHaveBeenCalled();
    });
  });

  describe('acceptOffer', () => {
    it('accepts an offer belonging to the candidate', async () => {
      const offeredApplication = {
        id: 'application-id',
        candidate_id: 'candidate-id',
        status: 'offer'
      };
      const acceptedApplication = { ...offeredApplication, status: 'accepted' };
      mockApplicationRepositoryInstance.findById.mockResolvedValue(offeredApplication);
      mockApplicationRepositoryInstance.update.mockResolvedValue([1, [acceptedApplication]]);

      await expect(applicationService.acceptOffer('application-id', 'candidate-id'))
        .resolves.toEqual(acceptedApplication);

      expect(mockApplicationRepositoryInstance.update).toHaveBeenCalledWith('application-id', {
        status: 'accepted'
      });
    });

    it('does not accept an offer for a different application status', async () => {
      mockApplicationRepositoryInstance.findById.mockResolvedValue({
        id: 'application-id',
        candidate_id: 'candidate-id',
        status: 'interview'
      });

      await expect(applicationService.acceptOffer('application-id', 'candidate-id'))
        .rejects.toThrow('No offer to accept');

      expect(mockApplicationRepositoryInstance.update).not.toHaveBeenCalled();
    });
  });

  describe('declineOffer', () => {
    it('declines an offer and preserves existing recruiter notes', async () => {
      const offeredApplication = {
        id: 'application-id',
        candidate_id: 'candidate-id',
        status: 'offer',
        recruiter_notes: 'Initial offer'
      };
      const rejectedApplication = { ...offeredApplication, status: 'rejected' };
      mockApplicationRepositoryInstance.findById.mockResolvedValue(offeredApplication);
      mockApplicationRepositoryInstance.update.mockResolvedValue([1, [rejectedApplication]]);

      await expect(applicationService.declineOffer('application-id', 'candidate-id'))
        .resolves.toEqual(rejectedApplication);

      expect(mockApplicationRepositoryInstance.update).toHaveBeenCalledWith('application-id', {
        status: 'rejected',
        recruiter_notes: 'Initial offer\n\nКандидат отклонил предложение о работе.'
      });
    });
  });

  describe('redirectCandidate', () => {
    it('creates an application for the new job and increments its application count', async () => {
      const redirectedApplication = { id: 'new-application', candidate_id: 'candidate-id' };
      mockApplicationRepositoryInstance.findById.mockResolvedValue({
        id: 'application-id',
        job_id: 'old-job',
        candidate_id: 'candidate-id'
      });
      mockJobRepositoryInstance.findById
        .mockResolvedValueOnce({ id: 'old-job', title: 'Old job' })
        .mockResolvedValueOnce({ id: 'new-job', title: 'New job' });
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue(null);
      mockApplicationRepositoryInstance.create.mockResolvedValue(redirectedApplication);

      await expect(applicationService.redirectCandidate(
        'application-id',
        'recruiter-id',
        'new-job'
      )).resolves.toEqual(redirectedApplication);

      expect(mockApplicationRepositoryInstance.create).toHaveBeenCalledWith(expect.objectContaining({
        job_id: 'new-job',
        candidate_id: 'candidate-id',
        status: 'pending',
        recruiter_notes: 'Перенаправлен с вакансии "Old job"',
        applied_at: expect.any(Date)
      }));
      expect(mockJobRepositoryInstance.incrementApplications).toHaveBeenCalledWith('new-job');
    });

    it('does not redirect a candidate who already applied to the new job', async () => {
      mockApplicationRepositoryInstance.findById.mockResolvedValue({
        id: 'application-id',
        job_id: 'old-job',
        candidate_id: 'candidate-id'
      });
      mockJobRepositoryInstance.findById
        .mockResolvedValueOnce({ id: 'old-job', title: 'Old job' })
        .mockResolvedValueOnce({ id: 'new-job' });
      mockApplicationRepositoryInstance.checkExisting.mockResolvedValue({ id: 'existing-application' });

      await expect(applicationService.redirectCandidate(
        'application-id',
        'recruiter-id',
        'new-job'
      )).rejects.toThrow('Candidate has already applied to this job');

      expect(mockApplicationRepositoryInstance.create).not.toHaveBeenCalled();
      expect(mockJobRepositoryInstance.incrementApplications).not.toHaveBeenCalled();
    });
  });

  describe('createApplicationFromInterview', () => {
    it('returns an existing application instead of creating a duplicate', async () => {
      const existingApplication = { id: 'existing-application' };
      mockJobRepositoryInstance.findById.mockResolvedValue({ id: 'job-id' });
      mockApplicationRepositoryInstance.findExisting.mockResolvedValue(existingApplication);

      await expect(applicationService.createApplicationFromInterview({
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      })).resolves.toBe(existingApplication);

      expect(mockApplicationRepositoryInstance.create).not.toHaveBeenCalled();
      expect(mockJobRepositoryInstance.incrementApplications).not.toHaveBeenCalled();
    });

    it('creates an application and increments the job count when no duplicate exists', async () => {
      const createdApplication = { id: 'application-id' };
      mockJobRepositoryInstance.findById.mockResolvedValue({ id: 'job-id' });
      mockApplicationRepositoryInstance.findExisting.mockResolvedValue(null);
      mockApplicationRepositoryInstance.create.mockResolvedValue(createdApplication);

      await expect(applicationService.createApplicationFromInterview({
        job_id: 'job-id',
        candidate_id: 'candidate-id'
      })).resolves.toBe(createdApplication);

      expect(mockApplicationRepositoryInstance.create).toHaveBeenCalledWith(expect.objectContaining({
        job_id: 'job-id',
        candidate_id: 'candidate-id',
        applied_at: expect.any(Date)
      }));
      expect(mockJobRepositoryInstance.incrementApplications).toHaveBeenCalledWith('job-id');
    });
  });
});
