import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { Interview } from '../models/Interview';
import { Message } from '../models/Message';
import { UserCompany } from '../models/UserCompany';
import { UserRepository } from '../repositories/UserRepository';
import { serialize } from '../utils/serialize';

interface SocketData {
  userId: string;
  companyIds: string[];
}

let io: Server | null = null;

const getCookie = (cookieHeader: string | undefined, name: string): string | null => {
  const cookie = cookieHeader
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  if (!cookie) return null;

  try {
    return decodeURIComponent(cookie.slice(name.length + 1));
  } catch {
    return null;
  }
};

export function initializeSocketServer(httpServer: HttpServer, allowedOrigins: string[]): Server {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  io.use(async (socket: Socket, next) => {
    try {
      const token = getCookie(socket.handshake.headers.cookie, 'token');
      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
      const decoded = jwt.verify(token, jwtSecret) as { userId: string };
      const user = await new UserRepository().findById(decoded.userId);

      if (!user || !user.is_active) {
        next(new Error('Authentication failed'));
        return;
      }

      const userCompanies = await UserCompany.findAll({
        where: { user_id: user.id },
        attributes: ['company_id']
      });
      const companyIds = new Set(userCompanies.map(({ company_id }) => company_id));
      if (user.company_id) companyIds.add(user.company_id);

      (socket.data as SocketData).userId = user.id;
      (socket.data as SocketData).companyIds = [...companyIds];
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const { userId, companyIds } = socket.data as SocketData;
    void socket.join([
      `user:${userId}`,
      ...companyIds.map((companyId) => `company:${companyId}`)
    ]);
  });

  return io;
}

export function emitNewMessage(message: Message): void {
  if (!io) return;

  const payload = serialize(message);
  io.to([`user:${message.sender_id}`, `user:${message.receiver_id}`])
    .emit('message:new', payload);
}

export function emitInterviewUpdated(interview: Interview): void {
  if (!io) return;

  const rooms = [
    `user:${interview.candidate_id}`,
    `user:${interview.interviewer_id}`,
    ...(interview.company_id ? [`company:${interview.company_id}`] : [])
  ];
  io.to([...new Set(rooms)]).emit('interview:updated', serialize(interview));
}
