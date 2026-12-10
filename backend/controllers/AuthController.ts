import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AuthService } from '../services/AuthService';
import { UserRepository } from '../repositories/UserRepository';
import { UserCompany } from '../models/UserCompany';
import { Company } from '../models/Company';

const avatarsDir = path.join(process.cwd(), 'uploads', 'avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
  console.log(`Created avatars directory: ${avatarsDir}`);
}
export const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      if (!fs.existsSync(avatarsDir)) {
        fs.mkdirSync(avatarsDir, { recursive: true });
      }
      cb(null, avatarsDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Разрешены только изображения'));
  },
});

const getFrontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';
const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const authService = new AuthService();

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3001/api/auth/google/callback',
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error('No email from Google'), undefined);

        const result = await authService.loginOrCreateGoogleUser({
          googleId: profile.id,
          email,
          displayName: profile.displayName,
          avatarUrl: profile.photos?.[0]?.value,
        });
        return done(null, result);
      } catch (err: any) {
        return done(err as Error, undefined);
      }
    }
  ));
}


export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  
  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password, name, role, phone } = req.body;

      if (!email || !password || !name || !role) {
        res.status(400).json({
          success: false,
          error: 'Email, password, name and role are required'
        });
        return;
      }

      if (role !== 'candidate') {
        res.status(403).json({
          success: false,
          error: 'Only candidates can self-register. Other roles are created by administrators.'
        });
        return;
      }

      const result = await this.authService.register({
        email,
        password,
        name,
        role,
        phone
      });
      res.cookie('token', result.token, authCookieOptions);
      res.status(201).json({
        success: true,
        data: {
          user: {
            id: result.user.id,
            email: result.user.email,
            name: result.user.name,
            role: result.user.role,
            phone: result.user.phone,
            avatar: result.user.avatar
          },
        }
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

 
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          error: 'Email and password are required'
        });
        return;
      }

      const result = await this.authService.login(email, password);
      res.cookie('token', result.token, authCookieOptions);
      res.json({
        success: true,
        data: {
          user: {
            id: result.user.id,
            email: result.user.email,
            name: result.user.name,
            role: result.user.role,
            phone: result.user.phone,
            avatar: result.user.avatar
          },
        }
      });
    } catch (error: any) {
      res.status(401).json({
        success: false,
        error: error.message
      });
    }
  };


  getCurrentUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user;

      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          avatar: user.avatar,
          is_active: user.is_active,
          company_id: user.company_id,
          employment_status: user.employment_status,
          current_company: user.current_company,
          current_position: user.current_position
        }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 

  updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, phone, avatar, employment_status, current_company, current_position } = req.body;
      const userId = (req as any).user.id;

      const user = await this.authService.updateProfile(userId, {
        name,
        phone,
        avatar,
        employment_status,
        current_company,
        current_position
      });

      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          avatar: user.avatar,
          employment_status: user.employment_status,
          current_company: user.current_company,
          current_position: user.current_position
        }
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  logout = async (req: Request, res: Response): Promise<void> => {
    try {
      res.clearCookie('token',{
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', 
        path: '/',
        sameSite: 'lax',
      });
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  deleteAccount = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;

      await this.authService.deleteAccount(userId);

      res.json({
        success: true,
        message: 'Account deleted successfully'
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 
  uploadAvatar = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;

      if (!req.file) {
        res.status(400).json({ success: false, error: 'No file uploaded' });
        return;
      }

      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      const user = await this.authService.updateProfile(userId, { avatar: avatarUrl });

      res.json({
        success: true,
        data: { avatar: user.avatar }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userRepository = new UserRepository();
      const user = await userRepository.findById(id);
      if (!user) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }
      res.json({
        success: true,
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          role: user.role,
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };


  googleAuth = (req: Request, res: Response, next: NextFunction): void => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      res.status(503).json({ success: false, error: 'Google OAuth is not configured' });
      return;
    }
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })(req, res, next);
  };


  googleCallback = [
    (req: Request, res: Response, next: NextFunction) =>
      passport.authenticate('google', {
        session: false,
        failureRedirect: `${getFrontendUrl()}/login?error=google_auth_failed`
      })(req, res, next),
    async (req: Request, res: Response): Promise<void> => {
      try {
        const result = (req as any).user as { user: any; token: string } | undefined;
        if (!result) {
          res.redirect(`${getFrontendUrl()}/login?error=google_auth_failed`);
          return;
        }
        const { user, token } = result;
        res.cookie('token', token, authCookieOptions);
        res.redirect(`${getFrontendUrl()}/auth/callback`);
      } catch (error: any) {
        if (error.message === 'account_deactivated') {
          res.redirect(`${getFrontendUrl()}/login?error=account_deactivated`);
        } else {
          res.redirect(`${getFrontendUrl()}/login?error=google_auth_failed`);
        }
      }
    }
  ];

  getUserCompanies = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;

      const userCompanies = await UserCompany.findAll({
        where: { user_id: userId },
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name', 'logo_url']
          }
        ],
        order: [['is_primary', 'DESC']]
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

      res.json({ success: true, data: companies });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  switchCompany = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const { company_id } = req.body;

      if (!company_id) {
        res.status(400).json({ success: false, error: 'company_id is required' });
        return;
      }

      const userCompany = await UserCompany.findOne({
        where: { user_id: userId, company_id }
      });

      if (!userCompany) {
        res.status(403).json({ success: false, error: 'User does not have access to this company' });
        return;
      }

      await UserCompany.update(
        { is_primary: false },
        { where: { user_id: userId } }
      );
      
      await UserCompany.update(
        { is_primary: true },
        { where: { user_id: userId, company_id } }
      );

      const userRepository = new UserRepository();
      await userRepository.update(userId, { company_id } as any);

      const updatedUser = await userRepository.findById(userId);

      res.json({
        success: true,
        data: {
          user: {
            id: updatedUser?.id,
            email: updatedUser?.email,
            name: updatedUser?.name,
            role: updatedUser?.role,
            phone: updatedUser?.phone,
            avatar: updatedUser?.avatar,
            company_id: updatedUser?.company_id
          }
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  getUserCompaniesById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      const userCompanies = await UserCompany.findAll({
        where: { user_id: userId },
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name', 'logo_url']
          }
        ],
        order: [['is_primary', 'DESC']]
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

      res.json({ success: true, data: companies });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}

export default new AuthController();
