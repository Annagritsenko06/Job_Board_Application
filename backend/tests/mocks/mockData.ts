import { UserAttributes, JobAttributes } from '../../models';

export const mockUsers: Partial<UserAttributes>[] = [
  {
    id: 'user-1',
    email: 'candidate@example.com',
    name: 'John Doe',
    role: 'candidate',
    is_active: true,
    phone: '+375291234567',
    avatar: 'https://example.com/avatar1.jpg'
  },
  {
    id: 'user-2',
    email: 'recruiter@example.com',
    name: 'Jane Smith',
    role: 'recruiter',
    is_active: true,
    phone: '+375297654321',
    avatar: 'https://example.com/avatar2.jpg'
  },
  {
    id: 'user-3',
    email: 'employer@example.com',
    name: 'Company HR',
    role: 'employer',
    is_active: true,
    phone: '+375291112233',
    avatar: 'https://example.com/avatar3.jpg'
  },
  {
    id: 'user-4',
    email: 'admin@example.com',
    name: 'Admin User',
    role: 'admin',
    is_active: true,
    phone: '+375294455667',
    avatar: 'https://example.com/avatar4.jpg'
  }
];

export const mockJobs: Partial<JobAttributes>[] = [
  {
    id: 'job-1',
    title: 'Frontend Developer',
    company_id: 'company-1',
    location: 'Минск',
    salary_min: 1000,
    salary_max: 2000,
    employment_type: 'full-time',
    description: 'We are looking for a skilled Frontend Developer...',
    requirements: '3+ years of experience with React and TypeScript',
    responsibilities: 'Develop user interfaces and maintain code quality',
    skills: ['React', 'TypeScript', 'CSS', 'JavaScript'],
    recruiter_id: 'user-2',
    status: 'published',
    is_remote: false,
    views_count: 150,
    applications_count: 25
  },
  {
    id: 'job-2',
    title: 'Backend Developer',
    company_id: 'company-1',
    location: 'Минск',
    salary_min: 1200,
    salary_max: 2500,
    employment_type: 'full-time',
    description: 'We are looking for an experienced Backend Developer...',
    requirements: '5+ years of experience with Node.js and PostgreSQL',
    responsibilities: 'Develop and maintain server-side applications',
    skills: ['Node.js', 'PostgreSQL', 'Express', 'TypeScript'],
    recruiter_id: 'user-2',
    status: 'published',
    is_remote: true,
    views_count: 200,
    applications_count: 30
  },
  {
    id: 'job-3',
    title: 'Confectioner',
    company_id: 'company-2',
    location: 'Гродно',
    salary_min: 800,
    salary_max: 2000,
    employment_type: 'full-time',
    description: 'We are looking for a talented Confectioner...',
    requirements: 'Experience in pastry making and cake decoration',
    responsibilities: 'Create various desserts and pastries',
    skills: ['Baking Skills', 'Pastry Making', 'Cake Decoration', 'Food Safety'],
    recruiter_id: 'user-2',
    status: 'published',
    is_remote: false,
    views_count: 80,
    applications_count: 12,
    social_package: '• Официальное трудоустройство по ТК РБ\n• Полный социальный пакет\n• Бесплатное питание\n• Профессиональное обучение'
  },
  {
    id: 'job-4',
    title: 'Makeup Artist',
    company_id: 'company-3',
    location: 'Брест',
    salary_min: 700,
    salary_max: 1800,
    employment_type: 'part-time',
    description: 'Professional Makeup Artist needed...',
    requirements: 'Certification in makeup artistry',
    responsibilities: 'Provide makeup services to clients',
    skills: ['Makeup Application', 'Beauty Techniques', 'Color Theory', 'Customer Service'],
    recruiter_id: 'user-2',
    status: 'published',
    is_remote: false,
    views_count: 65,
    applications_count: 8,
    social_package: '• Официальное трудоустройство\n• ДМС после испытательного срока\n• Профессиональная косметика'
  }
];

export const mockCompanies = [
  {
    id: 'company-1',
    name: 'Tech Solutions Inc',
    description: 'Leading technology company',
    website: 'https://techsolutions.com',
    logo_url: 'https://example.com/logo1.png',
    industry: 'Technology',
    size: '100-500'
  },
  {
    id: 'company-2',
    name: 'Sweet Dreams Bakery',
    description: 'Premium bakery and confectionery',
    website: 'https://sweetdreams.com',
    logo_url: 'https://example.com/logo2.png',
    industry: 'Food & Beverage',
    size: '10-50'
  },
  {
    id: 'company-3',
    name: 'Beauty Studio Pro',
    description: 'Professional beauty services',
    website: 'https://beautystudio.com',
    logo_url: 'https://example.com/logo3.png',
    industry: 'Beauty & Wellness',
    size: '5-20'
  }
];

export const mockApplications = [
  {
    id: 'app-1',
    job_id: 'job-1',
    candidate_id: 'user-1',
    resume_id: 'resume-1',
    cover_letter: 'I am very interested in this Frontend Developer position...',
    status: 'pending' as const,
    recruiter_notes: null,
    applied_at: new Date('2024-01-15T10:00:00Z')
  },
  {
    id: 'app-2',
    job_id: 'job-2',
    candidate_id: 'user-1',
    resume_id: 'resume-1',
    cover_letter: 'I have extensive experience with Node.js...',
    status: 'reviewing' as const,
    recruiter_notes: 'Good candidate, schedule interview',
    applied_at: new Date('2024-01-10T14:30:00Z')
  }
];

export const mockResumes = [
  {
    id: 'resume-1',
    user_id: 'user-1',
    title: 'Frontend Developer Resume',
    experience: '5 years of experience in web development',
    education: 'Bachelor\'s degree in Computer Science',
    skills: ['React', 'TypeScript', 'CSS', 'JavaScript', 'Node.js'],
    is_active: true,
    created_at: new Date('2024-01-01T00:00:00Z')
  }
];

export const createMockUser = (overrides: Partial<UserAttributes> = {}): UserAttributes => ({
  id: `user-${Date.now()}`,
  email: `test${Date.now()}@example.com`,
  password_hash: 'hashedpassword',
  name: 'Test User',
  role: 'candidate',
  is_active: true,
  ...overrides
});

export const createMockJob = (overrides: Partial<JobAttributes> = {}): JobAttributes => ({
  id: `job-${Date.now()}`,
  title: 'Test Job',
  company_id: 'company-1',
  location: 'Минск',
  salary_min: 1000,
  salary_max: 2000,
  employment_type: 'full-time',
  description: 'Test job description',
  requirements: 'Test requirements',
  responsibilities: 'Test responsibilities',
  skills: ['Test Skill'],
  recruiter_id: 'user-2',
  status: 'published',
  is_remote: false,
  views_count: 0,
  applications_count: 0,
  ...overrides
});
