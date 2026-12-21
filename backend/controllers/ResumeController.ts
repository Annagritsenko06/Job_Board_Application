import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import resumeRepository from '../repositories/ResumeRepository';
import applicationRepository from '../repositories/ApplicationRepository';
import jobRepository from '../repositories/JobRepository';

const uploadsDir = path.resolve(process.cwd(), 'uploads', 'resumes');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const CURRENT_PERIOD_PATTERN = /^(по настоящее время|настоящее время|сейчас)$/i;

function isValidResumePeriod(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object') return false;

  const { start_date, end_date } = entry as Record<string, unknown>;
  if (typeof start_date !== 'string' || !MONTH_PATTERN.test(start_date)) return false;
  if (end_date === undefined || end_date === null || end_date === '') return true;
  if (typeof end_date !== 'string') return false;
  if (CURRENT_PERIOD_PATTERN.test(end_date)) return true;

  return MONTH_PATTERN.test(end_date) && end_date >= start_date;
}

function validateResumePeriods(data: Record<string, unknown>): string | null {
  const fields = [
    { key: 'experience', label: 'опыта работы' },
    { key: 'education', label: 'образования' }
  ];

  for (const { key, label } of fields) {
    const entries = data[key];
    if (entries === undefined) continue;
    if (!Array.isArray(entries) || !entries.every(isValidResumePeriod)) {
      return `Проверьте даты ${label}: дата окончания не может быть раньше даты начала, а даты должны быть в формате ГГГГ-ММ.`;
    }
  }

  return null;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

export const resumeUpload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, 
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const allowedMime = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream', 
    ];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только файлы PDF, DOC, DOCX'));
    }
  },
});


export class ResumeController {
 
  getMy = async (req: Request, res: Response): Promise<void> => {
    try {
      const candidateId = (req as any).user.id;
      const resumes = await resumeRepository.findByCandidate(candidateId);

      res.json({
        success: true,
        data: resumes
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const candidateId = (req as any).user.id;
      const resumeData = { ...req.body, candidate_id: candidateId };
      const periodError = validateResumePeriods(resumeData);
      if (periodError) {
        res.status(400).json({ success: false, error: periodError });
        return;
      }

      const resume = await resumeRepository.create(resumeData);

      res.status(201).json({
        success: true,
        data: resume
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const resume = await resumeRepository.findById(id);
      if (!resume) {
        res.status(404).json({ success: false, error: 'Resume not found' });
        return;
      }

      if (resume.candidate_id !== userId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      const periodError = validateResumePeriods(req.body);
      if (periodError) {
        res.status(400).json({ success: false, error: periodError });
        return;
      }

      const [, updated] = await resumeRepository.update(id, req.body);

      res.json({
        success: true,
        data: updated[0]
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };


  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const resume = await resumeRepository.findById(id);
      if (!resume) {
        res.status(404).json({ success: false, error: 'Resume not found' });
        return;
      }

      if (resume.candidate_id !== userId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      await resumeRepository.delete(id);

      res.json({ success: true, data: null });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };


  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const user = (req as any).user;

      const resume = await resumeRepository.findById(id);
      if (!resume) {
        res.status(404).json({ success: false, error: 'Resume not found' });
        return;
      }

      if (resume.candidate_id === user.id) {
        res.json({ success: true, data: resume });
        return;
      }

      if (resume.is_public) {
        res.json({ success: true, data: resume });
        return;
      }

      if (user.role === 'recruiter' || user.role === 'employer') {
        if (user.company_id) {
          const companyJobs = await jobRepository.findByCompany(user.company_id);
          const companyJobIds = companyJobs.map((j: any) => j.id);

          if (companyJobIds.length > 0) {
            const applications = await applicationRepository.findByCandidate(resume.candidate_id);
            const appliedToCompany = applications.some((app: any) =>
              companyJobIds.includes(app.job_id)
            );

            if (appliedToCompany) {
              res.json({ success: true, data: resume });
              return;
            }
          }
        }
      }

      res.status(403).json({ success: false, error: 'Forbidden' });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 
  downloadFile = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const resume = await resumeRepository.findById(id);
      if (!resume) {
        res.status(404).json({ success: false, error: 'Resume not found' });
        return;
      }

      if (!resume.file_url) {
        res.status(404).json({ success: false, error: 'No file attached' });
        return;
      }

      const fileName = path.posix.basename(resume.file_url);
      if (
        !resume.file_url.startsWith('/uploads/resumes/') ||
        !fileName ||
        fileName === '.' ||
        fileName === '..' ||
        resume.file_url.includes('\\')
      ) {
        res.status(404).json({ success: false, error: 'File not found on disk' });
        return;
      }

      const filePath = path.join(uploadsDir, fileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ success: false, error: 'File not found on disk' });
        return;
      }

      const ext = path.extname(resume.file_url);
      const safeName = resume.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'resume';
      const filename = `${safeName}${ext}`;

      if (ext.toLowerCase() === '.pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(filename)}`);
      } else {
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
      }

      res.sendFile(filePath);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  uploadFile = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const resume = await resumeRepository.findById(id);
      if (!resume) {
        res.status(404).json({ success: false, error: 'Resume not found' });
        return;
      }

      if (resume.candidate_id !== userId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ success: false, error: 'No file uploaded' });
        return;
      }

      const fileUrl = `/uploads/resumes/${req.file.filename}`;
      await resumeRepository.update(id, { file_url: fileUrl } as any);

      res.json({ success: true, data: { file_url: fileUrl } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };


  getPublic = async (req: Request, res: Response): Promise<void> => {
    try {
      const resumes = await resumeRepository.findPublic();

      res.json({
        success: true,
        data: resumes
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  getByCandidateId = async (req: Request, res: Response): Promise<void> => {
    try {
      const { candidateId } = req.params;
      const user = (req as any).user;

      if (user.role !== 'recruiter' && user.role !== 'employer') {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      const resumes = await resumeRepository.findByCandidate(candidateId);

      res.json({
        success: true,
        data: resumes
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };
}

export default new ResumeController();
