import { useState, useEffect, useRef } from 'react';
import { Building2, Pencil, Trash2, Plus, X, Check, Upload, Sparkles, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { translateErrorMessage, translateHttpError } from '../../lib/errorMessages';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 8;

interface Company {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  created_at: string;
}
interface DadataCompany {
  name: string;
  shortName?: string;
  unp?: string;
  status?: string;
  registrationDate?: string;
  legalAddress?: string;
  oked?: string;
  okedName?: string;
}
interface BelarusCompany {
  name: string;
  shortName?: string;
  unp?: string;
  status?: string;
  registrationDate?: string;
  legalAddress?: string;
  oked?: string;
  okedName?: string;
}
interface CompanyWithCount extends Company {
  memberCount: number;
}

interface CompanyFormData {
  name: string;
  logo_url: string;
  description: string;
}

const emptyForm: CompanyFormData = { name: '', logo_url: '', description: '' };

export function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<CompanyWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CompanyFormData>(emptyForm);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreviewUrl, setEditLogoPreviewUrl] = useState('');
  const [editUploadingLogo, setEditUploadingLogo] = useState(false);
  const editLogoInputRef = useRef<HTMLInputElement>(null);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

const [companySearch, setCompanySearch] = useState('');
const [companyListSearch, setCompanyListSearch] = useState('');
const [searchResults, setSearchResults] = useState<DadataCompany[]>([]);
const [searchLoading, setSearchLoading] = useState(false);
const [dadataQuery, setDadataQuery] = useState('');
const [dadataCompanies, setDadataCompanies] = useState<BelarusCompany[]>([]);
const [dadataLoading, setDadataLoading] = useState(false);

const [selectedDadataCompany, setSelectedDadataCompany] =
  useState<BelarusCompany | null>(null);
const [selectedCompany, setSelectedCompany] =
  useState<DadataCompany | null>(null);
useEffect(() => {
  const query = companySearch.trim();

  if (query.length < 2 || selectedCompany) {
    setSearchResults([]);
    return;
  }

  const timer = setTimeout(async () => {
    try {
      setSearchLoading(true);

      const result = await api.get<DadataCompany[]>(
        `/admin/companies/search?query=${encodeURIComponent(query)}`
      );

      setSearchResults(result);
    } catch (e: any) {
      setCreateError(translateErrorMessage(e));
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, 400);

  return () => clearTimeout(timer);
}, [companySearch, selectedCompany]);

  const loadCompanies = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.get<Company[]>('/companies');
      const withCounts = await Promise.all(
        list.map(async (c) => {
          try {
            const members = await api.get<unknown[]>(`/admin/companies/${c.id}/members`);
            return { ...c, memberCount: members.length };
          } catch {
            return { ...c, memberCount: 0 };
          }
        })
      );
      setCompanies(withCounts);
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const searchDadataCompanies = async (query: string) => {
  setDadataQuery(query);

  if (query.trim().length < 2) {
    setDadataCompanies([]);
    return;
  }

  setDadataLoading(true);

  try {
    const result = await api.get<BelarusCompany[]>(
      `/admin/companies/search?query=${encodeURIComponent(query)}`
    );

    setDadataCompanies(result);
  } catch (e: any) {
    setCreateError(e.message || 'Ошибка поиска компании');
    setDadataCompanies([]);
  } finally {
    setDadataLoading(false);
  }
};
const handleCreate = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!selectedDadataCompany) {
    setCreateError('Сначала выберите компанию из результатов поиска');
    return;
  }

  setCreateLoading(true);
  setCreateError(null);

  try {
    await api.post('/admin/companies/from-dadata', {
      name: selectedDadataCompany.name,
      short_name: selectedDadataCompany.shortName,
      unp: selectedDadataCompany.unp,
      status: selectedDadataCompany.status,
      registration_date: selectedDadataCompany.registrationDate,
      legal_address: selectedDadataCompany.legalAddress,
      oked: selectedDadataCompany.oked,
      oked_name: selectedDadataCompany.okedName,
    });

    setShowCreate(false);

    setDadataQuery('');
    setDadataCompanies([]);
    setSelectedDadataCompany(null);


    await loadCompanies();
  } catch (e: any) {
    setCreateError(e.message || 'Ошибка создания компании');
  } finally {
    setCreateLoading(false);
  }
};

  const openEdit = (c: CompanyWithCount) => {
    setEditId(c.id);
    setEditForm({ name: c.name, logo_url: c.logo_url ?? '', description: c.description ?? '' });
    setEditLogoPreviewUrl(c.logo_url ?? '');
    setEditLogoFile(null);
    setEditError(null);
  };

  const handleGenerateDescription = async () => {
    if (!editForm.name.trim()) {
      setEditError('Сначала укажите название компании.');
      return;
    }

    setGeneratingDescription(true);
    setEditError(null);
    try {
      const result = await api.post<{ description: string }>('/admin/companies/ai-description', {
        companyId: editId || undefined,
        name: editForm.name,
        existingDescription: editForm.description
      });
      setEditForm((current) => ({ ...current, description: result.description }));
    } catch (e: any) {
      setEditError(translateErrorMessage(e));
    } finally {
      setGeneratingDescription(false);
    }
  };

  const handleEditLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      setEditError('Пожалуйста, выберите изображение');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      setEditError('Размер файла не должен превышать 5MB');
      return;
    }

    setEditLogoFile(file);
    setEditForm({ ...editForm, logo_url: '' });
    setEditError(null);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditLogoPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId) return;
    setEditLoading(true);
    setEditError(null);
    try {
      let logoUrl = editForm.logo_url;
      
      if (editLogoFile) {
        setEditUploadingLogo(true);
        try {
          const formData = new FormData();
          formData.append('logo', editLogoFile);
          const res = await fetch('/api/companies/upload-logo', {
            method: 'POST',
            credentials: 'include',
            body: formData,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(translateHttpError(data.error, res.status));
          logoUrl = data.data.logo_url;
        } catch (e: any) {
          setEditError(translateErrorMessage(e));
          setEditLoading(false);
          setEditUploadingLogo(false);
          return;
        } finally {
          setEditUploadingLogo(false);
        }
      }

      console.log('Updating company:', editId, { ...editForm, logo_url: logoUrl });
      const response = await api.put(`/admin/companies/${editId}`, {
        name: editForm.name,
        logo_url: logoUrl || undefined,
        description: editForm.description || undefined,
      });
      console.log('Update response:', response);
      setEditId(null);
      setEditLogoFile(null);
      setEditLogoPreviewUrl('');
      await loadCompanies();
    } catch (e: any) {
      console.error('Edit error:', e);
      setEditError(translateErrorMessage(e));
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await api.delete(`/admin/companies/${id}`);
      setDeleteId(null);
      await loadCompanies();
    } catch (e: any) {
      setDeleteError(translateErrorMessage(e, 'Ошибка при удалении.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const searchTerms = companyListSearch
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/\s+/)
    .filter(Boolean);
  const filteredCompanies = companies.filter((company) => {
    const searchableFields = [company.name, company.description ?? ''].map((value) =>
      value.trim().toLowerCase().replace(/ё/g, 'е')
    );
    return searchTerms.every((term) => searchableFields.some((field) => field.includes(term)));
  });
  const pagedCompanies = filteredCompanies.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Управление компаниями</h1>
          <button
             onClick={() => {
    setShowCreate(true);
    setCreateError(null);
    setDadataQuery('');
    setSelectedDadataCompany(null);
  }}
            className="mt-4 sm:mt-0 flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Добавить компанию</span>
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">Всего компаний</p>
            <p className="text-3xl font-bold text-gray-900">{companies.length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">Всего участников</p>
            <p className="text-3xl font-bold text-orange-600">
              {companies.reduce((sum, c) => sum + c.memberCount, 0)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={companyListSearch}
              onChange={(e) => {
                setCompanyListSearch(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Поиск компаний по названию или описанию"
              placeholder="Поиск по названию или описанию..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка компаний...</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Компания</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Логотип</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Участники</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredCompanies.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                        Компании не найдены
                      </td>
                    </tr>
                  )}
                  {pagedCompanies.map((company) => (
                    <tr key={company.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center text-white font-medium shrink-0">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{company.name}</p>
                            {company.description && (
                              <p className="text-xs text-gray-500 truncate max-w-xs">{company.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {company.logo_url ? (
                          <img
                            src={company.logo_url}
                            alt={company.name}
                            className="w-10 h-10 object-contain rounded border border-gray-200"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 rounded border border-gray-200 flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-gray-400" />
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {company.memberCount}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => openEdit(company)}
                            className="flex items-center space-x-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                            <span className="text-sm">Изменить</span>
                          </button>
                          <button
                            onClick={() => { setDeleteId(company.id); setDeleteError(null); }}
                            className="flex items-center space-x-1 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-sm">Удалить</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(filteredCompanies.length / PAGE_SIZE)}
            onPageChange={setCurrentPage}
          />
          </>
        )}
      </div>


{showCreate && (
  <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl border border-gray-200 max-h-[90vh] overflow-y-auto">

      {/* Заголовок */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Добавить компанию
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Найдите компанию через DaData и выберите её
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreate(false);
            setDadataQuery('');
            setDadataCompanies([]);
            setSelectedDadataCompany(null);
            setCreateError(null);
          }}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleCreate} className="p-6 space-y-5">

        {/* Поиск */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Название компании *
          </label>

          <input
            type="text"
            value={dadataQuery}
            onChange={(e) => searchDadataCompanies(e.target.value)}
            placeholder="Например: EPAM, Белтелеком..."
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          />

          <p className="text-xs text-gray-500 mt-1">
            Введите минимум 2 символа для поиска
          </p>
        </div>

        {/* Загрузка */}
        {dadataLoading && (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full mr-2" />
            <span className="text-sm text-gray-600">
              Поиск компаний...
            </span>
          </div>
        )}

        {/* Результаты поиска */}
        {!dadataLoading && dadataCompanies.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">

            <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
              <p className="text-sm font-medium text-gray-700">
                Найденные компании
              </p>
            </div>

            <div className="divide-y divide-gray-200 max-h-64 overflow-y-auto">
              {dadataCompanies.map((company, index) => (
                <button
                  key={`${company.unp || company.name}-${index}`}
                  type="button"
                  onClick={() => {
                    setSelectedDadataCompany(company);
                    setDadataQuery(company.name);
                    setDadataCompanies([]);
                    setCreateError(null);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-orange-50 transition-colors"
                >
                  <div className="flex items-start space-x-3">

                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center text-white shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900">
                        {company.name}
                      </p>

                      {company.shortName &&
                        company.shortName !== company.name && (
                          <p className="text-sm text-gray-500">
                            {company.shortName}
                          </p>
                        )}

                      {company.unp && (
                        <p className="text-xs text-gray-500 mt-1">
                          УНП: {company.unp}
                        </p>
                      )}

                      {company.legalAddress && (
                        <p className="text-xs text-gray-500 truncate">
                          {company.legalAddress}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Если ничего не найдено */}
        {!dadataLoading &&
          dadataQuery.trim().length >= 2 &&
          dadataCompanies.length === 0 &&
          !selectedDadataCompany && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500 text-center">
              Компании не найдены
            </div>
          )}

        {/* Выбранная компания */}
        {selectedDadataCompany && (
          <div className="border border-green-200 bg-green-50 rounded-lg p-5">

            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">

                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center text-white">
                  <Check className="w-5 h-5" />
                </div>

                <div>
                  <p className="text-sm text-green-700 font-medium">
                    Компания выбрана
                  </p>

                  <p className="font-semibold text-gray-900">
                    {selectedDadataCompany.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedDadataCompany(null);
                  setDadataQuery('');
                }}
                className="text-gray-400 hover:text-red-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">

              {selectedDadataCompany.shortName && (
                <div>
                  <span className="text-gray-500">
                    Краткое название:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.shortName}
                  </p>
                </div>
              )}

              {selectedDadataCompany.unp && (
                <div>
                  <span className="text-gray-500">
                    УНП:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.unp}
                  </p>
                </div>
              )}

              {selectedDadataCompany.status && (
                <div>
                  <span className="text-gray-500">
                    Статус:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.status}
                  </p>
                </div>
              )}

              {selectedDadataCompany.registrationDate && (
                <div>
                  <span className="text-gray-500">
                    Дата регистрации:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.registrationDate}
                  </p>
                </div>
              )}

              {selectedDadataCompany.legalAddress && (
                <div className="sm:col-span-2">
                  <span className="text-gray-500">
                    Юридический адрес:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.legalAddress}
                  </p>
                </div>
              )}

              {selectedDadataCompany.oked && (
                <div>
                  <span className="text-gray-500">
                    ОКЭД:
                  </span>

                  <p className="font-medium text-gray-900">
                    {selectedDadataCompany.oked}
                  </p>
                </div>
              )}

            </div>
          </div>
        )}

        {/* Ошибка */}
        {createError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {createError}
          </div>
        )}

        {/* Кнопки */}
        <div className="flex space-x-3 pt-2">

          <button
            type="submit"
            disabled={!selectedDadataCompany || createLoading}
            className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" />

            <span>
              {createLoading
                ? 'Создание...'
                : 'Создать компанию'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCreate(false);
              setDadataQuery('');
              setDadataCompanies([]);
              setSelectedDadataCompany(null);
              setCreateError(null);
            }}
            className="px-5 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Отмена
          </button>

        </div>

      </form>
    </div>
  </div>
)}


     {/* {showCreate && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-gray-200 pointer-events-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Новая компания</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Название компании"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Логотип компании</label>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>{logoFile ? logoFile.name : 'Выбрать файл логотипа'}</span>
                </button>
                {logoPreviewUrl && (
                  <div className="mt-2 flex items-center justify-center p-4 border border-gray-200 rounded-lg bg-gray-50">
                    <img
                      src={logoPreviewUrl}
                      alt="Предпросмотр логотипа"
                      className="max-w-full max-h-32 object-contain"
                    />
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">JPG, PNG, WebP, до 5MB</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                  placeholder="Краткое описание компании"
                />
              </div>
              {createError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{createError}</div>
              )}
              <div className="flex space-x-3 pt-2">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{createLoading ? 'Создание...' : 'Создать'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )} */}

      {editId && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-gray-200">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Редактировать компанию</h2>
              <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Логотип компании</label>
                <input
                  ref={editLogoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleEditLogoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => editLogoInputRef.current?.click()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>{editLogoFile ? editLogoFile.name : 'Выбрать файл логотипа'}</span>
                </button>
                {editLogoPreviewUrl && (
                  <div className="mt-2 flex items-center justify-center p-4 border border-gray-200 rounded-lg bg-gray-50">
                    <img
                      src={editLogoPreviewUrl}
                      alt="Предпросмотр логотипа"
                      className="max-w-full max-h-32 object-contain"
                    />
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">JPG, PNG, WebP, до 5MB</p>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <label className="block text-sm font-medium text-gray-700">Описание</label>
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={generatingDescription || editLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-orange-200 px-3 py-1.5 text-sm font-medium text-orange-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {generatingDescription ? 'Генерирую...' : 'Создать черновик с ИИ'}
                  </button>
                </div>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
                <p className="mt-1 text-xs text-gray-500">Проверьте и отредактируйте текст перед сохранением.</p>
              </div>
              {editError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{editError}</div>
              )}
              <div className="flex space-x-3 pt-2">
                <button
                  type="submit"
                  disabled={editLoading || generatingDescription}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{editLoading ? 'Сохранение...' : 'Сохранить'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditId(null)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 border border-gray-200 pointer-events-auto">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Удалить компанию?</h2>
            <p className="text-gray-600 text-sm mb-4">Это действие нельзя отменить.</p>
            {deleteError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{deleteError}</div>
            )}
            <div className="flex space-x-3">
              <button
                onClick={() => handleDelete(deleteId)}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteLoading ? 'Удаление...' : 'Удалить'}
              </button>
              <button
                onClick={() => { setDeleteId(null); setDeleteError(null); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
