import { ArrowLeft, Mail, Phone, FileText, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/formatDate';

interface CandidateProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: string;
}

interface Resume {
  id: string;
  title: string;
  summary?: string;
  skills?: string[];
  experience?: Array<{
    company: string;
    position: string;
    start_date: string;
    end_date?: string;
    description: string;
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    field: string;
    start_date: string;
    end_date?: string;
  }>;
  languages?: Array<{ language: string; level: string }>;
  is_public: boolean;
  file_url?: string;
  created_at: string;
}

export function CandidateViewPage() {
  const { candidateId } = useParams<{ candidateId: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!candidateId) return;
    Promise.all([
      api.get<CandidateProfile>(`/users/${candidateId}`),
      api.get<Resume[]>('/resumes/public').catch(() => [] as Resume[]),
    ]).then(([profileData, allResumes]) => {
      setProfile(profileData);
      // Фильтруем резюме по кандидату
      const candidateResumes = (allResumes as any[]).filter(
        (r) => r.candidate_id === candidateId
      );
      setResumes(candidateResumes);
    }).catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleDownload = (resume: Resume) => {
    if (!resume.file_url) return;
    window.open(`/api/resumes/${resume.id}/download`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Профиль не найден'}</p>
          <button onClick={() => navigate(-1)} className="text-orange-600 hover:underline">Назад</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>

        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-start space-x-6">
            <img
              src={profile.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=FF6B35&color=fff&size=96`}
              alt={profile.name}
              className="w-24 h-24 rounded-full object-cover flex-shrink-0"
            />
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-3">{profile.name}</h1>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span>{profile.email}</span>
                </div>
                {profile.phone && (
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{profile.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <FileText className="w-5 h-5 text-orange-500" />
            <span>Резюме</span>
          </h2>

          {resumes.length === 0 ? (
            <p className="text-gray-500 text-sm">Нет доступных резюме</p>
          ) : (
            <div className="space-y-4">
              {resumes.map((resume) => (
                <div key={resume.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{resume.title}</h3>
                      {resume.summary && <p className="text-sm text-gray-600 mb-2">{resume.summary}</p>}
                      {resume.skills && resume.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {resume.skills.map((skill) => (
                            <span key={skill} className="px-2 py-0.5 bg-orange-100 text-orange-800 rounded text-xs">{skill}</span>
                          ))}
                        </div>
                      )}
                      {!!resume.experience?.length && (
                        <section className="mb-3">
                          <h4 className="text-sm font-semibold text-gray-800 mb-1">Опыт работы</h4>
                          <div className="space-y-2">
                            {resume.experience.map((entry, index) => (
                              <div key={`${entry.company}-${index}`} className="text-sm text-gray-600">
                                <p className="font-medium text-gray-800">{entry.position} — {entry.company}</p>
                                <p>{entry.start_date} — {entry.end_date || 'по настоящее время'}</p>
                                {entry.description && <p>{entry.description}</p>}
                              </div>
                            ))}
                          </div>
                        </section>
                      )}
                      {!!resume.education?.length && (
                        <section className="mb-3">
                          <h4 className="text-sm font-semibold text-gray-800 mb-1">Образование</h4>
                          <div className="space-y-1">
                            {resume.education.map((entry, index) => (
                              <p key={`${entry.institution}-${index}`} className="text-sm text-gray-600">
                                {entry.degree}, {entry.field} — {entry.institution} ({entry.start_date}{entry.end_date ? ` — ${entry.end_date}` : ''})
                              </p>
                            ))}
                          </div>
                        </section>
                      )}
                      {!!resume.languages?.length && (
                        <p className="mb-3 text-sm text-gray-600">
                          <span className="font-semibold text-gray-800">Языки: </span>
                          {resume.languages.map((entry) => `${entry.language} — ${entry.level}`).join(', ')}
                        </p>
                      )}
                      {resume.created_at && (
                        <p className="text-xs text-gray-400">Добавлено {formatDate(resume.created_at)}</p>
                      )}
                    </div>
                    {resume.file_url && (
                      <button
                        onClick={() => handleDownload(resume)}
                        className="flex items-center space-x-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm flex-shrink-0"
                      >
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
    </div>
  );
}
