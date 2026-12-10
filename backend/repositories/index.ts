// Экспорт всех репозиториев
export { BaseRepository } from './BaseRepository';
export { CompanyRepository } from './CompanyRepository';
export { UserRepository } from './UserRepository';
export { JobRepository } from './JobRepository';
export { ApplicationRepository } from './ApplicationRepository';
export { ResumeRepository } from './ResumeRepository';
export { InterviewRepository } from './InterviewRepository';
export { MessageRepository } from './MessageRepository';
export { FavoriteRepository } from './FavoriteRepository';


import companyRepository from './CompanyRepository';
import userRepository from './UserRepository';
import jobRepository from './JobRepository';
import applicationRepository from './ApplicationRepository';
import resumeRepository from './ResumeRepository';
import interviewRepository from './InterviewRepository';
import messageRepository from './MessageRepository';
import favoriteRepository from './FavoriteRepository';

export default {
  companyRepository,
  userRepository,
  jobRepository,
  applicationRepository,
  resumeRepository,
  interviewRepository,
  messageRepository,
  favoriteRepository
};
