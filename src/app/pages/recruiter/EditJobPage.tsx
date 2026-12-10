import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Save, ChevronDown, Clock } from 'lucide-react';
import { api } from '../../lib/api';

interface JobForm {
  title: string;
  company: string;
  location: string;
  salary_min: string;
  salary_max: string;
  employment_type: string;
  qualification: string;
  experience_years_min: string;
  experience_years_max: string;
  description: string;
  requirements: string;
  responsibilities: string;
  benefits: string;
  skills: string;
  is_remote: boolean;
}

const getSalaryValidationError = (salaryMin: number | null, salaryMax: number | null): string | null => {
  if (
    (salaryMin !== null && (!Number.isFinite(salaryMin) || salaryMin <= 0)) ||
    (salaryMax !== null && (!Number.isFinite(salaryMax) || salaryMax <= 0))
  ) {
    return 'Зарплата должна быть больше нуля';
  }

  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    return 'Зарплата от не должна быть больше зарплаты до';
  }

  return null;
};

export function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sendingToReview, setSendingToReview] = useState(false);
  const [jobStatus, setJobStatus] = useState<string>('');
  const [form, setForm] = useState<JobForm>({
    title: '', company: '', location: '',
    salary_min: '', salary_max: '',
    employment_type: 'full-time', qualification: 'не требуется',
    experience_years_min: '',
    experience_years_max: '',
    description: '', requirements: '', responsibilities: '',
    benefits: '', skills: '', is_remote: false,
  });

  useEffect(() => {
    if (!id) return;
    api.get<any>(`/jobs/${id}`)
      .then((job) => {
      
      console.log('Skills after serialization fix:', job.skills);
       
        setForm({
          title: job.title ?? '',
          company: typeof job.company === 'string' ? job.company : job.company?.name ?? '',
          location: job.location ?? '',
          salary_min: job.salary_min != null ? String(job.salary_min) : '',
          salary_max: job.salary_max != null ? String(job.salary_max) : '',
          employment_type: job.employment_type ?? 'full-time',
          qualification: job.qualification ?? 'не требуется',
          experience_years_min: job.experience_years_min != null ? String(job.experience_years_min) : '',
          experience_years_max: job.experience_years_max != null ? String(job.experience_years_max) : '',
          description: job.description ?? '',
          requirements: job.requirements ?? '',
          responsibilities: job.responsibilities ?? '',
          benefits: job.benefits ?? '',
          skills: Array.isArray(job.skills) 
        ? job.skills.join(', ') 
        : (typeof job.skills === 'string' ? job.skills : ''),
          is_remote: job.is_remote ?? false,
        });
        setJobStatus(job.status ?? '');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    const requiredFields = [
      ['Название вакансии', form.title],
      ['Компания', form.company],
      ['Локация', form.location],
      ['Квалификация', form.qualification],
      ['Описание вакансии', form.description],
      ['Требования', form.requirements],
      ['Обязанности', form.responsibilities]
    ];
    const missingFields = requiredFields
      .filter(([, value]) => !value.trim())
      .map(([label]) => label);
    if (missingFields.length > 0) {
      setError(`Заполните обязательные поля: ${missingFields.join(', ')}.`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const salaryMin = form.salary_min ? Number(form.salary_min) : null;
      const salaryMax = form.salary_max ? Number(form.salary_max) : null;
      const experienceYearsMin = form.experience_years_min === '' ? null : Number(form.experience_years_min);
      const experienceYearsMax = form.experience_years_max === '' ? null : Number(form.experience_years_max);

      const salaryError = getSalaryValidationError(salaryMin, salaryMax);
      if (salaryError) {
        setError(salaryError);
        return;
      }
      if ([experienceYearsMin, experienceYearsMax].some((years) =>
        years !== null && (!Number.isInteger(years) || years < 0 || years > 60)
      )) {
        setError('Опыт работы должен быть целым числом от 0 до 60 лет.');
        return;
      }
      if (experienceYearsMin !== null && experienceYearsMax !== null && experienceYearsMin > experienceYearsMax) {
        setError('Минимальный опыт не может быть больше максимального.');
        return;
      }

      const skills = form.skills.split(',').map(s => s.trim()).filter(Boolean);
      await api.put(`/jobs/${id}`, {
        ...form,
        salary_min: salaryMin,
        salary_max: salaryMax,
        experience_years_min: experienceYearsMin,
        experience_years_max: experienceYearsMax,
        skills,
      });
      navigate('/recruiter/jobs');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSendToReview = async () => {
    if (!id) return;
    setError(null);

    const salaryMin = form.salary_min.trim() ? Number(form.salary_min) : null;
    const salaryMax = form.salary_max.trim() ? Number(form.salary_max) : null;
    const salaryError = getSalaryValidationError(salaryMin, salaryMax);
    if (salaryError) {
      setError(salaryError);
      return;
    }

    setSendingToReview(true);
    try {
      await api.post(`/jobs/${id}/review`);
      setJobStatus('review');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSendingToReview(false);
    }
  };

  const field = (label: string, key: keyof JobForm, type = 'text', placeholder = '', readOnly = false) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[key] as string}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        placeholder={placeholder}
        readOnly={readOnly}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
      />
    </div>
  );

  const textarea = (label: string, key: keyof JobForm, rows = 4, placeholder = '') => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <textarea
        rows={rows}
        value={form[key] as string}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        placeholder={placeholder}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
      />
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate('/recruiter/jobs')} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5" />
          <span>Назад к вакансиям</span>
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Редактировать вакансию</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Основная информация</h2>
            {field('Название вакансии *', 'title', 'text', 'Senior Frontend Developer')}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('Компания *', 'company', 'text', 'TechCorp', true)}
              {field('Локация *', 'location', 'text', 'Москва')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('Зарплата от (BYN)', 'salary_min', 'number', '1500')}
              {field('Зарплата до (BYN)', 'salary_max', 'number', '3000')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Тип занятости</label>
                <div className="relative">
                  <select value={form.employment_type} onChange={e => setForm({ ...form, employment_type: e.target.value })}
                    className="w-full px-4 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none bg-white">
                    <option value="full-time">Полный день</option>
                    <option value="part-time">Частичная занятость</option>
                    <option value="contract">Контракт</option>
                    <option value="internship">Стажировка</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Квалификация</label>
                <div className="relative">
                  <select value={form.qualification} onChange={e => setForm({ ...form, qualification: e.target.value })}
                    className="w-full px-4 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none bg-white">
                    <option value="не требуется">Не требуется</option>
                    <option value="высокий уровень">Высокий уровень</option>
                    <option value="начальный">Начальный</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="experience_years_min" className="block text-sm font-medium text-gray-700 mb-1">
                  Опыт от (лет)
                </label>
                <input
                  id="experience_years_min"
                  type="number"
                  min="0"
                  max="60"
                  step="1"
                  value={form.experience_years_min}
                  onChange={(e) => setForm({ ...form, experience_years_min: e.target.value })}
                  placeholder="Например, 1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label htmlFor="experience_years_max" className="block text-sm font-medium text-gray-700 mb-1">
                  Опыт до (лет)
                </label>
                <input
                  id="experience_years_max"
                  type="number"
                  min="0"
                  max="60"
                  step="1"
                  value={form.experience_years_max}
                  onChange={(e) => setForm({ ...form, experience_years_max: e.target.value })}
                  placeholder="Например, 3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <p className="sm:col-span-2 text-xs text-gray-500">
                Укажите диапазон, например 1–3 года. 0–0 — без опыта; оба поля пустые — стаж не ограничен.
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <input type="checkbox" id="is_remote" checked={form.is_remote}
                onChange={e => setForm({ ...form, is_remote: e.target.checked })}
                className="w-4 h-4 text-orange-500 rounded" />
              <label htmlFor="is_remote" className="text-sm text-gray-700">Удалённая работа</label>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Описание</h2>
            {textarea('Описание вакансии *', 'description', 4)}
            {textarea('Требования *', 'requirements', 4)}
            {textarea('Обязанности *', 'responsibilities', 4)}
            {textarea('Условия', 'benefits', 3)}
            {field('Навыки (через запятую)', 'skills', 'text', 'React, TypeScript, Node.js')}
          </div>

          <div className="flex justify-between items-center">
            <div>
              {jobStatus && (
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  jobStatus === 'published' ? 'bg-green-100 text-green-800' :
                  jobStatus === 'review' ? 'bg-yellow-100 text-yellow-800' :
                  jobStatus === 'draft' ? 'bg-gray-100 text-gray-800' :
                  'bg-gray-100 text-gray-500'
                }`}>
                  {jobStatus === 'published' ? 'Опубликована' :
                   jobStatus === 'review' ? 'На пересмотре' :
                   jobStatus === 'draft' ? 'Черновик' : 'Закрыта'}
                </div>
              )}
            </div>
            <div className="flex space-x-4">
              {jobStatus === 'published' && (
                <button 
                  type="button" 
                  onClick={handleSendToReview}
                  disabled={sendingToReview}
                  className="flex items-center space-x-2 px-6 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
                >
                  <Clock className="w-5 h-5" />
                  <span>{sendingToReview ? 'Отправка...' : 'Отправить на пересмотр'}</span>
                </button>
              )}
              <button type="button" onClick={() => navigate('/recruiter/jobs')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button type="submit" disabled={saving}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50">
                <Save className="w-5 h-5" />
                <span>{saving ? 'Сохранение...' : 'Сохранить'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
