import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/UserRepository';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';


export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Authorization token required'
      });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      email: string;
      role: string;
    };

    const userRepository = new UserRepository();
    const user = await userRepository.findById(decoded.userId);

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User not found'
      });
      return;
    }

    if (!user.is_active) {
      res.status(401).json({
        success: false,
        error: 'Account is deactivated'
      });
      return;
    }

    const companyIdHeader = req.headers['x-company-id'] as string;
    if (user.role === 'recruiter' && companyIdHeader) {
      const { UserCompany } = await import('../models/UserCompany');
      const userCompany = await UserCompany.findOne({
        where: { user_id: user.id, company_id: companyIdHeader }
      });
      
      if (userCompany) {
        (req as any).company_id = companyIdHeader;
      } else {
        (req as any).company_id = user.company_id;
      }
    } else {
      (req as any).company_id = user.company_id;
    }

    (req as any).user = user;
    next();
  } catch (error: any) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
};


export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as any).user;

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Not authenticated'
      });
      return;
    }

    if (!roles.includes(user.role)) {
      res.status(403).json({
        success: false,
        error: 'Access denied'
      });
      return;
    }

    next();
  };
};

