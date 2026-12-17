import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronDown, Search } from 'lucide-react';
import { api } from "../lib/api";
import { JobCard, ApiJob } from '../components/JobCard';
import Pagination from '../components/Pagination';
import { Sidebar, type JobFilters } from '../components/Sidebar';
import { CounterCard } from '../components/CounterCard/CounterCard';
import { PartnersSlider } from '../components/PartnersSlider/PartnersSlider';
import Accordion from '../components/Accordion/Accordion';
import { PublicCards } from '../components/PublicCards/PublicCards';
import heroImage from '../components/assets/checking-data-laptop.jpg';

const EMPTY_FILTERS: JobFilters = {
  type: [],
  schedule: [],
  qualification: '',
  location: '',
  salaryMin: '',
  salaryMax: '',
  experienceMin: '',
  experienceMax: '',
  skills: '',
};

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);

  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<'date' | 'salary'>('date');

  useEffect(() => {
    setLocalSearchQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (localSearchQuery.trim()) {
        params.set('search', localSearchQuery.trim());
      } else {
        params.delete('search');
      }
      setSearchParams(params);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [localSearchQuery, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    const minSalary = filters.salaryMin === '' ? undefined : Number(filters.salaryMin);
    const maxSalary = filters.salaryMax === '' ? undefined : Number(filters.salaryMax);
    const minExperience = filters.experienceMin === '' ? undefined : Number(filters.experienceMin);
    const maxExperience = filters.experienceMax === '' ? undefined : Number(filters.experienceMax);

    if (minSalary !== undefined && maxSalary !== undefined && minSalary > maxSalary) {
      setError('Минимальная зарплата не может быть выше максимальной.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if ([minExperience, maxExperience].some((years) =>
      years !== undefined && (!Number.isInteger(years) || years < 0 || years > 60)
    )) {
      setError('Опыт должен быть целым числом от 0 до 60 лет.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (minExperience !== undefined && maxExperience !== undefined && minExperience > maxExperience) {
      setError('Минимальный опыт не может быть больше максимального.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const params = new URLSearchParams();
    if (searchQuery) params.set('query', searchQuery);
    if (filters.location.trim()) params.set('location', filters.location.trim());
    if (filters.skills.trim()) params.set('skills', filters.skills.trim());
    if (minSalary !== undefined && Number.isFinite(minSalary)) params.set('salary_min', String(minSalary));
    if (maxSalary !== undefined && Number.isFinite(maxSalary)) params.set('salary_max', String(maxSalary));
    if (minExperience !== undefined) params.set('experience_years_min', String(minExperience));
    if (maxExperience !== undefined) params.set('experience_years_max', String(maxExperience));

    if (filters.type.length === 1) {
      params.set('is_remote', filters.type[0] === 'remote' ? 'true' : 'false');
    }
    filters.schedule.forEach((value) => params.append('employment_type', value));
    if (filters.qualification.trim()) params.set('qualification', filters.qualification.trim());

    const query = params.toString();
    const timeoutId = setTimeout(() => {
      setLoading(true);
      setError(null);
      api
        .get<ApiJob[]>(`/jobs${query ? `?${query}` : ''}`)
        .then((data) => {
          if (active) setJobs(data);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [searchQuery, filters]);

  const sortedJobs = useMemo(() => {
    const list = [...jobs];
    if (sortBy === 'date') {
      list.sort(
        (a, b) => new Date(b.created_at ?? b.createdAt ?? 0).getTime() - new Date(a.created_at ?? a.createdAt ?? 0).getTime()
      );
    } else {
      list.sort((a, b) => (b.salary_max ?? b.salary_min ?? 0) - (a.salary_max ?? a.salary_min ?? 0));
    }
    return list;
  }, [jobs, sortBy]);

  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => { setCurrentPage(1); }, [sortedJobs]);

  const totalPages = Math.ceil(sortedJobs.length / PAGE_SIZE);
  const pagedJobs = useMemo(
    () => sortedJobs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [sortedJobs, currentPage]
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="relative h-64 md:h-80 overflow-hidden">
        <img
          src={heroImage}
          alt="Hero background"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-red-600/70 via-red-500/60 to-orange-500/70" />
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <h1 className="text-4xl md:text-5xl font-bold mb-3 text-white">
              Найдите работу своей мечты
            </h1>
            <p className="text-xl text-orange-100">
              Найди работу за 5 минут — откликнись на вакансию в один клик
            </p>
          </div>
        </div>
      </div>

      <PublicCards />

      <div id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-12">
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-8 md:p-10 lg:p-12 shadow-md border border-gray-200">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Ваша карьера начинается здесь
          </h2>

          <div className="text-gray-600 max-w-5xl mx-auto text-lg leading-relaxed space-y-4 text-left">
            <p>
              Мы помогаем специалистам находить работу мечты, а компаниям — лучших кандидатов.
              Тысячи свежих вакансий ежедневно, прямой контакт с работодателями без посредников
              и умный поиск с фильтрами — всё в одном месте.
            </p>

            <p>
              <span className="font-semibold text-gray-800">Для соискателей:</span> Создайте резюме за 10 минут —
              наши умные подсказки помогут выделить ваши сильные стороны. Получайте персонализированные
              предложения, которые соответствуют вашему опыту и карьерным целям. Откликайтесь на вакансии
              в один клик, общайтесь с работодателями напрямую в чате и получайте приглашения на собеседования
              уже в день отклика. Тысячи специалистов уже нашли работу своей мечты — присоединяйтесь!
            </p>

            <p>
              <span className="font-semibold text-gray-800">Для работодателей:</span> Находите лучших кандидатов
              быстрее с доступом к крупнейшей базе резюме по всей Беларуси. Используйте умный поиск с 20+ фильтрами
              — опыт, зарплатные ожидания, навыки, образование, готовность к переезду. Получайте автоматические
              рекомендации идеальных кандидатов под каждую вакансию. Размещайте вакансии бесплатно и получайте
              отклики от мотивированных соискателей уже в первые часы.
            </p>

            <p>
              <span className="font-semibold text-gray-800">Почему выбирают нас:</span> Прямой контакт с работодателями
              без посредников и скрытых комиссий. Проверенные компании — только актуальные вакансии от надёжных
              работодателей. Удобный поиск на любом устройстве — ищите работу с компьютера, планшета или смартфона.
              Бесплатно для всех — никаких скрытых платежей и подписок. Начните свой путь к новой карьере прямо сейчас!
            </p>
          </div>
        </div>
      </div>

      <CounterCard />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <Sidebar filters={filters} onFilterChange={setFilters} />

          <div className="flex-1">
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Поиск вакансий по названию или компании..."
                  value={localSearchQuery}
                  onChange={(e) => setLocalSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-600">
                Найдено вакансий:{' '}
                <span className="font-semibold text-gray-900">{sortedJobs.length}</span>
              </p>

              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Сортировка:</span>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'date' | 'salary')}
                    className="pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm appearance-none bg-white"
                  >
                    <option value="date">По дате</option>
                    <option value="salary">По зарплате</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {loading && (
              <div className="text-center py-12 text-gray-500">Загрузка вакансий...</div>
            )}

            {error && !loading && (
              <div className="text-center py-12">
                <p className="text-red-500 mb-4">{error}</p>
                <button
                  onClick={() => setFilters(EMPTY_FILTERS)}
                  className="text-orange-600 hover:text-orange-700 font-medium"
                >
                  Попробовать снова
                </button>
              </div>
            )}

            {!loading && !error && sortedJobs.length > 0 && (
              <div className="space-y-4">
                {pagedJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}

            {!loading && !error && sortedJobs.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Вакансии не найдены</h3>
                <p className="text-gray-600 mb-4">Попробуйте изменить параметры поиска или фильтры</p>
                <button
                  onClick={() => {
                    setFilters(EMPTY_FILTERS);
                    setLocalSearchQuery('');
                    setSearchParams(new URLSearchParams());
                  }}
                  className="text-orange-600 hover:text-orange-700 font-medium"
                >
                  Сбросить фильтры
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Accordion />

      <PartnersSlider />
    </div>
  );
}
