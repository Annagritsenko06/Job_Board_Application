import { Router } from 'express';
import authController, { avatarUpload } from './controllers/AuthController';
import jobController from './controllers/JobController';
import applicationController from './controllers/ApplicationController';
import interviewController from './controllers/InterviewController';
import favoriteController from './controllers/FavoriteController';
import resumeController, { resumeUpload } from './controllers/ResumeController';
import messageController from './controllers/MessageController';
import adminController, { logoUpload } from './controllers/AdminController';
import companyController from './controllers/CompanyController';
import aiController from './controllers/AIController';
import { authenticate, authorize } from './middleware/authMiddleware';

const router = Router();

router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', authenticate, authController.getCurrentUser);
router.put('/auth/profile', authenticate, authController.updateProfile);
router.delete('/auth/account', authenticate, authController.deleteAccount);
router.post('/auth/avatar', authenticate, (req, res, next) => {
  avatarUpload.single('avatar')(req, res, (err) => {
    if (err) { res.status(400).json({ success: false, error: err.message }); return; }
    next();
  });
}, authController.uploadAvatar);
router.get('/auth/google', (req, res, next) => authController.googleAuth(req, res, next));
router.get('/auth/google/callback', ...authController.googleCallback);
router.get('/users/:id', authenticate, authController.getUserById);
router.get('/user/companies', authenticate, authController.getUserCompanies);
router.post('/user/switch-company', authenticate, authController.switchCompany);
router.get('/user/:userId/companies', authenticate, authorize('admin'), authController.getUserCompaniesById);


router.get('/jobs', jobController.getJobs);
router.get('/jobs/recruiter/my', authenticate, authorize('recruiter'), jobController.getMyJobs);
router.get('/jobs/recruiter/my/published', authenticate, authorize('recruiter'), jobController.getMyPublishedJobs);
router.get('/jobs/review/my', authenticate, authorize('recruiter'), jobController.getMyReviewJobs);
router.get('/jobs/employer/my', authenticate, authorize('employer'), jobController.getMyJobs);
router.get('/jobs/employer/stats', authenticate, authorize('employer'), jobController.getStats);
router.get('/jobs/admin/SystemStats', authenticate, authorize('admin'), jobController.getSystemStats);
router.get('/jobs/:id', jobController.getJobById);
router.post('/jobs', authenticate, authorize('recruiter'), jobController.createJob);
router.put('/jobs/:id', authenticate, authorize('recruiter'), jobController.updateJob);
router.post('/jobs/ai-draft', authenticate, authorize('recruiter'), aiController.generateJobContent);
router.delete('/jobs/:id', authenticate, authorize('recruiter'), jobController.deleteJob);
router.post('/jobs/:id/review', authenticate, authorize('recruiter'), jobController.sendToReview);
router.post('/jobs/:id/renew', authenticate, authorize('recruiter'), jobController.renewJob);
router.post('/jobs/check-expired', authenticate, authorize('admin'), jobController.checkExpiredJobs);


router.post('/applications', authenticate, authorize('candidate'), applicationController.createApplication);
router.get('/applications/candidate/my', authenticate, authorize('candidate'), applicationController.getMy);
router.get('/applications/recruiter/my', authenticate, authorize('recruiter'), applicationController.getMyAsRecruiter);
router.get('/applications/job/:jobId', authenticate, authorize('recruiter', 'employer'), applicationController.getByJob);
router.get('/applications/job/:jobId/for-offer', authenticate, authorize('recruiter', 'employer'), applicationController.getByJobForOffer);
router.get('/applications/employer/stats', authenticate, authorize('employer'), applicationController.getEmployerStats);
router.put('/applications/:id/status', authenticate, authorize('recruiter', 'employer'), applicationController.updateStatus);
router.post('/applications/:id/offer', authenticate, authorize('recruiter', 'employer'), applicationController.sendOffer);
router.post('/applications/:id/accept-offer', authenticate, authorize('candidate'), applicationController.acceptOffer);
router.post('/applications/:id/decline-offer', authenticate, authorize('candidate'), applicationController.declineOffer);
router.post('/applications/:id/redirect', authenticate, authorize('recruiter'), applicationController.redirectCandidate);


router.post('/interviews', authenticate, authorize('recruiter'), interviewController.create);
router.get('/interviews/candidate/my', authenticate, authorize('candidate'), interviewController.getMyAsCandidate);
router.get('/interviews/recruiter/my', authenticate, authorize('recruiter'), interviewController.getMyAsRecruiter);
router.get('/interviews/employer/my', authenticate, authorize('employer'), interviewController.getMyAsEmployer);
router.put('/interviews/:id', authenticate, authorize('recruiter'), interviewController.update);
router.post('/interviews/:id/cancel', authenticate, authorize('recruiter', 'candidate'), interviewController.cancel);
router.post('/interviews/:id/complete', authenticate, authorize('recruiter'), interviewController.complete);
router.post('/interviews/:id/feedback', authenticate, authorize('recruiter'), interviewController.addFeedback);
router.post('/interviews/:id/offer', authenticate, authorize('employer'), applicationController.sendOffer);
router.post('/interviews/:id/employer-reject', authenticate, authorize('employer'), interviewController.employerReject);


router.get('/favorites/jobs', authenticate, authorize('candidate'), favoriteController.getFavoriteJobs);
router.post('/favorites/jobs/:jobId', authenticate, authorize('candidate'), favoriteController.addFavoriteJob);
router.delete('/favorites/jobs/:jobId', authenticate, authorize('candidate'), favoriteController.removeFavoriteJob);
router.get('/favorites/candidates', authenticate, authorize('recruiter'), favoriteController.getFavoriteCandidates);
router.post('/favorites/candidates/:candidateId', authenticate, authorize('recruiter'), favoriteController.addFavoriteCandidate);
router.delete('/favorites/candidates/:candidateId', authenticate, authorize('recruiter'), favoriteController.removeFavoriteCandidate);


router.get('/resumes/my', authenticate, authorize('candidate'), resumeController.getMy);
router.get('/resumes/public', authenticate, authorize('recruiter'), resumeController.getPublic);
router.get('/resumes/candidate/:candidateId', authenticate, authorize('recruiter', 'employer'), resumeController.getByCandidateId);
router.post('/resumes', authenticate, authorize('candidate'), resumeController.create);
router.put('/resumes/:id', authenticate, authorize('candidate'), resumeController.update);
router.delete('/resumes/:id', authenticate, authorize('candidate'), resumeController.delete);
router.post('/resumes/:id/upload', authenticate, authorize('candidate'), (req, res, next) => {
  resumeUpload.single('file')(req, res, (err) => {
    if (err) {
      res.status(400).json({ success: false, error: err.message });
      return;
    }
    next();
  });
}, resumeController.uploadFile);
router.get('/resumes/:id/download', resumeController.downloadFile);
router.get('/resumes/:id', authenticate, resumeController.getById);


router.get('/messages', authenticate, messageController.getChats);
router.post('/messages/cleanup', authenticate, messageController.cleanupMessages);
router.post('/messages', authenticate, messageController.sendMessage);
router.get('/messages/conversation/:chatId', authenticate, messageController.getConversation);
router.put('/messages/conversation/:chatId/read', authenticate, messageController.markConversationAsRead);
router.delete('/messages/conversation/:partnerId', authenticate, messageController.deleteConversation);
router.put('/messages/:id', authenticate, messageController.updateMessage);
router.delete('/messages/:id', authenticate, messageController.deleteMessage);
router.get('/messages/unread/count', authenticate, messageController.getUnreadCount);

router.get('/admin/users', authenticate, authorize('admin'), adminController.getUsers);
router.get('/recruiter/users', authenticate, authorize('recruiter'), adminController.getUsers);
router.post('/admin/users', authenticate, authorize('admin'), adminController.registerUser);
router.put('/admin/users/:id/activate', authenticate, authorize('admin'), adminController.activateUser);
router.put('/admin/users/:id/deactivate', authenticate, authorize('admin'), adminController.deactivateUser);
router.put('/admin/users/:id/companies', authenticate, authorize('admin'), adminController.updateUserCompanies);
router.get('/admin/stats', authenticate, authorize('admin'), adminController.getStats);

router.get('/companies', companyController.getAll);
router.get('/companies/:id', companyController.getById);

router.get(
  '/admin/companies/search',
  authenticate,
  authorize('admin'),
  adminController.searchCompanies
);
router.post(
  '/admin/companies/from-dadata',
  authenticate,
  authorize('admin'),
  adminController.createCompanyFromDadata
);

router.post('/admin/companies', authenticate, authorize('admin'), adminController.createCompany);
router.put('/admin/companies/:id', authenticate, authorize('admin'), adminController.updateCompany);
router.post('/admin/companies/ai-description', authenticate, authorize('admin'), aiController.generateCompanyDescription);
router.delete('/admin/companies/:id', authenticate, authorize('admin'), adminController.deleteCompany);
router.get('/admin/companies/:id/members', authenticate, authorize('admin'), adminController.getCompanyMembers);
router.post('/companies/upload-logo', authenticate, authorize('admin'), (req, res, next) => {
  logoUpload.single('logo')(req, res, (err) => {
    if (err) {
      res.status(400).json({ success: false, error: err.message });
      return;
    }
    next();
  });
}, adminController.uploadCompanyLogo);

export default router;
