import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { CompanyDetailPage } from './pages/CompanyDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { RecruiterProfilePage } from './pages/recruiter/RecruiterProfilePage';
import { RecruiterJobsPage } from './pages/recruiter/RecruiterJobsPage';
import { RecruiterApplicationsPage } from './pages/recruiter/RecruiterApplicationsPage';
import { RecruiterFavoritesPage } from './pages/recruiter/RecruiterFavoritesPage';
import { RecruiterInterviewsPage } from './pages/recruiter/RecruiterInterviewsPage';
import { RecruiterMessagesPage } from './pages/recruiter/RecruiterMessagesPage';
import { CreateJobPage } from './pages/recruiter/CreateJobPage';
import { EditJobPage } from './pages/recruiter/EditJobPage';
import { CandidateViewPage } from './pages/recruiter/CandidateViewPage';
import { RecruiterDirectoryPage } from './pages/recruiter/RecruiterDirectoryPage';
import { ReviewJobsPage } from './pages/recruiter/ReviewJobsPage';
import { RecruiterCompaniesPage } from './pages/recruiter/RecruiterCompaniesPage';

import { EmployerProfilePage } from './pages/employer/EmployerProfilePage';
import { EmployerDashboardPage } from './pages/employer/EmployerDashboardPage';
import { EmployerStatsPage } from './pages/employer/EmployerStatsPage';
import { EmployerCandidatesPage } from './pages/employer/EmployerCandidatesPage';
import { EmployerMessagesPage } from './pages/employer/EmployerMessagesPage';

import { CandidateProfilePage } from './pages/candidate/CandidateProfilePage';
import { CandidateApplicationsPage } from './pages/candidate/CandidateApplicationsPage';
import { CandidateFavoritesPage } from './pages/candidate/CandidateFavoritesPage';
import { CandidateResumePage } from './pages/candidate/CandidateResumePage';
import { CandidateInterviewsPage } from './pages/candidate/CandidateInterviewsPage';
import { CandidateMessagesPage } from './pages/candidate/CandidateMessagesPage';

import { AdminProfilePage } from './pages/admin/AdminProfilePage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminStatsPage } from './pages/admin/AdminStatsPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminRegisterUserPage } from './pages/admin/AdminRegisterUserPage';
import { AdminCompaniesPage } from './pages/admin/AdminCompaniesPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: 'jobs', Component: HomePage },
      { path: 'jobs/:id', Component: JobDetailPage },
      { path: 'companies/:id', Component: CompanyDetailPage },
      
      { path: 'login', Component: LoginPage },
      { path: 'register', Component: RegisterPage },
      { path: 'auth/callback', Component: AuthCallbackPage },
      
      { path: 'recruiter/profile', Component: RecruiterProfilePage },
      { path: 'recruiter/jobs', Component: RecruiterJobsPage },
      { path: 'recruiter/jobs/create', Component: CreateJobPage },
      { path: 'recruiter/jobs/:id/edit', Component: EditJobPage },
      { path: 'recruiter/jobs/:jobId/applications', Component: RecruiterApplicationsPage },
      { path: 'recruiter/applications', Component: RecruiterApplicationsPage },
      { path: 'recruiter/favorites', Component: RecruiterFavoritesPage },
      { path: 'recruiter/interviews', Component: RecruiterInterviewsPage },
      { path: 'recruiter/interviews/create', Component: RecruiterInterviewsPage },
      { path: 'recruiter/messages', Component: RecruiterMessagesPage },
      { path: 'recruiter/candidates/:candidateId', Component: CandidateViewPage },
      { path: 'recruiter/directory', Component: RecruiterDirectoryPage },
      { path: 'recruiter/review-jobs', Component: ReviewJobsPage },
      { path: 'recruiter/companies', Component: RecruiterCompaniesPage },

     
      { path: 'employer/profile', Component: EmployerProfilePage },
      { path: 'employer/dashboard', Component: EmployerDashboardPage },
      { path: 'employer/stats', Component: EmployerStatsPage },
      { path: 'employer/candidates', Component: EmployerCandidatesPage },
      { path: 'employer/messages', Component: EmployerMessagesPage },
      
      { path: 'candidate/profile', Component: CandidateProfilePage },
      { path: 'candidate/resumes', Component: CandidateResumePage },
      { path: 'candidate/applications', Component: CandidateApplicationsPage },
      { path: 'candidate/favorites', Component: CandidateFavoritesPage },
      { path: 'candidate/interviews', Component: CandidateInterviewsPage },
      { path: 'candidate/messages', Component: CandidateMessagesPage },
      
      { path: 'admin/profile', Component: AdminProfilePage },
      { path: 'admin/users', Component: AdminUsersPage },
      { path: 'admin/stats', Component: AdminStatsPage },
      { path: 'admin/analytics', Component: AdminAnalyticsPage },
      { path: 'admin/register-user', Component: AdminRegisterUserPage },
      { path: 'admin/companies', Component: AdminCompaniesPage },
      
      { path: '*', Component: NotFoundPage }
    ]
  }
]);