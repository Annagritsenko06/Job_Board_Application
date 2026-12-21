// @ts-nocheck
import { Op } from 'sequelize';
import { Message } from '../../../models/Message';
import { MessageRepository } from '../../../repositories/MessageRepository';
import { jest } from '@jest/globals';

describe('MessageRepository.getUserChats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('includes direct chats without a job while scoping job chats to the selected company', async () => {
    const findAll = jest.spyOn(Message, 'findAll').mockResolvedValue([] as any);
    const repository = new MessageRepository();

    await repository.getUserChats('recruiter-id', 'company-id');

    expect(findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        [Op.or]: [
          { sender_id: 'recruiter-id' },
          { receiver_id: 'recruiter-id' }
        ],
        [Op.and]: [{
          [Op.or]: [
            { job_id: null },
            { '$job.company_id$': 'company-id' }
          ]
        }]
      },
      include: expect.arrayContaining([
        expect.objectContaining({
          as: 'job',
          required: false
        })
      ])
    }));
  });
});
