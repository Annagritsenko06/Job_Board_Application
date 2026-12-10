import { useState, useEffect, useRef } from 'react';
import { Save, FileText, Upload, Trash2, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { translateErrorMessage, translateHttpError } from '../../lib/errorMessages';
import { Link, useNavigate } from 'react-router';

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  employment_status?: 'seeking' | 'employed' | 'not_seeking';
  current_company?: string;
  current_position?: string;
}

export function CandidateProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<ProfileData>({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    employment_status: 'seeking',
    current_company: '',
    current_position: ''
  });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatar);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<{ 
      name: string; 
      email: string; 
      phone?: string; 
      avatar?: string;
      employment_status?: 'seeking' | 'employed' | 'not_seeking';
      current_company?: string;
      current_position?: string;
    }>('/auth/me')
      .then((data) => {
        setFormData({
          name: data.name ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          employment_status: data.employment_status ?? 'seeking',
          current_company: data.current_company ?? '',
          current_position: data.current_position ?? ''
        });
        if (data.avatar) setAvatarUrl(data.avatar);
      })
      .catch((e) => setError(translateErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      
    const phone = formData.phone.trim();

if (!/^375[0-9]{9}$/.test(phone)) {
  setError('Введите номер в формате 375XXXXXXXXX');
  return;
}
      const updated = await api.put<{ 
        name: string; 
        phone?: string; 
        avatar?: string;
        employment_status?: 'seeking' | 'employed' | 'not_seeking';
        current_company?: string;
        current_position?: string;
      }>('/auth/profile', {
        name: formData.name,
        phone: formData.phone,
        employment_status: formData.employment_status,
        current_company: formData.current_company,
        current_position: formData.current_position
      });
      updateUser({ 
        name: updated.name ?? formData.name, 
        phone: updated.phone ?? formData.phone 
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(translateErrorMessage(e));
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadingAvatar(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await fetch('/api/auth/avatar', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(translateHttpError(data.error, res.status));
      setAvatarUrl(data.data.avatar);
      updateUser({ avatar: data.data.avatar });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setError(null);
    try {
      await api.delete('/auth/account');
      logout();
      navigate('/login');
    } catch (e: any) {
      setError(translateErrorMessage(e));
      setShowDeleteConfirm(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Мой профиль</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
              <img
                src={avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || 'U')}&background=FF6B35&color=fff`}
                alt={formData.name}
                className="w-24 h-24 rounded-full object-cover"
              />
              <div className="flex-1">
                <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{uploadingAvatar ? 'Загрузка...' : 'Изменить фото'}</span>
                </button>
                <p className="text-sm text-gray-500 mt-2">JPG, PNG, WebP, до 2MB</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Имя *</label>
                <input type="text" required value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={formData.email} readOnly
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Телефон</label>
                <input type="tel" value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="375441234567" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Статус занятости</label>
                <div className="relative">
                  <select 
                    value={formData.employment_status}
                    onChange={(e) => setFormData({ ...formData, employment_status: e.target.value as any })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none bg-white"
                  >
                    <option value="seeking">Ищу работу</option>
                    <option value="employed">Работаю</option>
                    <option value="not_seeking">Не ищу работу</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {formData.employment_status === 'employed' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Текущая компания</label>
                    <input type="text" value={formData.current_company}
                      onChange={(e) => setFormData({ ...formData, current_company: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="Название компании" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Текущая должность</label>
                    <input type="text" value={formData.current_position}
                      onChange={(e) => setFormData({ ...formData, current_position: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="Должность" />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Резюме</h2>
            <p className="text-sm text-gray-500 mb-4">Управляйте своими резюме, навыками и опытом работы на отдельной странице</p>
            <Link to="/candidate/resumes"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all text-sm">
              <FileText className="w-4 h-4" />
              <span>Перейти к резюме</span>
            </Link>
          </div>

          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={uploadingAvatar || deleting}
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all flex items-center space-x-2 disabled:opacity-50">
              <Trash2 className="w-5 h-5" />
              <span>Удалить аккаунт</span>
            </button>
            <button type="submit" disabled={uploadingAvatar || deleting}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all flex items-center space-x-2 disabled:opacity-50">
              <Save className="w-5 h-5" />
              <span>Сохранить</span>
            </button>
          </div>
        </form>

        {showDeleteConfirm && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 border border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Удалить аккаунт?</h3>
              <p className="text-gray-600 mb-6">
                Это действие необратимо. Все ваши данные, включая резюме, заявки и сообщения, будут удалены навсегда.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Отмена
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Удаление...' : 'Удалить'}
                </button>
              </div>
            </div>
          </div>
        )}

        {saved && (
          <div className="fixed bottom-8 right-8 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Профиль сохранён!</span>
          </div>
        )}
      </div>
    </div>
  );
}
