import { Request, Response } from 'express';
import { CompanyRepository } from '../repositories/CompanyRepository';

export class CompanyController {
  private companyRepository: CompanyRepository;

  constructor() {
    this.companyRepository = new CompanyRepository();
  }

  
  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const companies = await this.companyRepository.findAll({
        attributes: ['id', 'name', 'logo_url', 'description'],
        order: [['name', 'ASC']]
      });
      res.json({ success: true, data: companies });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const company = await this.companyRepository.findById(id);
      if (!company) {
        res.status(404).json({ success: false, error: 'Company not found' });
        return;
      }
      res.json({ success: true, data: company });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}

export default new CompanyController();
