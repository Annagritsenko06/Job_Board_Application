import { Search, Plus, Edit, Eye, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 8;

interface Job {
  id: string;
  title: string;
  company: string | { id: string; name: string };
  location: string;
  status: string;
  applications_count: number;
  salary_min?: number;
  salary_max?: number;
  expires_at?: string;
}

export function RecruiterJobsPage() {
  const { refreshKey, selectedCompanyId } = useCompany();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSendToReview = async (jobId: string) => {
    setSubmitting(jobId);
    try {
      await api.post(`/jobs/${jobId}/review`);
      setJobs(jobs.map(j => j.id === jobId ? { ...j, status: 'review' } : j));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(null);
    }
  };

  useEffect(() => {
    const url = selectedCompanyId 
      ? `/jobs/recruiter/my?company_id=${selectedCompanyId}` 
      : '/jobs/recruiter/my';
    api.get<Job[]>(url)
      .then(setJobs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey, selectedCompanyId]);

  const handleDeleteClick = (jobId: string) => {
    setJobToDelete(jobId);
    setShowDeleteModal(true);
  };

 
  const handleDelete = async () => {
  if (!jobToDelete) return;
  setDeleting(true);
  try {
    await api.delete(`/jobs/${jobToDelete}`);
    
    setJobs(jobs.map(job => 
      job.id === jobToDelete 
        ? { ...job, status: 'closed' } 
        : job
    ));
    
    setShowDeleteModal(false);
    setJobToDelete(null);
  } catch (e: any) {
    setError(e.message);
  } finally {
    setDeleting(false);
  }
};

  const filteredJobs = jobs.filter(
    (job) => {
      const companyName = typeof job.company === 'string' ? job.company : (job.company as any)?.name ?? '';
      return (job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        companyName.toLowerCase().includes(searchQuery.toLowerCase())) &&
        job.status !== 'draft';
    }
  );

  const totalPages = Math.ceil(filteredJobs.length / PAGE_SIZE);
  const pagedJobs = filteredJobs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const stats = {
    total: jobs.filter(j => j.status !== 'draft').length,
    active: jobs.filter((j) => j.status === 'published').length,
    review: jobs.filter((j) => j.status === 'review').length,
    closed: jobs.filter((j) => j.status === 'closed').length,
    totalApplications: jobs.reduce((sum, j) => sum + (j.applications_count || 0), 0)
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'published': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Активна</span>;
      case 'review':    return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">На пересмотре</span>;
      case 'closed':    return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">Закрыта</span>;
      default:          return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">{status}</span>;
    }
  };

  const formatSalary = (job: Job) => {
    if (job.salary_min && job.salary_max) return `${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()} BYN`;
    if (job.salary_min) return `от ${job.salary_min.toLocaleString()} BYN`;
    if (job.salary_max) return `до ${job.salary_max.toLocaleString()} BYN`;
    return '—';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Мои вакансии</h1>
            <p className="text-gray-600">Управление вакансиями и откликами</p>
          </div>
          <Link
            to="/recruiter/jobs/create"
            className="mt-4 sm:mt-0 flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Создать вакансию</span>
          </Link>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Всего вакансий</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Eye className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Активные</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">На пересмотре</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.review}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Закрытые</p>
                <p className="text-2xl font-bold text-gray-600">{stats.closed}</p>
              </div>
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <XCircle className="w-6 h-6 text-gray-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Откликов</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Поиск по вакансиям..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка вакансий...</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Вакансия</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Локация</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Зарплата</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Срок</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Отклики</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {pagedJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-gray-900">{job.title}</div>
                            <div className="text-sm text-gray-500">{typeof job.company === 'string' ? job.company : (job.company as any)?.name ?? ''}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{job.location}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{formatSalary(job)}</td>
                        <td className="px-6 py-4">{statusBadge(job.status)}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {job.expires_at ? new Date(job.expires_at).toLocaleDateString('ru-RU') : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <Link to={`/recruiter/jobs/${job.id}/applications`} className="text-orange-600 hover:text-orange-700 font-medium">
                            {job.applications_count}
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <Link to={`/jobs/${job.id}`} className="p-2 text-gray-600 hover:text-blue-600 transition-colors" title="Просмотр">
                              <Eye className="w-4 h-4" />
                            </Link>
                            <Link to={`/recruiter/jobs/${job.id}/edit`} className="p-2 text-gray-600 hover:text-orange-600 transition-colors" title="Редактировать">
                              <Edit className="w-4 h-4" />
                            </Link>
                            {job.status === 'published' && (
                              <button 
                                onClick={() => handleSendToReview(job.id)} 
                                disabled={submitting === job.id}
                                className="p-2 text-gray-600 hover:text-yellow-600 transition-colors disabled:opacity-50" 
                                title="Отправить на пересмотр"
                              >
                                <Clock className="w-4 h-4" />
                              </button>
                            )}
                            <button onClick={() => handleDeleteClick(job.id)} className="p-2 text-gray-600 hover:text-red-600 transition-colors" title="Закрыть вакансию">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredJobs.length === 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Вакансии не найдены</h3>
                <p className="text-gray-600">Попробуйте изменить параметры поиска</p>
              </div>
            )}
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          </>
        )}
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Закрыть вакансию?</h3>
            <p className="text-gray-600 mb-6">Вакансия будет закрыта (статус изменится на "closed"). Она перестанет отображаться в каталоге, но останется в вашем списке вакансий и в истории откликов пользователей.</p>
            <div className="flex space-x-3">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50">
                {deleting ? 'Закрытие...' : 'Закрыть'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

