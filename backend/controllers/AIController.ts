import { Request, Response } from 'express';
import aiContentService, { AIContentError } from '../services/AIContentService';
import { CompanyRepository } from '../repositories/CompanyRepository';

const readText = (value: unknown, field: string, required = false): string => {
  if (value === undefined || value === null) {
    if (required) throw new AIContentError(`Поле ${field} обязательно.`, 400);
    return '';
  }
  if (typeof value !== 'string') {
    throw new AIContentError(`Поле ${field} должно быть текстом.`, 400);
  }
  const text = value.trim();
  if (required && !text) throw new AIContentError(`Поле ${field} обязательно.`, 400);
  if (text.length > 2000) throw new AIContentError(`Поле ${field} слишком длинное.`, 400);
  return text;
};

class AIController {
  generateCompanyDescription = async (req: Request, res: Response): Promise<void> => {
    try {
      const name = readText(req.body?.name, 'name', true);
      const companyId = readText(req.body?.companyId, 'companyId');
      const existingDescription = readText(req.body?.existingDescription, 'existingDescription');
      let activity = '';
      if (companyId) {
        const company = await new CompanyRepository().findById(companyId);
        if (!company) throw new AIContentError('Компания не найдена.', 404);
        activity = company.oked_name?.trim() || '';
      }
      const description = await aiContentService.generateCompanyDescription({
        name,
        existingDescription,
        activity
      });

      res.json({ success: true, data: { description } });
    } catch (error) {
      this.sendError(res, error);
    }
  };

  generateJobContent = async (req: Request, res: Response): Promise<void> => {
    try {
      const title = readText(req.body?.title, 'title', true);
      const location = readText(req.body?.location, 'location');
      const qualification = readText(req.body?.qualification, 'qualification');
      const benefits = readText(req.body?.benefits, 'benefits');
      const employmentType = readText(req.body?.employment_type, 'employment_type');
      const experienceYearsMin = this.readExperienceYears(req.body?.experience_years_min, 'experience_years_min');
      const experienceYearsMax = this.readExperienceYears(req.body?.experience_years_max, 'experience_years_max');
      this.validateExperienceRange(experienceYearsMin, experienceYearsMax);

      if (req.body?.is_remote !== undefined && typeof req.body.is_remote !== 'boolean') {
        throw new AIContentError('Поле is_remote должно быть логическим значением.', 400);
      }

      const content = await aiContentService.generateJobContent({
        title,
        location,
        qualification,
        employment_type: employmentType,
        experience_years_min: experienceYearsMin,
        experience_years_max: experienceYearsMax,
        is_remote: req.body?.is_remote,
        salary_min: this.readSalary(req.body?.salary_min, 'salary_min'),
        salary_max: this.readSalary(req.body?.salary_max, 'salary_max'),
        benefits
      });

      res.json({ success: true, data: content });
    } catch (error) {
      this.sendError(res, error);
    }
  };

  private readSalary(value: unknown, field: string): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const salary = Number(value);
    if (!Number.isFinite(salary) || salary < 0 || salary > 100000000) {
      throw new AIContentError(`Поле ${field} содержит некорректную сумму.`, 400);
    }
    return salary;
  }

  private readExperienceYears(value: unknown, field: string): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const years = Number(value);
    if (!Number.isInteger(years) || years < 0 || years > 60) {
      throw new AIContentError(`Поле ${field} должно быть целым числом от 0 до 60 лет.`, 400);
    }
    return years;
  }

  private validateExperienceRange(min: number | null | undefined, max: number | null | undefined): void {
    if (min != null && max != null && min > max) {
      throw new AIContentError('Минимальный опыт не может быть больше максимального.', 400);
    }
  }

  private sendError(res: Response, error: unknown): void {
    if (error instanceof AIContentError) {
      res.status(error.statusCode).json({ success: false, error: error.message });
      return;
    }
    console.error('AI content generation failed:', error);
    res.status(500).json({ success: false, error: 'Не удалось подготовить текст.' });
  }
}

export default new AIController();
