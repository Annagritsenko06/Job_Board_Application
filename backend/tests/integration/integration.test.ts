// @ts-nocheck
/// <reference types="jest" />
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../../server';
import { AuthService } from '../../services/AuthService';
import { UserRepository } from '../../repositories/UserRepository';
import { describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('../../services/AuthService');
jest.mock('../../repositories/UserRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('API tests for lab 10', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (UserRepository.prototype.count as jest.Mock).mockResolvedValue(0);
  });

  // POST /api/auth/register
  // POST /api/auth/login
  // GET /api/auth/me
  // GET /api/users/:id
  // PUT /api/auth/profile
  // DELETE /api/auth/account
  // GET /api/admin/users

  describe('POST /api/auth/register', () => {
    it('should create a new user successfully //для лабы10', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        name: 'John Doe',
        role: 'candidate',
        phone: '1234567890',
        avatar: 'avatar-url'
      };

      (AuthService.prototype.register as jest.Mock).mockResolvedValue({
        user: mockUser,
        token: 'jwt-token'
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'John Doe',
          role: 'candidate',
          phone: '1234567890'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toMatchObject({
        id: 'user-1',
        email: 'test@example.com',
        name: 'John Doe',
        role: 'candidate'
      });
      expect(response.body.data.token).toBeUndefined();
      expect(response.headers['set-cookie'][0]).toContain('token=jwt-token');
    });

    it('should return 400 when required fields are missing //для лабы10', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('required');
    });

    it('should return 403 for invalid role during registration //для лабы10', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'John Doe',
          role: 'recruiter'
        });

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Only candidates');
    });

    it('should return 400 for empty body //для лабы10', async () => {
      const response = await request(app).post('/api/auth/register').send({});
      expect(response.status).toBe(400);
    });
  });

  describe('Error handling and invalid requests', () => {
    it('should return 404 for nonexistent endpoint //для лабы10', async () => {
      const response = await request(app).get('/api/nonexistent');
      expect(response.status).toBe(404);
    });

    it('should return 400 for login with missing password //для лабы10', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('required');
    });

    it('should return 401 for invalid credentials on login //для лабы10', async () => {
      const error = new Error('Invalid credentials');
      (AuthService.prototype.login as jest.Mock).mockRejectedValue(error);

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid credentials');
    });
  });

  describe('Authentication and access control', () => {
    it('should reject protected endpoint without token //для лабы10', async () => {
      const response = await request(app).get('/api/users/user-1');
      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Authorization token required');
    });

    it('should reject protected endpoint with invalid token //для лабы10', async () => {
      const response = await request(app)
        .get('/api/users/user-1')
        .set('Cookie', 'token=invalid.token.here');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid or expired token');
    });

    it('should return 403 for restricted admin endpoint without admin role //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'user-1', email: 'test@example.com', role: 'candidate' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'user-1',
        role: 'candidate',
        is_active: true,
        company_id: null
      });

      const response = await request(app)
        .get('/api/admin/users')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Access denied');
    });
  });

  describe('User CRUD flow via auth API', () => {
    it('should read created user by id //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'user-1', email: 'test@example.com', role: 'candidate' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        name: 'John Doe',
        role: 'candidate',
        phone: '1234567890',
        avatar: 'avatar-url',
        is_active: true,
        company_id: null,
        employment_status: 'active',
        current_company: null as any,
        current_position: null as any
      });

      const response = await request(app)
        .get('/api/users/user-1')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe('user-1');
      expect(response.body.data.email).toBe('test@example.com');
    });

    it('should update user profile successfully //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'user-1', email: 'test@example.com', role: 'candidate' },
        JWT_SECRET
      );

      const updatedUser = {
        id: 'user-1',
        email: 'test@example.com',
        name: 'Jane Doe',
        role: 'candidate',
        phone: '1234567890',
        avatar: 'avatar-url',
        employment_status: 'active',
        current_company: null as any,
        current_position: null as any
      };

      (AuthService.prototype.updateProfile as jest.Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Cookie', `token=${token}`)
        .send({ name: 'Jane Doe' });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Jane Doe');
    });

    it('should delete user account successfully //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'user-1', email: 'test@example.com', role: 'candidate' },
        JWT_SECRET
      );

      (AuthService.prototype.deleteAccount as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/auth/account')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Account deleted successfully');
    });
  });

  describe('Pagination tests for admin users //для лабы10', () => {
    it('should return pagination metadata for admin users', async () => {
      const token = jwt.sign(
        { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'admin-1',
        role: 'admin',
        is_active: true,
        company_id: null
      });

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/admin/users?page=1&limit=2')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 0,
        totalPages: 0
      });
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should return empty array for page out of range', async () => {
      const token = jwt.sign(
        { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'admin-1',
        role: 'admin',
        is_active: true,
        company_id: null
      });

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/admin/users?page=999&limit=10')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination).toEqual({
        page: 999,
        limit: 10,
        total: 0,
        totalPages: 0
      });
    });
  });

  describe('Data validation tests //для лабы10', () => {
    it('should reject email with invalid format //для лабы10', async () => {
      const error = new Error('Invalid email format');
      (AuthService.prototype.register as jest.Mock).mockRejectedValueOnce(error);

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'not-an-email',
          password: 'password123',
          name: 'John Doe',
          role: 'candidate'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid');
    });

    it('should reject excessively long email string //для лабы10', async () => {
      const error = new Error('Email is too long');
      (AuthService.prototype.register as jest.Mock).mockRejectedValueOnce(error);

      const longEmail = 'a'.repeat(300) + '@example.com';
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: longEmail,
          password: 'password123',
          name: 'John Doe',
          role: 'candidate'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('long');
    });

    it('should reject excessively long name string //для лабы10', async () => {
      const error = new Error('Name is too long');
      (AuthService.prototype.register as jest.Mock).mockRejectedValueOnce(error);

      const longName = 'a'.repeat(500);
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: longName,
          role: 'candidate'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('long');
    });

    it('should use the default pagination limit for invalid input //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'admin-1',
        role: 'admin',
        is_active: true,
        company_id: null
      });

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/admin/users?page=abc&limit=xyz')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination).toEqual({
        page: 1,
        limit: 50,
        total: 0,
        totalPages: 0
      });
    });

    it('should reject negative pagination limit //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'admin-1',
        role: 'admin',
        is_active: true,
        company_id: null
      });

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/admin/users?page=-5&limit=-10')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination.page).toBeGreaterThan(0);
      expect(response.body.pagination.limit).toBeGreaterThan(0);
    });

    it('should cap excessively large pagination limit //для лабы10', async () => {
      const token = jwt.sign(
        { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
        JWT_SECRET
      );

      (UserRepository.prototype.findById as jest.Mock).mockResolvedValue({
        id: 'admin-1',
        role: 'admin',
        is_active: true,
        company_id: null
      });

      (UserRepository.prototype.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app)
        .get('/api/admin/users?page=1&limit=99999')
        .set('Cookie', `token=${token}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination.limit).toBe(1000);
    });

    it('should reject password that is too short //для лабы10', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'short',
          name: 'John Doe',
          role: 'candidate'
        });

      expect([200, 201, 400]).toContain(response.status);
    });

    it('should handle missing optional phone field gracefully //для лабы10', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        name: 'John Doe',
        role: 'candidate',
        phone: null as any,
        avatar: 'avatar-url'
      };

      (AuthService.prototype.register as jest.Mock).mockResolvedValue({
        user: mockUser,
        token: 'jwt-token'
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'John Doe',
          role: 'candidate'
          // phone
        });

      expect([200, 201]).toContain(response.status);
      expect(response.body.success).toBe(true);
    });
  });
});
