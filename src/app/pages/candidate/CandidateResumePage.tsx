import { FileText, Download, Upload, Trash2, Plus, X, Pencil } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/api';
import { translateErrorMessage, translateHttpError } from '../../lib/errorMessages';
import { formatDate } from '../../lib/formatDate';

interface Resume {
  id: string;
  title: string;
  summary?: string;
  skills: string[];
  is_primary: boolean;
  is_public: boolean;
  created_at: string;
  createdAt?: string;
  file_url?: string;
}

interface ResumeForm {
  title: string;
  summary: string;
  skills: string;
  is_public: boolean;
}

export function CandidateResumePage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [resumeToDelete, setResumeToDelete] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingResume, setEditingResume] = useState<Resume | null>(null);
  const [creating, setCreating] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetId = useRef<string | null>(null);
  const [form, setForm] = useState<ResumeForm>({
    title: '',
    summary: '',
    skills: '',
    is_public: true,
  });

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = () => {
    api.get<Resume[]>('/resumes/my')
      .then(setResumes)
      .catch((e) => setError(translateErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  const handleUploadClick = (resumeId: string) => {
    uploadTargetId.current = resumeId;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const resumeId = uploadTargetId.current;
    if (!file || !resumeId) return;
    e.target.value = '';

    setUploadingId(resumeId);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/resumes/${resumeId}/upload`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(translateHttpError(data.error, res.status));

      setResumes(prev =>
        prev.map(r => r.id === resumeId ? { ...r, file_url: data.data.file_url } : r)
      );
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setUploadingId(null);
      uploadTargetId.current = null;
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const skills = form.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const resume = await api.post<Resume>('/resumes', {
        title: form.title,
        summary: form.summary,
        skills,
        is_public: form.is_public,
        experience: [],
        education: [],
        languages: [],
      });

      setResumes(prev => [resume, ...prev]);
      setShowCreateModal(false);
      setForm({ title: '', summary: '', skills: '', is_public: true });
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteClick = (resumeId: string) => {
    setResumeToDelete(resumeId);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!resumeToDelete) return;
    try {
      await api.delete(`/resumes/${resumeToDelete}`);
      setResumes(resumes.filter((r) => r.id !== resumeToDelete));
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setShowDeleteModal(false);
      setResumeToDelete(null);
    }
  };

  const setAsPrimary = async (resumeId: string) => {
    try {
      await api.put(`/resumes/${resumeId}`, { is_primary: true });
      setResumes(resumes.map((r) => ({ ...r, is_primary: r.id === resumeId })));
    } catch (e: any) {
      setError(translateErrorMessage(e));
    }
  };

  const handleEditClick = (resume: Resume) => {
    setEditingResume(resume);
    setForm({
      title: resume.title,
      summary: resume.summary || '',
      skills: resume.skills.join(', '),
      is_public: resume.is_public,
    });
    setShowEditModal(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResume) return;
    setCreating(true);
    setError(null);
    try {
      const skills = form.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const updated = await api.put<Resume>(`/resumes/${editingResume.id}`, {
        title: form.title,
        summary: form.summary,
        skills,
        is_public: form.is_public,
      });

      setResumes(prev => prev.map(r => r.id === editingResume.id ? updated : r));
      setShowEditModal(false);
      setEditingResume(null);
      setForm({ title: '', summary: '', skills: '', is_public: true });
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Мои резюме</h1>
            <p className="text-gray-600">Управление вашими резюме для откликов</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Создать резюме</span>
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : resumes.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Мои резюме ({resumes.length})
            </h2>
            {resumes.map((resume) => (
              <div
                key={resume.id}
                className={`bg-white rounded-lg border-2 p-6 transition-all ${
                  resume.is_primary
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{resume.title}</h3>
                      {resume.is_primary && (
                        <span className="px-2 py-0.5 bg-orange-500 text-white text-xs rounded-full">
                          Основное
                        </span>
                      )}
                      {resume.is_public && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                          Публичное
                        </span>
                      )}
                    </div>

                    {resume.summary && (
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{resume.summary}</p>
                    )}

                    {resume.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {resume.skills.slice(0, 6).map(skill => (
                          <span key={skill} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">
                            {skill}
                          </span>
                        ))}
                        {resume.skills.length > 6 && (
                          <span className="px-2 py-0.5 text-gray-500 text-xs">
                            +{resume.skills.length - 6}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-gray-500 mb-3">
                      Создано {formatDate(resume.created_at ?? resume.createdAt)}
                    </p>

                    <div className="flex flex-wrap gap-3">
                      {resume.file_url && (
                        <a
                          href={`/api/resumes/${resume.id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-1 text-sm text-gray-700 hover:text-orange-600 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>
                            {resume.file_url.toLowerCase().endsWith('.pdf') ? 'Открыть PDF' : 'Скачать файл'}
                          </span>
                        </a>
                      )}
                      <button
                        onClick={() => handleUploadClick(resume.id)}
                        disabled={uploadingId === resume.id}
                        className="flex items-center space-x-1 text-sm text-gray-700 hover:text-orange-600 transition-colors disabled:opacity-50"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{uploadingId === resume.id ? 'Загрузка...' : resume.file_url ? 'Заменить файл' : 'Загрузить файл'}</span>
                      </button>
                      {!resume.is_primary && (
                        <button onClick={() => setAsPrimary(resume.id)}
                          className="flex items-center space-x-1 text-sm text-gray-700 hover:text-orange-600 transition-colors">
                          <FileText className="w-4 h-4" />
                          <span>Сделать основным</span>
                        </button>
                      )}
                      <button onClick={() => handleEditClick(resume)}
                        className="flex items-center space-x-1 text-sm text-gray-700 hover:text-orange-600 transition-colors">
                        <Pencil className="w-4 h-4" />
                        <span>Редактировать</span>
                      </button>
                      <button onClick={() => handleDeleteClick(resume.id)}
                        className="flex items-center space-x-1 text-sm text-red-600 hover:text-red-700 transition-colors">
                        <Trash2 className="w-4 h-4" />
                        <span>Удалить</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">У вас пока нет резюме</h3>
            <p className="text-gray-600 mb-6">Создайте резюме, чтобы откликаться на вакансии</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all"
            >
              <Plus className="w-5 h-5" />
              <span>Создать резюме</span>
            </button>
          </div>
        )}

       
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl border border-gray-200 pointer-events-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Создать резюме</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Название резюме *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="Например: Frontend Developer Resume"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  О себе
                </label>
                <textarea
                  rows={4}
                  value={form.summary}
                  onChange={e => setForm({ ...form, summary: e.target.value })}
                  placeholder="Краткое описание вашего опыта и целей..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Навыки (через запятую)
                </label>
                <input
                  type="text"
                  value={form.skills}
                  onChange={e => setForm({ ...form, skills: e.target.value })}
                  placeholder="React, TypeScript, Node.js, PostgreSQL"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="is_public"
                  checked={form.is_public}
                  onChange={e => setForm({ ...form, is_public: e.target.checked })}
                  className="w-4 h-4 text-orange-500 rounded"
                />
                <label htmlFor="is_public" className="text-sm text-gray-700">
                  Сделать резюме публичным (рекрутеры смогут найти вас)
                </label>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50"
                >
                  {creating ? 'Создание...' : 'Создать'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingResume && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl border border-gray-200 pointer-events-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Редактировать резюме</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Название резюме *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="Например: Frontend Developer Resume"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  О себе
                </label>
                <textarea
                  rows={4}
                  value={form.summary}
                  onChange={e => setForm({ ...form, summary: e.target.value })}
                  placeholder="Краткое описание вашего опыта и целей..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Навыки (через запятую)
                </label>
                <input
                  type="text"
                  value={form.skills}
                  onChange={e => setForm({ ...form, skills: e.target.value })}
                  placeholder="React, TypeScript, Node.js, PostgreSQL"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="edit_is_public"
                  checked={form.is_public}
                  onChange={e => setForm({ ...form, is_public: e.target.checked })}
                  className="w-4 h-4 text-orange-500 rounded"
                />
                <label htmlFor="edit_is_public" className="text-sm text-gray-700">
                  Сделать резюме публичным (рекрутеры смогут найти вас)
                </label>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50"
                >
                  {creating ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Удалить резюме?</h3>
            <p className="text-gray-600 mb-6">
              Это действие нельзя отменить. Резюме будет удалено из всех откликов.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
