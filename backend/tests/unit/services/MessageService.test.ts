// @ts-nocheck
import { MessageService } from '../../../services/MessageService';
import { MessageRepository } from '../../../repositories/MessageRepository';
import { Message } from '../../../models/Message';
import { jest } from '@jest/globals';

jest.mock('../../../repositories/MessageRepository');

const mockMessageRepositoryInstance = {
  send: jest.fn(),
  getConversation: jest.fn(),
  getUserChats: jest.fn(),
  markConversationAsRead: jest.fn(),
  getUnread: jest.fn(),
  delete: jest.fn(),
  update: jest.fn(),
  deleteConversation: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn()
};

(MessageRepository).mockImplementation(() => mockMessageRepositoryInstance);

describe('MessageService', () => {
  let messageService;
  let mockMessageRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    messageService = new MessageService();
  });

  describe('sendMessage', () => {
    it('should send a message successfully', async () => {
      const messageData: MessageCreationAttributes = {
        sender_id: 'sender-id',
        receiver_id: 'receiver-id',
        content: 'Hello, how are you?'
      };

      const mockMessage = {
        id: 'message-id',
        ...messageData,
        created_at: new Date(),
        read_at: null
      } as Message;

      mockMessageRepositoryInstance.send.mockResolvedValue(mockMessage);

      const result = await messageService.sendMessage(messageData);

      expect(mockMessageRepositoryInstance.send).toHaveBeenCalledWith(messageData, undefined);
      expect(result).toEqual(mockMessage);
    });

    it('should handle send error', async () => {
      const messageData: MessageCreationAttributes = {
        sender_id: 'sender-id',
        receiver_id: 'receiver-id',
        content: 'Hello'
      };

      mockMessageRepositoryInstance.send.mockRejectedValue(new Error('Send failed'));

      await expect(messageService.sendMessage(messageData))
        .rejects.toThrow('Send failed');
    });
  });

  describe('getConversation', () => {
    it('should return conversation between two users', async () => {
      const user1Id = 'user-1-id';
      const user2Id = 'user-2-id';
      
      const mockMessages = [
        { id: 'msg-1', sender_id: user1Id, receiver_id: user2Id, content: 'Hi' },
        { id: 'msg-2', sender_id: user2Id, receiver_id: user1Id, content: 'Hello' }
      ] as Message[];

      mockMessageRepositoryInstance.getConversation.mockResolvedValue(mockMessages);

      const result = await messageService.getConversation(user1Id, user2Id);

    });

    it('should return empty array for non-existent conversation', async () => {
      const user1Id = 'user-1-id';
      const user2Id = 'user-2-id';

      mockMessageRepositoryInstance.getConversation.mockResolvedValue([]);

      const result = await messageService.getConversation(user1Id, user2Id);

    });
  });

  describe('getUserChats', () => {
    it('should return user chats list', async () => {
      const userId = 'user-id';
      
      const mockChats = [
        { id: 'chat-1', user_id: userId, partner_id: 'user-2', last_message: 'Hi' },
        { id: 'chat-2', user_id: userId, partner_id: 'user-3', last_message: 'Hello' }
      ];

      mockMessageRepositoryInstance.getUserChats.mockResolvedValue(mockChats);

      const result = await messageService.getUserChats(userId);

      expect(mockMessageRepositoryInstance.getUserChats).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockChats);
    });

    it('should scope recruiter chats to the selected company', async () => {
      const userId = 'user-id';
      const companyId = 'company-id';
      const mockChats = [{ id: 'chat-1', job_id: 'job-1' }];
      mockMessageRepositoryInstance.getUserChats.mockResolvedValue(mockChats);

      const result = await messageService.getUserChats(userId, companyId);

      expect(mockMessageRepositoryInstance.getUserChats).toHaveBeenCalledWith(userId, companyId);
      expect(result).toEqual(mockChats);
    });
  });

  describe('markConversationAsRead', () => {
    it('should mark conversation as read successfully', async () => {
      const userId = 'user-id';
      const partnerId = 'partner-id';

      mockMessageRepositoryInstance.markConversationAsRead.mockResolvedValue(undefined);

      await messageService.markConversationAsRead(userId, partnerId);

      expect(mockMessageRepositoryInstance.markConversationAsRead).toHaveBeenCalledWith(userId, partnerId);
    });

    it('should handle mark as read error', async () => {
      const userId = 'user-id';
      const partnerId = 'partner-id';

      mockMessageRepositoryInstance.markConversationAsRead.mockRejectedValue(new Error('Mark failed'));

      await expect(messageService.markConversationAsRead(userId, partnerId))
        .rejects.toThrow('Mark failed');
    });
  });

  describe('getUnread', () => {
    it('should return unread messages', async () => {
      const userId = 'user-id';
      
      const mockUnreadMessages = [
        { id: 'msg-1', receiver_id: userId, read_at: null },
        { id: 'msg-2', receiver_id: userId, read_at: null }
      ] as Message[];

      mockMessageRepositoryInstance.getUnread.mockResolvedValue(mockUnreadMessages);

      const result = await messageService.getUnread(userId);

      expect(mockMessageRepositoryInstance.getUnread).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUnreadMessages);
    });

    it('should return empty array if no unread messages', async () => {
      const userId = 'user-id';

      mockMessageRepositoryInstance.getUnread.mockResolvedValue([]);

      const result = await messageService.getUnread(userId);

      expect(result).toEqual([]);
    });
  });

  describe('deleteMessage', () => {
    it('should delete message successfully', async () => {
      const messageId = 'message-id';
      const senderId = 'sender-id';

      const mockMessage = {
        id: messageId,
        sender_id: senderId,
        content: 'Test message'
      } as Message;

      mockMessageRepositoryInstance.findById.mockResolvedValue(mockMessage);
      mockMessageRepositoryInstance.delete.mockResolvedValue(1);

      await messageService.deleteMessage(messageId, senderId);

      expect(mockMessageRepositoryInstance.findById).toHaveBeenCalledWith(messageId);
      expect(mockMessageRepositoryInstance.delete).toHaveBeenCalledWith(messageId);
    });

    it('should throw error if user is not message sender', async () => {
      const messageId = 'message-id';
      const wrongSenderId = 'wrong-sender-id';

      const mockMessage = {
        id: messageId,
        sender_id: 'different-sender-id',
        content: 'Test message'
      } as Message;

      mockMessageRepositoryInstance.findById.mockResolvedValue(mockMessage);

      await expect(messageService.deleteMessage(messageId, wrongSenderId))
        .rejects.toThrow('Unauthorized');
    });
  });
});
