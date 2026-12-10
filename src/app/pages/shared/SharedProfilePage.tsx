import { useState, useEffect, useRef } from 'react';
import { Save, Upload, Building2, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { translateErrorMessage, translateHttpError } from '../../lib/errorMessages';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router';
interface SharedProfilePageProps {
  showResumeSection?: boolean;
}

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  company_name?: string;
}


export function SharedProfilePage({ showResumeSection = false }: SharedProfilePageProps) {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const admin= user?.role === 'admin';
  const needsCompany = user?.role === 'employer' || user?.role === 'recruiter';
  const [formData, setFormData] = useState<ProfileData>({
    name: '',
    email: '',
    phone: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const isInFlight = saving || uploadingAvatar || deleting;

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name ?? '',
        email: user.email ?? '',
        phone: user.phone ?? '',
      }));
      setAvatarUrl(user.avatar);
    }

    api
      .get<{ name: string; email: string; phone?: string; avatar?: string; company_id?: string }>('/auth/me')
      .then(async (data) => {
        let company_name: string | undefined;
        if (data.company_id) {
          try {
            const company = await api.get<{ id: string; name: string }>(`/companies/${data.company_id}`);
            company_name = company.name;
          } catch {
           
          }
        }
        setFormData((prev) => ({
          ...prev,
          name: data.name ?? prev.name,
          email: data.email ?? prev.email,
          phone: data.phone ?? prev.phone,
          company_name,
        }));
        if (data.avatar) setAvatarUrl(data.avatar);
      })
      .catch((e: any) => setError(translateErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    
    const phone = formData.phone.trim();

if (!/^375[0-9]{9}$/.test(phone)) {
  setError('Введите номер в формате 375XXXXXXXXX');
  return;
}
    setError(null);
    setSaving(true);
    try {
      const updated = await api.put<{ name: string; phone?: string; avatar?: string }>('/auth/profile', { name: formData.name, phone: formData.phone });
      updateUser({ name: updated.name ?? formData.name, phone: updated.phone ?? formData.phone });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(translateErrorMessage(e));
    } finally {
      setSaving(false);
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

  const placeholderAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || 'U')}&background=random`;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Мой профиль</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
         
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
              <img
                src={avatarUrl || placeholderAvatar}
                alt={formData.name}
                className="w-24 h-24 rounded-full object-cover"
              />
              <div className="flex-1">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isInFlight}
                  className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{uploadingAvatar ? 'Загрузка...' : 'Изменить фото'}</span>
                </button>
                <p className="text-sm text-gray-500 mt-2">JPG, PNG до 2MB</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Имя *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  readOnly
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Телефон</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="375441234567"
                />
              </div>
              {needsCompany && formData.company_name && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Компания</label>
                  <div className="flex items-center space-x-2 px-4 py-3 border border-gray-200 rounded-lg bg-gray-50">
                    <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="text-gray-700">{formData.company_name}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
      
          <div className="flex justify-between items-center">
             {!admin && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isInFlight}
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              <Trash2 className="w-5 h-5" />
              <span>Удалить аккаунт</span>
            </button>
             )}
            <button
              type="submit"
              disabled={isInFlight}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? 'Сохранение...' : 'Сохранить'}</span>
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
            <span>Профиль сохранен!</span>
          </div>
        )}
      </div>
    </div>
  );
}
