import { ArrowLeft, MessageSquare, Users, CheckCircle, XCircle, User, ClipboardList, Mail, Phone } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDate } from '../../lib/formatDate';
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

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
}

interface Application {
  id: string;
  candidate_id: string;
  candidate: Candidate;
  job_id?: string;
  job?: { id: string; title: string; company?: string | { id: string; name: string } };
  status: string;
  applied_at: string;
}

interface Job {
  id: string;
  title: string;
  company_id?: string;
  company?: string | { id: string; name: string };
  location?: string;
}

interface InterviewDecision {
  candidate_id: string;
  job_id?: string | null;
  employer_decision?: string | null;
  job?: { id: string; title: string } | null;
  application?: { job?: { id: string; title: string } | null } | null;
}

export function RecruiterApplicationsPage() {
  const { jobId } = useParams();
  const { refreshKey, selectedCompanyId } = useCompany();
  const { socket } = useRealtime();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviewDecisions, setInterviewDecisions] = useState<InterviewDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [interviewType, setInterviewType] = useState<'technical' | 'employer'>('technical');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('');
  const [interviewDuration, setInterviewDuration] = useState(60);
  const [interviewLocation, setInterviewLocation] = useState('');
  const [submittingInterview, setSubmittingInterview] = useState(false);

  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageTarget, setMessageTarget] = useState<Application | null>(null);
  const [message, setMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!jobId) {
        const companyParam = selectedCompanyId ? `?company_id=${selectedCompanyId}` : '';
        const [appsData, decisions] = await Promise.all([
          api.get<Application[]>(`/applications/recruiter/my${companyParam}`),
          api.get<InterviewDecision[]>(`/interviews/recruiter/my${companyParam}`)
        ]);
        setApplications(appsData);
        setInterviewDecisions(decisions);
        return;
      }

      const [jobData, appsData] = await Promise.all([
        api.get<Job>(`/jobs/${jobId}`),
        api.get<Application[]>(`/applications/job/${jobId}`)
      ]);
      const companyId = selectedCompanyId || jobData.company_id;
      const companyParam = companyId ? `?company_id=${companyId}` : '';
      const decisions = await api.get<InterviewDecision[]>(`/interviews/recruiter/my${companyParam}`);
      setJob(jobData);
      setApplications(appsData);
      setInterviewDecisions(decisions);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [jobId, selectedCompanyId]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications, refreshKey]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: { subject?: string }) => {
      if (message.subject === 'Отказ работодателя после собеседования') {
        void loadApplications();
      }
    };

    socket.on('message:new', handleNewMessage);
    const handleInterviewUpdate = () => { void loadApplications(); };
    socket.on('interview:updated', handleInterviewUpdate);
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('interview:updated', handleInterviewUpdate);
    };
  }, [socket, loadApplications]);

  const handleScheduleInterview = (application: Application, type: 'technical' | 'employer') => {
    setError(null);
    setSelectedApplication(application);
    setInterviewType(type);
    setShowInterviewModal(true);
  };

  const handleConfirmInterview = async () => {
    if (!selectedApplication || !interviewDate || !interviewTime) return;
    setSubmittingInterview(true);
    try {
      const [year, month, day] = interviewDate.split('-').map(Number);
      const [hours, minutes] = interviewTime.split(':').map(Number);
      const scheduledDate = new Date(year, month - 1, day, hours, minutes);
      if (!Number.isFinite(scheduledDate.getTime())) {
        setError('Укажите корректные дату и время собеседования');
        return;
      }
      if (scheduledDate.getTime() <= Date.now()) {
        setError('Нельзя назначить собеседование на прошедшее время');
        return;
      }
      if (!isInterviewWithinWorkingHours(scheduledDate, interviewDuration)) {
        setError('Собеседования можно назначать с 06:00 до 22:00');
        return;
      }
      const scheduled_at = scheduledDate.toISOString();
      await api.post('/interviews', {
        application_id: selectedApplication.id,
        candidate_id: selectedApplication.candidate.id,
        type: interviewType,
        scheduled_at,
        timezone_offset_minutes: scheduledDate.getTimezoneOffset(),
        duration_minutes: interviewDuration,
        location: interviewLocation
      });
      setApplications(applications.map((app) =>
        app.id === selectedApplication.id
          ? { ...app, status: interviewType === 'technical' ? 'tech_interview_scheduled' : 'employer_interview_scheduled' }
          : app
      ));
      setShowInterviewModal(false);
      setInterviewDate('');
      setInterviewTime('');
      setInterviewLocation('');
      setSelectedApplication(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmittingInterview(false);
    }
  };

  
  const handleSendMessage = async () => {
    if (!messageTarget || !message) return;
    setSendingMessage(true);
    try {
      await api.post('/messages', {
        receiver_id: messageTarget.candidate.id,
        content: message,
        application_id: messageTarget.id,
        job_id: messageTarget.job_id || messageTarget.job?.id,
      });
      setShowMessageModal(false);
      setMessage('');
      setMessageTarget(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSendingMessage(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      new:                          { label: 'Новый',                          className: 'bg-blue-100 text-blue-800' },
      pending:                      { label: 'Ожидает',                        className: 'bg-blue-100 text-blue-800' },
      reviewing:                    { label: 'На рассмотрении',                className: 'bg-purple-100 text-purple-800' },
      reviewed:                     { label: 'Просмотрен',                     className: 'bg-purple-100 text-purple-800' },
      viewed:                       { label: 'Просмотрен',                     className: 'bg-purple-100 text-purple-800' },
      interview:                    { label: 'Собеседование',                  className: 'bg-yellow-100 text-yellow-800' },
      invited:                      { label: 'Приглашён',                      className: 'bg-green-100 text-green-800' },
      offer:                        { label: 'Оффер отправлен',                className: 'bg-emerald-100 text-emerald-800' },
      accepted:                     { label: 'Принят',                         className: 'bg-green-100 text-green-800' },
      tech_interview_scheduled:     { label: 'Тех. собеседование назначено',   className: 'bg-yellow-100 text-yellow-800' },
      employer_interview_scheduled: { label: 'Собеседование с работодателем',  className: 'bg-orange-100 text-orange-800' },
      rejected:                     { label: 'Отклонён',                       className: 'bg-red-100 text-red-800' },
    };
    const badge = badges[status] || { label: status.replace(/_/g, ' '), className: 'bg-gray-100 text-gray-800' };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
        {badge.label}
      </span>
    );
  };

  const rejectedCandidateIds = new Set(
    applications
      .filter((application) => application.status === 'rejected')
      .map((application) => application.candidate_id)
  );
  interviewDecisions
    .filter((interview) => {
      if (interview.employer_decision !== 'rejected') return false;
      if (!jobId) return true;
      return (interview.job_id || interview.job?.id || interview.application?.job?.id) === jobId;
    })
    .forEach((interview) => rejectedCandidateIds.add(interview.candidate_id));

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate('/recruiter/jobs')} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5" />
          <span>Назад к вакансиям</span>
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Отклики на вакансию</h1>
          {job && (
            <p className="text-gray-600">{job.title}{job.company ? ` • ${typeof job.company === 'string' ? job.company : job.company.name}` : ''}{job.location ? ` • ${job.location}` : ''}</p>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка откликов...</p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Всего откликов</p>
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Новых</p>
                <p className="text-2xl font-bold text-blue-600">{applications.filter((a) => a.status === 'pending' || a.status === 'new').length}</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Собеседования</p>
                <p className="text-2xl font-bold text-orange-600">{applications.filter((a) => a.status.includes('interview')).length}</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Отклонено</p>
                <p className="text-2xl font-bold text-red-600">{rejectedCandidateIds.size}</p>
              </div>
            </div>

            <div className="space-y-4">
              {applications.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((application) => (
                <div key={application.id} className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start space-x-4 mb-4 lg:mb-0 flex-1">
                      {application.candidate.avatar ? (
                        <img src={application.candidate.avatar} alt={application.candidate.name} className="w-16 h-16 rounded-full" />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white text-xl font-bold">
                          {application.candidate.name?.[0] ?? '?'}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{application.candidate.name}</h3>
                          {getStatusBadge(application.status)}
                        </div>
                        {application.job && (
                          <p className="flex items-center gap-2 text-sm font-medium text-orange-600 mb-1">
                            <ClipboardList aria-hidden="true" className="w-4 h-4" />
                            {application.job.title}
                          </p>
                        )}
                        <div className="space-y-1 text-sm text-gray-600 mb-3">
                          <p className="flex items-center gap-2">
                            <Mail aria-hidden="true" className="w-4 h-4" />
                            {application.candidate.email}
                          </p>
                          {application.candidate.phone && (
                            <p className="flex items-center gap-2">
                              <Phone aria-hidden="true" className="w-4 h-4" />
                              {application.candidate.phone}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">
                          Отклик от {formatDate(application.applied_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col space-y-2 min-w-[200px]">
                      <Link
                        to={`/recruiter/candidates/${application.candidate.id}`}
                        className="flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        <span>Профиль кандидата</span>
                      </Link>

                      <button
                        onClick={() => { setMessageTarget(application); setShowMessageModal(true); }}
                        className="flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Написать</span>
                      </button>

                                          </div>
                  </div>
                </div>
              ))}
            </div>

            {applications.length === 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <CheckCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет откликов</h3>
                <p className="text-gray-600">На эту вакансию пока нет откликов</p>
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

      {showInterviewModal && (
        <div
          className="fixed inset-0 flex items-start sm:items-center justify-center z-50 overflow-y-auto overscroll-contain pointer-events-none"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top))',
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          }}
        >
          <div
            className="bg-white rounded-lg p-6 max-w-md w-full my-auto shadow-xl border border-gray-200 overflow-y-auto pointer-events-auto"
            style={{
              maxHeight: 'calc(100dvh - max(1rem, env(safe-area-inset-top)) - max(1rem, env(safe-area-inset-bottom)))',
            }}
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Назначить {interviewType === 'technical' ? 'техническое собеседование' : 'собеседование с работодателем'}
            </h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Дата</label>
                <input type="date" min={getTodayLocalDate()} value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Время</label>
                <input type="time" value={interviewTime} onChange={(e) => setInterviewTime(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Длительность собеседования</label>
                <select value={interviewDuration} onChange={(e) => setInterviewDuration(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white">
                  <option value={30}>30 минут</option>
                  <option value={60}>1 час</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Собеседования доступны с 06:00 до 22:00.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Место проведения</label>
                <input type="text" placeholder="Офис / Zoom / Google Meet" value={interviewLocation} onChange={(e) => setInterviewLocation(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>
            {error && <p role="alert" className="text-sm text-red-700 mb-4">{error}</p>}
            <div className="flex space-x-3">
              <button onClick={() => { setShowInterviewModal(false); setInterviewDate(''); setInterviewTime(''); setInterviewLocation(''); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button onClick={handleConfirmInterview} disabled={submittingInterview}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-colors disabled:opacity-50">
                {submittingInterview ? 'Назначение...' : 'Назначить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMessageModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Написать кандидату</h3>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5}
              placeholder="Введите сообщение..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 mb-6" />
            <div className="flex space-x-3">
              <button onClick={() => { setShowMessageModal(false); setMessage(''); setMessageTarget(null); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button onClick={handleSendMessage} disabled={sendingMessage}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-colors disabled:opacity-50">
                {sendingMessage ? 'Отправка...' : 'Отправить'}
              </button>
            </div>
          </div>
        </div>
      )}

          </div>
  );
}
