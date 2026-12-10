import { Search, Lock, Unlock, UserPlus, Building, Edit, X, Check, Star } from 'lucide-react';
import { useState, useEffect} from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/formatDate';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 10;

interface Company {
  id: string;
  name: string;
  is_primary?: boolean;
}

interface AdminUser {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  is_active?: boolean;
  created_at?: string;
  company_id?: string;
  companies?: Company[]; 
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [availableCompanies, setAvailableCompanies] = useState<Company[]>([]);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([]);
  const [primaryCompanyId, setPrimaryCompanyId] = useState<string>('');
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
  api.get<AdminUser[]>('/admin/users?limit=1000')
    .then((rawData) => {
      const normalizedUsers = rawData.map((user: any) => {
        if (user.dataValues) {
          return {
            id: user.dataValues.id,
            email: user.dataValues.email,
            name: user.dataValues.name,
            role: user.dataValues.role,
            is_active: user.dataValues.is_active,
            created_at: user.dataValues.createdAt || user.dataValues.created_at,
            companies: user.companies || []
          };
        }
        
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          is_active: user.is_active,
          created_at: user.createdAt || user.created_at,
          companies: user.companies
        };
      });
      
      console.log('Normalized users:', normalizedUsers);
      setUsers(normalizedUsers);
    })
    .catch((e) => setError(e.message))
    .finally(() => setLoading(false));
}, []);

  const toggleUserStatus = async (user: AdminUser) => {
    const userId = user.id;
    if (!userId) {
      console.error('User ID is missing:', user);
      setError('Ошибка: ID пользователя не определен');
      return;
    }
    const endpoint = (user.is_active ?? true) ? `/admin/users/${userId}/deactivate` : `/admin/users/${userId}/activate`;
    try {
      await api.put(endpoint);
      setUsers(users.map((u) => u.id === userId ? { ...u, is_active: !(u.is_active ?? true) } : u));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const openEditCompaniesModal = async (user: AdminUser) => {
    if (user.role !== 'recruiter' || !user.id) return;
    
    setEditingUser(user);
    setCompaniesLoading(true);
    
    try {
      const companies = await api.get<Company[]>('/companies');
      setAvailableCompanies(companies);
      
      const userCompanies = await api.get<Company[]>(`/user/${user.id}/companies`);
      const companyIds = userCompanies.map(c => c.id);
      const primaryCompany = userCompanies.find(c => c.is_primary);
      
      setSelectedCompanyIds(companyIds);
      setPrimaryCompanyId(primaryCompany?.id || (companyIds.length > 0 ? companyIds[0] : ''));
      setEditModalOpen(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCompaniesLoading(false);
    }
  };

  const handleCompanyToggle = (companyId: string) => {
    setSelectedCompanyIds(prev => {
      if (prev.includes(companyId)) {
        const newIds = prev.filter(id => id !== companyId);
        if (primaryCompanyId === companyId) {
          setPrimaryCompanyId(newIds.length > 0 ? newIds[0] : '');
        }
        return newIds;
      } else {
        const newIds = [...prev, companyId];
        if (prev.length === 0) {
          setPrimaryCompanyId(companyId);
        }
        return newIds;
      }
    });
  };

  const handleSetPrimary = (companyId: string) => {
    if (selectedCompanyIds.includes(companyId)) {
      setPrimaryCompanyId(companyId);
    }
  };
  const normalizeSearch = (value: string | null | undefined): string =>
    (value ?? '')
      .trim()
      .toLowerCase()
      .replace(/ё/g, 'е');

  const saveCompanies = async () => {
    if (!editingUser) return;
    
    setSaving(true);
    try {
      await api.put(`/admin/users/${editingUser.id}/companies`, {
        company_ids: selectedCompanyIds,
        primary_company_id: primaryCompanyId
      });
      
      setUsers(users.map(user => 
        user.id === editingUser.id 
          ? { ...user, companies: availableCompanies.filter(c => selectedCompanyIds.includes(c.id)).map(c => ({
              ...c,
              is_primary: c.id === primaryCompanyId
            }))}
          : user
      ));
      
      setEditModalOpen(false);
      setEditingUser(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const query = normalizeSearch(searchQuery);

  const roleLabels: Record<string, string> = {
    candidate: 'Кандидат',
    recruiter: 'Рекрутер',
    employer: 'Работодатель',
    admin: 'Администратор'
  };

  const searchTerms = query.split(/\s+/).filter(Boolean);

  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;

    if (!matchesRole) {
      return false;
    }

    const fields = [
      normalizeSearch(user.name),
      normalizeSearch(user.email),
      normalizeSearch(user.role),
      normalizeSearch(roleLabels[user.role || '']),
    ];

    return searchTerms.every((term) =>
      fields.some((field) => field.includes(term))
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);
  const pagedUsers = filteredUsers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };
  const handleRoleFilter = (value: string) => {
    setRoleFilter(value);
    setCurrentPage(1);
  };

  const roleColors: Record<string, string> = {
    candidate: 'bg-blue-100 text-blue-800',
    recruiter: 'bg-green-100 text-green-800',
    employer: 'bg-orange-100 text-orange-800',
    admin: 'bg-red-100 text-red-800'
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Управление пользователями</h1>
          <Link
            to="/admin/register-user"
            className="mt-4 sm:mt-0 flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all"
          >
            <UserPlus className="w-5 h-5" />
            <span>Регистрация</span>
          </Link>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { label: 'Все', key: 'all' },
            { label: 'Кандидаты', key: 'candidate' },
            { label: 'Рекрутеры', key: 'recruiter' },
            { label: 'Работодатели', key: 'employer' },
          ].map(({ label, key }) => (
            <button
              key={key}
              onClick={() => handleRoleFilter(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                roleFilter === key
                  ? 'bg-orange-500 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              aria-label="Поиск пользователей по email, имени или роли"
              placeholder="Поиск по email, имени или роли..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка пользователей...</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Роль</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Компании</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Дата регистрации</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {pagedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">
                        Пользователи не найдены
                      </td>
                    </tr>
                  ) : pagedUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center text-white font-medium">
                            {(user.email || '?')[0].toUpperCase()}
                          </div>
                          <div>
                            <span className="font-medium text-gray-900 block">{user.email || 'Без email'}</span>
                            {user.name && <span className="text-sm text-gray-500">{user.name}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${roleColors[user.role || ''] ?? 'bg-gray-100 text-gray-800'}`}>
                          {roleLabels[user.role || ''] ?? (user.role || 'Не указана')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {user.role === 'recruiter' ? (
                          <div className="space-y-1">
                            {user.companies && user.companies.length > 0 ? (
                              <>
                                <div className="flex flex-wrap gap-1">
                                  {user.companies.slice(0, 2).map((company) => (
                                    <span key={company.id} className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                      company.is_primary 
                                        ? 'bg-orange-100 text-orange-800' 
                                        : 'bg-gray-100 text-gray-800'
                                    }`}>
                                      <Building className="w-3 h-3" />
                                      {company.name}
                                      {company.is_primary && <Star aria-label="Основная компания" className="w-3 h-3" />}
                                    </span>
                                  ))}
                                </div>
                                {user.companies.length > 2 && (
                                  <span className="text-xs text-gray-500">
                                    +{user.companies.length - 2} ещё
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-sm text-gray-500">Нет компаний</span>
                            )}
                          </div>
                        ) : user.role === 'employer'  ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                            <Building className="w-3 h-3" />
                            {user.companies?.[0]?.name || 'Компания'}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-500">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {user.created_at ? formatDate(user.created_at) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${(user.is_active ?? true) ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {(user.is_active ?? true) ? 'Активен' : 'Заблокирован'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {user.role === 'recruiter' && (
                            <button
                              onClick={() => openEditCompaniesModal(user)}
                              className="flex items-center space-x-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Edit className="w-4 h-4" />
                              <span className="text-sm">Компании</span>
                            </button>
                          )}
                          <button
                            onClick={() => toggleUserStatus(user)}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                              (user.is_active ?? true) ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                            }`}
                          >
                            {(user.is_active ?? true) ? (
                              <><Lock className="w-4 h-4" /><span>Заблокировать</span></>
                            ) : (
                              <><Unlock className="w-4 h-4" /><span>Разблокировать</span></>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {totalPages > 1 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          )}
          </>
        )}
      </div>

      {editModalOpen && editingUser && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Редактирование компаний рекрутера</h3>
                <p className="text-gray-600">{editingUser.email || 'Без email'}</p>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {companiesLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
                <p className="text-gray-600">Загрузка компаний...</p>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3">Выберите компании</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-2 border border-gray-200 rounded-lg">
                    {availableCompanies.map((company) => {
                      const isSelected = selectedCompanyIds.includes(company.id);
                      const isPrimary = primaryCompanyId === company.id;
                      return (
                        <div key={company.id} className="flex items-center">
                          <button
                            type="button"
                            onClick={() => handleCompanyToggle(company.id)}
                            className={`flex-1 flex items-center justify-between p-3 rounded-lg border transition-colors ${
                              isSelected 
                                ? 'bg-orange-50 border-orange-200' 
                                : 'bg-white border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-5 h-5 rounded border flex items-center justify-center ${
                                isSelected 
                                  ? 'bg-orange-500 border-orange-500' 
                                  : 'bg-white border-gray-300'
                              }`}>
                                {isSelected && <Check className="w-3 h-3 text-white" />}
                              </div>
                              <span className="text-sm font-medium text-gray-900">{company.name}</span>
                            </div>
                            
                            {isSelected && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetPrimary(company.id);
                                }}
                                className={`text-xs px-2 py-1 rounded ${
                                  isPrimary 
                                    ? 'bg-orange-100 text-orange-800 font-medium' 
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                              >
                                {isPrimary ? 'Основная' : 'Сделать основной'}
                              </button>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="mt-4 text-sm text-gray-600">
                    <p>Выбрано компаний: {selectedCompanyIds.length}</p>
                    {primaryCompanyId && (
                      <p className="text-orange-600">
                        Основная компания: {availableCompanies.find(c => c.id === primaryCompanyId)?.name}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex space-x-3 pt-4 border-t border-gray-200">
                  <button
                    onClick={saveCompanies}
                    disabled={saving || selectedCompanyIds.length === 0}
                    className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Сохранение...' : 'Сохранить изменения'}
                  </button>
                  <button
                    onClick={() => setEditModalOpen(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Отмена
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
