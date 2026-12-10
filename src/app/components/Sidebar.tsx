import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';

export interface JobFilters {
  type: string[];
  schedule: string[];
  qualification: string[];
  location: string;
  salaryMin: string;
  salaryMax: string;
  experienceMin: string;
  experienceMax: string;
  skills: string;
}

interface SidebarProps {
  filters: JobFilters;
  onFilterChange: (filters: JobFilters) => void;
}

type CheckboxCategory = 'type' | 'schedule' | 'qualification';

export function Sidebar({ filters, onFilterChange }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleCheckboxChange = (category: CheckboxCategory, value: string) => {
    const currentValues = filters[category];
    const newValues = currentValues.includes(value)
      ? currentValues.filter((item) => item !== value)
      : [...currentValues, value];

    onFilterChange({
      ...filters,
      [category]: newValues
    });
  };

  const updateTextFilter = (
    field: 'location' | 'salaryMin' | 'salaryMax' | 'experienceMin' | 'experienceMax' | 'skills',
    value: string
  ) => {
    onFilterChange({ ...filters, [field]: value });
  };

  const renderFilterContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg text-gray-900 flex items-center space-x-2">
          <SlidersHorizontal className="w-5 h-5" />
          <span>Фильтры</span>
        </h3>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1 text-gray-500 hover:text-gray-700"
          aria-label="Закрыть фильтры"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div>
        <h4 className="font-medium text-gray-900 mb-3">Формат работы</h4>
        <div className="space-y-2">
          {[
            { value: 'remote', label: 'Удалённая работа' },
            { value: 'office', label: 'Не удалённая работа' }
          ].map((option) => (
            <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.type.includes(option.value)}
                onChange={() => handleCheckboxChange('type', option.value)}
                className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
              />
              <span className="text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-3">Город или регион</h4>
        <input
          type="search"
          value={filters.location}
          onChange={(event) => updateTextFilter('location', event.target.value)}
          placeholder="Например, Минск"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
        />
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-3">Зарплата, BYN</h4>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-gray-500">
            От
            <input
              type="number"
              min="0"
              step="1"
              value={filters.salaryMin}
              onChange={(event) => updateTextFilter('salaryMin', event.target.value)}
              placeholder="Любая"
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </label>
          <label className="text-xs text-gray-500">
            До
            <input
              type="number"
              min="0"
              step="1"
              value={filters.salaryMax}
              onChange={(event) => updateTextFilter('salaryMax', event.target.value)}
              placeholder="Любая"
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </label>
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-3">График работы</h4>
        <div className="space-y-2">
          {[
            { value: 'full-time', label: 'Полный день' },
            { value: 'part-time', label: 'Частичная занятость' },
            { value: 'contract', label: 'Контракт' },
            { value: 'internship', label: 'Стажировка' }
          ].map((option) => (
            <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.schedule.includes(option.value)}
                onChange={() => handleCheckboxChange('schedule', option.value)}
                className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
              />
              <span className="text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-3">Квалификация</h4>
        <div className="space-y-2">
          {[
            { value: 'Начальный уровень', label: 'Начальный уровень' },
            { value: 'Средний уровень', label: 'Средний уровень' },
            { value: 'Высокий уровень', label: 'Высокий уровень' },
            { value: 'Руководящий уровень', label: 'Руководящий уровень' }
          ].map((option) => (
            <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.qualification.includes(option.value)}
                onChange={() => handleCheckboxChange('qualification', option.value)}
                className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
              />
              <span className="text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-1">Опыт, лет</h4>
        <p className="mb-3 text-xs text-gray-500">Показывать вакансии в указанном диапазоне опыта</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-gray-500">
            От
            <input
              type="number"
              min="0"
              max="60"
              step="1"
              value={filters.experienceMin}
              onChange={(event) => updateTextFilter('experienceMin', event.target.value)}
              placeholder="Любой"
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </label>
          <label className="text-xs text-gray-500">
            До
            <input
              type="number"
              min="0"
              max="60"
              step="1"
              value={filters.experienceMax}
              onChange={(event) => updateTextFilter('experienceMax', event.target.value)}
              placeholder="Любой"
              className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </label>
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h4 className="font-medium text-gray-900 mb-1">Навыки</h4>
        <p className="mb-3 text-xs text-gray-500">Введите один или несколько навыков через запятую</p>
        <input
          type="text"
          value={filters.skills}
          onChange={(event) => updateTextFilter('skills', event.target.value)}
          placeholder="Например, React, SQL"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
        />
      </div>

      <button
        type="button"
        onClick={() => onFilterChange({
          type: [],
          schedule: [],
          qualification: [],
          location: '',
          salaryMin: '',
          salaryMax: '',
          experienceMin: '',
          experienceMax: '',
          skills: ''
        })}
        className="w-full py-2 text-sm text-orange-600 hover:text-orange-700 font-medium"
      >
        Сбросить все фильтры
      </button>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-6 right-6 z-40 p-4 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-full shadow-lg"
        aria-label="Открыть фильтры"
      >
        <SlidersHorizontal className="w-6 h-6" />
      </button>

      <aside className="hidden md:block w-64 flex-shrink-0">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto bg-white rounded-lg border border-gray-200 p-6">
          {renderFilterContent()}
        </div>
      </aside>

      {mobileOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="md:hidden fixed right-0 top-0 bottom-0 w-80 max-w-full bg-white z-50 overflow-y-auto">
            <div className="p-6">
              {renderFilterContent()}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
