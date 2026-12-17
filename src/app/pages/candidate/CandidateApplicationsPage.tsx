import { Link } from 'react-router';
import { Calendar, Briefcase, MapPin } from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../../lib/api';
import Pagination from '../../components/Pagination';
import { useRealtime } from '../../context/RealtimeContext';

const PAGE_SIZE = 5;

interface ApplicationJob {
  title: string;
  company: string | { id: string; name: string };
  location?: string;
  city?: string;
  image?: string;
}

interface Application {
  id: string;
  job_id: string;
  status: string;
  applied_at: string;
  job: ApplicationJob;
}

interface ApplicationInterview {
  id: string;
  application_id?: string | null;
  type: string;
  status: string;
  scheduled_at: string;
}

export function CandidateApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<ApplicationInterview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { socket } = useRealtime();

  const loadApplications = useCallback(async () => {
    try {
      const [applicationData, interviewData] = await Promise.all([
        api.get<Application[]>('/applications/candidate/my'),
        api.get<ApplicationInterview[]>('/interviews/candidate/my')
      ]);
      setApplications(applicationData);
      setInterviews(interviewData);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    if (!socket) return;

    const handleInterviewUpdate = () => { void loadApplications(); };
    const handleApplicationMessage = (message: { application_id?: string }) => {
      if (message.application_id) void loadApplications();
    };

    socket.on('interview:updated', handleInterviewUpdate);
    socket.on('message:new', handleApplicationMessage);
    return () => {
      socket.off('interview:updated', handleInterviewUpdate);
      socket.off('message:new', handleApplicationMessage);
    };
  }, [socket, loadApplications]);

  const counters = useMemo(() => {
    const activeInterviews = interviews.filter((interview) => interview.status !== 'cancelled');
    const interviewApplicationIds = (type: string) => new Set(
      activeInterviews
        .filter((interview) => interview.type === type)
        .map((interview) => interview.application_id || interview.id)
    );
    const invitedApplicationIds = new Set([
      ...applications
        .filter((application) => ['interview', 'invited'].includes(application.status))
        .map((application) => application.id),
      ...activeInterviews.map((interview) => interview.application_id || interview.id)
    ]);

    return [
      { key: 'invited', label: 'Приглашён на интервью', count: invitedApplicationIds.size },
      { key: 'technical', label: 'Тех. собеседование', count: interviewApplicationIds('technical').size },
      { key: 'employer', label: 'Собеседование с работодателем', count: interviewApplicationIds('employer').size },
      {
        key: 'offer',
        label: 'Предложен оффер',
        count: applications.filter((application) =>
          ['offer', 'accepted'].includes(application.status)
        ).length
      }
    ];
  }, [applications, interviews]);

  const statusColors: Record<string, string> = {
    pending:                       'bg-blue-100 text-blue-800',
    interview:                    'bg-green-100 text-green-800',
    invited:                      'bg-green-100 text-green-800',
    offer:                        'bg-emerald-100 text-emerald-800',
    accepted:                     'bg-green-100 text-green-800',
    rejected:                     'bg-red-100 text-red-800',
    tech_interview_scheduled:     'bg-yellow-100 text-yellow-800',
    employer_interview_scheduled: 'bg-orange-100 text-orange-800',
  };

  const statusLabels: Record<string, string> = {
    pending:                      'Отклик отправлен',
    interview:                    'Приглашён на интервью',
    invited:                      'Приглашён на интервью',
    offer:                        'Предложен оффер',
    accepted:                     'Оффер принят',
    rejected:                     'Отклонён',
    tech_interview_scheduled:     'Тех. собеседование',
    employer_interview_scheduled: 'Собеседование с работодателем',
  };

  const getApplicationStatus = (application: Application) => {
    if (['offer', 'accepted', 'rejected'].includes(application.status)) return application.status;
    const relatedInterviews = interviews
      .filter((interview) => interview.application_id === application.id && interview.status !== 'cancelled')
      .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());
    const latestInterview = relatedInterviews[0];
    if (latestInterview?.type === 'technical') return 'tech_interview_scheduled';
    if (latestInterview?.type === 'employer') return 'employer_interview_scheduled';
    return application.status;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Мои отклики</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {counters.map(({ key, label, count }) => (
                <div key={key} className="bg-white rounded-lg border border-gray-200 p-4">
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className="text-2xl font-bold text-gray-900">{count}</p>
                </div>
              ))}
            </div>

            {applications.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                  <Briefcase className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  У вас пока нет откликов
                </h3>
                <p className="text-gray-600 mb-6">
                  Начните искать подходящие вакансии и откликайтесь на них
                </p>
                <Link
                  to="/jobs"
                  className="inline-flex px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all"
                >
                  Найти вакансии
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((application) => (
                  <div
                    key={application.id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-start space-x-4">
                          {application.job.image && (
                            <img
                              src={application.job.image}
                              alt={typeof application.job.company === 'string' ? application.job.company : application.job.company?.name ?? ''}
                              className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                            />
                          )}
                          <div className="flex-1">
                            <Link
                              to={`/jobs/${application.job_id}`}
                              className="text-lg font-semibold text-gray-900 hover:text-orange-600 mb-1 block"
                            >
                              {application.job.title}
                            </Link>
                            <p className="text-gray-600 mb-2">{typeof application.job.company === 'string' ? application.job.company : application.job.company?.name ?? ''}</p>

                            <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-3">
                              {(application.job.location || application.job.city) && (
                                <div className="flex items-center space-x-1">
                                  <MapPin className="w-4 h-4" />
                                  <span>{application.job.location || application.job.city}</span>
                                </div>
                              )}
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-4 h-4" />
                                <span>Отклик: {new Date(application.applied_at).toLocaleDateString('ru-RU')}</span>
                              </div>
                            </div>

                            {statusLabels[getApplicationStatus(application)] && (
                              <span
                                className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                                  statusColors[getApplicationStatus(application)] ?? 'bg-gray-100 text-gray-800'
                                }`}
                              >
                                {statusLabels[getApplicationStatus(application)]}
                              </span>
                            )}

                            {application.status === 'offer' && (
                              <div className="mt-3 flex space-x-3">
                                <button
                                  onClick={async () => {
                                    try {
                                      await api.post(`/applications/${application.id}/accept-offer`, {});
                                      setApplications(applications.map(app => 
                                        app.id === application.id ? { ...app, status: 'accepted' } : app
                                      ));
                                    } catch (e: any) {
                                      setError(e.message);
                                    }
                                  }}
                                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm"
                                >
                                  Принять предложение
                                </button>
                                <button
                                  onClick={async () => {
                                    try {
                                      await api.post(`/applications/${application.id}/decline-offer`, {});
                                      setApplications(applications.map(app =>
                                        app.id === application.id ? { ...app, status: 'rejected' } : app
                                      ));
                                    } catch (e: any) {
                                      setError(e.message);
                                    }
                                  }}
                                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                                >
                                   Отклонить
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <Link
                          to={`/jobs/${application.job_id}`}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          Подробнее
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(applications.length / PAGE_SIZE)}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
