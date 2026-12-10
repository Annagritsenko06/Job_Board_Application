import { Request, Response } from 'express';
import { jest } from '@jest/globals';
import aiController from '../../../controllers/AIController';
import { CompanyRepository } from '../../../repositories/CompanyRepository';
import aiContentService from '../../../services/AIContentService';

describe('AIController.generateCompanyDescription', () => {
  const findCompany = jest.spyOn(CompanyRepository.prototype, 'findById');
  const generateDescription = jest.spyOn(aiContentService, 'generateCompanyDescription');

  let response: Response;

  beforeEach(() => {
    jest.clearAllMocks();
    findCompany.mockResolvedValue({ oked_name: 'Разработка программного обеспечения' } as any);
    generateDescription.mockResolvedValue('Черновик описания компании.');
    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;
  });

  it('uses the company identifier to include its registered business activity', async () => {
    const companyId = 'c52a4542-2c2d-4c12-8d94-728ee32c3408';
    const request = {
      body: {
        companyId,
        name: 'Тестовая компания',
        existingDescription: ''
      }
    } as Request;

    await aiController.generateCompanyDescription(request, response);

    expect(findCompany).toHaveBeenCalledWith(companyId);
    expect(generateDescription).toHaveBeenCalledWith({
      name: 'Тестовая компания',
      existingDescription: '',
      activity: 'Разработка программного обеспечения'
    });
    expect(response.json).toHaveBeenCalledWith({
      success: true,
      data: { description: 'Черновик описания компании.' }
    });
  });
});
