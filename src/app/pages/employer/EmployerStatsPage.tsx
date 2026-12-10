import { TrendingUp, Users, Briefcase, Target, Calendar, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';

const COLORS = ['#ef4444', '#f97316', '#fbbf24', '#10b981', '#3b82f6'];

const STATUS_LABELS: Record<string, string> = {
  published: 'Опубликована',
  review: 'На проверке',
  closed: 'Закрыта',
  pending: 'На рассмотрении',
  accepted: 'Принята',
  rejected: 'Отклонена',
  interview: 'Собеседование',
};

interface StatsData {
  totalJobs?: number;
  totalApplications?: number;
  totalHired?: number;
  byStatus?: Record<string, number>;
  [key: string]: unknown;
}

export function EmployerStatsPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState('6months');

  useEffect(() => {
    api.get<StatsData>('/jobs/employer/stats')
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const byStatusData = stats?.byStatus
    ? Object.entries(stats.byStatus).map(([status, value]) => ({
        name: STATUS_LABELS[status] ?? status,
        value: value as number,
      }))
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Статистика по отделу</h1>
            <p className="text-gray-600">Аналитика найма и эффективности</p>
          </div>
          
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка статистики...</p>
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <Briefcase className="w-8 h-8 text-blue-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900 mb-1">{stats.totalJobs ?? '—'}</p>
                <p className="text-sm text-gray-600">Всего вакансий</p>
              </div>

              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-8 h-8 text-purple-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900 mb-1">{stats.totalApplications ?? '—'}</p>
                <p className="text-sm text-gray-600">Откликов</p>
              </div>

              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <Target className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900 mb-1">{stats.totalHired ?? '—'}</p>
                <p className="text-sm text-gray-600">Нанято</p>
              </div>
            </div>

            {byStatusData.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Распределение по статусам</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={byStatusData} cx="50%" cy="50%" labelLine={false}
                        label={false}
                        outerRadius={100} fill="#8884d8" dataKey="value">
                        {byStatusData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [value, name]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {byStatusData.map((item, index) => (
                      <div key={item.name} className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-sm text-gray-600">{item.name}: {item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Статусы заявок</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={byStatusData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#f97316" radius={[8, 8, 0, 0]} name="Количество" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            
          </>
        ) : null}
      </div>
    </div>
  );
}
