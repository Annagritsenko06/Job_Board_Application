import { CheckCircle, TrendingUp, Briefcase, Users } from 'lucide-react';
import { Link } from 'react-router';
import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface EmployerStats {
  totalJobs: number;
  totalApplications: number;
  totalHired: number;
  byStatus?: Record<string, number>;
}

interface RecentJob {
  id: string;
  title: string;
  company?: string | { name: string };
  location?: string;
  salary_min?: number;
  salary_max?: number;
  applications_count?: number;
  status: string;
  created_at?: string;
}

const VISIBLE_JOB_STATUSES = new Set(['published', 'review', 'closed']);

export function EmployerDashboardPage() {
  const [stats, setStats] = useState<EmployerStats | null>(null);
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<EmployerStats>('/jobs/employer/stats').catch(() => null),
      api.get<RecentJob[]>('/jobs/employer/my').catch(() => []),
    ]).then(([statsData, jobs]) => {
      setStats(statsData);
      const visibleJobs = Array.isArray(jobs)
        ? jobs.filter(job => VISIBLE_JOB_STATUSES.has(job.status))
        : [];
      setRecentJobs(visibleJobs.slice(0, 10));
    }).catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const formatSalary = (job: RecentJob) => {
    if (job.salary_min && job.salary_max) return `${job.salary_min.toLocaleString()} – ${job.salary_max.toLocaleString()} BYN`;
    if (job.salary_min) return `от ${job.salary_min.toLocaleString()} BYN`;
    if (job.salary_max) return `до ${job.salary_max.toLocaleString()} BYN`;
    return '—';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Панель работодателя</h1>
          <p className="text-gray-600">Обзор статистики и вакансий компании</p>
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Всего вакансий', value: stats?.totalJobs ?? 0, color: 'blue', Icon: Briefcase },
            { label: 'Всего откликов', value: stats?.totalApplications ?? 0, color: 'purple', Icon: TrendingUp },
            { label: 'Нанято', value: stats?.totalHired ?? 0, color: 'green', Icon: CheckCircle },
            { label: 'Активные вакансии', value: stats?.byStatus?.published ?? 0, color: 'orange', Icon: Users },
          ].map(({ label, value, color, Icon }) => (
            <div key={label} className="bg-white rounded-lg p-6 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${color}-600`}>{value}</p>
                </div>
                <div className={`w-12 h-12 bg-${color}-100 rounded-lg flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 text-${color}-600`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Последние 10 активных вакансий
        </h2>
        <div className="space-y-4">
          {recentJobs.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет вакансий</h3>
              <p className="text-gray-600">В вашей компании еще не создано ни одной вакансии</p>
            </div>
          ) : recentJobs.map(job => (
            <div key={job.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{job.title}</h3>
                  <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-3">
                    {job.company && <span>{typeof job.company === 'string' ? job.company : job.company.name}</span>}
                    {job.location && <span>• {job.location}</span>}
                    <span className="font-medium text-gray-900">• {formatSalary(job)}</span>
                    {job.applications_count !== undefined && (
                      <span className="text-blue-600">• {job.applications_count} откликов</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className={`px-2 py-0.5 rounded-full ${
                      job.status === 'published' ? 'bg-green-100 text-green-800' :
                      job.status === 'closed' ? 'bg-gray-100 text-gray-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {job.status === 'published' ? 'Опубликована' :
                       job.status === 'review' ? 'На проверке' : 'Закрыта'}
                    </span>
                    {job.created_at && <span>• {new Date(job.created_at).toLocaleDateString('ru-RU')}</span>}
                  </div>
                </div>
                <div className="flex lg:flex-col gap-2 flex-shrink-0">
                  <Link to={`/jobs/${job.id}`} className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                    <span>Просмотр</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
