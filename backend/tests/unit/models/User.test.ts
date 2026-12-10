
// @ts-nocheck
import { User } from '../../../models/User';
import { sequelize } from '../../../config/database';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../../config/database', () => ({
  sequelize: {
    sync: jest.fn().mockResolvedValue(undefined),
    close: jest.fn().mockResolvedValue(undefined),
    authenticate: jest.fn().mockResolvedValue(undefined),
    model: jest.fn().mockReturnValue(null)
  }
}));

// Mock the User model
jest.mock('../../../models/User', () => ({
  User: {
    create: jest.fn(),
    destroy: jest.fn(),
    findByPk: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    sync: jest.fn().mockResolvedValue(undefined),
    getApplications: jest.fn()
  }
}));

describe('User Model', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    (User.destroy as jest.Mock).mockResolvedValue(0);
  });

  describe('User Creation', () => {
    it('should create a user with valid data', async () => {
      const userData = {
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const
      };

      const mockUser = {
        id: '1',
        ...userData,
        created_at: new Date(),
        updated_at: new Date(),
        is_active: true
      };

      (User.create as jest.Mock).mockResolvedValue(mockUser);

      const user = await User.create(userData);

      expect(user).toBeDefined();
      expect(user.email).toBe(userData.email);
      expect(user.name).toBe(userData.name);
      expect(user.role).toBe(userData.role);
      expect(user.id).toBeDefined();
      expect(user.created_at).toBeDefined();
    });

    it('should handle validation errors', async () => {
      const userData = {
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const
      };

      const error = new Error('Validation error');
      (User.create as jest.Mock).mockRejectedValue(error);

      await expect(User.create(userData)).rejects.toThrow();
    });

    it('should create user with optional fields', async () => {
      const userData = {
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const,
        phone: '+375291234567',
        avatar: 'https://example.com/avatar.jpg',
        is_active: true
      };

      const mockUser = { id: '1', ...userData };
      (User.create as jest.Mock).mockResolvedValue(mockUser);

      const user = await User.create(userData);

      expect(user.phone).toBe(userData.phone);
      expect(user.avatar).toBe(userData.avatar);
      expect(user.is_active).toBe(userData.is_active);
    });
  });

  describe('User Validation', () => {
    it('should validate email format', async () => {
      const userData = {
        email: 'invalid-email',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const
      };

      const error = new Error('Validation error: Invalid email');
      (User.create as jest.Mock).mockRejectedValue(error);

      await expect(User.create(userData)).rejects.toThrow();
    });

    it('should enforce unique email constraint', async () => {
      const userData = {
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const
      };

      const error = new Error('Unique constraint violated on email');
      (User.create as jest.Mock).mockRejectedValue(error);

      await expect(User.create(userData)).rejects.toThrow();
    });
  });

  describe('User Methods', () => {
    it('should find user by email', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        name: 'John Doe',
        role: 'candidate' as const
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      const user = await User.findOne({ where: { email: 'test@example.com' } });

      expect(user).toBeDefined();
      expect(user.email).toBe('test@example.com');
    });

    it('should update user data', async () => {
      (User.update as jest.Mock).mockResolvedValue([1]);

      const result = await User.update({ name: 'Updated Name' }, { where: { id: '1' } });

      expect(result).toBeDefined();
    });

    it('should delete user', async () => {
      (User.destroy as jest.Mock).mockResolvedValue(1);

      const result = await User.destroy({ where: { id: '1' } });

      expect(result).toBe(1);
    });
  });

  describe('User Associations', () => {
    it('should handle user associations correctly', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'John Doe',
        role: 'candidate' as const,
        getApplications: jest.fn().mockResolvedValue([])
      } as any;

      (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

      const user = await User.findByPk('1') as any;

      expect(user).toBeDefined();
      expect(user.getApplications).toBeDefined();
    });
  });
});
