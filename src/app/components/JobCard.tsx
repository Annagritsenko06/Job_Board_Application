import { Link, useNavigate } from 'react-router';
import { MapPin, Clock, Briefcase, Heart } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/app/lib/api';
import { useAuth } from '@/app/context/AuthContext';
import { formatRelativeDate } from '@/app/lib/formatDate';
import { formatExperience } from '@/app/lib/formatExperience';

export interface ApiJob {
  id: string;
  title: string;
  company: string | { id: string; name: string };
  location: string;
  salary_min: number | null;
  salary_max: number | null;
  employment_type: string;
  qualification: string | null;
  experience_years_min?: number | null;
  experience_years_max?: number | null;
  is_remote: boolean;
  status: string;
  expires_at: string | null;
  created_at: string;
  createdAt?: string;
}

interface JobCardProps {
  job: ApiJob;
  showActions?: boolean;
  initialFavorite?: boolean;
}

export function JobCard({ job, showActions = true, initialFavorite = false }: JobCardProps) {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const typeLabel = job.is_remote ? 'Удалённо' : 'Офис';
  const companyName = typeof job.company === 'string'
    ? job.company.trim()
    : job.company?.name?.trim() ?? '';
  const companyInitial = companyName
    ? companyName.charAt(0).toUpperCase()
    : job.title.trim().charAt(0).toUpperCase();

  const qualificationLabels: Record<string, string> = {
    'не требуется': 'Не требуется',
    'высокий уровень': 'Высокий уровень',
    'начальный': 'Начальный',
  };

  const formatSalary = () => {
    if (!job.salary_min && !job.salary_max) return 'Зарплата не указана';
    if (job.salary_min && job.salary_max)
      return `${job.salary_min.toLocaleString('ru-RU')} – ${job.salary_max.toLocaleString('ru-RU')} BYN`;
    if (job.salary_min) return `от ${job.salary_min.toLocaleString('ru-RU')} BYN`;
    return `до ${job.salary_max!.toLocaleString('ru-RU')} BYN`;
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) { navigate('/login'); return; }
    if (user?.role !== 'candidate') return;

    setFavoriteLoading(true);
    try {
      if (isFavorite) {
        await api.delete(`/favorites/jobs/${job.id}`);
        setIsFavorite(false);
      } else {
        await api.post(`/favorites/jobs/${job.id}`);
        setIsFavorite(true);
      }
    } catch {
  
    } finally {
      setFavoriteLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:border-orange-500 transition-all hover:shadow-md">
      <Link to={`/jobs/${job.id}`} className="block p-6">
        <div className="flex items-start space-x-4">
          {/* Company Avatar */}
          <div className="flex-shrink-0 w-16 h-16 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-xl">
            {companyInitial}
          </div>

          {/* Job Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-lg text-gray-900 hover:text-orange-600 truncate">
                    {job.title}
                  </h3>
                  {job.status === 'review' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      На пересмотре
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mb-2">{companyName}</p>
              </div>
              {showActions && user?.role === 'candidate' && (
                <button
                  onClick={handleFavorite}
                  disabled={favoriteLoading}
                  className={`flex-shrink-0 p-2 rounded-lg transition-colors ${
                    isFavorite
                      ? 'text-red-500 bg-red-50'
                      : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                  }`}
                  title={isFavorite ? 'Убрать из избранного' : 'В избранное'}
                >
                  <Heart className="w-5 h-5" fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
              <div className="flex items-center space-x-1">
                <MapPin className="w-4 h-4" />
                <span>{job.location}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Briefcase className="w-4 h-4" />
                <span>{typeLabel}</span>
              </div>
              {(job.experience_years_min != null || job.experience_years_max != null) && (
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>Опыт: {formatExperience(job.experience_years_min, job.experience_years_max)}</span>
                </div>
              )}
              {job.qualification && (
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>{job.qualification}</span>
                </div>
              )}
              {job.expires_at && (
                <div className="flex items-center space-x-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>До {new Date(job.expires_at).toLocaleDateString('ru-RU')}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-900">{formatSalary()}</span>
              <span className="text-sm text-gray-500">{formatRelativeDate(job.created_at ?? job.createdAt)}</span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

