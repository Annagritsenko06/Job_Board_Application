// @ts-nocheck
import { AuthService } from '../../../services/AuthService';
import { UserRepository } from '../../../repositories/UserRepository';
import { User } from '../../../models/User';
import { Application } from '../../../models/Application';
import { Company } from '../../../models/Company';
import { Job } from '../../../models/Job';
import { UserCompany } from '../../../models/UserCompany';
import { sequelize } from '../../../config/database';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jest } from '@jest/globals';

jest.mock('../../../repositories/UserRepository');
jest.mock('bcrypt');
jest.mock('jsonwebtoken');

const mockUserRepositoryInstance = {
  findById: jest.fn().mockImplementation(() => Promise.resolve(null)) as any,
  findByEmail: jest.fn().mockImplementation(() => Promise.resolve(null)) as any,
  create: jest.fn().mockImplementation(() => Promise.resolve(null)) as any,
  update: jest.fn().mockImplementation(() => Promise.resolve(null)) as any,
  updateLastLogin: jest.fn().mockImplementation(() => Promise.resolve(null)) as any,
  delete: jest.fn().mockImplementation(() => Promise.resolve(null)) as any
};

(UserRepository as jest.MockedClass<typeof UserRepository>).mockImplementation(() => mockUserRepositoryInstance as any);

describe('AuthService', () => {
  let authService: AuthService;
  let mockUserRepository: any;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate' as const,
        phone: '+375291234567'
      };

      const mockUser = {
        id: 'user-id',
        email: userData.email,
        name: userData.name,
        role: userData.role,
        phone: userData.phone,
        is_active: true
      } as User;

      mockUserRepositoryInstance.findByEmail.mockResolvedValue(null as any);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password' as any);
      mockUserRepositoryInstance.create.mockResolvedValue(mockUser as any);
      (jwt.sign as jest.Mock).mockReturnValue('jwt-token');

      const result = await authService.register(userData);

      expect(mockUserRepositoryInstance.findByEmail).toHaveBeenCalledWith(userData.email);
      expect(bcrypt.hash).toHaveBeenCalledWith(userData.password, 10);
      expect(mockUserRepositoryInstance.create).toHaveBeenCalledWith({
        email: userData.email,
        password_hash: 'hashed-password',
        name: userData.name,
        role: userData.role,
        phone: userData.phone,
        avatar: expect.stringContaining('ui-avatars.com')
      });
      expect(result.user).toEqual(mockUser);
      expect(result.token).toBe('jwt-token');
    });

    it('should throw error if user already exists', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate' as const
      };

      const existingUser = { id: 'existing-id' } as User;
      mockUserRepositoryInstance.findByEmail.mockResolvedValue(existingUser);

      await expect(authService.register(userData)).rejects.toThrow('User with this email already exists');
      expect(mockUserRepositoryInstance.create).not.toHaveBeenCalled();
    });

    it('should handle bcrypt hash error', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'John Doe',
        role: 'candidate' as const
      };

      mockUserRepositoryInstance.findByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hash error'));

      await expect(authService.register(userData)).rejects.toThrow('Hash error');
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      
      const mockUser = {
        id: 'user-id',
        email,
        password_hash: 'hashed-password',
        is_active: true,
        name: 'John Doe',
        role: 'candidate'
      } as User;

      mockUserRepositoryInstance.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepositoryInstance.updateLastLogin.mockResolvedValue([1, []]);
      (jwt.sign as jest.Mock).mockReturnValue('jwt-token');

      const result = await authService.login(email, password);

      expect(mockUserRepositoryInstance.findByEmail).toHaveBeenCalledWith(email);
      expect(bcrypt.compare).toHaveBeenCalledWith(password, 'hashed-password');
      expect(mockUserRepositoryInstance.updateLastLogin).toHaveBeenCalledWith(mockUser.id);
      expect(result.user).toEqual(mockUser);
      expect(result.token).toBe('jwt-token');
    });

    it('should throw error if user not found', async () => {
      mockUserRepositoryInstance.findByEmail.mockResolvedValue(null);

      await expect(authService.login('test@example.com', 'password123'))
        .rejects.toThrow('Invalid email or password');
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw error if account is deactivated', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        password_hash: 'hashed-password',
        is_active: false
      } as User;

      mockUserRepositoryInstance.findByEmail.mockResolvedValue(mockUser);

      await expect(authService.login('test@example.com', 'password123'))
        .rejects.toThrow('Account is deactivated');
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw error if password is invalid', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        password_hash: 'hashed-password',
        is_active: true
      } as User;

      mockUserRepositoryInstance.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(authService.login('test@example.com', 'wrong-password'))
        .rejects.toThrow('Invalid email or password');
      expect(mockUserRepositoryInstance.updateLastLogin).not.toHaveBeenCalled();
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token and return user', async () => {
      const payload = { userId: 'user-id', email: 'test@example.com' };
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        is_active: true
      } as User;

      (jwt.verify as jest.Mock).mockReturnValue(payload);
      mockUserRepositoryInstance.findById.mockResolvedValue(mockUser);

      const result = await authService.verifyToken('valid-token');

      expect(jwt.verify).toHaveBeenCalledWith('valid-token', process.env.JWT_SECRET || 'your-secret-key-change-in-production');
      expect(mockUserRepositoryInstance.findById).toHaveBeenCalledWith(payload.userId);
      expect(result).toEqual(mockUser);
    });

    it('should throw error for invalid token', async () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(authService.verifyToken('invalid-token')).rejects.toThrow('Invalid token');
    });

    it('should throw error if user not found', async () => {
      const payload = { userId: 'user-id' };
      (jwt.verify as jest.Mock).mockReturnValue(payload);
      mockUserRepositoryInstance.findById.mockResolvedValue(null);

      await expect(authService.verifyToken('valid-token')).rejects.toThrow('Invalid token');
    });

    it('should throw error if user is inactive', async () => {
      const payload = { userId: 'user-id' };
      const mockUser = {
        id: 'user-id',
        is_active: false
      } as User;

      (jwt.verify as jest.Mock).mockReturnValue(payload);
      mockUserRepositoryInstance.findById.mockResolvedValue(mockUser);

      await expect(authService.verifyToken('valid-token')).rejects.toThrow('Invalid token');
    });
  });

  describe('updateProfile', () => {
    it('should update user profile successfully', async () => {
      const userId = 'user-id';
      const updateData = {
        name: 'Updated Name',
        phone: '+375297654321'
      };

      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Updated Name',
        phone: '+375297654321',
        is_active: true
      } as User;

      mockUserRepositoryInstance.update.mockResolvedValue([1, []]);
      mockUserRepositoryInstance.findById.mockResolvedValue(mockUser);

      const result = await authService.updateProfile(userId, updateData);

      expect(mockUserRepositoryInstance.update).toHaveBeenCalledWith(userId, updateData);
      expect(mockUserRepositoryInstance.findById).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUser);
    });

    it('should handle update error', async () => {
      const userId = 'user-id';
      const updateData = { name: 'Updated Name' };

      mockUserRepositoryInstance.update.mockRejectedValue(new Error('Update failed'));

      await expect(authService.updateProfile(userId, updateData))
        .rejects.toThrow('Update failed');
    });
  });

  describe('deleteAccount', () => {
    it("deletes a candidate's own applications with the candidate account", async () => {
      const userId = 'candidate-id';
      const transaction = {
        commit: jest.fn(),
        rollback: jest.fn()
      };
      (sequelize as any).transaction = jest.fn().mockResolvedValue(transaction);
      mockUserRepositoryInstance.findById.mockResolvedValue({
        id: userId,
        role: 'candidate'
      } as any);

      const destroyApplications = jest.spyOn(Application, 'destroy');

      await authService.deleteAccount(userId);

      expect(destroyApplications).toHaveBeenCalledWith({
        where: { candidate_id: userId },
        transaction
      });
      expect(transaction.commit).toHaveBeenCalled();
    });

    it.each(['recruiter', 'employer'])(
      'preserves company jobs and applications when deleting a %s account',
      async (role) => {
        const userId = 'user-id';
        const transaction = {
          commit: jest.fn(),
          rollback: jest.fn()
        };
        (sequelize as any).transaction = jest.fn().mockResolvedValue(transaction);
        mockUserRepositoryInstance.findById.mockResolvedValue({
          id: userId,
          role
        } as any);

        const destroyJobs = jest.spyOn(Job, 'destroy');
        const destroyApplications = jest.spyOn(Application, 'destroy');
        const destroyCompanies = jest.spyOn(Company, 'destroy');
        const destroyUserCompanies = jest.spyOn(UserCompany, 'destroy');

        await authService.deleteAccount(userId);

        expect(destroyJobs).not.toHaveBeenCalled();
        expect(destroyApplications).not.toHaveBeenCalled();
        expect(destroyCompanies).not.toHaveBeenCalled();
        expect(destroyUserCompanies).toHaveBeenCalledWith({
          where: { user_id: userId },
          transaction
        });
        expect(mockUserRepositoryInstance.delete).toHaveBeenCalledWith(userId, { transaction });
        expect(transaction.commit).toHaveBeenCalled();
        expect(transaction.rollback).not.toHaveBeenCalled();
      }
    );
  });
  
});
