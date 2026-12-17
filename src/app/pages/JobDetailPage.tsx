import { useParams, useNavigate, Link } from 'react-router';
import { MapPin, Clock, Briefcase, Heart, ArrowLeft, Building, Clock as ClockIcon, Eye, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import { ApiError, api } from '../lib/api';
import { formatExperience } from '../lib/formatExperience';

interface JobDetail {
  id: string;
  title: string;
  company: string | { id: string; name: string };
  location: string;
  description: string;
  requirements: string;
  responsibilities: string;  
  benefits: string | null;     
  salary_min: number | null;
  salary_max: number | null;
  employment_type: string;
  qualification: string | null;
  experience_years_min?: number | null;
  experience_years_max?: number | null;
  social_package: string | null;
  is_remote: boolean;
  status: string;
  expires_at: string | null;
  created_at: string;
  skills: string | string[];       
  views_count: number;         
  applications_count: number;  
}

export function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const [applyStatus, setApplyStatus] = useState<'idle' | 'loading' | 'success' | 'duplicate' | 'error'>('idle');
  const [applyError, setApplyError] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [sendingToReview, setSendingToReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    window.scrollTo(0, 0); 
    setLoading(true);
    api
      .get<JobDetail>(`/jobs/${id}`)
      .then((data) => setJob(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    api
      .get<{ job_id: string }[]>('/favorites/jobs')
      .then((list) => {
        setIsFavorite(list.some((f) => String(f.job_id) === String(id)));
      })
      .catch(() => {});
  }, [isAuthenticated, id]);

  const handleApply = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user?.role !== 'candidate') return;

    setApplyError('');
    setApplyStatus('loading');
    try {
      await api.post('/applications', { job_id: id });
      setJob(prev => prev ? {
    ...prev,
    applications_count: prev.applications_count + 1
  } : null);
  
  api.get<JobDetail>(`/jobs/${id}`).then(setJob).catch(() => {});
      setApplyStatus('success');
      setShowApplyModal(true);
      setTimeout(() => setShowApplyModal(false), 2500);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 409) {
        setApplyStatus('duplicate');
      } else {
        setApplyStatus('error');
        setApplyError(err instanceof Error ? err.message : 'Не удалось отправить отклик. Попробуйте позже.');
      }
      setShowApplyModal(true);
      setTimeout(() => {
        setShowApplyModal(false);
        setApplyStatus('idle');
      }, 2500);
    }
  };

  const handleFavorite = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setFavoriteLoading(true);
    try {
      if (isFavorite) {
        await api.delete(`/favorites/jobs/${id}`);
        setIsFavorite(false);
      } else {
        await api.post(`/favorites/jobs/${id}`);
        setIsFavorite(true);
      }
    } catch {
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleSendToReview = async () => {
    if (!id) return;
    setSendingToReview(true);
    try {
      await api.post(`/jobs/${id}/review`);
      setJob(prev => prev ? { ...prev, status: 'review' } : null);
      console.log ('Вакансия отправлена на пересмотр');
    } catch (err: any) {
      console.log (err.message || 'Ошибка при отправке на пересмотр');
    } finally {
      setSendingToReview(false);
    }
  };
const getSkillsArray = (): string[] => {
  if (!job?.skills) return [];
  
  if (Array.isArray(job.skills) && job.skills[0] && typeof job.skills[0] === 'object') {
    return job.skills
      .map((skillObj: any) => Object.values(skillObj).join(''))
      .map((skill: string) => skill.trim())
      .filter((skill: string) => skill.length > 0);
  }
  
  if (typeof job.skills === 'string') {
    return job.skills.split(',').map(s => s.trim()).filter(Boolean);
  }
  
  if (Array.isArray(job.skills) && typeof job.skills[0] === 'string') {
    return job.skills.map(s => s.trim()).filter(Boolean);
  }
  
  return [];
};
  const formatSalary = () => {
    if (!job) return '';
    if (!job.salary_min && !job.salary_max) return 'Не указана';
    if (job.salary_min && job.salary_max)
      return `${job.salary_min.toLocaleString('ru-RU')} – ${job.salary_max.toLocaleString('ru-RU')} BYN`;
    if (job.salary_min) return `от ${job.salary_min.toLocaleString('ru-RU')} BYN`;
    return `до ${job.salary_max!.toLocaleString('ru-RU')} BYN`;
  };

  const employmentLabels: Record<string, string> = {
    'full-time': 'Полный день',
    'part-time': 'Частичная занятость',
    contract: 'Контракт',
    internship: 'Стажировка',
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Загрузка вакансии...</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {error ?? 'Вакансия не найдена'}
          </h2>
          <Link to="/" className="text-orange-600 hover:text-orange-700">
            Вернуться к списку вакансий
          </Link>
        </div>
      </div>
    );
  }

  const requirementsList = job.requirements
    ? job.requirements.split('\n').filter((requirement) => {
      const trimmedRequirement = requirement.trim();
      return trimmedRequirement && trimmedRequirement !== '• ...' && trimmedRequirement !== '...';
    })
    : [];

  const responsibilitiesList = job.responsibilities
    ? job.responsibilities.split('\n').filter(Boolean)
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
   
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Назад к вакансиям</span>
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
  
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-6">
          
          <div className="relative h-48 bg-gradient-to-r from-orange-400 to-red-500 flex items-center justify-center">
            <span className="text-white text-6xl font-bold opacity-30">
              {(typeof job.company === 'string' ? job.company : job.company?.name ?? '').charAt(0).toUpperCase()}
            </span>
          </div>

          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{job.title}</h1>
                <div className="flex items-center space-x-2 text-gray-600 mb-4">
                  <Building className="w-5 h-5" />
                  {typeof job.company === 'object' && job.company?.id ? (
                    <Link
                      to={`/companies/${job.company.id}`}
                      className="text-lg text-orange-600 hover:text-orange-700 hover:underline"
                    >
                      {job.company.name}
                    </Link>
                  ) : (
                    <span className="text-lg">{typeof job.company === 'string' ? job.company : job.company?.name ?? ''}</span>
                  )}
                </div>
               
              </div>
              <button
                onClick={handleFavorite}
                disabled={favoriteLoading}
                className={`p-3 rounded-lg transition-colors ${
                  isFavorite
                    ? 'text-red-500 bg-red-50'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                }`}
              >
                <Heart className="w-6 h-6" fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="flex flex-wrap gap-4 text-gray-600 mb-6">
              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5" />
                <span>{job.location}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Briefcase className="w-5 h-5" />
                <span>{job.is_remote ? 'Удалённая работа' : 'Офис'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>{employmentLabels[job.employment_type] ?? job.employment_type}</span>
              </div>
              {job.expires_at && (
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>До {new Date(job.expires_at).toLocaleDateString('ru-RU')}</span>
                </div>
              )}
              {job.created_at && (
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>Опубликовано: {new Date(job.created_at).toLocaleDateString('ru-RU')}</span>
                </div>
              )}
              {job.views_count > 0 && (
                <div className="flex items-center space-x-2">
                  <Eye className="w-5 h-5" />
                  <span>{job.views_count} просмотров</span>
                </div>
              )}
              {job.applications_count > 0 && (
                <div className="flex items-center space-x-2">
                  <Users className="w-5 h-5" />
                  <span>{job.applications_count} откликов</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Зарплата</p>
                <p className="text-2xl font-bold text-gray-900">{formatSalary()}</p>
              </div>
              {job.qualification && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Квалификация</p>
                  <p className="text-lg font-semibold text-gray-900">{job.qualification}</p>
                </div>
              )}
              {(job.experience_years_min != null || job.experience_years_max != null) && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Опыт работы</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatExperience(job.experience_years_min, job.experience_years_max)}
                  </p>
                </div>
              )}
            </div>

{getSkillsArray().length > 0 && (
  <div className="mb-6">
    <h3 className="text-sm font-medium text-gray-700 mb-2">Ключевые навыки</h3>
    <div className="flex flex-wrap gap-2">
      {getSkillsArray().map((skill: string, index: number) => (
        <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
          {skill}
        </span>
      ))}
    </div>
  </div>
)}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleApply}
                disabled={applyStatus === 'loading' || job.status === 'closed' || job.status === 'review'}
                className="flex-1 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {job.status === 'closed'
                  ? 'Вакансия закрыта'
                  : job.status === 'review'
                  ? 'На пересмотре'
                  : applyStatus === 'loading'
                  ? 'Отправка...'
                  : isAuthenticated
                  ? 'Откликнуться'
                  : 'Войти для отклика'}
              </button>
              <button
                onClick={handleFavorite}
                disabled={favoriteLoading}
                className="px-6 py-3 border-2 border-orange-500 text-orange-600 rounded-lg font-medium hover:bg-orange-50 transition-colors disabled:opacity-60"
              >
                {isFavorite ? 'В избранном' : 'В избранное'}
              </button>
              {user?.role === 'recruiter' && job.status === 'published' && (
                <button
                  onClick={handleSendToReview}
                  disabled={sendingToReview}
                  className="px-6 py-3 bg-yellow-600 text-white rounded-lg font-medium hover:bg-yellow-700 transition-colors disabled:opacity-60"
                >
                  <ClockIcon className="w-5 h-5 inline mr-2" />
                  {sendingToReview ? 'Отправка...' : 'На пересмотр'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          
          {job.description && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Описание вакансии</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{job.description}</p>
            </div>
          )}

          {responsibilitiesList.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Обязанности</h2>
              <ul className="space-y-2">
                {responsibilitiesList.map((item, index) => (
                  <li key={index} className="flex items-start space-x-3">
                    <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {requirementsList.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Требования</h2>
              <ul className="space-y-2">
                {requirementsList.map((req, index) => (
                  <li key={index} className="flex items-start space-x-3">
                    <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-700">{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.benefits && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Дополнительные преимущества</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{job.benefits}</p>
            </div>
          )}

          {job.social_package && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Социальный пакет</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{job.social_package}</p>
            </div>
          )}
        </div>
      </div>

      {showApplyModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-8 max-w-md w-full text-center shadow-xl border border-gray-200 pointer-events-auto">
            {applyStatus === 'success' && (
              <>
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Отклик отправлен!</h3>
                <p className="text-gray-600">Работодатель получит ваше резюме в ближайшее время</p>
              </>
            )}
            {applyStatus === 'duplicate' && (
              <>
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M12 3a9 9 0 100 18A9 9 0 0012 3z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Вы уже откликались</h3>
                <p className="text-gray-600">Ваш отклик на эту вакансию уже был отправлен ранее</p>
              </>
            )}
            {applyStatus === 'error' && (
              <>
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Ошибка</h3>
                <p className="text-gray-600">{applyError || 'Не удалось отправить отклик. Попробуйте позже.'}</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}