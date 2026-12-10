import { Search, MessageSquare, Star, User, Mail, Phone } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api';
import { useCompany } from '../../context/CompanyContext';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 6;

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  employment_status: 'seeking' | 'employed' | 'not_seeking' | null;
}

interface FavoriteItem {
  id: string;
  candidate_id: string;
  candidate: Candidate;
}

export function RecruiterFavoritesPage() {
  const { refreshKey } = useCompany();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageTarget, setMessageTarget] = useState<Candidate | null>(null);
  const [message, setMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    api.get<FavoriteItem[]>('/favorites/candidates?seeking_only=true')
      .then(setFavorites)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const handleRemoveFromFavorites = async (candidateId: string) => {
    try {
      await api.delete(`/favorites/candidates/${candidateId}`);
      setFavorites(favorites.filter((f) => f.candidate_id !== candidateId));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleSendMessage = async () => {
    if (!messageTarget || !message) return;
    setSendingMessage(true);
    try {
      await api.post('/messages', { receiver_id: messageTarget.id, content: message });
      setShowMessageModal(false);
      setMessage('');
      setMessageTarget(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSendingMessage(false);
    }
  };

  const filteredFavorites = favorites.filter((f) =>
    f.candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.candidate.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Избранные кандидаты</h1>
          <p className="text-gray-600">Кандидаты, добавленные в избранное ({favorites.length})</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Поиск по имени или email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Загрузка избранных...</p>
          </div>
        ) : filteredFavorites.length > 0 ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredFavorites.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((fav) => (
              <div key={fav.id} className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4 flex-1">
                    {fav.candidate.avatar ? (
                      <img src={fav.candidate.avatar} alt={fav.candidate.name} className="w-16 h-16 rounded-full" />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white text-xl font-bold">
                        {fav.candidate.name?.[0] ?? '?'}
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">{fav.candidate.name}</h3>
                      <span className="mb-2 inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                        Ищет работу
                      </span>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p className="flex items-center gap-2">
                          <Mail aria-hidden="true" className="w-4 h-4" />
                          {fav.candidate.email}
                        </p>
                        {fav.candidate.phone && (
                          <p className="flex items-center gap-2">
                            <Phone aria-hidden="true" className="w-4 h-4" />
                            {fav.candidate.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveFromFavorites(fav.candidate_id)}
                    className="text-orange-500 hover:text-orange-600"
                    title="Убрать из избранного"
                  >
                    <Star className="w-6 h-6 fill-current" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/recruiter/candidates/${fav.candidate_id}`}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Профиль</span>
                  </Link>
                  <button
                    onClick={() => { setMessageTarget(fav.candidate); setShowMessageModal(true); }}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Написать</span>
                  </button>
                </div>
              </div>
            ))}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(filteredFavorites.length / PAGE_SIZE)}
              onPageChange={setCurrentPage}
            />
          </>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery ? 'Кандидаты не найдены' : 'Нет кандидатов, которые ищут работу'}
            </h3>
            <p className="text-gray-600">
              {searchQuery
                ? 'Попробуйте изменить параметры поиска'
                : 'Здесь отображаются только кандидаты, отметившие в профиле, что они ищут работу.'}
            </p>
          </div>
        )}
      </div>

      {showMessageModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 pointer-events-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Написать кандидату</h3>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5}
              placeholder="Введите сообщение..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 mb-6" />
            <div className="flex space-x-3">
              <button onClick={() => { setShowMessageModal(false); setMessage(''); setMessageTarget(null); }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Отмена
              </button>
              <button onClick={handleSendMessage} disabled={sendingMessage}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-colors disabled:opacity-50">
                {sendingMessage ? 'Отправка...' : 'Отправить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
