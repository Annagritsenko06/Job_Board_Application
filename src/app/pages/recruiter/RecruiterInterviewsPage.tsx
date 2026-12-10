import { ArrowLeft, Calendar, Clock, Video, MapPin, User, Mail, Phone, CheckCircle, ChevronDown, Heart } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDate, formatTime } from '../../lib/formatDate';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 5;
const getTodayLocalDate = () => {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
};
const isInterviewWithinWorkingHours = (start: Date, durationMinutes: number) => {
  const startMinutes = start.getHours() * 60 + start.getMinutes();
  return startMinutes >= 6 * 60 && startMinutes + durationMinutes <= 22 * 60;
};

interface Interview {
  id: string;
  candidate_id?: string;
  application_id?: string;
  candidateName?: string;
  candidateEmail?: string;
  candidatePhone?: string;
  position?: string;
  type: 'technical' | 'employer';
  status: 'scheduled' | 'completed' | 'cancelled';
  employer_decision?: 'hired' | 'rejected' | null;
  scheduled_at: string;
  duration_minutes: number;
  location?: string;
  notes?: string;
  candidate?: { id: string; name: string; email: string; phone?: string };
    job?: { id: string; title: string }; 
}

interface ApplicationOption {
  id: string;
  candidate: { id: string; name: string; email: string };
  job?: { id: string; title: string; company_id?: string };
  status: string;
}

interface FavoriteCandidate {
  id: string;
  candidate_id: string;
  candidate: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    employment_status?: 'seeking' | 'employed' | 'not_seeking';
  };
}

interface Company {
  id: string;
  name: string;
  is_primary?: boolean;
}

interface JobOption {
  id: string;
  title: string;
  company_id?: string;
}

export function RecruiterInterviewsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isSchedulePage = location.pathname === '/recruiter/interviews/create';
  const { refreshKey, selectedCompanyId } = useCompany();
  const { socket } = useRealtime();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<ApplicationOption[]>([]);
  const [favoriteCandidates, setFavoriteCandidates] = useState<FavoriteCandidate[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'technical' | 'employer'>('technical');
  const [filterStatus, setFilterStatus] = useState<'all' | 'scheduled' | 'completed' | 'cancelled'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalCompanyId, setModalCompanyId] = useState<string>('');

  const [formData, setFormData] = useState({
    candidate_id: '',
    company_id: '',
    job_id: '',
    application_id: '',
    date: '',
    time: '',
    duration_minutes: 60,
    location: '',
    notes: ''
  });

  useEffect(() => {
    const companyParam = selectedCompanyId ? `?company_id=${selectedCompanyId}` : '';
    Promise.all([
      api.get<Interview[]>(`/interviews/recruiter/my${companyParam}`),
      api.get<ApplicationOption[]>(`/applications/recruiter/my${companyParam}`).catch(() => [] as ApplicationOption[]),
      api.get<FavoriteCandidate[]>('/favorites/candidates?seeking_only=true').catch(() => [] as FavoriteCandidate[]),
      api.get<Company[]>('/user/companies').catch(() => [] as Company[]),
      api.get<JobOption[]>(`/jobs/recruiter/my/published${companyParam}`).catch(() => [] as JobOption[]),
    ]).then(([interviewsData, appsData, favoritesData, companiesData, jobsData]) => {
      setInterviews(interviewsData);
      setApplications(Array.isArray(appsData) ? appsData : []);
      setFavoriteCandidates(Array.isArray(favoritesData) ? favoritesData : []);
      setCompanies(Array.isArray(companiesData) ? companiesData : []);
      setJobs(Array.isArray(jobsData) ? jobsData : []);
      
      if (companiesData && companiesData.length > 0) {
        const primaryCompany = companiesData.find(c => c.is_primary) || companiesData[0];
    
        setFormData(prev => ({ ...prev, company_id: primaryCompany.id }));
      }
    }).catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey, selectedCompanyId]);

  useEffect(() => {
    if (!socket) return;

    const handleInterviewUpdate = async () => {
      try {
        const companyParam = selectedCompanyId ? `?company_id=${selectedCompanyId}` : '';
        const updatedInterviews = await api.get<Interview[]>(`/interviews/recruiter/my${companyParam}`);
        setInterviews(updatedInterviews);
      } catch (e: any) {
        setError(e.message);
      }
    };

    socket.on('interview:updated', handleInterviewUpdate);
    return () => {
      socket.off('interview:updated', handleInterviewUpdate);
    };
  }, [socket, selectedCompanyId]);

  useEffect(() => {
    if (formData.job_id && selectedCompanyId) {
      const selectedJob = jobs.find(j => j.id === formData.job_id);
      if (selectedJob && selectedJob.company_id !== selectedCompanyId) {
   
        setFormData(prev => ({ ...prev, job_id: '' }));
        setError(`Выбранная вакансия не доступна в компании "${companies.find(c => c.id === selectedCompanyId)?.name}". Выберите другую вакансию.`);
      }
    }
  }, [selectedCompanyId, formData.job_id, jobs, companies]);

const allCandidates = useMemo(() => {
  const result: {
    id: string; 
    candidate_id: string;
    name: string;
    email: string;
    phone?: string;
    application_id?: string;
    job_id?: string;
    job_title?: string;
    source: 'application' | 'favorite';
  }[] = [];

  applications.forEach(app => {
    if (app.candidate) {
      result.push({
        id: `app_${app.id}`,
        candidate_id: app.candidate.id,
        name: app.candidate.name,
        email: app.candidate.email,
        application_id: app.id,
        job_id: app.job?.id,
        job_title: app.job?.title || 'Вакансия не указана',
        source: 'application'
      });
    }
  });

  favoriteCandidates.forEach(fav => {
    if (fav.candidate?.employment_status === 'seeking') {
      result.push({
        id: `fav_${fav.id}`,
        candidate_id: fav.candidate.id,
        name: fav.candidate.name,
        email: fav.candidate.email,
        phone: fav.candidate.phone,
        source: 'favorite'
      });
    }
  });

  return result;
}, [applications, favoriteCandidates]);


  const filteredJobs = useMemo(() => {
    if (!selectedCompanyId) return jobs;
    return jobs.filter(job => job.company_id === selectedCompanyId);
  }, [jobs, selectedCompanyId]);
  

 const handleScheduleInterview = async (e: React.FormEvent) => {
  e.preventDefault();
  setSubmitting(true);
  setError(null);
  try {
    if (!selectedCompanyId && companies.length > 0) {
      setError('Выберите компанию в шапке сайта');
      setSubmitting(false);
      return;
    }
    
    const selectedCandidate = allCandidates.find(c => c.candidate_id === formData.candidate_id);
    const selectedApplication = formData.application_id ? applications.find(app => app.id === formData.application_id) : undefined;
    const linkedApplicationJobId = selectedApplication?.job?.id;

    if (selectedCandidate?.source === 'favorite' && !formData.job_id) {
      setError('Для кандидатов из избранного необходимо выбрать вакансию');
      setSubmitting(false);
      return;
    }

    const [year, month, day] = formData.date.split('-').map(Number);
    const [hours, minutes] = formData.time.split(':').map(Number);
    const scheduledDate = new Date(year, month - 1, day, hours, minutes);
    if (
      !Number.isFinite(scheduledDate.getTime()) ||
      scheduledDate.getFullYear() !== year ||
      scheduledDate.getMonth() !== month - 1 ||
      scheduledDate.getDate() !== day ||
      scheduledDate.getHours() !== hours ||
      scheduledDate.getMinutes() !== minutes
    ) {
      setError('Укажите корректные дату и время собеседования');
      return;
    }
    if (scheduledDate.getTime() <= Date.now()) {
      setError('Нельзя назначить собеседование на прошедшее время');
      return;
    }
    if (scheduledDate.getDay() === 0 || scheduledDate.getDay() === 6) {
  setError('Собеседования нельзя назначать на выходные');
  return;
}
    if (!isInterviewWithinWorkingHours(scheduledDate, formData.duration_minutes)) {
      setError('Собеседования можно назначать с 06:00 до 22:00');
      return;
    }

    const scheduled_at = scheduledDate.toISOString();
    const applicationId = selectedApplication && (
      !formData.job_id || linkedApplicationJobId === formData.job_id
    ) ? selectedApplication.id : undefined;
    const created = await api.post<Interview>('/interviews', {
      candidate_id: formData.candidate_id,
      company_id: selectedCompanyId || undefined,
      job_id: formData.job_id || undefined,
      application_id: applicationId,
      type: selectedType,
      scheduled_at,
      timezone_offset_minutes: scheduledDate.getTimezoneOffset(),
      duration_minutes: formData.duration_minutes,
      location: formData.location,
      notes: formData.notes
    });

    const selectedJob = jobs.find(j => j.id === formData.job_id);
    
    const candidateInfo = allCandidates.find(c => c.candidate_id === formData.candidate_id);
    
    const enriched: Interview = {
      ...created,
      candidate: candidateInfo ? { 
        id: candidateInfo.candidate_id, 
        name: candidateInfo.name, 
        email: candidateInfo.email,
        phone: candidateInfo.phone 
      } : undefined,
      position: selectedJob?.title,
      candidateName: candidateInfo?.name,
      candidateEmail: candidateInfo?.email,
      candidatePhone: candidateInfo?.phone
    };

    setInterviews([enriched, ...interviews]);
    setFormData({ 
      candidate_id: '', 
      company_id: selectedCompanyId || '',
      job_id: '',
      application_id: '',
      date: '', 
      time: '', 
      duration_minutes: 60,
      location: '', 
      notes: '' 
    });
    navigate('/recruiter/interviews');
  } catch (e: any) {
    setError(e.message);
  } finally {
    setSubmitting(false);
  }
};
const getPositionName = (interview: Interview) => {
  // Приоритет: job.title > position
  if (interview.job?.title) return interview.job.title;
  if (interview.position) return interview.position;
  return '';
};

  const handleComplete = async (id: string) => {
    try {
      await api.post(`/interviews/${id}/complete`);
      setInterviews(interviews.map((i) => i.id === id ? { ...i, status: 'completed' } : i));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await api.post(`/interviews/${id}/cancel`);
      setInterviews(interviews.map((i) => i.id === id ? { ...i, status: 'cancelled' } : i));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const filteredInterviews = interviews.filter((i) =>
    filterStatus === 'all' || i.status === filterStatus
  );

  const stats = {
    scheduled: interviews.filter((i) => i.status === 'scheduled').length,
    completed: interviews.filter((i) => i.status === 'completed').length,
    technical: interviews.filter((i) => i.type === 'technical').length,
    employer: interviews.filter((i) => i.type === 'employer').length
  };

  const getCandidateName = (i: Interview) => i.candidate?.name ?? i.candidateName ?? '—';
  const getCandidateEmail = (i: Interview) => i.candidate?.email ?? i.candidateEmail ?? '—';
  const getCandidatePhone = (i: Interview) => i.candidate?.phone ?? i.candidatePhone;

  return (
    <div className="min-h-screen bg-gray-50">
      {!isSchedulePage && (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Собеседования</h1>
            <p className="text-gray-600">Назначение и управление собеседованиями</p>
          </div>
          <button
            onClick={() => {
              setError(null);
              navigate('/recruiter/interviews/create');
            }}
            className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all"
          >
            <Calendar className="w-5 h-5" />
            <span>Назначить собеседование</span>
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Запланировано</p><p className="text-2xl font-bold text-blue-600">{stats.scheduled}</p></div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Проведено</p><p className="text-2xl font-bold text-green-600">{stats.completed}</p></div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Технические</p><p className="text-2xl font-bold text-purple-600">{stats.technical}</p></div>
              <Video className="w-8 h-8 text-purple-600" />
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">С работодателем</p><p className="text-2xl font-bold text-orange-600">{stats.employer}</p></div>
              <User className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {(['all', 'scheduled', 'completed', 'cancelled'] as const).map((s) => (
              <button key={s} onClick={() => setFilterStatus(s)}
                className={`px-4 py-2 rounded-lg transition-colors ${filterStatus === s ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                {s === 'all' ? 'Все' : s === 'scheduled' ? 'Запланированные' : s === 'completed' ? 'Завершенные' : 'Отмененные'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка собеседований...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredInterviews.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((interview) => (
              <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{getCandidateName(interview)}</h3>
                      {interview.type === 'technical' ? (
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">Техническое</span>
                      ) : (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">С работодателем</span>
                      )}
                      {interview.status === 'scheduled' ? (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Запланировано</span>
                      ) : interview.status === 'completed' ? (
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Завершено</span>
                      ) : (
                        <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">Отменено</span>
                      )}
                      {interview.employer_decision === 'rejected' && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                          Кандидату отказано
                        </span>
                      )}
                    </div>
           {getPositionName(interview) && (
    <p className="text-sm text-gray-600 mb-3">{getPositionName(interview)}</p>
  )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>{formatDate(interview.scheduled_at)}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span>{formatTime(interview.scheduled_at)} · {interview.duration_minutes} мин.</span>
                      </div>
                      {interview.location && (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span>{interview.location}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span>{getCandidateEmail(interview)}</span>
                      </div>
                      {getCandidatePhone(interview) && (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span>{getCandidatePhone(interview)}</span>
                        </div>
                      )}
                    </div>

                    {interview.notes && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-700"><span className="font-medium">Заметки:</span> {interview.notes}</p>
                      </div>
                    )}
                  </div>

                  {interview.status === 'scheduled' && (
                    <div className="flex flex-col space-y-2 ml-4">
                      <button onClick={() => handleComplete(interview.id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm">
                        Отметить завершенным
                      </button>
                      <button onClick={() => handleCancel(interview.id)}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                        Отменить
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {filteredInterviews.length === 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет собеседований</h3>
                <p className="text-gray-600">Назначьте первое собеседование</p>
              </div>
            )}
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(filteredInterviews.length / PAGE_SIZE)}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
      )}
      {isSchedulePage && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <button
            type="button"
            onClick={() => navigate('/recruiter/interviews')}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Назад к собеседованиям</span>
          </button>
          <h1 className="mb-8 text-3xl font-bold text-gray-900">Назначить собеседование</h1>
          <div className="bg-white rounded-lg p-6 border border-gray-200">

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Тип собеседования</label>
              <div className="flex space-x-4">
                <button onClick={() => setSelectedType('technical')}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${selectedType === 'technical' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <Video className="w-6 h-6 mx-auto mb-2 text-purple-600" />
                  <p className="font-medium text-gray-900">Техническое</p>
                  <p className="text-xs text-gray-600">Проверка навыков</p>
                </button>
                <button onClick={() => setSelectedType('employer')}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${selectedType === 'employer' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <User className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                  <p className="font-medium text-gray-900">С работодателем</p>
                  <p className="text-xs text-gray-600">Финальное интервью</p>
                </button>
              </div>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Компания теперь выбирается в шапке */}
                {companies.length > 0 && selectedCompanyId && (
                  <div className="md:col-span-2">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-800">
                        <strong>Компания:</strong> {companies.find(c => c.id === selectedCompanyId)?.name}
                        {companies.find(c => c.id === selectedCompanyId)?.is_primary && ' (Основная)'}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        Чтобы сменить компанию, используйте переключатель в шапке сайта
                      </p>
                    </div>
                  </div>
                )}
                 
<div className="md:col-span-2">
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Выберите кандидата <span className="text-red-500">*</span>
  </label>
  <div className="relative">
    <select
      required
      value={formData.candidate_id}
      onChange={(e) => {
        const candidateId = e.target.value;
        const application = allCandidates.find(c => c.candidate_id === candidateId && c.source === 'application');
        const matchedApplication = application?.application_id ? applications.find(app => app.id === application.application_id) : undefined;

        setFormData({
          ...formData,
          candidate_id: candidateId,
          job_id: matchedApplication?.job?.id || '',
          application_id: application?.application_id || ''
        });
      }}
      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none bg-white"
    >
      <option value="">— Выберите кандидата —</option>
      
      {Array.from(new Map(allCandidates.map(c => [c.candidate_id, c])).values()).map(candidate => {
        const hasApplication = allCandidates.some(c => 
          c.candidate_id === candidate.candidate_id && c.source === 'application'
        );
        const isFavorite = allCandidates.some(c => 
          c.candidate_id === candidate.candidate_id && c.source === 'favorite'
        );
        
        let label = candidate.name;
        if (hasApplication) label += ' (есть отклик)';
        if (isFavorite && !hasApplication) label += ' (из избранного)';
        
        return (
          <option key={candidate.candidate_id} value={candidate.candidate_id}>
            {label}
          </option>
        );
      })}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
  </div>
</div>

<div className="md:col-span-2">
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Выберите вакансию
    {!formData.application_id && formData.candidate_id && ' (обязательно для кандидатов из избранного)'}
    {formData.application_id && ' (необязательно, можно изменить)'}
  </label>
  <div className="relative">
    <select
      value={formData.job_id}
      onChange={(e) => {
        const nextJobId = e.target.value;
        setFormData({
          ...formData,
          job_id: nextJobId
        });
      }}
      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none bg-white"
    >
      <option value="">— Выберите вакансию —</option>
      {filteredJobs.map(job => (
        <option key={job.id} value={job.id}>
          {job.title}
          {formData.application_id && allCandidates.find(c => c.job_id === job.id)?.job_title === job.title && ' (отклик кандидата)'}
        </option>
      ))}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
  </div>
  
  {formData.candidate_id && (
    <p className="text-xs text-gray-500 mt-1">
      {formData.application_id 
        ? ` Кандидат откликался на вакансию "${allCandidates.find(c => c.application_id === formData.application_id)?.job_title}". Можно выбрать другую вакансию; связь с откликом сохранится только для исходной вакансии.`
        : ' Для кандидата из избранного нужно выбрать вакансию'}
    </p>
  )}
</div>

            
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Дата</label>
                  <input type="date" required min={getTodayLocalDate()} value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Время</label>
                  <input type="time" required value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Длительность собеседования</label>
                  <select
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                  >
                    <option value={30}>30 минут</option>
                    <option value={60}>1 час</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Собеседования доступны с 06:00 до 22:00.</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Место проведения</label>
                  <input type="text" placeholder="Офис / Zoom / Google Meet" value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Заметки (опционально)</label>
                <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Что нужно проверить на собеседовании..." />
              </div>

              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

              <div className="flex space-x-3 pt-4">
                <button type="button" onClick={() => { 
                    setFormData({ 
                      candidate_id: '', 
                      company_id: selectedCompanyId || '', 
                      job_id: '',
                      application_id: '',
                      date: '', 
                      time: '', 
                      duration_minutes: 60,
                      location: '', 
                      notes: '' 
                    });
                    setError(null);
                    navigate('/recruiter/interviews');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                  Отмена
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50">
                  {submitting ? 'Назначение...' : 'Назначить собеседование'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
