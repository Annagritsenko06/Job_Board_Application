import { useState, useEffect, useRef } from 'react';
import { UserCheck, UserX, Mail, Phone, FileText, Briefcase, Download, X } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/formatDate';
import { useRealtime } from '../../context/RealtimeContext';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  position?: string;
  scheduled_at?: string;
}

interface InterviewItem {
  id: string;
  application_id: string;
  candidate_id: string;
  candidate?: Candidate;
  type: string;
  status: string;
  scheduled_at: string;
  application?: {
    id: string;
    candidate?: Candidate;
    job?: {
      id: string;
      title: string;
    };
  };
  job?: {
    id: string;
    title: string;
  };
}

interface Resume {
  id: string;
  title: string;
  summary?: string;
  skills?: string[];
  is_public: boolean;
  file_url?: string;
  created_at?: string;
  createdAt?: string;
}

export function EmployerCandidatesPage() {
  const { socket } = useRealtime();
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptedCount, setAcceptedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const statsRequestVersion = useRef(0);

  const [selectedInterview, setSelectedInterview] = useState<InterviewItem | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<'hire' | 'reject'>('hire');
  const [comment, setComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [resumeList, setResumeList] = useState<Resume[]>([]);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeCandidateName, setResumeCandidateName] = useState('');

  const refreshStats = async () => {
    const requestVersion = ++statsRequestVersion.current;
    try {
      const stats = await api.get<{ pending: number; hired: number; rejected: number; total: number }>(
        '/applications/employer/stats'
      );
      if (requestVersion !== statsRequestVersion.current) return;
      setAcceptedCount(stats.hired);
      setRejectedCount(stats.rejected);
      setPendingCount(stats.pending);
    } catch (e: any) {
      if (requestVersion === statsRequestVersion.current) setError(e.message);
    }
  };

  useEffect(() => {
    // Загружаем интервью с работодателем
    api.get<InterviewItem[]>('/interviews/employer/my')
      .then((data) => setInterviews(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    void refreshStats();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const refreshInterviews = async () => {
      try {
        const [updatedInterviews] = await Promise.all([
          api.get<InterviewItem[]>('/interviews/employer/my'),
          refreshStats()
        ]);
        setInterviews(updatedInterviews);
      } catch (e: any) {
        setError(e.message);
      }
    };

    socket.on('interview:updated', refreshInterviews);
    return () => {
      socket.off('interview:updated', refreshInterviews);
    };
  }, [socket]);

  const handleActionClick = (interview: InterviewItem, action: 'hire' | 'reject') => {
    setSelectedInterview(interview);
    setModalAction(action);
    setShowModal(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedInterview) return;
    setActionLoading(true);
    try {
      if (modalAction === 'hire') {
        await api.post(`/interviews/${selectedInterview.id}/offer`, {
          recruiter_notes: comment.trim() || 'Поздравляем! Мы готовы сделать вам предложение о работы.'
        });
      } else {
        await api.post(`/interviews/${selectedInterview.id}/employer-reject`, {
          notes: comment.trim()
        });
      }
      setInterviews(interviews.filter((i) => i.id !== selectedInterview.id));
      if (modalAction === 'hire') setAcceptedCount((c) => c + 1);
      else setRejectedCount((c) => c + 1);
      void refreshStats();
        
      setShowModal(false);
      setSelectedInterview(null);
      setComment('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const getCandidate = (item: InterviewItem): Candidate | null =>
    item.candidate ?? item.application?.candidate ?? null;

  const handleShowResume = async (item: InterviewItem) => {
    const candidate = getCandidate(item);
    const candidateId = candidate?.id ?? item.candidate_id;
    if (!candidateId) return;
    setResumeCandidateName(candidate?.name ?? 'Кандидат');
    setResumeLoading(true);
    setShowResumeModal(true);
    try {
      const resumes = await api.get<Resume[]>(`/resumes/candidate/${candidateId}`);
      setResumeList(resumes);
    } catch (e: any) {
      console.error('Error loading resumes:', e);
      setResumeList([]);
    } finally {
      setResumeLoading(false);
    }
  };

  const handleDownload = (resume: Resume) => {
    if (!resume.file_url) return;
    window.open(`/api/resumes/${resume.id}/download`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Кандидаты на найм</h1>
          <p className="text-gray-600">Принятие финального решения о найме кандидатов</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Ожидают решения</p><p className="text-2xl font-bold text-orange-600">{pendingCount}</p></div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center"><Briefcase className="w-6 h-6 text-orange-600" /></div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Приняты</p><p className="text-2xl font-bold text-green-600">{acceptedCount}</p></div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center"><UserCheck className="w-6 h-6 text-green-600" /></div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-600 mb-1">Отклонены</p><p className="text-2xl font-bold text-red-600">{rejectedCount}</p></div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center"><UserX className="w-6 h-6 text-red-600" /></div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка кандидатов...</p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {interviews.map((item) => {
                const candidate = getCandidate(item);
                return (
                  <div key={item.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
                    <div className="flex flex-col lg:flex-row gap-6">
                      <div className="flex-1">
                        <div className="flex items-start gap-4 mb-4">
                          {candidate?.avatar ? (
                            <img src={candidate.avatar} alt={candidate.name} className="w-16 h-16 rounded-full" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white text-xl font-bold">
                              {candidate?.name?.[0] ?? '?'}
                            </div>
                          )}
                          <div className="flex-1">
                            <h3 className="text-xl font-bold text-gray-900 mb-1">{candidate?.name ?? '—'}</h3>
                            {candidate?.position && <p className="text-gray-600 mb-2">{candidate.position}</p>}
                            <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                              {candidate?.email && (
                                <div className="flex items-center gap-1"><Mail className="w-4 h-4" /><span>{candidate.email}</span></div>
                              )}
                              {candidate?.phone && (
                                <div className="flex items-center gap-1"><Phone className="w-4 h-4" /><span>{candidate.phone}</span></div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Дата собеседования</p>
                            <p className="font-medium text-gray-900">
                                {new Date(item.scheduled_at).toLocaleDateString('ru-RU')}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Тип</p>
                            <p className="font-medium text-gray-900">
                              {item.type === 'employer' ? 'С работодателем' : 'Техническое'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Вакансия</p>
                            <p className="font-medium text-gray-900">
                              {item.job?.title || item.application?.job?.title || '—'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex lg:flex-col gap-2">
                        <button onClick={() => handleShowResume(item)}
                          className="flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                          <FileText className="w-4 h-4" />
                          <span>Резюме</span>
                        </button>
                        <button onClick={() => handleActionClick(item, 'hire')}
                          className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                          <UserCheck className="w-4 h-4" />
                          <span>Нанять</span>
                        </button>
                        <button onClick={() => handleActionClick(item, 'reject')}
                          className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                          <UserX className="w-4 h-4" />
                          <span>Отказать</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {interviews.length === 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserCheck className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет кандидатов</h3>
                <p className="text-gray-600">В данный момент нет кандидатов, ожидающих решения</p>
              </div>
            )}
          </>
        )}
      </div>

      {showResumeModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl border border-gray-200 pointer-events-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Резюме — {resumeCandidateName}</h3>
              <button onClick={() => setShowResumeModal(false)} className="p-1 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {resumeLoading ? (
              <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto" /></div>
            ) : resumeList.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">Нет доступных резюме</p>
            ) : (
              <div className="space-y-4">
                {resumeList.map(resume => (
                  <div key={resume.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-1">{resume.title}</h4>
                        {resume.summary && <p className="text-sm text-gray-600 mb-2">{resume.summary}</p>}
                        {resume.skills && resume.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {resume.skills.map(skill => (
                              <span key={skill} className="px-2 py-0.5 bg-orange-100 text-orange-800 rounded text-xs">{skill}</span>
                            ))}
                          </div>
                        )}
                        {(resume.created_at || resume.createdAt) && (
                          <p className="text-xs text-gray-400">Добавлено {formatDate(resume.created_at ?? resume.createdAt)}</p>
                        )}
                      </div>
                      {resume.file_url && (
                        <button onClick={() => handleDownload(resume)}
                          className="flex items-center space-x-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm flex-shrink-0">
                          <Download className="w-4 h-4" />
                          <span>Скачать</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && selectedInterview && (        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {modalAction === 'hire' ? 'Отправить оффер кандидату?' : 'Отказать кандидату?'}
            </h3>
            <div className="mb-4">
              <p className="text-gray-600 mb-1">
                <strong>{getCandidate(selectedInterview)?.name ?? '—'}</strong>
              </p>
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Комментарий {modalAction === 'reject' && '(обязательно)'}
              </label>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3}
                placeholder={modalAction === 'hire' ? 'Дополнительные заметки (необязательно)...' : 'Укажите причину отказа...'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
            <div className="flex space-x-3">
              <button onClick={() => { setShowModal(false); setComment(''); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button onClick={handleConfirmAction} disabled={actionLoading || (modalAction === 'reject' && !comment)}
                className={`flex-1 px-4 py-2 rounded-lg text-white transition-colors disabled:opacity-50 ${
                  modalAction === 'hire' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                }`}>
                {actionLoading ? 'Обработка...' : modalAction === 'hire' ? 'Отправить оффер' : 'Отказать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
