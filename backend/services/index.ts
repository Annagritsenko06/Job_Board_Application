// Экспорт всех сервисов
export { AuthService } from './AuthService';
export { JobService } from './JobService';
export { ApplicationService } from './ApplicationService';
export { MessageService } from './MessageService';

import authService from './AuthService';
import jobService from './JobService';
import applicationService from './ApplicationService';
import messageService from './MessageService';

export default {
  authService,
  jobService,
  applicationService,
  messageService
};
