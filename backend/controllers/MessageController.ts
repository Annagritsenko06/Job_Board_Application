import { Request, Response } from 'express';
import { MessageService } from '../services/MessageService';
import { serialize } from '../utils/serialize';
import { UserCompany } from '../models/UserCompany';
import { emitNewMessage } from '../realtime/socketServer';


export class MessageController {
  private messageService: MessageService;

  constructor() {
    this.messageService = new MessageService();
  }

  
  cleanupMessages = async (req: Request, res: Response): Promise<void> => {
    try {
      const userRole = (req as any).user.role;
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: 'Only admin can cleanup messages'
        });
        return;
      }
      
      const deletedCount = await this.messageService.cleanupInvalidMessages();
      res.json({
        success: true,
        data: { deletedCount }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  sendMessage = async (req: Request, res: Response): Promise<void> => {
    try {
      const senderId = String((req as any).user.id);
      const { receiver_id, subject, content, application_id, interview_id, job_id } = req.body;

      if (!receiver_id || !content) {
        res.status(400).json({
          success: false,
          error: 'Receiver ID and content are required'
        });
        return;
      }

      const message = await this.messageService.sendMessage({
        sender_id: senderId,
        receiver_id,
        subject,
        content,
        application_id,
        interview_id,
        job_id
      });
      emitNewMessage(message);

      res.status(201).json({
        success: true,
        data: serialize(message)
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  
  getChats = async (req: Request, res: Response): Promise<void> => {
    let userId: string;
    try {
      userId = String((req as any).user.id);
      
      if (!userId || userId === 'undefined' || userId === 'null' || userId.trim() === '') {
        res.status(401).json({
          success: false,
          error: 'Invalid user ID - authentication required'
        });
        return;
      }
      
      console.log(`[MessageController] Getting chats for user ${userId}`);
      const user = (req as any).user;
      let companyId: string | undefined;
      if (user.role === 'recruiter') {
        companyId = req.query.company_id as string;
        if (!companyId) {
          res.status(400).json({ success: false, error: 'company_id is required for recruiters' });
          return;
        }

        const userCompany = await UserCompany.findOne({
          where: { user_id: userId, company_id: companyId }
        });
        if (!userCompany) {
          res.status(403).json({ success: false, error: 'User does not have access to this company' });
          return;
        }
      }

      const chats = await this.messageService.getUserChats(userId, companyId);
      console.log(`[MessageController] Found ${chats.length} chats for user ${userId}:`, chats.map(c => ({ id: c.id, partner_name: c.partner_name, partner_role: c.partner_role })));

      console.log(`SENDING TO FRONTEND - final data:`, JSON.stringify(chats, null, 2));
      res.json({
        success: true,
        data: chats
      });
    } catch (error: any) {
      console.error(`[MessageController] Error getting chats for user ${userId}:`, error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  
  getConversation = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = String((req as any).user.id);
      const { chatId } = req.params;

      const parts = chatId.split('_');
      const partnerId = parts[0];
      const jobId = parts.length > 1 && parts[1] ? parts[1] : null;

      console.log(`[MessageController] Getting conversation for user ${userId}, partner ${partnerId}, job ${jobId}`);
      const messages = await this.messageService.getConversation(userId, partnerId, jobId);
      console.log(`[MessageController] Found ${messages.length} messages for conversation`);
      
      console.log(`[MessageController] Conversation messages:`, JSON.stringify(messages.map((msg, index) => ({
        index,
        id: msg.id,
        sender_id: msg.sender_id,
        receiver_id: msg.receiver_id,
        content: msg.content,
        is_read: msg.is_read,
        created_at: msg.created_at,
        job_id: msg.job_id
      })), null, 2));
      
      res.json({
        success: true,
        data: serialize(messages)
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  markConversationAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = String((req as any).user.id);
      const { chatId } = req.params;

      const parts = chatId.split('_');
      const partnerId = parts[0];
      const jobId = parts[1] && parts[1] !== '' ? parts[1] : null;

      await this.messageService.markConversationAsRead(userId, partnerId);

      res.json({
        success: true,
        message: 'Conversation marked as read'
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  getUnreadCount = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = String((req as any).user.id);
      
      const unreadMessages = await this.messageService.getUnread(userId);
      
      res.json({
        success: true,
        data: { count: unreadMessages.length }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };
 
  deleteMessage = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = String((req as any).user.id);

      await this.messageService.deleteMessage(id, userId);

      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };
 deleteConversation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String((req as any).user.id);
    const { partnerId } = req.params;
    const { jobId } = req.query;
    
    let actualPartnerId = partnerId;
    if (partnerId.includes('_')) {
      const parts = partnerId.split('_');
      actualPartnerId = parts.find(part => part !== userId) || partnerId;
    }
    
    await this.messageService.deleteConversation(userId, actualPartnerId, jobId as string);
    res.json({ success: true, message: 'Conversation deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

  updateMessage = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = String((req as any).user.id);
      const { content } = req.body;

      if (!content?.trim()) {
        res.status(400).json({ success: false, error: 'Content is required' });
        return;
      }

      const message = await this.messageService.updateMessage(id, userId, content.trim());

      res.json({ success: true, data: message });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };
}

export default new MessageController();
