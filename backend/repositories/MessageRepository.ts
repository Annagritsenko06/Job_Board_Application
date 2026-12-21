import { CreateOptions, FindOptions, Op } from 'sequelize';
import { BaseRepository } from './BaseRepository';
import { Message, MessageAttributes, MessageCreationAttributes } from '../models/Message';
import { User } from '../models/User';
import { Job } from '../models/Job';
import { Application } from '../models/Application';
import { Interview } from '../models/Interview';


export class MessageRepository extends BaseRepository<Message, MessageAttributes, MessageCreationAttributes> {
  constructor() {
    super(Message);
  }

  async cleanupInvalidMessages(): Promise<number> {
    const result = await this.model.destroy({
      where: {
        [Op.or]: [
          { sender_id: '' },
          { receiver_id: '' },
          { sender_id: { [Op.eq]: null } },
          { receiver_id: { [Op.eq]: null } }
        ]
      }
    });
    return result;
  }


  async getConversation(
    user1Id: string,
    user2Id: string,
    jobId?: string | null,
    options?: FindOptions
  ): Promise<Message[]> {
    const whereClause: any = {
      [Op.or]: [
        { sender_id: user1Id, receiver_id: user2Id },
        { sender_id: user2Id, receiver_id: user1Id }
      ]
    };

    if (jobId) {
      whereClause.job_id = jobId;
    }

    return this.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'avatar']
        }
      ],
      order: [['created_at', 'ASC']],
      ...options
    });
  }

  async markConversationAsRead(userId: string, partnerId: string): Promise<[number]> {
    return this.model.update(
      {
        is_read: true,
        read_at: new Date()
      },
      {
        where: {
          sender_id: partnerId,
          receiver_id: userId,
          is_read: false
        }
      }
    ) as any;
  }


  async getByApplication(applicationId: string, options?: FindOptions): Promise<Message[]> {
    return this.findAll({
      where: { application_id: applicationId },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'avatar']
        }
      ],
      order: [['created_at', 'ASC']],
      ...options
    });
  }


  async getUnread(userId: string): Promise<Message[]> {
    return this.findAll({
      where: {
        receiver_id: userId,
        is_read: false
      },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar']
        }
      ],
      order: [['created_at', 'DESC']]
    });
  }

 
  async send(data: MessageCreationAttributes, options?: CreateOptions): Promise<Message> {
    console.log(' MessageRepository.send called with:', data);
    
    let receiverId = data.receiver_id;
    if (receiverId && typeof receiverId === 'string' && receiverId.includes('_')) {
      receiverId = receiverId.split('_')[0];
      console.log(` Cleaned receiver_id from "${data.receiver_id}" to "${receiverId}"`);
    }
    
    try {
        const receiver = await User.findByPk(receiverId);
        if (!receiver) {
            throw new Error(`Receiver with id ${receiverId} does not exist`);
        }

        if (data.interview_id) {
            const interview = await Interview.findByPk(data.interview_id);
            if (interview) {
                data.job_id = interview.job_id;
            }
        }
        else if (data.application_id) {
            const application = await Application.findByPk(data.application_id);
            if (application) {
                data.job_id = application.job_id;
            }
        }
        else {
          const application = await Application.findOne({
            where: {
              candidate_id: data.sender_id === receiverId ? receiverId : data.sender_id,
            },
            include: [
              {
                model: Job,
                as: 'job',
                include: [
                  {
                    model: User,
                    as: 'recruiter',
                    attributes: ['id']
                  }
                ]
              }
            ]
          });

          if (application && (application as any).job && (application as any).job.recruiter) {
          
            const recruiterId = (application as any).job.recruiter.id;
            if ((data.sender_id === receiverId && recruiterId === data.sender_id) ||
                (data.sender_id !== receiverId && recruiterId === receiverId)) {
              data.application_id = application.id;
              data.job_id = application.job_id;
            }
          }

          if (!data.job_id) {
            const lastMessage = await this.findOne({
              where: {
                [Op.or]: [
                  { sender_id: data.sender_id, receiver_id: receiverId },
                  { sender_id: receiverId, receiver_id: data.sender_id }
                ]
              },
              order: [['created_at', 'DESC']]
            });
            
            if (lastMessage && lastMessage.job_id) {
              data.job_id = lastMessage.job_id;
            }
          }
        }
        
        if (data.job_id === '' || data.job_id === 'null' || data.job_id === 'undefined') {
          data.job_id = null;
        }
        
        const messageData = {
          ...data,
          receiver_id: receiverId
        };
        
        const message = await this.create(messageData, options);
        console.log('MessageRepository.send success:', message);
        return message;
    } catch (error) {
        console.error('MessageRepository.send error:', error);
        throw error;
    }
  }

 
  async getUserChats(userId: string, companyId?: string): Promise<any[]> {
    if (!userId || userId === 'undefined' || userId === 'null' || userId.trim() === '') {
      throw new Error('Invalid user ID - cannot be empty');
    }
    
    const where: any = {
      [Op.or]: [
        { sender_id: userId },
        { receiver_id: userId }
      ]
    };
    if (companyId) {
      where[Op.and] = [{
        [Op.or]: [
          { job_id: null },
          { '$job.company_id$': companyId }
        ]
      }];
    }

    const messages = await this.findAll({
      where,
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name', 'avatar', 'role'] },
        { model: User, as: 'receiver', attributes: ['id', 'name', 'avatar', 'role'] },
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title'],
          required: false
        }
      ],
      order: [['created_at', 'DESC']]
    });

    const chatMap = new Map<string, any>();
    
    for (const msg of messages as any) {
      const partner = msg.sender_id === userId ? msg.receiver : msg.sender;
      if (!partner || !partner.id) continue;
      
      const jobKey = msg.job_id || 'no-job';
      const chatKey = `${partner.id}_${jobKey}`;
      
      if (!chatMap.has(chatKey)) {
        const unreadCount = await this.count({
          where: {
            sender_id: partner.id,
            receiver_id: userId,
            is_read: false,
            ...(msg.job_id ? { job_id: msg.job_id } : {})
          }
        });
        
        chatMap.set(chatKey, {
          id: chatKey,
          partner_id: partner.id,
          partner_name: partner.name,
          partner_avatar: partner.avatar,
          partner_role: partner.role,
          last_message: msg.content,
          last_message_time: msg.created_at,
          created_at: msg.created_at || msg.updated_at,
          unread_count: unreadCount,
          job_id: msg.job_id,
          job_title: msg.job?.title || null
        });
      }
    }

    return Array.from(chatMap.values());
  }

  

async deleteConversation(userId: string, partnerId: string, jobId?: string | null): Promise<number> {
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
  
  return this.model.destroy({
    where: whereCondition
  });
}
}

export default new MessageRepository();
