// @ts-nocheck
import { Request, Response } from 'express';
import { jest } from '@jest/globals';
import { InterviewController } from '../../../controllers/InterviewController';
import interviewRepository from '../../../repositories/InterviewRepository';
import applicationRepository from '../../../repositories/ApplicationRepository';
import userRepository from '../../../repositories/UserRepository';
import { MessageRepository } from '../../../repositories/MessageRepository';
import { sequelize } from '../../../config/database';

describe('InterviewController.employerReject', () => {
  const findInterview = jest.spyOn(interviewRepository, 'findById');
  const updateInterview = jest.spyOn(interviewRepository, 'update');
  const updateApplicationStatus = jest.spyOn(applicationRepository, 'updateStatus');
  const findEmployer = jest.spyOn(userRepository, 'findById');
  const sendMessage = jest.spyOn(MessageRepository.prototype, 'send');
  const runTransaction = jest.fn();
  const controller = new InterviewController();

  let response: Partial<Response>;
  const transaction = { id: 'test-transaction' };

  beforeEach(() => {
    jest.clearAllMocks();
    findInterview.mockResolvedValue({
      id: 'interview-1',
      status: 'completed',
      type: 'employer',
      company_id: 'company-1',
      candidate_id: 'candidate-1',
      interviewer_id: 'recruiter-1',
      application_id: 'application-1'
    } as any);
    updateInterview.mockResolvedValue([1, []] as any);
    updateApplicationStatus.mockResolvedValue([1, []] as any);
    findEmployer.mockResolvedValue({ company_id: 'company-1' } as any);
    sendMessage.mockImplementation(async (data) => ({ ...data, id: `message-${data.receiver_id}` } as any));
    runTransaction.mockImplementation(async (callback: any) => callback(transaction));
    (sequelize as any).transaction = runTransaction;
    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
  });

  afterAll(() => {
    findInterview.mockRestore();
    updateInterview.mockRestore();
    updateApplicationStatus.mockRestore();
    findEmployer.mockRestore();
    sendMessage.mockRestore();
  });

  it('rejects the application and notifies the candidate without employer notes', async () => {
    const request = {
      params: { id: 'interview-1' },
      body: { notes: 'Внутренний комментарий' },
      user: { id: 'employer-1' }
    } as Request;

    await controller.employerReject(request, response as Response);

    expect(updateInterview).toHaveBeenCalledWith(
      'interview-1',
      { employer_decision: 'rejected' },
      { where: { id: 'interview-1' }, transaction }
    );
    expect(updateApplicationStatus).toHaveBeenCalledWith(
      'application-1',
      'rejected',
      undefined,
      transaction
    );
    expect(sendMessage).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        sender_id: 'recruiter-1',
        receiver_id: 'candidate-1',
        subject: 'Результат собеседования',
        content: expect.stringContaining('работодатель отказал вам')
      }),
      { transaction }
    );
    expect(sendMessage.mock.calls[0][0].content).not.toContain('Внутренний комментарий');
    expect(sendMessage).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        receiver_id: 'recruiter-1',
        content: expect.stringContaining('Внутренний комментарий')
      }),
      { transaction }
    );
  });
});
