// @ts-nocheck
import { Request, Response } from 'express';
import { AdminController } from '../../../controllers/AdminController';
import { UserRepository } from '../../../repositories/UserRepository';
import { CompanyRepository } from '../../../repositories/CompanyRepository';
import { sequelize } from '../../../config/database';
import { User, UserCompany } from '../../../models';
import bcrypt from 'bcrypt';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../../repositories/UserRepository');
jest.mock('../../../repositories/CompanyRepository');
jest.mock('bcrypt');

describe('AdminController', () => {
  let adminController: AdminController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    adminController = new AdminController();
    
    mockRequest = {
      query: {},
      params: {},
      body: {},
      user: { id: 'admin-id', role: 'admin' }
    };
    
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    
    jest.clearAllMocks();
  });

  describe('updateUserCompanies', () => {
    const transaction = { LOCK: { UPDATE: 'UPDATE' } };
    const findUser = jest.spyOn(UserRepository.prototype, 'findById');
    const findCompany = jest.spyOn(CompanyRepository.prototype, 'findById');
    const lockUser = jest.spyOn(User, 'findByPk');
    const updateUser = jest.spyOn(User, 'update');
    const destroyMemberships = jest.spyOn(UserCompany, 'destroy');
    const createMembership = jest.spyOn(UserCompany, 'create');
    const findMemberships = jest.spyOn(UserCompany, 'findAll');

    beforeEach(() => {
      (sequelize as any).transaction = jest.fn(async (callback: (transaction: object) => Promise<unknown>) =>
        callback(transaction)
      );
      mockRequest.params = { id: 'recruiter-id' };
      mockRequest.body = {
        company_ids: ['company-1', 'company-2'],
        primary_company_id: 'company-1'
      };
      findUser
        .mockResolvedValueOnce({ id: 'recruiter-id', role: 'recruiter' } as any)
        .mockResolvedValueOnce({ id: 'recruiter-id', role: 'recruiter' } as any);
      findCompany.mockResolvedValue({ id: 'company-id' } as any);
      lockUser.mockResolvedValue({ id: 'recruiter-id', role: 'recruiter' } as any);
      updateUser.mockResolvedValue([1] as any);
      destroyMemberships.mockResolvedValue(2 as any);
      createMembership.mockResolvedValue({} as any);
      findMemberships.mockResolvedValue([
        { company_id: 'company-1', is_primary: true, company: { name: 'Company One' } },
        { company_id: 'company-2', is_primary: false, company: { name: 'Company Two' } }
      ] as any);
    });

    afterAll(() => {
      findUser.mockRestore();
      findCompany.mockRestore();
      lockUser.mockRestore();
      updateUser.mockRestore();
      destroyMemberships.mockRestore();
      createMembership.mockRestore();
      findMemberships.mockRestore();
    });

    it('updates memberships and primary company within one transaction', async () => {
      await adminController.updateUserCompanies(mockRequest as Request, mockResponse as Response);

      expect(sequelize.transaction).toHaveBeenCalledTimes(1);
      expect(lockUser).toHaveBeenCalledWith('recruiter-id', {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      expect(destroyMemberships).toHaveBeenCalledWith({
        where: { user_id: 'recruiter-id' },
        transaction
      });
      expect(createMembership).toHaveBeenNthCalledWith(1, {
        user_id: 'recruiter-id',
        company_id: 'company-1',
        is_primary: true
      }, { transaction });
      expect(createMembership).toHaveBeenNthCalledWith(2, {
        user_id: 'recruiter-id',
        company_id: 'company-2',
        is_primary: false
      }, { transaction });
      expect(updateUser).toHaveBeenCalledWith(
        { company_id: 'company-1' },
        { where: { id: 'recruiter-id' }, transaction }
      );
      expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({ companies: expect.any(Array) })
      }));
    });

    it('does not update the primary company when replacing memberships fails', async () => {
      createMembership.mockRejectedValueOnce(new Error('Membership insert failed'));

      await adminController.updateUserCompanies(mockRequest as Request, mockResponse as Response);

      expect(updateUser).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Membership insert failed'
      });
    });
  });

  describe('getUsers', () => {
    it('should return users with pagination', async () => {
      const mockUsers = [
        { id: '1', email: 'user1@example.com', role: 'candidate' },
        { id: '2', email: 'user2@example.com', role: 'recruiter' }
      ];

      mockRequest.query = { page: '1', limit: '10' };

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue(mockUsers);

      await adminController.getUsers(mockRequest as Request, mockResponse as Response);

      expect(UserRepository.prototype.findAll).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
        order: [['created_at', 'DESC']]
      });
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Array)
        })
      );
    });

    it('should return only job-seeking candidates to recruiters', async () => {
      mockRequest.query = { role: 'candidate', page: '1', limit: '10' };
      mockRequest.user = { id: 'recruiter-id', role: 'recruiter' } as any;
      (UserRepository.prototype.findByRole as jest.Mock).mockResolvedValue([
        { id: 'candidate-id', role: 'candidate', employment_status: 'seeking' }
      ]);
      (UserRepository.prototype.count as jest.Mock).mockResolvedValue(1);

      await adminController.getUsers(mockRequest as Request, mockResponse as Response);

      expect(UserRepository.prototype.findByRole).toHaveBeenCalledWith(
        'candidate',
        expect.objectContaining({
          where: { role: 'candidate', employment_status: 'seeking' }
        })
      );
      expect(UserRepository.prototype.count).toHaveBeenCalledWith({
        where: { role: 'candidate', employment_status: 'seeking' }
      });
    });


  });

  describe('registerUser', () => {
    it('should create a new user successfully', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate'
      };

      const mockCreatedUser = {
        id: 'new-user-id',
        email: userData.email,
        name: userData.name,
        role: userData.role,
        password_hash: 'hashed-password',
        avatar: 'https://ui-avatars.com/api/?name=John%20Doe&background=FF6B35&color=fff'
      };

      mockRequest.body = userData;

      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      (UserRepository.prototype.findByEmail as jest.Mock).mockResolvedValue(null);
      (UserRepository.prototype.create as jest.Mock).mockResolvedValue(mockCreatedUser);

      await adminController.registerUser(mockRequest as Request, mockResponse as Response);

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(UserRepository.prototype.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: userData.email,
          password_hash: 'hashed-password',
          name: userData.name,
          role: userData.role
        })
      );
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCreatedUser
      });

    });

    it('should validate allowed roles', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'invalid-role'
      };

      mockRequest.body = userData;

      await adminController.registerUser(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Invalid role. Allowed roles: recruiter, employer, candidate'
      });

    });

    it('should handle duplicate email', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate'
      };

      mockRequest.body = userData;

      (UserRepository.prototype.findByEmail as jest.Mock).mockResolvedValue({ id: 'existing-id' });

      await adminController.registerUser(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'User with this email already exists'
      });
    });

    it('should handle user creation errors', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate'
      };

      mockRequest.body = userData;

      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      (UserRepository.prototype.findByEmail as jest.Mock).mockResolvedValue(null);
      const error = new Error('Database error');
      (UserRepository.prototype.create as jest.Mock).mockRejectedValue(error);

      await adminController.registerUser(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Database error'
      });
    });
  });

  describe('createCompanyFromDadata', () => {
    it('removes a trailing UNP from the company name before saving', async () => {
      mockRequest.body = {
        name: 'ООО "А1групп" 193139975'
      };
      (CompanyRepository.prototype.findByName as jest.Mock).mockResolvedValue(null);
      (CompanyRepository.prototype.create as jest.Mock).mockResolvedValue({ id: 'company-id' });

      await adminController.createCompanyFromDadata(mockRequest as Request, mockResponse as Response);

      expect(CompanyRepository.prototype.findByName).toHaveBeenCalledWith('ООО "А1групп"');
      expect(CompanyRepository.prototype.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ООО "А1групп"',
          unp: '193139975'
        })
      );
    });
  });

  describe('activateUser', () => {
    it('should activate user successfully', async () => {
      const mockUser = {
        id: '1',
        email: 'user@example.com',
        is_active: true
      };

      mockRequest.params = { id: '1' };

      (UserRepository.prototype.activate as jest.Mock).mockResolvedValue([1]);
      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue(mockUser);

      await adminController.activateUser(mockRequest as Request, mockResponse as Response);

      expect(UserRepository.prototype.activate).toHaveBeenCalledWith('1');
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockUser
      });
    });

    it('should handle user not found during activation', async () => {
      mockRequest.params = { id: '999' };

      (UserRepository.prototype.activate as jest.Mock).mockResolvedValue([0]);

      await adminController.activateUser(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'User not found'
      });
    });
  });
});
