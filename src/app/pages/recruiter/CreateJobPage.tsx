import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Save, ChevronDown, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';

interface Company {
  id: string;
  name: string;
  is_primary?: boolean;
}

export function CreateJobPage() {
  const navigate = useNavigate();
  const { selectedCompanyId, setSelectedCompanyId } = useCompany();
  const [saving, setSaving] = useState(false);
  const [generatingContent, setGeneratingContent] = useState(false);
  const [draftGenerated, setDraftGenerated] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    salary_min: '',
    salary_max: '',
    employment_type: 'full-time',
    qualification: '',
    experience_years_min: '',
    experience_years_max: '',
    description: '',
    requirements: '',
    responsibilities: '',
    benefits: '',
    social_package: '',
    skills: '',
    is_remote: false,
    expires_at: '',
  });

  useEffect(() => {
    let active = true;
    setCompanyLoading(true);

    api.get<Company[]>('/user/companies')
      .then((companies) => {
        if (!active) return;
        const company = companies.find((item) => item.id === selectedCompanyId)
          || companies.find((item) => item.is_primary)
          || companies[0];

        if (!company) {
          setCompanyId(null);
          setForm((current) => ({ ...current, company: '' }));
          setError('К вашему аккаунту не привязана компания.');
          return;
        }

        setCompanyId(company.id);
        setForm((current) => ({ ...current, company: company.name }));
        setError(null);
        if (company.id !== selectedCompanyId) {
          setSelectedCompanyId(company.id);
        }
      })
      .catch((e: Error) => {
        if (!active) return;
        setCompanyId(null);
        setForm((current) => ({ ...current, company: '' }));
        setError(e.message);
      })
      .finally(() => {
        if (active) setCompanyLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCompanyId, setSelectedCompanyId]);

  const handleGenerateContent = async () => {
    if (!form.title.trim()) {
      setError('Сначала укажите название вакансии.');
      return;
    }

    const experienceYearsMin = form.experience_years_min === '' ? null : Number(form.experience_years_min);
    const experienceYearsMax = form.experience_years_max === '' ? null : Number(form.experience_years_max);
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

    setGeneratingContent(true);
    setDraftGenerated(false);
    setError(null);
    try {
      const generated = await api.post<{
        description: string;
        requirements: string;
        responsibilities: string;
        benefits: string;
        skills: string[];
      }>('/jobs/ai-draft', {
        title: form.title,
        location: form.location,
        employment_type: form.employment_type,
        qualification: form.qualification,
        experience_years_min: experienceYearsMin,
        experience_years_max: experienceYearsMax,
        is_remote: form.is_remote,
        salary_min: form.salary_min || null,
        salary_max: form.salary_max || null,
        benefits: form.benefits
      });

      setForm((current) => ({
        ...current,
        description: generated.description,
        requirements: generated.requirements,
        responsibilities: generated.responsibilities,
        benefits: generated.benefits || current.benefits,
        skills: generated.skills.join(', ')
      }));
      setDraftGenerated(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGeneratingContent(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generatingContent) return;
    if (!companyId || !form.company.trim()) {
      setError('Не удалось определить компанию для вакансии.');
      return;
    }
    const requiredFields = [
      ['Название вакансии', form.title],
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
      const salaryMin = form.salary_min !=='' && form.salary_min !==null ? Number(form.salary_min) : null;
      const salaryMax = form.salary_max!=='' && form.salary_max !==null ? Number(form.salary_max) : null;
      const experienceYearsMin = form.experience_years_min === '' ? null : Number(form.experience_years_min);
      const experienceYearsMax = form.experience_years_max === '' ? null : Number(form.experience_years_max);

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
      
  if ((salaryMin !== null && salaryMin <= 0) || (salaryMax !== null && salaryMax <= 0)) {
    setError('Значение зарплаты не может быть отрицательным или равным нулю');
    return;
  }
      if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
        setError('Зарплата от не должна быть больше зарплаты до');
        return;
      }

      const skills = form.skills.split(',').map(s => s.trim()).filter(Boolean);
     await api.post('/jobs', {
  ...form,
  company_id: companyId,
  salary_min: salaryMin,
  salary_max: salaryMax,
  experience_years_min: experienceYearsMin,
  experience_years_max: experienceYearsMax,
  skills,
  expires_at: form.expires_at || undefined,
  qualification: form.qualification || null,      
  social_package: form.social_package || null,
});
      navigate('/recruiter/jobs');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof typeof form, type = 'text', placeholder = '', readOnly = false) => (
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

  const textarea = (label: string, key: keyof typeof form, rows = 4, placeholder = '') => (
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate('/recruiter/jobs')} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5" />
          <span>Назад к вакансиям</span>
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Создать вакансию</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Основная информация</h2>
            {field('Название вакансии *', 'title', 'text', 'Senior Frontend Developer')}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('Компания *', 'company', 'text', companyLoading ? 'Загрузка компании...' : 'Компания не найдена', true)}
              {field('Локация *', 'location', 'text', 'Минск')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('Зарплата от (BYN)', 'salary_min', 'number', '1000')}
              {field('Зарплата до (BYN)', 'salary_max', 'number', '3000')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Срок истечения вакансии (необязательно)
              </label>
              <input
                type="date"
                value={form.expires_at}
                onChange={e => setForm({ ...form, expires_at: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Если не указано, будет установлен срок 30 дней. Рекомендуется не более 90 дней.
              </p>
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
                {field('Квалификация *', 'qualification', 'text', 'Программист-инженер')}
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Описание</h2>
                <p className="mt-1 text-sm text-gray-500">ИИ подготовит редактируемый черновик по указанным данным.</p>
              </div>
              <button
                type="button"
                onClick={handleGenerateContent}
                disabled={generatingContent || saving || !form.title.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-orange-200 px-4 py-2 text-sm font-medium text-orange-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {generatingContent ? 'Генерирую черновик...' : 'Помочь с описанием'}
              </button>
            </div>
            {draftGenerated && (
              <p className="text-sm text-green-700" role="status">
                Черновик готов. Проверьте и отредактируйте поля перед сохранением.
              </p>
            )}
            {textarea('Описание вакансии *', 'description', 4, 'Опишите вакансию...')}
            {textarea('Требования *', 'requirements', 4, 'Каждое требование с новой строки...')}
            {textarea('Обязанности *', 'responsibilities', 4, 'Каждая обязанность с новой строки...')}
            {textarea('Условия', 'benefits', 3, 'ДМС, гибкий график, удалёнка...')}
            {textarea('Социальный пакет', 'social_package', 4, 'Медицинская страховка...')}
            {field('Навыки (через запятую)', 'skills', 'text', 'React, TypeScript, Node.js')}
          </div>

          <div className="flex justify-end space-x-4">
            <button type="button" onClick={() => navigate('/recruiter/jobs')}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
              Отмена
            </button>
            <button type="submit" disabled={saving || generatingContent || companyLoading || !companyId}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50">
              <Save className="w-5 h-5" />
              <span>{saving ? 'Сохранение...' : 'Создать вакансию'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

