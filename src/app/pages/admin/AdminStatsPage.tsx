import { Briefcase, Users, FileText, TrendingUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { BarChart, Bar,  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';


interface ByRoleItem {
  role: string;
  count: number;
}

const ROLE_LABELS: Record<string, string> = {
  candidate: 'Кандидат',
  recruiter: 'Рекрутер',
  employer: 'Работодатель',
  admin: 'Администратор',
};

interface StatsData {
  total?: number;
  totalJobs?: number;
  totalApplications?: number;
  totalHired?: number;
  byRole?: ByRoleItem[] | Record<string, number>;
  byStatus?: {
    published: number;
    review: number;
    closed: number;
  };
  [key: string]: unknown;
}

export function AdminStatsPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const [usersStatsResponse, systemStatsResponse] = await Promise.all([
          api.get<{ success: boolean; data: { byRole: Record<string, number>; total: number } }>('/admin/stats'),
          api.get<{ success: boolean; data: { totalJobs: number; totalApplications: number; totalHired: number; byStatus: any } }>('/jobs/admin/SystemStats')
        ]);
        
        const usersStats = usersStatsResponse.data || usersStatsResponse;
        const systemStats = systemStatsResponse.data || systemStatsResponse;
        
        setStats({
          total: usersStats.total,
          byRole: usersStats.byRole,
          totalJobs: systemStats.totalJobs,
          totalApplications: systemStats.totalApplications,
          totalHired: systemStats.totalHired,
          byStatus: systemStats.byStatus
        });
      } catch (err: any) {
        console.error('Error fetching stats:', err);
        setError(err.message || 'Ошибка загрузки статистики');
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, []);

  const byRoleArray: ByRoleItem[] = stats?.byRole
    ? Array.isArray(stats.byRole)
      ? stats.byRole
      : Object.entries(stats.byRole as Record<string, number>).map(([role, count]) => ({ role, count }))
    : [];
  const roleChartData = byRoleArray.map((item) => ({
    ...item,
    label: ROLE_LABELS[item.role] ?? item.role,
  }));

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Статистика платформы</h1>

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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Briefcase className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-1">Всего вакансий</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalJobs ?? '—'}</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-1">Всего пользователей</p>
                <p className="text-3xl font-bold text-gray-900">{stats.total ?? '—'}</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-1">Всего откликов</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalApplications ?? '—'}</p>
              </div>
            </div>

            {byRoleArray.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-1">Пользователи по ролям</h2>
                    <p className="text-sm text-gray-600">Распределение пользователей платформы</p>
                  </div>
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={roleChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="label" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                      <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                      <Tooltip
                        formatter={(value) => [value, 'Пользователей']}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                      />
                      <Bar dataKey="count" fill="#FF6B35" radius={[8, 8, 0, 0]} name="Пользователей" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {byRoleArray.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Детализация по ролям</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Роль</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Количество</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Доля</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {byRoleArray.map((item) => {
                        const total = byRoleArray.reduce((s, r) => s + r.count, 0);
                        const pct = total > 0 ? ((item.count / total) * 100).toFixed(1) : '0';
                        return (
                          <tr key={item.role} className="hover:bg-gray-50">
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{ROLE_LABELS[item.role] ?? item.role}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{item.count}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-2">
                                <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-xs">
                                  <div className="bg-gradient-to-r from-red-500 to-orange-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs text-gray-500 w-12 text-right">{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
