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
  experience: ExperienceEntry[];
  education: EducationEntry[];
  languages: LanguageEntry[];
  is_primary: boolean;
  is_public: boolean;
  created_at: string;
  createdAt?: string;
  file_url?: string;
}

interface ExperienceEntry {
  company: string;
  position: string;
  start_date: string;
  end_date?: string;
  description: string;
}

interface EducationEntry {
  institution: string;
  degree: string;
  field: string;
  start_date: string;
  end_date?: string;
}

interface LanguageEntry {
  language: string;
  level: string;
}

interface ResumeForm {
  title: string;
  summary: string;
  skills: string;
  is_public: boolean;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  languages: LanguageEntry[];
}

const createEmptyResumeForm = (): ResumeForm => ({
  title: '',
  summary: '',
  skills: '',
  is_public: true,
  experience: [],
  education: [],
  languages: [],
});

const isExperienceEmpty = (entry: ExperienceEntry) =>
  !entry.company.trim() && !entry.position.trim() && !entry.start_date &&
  !entry.end_date && !entry.description.trim();

const isEducationEmpty = (entry: EducationEntry) =>
  !entry.institution.trim() && !entry.degree.trim() && !entry.field.trim() &&
  !entry.start_date && !entry.end_date;

const isLanguageEmpty = (entry: LanguageEntry) =>
  !entry.language.trim() && !entry.level.trim();

const isValidMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

const isValidPeriod = (startDate: string, endDate?: string) =>
  isValidMonth(startDate) &&
  (!endDate || /^(по настоящее время|настоящее время|сейчас)$/i.test(endDate) ||
    (isValidMonth(endDate) && endDate >= startDate));

const normalizeExistingEndDate = (date?: string) =>
  date && /^(по настоящее время|настоящее время|сейчас)$/i.test(date) ? '' : date || '';

function validateResumeDetails(form: ResumeForm): string | null {
  if (form.experience.some((entry) => !isExperienceEmpty(entry) &&
    (!entry.company.trim() || !entry.position.trim() || !entry.start_date))) {
    return 'Для каждого места работы укажите компанию, должность и дату начала.';
  }
  if (form.experience.some((entry) => !isExperienceEmpty(entry) &&
    !isValidPeriod(entry.start_date, entry.end_date))) {
    return 'В опыте работы дата окончания не может быть раньше даты начала.';
  }
  if (form.education.some((entry) => !isEducationEmpty(entry) &&
    (!entry.institution.trim() || !entry.degree.trim() || !entry.field.trim() || !entry.start_date))) {
    return 'Для каждого места обучения укажите учебное заведение, квалификацию, специальность и дату начала.';
  }
  if (form.education.some((entry) => !isEducationEmpty(entry) &&
    !isValidPeriod(entry.start_date, entry.end_date))) {
    return 'В образовании дата окончания не может быть раньше даты начала.';
  }
  if (form.languages.some((entry) => !isLanguageEmpty(entry) &&
    (!entry.language.trim() || !entry.level.trim()))) {
    return 'Для каждого языка укажите название и уровень владения.';
  }
  return null;
}

function normalizeExperience(entries: ExperienceEntry[]) {
  return entries.filter((entry) => !isExperienceEmpty(entry)).map((entry) => ({
    company: entry.company.trim(),
    position: entry.position.trim(),
    start_date: entry.start_date,
    end_date: entry.end_date || undefined,
    description: entry.description.trim(),
  }));
}

function normalizeEducation(entries: EducationEntry[]) {
  return entries.filter((entry) => !isEducationEmpty(entry)).map((entry) => ({
    institution: entry.institution.trim(),
    degree: entry.degree.trim(),
    field: entry.field.trim(),
    start_date: entry.start_date,
    end_date: entry.end_date || undefined,
  }));
}

function normalizeLanguages(entries: LanguageEntry[]) {
  return entries.filter((entry) => !isLanguageEmpty(entry)).map((entry) => ({
    language: entry.language.trim(),
    level: entry.level.trim(),
  }));
}

const inputClassName = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500';

function ResumeStructuredFields({
  form,
  onChange,
}: {
  form: ResumeForm;
  onChange: (form: ResumeForm) => void;
}) {
  const updateExperience = (index: number, field: keyof ExperienceEntry, value: string) => {
    onChange({
      ...form,
      experience: form.experience.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, [field]: value } : entry
      ),
    });
  };
  const updateEducation = (index: number, field: keyof EducationEntry, value: string) => {
    onChange({
      ...form,
      education: form.education.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, [field]: value } : entry
      ),
    });
  };
  const updateLanguage = (index: number, field: keyof LanguageEntry, value: string) => {
    onChange({
      ...form,
      languages: form.languages.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, [field]: value } : entry
      ),
    });
  };
  const sectionClassName = 'border-t border-gray-200 pt-4';
  const headingClassName = 'font-semibold text-gray-900';
  const labelClassName = 'block text-sm font-medium text-gray-700 mb-1';
  const addButtonClassName = 'text-sm font-medium text-orange-600 hover:text-orange-700';

  return (
    <div className="space-y-5">
      <section className={sectionClassName}>
        <div className="flex items-center justify-between mb-3">
          <h4 className={headingClassName}>Опыт работы</h4>
          <button type="button" className={addButtonClassName} onClick={() => onChange({
            ...form,
            experience: [...form.experience, { company: '', position: '', start_date: '', end_date: '', description: '' }],
          })}>
            + Добавить место работы
          </button>
        </div>
        {form.experience.map((entry, index) => (
          <fieldset key={index} className="mb-3 rounded-lg border border-gray-200 p-3">
            <div className="mb-3 flex justify-end">
              <button type="button" aria-label="Удалить место работы" onClick={() => onChange({
                ...form,
                experience: form.experience.filter((_, entryIndex) => entryIndex !== index),
              })} className="text-sm text-red-600 hover:text-red-700">
                Удалить
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={labelClassName}>Компания *</span><input required value={entry.company} onChange={(event) => updateExperience(index, 'company', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Должность *</span><input required value={entry.position} onChange={(event) => updateExperience(index, 'position', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Дата начала *</span><input required type="month" value={entry.start_date} onChange={(event) => updateExperience(index, 'start_date', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Дата окончания</span><input type="month" value={entry.end_date || ''} onChange={(event) => updateExperience(index, 'end_date', event.target.value)} className={inputClassName} /></label>
              <label className="sm:col-span-2"><span className={labelClassName}>Описание</span><textarea rows={2} value={entry.description} onChange={(event) => updateExperience(index, 'description', event.target.value)} className={inputClassName} /></label>
            </div>
          </fieldset>
        ))}
        {form.experience.length === 0 && <p className="text-sm text-gray-500">Добавьте места работы, если хотите указать опыт.</p>}
      </section>

      <section className={sectionClassName}>
        <div className="flex items-center justify-between mb-3">
          <h4 className={headingClassName}>Образование</h4>
          <button type="button" className={addButtonClassName} onClick={() => onChange({
            ...form,
            education: [...form.education, { institution: '', degree: '', field: '', start_date: '', end_date: '' }],
          })}>
            + Добавить образование
          </button>
        </div>
        {form.education.map((entry, index) => (
          <fieldset key={index} className="mb-3 rounded-lg border border-gray-200 p-3">
            <div className="mb-3 flex justify-end">
              <button type="button" aria-label="Удалить образование" onClick={() => onChange({
                ...form,
                education: form.education.filter((_, entryIndex) => entryIndex !== index),
              })} className="text-sm text-red-600 hover:text-red-700">
                Удалить
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={labelClassName}>Учебное заведение *</span><input required value={entry.institution} onChange={(event) => updateEducation(index, 'institution', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Степень / квалификация *</span><input required value={entry.degree} onChange={(event) => updateEducation(index, 'degree', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Специальность *</span><input required value={entry.field} onChange={(event) => updateEducation(index, 'field', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Дата начала *</span><input required type="month" value={entry.start_date} onChange={(event) => updateEducation(index, 'start_date', event.target.value)} className={inputClassName} /></label>
              <label><span className={labelClassName}>Дата окончания</span><input type="month" value={entry.end_date || ''} onChange={(event) => updateEducation(index, 'end_date', event.target.value)} className={inputClassName} /></label>
            </div>
          </fieldset>
        ))}
        {form.education.length === 0 && <p className="text-sm text-gray-500">Добавьте учебное заведение, если хотите указать образование.</p>}
      </section>

      <section className={sectionClassName}>
        <div className="flex items-center justify-between mb-3">
          <h4 className={headingClassName}>Языки</h4>
          <button type="button" className={addButtonClassName} onClick={() => onChange({
            ...form,
            languages: [...form.languages, { language: '', level: '' }],
          })}>
            + Добавить язык
          </button>
        </div>
        {form.languages.map((entry, index) => (
          <div key={index} className="mb-3 flex items-end gap-3">
            <label className="flex-1"><span className={labelClassName}>Язык *</span><input required value={entry.language} onChange={(event) => updateLanguage(index, 'language', event.target.value)} className={inputClassName} /></label>
            <label className="flex-1"><span className={labelClassName}>Уровень *</span><input required value={entry.level} onChange={(event) => updateLanguage(index, 'level', event.target.value)} placeholder="Например, B2" className={inputClassName} /></label>
            <button type="button" aria-label="Удалить язык" onClick={() => onChange({
              ...form,
              languages: form.languages.filter((_, entryIndex) => entryIndex !== index),
            })} className="pb-2 text-sm text-red-600 hover:text-red-700">
              Удалить
            </button>
          </div>
        ))}
        {form.languages.length === 0 && <p className="text-sm text-gray-500">Добавьте языки и уровень владения ими.</p>}
      </section>

    </div>
  );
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
  const [form, setForm] = useState<ResumeForm>(createEmptyResumeForm);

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
      const detailsError = validateResumeDetails(form);
      if (detailsError) {
        setError(detailsError);
        return;
      }

      const resume = await api.post<Resume>('/resumes', {
        title: form.title,
        summary: form.summary,
        skills,
        is_public: form.is_public,
        experience: normalizeExperience(form.experience),
        education: normalizeEducation(form.education),
        languages: normalizeLanguages(form.languages),
      });

      setResumes(prev => [resume, ...prev]);
      setShowCreateModal(false);
      setForm(createEmptyResumeForm());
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
      experience: (resume.experience || []).map((entry) => ({
        ...entry,
        end_date: normalizeExistingEndDate(entry.end_date),
      })),
      education: (resume.education || []).map((entry) => ({
        ...entry,
        end_date: normalizeExistingEndDate(entry.end_date),
      })),
      languages: (resume.languages || []).map((entry) => ({ ...entry })),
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
      const detailsError = validateResumeDetails(form);
      if (detailsError) {
        setError(detailsError);
        return;
      }

      const updated = await api.put<Resume>(`/resumes/${editingResume.id}`, {
        title: form.title,
        summary: form.summary,
        skills,
        is_public: form.is_public,
        experience: normalizeExperience(form.experience),
        education: normalizeEducation(form.education),
        languages: normalizeLanguages(form.languages),
      });

      setResumes(prev => prev.map(r => r.id === editingResume.id ? updated : r));
      setShowEditModal(false);
      setEditingResume(null);
      setForm(createEmptyResumeForm());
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

                    {!!resume.experience?.length && (
                      <div className="mb-3 text-sm text-gray-700">
                        <p className="mb-1 font-medium">Опыт работы</p>
                        {resume.experience.map((entry, index) => (
                          <p key={`${entry.company}-${index}`} className="text-gray-600">
                            {entry.position} — {entry.company} ({entry.start_date} — {entry.end_date || 'по настоящее время'})
                          </p>
                        ))}
                      </div>
                    )}
                    {!!resume.education?.length && (
                      <div className="mb-3 text-sm text-gray-700">
                        <p className="mb-1 font-medium">Образование</p>
                        {resume.education.map((entry, index) => (
                          <p key={`${entry.institution}-${index}`} className="text-gray-600">
                            {entry.degree}, {entry.field} — {entry.institution}
                          </p>
                        ))}
                      </div>
                    )}
                    {!!resume.languages?.length && (
                      <p className="mb-3 text-sm text-gray-600">
                        <span className="font-medium text-gray-700">Языки: </span>
                        {resume.languages.map((entry) => `${entry.language} — ${entry.level}`).join(', ')}
                      </p>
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

              <ResumeStructuredFields form={form} onChange={setForm} />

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

              <ResumeStructuredFields form={form} onChange={setForm} />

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
