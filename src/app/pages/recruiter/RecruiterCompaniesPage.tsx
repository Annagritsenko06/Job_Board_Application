import { Building, Check, ChevronRight, Users, Mail, Phone } from 'lucide-react';
import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';

interface Company {
  id: string;
  name: string;
  logo_url?: string;
  is_primary: boolean;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
}

export function RecruiterCompaniesPage() {
  const { refreshKey } = useCompany();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<Company[]>('/user/companies')
      .then((data) => setCompanies(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const handleSetPrimary = async (companyId: string) => {
    try {
      await api.post('/user/switch-company', { company_id: companyId });
      
      localStorage.setItem('selected_company_id', companyId);
      
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        user.company_id = companyId;
        localStorage.setItem('user', JSON.stringify(user));
      }
      
      setCompanies(companies.map(company => ({
        ...company,
        is_primary: company.id === companyId
      })));
      
      window.location.reload();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Мои компании</h1>
          <p className="text-gray-600">Компании, к которым у вас есть доступ как рекрутер</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка компаний...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {companies.map((company) => (
              <div key={company.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    {company.logo_url ? (
                      <img src={company.logo_url} alt={company.name} className="w-16 h-16 rounded-lg object-cover" />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
                        <Building className="w-8 h-8 text-white" />
                      </div>
                    )}
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-gray-900">{company.name}</h3>
                        {company.is_primary && (
                          <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Основная компания
                          </span>
                        )}
                      </div>
                      
                      {company.description && (
                        <p className="text-gray-600 mb-4">{company.description}</p>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {company.email && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span>{company.email}</span>
                          </div>
                        )}
                        {company.phone && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <span>{company.phone}</span>
                          </div>
                        )}
                        {company.website && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                            <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:text-orange-700">
                              {company.website.replace(/^https?:\/\//, '')}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 ml-4">
                    {!company.is_primary && (
                      <button
                        onClick={() => handleSetPrimary(company.id)}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm"
                      >
                        Сделать основной
                      </button>
                    )}
                    <button
                      onClick={() => window.location.href = `/recruiter/jobs?company=${company.id}`}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                    >
                      Вакансии компании
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {companies.length === 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Building className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Нет компаний</h3>
                <p className="text-gray-600">У вас нет доступа к компаниям. Обратитесь к администратору.</p>
              </div>
            )}
          </div>
        )}
        
        <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">Как работает доступ к компаниям?</h4>
          <ul className="text-blue-800 space-y-1 text-sm">
            <li>• Администратор назначает вам доступ к компаниям</li>
            <li>• Вы можете переключаться между компаниями в шапке сайта</li>
            <li>• Основная компания используется по умолчанию</li>
            <li>• Все данные (вакансии, кандидаты) фильтруются по выбранной компании</li>
          </ul>
        </div>
      </div>
    </div>
  );
}