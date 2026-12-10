import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Building2, CalendarDays, MapPin } from 'lucide-react';
import { api } from '../lib/api';

interface CompanyProfile {
  id: string;
  name: string;
  short_name?: string | null;
  status?: string | null;
  registration_date?: string | null;
  legal_address?: string | null;
  oked?: string | null;
  oked_name?: string | null;
  logo_url?: string | null;
  description?: string | null;
}

export function CompanyDetailPage() {
  const { id } = useParams();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let isCurrent = true;
    setLoading(true);
    setError(null);
    api.get<CompanyProfile>(`/companies/${id}`)
      .then((data) => {
        if (isCurrent) setCompany(data);
      })
      .catch((requestError: Error) => {
        if (isCurrent) setError(requestError.message);
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-gray-500">Загрузка информации о компании...</p>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          {error ?? 'Компания не найдена'}
        </h1>
        <Link to="/jobs" className="text-orange-600 hover:text-orange-700">
          Вернуться к вакансиям
        </Link>
      </div>
    );
  }

  const registrationDate = company.registration_date
    ? new Date(company.registration_date).toLocaleDateString('ru-RU')
    : null;

  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/jobs" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5" />
          <span>К вакансиям</span>
        </Link>

        <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-orange-400 to-red-500 px-6 py-10 sm:px-8 flex items-center gap-5">
            {company.logo_url ? (
              <img
                src={company.logo_url}
                alt={`Логотип ${company.name}`}
                className="w-20 h-20 rounded-xl bg-white object-contain p-2"
              />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-white/20 flex items-center justify-center">
                <Building2 className="w-10 h-10 text-white" />
              </div>
            )}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{company.name}</h1>
              {company.short_name && <p className="mt-1 text-white/90">{company.short_name}</p>}
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {company.description ? (
              <div className="mb-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">О компании</h2>
                <p className="text-gray-700 whitespace-pre-line leading-relaxed">{company.description}</p>
              </div>
            ) : (
              <p className="text-gray-500 mb-8">Описание компании пока не добавлено.</p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {company.legal_address && (
                <div className="flex gap-3 rounded-lg bg-gray-50 p-4">
                  <MapPin className="w-5 h-5 text-orange-600 shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500">Юридический адрес</p>
                    <p className="text-gray-900">{company.legal_address}</p>
                  </div>
                </div>
              )}
              {company.status && (
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">Статус</p>
                  <p className="text-gray-900">{company.status}</p>
                </div>
              )}
              {(company.oked || company.oked_name) && (
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">Вид деятельности</p>
                  <p className="text-gray-900">
                    {[company.oked, company.oked_name].filter(Boolean).join(' — ')}
                  </p>
                </div>
              )}
              {registrationDate && (
                <div className="flex gap-3 rounded-lg bg-gray-50 p-4">
                  <CalendarDays className="w-5 h-5 text-orange-600 shrink-0" />
                  <div>
                    <p className="text-sm text-gray-500">Дата регистрации</p>
                    <p className="text-gray-900">{registrationDate}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
