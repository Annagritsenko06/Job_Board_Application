import { useState, useEffect } from 'react';
import { Calendar, Clock, RefreshCw, Trash2, Eye, CheckCircle } from 'lucide-react';
import { Link } from 'react-router';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';
import { formatDate } from '../../lib/formatDate';

interface ReviewJob {
  id: string;
  title: string;
  company?: string | { id: string; name: string };
  location?: string;
  salary_min?: number;
  salary_max?: number;
  description?: string;
  expires_at?: string;
  created_at?: string;
  applications_count?: number;
}

export function ReviewJobsPage() {
  const { refreshKey, selectedCompanyId } = useCompany();
  const [jobs, setJobs] = useState<ReviewJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<ReviewJob | null>(null);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [renewExpiresAt, setRenewExpiresAt] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const url = selectedCompanyId 
      ? `/jobs/review/my?company_id=${selectedCompanyId}` 
      : '/jobs/review/my';
    api.get<ReviewJob[]>(url)
      .then((data) => setJobs(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey, selectedCompanyId]);

  const formatSalary = (job: ReviewJob) => {
    if (job.salary_min && job.salary_max) return `${job.salary_min.toLocaleString()} – ${job.salary_max.toLocaleString()} BYN`;
    if (job.salary_min) return `от ${job.salary_min.toLocaleString()} BYN`;
    if (job.salary_max) return `до ${job.salary_max.toLocaleString()} BYN`;
    return '—';
  };

  const handleRenew = async () => {
    if (!selectedJob || !renewExpiresAt) return;
    
    setActionLoading(true);
    try {
      await api.post(`/jobs/${selectedJob.id}/renew`, { expires_at: renewExpiresAt });
      setJobs(jobs.filter(j => j.id !== selectedJob.id));
      setShowRenewModal(false);
      setSelectedJob(null);
      setRenewExpiresAt('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedJob) return;
    
    setActionLoading(true);
    try {
      await api.delete(`/jobs/${selectedJob.id}`);
      setJobs(jobs.filter(j => j.id !== selectedJob.id));
      setShowDeleteModal(false);
      setSelectedJob(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const isExpired = (expiresAt?: string) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Вакансии на пересмотре</h1>
          <p className="text-gray-600">Обновите или удалите вакансии с истекшим сроком</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        {jobs.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет вакансий на пересмотре</h3>
            <p className="text-gray-600">Все вакансии актуальны</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map(job => (
              <div key={job.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                        isExpired(job.expires_at) 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {isExpired(job.expires_at) ? 'Срок истёк' : 'На пересмотре'}
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-3">
                      {job.company && <span>{typeof job.company === 'string' ? job.company : job.company.name}</span>}
                      {job.location && <span>• {job.location}</span>}
                      <span className="font-medium text-gray-900">• {formatSalary(job)}</span>
                      {job.applications_count !== undefined && (
                        <span className="text-blue-600">• {job.applications_count} откликов</span>
                      )}
                    </div>

                    {job.description && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{job.description}</p>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      {job.expires_at && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>Истекает: {formatDate(job.expires_at)}</span>
                          {isExpired(job.expires_at) && (
                            <span className="text-red-600 font-medium"> (просрочено)</span>
                          )}
                        </div>
                      )}
                      {job.created_at && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>Создана: {formatDate(job.created_at)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex lg:flex-col gap-2 flex-shrink-0">
                    <Link to={`/jobs/${job.id}`} className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                      <Eye className="w-4 h-4" />
                      <span>Просмотр</span>
                    </Link>
                    <button 
                      onClick={() => { setSelectedJob(job); setShowRenewModal(true); }}
                      className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Обновить</span>
                    </button>
                    <button 
                      onClick={() => { setSelectedJob(job); setShowDeleteModal(true); }}
                      className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Удалить</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showRenewModal && selectedJob && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Обновить вакансию</h3>
            <p className="text-gray-700 font-medium mb-2">{selectedJob.title}</p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Новый срок истечения
              </label>
              <input
                type="date"
                value={renewExpiresAt}
                onChange={(e) => setRenewExpiresAt(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Рекомендуется устанавливать срок не более 90 дней
              </p>
            </div>

            <div className="flex space-x-3">
              <button 
                onClick={() => { setShowRenewModal(false); setSelectedJob(null); setRenewExpiresAt(''); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Отмена
              </button>
              <button 
                onClick={handleRenew}
                disabled={actionLoading || !renewExpiresAt}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {actionLoading ? 'Обновление...' : 'Обновить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && selectedJob && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Удалить вакансию</h3>
            <p className="text-gray-700 font-medium mb-2">{selectedJob.title}</p>
            <p className="text-gray-600 mb-6">
              Вакансия будет полностью удалена. Это действие нельзя отменить.
            </p>

            <div className="flex space-x-3">
              <button 
                onClick={() => { setShowDeleteModal(false); setSelectedJob(null); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Отмена
              </button>
              <button 
                onClick={handleDelete}
                disabled={actionLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}