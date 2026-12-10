// @ts-nocheck
import { Request, Response } from 'express';
import { CompanyController } from '../../../controllers/CompanyController';
import { CompanyRepository } from '../../../repositories/CompanyRepository';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../../repositories/CompanyRepository');

describe('CompanyController', () => {
  let companyController: CompanyController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    companyController = new CompanyController();
    
    mockRequest = {
      params: {},
      query: {},
      body: {}
    };
    
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    
    jest.clearAllMocks();
  });

  describe('getAll', () => {
    it('should return all companies successfully', async () => {
      const mockCompanies = [
        {
          id: '1',
          name: 'Company A',
          logo_url: 'https://example.com/logo1.png',
          description: 'Description A'
        },
        {
          id: '2',
          name: 'Company B',
          logo_url: 'https://example.com/logo2.png',
          description: 'Description B'
        }
      ];

      (CompanyRepository.prototype.findAll as jest.Mock).mockResolvedValue(mockCompanies);

      await companyController.getAll(mockRequest as Request, mockResponse as Response);

      expect(CompanyRepository.prototype.findAll).toHaveBeenCalledWith({
        attributes: ['id', 'name', 'logo_url', 'description'],
        order: [['name', 'ASC']]
      });
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCompanies
      });
    });

    it('should handle database errors', async () => {
      const error = new Error('Database connection failed');
      (CompanyRepository.prototype.findAll as jest.Mock).mockRejectedValue(error);

      await companyController.getAll(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Database connection failed'
      });
    });
  });

  describe('getById', () => {
    it('should return company by id successfully', async () => {
      const mockCompany = {
        id: '1',
        name: 'Company A',
        logo_url: 'https://example.com/logo1.png',
        description: 'Description A',
        website: 'https://company-a.com'
      };

      mockRequest.params = { id: '1' };

      (CompanyRepository.prototype.findById as jest.Mock).mockResolvedValue(mockCompany);

      await companyController.getById(mockRequest as Request, mockResponse as Response);

      expect(CompanyRepository.prototype.findById).toHaveBeenCalledWith('1');
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCompany
      });
    });

    it('should handle company not found', async () => {
      mockRequest.params = { id: '999' };

      (CompanyRepository.prototype.findById as jest.Mock).mockResolvedValue(null);

      await companyController.getById(mockRequest as Request, mockResponse as Response);

      expect(CompanyRepository.prototype.findById).toHaveBeenCalledWith('999');
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Company not found'
      });
    });

    it('should handle database errors', async () => {
      const error = new Error('Database connection failed');
      mockRequest.params = { id: '1' };

      (CompanyRepository.prototype.findById as jest.Mock).mockRejectedValue(error);

      await companyController.getById(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Database connection failed'
      });
    });
  });
});
