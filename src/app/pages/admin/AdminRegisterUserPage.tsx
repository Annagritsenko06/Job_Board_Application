import { useState, useEffect } from 'react';
import { UserPlus, Mail, Lock, User, Phone, ChevronDown, X, Check } from 'lucide-react';
import { useNavigate } from 'react-router';
import { api } from '../../lib/api';
import { translateErrorMessage, translateHttpError } from '../../lib/errorMessages';

interface Company {
  id: string;
  name: string;
}

type Role = 'recruiter' | 'employer' | 'candidate';

export function AdminRegisterUserPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    role: 'recruiter' as Role,
    company_ids: [] as string[], 
    primary_company_id: '', 
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companiesError, setCompaniesError] = useState('');

  const needsCompany = formData.role === 'employer' || formData.role === 'recruiter';
  const primaryCompanyId = formData.company_ids.length === 1
    ? formData.company_ids[0]
    : formData.primary_company_id;

  useEffect(() => {
    if (needsCompany) {
      let active = true;
      setCompaniesLoading(true);
      setCompaniesError('');
      api.get<Company[]>('/companies')
        .then((data) => {
          if (active) setCompanies(data);
        })
        .catch((e: Error) => {
          if (!active) return;
          setCompanies([]);
          setCompaniesError(e.message || 'Не удалось загрузить список компаний.');
        })
        .finally(() => {
          if (active) setCompaniesLoading(false);
        });

      return () => {
        active = false;
      };
    }
  }, [formData.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.role === 'employer') {
      if (formData.company_ids.length !== 1) {
        setError('Для работодателя необходимо выбрать ровно одну компанию');
        return;
      }
    }
    
    if (formData.role === 'recruiter' && formData.company_ids.length === 0) {
      setError('Для рекрутера необходимо выбрать хотя бы одну компанию');
      return;
    }
    
    if (formData.role === 'recruiter' && formData.company_ids.length > 0 && !formData.primary_company_id) {
      setError('Необходимо выбрать основную компанию');
      return;
    }
    
    if (formData.role === 'recruiter' && formData.primary_company_id && !formData.company_ids.includes(formData.primary_company_id)) {
      setError('Основная компания должна быть в списке выбранных компаний');
      return;
    }

    const phone = formData.phone.trim();

if (!/^375[0-9]{9}$/.test(phone)) {
  setError('Введите номер в формате 375XXXXXXXXX');
  return;
}
    setLoading(true);
    setError('');

    const body: Record<string, any> = {
      email: formData.email,
      password: formData.password,
      name: formData.name,
      phone: formData.phone,
      role: formData.role,
    };
    
    if (needsCompany) {
      if (formData.role === 'employer') {
        body.company_ids = formData.company_ids;
        body.primary_company_id = primaryCompanyId;
      } else if (formData.role === 'recruiter') {
        body.company_ids = formData.company_ids;
        body.primary_company_id = primaryCompanyId;
      }
    }

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        credentials: 'include'
      });

      const data = await res.json();

      if (!res.ok) {
        setError(translateHttpError(data.error, res.status));
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        setFormData({ 
          email: '', 
          password: '', 
          name: '', 
          phone: '', 
          role: 'recruiter', 
          company_ids: [],
          primary_company_id: '' 
        });
        setSuccess(false);
      }, 2000);
    } catch (error) {
      setError(translateErrorMessage(error, 'Не удалось связаться с сервером. Проверьте подключение к интернету.'));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'role' && value === 'candidate' ? { 
        company_ids: [], 
        primary_company_id: '' 
      } : {}),
    }));
  };

  const handleCompanyToggle = (companyId: string) => {
    setFormData(prev => {
      const isSelected = prev.company_ids.includes(companyId);
      let newCompanyIds: string[];
      
      if (isSelected) {
        newCompanyIds = prev.company_ids.filter(id => id !== companyId);
        const newPrimaryCompanyId = prev.primary_company_id === companyId || !prev.company_ids.includes(prev.primary_company_id)
          ? newCompanyIds[0] || ''
          : prev.primary_company_id;
        return { 
          ...prev, 
          company_ids: newCompanyIds,
          primary_company_id: newPrimaryCompanyId
        };
      } else {
        newCompanyIds = [...prev.company_ids, companyId];
        const newPrimaryCompanyId = newCompanyIds.length === 1
          ? companyId
          : prev.company_ids.includes(prev.primary_company_id)
            ? prev.primary_company_id
            : prev.company_ids[0];
        return { 
          ...prev, 
          company_ids: newCompanyIds,
          primary_company_id: newPrimaryCompanyId
        };
      }
    });
  };

  const handleSetPrimary = (companyId: string) => {
    if (formData.company_ids.includes(companyId)) {
      setFormData(prev => ({ ...prev, primary_company_id: companyId }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Регистрация пользователя
          </h1>
          <p className="text-gray-600">
            Создание аккаунта для рекрутера, работодателя или кандидата
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
          
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Роль пользователя
              </label>
              <div className="relative">
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 pr-10 appearance-none bg-white"
                >
                  <option value="recruiter">Рекрутер</option>
                  <option value="employer">Работодатель</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {needsCompany && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {formData.role === 'employer' ? 'Компания *' : 'Компании *'}
                  <span className="text-sm text-gray-500 font-normal ml-2">
                    {formData.role === 'employer' 
                      ? '(только одна компания)' 
                      : '(можно выбрать несколько)'}
                  </span>
                </label>
                
                {companiesLoading ? (
                  <div className="text-center py-4">
                    <div className="animate-spin w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full mx-auto" />
                    <p className="text-gray-500 mt-2">Загрузка компаний...</p>
                  </div>
                ) : companiesError ? (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-red-800">{companiesError}</p>
                  </div>
                ) : companies.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-yellow-800">Нет доступных компаний. Сначала создайте компании в разделе "Компании".</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[28rem] overflow-y-auto p-2 border border-gray-200 rounded-lg">
                      {companies.map((company) => {
                        const isSelected = formData.company_ids.includes(company.id);
                        const isPrimary = formData.primary_company_id === company.id;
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
                              
                              {isSelected && formData.role === 'recruiter' && (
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
                              {isSelected && formData.role === 'employer' && isPrimary && (
                                <span className="text-xs px-2 py-1 rounded bg-orange-100 text-orange-800 font-medium">
                                  Основная
                                </span>
                              )}
                            </button>
                            
                            {isSelected && (
                              <button
                                type="button"
                                onClick={() => handleCompanyToggle(company.id)}
                                className="ml-2 p-2 text-gray-400 hover:text-red-500"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="text-sm text-gray-600">
                      <p>Доступно компаний: {companies.length}</p>
                      {formData.role === 'employer' ? (
                        <p>Выбрано компаний: {formData.company_ids.length}/1</p>
                      ) : (
                        <>
                          <p>Выбрано компаний: {formData.company_ids.length}</p>
                          {formData.primary_company_id && (
                            <p className="text-orange-600">
                              Основная компания: {companies.find(c => c.id === formData.primary_company_id)?.name}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Полное имя
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Иван Иванов"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="example@company.com"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Телефон
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  placeholder="375441234567"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Пароль
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-medium">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-medium">
                  Пользователь успешно зарегистрирован!
                </p>
                {needsCompany && formData.company_ids.length > 0 && (
                  <p className="text-green-700 text-sm mt-1">
                    Назначено компаний: {formData.company_ids.length}
                    {primaryCompanyId && (
                      <span>, основная: {companies.find(c => c.id === primaryCompanyId)?.name}</span>
                    )}
                  </p>
                )}
              </div>
            )}

            <div className="flex space-x-4 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50"
              >
                <UserPlus className="w-5 h-5" />
                <span>{loading ? 'Регистрация...' : 'Зарегистрировать'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/users')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Отмена
              </button>
            </div>
          </form>
        </div>

        
      </div>
    </div>
  );
}
