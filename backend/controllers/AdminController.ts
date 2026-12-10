import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import multer from 'multer';
import path from 'path';
import { UserRepository } from '../repositories/UserRepository';
import { CompanyRepository } from '../repositories/CompanyRepository';
import { Application, Company, Favorite, Interview, Job, Message, User, UserCompany } from '../models';
import { Op, WhereOptions } from 'sequelize';
import { sequelize } from '../config/database';
import fs from 'fs';
import belarusCompanyService, { normalizeCompanyIdentity } from '../services/BelarusCompanyService';

const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'company-logos');
    
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
      console.log(`Created upload directory: ${uploadPath}`);
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, 
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Только изображения (JPEG, JPG, PNG, WebP) разрешены'));
    }
  }
});

const SALT_ROUNDS = 10;
const ALLOWED_ROLES = ['recruiter', 'employer', 'candidate'] as const;
type AllowedRole = typeof ALLOWED_ROLES[number];
const COMPANY_REQUIRED_ROLES: AllowedRole[] = ['recruiter', 'employer'];


export class AdminController {
  private userRepository: UserRepository;
  private companyRepository: CompanyRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.companyRepository = new CompanyRepository();
  }

  
  getUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const { role, page = '1', limit = '50' } = req.query as Record<string, string>;

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(1000, Math.max(1, parseInt(limit, 10) || 50));
      const offset = (pageNum - 1) * limitNum;

      const recruiterCandidateFilter = (req as any).user?.role === 'recruiter' && role === 'candidate';
      const userWhere = recruiterCandidateFilter
        ? { role: 'candidate' as const, employment_status: 'seeking' as const }
        : role && ALLOWED_ROLES.includes(role as AllowedRole)
          ? { role: role as AllowedRole }
          : undefined;
      const findOptions: any = {
        limit: limitNum,
        offset,
        order: [['created_at', 'DESC']],
        ...(userWhere ? { where: userWhere } : {})
      };

      let users;
      if (role && ALLOWED_ROLES.includes(role as AllowedRole)) {
        users = await this.userRepository.findByRole(role as AllowedRole, findOptions);
      } else {
        users = await this.userRepository.findAll(findOptions);
      }

      const validUsers = users.filter(user => user && user.id);

      const usersWithCompanies = await Promise.all(validUsers.map(async (user: any) => {
        if (user.role === 'recruiter' || user.role === 'employer') {
          try {
            const userCompanies = await UserCompany.findAll({
              where: { user_id: user.id },
              include: [
                {
                  model: Company,
                  as: 'company',
                  attributes: ['id', 'name', 'logo_url']
                }
              ],
              order: [['is_primary', 'DESC']]
            });

            const companies = userCompanies.map((uc: any) => {
              const ucWithCompany = uc as any;
              return {
                id: uc.company_id,
                name: ucWithCompany.company?.name || 'Unknown Company',
                logo_url: ucWithCompany.company?.logo_url,
                is_primary: uc.is_primary
              };
            });

            return {
              ...user,
              companies
            };
          } catch (error) {
            console.error(`Error fetching companies for user ${user.id}:`, error);
            return {
              ...user,
              companies: []
            };
          }
        }
        return user;
      }));

      let totalCount;
      if (userWhere) {
        totalCount = await this.userRepository.count({ where: userWhere });
      } else {
        totalCount = await this.userRepository.count();
      }

      res.json({ 
        success: true, 
        data: usersWithCompanies, 
        pagination: { 
          page: pageNum, 
          limit: limitNum, 
          total: totalCount,
          totalPages: Math.ceil(totalCount / limitNum)
        } 
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password, name, role, phone, company_ids, primary_company_id } = req.body;

      if (!ALLOWED_ROLES.includes(role as AllowedRole)) {
        res.status(400).json({
          success: false,
          error: `Invalid role. Allowed roles: ${ALLOWED_ROLES.join(', ')}`
        });
        return;
      }

      let resolvedCompanyIds: string[] = [];
      let resolvedPrimaryCompanyId: string | undefined;
      
      if (COMPANY_REQUIRED_ROLES.includes(role as AllowedRole)) {
    
        if (role === 'recruiter') {
          if (company_ids && Array.isArray(company_ids) && company_ids.length > 0) {
         
            for (const companyId of company_ids) {
              const company = await this.companyRepository.findById(companyId);
              if (!company) {
                res.status(422).json({ success: false, error: `Invalid company_id: company ${companyId} does not exist` });
                return;
              }
            }
            resolvedCompanyIds = company_ids;
            
            if (primary_company_id) {
              if (!company_ids.includes(primary_company_id)) {
                res.status(422).json({ success: false, error: 'primary_company_id must be one of the assigned company_ids' });
                return;
              }
              resolvedPrimaryCompanyId = primary_company_id;
            } else if (company_ids.length > 0) {
              resolvedPrimaryCompanyId = company_ids[0];
            }
          } else {
            res.status(422).json({ success: false, error: 'company_ids array is required for recruiter role' });
            return;
          }
        } else if (role === 'employer') {
          if (!company_ids || !Array.isArray(company_ids) || company_ids.length !== 1) {
            res.status(422).json({ success: false, error: 'Single company_id is required for employer role' });
            return;
          }
          const company = await this.companyRepository.findById(company_ids[0]);
          if (!company) {
            res.status(422).json({ success: false, error: 'Invalid company_id: company does not exist' });
            return;
          }
          resolvedCompanyIds = company_ids;
          resolvedPrimaryCompanyId = company_ids[0];
        }
      }

      const existing = await this.userRepository.findByEmail(email);
      if (existing) {
        res.status(409).json({ success: false, error: 'User with this email already exists' });
        return;
      }

      const passwordHash = await bcrypt.hash(password || '', SALT_ROUNDS);
      const user = await this.userRepository.create({
        email,
        password_hash: passwordHash,
        name,
        role: role as AllowedRole,
        phone,
        company_id: resolvedPrimaryCompanyId, 
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=FF6B35&color=fff`
      });

     if ((role === 'recruiter' || role === 'employer') && resolvedCompanyIds.length > 0) {
        const { UserCompany } = await import('../models/UserCompany');
        for (const companyId of resolvedCompanyIds) {
          await UserCompany.create({
            user_id: user.id,
            company_id: companyId,
            is_primary: companyId === resolvedPrimaryCompanyId
          });
        }
      }

      res.status(201).json({ success: true, data: user });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  activateUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const [count] = await this.userRepository.activate(id);
      if (count === 0) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }
      const user = await this.userRepository.findById(id);
      res.json({ success: true, data: user });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  deactivateUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const [count] = await this.userRepository.deactivate(id);
      if (count === 0) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }
      const user = await this.userRepository.findById(id);
      res.json({ success: true, data: user });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const statsByRole = await this.userRepository.getStatsByRole();
      const byRole: Record<string, number> = {};
      let total = 0;
      for (const row of statsByRole) {
        const count = Number(row.count);
        byRole[row.role] = count;
        total += count;
      }
      res.json({ success: true, data: { byRole, total } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  searchCompanies = async (req: Request, res: Response): Promise<void> => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Query is required'
      });
      return;
    }

    if (query.trim().length < 2) {
      res.status(400).json({
        success: false,
        error: 'Query must contain at least 2 characters'
      });
      return;
    }

    const companies = await belarusCompanyService.searchCompany(query);

    res.json({
      success: true,
      data: companies
    });
  } catch (error: any) {
    console.error('Company search error:', error);

    res.status(500).json({
      success: false,
      error: error.message || 'Failed to search companies'
    });
  }
};

  createCompany = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, logo_url, description } = req.body;

      if (!name) {
        res.status(400).json({ success: false, error: 'Company name is required' });
        return;
      }

      const existing = await this.companyRepository.findByName(name);
      if (existing) {
        res.status(409).json({ success: false, error: 'Company name already taken' });
        return;
      }

      const company = await this.companyRepository.create({ name, logo_url, description });
      res.status(201).json({ success: true, data: company });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
createCompanyFromDadata = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      name,
      short_name,
      unp,
      status,
      registration_date,
      legal_address,
      oked,
      oked_name
    } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({
        success: false,
        error: 'Company name is required'
      });
      return;
    }

    const identity = normalizeCompanyIdentity(
      name,
      typeof unp === 'string' ? unp : undefined
    );
    const existing = await this.companyRepository.findByName(identity.name);

    if (existing) {
      res.status(409).json({
        success: false,
        error: 'Company already exists',
        data: existing
      });
      return;
    }

    const company = await this.companyRepository.create({
      name: identity.name,
      short_name,
      logo_url: null,
      description: null,
      unp: identity.unp,
      status,
      registration_date,
      legal_address,
      oked,
      oked_name
    });

    res.status(201).json({
      success: true,
      data: company
    });
  } catch (error: any) {
    console.error('Create company from DaData error:', error);

    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create company'
    });
  }
};
  updateCompany = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { name, logo_url, description } = req.body;

      const company = await this.companyRepository.findById(id);
      if (!company) {
        res.status(404).json({ success: false, error: 'Company not found' });
        return;
      }

      if (name && name !== company.name) {
        const existing = await this.companyRepository.findByName(name);
        if (existing) {
          res.status(409).json({ success: false, error: 'Company name already taken' });
          return;
        }
      }

      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (logo_url !== undefined) updateData.logo_url = logo_url;
      if (description !== undefined) updateData.description = description;

      const [, updated] = await this.companyRepository.update(id, updateData);
      const result = updated?.[0] ?? await this.companyRepository.findById(id);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  deleteCompany = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const result = await sequelize.transaction(async (transaction) => {
        const company = await Company.findByPk(id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!company) return { found: false as const };

        const [primaryMembers, memberships, jobs] = await Promise.all([
          User.count({ where: { company_id: id }, transaction }),
          UserCompany.count({ where: { company_id: id }, transaction }),
          Job.findAll({ attributes: ['id'], where: { company_id: id }, raw: true, transaction })
        ]);
        const jobIds = jobs.map((job) => job.id);
        const [applications, favorites] = jobIds.length
          ? await Promise.all([
              Application.findAll({ attributes: ['id'], where: { job_id: jobIds }, raw: true, transaction }),
              Favorite.count({ where: { job_id: jobIds }, transaction })
            ])
          : [[], 0];
        const applicationIds = applications.map((application) => application.id);
        const interviewConditions: WhereOptions[] = [{ company_id: id }];
        if (jobIds.length) interviewConditions.push({ job_id: jobIds });
        if (applicationIds.length) interviewConditions.push({ application_id: applicationIds });
        const interviews = await Interview.findAll({
          attributes: ['id'],
          where: { [Op.or]: interviewConditions },
          raw: true,
          transaction
        });
        const interviewIds = interviews.map((interview) => interview.id);
        const messageConditions: WhereOptions[] = [];
        if (jobIds.length) messageConditions.push({ job_id: jobIds });
        if (applicationIds.length) messageConditions.push({ application_id: applicationIds });
        if (interviewIds.length) messageConditions.push({ interview_id: interviewIds });
        const messages = messageConditions.length
          ? await Message.count({ where: { [Op.or]: messageConditions }, transaction })
          : 0;

        const dependencies = {
          primaryMembers,
          memberships,
          jobs: jobIds.length,
          applications: applications.length,
          interviews: interviews.length,
          favorites,
          messages
        };
        const hasDependencies = Object.values(dependencies).some((count) => count > 0);
        if (hasDependencies) return { found: true as const, dependencies };

        await company.destroy({ transaction });
        return { found: true as const, dependencies: null };
      });

      if (!result.found) {
        res.status(404).json({ success: false, error: 'Company not found' });
        return;
      }

      if (result.dependencies) {
        const labels: Record<keyof typeof result.dependencies, string> = {
          primaryMembers: 'пользователи основной компании',
          memberships: 'привязки пользователей',
          jobs: 'вакансии',
          applications: 'отклики',
          interviews: 'собеседования',
          favorites: 'избранные вакансии',
          messages: 'сообщения'
        };
        const details = (Object.entries(result.dependencies) as [keyof typeof result.dependencies, number][])
          .filter(([, count]) => count > 0)
          .map(([key, count]) => `${labels[key]}: ${count}`)
          .join(', ');
        res.status(409).json({
          success: false,
          error: `Нельзя удалить компанию, пока существуют связанные данные: ${details}.`,
          dependencies: result.dependencies
        });
        return;
      }

      res.json({ success: true, message: 'Company deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  getCompanyMembers = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const company = await this.companyRepository.findById(id);
      if (!company) {
        res.status(404).json({ success: false, error: 'Company not found' });
        return;
      }

      const members = await this.userRepository.findAll({ where: { company_id: id } as any });
      res.json({ success: true, data: members });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  updateUserCompanies = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { company_ids, primary_company_id } = req.body;

      const user = await this.userRepository.findById(id);
      if (!user) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }

      if (user.role !== 'recruiter') {
        res.status(422).json({ success: false, error: 'Only recruiters can have multiple companies' });
        return;
      }

      if (!company_ids || !Array.isArray(company_ids)) {
        res.status(400).json({ success: false, error: 'company_ids must be an array' });
        return;
      }

      if (company_ids.length === 0) {
        res.status(400).json({ success: false, error: 'At least one company must be selected' });
        return;
      }

      if (!primary_company_id) {
        res.status(400).json({ success: false, error: 'primary_company_id is required' });
        return;
      }

      if (!company_ids.includes(primary_company_id)) {
        res.status(400).json({ success: false, error: 'primary_company_id must be in company_ids array' });
        return;
      }

      for (const companyId of company_ids) {
        const company = await this.companyRepository.findById(companyId);
        if (!company) {
          res.status(422).json({ success: false, error: `Company ${companyId} does not exist` });
          return;
        }
      }

      const { UserCompany } = await import('../models/UserCompany');

      await sequelize.transaction(async (transaction) => {
        const lockedUser = await User.findByPk(id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!lockedUser) {
          throw new Error('User not found');
        }
        if (lockedUser.role !== 'recruiter') {
          throw new Error('Only recruiters can have multiple companies');
        }

        await UserCompany.destroy({
          where: { user_id: id },
          transaction
        });

        for (const companyId of company_ids) {
          await UserCompany.create({
            user_id: id,
            company_id: companyId,
            is_primary: companyId === primary_company_id
          }, { transaction });
        }

        await User.update(
          { company_id: primary_company_id },
          { where: { id }, transaction }
        );
      });

      const updatedUser = await this.userRepository.findById(id);
      const userCompanies = await UserCompany.findAll({
        where: { user_id: id },
        include: [
          {
            model: (await import('../models/Company')).Company,
            as: 'company',
            attributes: ['id', 'name', 'logo_url']
          }
        ]
      });

      const companies = userCompanies.map(uc => {
        const ucWithCompany = uc as any;
        return {
          id: uc.company_id,
          name: ucWithCompany.company?.name || 'Unknown Company',
          logo_url: ucWithCompany.company?.logo_url,
          is_primary: uc.is_primary
        };
      });

      res.json({
        success: true,
        data: {
          user: updatedUser,
          companies
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  uploadCompanyLogo = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, error: 'No file uploaded' });
        return;
      }
    const logoUrl = `/uploads/company-logos/${req.file.filename}`;
    
    console.log('Generated logo URL:', logoUrl);
      res.json({ success: true, data: { logo_url: logoUrl } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}

export { logoUpload };
export default new AdminController();
