
import { Request } from 'express';


export function getCompanyIdFromRequest(req: Request): string | undefined {
  const user = (req as any).user;
  if (!user) return undefined;
  
  if (user.role === 'recruiter') {
    const companyIdHeader = req.headers['x-company-id'] as string;
    if (companyIdHeader) {
      return companyIdHeader;
    }
  }
  
  return user.company_id || undefined;
}

