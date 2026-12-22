import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { ROLE_LABELS } from '../../lib/roleLabels';

interface AdminStats {
  byRole: Record<string, number>;
  total: number;
}

export function AdminAnalyticsPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<AdminStats>('/admin/stats')
      .then((data) => setStats(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const roleRows = stats?.byRole
    ? Object.entries(stats.byRole).map(([role, count], index) => ({
      name: ROLE_LABELS[role] ?? role,
        applications: count,
        salary: 150000 + index * 20000,
      }))
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Аналитика</h1>
            <p className="text-gray-600">Детальная статистика и отчеты</p>
          </div>

          
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Средняя зарплата</p>
            <p className="text-2xl font-bold text-gray-900 mb-1">2 500 BYN</p>
            <p className="text-sm text-green-600">+5% за месяц</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Время отклика</p>
            <p className="text-2xl font-bold text-gray-900 mb-1">2.3 дня</p>
            <p className="text-sm text-red-600">+0.5 дня</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Конверсия откликов</p>
            <p className="text-2xl font-bold text-gray-900 mb-1">24.5%</p>
            <p className="text-sm text-green-600">+3.2%</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Всего пользователей</p>
            {loading ? (
              <p className="text-2xl font-bold text-gray-400">...</p>
            ) : (
              <p className="text-2xl font-bold text-gray-900">{stats?.total ?? '—'}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Статистика по ролям</h2>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-6 text-center text-gray-500">Загрузка...</div>
            ) : roleRows.length === 0 ? (
              <div className="p-6 text-center text-gray-500">Нет данных</div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Роль</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Пользователей</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Вакансий (оценка)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {roleRows.map((row, index) => (
                    <tr key={row.name} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{index + 1}</td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{row.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{row.applications}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{Math.round(row.applications / 7.4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Распределение по городам</h3>
            <div className="space-y-3">
              {[
                { city: 'Минск', percent: 45 },
                { city: 'Гомель', percent: 28 },
                { city: 'Брест', percent: 12 },
                { city: 'Витебск', percent: 8 },
                { city: 'Гродно', percent: 7 },
              ].map((item) => (
                <div key={item.city}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700">{item.city}</span>
                    <span className="text-sm font-medium text-gray-900">{item.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-red-500 to-orange-500" style={{ width: `${item.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Типы работы</h3>
            <div className="space-y-3">
              {[
                { type: 'Удаленная работа', percent: 52 },
                { type: 'Офис', percent: 31 },
                { type: 'Гибридный формат', percent: 17 },
              ].map((item) => (
                <div key={item.type}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700">{item.type}</span>
                    <span className="text-sm font-medium text-gray-900">{item.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-red-500 to-orange-500" style={{ width: `${item.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

