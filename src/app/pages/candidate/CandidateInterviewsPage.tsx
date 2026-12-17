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
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'upcoming' | 'completed' | 'rejected' | 'cancelled'>('all');
  const [currentPage, setCurrentPage] = useState(1);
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
  const cancelledInterviews = interviews.filter((i) => i.status === 'cancelled');

  const filteredInterviews = interviews
    .filter((interview) => {
      if (filterStatus === 'pending') return interview.status === 'pending' || interview.status === 'scheduled';
      if (filterStatus === 'upcoming') return interview.status === 'accepted';
      if (filterStatus === 'completed') return interview.status === 'completed';
      if (filterStatus === 'rejected') return interview.status === 'rejected';
      if (filterStatus === 'cancelled') return interview.status === 'cancelled';
      return true;
    })
    .sort((a, b) => new Date(a.date + 'T' + a.time).getTime() - new Date(b.date + 'T' + b.time).getTime());
  const pagedInterviews = filteredInterviews.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const interviewFilters = [
    { value: 'all', label: 'Все', count: interviews.length },
    { value: 'pending', label: 'Ожидают ответа', count: pendingInterviews.length },
    { value: 'upcoming', label: 'Предстоящие', count: acceptedInterviews.length },
    { value: 'completed', label: 'Завершённые', count: completedInterviews.length },
    { value: 'rejected', label: 'Отклонённые', count: rejectedInterviews.length },
    { value: 'cancelled', label: 'Отменённые', count: cancelledInterviews.length }
  ] as const;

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

        {interviews.length > 0 && (
          <>
            <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
              <div className="flex flex-wrap gap-2">
                {interviewFilters.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => {
                      setFilterStatus(filter.value);
                      setCurrentPage(1);
                    }}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      filterStatus === filter.value
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {filter.label} <span className="ml-1 opacity-75">{filter.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {pagedInterviews.length > 0 ? (
              <div className="space-y-4">
                {pagedInterviews.map((interview) => (
                  <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          {getInterviewTypeBadge(interview.type)}
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[interview.status]}`}>
                            {statusLabels[interview.status]}
                          </span>
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h2>
                        <p className="text-sm text-gray-600">{interview.company}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedInterview(interview);
                          setShowDetailsModal(true);
                        }}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Подробнее
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>{new Date(interview.date).toLocaleDateString('ru-RU')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span>{interview.time} · {interview.durationMinutes} мин.</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {interview.isOnline
                          ? <><Video className="w-4 h-4 text-gray-400" /><span>Онлайн</span></>
                          : <><MapPin className="w-4 h-4 text-gray-400" /><span className="truncate">{interview.location}</span></>}
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>Рекрутер: {interview.recruiterName}</span>
                      </div>
                    </div>

                    {interview.notes && (
                      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-900">{interview.notes}</p>
                      </div>
                    )}
                  </div>
                ))}
                <Pagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(filteredInterviews.length / PAGE_SIZE)}
                  onPageChange={setCurrentPage}
                />
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">В этой категории собеседований нет</h3>
                <p className="text-gray-600">Выберите другой фильтр, чтобы посмотреть собеседования</p>
              </div>
            )}
          </>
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
