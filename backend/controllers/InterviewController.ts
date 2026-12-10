import { Request, Response } from 'express';
import { Op } from 'sequelize';
import interviewRepository from '../repositories/InterviewRepository';
import applicationRepository from '../repositories/ApplicationRepository';
import userRepository from '../repositories/UserRepository';
import { sequelize } from '../config/database';
import { User } from '../models/User';
import { Job } from '../models/Job';
import { Company } from '../models/Company';
import { UserCompany } from '../models/UserCompany';
import { emitInterviewUpdated, emitNewMessage } from '../realtime/socketServer';

const VALID_TYPES = ['phone', 'video', 'onsite', 'technical', 'employer'] as const;


export class InterviewController {
 
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const { application_id, candidate_id, company_id, job_id, type, scheduled_at, duration_minutes, location, notes } = req.body;
      const timezoneOffsetMinutes = req.body.timezone_offset_minutes ?? 0;
      const interviewerId = (req as any).user.id;

      if (!candidate_id || !type || !scheduled_at || !duration_minutes) {
        res.status(400).json({
          success: false,
          error: 'candidate_id, type, scheduled_at, duration_minutes are required'
        });
        return;
      }

      if (!VALID_TYPES.includes(type)) {
        res.status(400).json({
          success: false,
          error: `type must be one of: ${VALID_TYPES.join(', ')}`
        });
        return;
      }

      const scheduledAt = new Date(scheduled_at);
      if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
        res.status(400).json({
          success: false,
          error: 'Укажите корректное время собеседования в будущем'
        });
        return;
      }

      if (
        !Number.isInteger(timezoneOffsetMinutes) ||
        Math.abs(timezoneOffsetMinutes) > 14 * 60
      ) {
        res.status(400).json({
          success: false,
          error: 'Укажите корректный часовой пояс'
        });
        return;
      }

      if (!Number.isInteger(duration_minutes) || ![30, 60].includes(duration_minutes)) {
        res.status(400).json({
          success: false,
          error: 'Продолжительность собеседования должна быть 30 или 60 минут'
        });
        return;
      }

      const localStartMinutes = (
        (scheduledAt.getUTCHours() * 60 + scheduledAt.getUTCMinutes() - timezoneOffsetMinutes) % 1440 + 1440
      ) % 1440;
      if (localStartMinutes < 6 * 60 || localStartMinutes + duration_minutes > 22 * 60) {
        res.status(400).json({
          success: false,
          error: 'Собеседования можно назначать с 06:00 до 22:00'
        });
        return;
      }

      const candidate = await userRepository.findById(candidate_id);
      if (!candidate) {
        res.status(404).json({ success: false, error: 'Candidate not found' });
        return;
      }
      let applicationJobId: string | undefined;
      let linkedApplication: { status: string; job_id: string } | null = null;
      if (application_id) {
        linkedApplication = await applicationRepository.findById(application_id);
        if (!linkedApplication) {
          res.status(404).json({ success: false, error: 'Application not found' });
          return;
        }
        if ((linkedApplication as any).candidate_id !== candidate_id) {
          res.status(400).json({ success: false, error: 'Application does not belong to this candidate' });
          return;
        }
        applicationJobId = linkedApplication.job_id;
        if (job_id && job_id !== applicationJobId) {
          res.status(400).json({ success: false, error: 'Application does not belong to this job' });
          return;
        }
      }

      const effectiveJobId = job_id || applicationJobId;
      if (job_id) {
        const job = await Job.findByPk(job_id);
        if (!job) {
          res.status(404).json({ success: false, error: 'Job not found' });
          return;
        }
      }

      let finalCompanyId = company_id;
      
      if (!finalCompanyId) {
        if (job_id) {
          const job = await Job.findByPk(job_id);
          if (job && job.company_id) {
            finalCompanyId = job.company_id;
          }
        } else if (application_id) {
          const application = await applicationRepository.findById(application_id);
          if (application && (application as any).job?.company_id) {
            finalCompanyId = (application as any).job.company_id;
          }
        }
        
        if (!finalCompanyId) {
          const userCompany = await UserCompany.findOne({ 
            where: { user_id: interviewerId },
            order: [['is_primary', 'DESC']] 
          });
          
          if (userCompany) {
            finalCompanyId = userCompany.company_id;
          }
        }
      }

      const interview = await sequelize.transaction(async (transaction) => {
        const participantIds = [...new Set([candidate_id, interviewerId])].sort();
        await User.findAll({
          attributes: ['id'],
          where: { id: { [Op.in]: participantIds } },
          order: [['id', 'ASC']],
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        const existingInterviews = await interviewRepository.findSchedulingConflicts(
          candidate_id,
          interviewerId,
          new Date(scheduledAt.getTime() + duration_minutes * 60_000),
          transaction
        );

        const existingForJob = await interviewRepository.findExistingCandidateInterviewForJob(
          candidate_id,
          type,
          effectiveJobId,
          transaction
        );
        if (existingForJob) {
          res.status(409).json({
            success: false,
            error: existingForJob.status === 'completed'
              ? 'Такое собеседование по этой вакансии уже завершено'
              : 'Такое собеседование по этой вакансии уже назначено'
          });
          return null;
        }

        const hasScheduleConflict = existingInterviews.some((existing) => {
          if (existing.candidate_id !== candidate_id && existing.interviewer_id !== interviewerId) {
            return false;
          }

          const existingStart = new Date(existing.scheduled_at).getTime();
          const existingEnd = existingStart + existing.duration_minutes * 60_000;
          const requestedStart = scheduledAt.getTime();
          const requestedEnd = requestedStart + duration_minutes * 60_000;
          return requestedStart < existingEnd && existingStart < requestedEnd;
        });

        if (hasScheduleConflict) {
          res.status(409).json({
            success: false,
            error: 'На это время уже назначено другое собеседование у кандидата или рекрутера'
          });
          return null;
        }

        const createdInterview = await interviewRepository.create({
          application_id: application_id || null,
          job_id: effectiveJobId || null,
          candidate_id,
          interviewer_id: interviewerId,
          company_id: finalCompanyId,
          type,
          scheduled_at: scheduledAt,
          duration_minutes,
          location,
          notes
        }, { transaction });

        if (application_id && linkedApplication &&
          ['pending', 'reviewing'].includes(linkedApplication.status)) {
          await applicationRepository.updateStatus(
            application_id,
            'interview',
            undefined,
            transaction
          );
        }

        return createdInterview;
      });

      if (!interview) return;
      emitInterviewUpdated(interview);

      try {
        const { MessageService } = await import('../services/MessageService');
        const messageService = new MessageService();
  
        let jobInfo = '';
        if (effectiveJobId) {
          try {
            const job = await Job.findByPk(effectiveJobId);
            if (job) {
              jobInfo = ` по вакансии "${job.title}"`;
            }
          } catch (jobError) {
            console.error('Failed to fetch job info for message:', jobError);
          }
        }
        
        let interviewTypeText = '';
        switch (type) {
          case 'phone':
            interviewTypeText = 'телефонное собеседование';
            break;
          case 'video':
            interviewTypeText = 'видео-собеседование';
            break;
          case 'onsite':
            interviewTypeText = 'собеседование в офисе';
            break;
          case 'technical':
            interviewTypeText = 'техническое собеседование';
            break;
          case 'employer':
            interviewTypeText = 'собеседование с работодателем';
            break;
          default:
            interviewTypeText = 'собеседование';
        }
        const messageContent = `Приглашаем вас на ${interviewTypeText}${jobInfo}!${scheduled_at ? ` Дата и время: ${new Date(scheduled_at).toLocaleString('ru-RU')}.` : ''}${duration_minutes ? ` Продолжительность: ${duration_minutes} минут.` : ''}${location ? ` Место: ${location}.` : ''}${notes ? ` Дополнительно: ${notes}` : ''}`;
        
        const message = await messageService.sendMessage({
          sender_id: interviewerId,
          receiver_id: candidate_id,
          subject: 'Приглашение на собеседование',
          content: messageContent,
          job_id: effectiveJobId || undefined,
          application_id: application_id || undefined,
          interview_id: interview.id
        });
        emitNewMessage(message);
      } catch (messageError: any) {
        console.error('Failed to send interview invitation message:', messageError);
      }
      res.status(201).json({ success: true, data: interview });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  getMyAsCandidate = async (req: Request, res: Response): Promise<void> => {
    try {
      const candidateId = (req as any).user.id;
    
      const interviews = await interviewRepository.findByCandidate(candidateId);
      
      res.json({ success: true, data: interviews });
    } catch (error: any) {
      console.error(`[InterviewController] Error in getMyAsCandidate:`, error);
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
getMyAsRecruiter = async (req: Request, res: Response): Promise<void> => {
  try {
    const interviewerId = (req as any).user.id;
    const companyId = (req as any).user.company_id || req.query.company_id as string;
    
    const interviews = await interviewRepository.findByInterviewerWithDetails(interviewerId, companyId);

    res.json({ success: true, data: interviews });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
  
  getMyAsEmployer = async (req: Request, res: Response): Promise<void> => {
    try {
      const employerId = (req as any).user.id;
      const employer = await userRepository.findById(employerId);
      if (!employer || !employer.company_id) {
        res.status(422).json({ success: false, error: 'Employer is not assigned to a company' });
        return;
      }
      const interviews = await interviewRepository.findAllEmployerType(employer.company_id);
      res.json({ success: true, data: interviews });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { type, scheduled_at, duration_minutes, location, notes } = req.body;

      const interview = await interviewRepository.findById(id);
      if (!interview) {
        res.status(404).json({ success: false, error: 'Interview not found' });
        return;
      }

      if (type && !VALID_TYPES.includes(type)) {
        res.status(400).json({
          success: false,
          error: `type must be one of: ${VALID_TYPES.join(', ')}`
        });
        return;
      }

      const updateData: any = {};
      if (type) updateData.type = type;
      if (scheduled_at) updateData.scheduled_at = new Date(scheduled_at);
      if (duration_minutes) updateData.duration_minutes = duration_minutes;
      if (location !== undefined) updateData.location = location;
      if (notes !== undefined) updateData.notes = notes;

      await interviewRepository.update(id, updateData);
      const updated = await interviewRepository.findById(id);
      if (updated) emitInterviewUpdated(updated);

      res.json({ success: true, data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  cancel = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const interview = await interviewRepository.findById(id);
      if (!interview) {
        res.status(404).json({ success: false, error: 'Interview not found' });
        return;
      }

      await interviewRepository.update(id, { status: 'cancelled' });
      const updated = await interviewRepository.findById(id);
      if (updated) emitInterviewUpdated(updated);

      res.json({ success: true, data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };


  complete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const interview = await interviewRepository.findById(id);
      if (!interview) {
        res.status(404).json({ success: false, error: 'Interview not found' });
        return;
      }

      await interviewRepository.update(id, { status: 'completed' });
      const updated = await interviewRepository.findById(id);
      if (updated) {
        emitInterviewUpdated(updated);
        try {
          const { MessageService } = await import('../services/MessageService');
          const message = await new MessageService().sendMessage({
            sender_id: updated.interviewer_id,
            receiver_id: updated.candidate_id,
            subject: 'Собеседование завершено',
            content: 'Собеседование завершено. Работодатель рассмотрит результаты и сообщит решение.',
            application_id: updated.application_id || undefined,
            interview_id: updated.id
          });
          emitNewMessage(message);
        } catch (messageError: any) {
          console.error('Failed to notify candidate about completed interview:', messageError);
        }
      }

      res.json({ success: true, data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  addFeedback = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { feedback, rating, result } = req.body;

      if (!feedback) {
        res.status(400).json({ success: false, error: 'feedback is required' });
        return;
      }

      const interview = await interviewRepository.findById(id);
      if (!interview) {
        res.status(404).json({ success: false, error: 'Interview not found' });
        return;
      }

      const updated = await interviewRepository.findById(id);

      res.json({ success: true, data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  employerReject = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      const employerId = (req as any).user.id;

      const interview = await interviewRepository.findById(id);
      if (!interview) {
        res.status(404).json({ success: false, error: 'Interview not found' });
        return;
      }

      if (interview.status !== 'completed' || interview.type !== 'employer') {
        res.status(422).json({ 
          success: false, 
          error: 'Only completed employer interviews can be rejected by employer' 
        });
        return;
      }

      const employer = await userRepository.findById(employerId);
      if (!employer || !employer.company_id || employer.company_id !== interview.company_id) {
        res.status(403).json({ 
          success: false, 
          error: 'Unauthorized - employer does not have access to this interview\'s company' 
        });
        return;
      }

      const interviewWithDecision = interview as any;
      if (interviewWithDecision.employer_decision) {
        res.status(400).json({ 
          success: false, 
          error: 'Employer decision already made for this interview' 
        });
        return;
      }

      let jobInfo = '';
      if (interview.job_id) {
        try {
          const { JobRepository } = await import('../repositories/JobRepository');
          const job = await new JobRepository().findById(interview.job_id);
          if (job) jobInfo = ` по вакансии «${job.title}»`;
        } catch (jobError) {
          console.error('Failed to fetch job info:', jobError);
        }
      }

      const { MessageService } = await import('../services/MessageService');
      const messageService = new MessageService();
      const [candidateMessage, recruiterMessage] = await sequelize.transaction(async (transaction) => {
        await interviewRepository.update(id, { employer_decision: 'rejected' }, {
          where: { id },
          transaction
        });
        if (interview.application_id) {
          const [updatedApplications] = await applicationRepository.updateStatus(
            interview.application_id,
            'rejected',
            undefined,
            transaction
          );
          if (updatedApplications === 0) throw new Error('Application not found');
        }

        const candidateMessage = await messageService.sendMessage({
          sender_id: interview.interviewer_id,
          receiver_id: interview.candidate_id,
          subject: 'Результат собеседования',
          content: `К сожалению, сообщаем, что работодатель отказал вам после собеседования${jobInfo}. Благодарим за уделённое время.`,
          application_id: interview.application_id || undefined,
          interview_id: id
        }, { transaction });

        const recruiterMessage = await messageService.sendMessage({
          sender_id: employerId,
          receiver_id: interview.interviewer_id,
          subject: 'Отказ работодателя после собеседования',
          content: `Работодатель отказал кандидату после собеседования${jobInfo}.${notes ? ` Причина: ${notes}` : ' Причина не указана.'}`,
          application_id: interview.application_id || undefined,
          interview_id: id
        }, { transaction });

        return [candidateMessage, recruiterMessage];
      });

      emitNewMessage(candidateMessage);
      emitNewMessage(recruiterMessage);

      const updated = await interviewRepository.findById(id);
      if (updated) emitInterviewUpdated(updated);
      res.json({ success: true, data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}

export default new InterviewController();
