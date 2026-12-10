import { Calendar, Clock, MapPin, Video, CheckCircle, User, Code, Briefcase, Phone } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Badge } from '../../components/ui/badge';
import { api } from '../../lib/api';
import Pagination from '../../components/Pagination';
import { useRealtime } from '../../context/RealtimeContext';

const PAGE_SIZE = 5;

interface Interview {
  id: string;
  type: 'technical' | 'employer';
  jobTitle: string;
  company: string;
  recruiterName: string;
  date: string;
  time: string;
  durationMinutes: number;
  location: string;
  isOnline: boolean;
  meetingLink?: string;
  status: 'scheduled' | 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  notes?: string;
}

interface ApiInterview {
  id: string;
  type: string;
  status: string;
  employer_decision?: string | null;
  scheduled_at: string;
  duration_minutes?: number;
  location: string;
  notes?: string;
  application: { 
    job: { 
      title: string; 
      company?: string | { id: string; name: string };
    } 
  };
  interviewer: { name: string };
  job?: { 
    id: string; 
    title: string; 
  };
}

function mapApiInterview(raw: ApiInterview): Interview {
  const dt = new Date(raw.scheduled_at);
  const date = dt.toISOString().split('T')[0];
  const time = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const isOnline = !raw.location || raw.location.toLowerCase() === 'online' || raw.location.toLowerCase() === 'онлайн';
  
  let companyName = '';
  if (raw.application?.job?.company) {
    if (typeof raw.application.job.company === 'string') {
      companyName = raw.application.job.company;
    } else {
      companyName = raw.application.job.company.name || '';
    }
  }
  
  return {
    id: String(raw.id),
    type: (raw.type === 'employer' ? 'employer' : 'technical') as Interview['type'],
    jobTitle: raw.job?.title ?? raw.application?.job?.title ?? 'Без названия',
    company: companyName,
    recruiterName: raw.interviewer?.name ?? 'Не указан',
    date,
    time,
    durationMinutes: raw.duration_minutes ?? 60,
    location: raw.location ?? '',
    isOnline,
    status: raw.employer_decision === 'rejected'
      ? 'rejected'
      : (raw.status as Interview['status']) ?? 'pending',
    notes: raw.notes,
  };
}

function getInterviewTypeBadge(type: Interview['type']) {
  if (type === 'technical') {
    return (
      <Badge className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100">
        <Code className="w-3 h-3" />
        Техническое
      </Badge>
    );
  }
  if (type === 'employer') {
    return (
      <Badge className="bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100">
        <Briefcase className="w-3 h-3" />
        С работодателем
      </Badge>
    );
  }
  const fallbackLabels: Record<string, string> = { phone: 'Телефонное', video: 'Видео', onsite: 'Очное' };
  return (
    <Badge className="bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-100">
      <Phone className="w-3 h-3" />
      {fallbackLabels[type] ?? type}
    </Badge>
  );
}

export function CandidateInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [pendingPage, setPendingPage] = useState(1);
  const [acceptedPage, setAcceptedPage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const [rejectedPage, setRejectedPage] = useState(1);
  const { socket } = useRealtime();

  useEffect(() => {
    const loadInterviews = () => api.get<ApiInterview[]>('/interviews/candidate/my')
      .then((data) => setInterviews(data.map(mapApiInterview)))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    void loadInterviews();
    if (!socket) return;

    const handleInterviewUpdate = () => { void loadInterviews(); };
    socket.on('interview:updated', handleInterviewUpdate);
    return () => {
      socket.off('interview:updated', handleInterviewUpdate);
    };
  }, [socket]);

  
  const pendingInterviews = interviews.filter((i) => i.status === 'pending' || i.status === 'scheduled');
  const acceptedInterviews = interviews.filter((i) => i.status === 'accepted');
  const completedInterviews = interviews.filter((i) => i.status === 'completed');
  const rejectedInterviews = interviews.filter((i) => i.status === 'rejected');

  const statusLabels = { 
    pending: 'Ожидает ответа', 
    scheduled: 'Запланировано',
    accepted: 'Принято', 
    rejected: 'Отклонено', 
    completed: 'Завершено',
    cancelled: 'Отменено'
  };
  const statusColors = { 
    pending: 'bg-yellow-100 text-yellow-800', 
    scheduled: 'bg-blue-100 text-blue-800',
    accepted: 'bg-green-100 text-green-800', 
    rejected: 'bg-red-100 text-red-800', 
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-gray-100 text-gray-600'
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Приглашения на собеседования</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ожидают ответа</p>
                <p className="text-2xl font-bold text-orange-600">{pendingInterviews.length}</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Принятые</p>
                <p className="text-2xl font-bold text-green-600">{acceptedInterviews.length}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Завершенные</p>
                <p className="text-2xl font-bold text-gray-600">{completedInterviews.length}</p>
              </div>
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-gray-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Отказано</p>
                <p className="text-2xl font-bold text-red-600">{rejectedInterviews.length}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {pendingInterviews.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Требуют ответа</h2>
            <div className="grid grid-cols-1 gap-4">
              {pendingInterviews.slice((pendingPage - 1) * PAGE_SIZE, pendingPage * PAGE_SIZE).map((interview) => (
                <div key={interview.id} className="bg-white rounded-lg border border-orange-200 p-6 shadow-sm">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        {getInterviewTypeBadge(interview.type)}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[interview.status]}`}>
                          {statusLabels[interview.status]}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                      <p className="text-sm text-gray-600">{interview.company}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(interview.date).toLocaleDateString('ru-RU')}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{interview.time} · {interview.durationMinutes} мин.</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      {interview.isOnline ? (
                        <><Video className="w-4 h-4" /><span>Онлайн</span></>
                      ) : (
                        <><MapPin className="w-4 h-4" /><span className="truncate">{interview.location}</span></>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
                    <User className="w-4 h-4" />
                    <span>Рекрутер: {interview.recruiterName}</span>
                  </div>

                  {interview.notes && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-900">{interview.notes}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => { setSelectedInterview(interview); setShowDetailsModal(true); }} className="flex-1 sm:flex-initial px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                      Подробнее
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination currentPage={pendingPage} totalPages={Math.ceil(pendingInterviews.length / PAGE_SIZE)} onPageChange={setPendingPage} />
          </div>
        )}

        {acceptedInterviews.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Предстоящие</h2>
            <div className="grid grid-cols-1 gap-4">
              {acceptedInterviews.slice((acceptedPage - 1) * PAGE_SIZE, acceptedPage * PAGE_SIZE).map((interview) => (
                <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        {getInterviewTypeBadge(interview.type)}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[interview.status]}`}>
                          {statusLabels[interview.status]}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                      <p className="text-sm text-gray-600">{interview.company}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(interview.date).toLocaleDateString('ru-RU')}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{interview.time} · {interview.durationMinutes} мин.</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      {interview.isOnline ? (
                        <><Video className="w-4 h-4" /><span>Онлайн</span></>
                      ) : (
                        <><MapPin className="w-4 h-4" /><span className="truncate">{interview.location}</span></>
                      )}
                    </div>
                  </div>

                  {interview.meetingLink && (
                    <div className="mb-4">
                      <a href={interview.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
                        <Video className="w-4 h-4" />
                        <span>Присоединиться к встрече</span>
                      </a>
                    </div>
                  )}

                  {interview.notes && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-900">{interview.notes}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Pagination currentPage={acceptedPage} totalPages={Math.ceil(acceptedInterviews.length / PAGE_SIZE)} onPageChange={setAcceptedPage} />
          </div>
        )}

        {completedInterviews.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Завершенные</h2>
            <div className="grid grid-cols-1 gap-4">
              {completedInterviews.slice((completedPage - 1) * PAGE_SIZE, completedPage * PAGE_SIZE).map((interview) => (
                <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6 opacity-75">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        {getInterviewTypeBadge(interview.type)}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[interview.status]}`}>
                          {statusLabels[interview.status]}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                      <p className="text-sm text-gray-600">{interview.company}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(interview.date).toLocaleDateString('ru-RU')} в {interview.time} · {interview.durationMinutes} мин.
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Pagination currentPage={completedPage} totalPages={Math.ceil(completedInterviews.length / PAGE_SIZE)} onPageChange={setCompletedPage} />
          </div>
        )}

        {rejectedInterviews.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Отказано после собеседования</h2>
            <div className="grid grid-cols-1 gap-4">
              {rejectedInterviews.slice((rejectedPage - 1) * PAGE_SIZE, rejectedPage * PAGE_SIZE).map((interview) => (
                <div key={interview.id} className="bg-white rounded-lg border border-red-200 p-6">
                  <div className="flex items-center space-x-2 mb-2">
                    {getInterviewTypeBadge(interview.type)}
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors.rejected}`}>
                      {statusLabels.rejected}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                  <p className="text-sm text-gray-600">{interview.company}</p>
                  <p className="text-sm text-gray-500 mt-2">
                    {new Date(interview.date).toLocaleDateString('ru-RU')} в {interview.time}
                  </p>
                </div>
              ))}
            </div>
            <Pagination
              currentPage={rejectedPage}
              totalPages={Math.ceil(rejectedInterviews.length / PAGE_SIZE)}
              onPageChange={setRejectedPage}
            />
          </div>
        )}

        {interviews.length === 0 && !loading && (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Calendar className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              У вас пока нет собеседований
            </h3>
            <p className="text-gray-600">
              Когда рекрутер назначит вам собеседование, оно появится здесь
            </p>
          </div>
        )}
      </div>

      {showDetailsModal && selectedInterview && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Детали собеседования</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Тип собеседования</p>
                {getInterviewTypeBadge(selectedInterview.type)}
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Вакансия</p>
                <p className="font-semibold text-gray-900">{selectedInterview.jobTitle}</p>
                <p className="text-sm text-gray-600">{selectedInterview.company}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Рекрутер</p>
                <p className="font-medium text-gray-900">{selectedInterview.recruiterName}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Дата</p>
                  <p className="font-medium text-gray-900">
                    {new Date(selectedInterview.date).toLocaleDateString('ru-RU', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Время</p>
                  <p className="font-medium text-gray-900">{selectedInterview.time}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Место проведения</p>
                <p className="font-medium text-gray-900">{selectedInterview.isOnline ? 'Онлайн' : selectedInterview.location}</p>
                {selectedInterview.meetingLink && (
                  <a href={selectedInterview.meetingLink} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline break-all">
                    {selectedInterview.meetingLink}
                  </a>
                )}
              </div>
              {selectedInterview.notes && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Примечания</p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-900">{selectedInterview.notes}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex space-x-3 mt-6">
              <button onClick={() => setShowDetailsModal(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
