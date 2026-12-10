import { Request, Response } from 'express';
import { ApplicationService } from '../services/ApplicationService';
import { UserRepository } from '../repositories/UserRepository';
import { emitInterviewUpdated, emitNewMessage } from '../realtime/socketServer';
import { serialize } from '../utils/serialize';


export class ApplicationController {
  private applicationService: ApplicationService;

  constructor() {
    this.applicationService = new ApplicationService();
  }

 
  createApplication = async (req: Request, res: Response): Promise<void> => {
    try {
      const { job_id } = req.body;
      const candidateId = (req as any).user.id;

      if (!job_id) {
        res.status(400).json({
          success: false,
          error: 'job_id is required'
        });
        return;
      }

      const application = await this.applicationService.createApplication({
        job_id,
        candidate_id: candidateId,
        
      });

      res.status(201).json({
        success: true,
        data: application
      });
    } catch (error: any) {
      if (error.message.includes('You have already applied')) {
        res.status(409).json({ success: false, error: error.message });
      } else if (error.message.includes('Job not found')) {
        res.status(404).json({ success: false, error: error.message });
      } else if (error.message.includes('Job is not available')) {
        res.status(422).json({ success: false, error: error.message });
      } else {
        res.status(500).json({ success: false, error: error.message });
      }
    }
  };

 
  getMyAsRecruiter = async (req: Request, res: Response): Promise<void> => {
    try {
      const recruiterId = (req as any).user.id;
      const companyId = (req as any).user.company_id || req.query.company_id as string;
      const applications = await this.applicationService.getRecruiterApplications(recruiterId, companyId);
      res.json({ success: true, data: applications });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  getMy = async (req: Request, res: Response): Promise<void> => {
    try {
      const candidateId = (req as any).user.id;
      const applications = await this.applicationService.getCandidateApplications(candidateId);
      const data = applications.map((application) => {
        const candidateApplication = serialize(application);
        delete candidateApplication.recruiter_notes;
        return candidateApplication;
      });

      res.json({
        success: true,
        data
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  getByJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const { jobId } = req.params;
      const applications = await this.applicationService.getJobApplications(jobId);

      res.json({
        success: true,
        data: applications
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 
  getByJobForOffer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { jobId } = req.params;
      const applications = await this.applicationService.getJobApplicationsForOffer(jobId);

      res.json({
        success: true,
        data: applications
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

 
  getEmployerStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const employerId = (req as any).user.id;
      const stats = await this.applicationService.getEmployerStats(employerId);

      res.json({
        success: true,
        data: stats
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  updateStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { status, recruiter_notes } = req.body;

      if (!status) {
        res.status(400).json({
          success: false,
          error: 'status is required'
        });
        return;
      }

      const application = await this.applicationService.updateApplicationStatus(
        id,
        status,
        recruiter_notes
      );

      try {
        const { MessageService } = await import('../services/MessageService');
        const messageService = new MessageService();
        const senderId = (req as any).user.id;
        
        let subject = '';
        let content = '';
        
        switch (status) {
          case 'interview':
            subject = 'Приглашение на собеседование';
            content = 'Ваша заявка рассмотрена и вы приглашены на собеседование.';
            break;
          case 'rejected':
            subject = 'Отказ по заявке';
            content = 'К сожалению, ваша заявка отклонена.';
            break;
          default:
            subject = 'Обновление статуса заявки';
            content = `Статус вашей заявки изменен на "${status}".`;
        }
        
        const message = await messageService.sendMessage({
          sender_id: senderId,
          receiver_id: application.candidate_id,
          subject,
          content,
          application_id: id
        });
        emitNewMessage(message);
      } catch (messageError: any) {
        console.error('Failed to send notification to candidate:', messageError);

      }

      res.json({
        success: true,
        data: application
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  sendOffer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { recruiter_notes } = req.body;
      const senderId = (req as any).user.id;
      const senderRole = (req as any).user.role;

      let application;
      let interview;
      let applicationId;
      
      if (senderRole === 'employer') {
        const { InterviewRepository } = await import('../repositories/InterviewRepository');
        const interviewRepository = new InterviewRepository();
        interview = await interviewRepository.findById(id);
        
        if (!interview) {
          res.status(404).json({ success: false, error: 'Interview not found' });
          return;
        }

        if (interview.application_id) {
          application = await this.applicationService.sendOffer(interview.application_id, recruiter_notes);
          applicationId = interview.application_id;
        } else {
          if (!interview.job_id) {
            res.status(422).json({ success: false, error: 'Cannot send offer - interview has no job associated' });
            return;
          }

          const { ApplicationRepository } = await import('../repositories/ApplicationRepository');
          const applicationRepository = new ApplicationRepository();
          
          application = await applicationRepository.create({
            job_id: interview.job_id,
            candidate_id: interview.candidate_id,
            status: 'offer',
            applied_at: new Date()
          });
          applicationId = application.id;

          await interviewRepository.update(id, { application_id: applicationId } as any);
        }
      } else {
        application = await this.applicationService.sendOffer(id, recruiter_notes);
        applicationId = id;
      }

      try {
        const { MessageService } = await import('../services/MessageService');
        const { JobRepository } = await import('../repositories/JobRepository');
        const { InterviewRepository } = await import('../repositories/InterviewRepository');
        
        const messageService = new MessageService();
        const jobRepository = new JobRepository();
        const interviewRepository = new InterviewRepository();
        
        let jobInfo = '';
        let interviewForJob = null;
        
        if (senderRole === 'employer') {
          interviewForJob = interview;
          
          if (interview && interview.job_id) {
            const job = await jobRepository.findById(interview.job_id);
            if (job) {
              jobInfo = ` по вакансии "${job.title}"`;
            }
          }
        } else {
          const job = await jobRepository.findById(application.job_id);
          if (job) {
            jobInfo = ` по вакансии "${job.title}"`;
          }
        }

        let messageSenderId = senderId; 
        let shouldSendToCandidate = true; 
        let interviewIdForMessage;
        
        if (senderRole === 'employer') {
          let interview = interviewForJob;
          
          if (interview && interview.interviewer_id) {
            messageSenderId = interview.interviewer_id;
            interviewIdForMessage = interview.id;
            
            await interviewRepository.update(interview.id, { employer_decision: 'hired' } as any);
            const updatedInterview = await interviewRepository.findById(interview.id);
            if (updatedInterview) emitInterviewUpdated(updatedInterview);
            
            const message = await messageService.sendMessage({
              sender_id: senderId, // От работодателя
              receiver_id: interview.interviewer_id,
              subject: 'Отправлен оффер кандидату',
              content: `Работодатель отправил оффер кандидату${jobInfo}.${recruiter_notes ? ` Примечания: ${recruiter_notes}` : ''}`,
              application_id: applicationId,
              interview_id: interview.id 
            });
            emitNewMessage(message);
          } else {
            shouldSendToCandidate = false;
            console.warn('No interview or interviewer_id found, skipping candidate notification from employer');
          }
        }

        if (shouldSendToCandidate) {
          const message = await messageService.sendMessage({
            sender_id: messageSenderId,
            receiver_id: application.candidate_id,
            subject: 'Предложение о работе',
            content: `Поздравляем! Вам поступило предложение о работе${jobInfo}.`,
            application_id: applicationId,
            interview_id: interviewIdForMessage || undefined 
          });
          emitNewMessage(message);
        }
      } catch (messageError: any) {
        console.error('Failed to send notification:', messageError);
      }

      res.json({
        success: true,
        data: application
      });
    } catch (error: any) {
      if (error.message.includes('not found')) {
        res.status(404).json({ success: false, error: error.message });
      } else if (error.message.includes('must complete')) {
        res.status(422).json({ success: false, error: error.message });
      } else {
        res.status(400).json({ success: false, error: error.message });
      }
    }
  };



  acceptOffer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const candidateId = (req as any).user.id;

      const application = await this.applicationService.acceptOffer(id, candidateId);

      // Получаем информацию о вакансии для отправки сообщения рекрутеру
      try {
        const { MessageService } = await import('../services/MessageService');
        const { JobRepository } = await import('../repositories/JobRepository');
        const { UserRepository } = await import('../repositories/UserRepository');
        
        const messageService = new MessageService();
        const jobRepository = new JobRepository();
        const userRepository = new UserRepository();
        
        const job = await jobRepository.findById(application.job_id);
        const candidate = await userRepository.findById(candidateId);
        
       
      } catch (messageError: any) {
        console.error('Failed to send notification to recruiter:', messageError);
      }

      res.json({
        success: true,
        data: application
      });
    } catch (error: any) {
      if (error.message.includes('not found or unauthorized')) {
        res.status(403).json({ success: false, error: error.message });
      } else {
        res.status(400).json({ success: false, error: error.message });
      }
    }
  };

  declineOffer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const candidateId = (req as any).user.id;

      const application = await this.applicationService.declineOffer(id, candidateId);

      try {
        const { MessageService } = await import('../services/MessageService');
        const { JobRepository } = await import('../repositories/JobRepository');
        const { UserRepository } = await import('../repositories/UserRepository');
        
        const messageService = new MessageService();
        const jobRepository = new JobRepository();
        const userRepository = new UserRepository();
        
        const job = await jobRepository.findById(application.job_id);
        const candidate = await userRepository.findById(candidateId);
        
       
      } catch (messageError: any) {
        console.error('Failed to send notification to recruiter:', messageError);
      }

      res.json({
        success: true,
        data: application
      });
    } catch (error: any) {
      if (error.message.includes('not found or unauthorized')) {
        res.status(403).json({ success: false, error: error.message });
      } else {
        res.status(400).json({ success: false, error: error.message });
      }
    }
  };

  redirectCandidate = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { job_id, notes } = req.body;
      const recruiterId = (req as any).user.id;

      if (!job_id) {
        res.status(400).json({
          success: false,
          error: 'job_id is required'
        });
        return;
      }

      const application = await this.applicationService.redirectCandidate(
        id,
        recruiterId,
        job_id,
        notes
      );

      res.json({
        success: true,
        data: application
      });
    } catch (error: any) {
      if (error.message.includes('not found')) {
        res.status(404).json({ success: false, error: error.message });
      } else if (error.message.includes('Unauthorized')) {
        res.status(403).json({ success: false, error: error.message });
      } else if (error.message.includes('already applied')) {
        res.status(409).json({ success: false, error: error.message });
      } else {
        res.status(400).json({ success: false, error: error.message });
      }
    }
  };
}

export default new ApplicationController();
