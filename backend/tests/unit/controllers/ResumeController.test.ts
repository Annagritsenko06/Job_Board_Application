// @ts-nocheck
import { Request, Response } from 'express';
import { jest } from '@jest/globals';
import { ResumeController } from '../../../controllers/ResumeController';
import resumeRepository from '../../../repositories/ResumeRepository';

describe('ResumeController date period validation', () => {
  const createResume = jest.spyOn(resumeRepository, 'create');
  const findResume = jest.spyOn(resumeRepository, 'findById');
  const updateResume = jest.spyOn(resumeRepository, 'update');
  const controller = new ResumeController();
  let response: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
  });

  afterAll(() => {
    createResume.mockRestore();
    findResume.mockRestore();
    updateResume.mockRestore();
  });

  it('rejects a resume with education ending before it starts', async () => {
    await controller.create({
      body: {
        education: [{ start_date: '2021-09', end_date: '2020-06' }]
      },
      user: { id: 'candidate-1' }
    } as Request, response as Response);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      error: expect.stringContaining('дата окончания не может быть раньше даты начала')
    }));
    expect(createResume).not.toHaveBeenCalled();
  });

  it('rejects an update with an invalid work period', async () => {
    findResume.mockResolvedValue({ candidate_id: 'candidate-1' } as any);

    await controller.update({
      params: { id: 'resume-1' },
      body: {
        experience: [{ start_date: '2022-01', end_date: '2021-12' }]
      },
      user: { id: 'candidate-1' }
    } as Request, response as Response);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(updateResume).not.toHaveBeenCalled();
  });
});
