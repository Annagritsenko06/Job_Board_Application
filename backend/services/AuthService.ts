import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/UserRepository';
import { User, UserCreationAttributes } from '../models/User';
import { sequelize } from '../config/database';
import { Op } from 'sequelize';
const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface GoogleProfile {
  googleId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
}

export interface LoginResult {
  user: User;
  token: string;
}


export class AuthService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  
  async register(data: {
    email: string;
    password: string;
    name: string;
    role: UserCreationAttributes['role'];
    phone?: string;
  }): Promise<LoginResult> {
    const existingUser = await this.userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const user = await this.userRepository.create({
      email: data.email,
      password_hash: passwordHash,
      name: data.name,
      role: data.role,
      phone: data.phone,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name)}&background=FF6B35&color=fff`
    });

    const token = this.generateToken(user);

    return { user, token };
  }

  
  async login(email: string, password: string): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    if (!user.is_active) {
      throw new Error('Account is deactivated');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    await this.userRepository.updateLastLogin(user.id);

    const token = this.generateToken(user);

    return { user, token };
  }

  async verifyToken(token: string): Promise<User> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = await this.userRepository.findById(decoded.userId);

      if (!user) {
        throw new Error('User not found');
      }

      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }

      return user;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  
  async loginOrCreateGoogleUser(profile: GoogleProfile): Promise<LoginResult> {
    let user = await this.userRepository.findByGoogleId(profile.googleId);

    if (!user) {
      user = await this.userRepository.findByEmail(profile.email);
      if (user && !user.google_id) {
        await this.userRepository.update(user.id, { google_id: profile.googleId } as any);
        user = (await this.userRepository.findById(user.id))!;
      }
    }

    if (!user) {
      user = await this.userRepository.create({
        email: profile.email,
        name: profile.displayName,
        google_id: profile.googleId,
        role: 'candidate',
        is_active: true,
        password_hash: '',
        ...(profile.avatarUrl ? { avatar: profile.avatarUrl } : {})
      });
    }

    if (user.is_active === false) {
      throw new Error('account_deactivated');
    }

    await this.userRepository.updateLastLogin(user.id);

    const token = this.generateToken(user);
    return { user, token };
  }

 
  private generateToken(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as any }
    );
  }

  async updateProfile(
    userId: string,
    data: {
      name?: string;
      phone?: string;
      avatar?: string;
      employment_status?: 'seeking' | 'employed' | 'not_seeking';
      current_company?: string;
      current_position?: string;
    }
  ): Promise<User> {
    await this.userRepository.update(userId, data as any);
    const user = await this.userRepository.findById(userId);
    if (!user) throw new Error('User not found');
    return user;
  }



async deleteAccount(userId: string): Promise<void> {
  const user = await this.userRepository.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  const transaction = await sequelize.transaction();
  
  try {
    const { Application } = await import('../models/Application');
    const applications = await Application.findAll({
      where: { candidate_id: userId },
      attributes: ['id'],
      transaction
    });
    
    const applicationIds = applications.map(a => a.id);
    
    if (applicationIds.length > 0) {
      const { Message } = await import('../models/Message');
      await Message.destroy({
        where: { application_id: applicationIds },
        transaction
      });
    }
    
    const { Interview } = await import('../models/Interview');
    const interviews = await Interview.findAll({
      where: {
        [Op.or]: [
          { candidate_id: userId },
          { interviewer_id: userId }
        ]
      },
      attributes: ['id'],
      transaction
    });
    
    const interviewIds = interviews.map(i => i.id);
    
    if (interviewIds.length > 0) {
      const { Message } = await import('../models/Message');
      await Message.destroy({
        where: { interview_id: interviewIds },
        transaction
      });
    }
    
    await Interview.destroy({ 
      where: { 
        [Op.or]: [
          { candidate_id: userId },
          { interviewer_id: userId }
        ]
      },
      transaction 
    });

    await Application.destroy({ 
      where: { candidate_id: userId },
      transaction 
    });

    const { Resume } = await import('../models/Resume');
    await Resume.destroy({ 
      where: { candidate_id: userId },
      transaction 
    });

    const { Favorite } = await import('../models/Favorite');
    await Favorite.destroy({ 
      where: { 
        [Op.or]: [
          { candidate_id: userId },
          { user_id: userId }
        ]
      },
      transaction 
    });

    const { Message } = await import('../models/Message');
    await Message.destroy({ 
      where: { 
        [Op.or]: [
          { sender_id: userId },
          { receiver_id: userId }
        ],
        interview_id: null,
        application_id: null
      },
      transaction 
    });

    const { UserCompany } = await import('../models/UserCompany');
    const userCompanies = await UserCompany.findAll({
      where: { user_id: userId },
      attributes: ['company_id'],
      transaction
    });
    
    const companyIds = userCompanies.map(uc => uc.company_id);
    
    if (companyIds.length > 0 && (user.role === 'recruiter' || user.role === 'employer')) {
      const { Job } = await import('../models/Job');
      
      const jobs = await Job.findAll({
        where: { company_id: companyIds },
        attributes: ['id'],
        transaction
      });
      
      const jobIds = jobs.map(j => j.id);
      
      if (jobIds.length > 0) {
        const applicationsForJobs = await Application.findAll({
          where: { job_id: jobIds },
          attributes: ['id'],
          transaction
        });
        
        const appIdsForJobs = applicationsForJobs.map(a => a.id);
        
        if (appIdsForJobs.length > 0) {
          await Message.destroy({
            where: { application_id: appIdsForJobs },
            transaction
          });
        }
        
        await Application.destroy({
          where: { job_id: jobIds },
          transaction
        });
        
        await Job.destroy({
          where: { company_id: companyIds },
          transaction
        });
      }
    }
    
    await UserCompany.destroy({ 
      where: { user_id: userId },
      transaction 
    });

    await this.userRepository.delete(userId, { transaction });
    
    await transaction.commit();
    console.log(`User ${userId} deleted successfully`);
    
  } catch (error) {
    await transaction.rollback();
    console.error('Error deleting account:', error);
    throw error;
  }
}
}

export default new AuthService();
