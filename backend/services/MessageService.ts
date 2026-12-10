import { MessageRepository } from '../repositories/MessageRepository';
import { Message, MessageCreationAttributes } from '../models/Message';
import { CreateOptions, Op } from 'sequelize';

export class MessageService {
  private messageRepository: MessageRepository;

  constructor() {
    this.messageRepository = new MessageRepository();
  }

 
  async sendMessage(data: MessageCreationAttributes, options?: CreateOptions): Promise<Message> {
    return this.messageRepository.send(data, options);
  }

  async getConversation(userId: string, partnerId: string, jobId?: string | null): Promise<Message[]> {
    // Фильтруем сообщения по наличию job_id
    const whereCondition: any = {
      [Op.or]: [
        { sender_id: userId, receiver_id: partnerId },
        { sender_id: partnerId, receiver_id: userId }
      ]
    };
    
    if (jobId && jobId !== 'no-job') {
      whereCondition.job_id = jobId;
    } else {
      whereCondition.job_id = null;
    }
    
    return this.messageRepository.findAll({
      where: whereCondition,
      order: [['created_at', 'ASC']]
    });
  }

  
  async getUserChats(userId: string, companyId?: string): Promise<any[]> {
    if (!userId || userId === 'undefined' || userId === 'null' || userId.trim() === '') {
      throw new Error('Invalid user ID - authentication required');
    }
    
    return companyId
      ? this.messageRepository.getUserChats(userId, companyId)
      : this.messageRepository.getUserChats(userId);
  }

  async cleanupInvalidMessages(): Promise<number> {
    return this.messageRepository.cleanupInvalidMessages();
  }

  async markConversationAsRead(userId: string, partnerId: string): Promise<void> {
    await this.messageRepository.markConversationAsRead(userId, partnerId);
  }

  async getUnread(userId: string): Promise<Message[]> {
    return this.messageRepository.getUnread(userId);
  }

 
  async deleteMessage(id: string, userId: string): Promise<void> {
    const message = await this.messageRepository.findById(id);
    if (!message) throw new Error('Message not found');
    if (message.sender_id !== userId) throw new Error('Unauthorized');
    await this.messageRepository.delete(id);
  }

  
  async updateMessage(id: string, userId: string, content: string): Promise<Message> {
    const message = await this.messageRepository.findById(id);
    if (!message) throw new Error('Message not found');
    if (message.sender_id !== userId) throw new Error('Unauthorized');
    const [, updated] = await this.messageRepository.update(id, { content } as any);
    return updated[0];
  }

  
  async deleteConversation(userId: string, partnerId: string, jobId: string): Promise<void> {
    await this.messageRepository.deleteConversation(userId, partnerId,jobId);
  }
}

export default new MessageService();
